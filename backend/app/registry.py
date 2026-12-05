"""Load trained PhishBuster models and serve URL predictions."""
from __future__ import annotations
import json
from functools import lru_cache
from pathlib import Path
import joblib
import pandas as pd
import featureExtraction as fe

BACKEND_ROOT = Path(__file__).resolve().parents[1]
MODELS_DIR = BACKEND_ROOT / "models"
METADATA_PATH = MODELS_DIR / "models_metadata.json"

class ModelNotFoundError(KeyError):
    pass

class Registry:
    def __init__(self):
        if not METADATA_PATH.exists():
            raise FileNotFoundError(f"Missing model metadata at {METADATA_PATH}. Run `python train.py` from backend first.")
        self.metadata = json.loads(METADATA_PATH.read_text(encoding="utf-8"))
        self.feature_names = self.metadata["feature_names"]
        self.default_model = self.metadata["default_model"]
        self._models = {}
        for name in self.metadata["models"]:
            path = MODELS_DIR / f"{name}.sav"
            if path.exists():
                self._models[name] = joblib.load(path)
        if not self._models:
            raise RuntimeError("No trained model files were found. Run `python train.py`.")
        if self.default_model not in self._models:
            self.default_model = next(iter(self._models))

    @property
    def available(self):
        return list(self._models)

    def models_info(self):
        return [{"name": n, "display_name": self.metadata["models"][n].get("display_name", n),
                 "metrics": self.metadata["models"][n].get("metrics", {}),
                 "is_default": n == self.default_model} for n in self.available]

    def predict(self, url: str, model_name: str | None = None):
        name = model_name or self.default_model
        if name not in self._models:
            raise ModelNotFoundError(name)
        url = fe._normalize(url)
        from urllib.parse import urlsplit
        parsed = urlsplit(url)
        if parsed.scheme.lower() not in {"http", "https"} or not parsed.hostname or any(c.isspace() for c in url) or ("." not in parsed.hostname and ":" not in parsed.hostname):
            raise ValueError("Enter a valid HTTP or HTTPS URL.")
        _ = parsed.port
        features = fe.extract_features(url)
        frame = pd.DataFrame([[features[c] for c in self.feature_names]], columns=self.feature_names)
        model = self._models[name]
        prediction = int(model.predict(frame)[0])
        proba = model.predict_proba(frame)[0]
        descriptions = fe.FEATURE_DESCRIPTIONS
        return {
            "url": url, "model": name,
            "model_display_name": self.metadata["models"][name].get("display_name", name),
            "is_phishing": bool(prediction),
            "label": "Phishing" if prediction else "Legitimate",
            "confidence": round(float(proba[prediction]), 4),
            "probabilities": {"legitimate": round(float(proba[0]), 4), "phishing": round(float(proba[1]), 4)},
            "features": [{"name": c, "value": float(features[c]), "description": descriptions.get(c, "")} for c in self.feature_names],
        }

@lru_cache(maxsize=1)
def get_registry():
    return Registry()
