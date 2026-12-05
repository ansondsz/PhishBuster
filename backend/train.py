"""Audit all three datasets and train the balanced PhishBuster production models.

Run from this directory with: python train.py
Class convention: 0 = legitimate candidate, 1 = phishing. All raw source rows are
loaded and audited; the shipped model uses 10,000 higher-confidence examples per
class, one URL per hostname, and an 80/20 hostname-grouped holdout. Tranco is audited
but excluded from training because popularity is not proof of safety.
"""
from __future__ import annotations

import json
import platform
import re
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit

import joblib
import numpy as np
import pandas as pd
import sklearn
from sklearn.ensemble import HistGradientBoostingClassifier, RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score, confusion_matrix, f1_score, precision_score,
    recall_score, roc_auc_score, classification_report,
)
from sklearn.model_selection import GroupShuffleSplit
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

import featureExtraction as fe

ROOT = Path(__file__).resolve().parent
RAW = ROOT.parent / "datasets" / "raw"
MODELS = ROOT / "models"
META = MODELS / "models_metadata.json"
PROCESSED = ROOT / "processed_datasets"
RANDOM_STATE = 42
SOURCE_PRIORITY = {"PhishTank": 0, "UCI PhiUSIIL": 1, "Tranco (weak legitimate label)": 2}


def _parse_url(value: str):
    value = str(value or "").strip()
    if not value:
        return None
    candidate = value if "://" in value else "https://" + value
    try:
        parsed = urlsplit(candidate)
        host = (parsed.hostname or "").lower().rstrip(".")
        if not host:
            return None
        port = parsed.port
    except ValueError:
        return None
    return parsed, host, port


def _host(url: str) -> str:
    parsed = _parse_url(url)
    if not parsed:
        return ""
    host = parsed[1]
    return host[4:] if host.startswith("www.") else host


def _canonical_url(url: str) -> str:
    """Normalize only URL syntax for exact-duplicate detection; preserve path/query."""
    parsed_info = _parse_url(url)
    if not parsed_info:
        return ""
    parsed, host, port = parsed_info
    scheme = (parsed.scheme or "https").lower()
    if host.startswith("[") and host.endswith("]"):
        host_part = host
    elif ":" in host:
        host_part = f"[{host}]"
    else:
        host_part = host
    default_port = (scheme == "https" and port == 443) or (scheme == "http" and port == 80)
    netloc = host_part if not port or default_port else f"{host_part}:{port}"
    path = parsed.path or "/"
    return urlunsplit((scheme, netloc, path, parsed.query, ""))


