# PhishBuster backend

FastAPI API, URL lexical feature extraction, dataset preparation, model training and tests.

## Required datasets

Place all three CSV files in `raw_datasets/`:

- `PhiUSIIL_Phishing_URL_Dataset.csv`
- `verified_online.csv`
- `top-1m.csv`

## Train

From this directory run:

```powershell
python train.py
```

The script audits all rows from the three source files, then selects a balanced 20,000-URL high-confidence sample: 10,000 UCI legitimate URLs and 10,000 phishing URLs (5,000 verified/online PhishTank and 5,000 UCI phishing). It keeps one URL per hostname and creates an 80/20 hostname-grouped split. It trains Random Forest, Histogram Gradient Boosting and Logistic Regression, saves three model files and metadata, and exports the balanced class lists and provenance CSVs.

All three raw datasets are required; training stops if any file is missing. The complete supplied Tranco top-1m file is read and audited, but deliberately excluded from the balanced training sample because a popularity ranking is not proof that a URL is safe.

## Run API

```powershell
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

## Test

```powershell
python -m pip install -r requirements-dev.txt
python -m pytest -q
```

The model artifacts are serialized with scikit-learn 1.8.0. Keep that version pinned when loading them, or retrain after changing the scikit-learn version.

## Balanced three-source training outputs

`python train.py` reads and audits all three source datasets, then trains on 10,000 legitimate and 10,000 phishing URLs. The legitimate class comes from UCI PhiUSIIL's explicit legitimate label. The phishing class is split evenly between verified/online PhishTank and UCI PhiUSIIL phishing labels. The model sample has one URL per hostname; 16,000 train and 4,000 test rows are separated by hostname. Tranco is audited but excluded from model training due its weak safe-label evidence.

The bundled test metrics are in `models/models_metadata.json`. Current scores: Random Forest accuracy 98.925%, F1 98.916%; Histogram Gradient Boosting accuracy 98.900%, F1 98.888%; Logistic Regression accuracy 97.150%, F1 97.108%. Random Forest is the default by held-out F1. These scores describe this benchmark sample and are not a guarantee of live-web performance.

For notebook walkthroughs, use `../notebooks/FeatureExtraction.ipynb`, `../notebooks/Phishing_Website_Detection_featureExtraction.ipynb`, `../notebooks/DecisionTree_Classifier.ipynb`, and `../notebooks/RandomForest_Classifier.ipynb`. The canonical combined audit is `../notebooks/Three_Dataset_Training_and_Evaluation.ipynb`.
