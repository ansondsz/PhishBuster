# Dataset sources and attribution

PhishBuster is an independently organized project. The datasets below are external research/data resources and retain their own terms; including them does not make their contents original project code.

## UCI PhiUSIIL Phishing URL (Website) Dataset

- Authors: Arvind Prasad and Shalini Chandra.
- UCI record: https://archive.ics.uci.edu/dataset/967/phiusil%2Bphishing%2Burl%2Bdataset
- DOI: https://doi.org/10.1016/j.cose.2023.103545
- License: Creative Commons Attribution 4.0 International (CC BY 4.0).
- Dataset convention: label 0 = phishing; label 1 = legitimate. PhishBuster converts these to its internal convention.
- Status in this package: the complete supplied CSV is bundled in `backend/raw_datasets/PhiUSIIL_Phishing_URL_Dataset.csv` and used during the current training run.

Suggested citation: Prasad, A. & Chandra, S. (2024). PhiUSIIL Phishing URL (Website) [Dataset]. UCI Machine Learning Repository.

## Tranco top-domain ranking

- File: `backend/raw_datasets/top-1m.csv` (provided by the user).
- Project: Tranco list, https://tranco-list.eu/ and https://www.measuretheweb.org/tranco/
- Use in this project: the complete supplied ranking (up to 1,000,000 domains) is considered as weak legitimate-candidate data for model training. Ranking is not a safety certification or verified benign label.
- Preserve the provider's current terms and list identifier/date when redistributing or refreshing this file.

## PhishTank verified online feed

- File: `backend/raw_datasets/verified_online.csv` (provided by the user).
- Provider: PhishTank, https://www.phishtank.org/ and https://www.phishtank.org/developer_info.php
- Use in this project: records marked verified and online are treated as phishing examples.
- Feed records can change over time; record the retrieval date if refreshing the feed.

## Important

Do not remove dataset attribution when distributing the project. The MIT license in the project root applies to project code only, not to these external datasets.