def load_sources() -> tuple[pd.DataFrame, dict]:
    """Load every eligible record from all three source files; no row cap."""
    frames: list[pd.DataFrame] = []
    raw_counts: dict[str, int] = {}

    uci_path = RAW / "PhiUSIIL_Phishing_URL_Dataset.csv"
    phish_path = RAW / "verified_online.csv"
    tranco_path = RAW / "top-1m.csv"
    for path in (uci_path, phish_path, tranco_path):
        if not path.exists():
            raise FileNotFoundError(f"Required dataset is missing: {path}")

    print("[1/5] Loading every PhiUSIIL record ...", flush=True)
    uci = pd.read_csv(uci_path, usecols=["URL", "label"])
    raw_counts["UCI PhiUSIIL"] = int(len(uci))
    uci = uci.dropna(subset=["URL", "label"])
    uci["url"] = uci["URL"].astype(str).str.strip()
    # PhiUSIIL label: 1=legitimate, 0=phishing. Project convention: inverse.
    uci["label"] = 1 - pd.to_numeric(uci["label"], errors="coerce").astype("Int64")
    uci = uci.dropna(subset=["label"])
    uci["label"] = uci["label"].astype("int8")
    uci = uci[uci["label"].isin([0, 1])]
    uci["source_dataset"] = "UCI PhiUSIIL"
    frames.append(uci[["url", "label", "source_dataset"]])

    print("[2/5] Loading every verified-and-online PhishTank record ...", flush=True)
    phish = pd.read_csv(phish_path, usecols=lambda c: c in {"url", "verified", "online"})
    raw_counts["PhishTank"] = int(len(phish))
    if "url" not in phish.columns:
        raise ValueError("PhishTank CSV has no url column.")
    if "verified" in phish.columns:
        phish = phish[phish["verified"].astype(str).str.strip().str.lower().eq("yes")]
    if "online" in phish.columns:
        phish = phish[phish["online"].astype(str).str.strip().str.lower().eq("yes")]
    phish = phish.dropna(subset=["url"])
    phish["url"] = phish["url"].astype(str).str.strip()
    phish["label"] = np.int8(1)
    phish["source_dataset"] = "PhishTank"
    frames.append(phish[["url", "label", "source_dataset"]])

    print("[3/5] Loading the COMPLETE Tranco file (not just the first 1,000/60,000) ...", flush=True)
    tranco = pd.read_csv(tranco_path, header=None, names=["rank", "domain"], usecols=[0, 1], dtype={"rank": "int32", "domain": "string"})
    raw_counts["Tranco"] = int(len(tranco))
    tranco = tranco.dropna(subset=["domain"])
    tranco["url"] = "https://" + tranco["domain"].astype(str).str.strip().str.rstrip("/") + "/"
    tranco["label"] = np.int8(0)
    tranco["source_dataset"] = "Tranco (weak legitimate label)"
    frames.append(tranco[["url", "label", "source_dataset"]])

    data = pd.concat(frames, ignore_index=True)
    data["url"] = data["url"].astype(str).str.strip()
    data["host"] = data["url"].map(_host)
    data["canonical_url"] = data["url"].map(_canonical_url)
    before_valid = len(data)
    data = data[(data["host"] != "") & (data["canonical_url"] != "")].copy()
    invalid_removed = before_valid - len(data)

    # Keep Tranco rows even when another source has a different URL on the same
    # host: the classifier predicts URL-level labels, and distinct paths are not
    # duplicates. The hostname-grouped split keeps those URLs in one partition.
    stronger_hosts = set(data.loc[data["source_dataset"].ne("Tranco (weak legitimate label)"), "host"])
    tranco_mask = data["source_dataset"].eq("Tranco (weak legitimate label)")
    tranco_host_overlap_retained = int((tranco_mask & data["host"].isin(stronger_hosts)).sum())

    # Resolve exact URL duplicates using source priority: PhishTank > UCI > Tranco.
    # If UCI itself has contradictory labels for the exact same URL, discard that
    # ambiguous URL instead of silently choosing a class.
    uci_rows = data[data["source_dataset"].eq("UCI PhiUSIIL")]
    ambiguous_uci_urls = set(
        uci_rows.groupby("canonical_url")["label"].nunique().loc[lambda x: x > 1].index
    )
    ambiguous_removed = int(data["canonical_url"].isin(ambiguous_uci_urls).sum())
    data = data[~data["canonical_url"].isin(ambiguous_uci_urls)].copy()
    data["_priority"] = data["source_dataset"].map(SOURCE_PRIORITY)
    data = data.sort_values(["_priority", "canonical_url"], kind="stable")
    before_dedupe = len(data)
    data = data.drop_duplicates(subset=["canonical_url"], keep="first").copy()
    exact_duplicates_removed = before_dedupe - len(data)
    data = data.drop(columns=["_priority", "canonical_url"]).reset_index(drop=True)

    manifest = {
        "raw_rows": raw_counts,
        "raw_total_rows": int(sum(raw_counts.values())),
        "invalid_or_unparseable_removed": int(invalid_removed),
        "tranco_host_overlaps_retained": int(tranco_host_overlap_retained),
        "ambiguous_exact_uci_urls_removed": ambiguous_removed,
        "exact_normalized_url_duplicates_removed": int(exact_duplicates_removed),
        "cleaned_rows": int(len(data)),
        "cleaned_source_counts": {str(k): int(v) for k, v in data["source_dataset"].value_counts().items()},
        "cleaned_class_counts": {
            "legitimate_candidate": int((data["label"] == 0).sum()),
            "phishing": int((data["label"] == 1).sum()),
        },
        "deduplication_policy": "Exact normalized URL deduplication only; preserve different URLs/paths on the same host; PhishTank > UCI > Tranco source priority for exact URL conflicts; hostname grouped train/test split.",
        "label_policy": {"0": "legitimate candidate (Tranco is weak evidence)", "1": "phishing"},
    }
    if data.empty or data["label"].nunique() != 2:
        raise RuntimeError("After cleaning, both classes are required. Check the raw datasets and label formats.")
    return data, manifest



