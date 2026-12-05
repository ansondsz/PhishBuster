
# 🛡️ PhishBuster
![Python](https://img.shields.io/badge/Python-3.13-3776AB?style=flat&logo=python&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-Framework-000000?style=flat&logo=nextdotjs)
![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?style=flat&logo=fastapi&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-Frontend-3178C6?style=flat&logo=typescript&logoColor=white)
![Scikit-learn](https://img.shields.io/badge/scikit--learn-ML-F7931E?style=flat&logo=scikitlearn&logoColor=white)
![XGBoost](https://img.shields.io/badge/XGBoost-ML-168ACD?style=flat)
![License](https://img.shields.io/badge/License-MIT-green)
![Version](https://img.shields.io/badge/Version-1.0.0-8055CE)

**Check the link. Then decide.**

PhishBuster is a machine learning-based phishing URL
detection system that identifies potentially malicious
URLs using lexical URL features and four trained
machine learning models.

The application analyzes URL text without contacting
or visiting the target website.

## Application Preview

### PhishBuster Dashboard

A modern, interactive dashboard for machine learning-powered phishing URL detection.

![PhishBuster Dashboard](screenshots/dashboard.png)

### URL Detection Results

| Legitimate Prediction | Phishing Prediction |
| :---: | :---: |
| ![Legitimate Result](screenshots/legitimate-result.png) | ![Phishing Result](screenshots/phishing-result.png) |

### URL Security & Multi-Model Analysis

Compare predictions across multiple machine learning models and examine URL-based security indicators.

![Multi-Model Analysis](screenshots/model-analysis.png)

### Model Performance

Explore model evaluation metrics, including accuracy, F1 score, ROC AUC, and training and testing statistics.

![Model Performance](screenshots/model-performance.png)

### Scan Statistics & History

Track previous URL scans, prediction results, and overall scanning statistics.

![Scan History](screenshots/scan-history.png)

---

## ✨ Features

- Phishing and legitimate URL classification
- Four trained machine learning models
- Dynamic prediction probabilities
- Multi-model prediction comparison
- Model agreement analysis
- URL security analysis
- Automatic HTTPS normalization
- Model performance dashboard
- Dynamic scan statistics
- Persistent scan history
- Responsive purple and lavender user interface

## 🧠 Machine Learning Models

- Logistic Regression
- Random Forest
- Histogram Gradient Boosting
- XGBoost

All trained models are included in the project.
Retraining is not required to run the application.

## 🛠️ Technology Stack

| Component | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | CSS |
| Backend | Python, FastAPI |
| Machine Learning | Scikit-learn, XGBoost |
| Data Processing | Pandas, NumPy |
| Research and Training | Jupyter Notebook |
| Visualization | Matplotlib |
| Scan History | Browser Local Storage |

## 🚀 Installation and Setup

### Prerequisites

- Python 3.13
- Node.js 22
- Visual Studio Code (recommended)

### 1. Start the Backend

Open a terminal from the project root.

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

### 2. Start the Frontend

Open a second terminal from the project root.

```powershell
cd frontend
npm ci
npm run dev
```

### 3. Access the Application

- Web Application: http://localhost:3000
- Backend API: http://localhost:8000
- API Documentation: http://localhost:8000/docs

## 🔬 Model Training (Optional)

Open a third terminal from the project root.

```powershell
.\backend\.venv\Scripts\Activate.ps1
python -m pip install -r notebooks/requirements.txt
python -m jupyter lab
```

Run notebooks 01–10 in order, with the API stopped
during training.

Notebook 09 publishes model metadata. Restart the
API after training.

Original model artifacts are available in
`backend/original_models`.

Use these artifacts with the original feature
extractor, not the changed normalization.

## 📊 Data and Evaluation

The project uses data from the following sources:

- UCI
- Verified online PhishTank records
- Tranco popularity rankings

UCI and verified online PhishTank records supply
labels. Tranco is used as an unlabelled popularity
stress test.

Dataset and evaluation locations:

| Directory | Description |
|---|---|
| datasets/raw | Raw CSV datasets |
| datasets/processed | Processed datasets |
| datasets/splits | Shared holdout splits |
| results/graphs | Evaluation and presentation graphs |

Independent labelled records exclude all sampled
hostnames but originate from the same source
snapshots, rather than a prospective external dataset.

Model performance is evaluated using metrics such
as accuracy, precision, recall, F1 score and ROC AUC.

## 🧪 Testing

From the backend directory:

```powershell
python -m pip install -r requirements-dev.txt
python -m pytest -q
```

## ⚠️ Disclaimer

PhishBuster is developed for educational, research
and cybersecurity awareness purposes.

- The classifier analyzes URL text only.
- No target website is contacted during scanning.
- Predictions are not guarantees of website safety.
- Model probabilities are not calibrated estimates
  of real-world risk.
- HTTPS alone does not establish website legitimacy.
- Do not visit suspected phishing URLs.

## 👨‍💻 Developer

**Anson D Souza**

Original developer of PhishBuster.

## 📄 License and Attribution

This project is licensed under the MIT License.
See the [LICENSE](LICENSE) file for details.

You are welcome to use, modify and distribute
PhishBuster in accordance with the license terms.

If you use, modify or build upon this project,
please acknowledge the original developer using
the following attribution:

> Based on PhishBuster, originally developed
> by Anson D Souza.

Please retain the original copyright and license
notices in accordance with the MIT License.

Copyright © 2026 Anson D Souza.

---

**PhishBuster — Check the link. Then decide.**

Designed and developed by Anson D Souza.
