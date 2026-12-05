"""Download the UCI PhiUSIIL dataset into raw_datasets using the official UCI API.

Run from backend: python scripts/download_dataset.py
"""
from pathlib import Path
import pandas as pd
from ucimlrepo import fetch_ucirepo

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "raw_datasets" / "PhiUSIIL_Phishing_URL_Dataset.csv"

def main():
    print("Fetching UCI dataset 967 (PhiUSIIL Phishing URL Dataset) ...")
    dataset = fetch_ucirepo(id=967)
    features = dataset.data.features
    targets = dataset.data.targets
    if "URL" not in features.columns:
        raise ValueError("The downloaded UCI data did not include the expected URL feature.")
    target = targets.iloc[:, 0].rename("label")
    frame = pd.concat([features[["URL"]].reset_index(drop=True), target.reset_index(drop=True)], axis=1)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    frame.to_csv(OUT, index=False)
    print(f"Saved {len(frame):,} records to {OUT}")

if __name__ == "__main__":
    main()