def select_balanced_training_sample(data: pd.DataFrame, per_class: int = 10_000, seed: int = RANDOM_STATE) -> tuple[pd.DataFrame, dict]:
    """Select a balanced, higher-confidence 1:1 sample without host overlap.

    Legitimate class: UCI PhiUSIIL records explicitly labelled legitimate.
    Phishing class: half verified/online PhishTank and half UCI PhiUSIIL phishing.
    Tranco is loaded and audited, but deliberately excluded from model labels because
    popularity is not proof that a URL is safe. One URL per normalized host is kept
    to reduce near-duplicate/domain leakage and make the held-out test more honest.
    """
    if per_class < 100:
        raise ValueError("per_class must be at least 100 for a useful evaluation.")
    rng = np.random.default_rng(seed)

    def one_per_host(frame: pd.DataFrame) -> pd.DataFrame:
        # Randomize before dropping host duplicates so the selected URL is not
        # systematically the first row in source-file order.
        shuffled = frame.sample(frac=1, random_state=seed).drop_duplicates("host", keep="first")
        return shuffled

    legit_pool = data[(data.label == 0) & (data.source_dataset == "UCI PhiUSIIL")].copy()
    legit_pool = one_per_host(legit_pool)
    if len(legit_pool) < per_class:
        raise RuntimeError(f"Only {len(legit_pool)} unique-host UCI legitimate URLs; need {per_class}.")
    legit = legit_pool.sample(n=per_class, random_state=seed)

    phish_per_source = per_class // 2
    phishtank_pool = one_per_host(data[(data.label == 1) & (data.source_dataset == "PhishTank") & (~data.host.isin(set(legit.host)))].copy())
    if len(phishtank_pool) < phish_per_source:
        raise RuntimeError("Not enough unique-host verified PhishTank URLs for the requested balanced sample.")
    phishtank = phishtank_pool.sample(n=phish_per_source, random_state=seed)
    used_hosts = set(phishtank.host)

    uci_phish_pool = data[(data.label == 1) & (data.source_dataset == "UCI PhiUSIIL") & (~data.host.isin(used_hosts | set(legit.host)))].copy()
    uci_phish_pool = one_per_host(uci_phish_pool)
    if len(uci_phish_pool) < per_class - phish_per_source:
        raise RuntimeError("Not enough unique-host UCI phishing URLs for the requested balanced sample.")
    uci_phish = uci_phish_pool.sample(n=per_class - phish_per_source, random_state=seed)

    sample = pd.concat([legit, phishtank, uci_phish], ignore_index=True)
    sample = sample.sample(frac=1, random_state=seed).reset_index(drop=True)
    if sample.host.duplicated().any() or sample.label.value_counts().to_dict() != {0: per_class, 1: per_class}:
        raise RuntimeError("Balanced sample validation failed: class balance or unique-host condition was violated.")

    audit = {
        "sampling_strategy": "Balanced 10k/10k high-confidence sample; one URL per normalized host; fixed random seed; no feature-based cherry-picking.",
        "per_class": int(per_class),
        "random_seed": int(seed),
        "selected_rows": int(len(sample)),
        "selected_class_counts": {"legitimate_candidate": int((sample.label == 0).sum()), "phishing": int((sample.label == 1).sum())},
        "selected_source_counts": {str(k): int(v) for k, v in sample.source_dataset.value_counts().items()},
        "unique_hosts": int(sample.host.nunique()),
        "legitimate_label_source": "UCI PhiUSIIL explicit legitimate class only; Tranco excluded as popularity is not proof of safety.",
        "phishing_label_sources": {"PhishTank": int((sample.source_dataset == "PhishTank").sum()), "UCI PhiUSIIL": int(((sample.source_dataset == "UCI PhiUSIIL") & (sample.label == 1)).sum())},
    }
    return sample, audit

def make_models():
    return {
        "random_forest": ("Random Forest", RandomForestClassifier(
            n_estimators=140, max_depth=24, min_samples_leaf=2,
            class_weight="balanced", n_jobs=2, random_state=RANDOM_STATE)),
        "hist_gradient_boosting": ("Histogram Gradient Boosting", HistGradientBoostingClassifier(
            max_iter=160, learning_rate=0.08, max_leaf_nodes=25,
            l2_regularization=1.0, random_state=RANDOM_STATE)),
        "logistic_regression": ("Logistic Regression", Pipeline([
            ("scaler", StandardScaler()),
            ("classifier", LogisticRegression(max_iter=1200, class_weight="balanced", random_state=RANDOM_STATE)),
        ])),
    }


