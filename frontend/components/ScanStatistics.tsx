
"use client";

import type { ScanHistoryEntry } from "@/lib/types";

interface Props {
  entries: ScanHistoryEntry[];
}

export default function ScanStatistics({
  entries,
}: Props) {
  const total = entries.length;

  const phishing = entries.filter(
    (entry) => entry.result.is_phishing
  ).length;

  const legitimate = total - phishing;

  return (
    <section className="stats-dashboard">
      <div className="stats-header">
        <div className="stats-header-icon">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          >
            <rect x="3" y="14" width="4" height="7" />
            <rect x="10" y="8" width="4" height="13" />
            <rect x="17" y="3" width="4" height="18" />
          </svg>
        </div>

        <div className="stats-header-copy">
          <h2>Scan Statistics</h2>
          <p>Overview of your URL scans</p>
        </div>

        <svg
          className="stats-header-wave"
          viewBox="0 0 400 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 100 Q100 100 160 45 T290 45 T400 20 V100Z"
            fill="#c4a0ff"
            opacity=".25"
          />
          <path
            d="M0 100 Q160 100 240 30 T400 40 V100Z"
            fill="#a66af5"
            opacity=".20"
          />
        </svg>
      </div>

      <div className="stats-cards">

        {/* Total scans */}
        <div className="stats-tile stats-total">
          <svg
            className="stats-tile-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m12 2 10 5-10 5L2 7Z" />
            <path d="m2 12 10 5 10-5" />
            <path d="m2 17 10 5 10-5" />
          </svg>

          <div className="stats-tile-copy">
            <span>Total Scans</span>
            <strong>{total}</strong>
          </div>
        </div>

        {/* Legitimate URLs */}
        <div className="stats-tile stats-legitimate">
          <svg
            className="stats-tile-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 2 21 6v6c0 5-4 8-9 10-5-2-9-5-9-10V6Z" />
            <path d="m8 12 3 3 5-6" />
          </svg>

          <div className="stats-tile-copy">
            <span>Legitimate URLs</span>
            <strong>{legitimate}</strong>
          </div>
        </div>

        {/* Phishing URLs */}
        <div className="stats-tile stats-phishing">
          <svg
            className="stats-tile-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 2 21 6v6c0 5-4 8-9 10-5-2-9-5-9-10V6Z" />
            <path d="M12 7v6" />
            <circle cx="12" cy="17" r=".6" />
          </svg>

          <div className="stats-tile-copy">
            <span>Phishing URLs</span>
            <strong>{phishing}</strong>
          </div>
        </div>

      </div>

      <div className="stats-footer">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        >
          <circle cx="12" cy="12" r="10" />
          <path d="M12 11v6" />
          <circle cx="12" cy="7" r=".5" />
        </svg>

        <span>Based on your saved scan history.</span>
      </div>
    </section>
  );
}
