# coding: utf-8
"""Tests that the saved models load and behave sensibly via the registry."""

import json
from pathlib import Path

import pytest

import featureExtraction as fe
from app.registry import Registry

ROOT = Path(__file__).resolve().parents[1]
MODELS_DIR = ROOT / "models"
METADATA_PATH = MODELS_DIR / "models_metadata.json"


@pytest.fixture(scope="module")
def registry():
    return Registry()


def test_metadata_exists_and_matches_feature_layout():
    assert METADATA_PATH.exists(), "Run `python train.py` to create the models."
    meta = json.loads(METADATA_PATH.read_text(encoding="utf-8"))
    assert meta["feature_names"] == fe.FEATURE_NAMES


def test_all_models_loaded(registry):
    assert len(registry.available) >= 1
    assert registry.default_model in registry.available


def test_every_model_predicts_binary(registry):
    for name in registry.available:
        result = registry.predict("http://paypal.secure-login.tk/verify", name)
        assert result["is_phishing"] in (True, False)
        p = result["probabilities"]
        assert abs(p["legitimate"] + p["phishing"] - 1.0) < 1e-6
        assert len(result["features"]) == len(fe.FEATURE_NAMES)


def test_unknown_model_raises(registry):
    from app.registry import ModelNotFoundError

    with pytest.raises(ModelNotFoundError):
        registry.predict("http://example.com", "does_not_exist")


def test_default_model_returns_valid_scores_for_varied_urls(registry):
    samples = [
        "https://www.google.com/",
        "https://example.com/",
        "http://paypal.secure-login.tk/webscr?cmd=verify-account",
        "http://bit.ly/3xYzAbc",
    ]
    for url in samples:
        result = registry.predict(url)
        assert isinstance(result["is_phishing"], bool)
        assert result["label"] in {"Phishing", "Legitimate"}
        assert 0.0 <= result["confidence"] <= 1.0
        assert abs(result["probabilities"]["legitimate"] + result["probabilities"]["phishing"] - 1.0) < 1e-6


def test_bundled_models_use_balanced_high_confidence_sample_from_audited_sources():
    meta = json.loads(METADATA_PATH.read_text(encoding="utf-8"))
    assert meta["n_samples"] == 20_000
    assert meta["n_train"] + meta["n_test"] == 20_000
    assert meta["class_counts"] == {"legitimate_candidate": 10_000, "phishing": 10_000}
    assert set(meta["source_counts"]) == {"UCI PhiUSIIL", "PhishTank"}
    assert meta["dataset_audit"]["full_population_audit"]["raw_rows"]["Tranco"] == 1_000_000
    assert meta["dataset_audit"]["unique_hosts"] == 20_000
    for model in meta["models"].values():
        assert set(model["metrics"]["source_test_metrics"]) == {"UCI PhiUSIIL", "PhishTank"}


def test_cleaned_class_lists_match_metadata_counts():
    meta = json.loads(METADATA_PATH.read_text(encoding="utf-8"))
    legit_path = ROOT / "processed_datasets" / "legitimate_urls.txt"
    phish_path = ROOT / "processed_datasets" / "phishing.txt"
    assert sum(1 for _ in legit_path.open(encoding="utf-8")) == meta["class_counts"]["legitimate_candidate"]
    assert sum(1 for _ in phish_path.open(encoding="utf-8")) == meta["class_counts"]["phishing"]