def write_processed_lists(data: pd.DataFrame) -> None:
    """Write requested plain-text URL lists plus provenance-preserving CSVs."""
    PROCESSED.mkdir(parents=True, exist_ok=True)
    legit = data.loc[data["label"].eq(0)]
    phish = data.loc[data["label"].eq(1)]
    (PROCESSED / "legitimate_urls.txt").write_text("\n".join(legit["url"].astype(str)) + "\n", encoding="utf-8")
    (PROCESSED / "phishing.txt").write_text("\n".join(phish["url"].astype(str)) + "\n", encoding="utf-8")
    # Keep CSV audit files so every URL's source and label can be traced.
    legit[["url", "label", "source_dataset", "host"]].to_csv(PROCESSED / "legitimate_urls.csv", index=False)
    phish[["url", "label", "source_dataset", "host"]].to_csv(PROCESSED / "phishing_urls.csv", index=False)


def build_features(data: pd.DataFrame, progress: bool = True) -> pd.DataFrame:
    urls = data["url"].astype(str).tolist()
    total = len(urls)
    rows = []
    chunk = 100_000
    for start in range(0, total, chunk):
        batch = urls[start:start + chunk]
        rows.extend(fe.extract_features(url) for url in batch)
        if progress:
            print(f"  extracted {min(start + len(batch), total):,}/{total:,} URLs", flush=True)
    return pd.DataFrame(rows, columns=fe.FEATURE_NAMES, dtype=np.float32)


def _source_metrics(source_frame: pd.DataFrame, y_true, y_pred, y_prob) -> dict:
    out = {}
    source_values = source_frame["source_dataset"].reset_index(drop=True)
    yt = np.asarray(y_true)
    yp = np.asarray(y_pred)
    pp = np.asarray(y_prob)
    for source in sorted(source_values.unique()):
        mask = source_values.eq(source).to_numpy()
        ys, ps, probs = yt[mask], yp[mask], pp[mask]
        item = {
            "n_test": int(mask.sum()),
            "actual_label_counts": {
                "legitimate_candidate": int((ys == 0).sum()),
                "phishing": int((ys == 1).sum()),
            },
            "accuracy_or_single_class_hit_rate": round(float(accuracy_score(ys, ps)), 5),
        }
        if (ys == 1).any():
            item["phishing_recall"] = round(float(recall_score(ys, ps, pos_label=1, zero_division=0)), 5)
        if (ys == 0).any():
            item["legitimate_specificity"] = round(float(recall_score(ys, ps, pos_label=0, zero_division=0)), 5)
        if np.unique(ys).size == 2:
            item["roc_auc"] = round(float(roc_auc_score(ys, probs)), 5)
        out[source] = item
    return out


