# Raw datasets included with PhishBuster

All three source CSV files are bundled here and are required by `train.py`.

| File | Use in training |
|---|---|
| `PhiUSIIL_Phishing_URL_Dataset.csv` | Full UCI dataset containing both legitimate and phishing URLs. Source label 0 means phishing; source label 1 means legitimate. The pipeline converts this to the project convention. |
| `verified_online.csv` | PhishTank records filtered to verified and online; assigned phishing label 1. |
| `top-1m.csv` | The complete supplied Tranco top-1m file (up to 1,000,000 domains) is considered; assigned weak legitimate-candidate label 0. A ranking is not proof that a site is safe. |

## Project label convention

- `0` = legitimate candidate (Tranco is weak evidence, not proof of safety)
- `1` = phishing

The UCI labels are inverted when loaded. The PhishTank and Tranco labels are assigned according to their role above. Exact normalized URL duplicates are removed; different URLs/paths on the same host are retained; exact URL conflicts are resolved by source priority (PhishTank > UCI > Tranco). A hostname-grouped 80/20 train/test split prevents one host crossing partitions. Separate cleaned class files are written to `backend/processed_datasets/`.

## Sources and attribution

- UCI PhiUSIIL: https://archive.ics.uci.edu/dataset/967/phiusil-phishing-url-dataset — CC BY 4.0. Cite Prasad and Chandra and retain attribution when redistributing this dataset.
- PhishTank: https://www.phishtank.org/ — feed contents and usage remain subject to PhishTank's terms.
- Tranco: https://tranco-list.eu/ — preserve the list's provider information and applicable terms when redistributing or refreshing it.

The project's MIT license applies to project source code only, not to the dataset contents.