def run_training(save: bool = True, progress: bool = True, data: pd.DataFrame | None = None, manifest: dict | None = None, X_precomputed: pd.DataFrame | None = None) -> dict:
    started = time.time()
    MODELS.mkdir(parents=True, exist_ok=True)
    PROCESSED.mkdir(parents=True, exist_ok=True)
    if data is None or manifest is None:
        data, manifest = load_sources()
    write_processed_lists(data)
    if progress:
        print(f"Cleaned dataset: {len(data):,} unique URLs", flush=True)
        print("By source:", manifest["cleaned_source_counts"], flush=True)
        print("By class:", manifest["cleaned_class_counts"], flush=True)
        print("[4/5] Extracting URL features ...", flush=True)
    X = X_precomputed if X_precomputed is not None else build_features(data, progress=progress)
    y = data["label"].astype("int8").reset_index(drop=True)
    groups = data["host"].astype(str).reset_index(drop=True)
    splitter = GroupShuffleSplit(n_splits=1, test_size=0.20, random_state=RANDOM_STATE)
    train_idx, test_idx = next(splitter.split(X, y, groups))
    X_train, X_test = X.iloc[train_idx], X.iloc[test_idx]
    y_train, y_test = y.iloc[train_idx], y.iloc[test_idx]
    if y_train.nunique() != 2 or y_test.nunique() != 2:
        raise RuntimeError("Hostname-grouped split did not contain both classes. Review data and split policy.")
    if progress:
        print(f"[5/5] Training on {len(train_idx):,}; testing on {len(test_idx):,} host-grouped records ...", flush=True)

    models_meta = {}
    for name, (display, model) in make_models().items():
        if progress:
            print(f"Training {display} ...", flush=True)
        model.fit(X_train, y_train)
        pred = model.predict(X_test)
        prob = model.predict_proba(X_test)[:, 1]
        cm = confusion_matrix(y_test, pred, labels=[0, 1])
        metrics = {
            "test_accuracy": round(float(accuracy_score(y_test, pred)), 5),
            "test_precision": round(float(precision_score(y_test, pred, zero_division=0)), 5),
            "test_recall": round(float(recall_score(y_test, pred, zero_division=0)), 5),
            "test_f1": round(float(f1_score(y_test, pred, zero_division=0)), 5),
            "test_roc_auc": round(float(roc_auc_score(y_test, prob)), 5),
            "confusion_matrix": cm.tolist(),
            "classification_report": classification_report(y_test, pred, labels=[0, 1], target_names=["legitimate_candidate", "phishing"], output_dict=True, zero_division=0),
            "source_test_metrics": _source_metrics(data.iloc[test_idx], y_test, pred, prob),
        }
        if save:
            joblib.dump(model, MODELS / f"{name}.sav", compress=3)
        models_meta[name] = {"display_name": display, "metrics": metrics}
        if progress:
            print(f"  accuracy={metrics['test_accuracy']:.5f} f1={metrics['test_f1']:.5f} auc={metrics['test_roc_auc']:.5f}", flush=True)

    default = max(models_meta, key=lambda k: (models_meta[k]["metrics"]["test_f1"], models_meta[k]["metrics"]["test_roc_auc"]))
    metadata = {
        "project": "PhishBuster",
        "author": "Anson D'Souza",
        "trained_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "python_version": platform.python_version(),
        "sklearn_version": sklearn.__version__,
        "numpy_version": np.__version__,
        "pandas_version": pd.__version__,
        "random_state": RANDOM_STATE,
        "split_method": "80/20 GroupShuffleSplit by normalized hostname; same host never crosses train/test",
        "n_samples": int(len(data)),
        "n_train": int(len(train_idx)),
        "n_test": int(len(test_idx)),
        "class_counts": manifest["cleaned_class_counts"],
        "source_counts": manifest["cleaned_source_counts"],
        "dataset_audit": manifest,
        "class_files": {
            "legitimate": "processed_datasets/legitimate_urls.txt",
            "phishing": "processed_datasets/phishing.txt",
            "legitimate_audit": "processed_datasets/legitimate_urls.csv",
            "phishing_audit": "processed_datasets/phishing_urls.csv",
        },
        "feature_names": fe.FEATURE_NAMES,
        "feature_descriptions": dict(fe.FEATURE_DESCRIPTIONS),
        "default_model": default,
        "models": models_meta,
        "label_definition": {"0": "legitimate candidate (Tranco ranking is weak evidence, not proof of safety)", "1": "verified/reported phishing or PhiUSIIL phishing label"},
        "limitations": [
            "Tranco is a popularity ranking and is used only as a weak legitimate-candidate label.",
            "PhishTank contributes phishing-only rows; its source-specific test score is a hit rate, not a two-class accuracy.",
            "The model analyzes URL text only; it does not fetch pages, inspect HTML, DNS, TLS, redirects or live content.",
            "Metrics are held-out dataset metrics and do not guarantee real-world detection performance.",
        ],
        "training_seconds": round(time.time() - started, 2),
    }
    if save:
        META.write_text(json.dumps(metadata, indent=2), encoding="utf-8")
        (PROCESSED / "dataset_manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    if progress:
        print(f"\nTraining complete. Default model: {default}", flush=True)
        print(f"Total cleaned unique URLs: {len(data):,}; train: {len(train_idx):,}; test: {len(test_idx):,}", flush=True)
        print(f"Saved models and metadata in {MODELS}", flush=True)
    return {"data": data, "X": X, "y": y, "train_idx": train_idx, "test_idx": test_idx, "metadata": metadata}


def main() -> None:
    # Load and audit every row in the three source datasets, then train the shipped
    # production models on a balanced, higher-confidence 10k-per-class sample.
    full_data, full_audit = load_sources()
    sample, sample_audit = select_balanced_training_sample(full_data, per_class=10_000)
    manifest = {
        **full_audit,
        **sample_audit,
        "full_population_audit": full_audit,
        "cleaned_rows": int(len(sample)),
        "cleaned_class_counts": sample_audit["selected_class_counts"],
        "cleaned_source_counts": sample_audit["selected_source_counts"],
    }
    run_training(save=True, progress=True, data=sample, manifest=manifest)


if __name__ == "__main__":
    main()
