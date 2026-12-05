
"use client";

import type { ScanResult } from "@/lib/types";

interface Props {
  results: ScanResult[];
  expectedCount: number;
  loading?: boolean;
}

export default function MultiModelAnalysis({
  results,
  expectedCount,
  loading,
}: Props) {
  const phishingCount = results.filter(
    (result) => result.is_phishing
  ).length;

  const legitimateCount =
    results.length - phishingCount;

  const complete = results.length === expectedCount;

  const agreement =
    phishingCount === results.length ||
    legitimateCount === results.length;

  const majorityCount = Math.max(
    phishingCount,
    legitimateCount
  );

  const agreementPercentage = results.length
    ? (majorityCount / results.length) * 100
    : 0;

  return (
    <section className="analysis-panel">
      <h2 className="analysis-heading">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <rect x="2" y="14" width="4" height="8" />
          <rect x="10" y="8" width="4" height="14" />
          <rect x="18" y="2" width="4" height="20" />
        </svg>
        Multi-model Analysis
      </h2>

      <p className="analysis-note">
        Prediction and probability by model
      </p>

      {loading && (
        <p>Comparing machine learning models...</p>
      )}

      <div className="model-comparison-list">
        {results.map((result) => {
          const phishing = result.is_phishing;

          const probability = phishing
            ? result.probabilities.phishing * 100
            : result.probabilities.legitimate * 100;

          const color = phishing
            ? "#dc2626"
            : "#15803d";

          const label = phishing
            ? "Phishing"
            : "Legitimate";

          return (
            <div
              className="model-comparison-row"
              key={result.model}
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "3px",
                }}
              >
                <span className="comparison-name">
                  {result.model_display_name}
                </span>

                <span
                  style={{
                    color,
                    fontSize: "0.75rem",
                    fontWeight: 700,
                  }}
                >
                  {label}
                </span>
              </div>

              <div
                className="comparison-track"
                role="meter"
                aria-label={`${result.model_display_name} ${label} probability`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={probability}
              >
                <div
                  className="comparison-fill"
                  style={{
                    width: `${probability}%`,
                    background: color,
                  }}
                />
              </div>

              <strong
                className="comparison-value"
                style={{ color }}
              >
                {probability.toFixed(1)}%
              </strong>
            </div>
          );
        })}
      </div>

      {results.length > 0 && (
        <div className="agreement-panel">
          <span className="agreement-icon">◎</span>

          <div>
            <strong>
              Model Agreement:{" "}
              {majorityCount} out of {results.length}
              {" "}({agreementPercentage.toFixed(0)}%)
            </strong>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "8px 16px",
                marginTop: "6px",
                fontSize: "0.8rem",
                fontWeight: 700,
              }}
            >
              <span style={{ color: "#15803d" }}>
                ● {legitimateCount} Legitimate
              </span>

              <span style={{ color: "#dc2626" }}>
                ● {phishingCount} Phishing
              </span>
            </div>

            <p>
              {!complete
                ? "Partial comparison"
                : agreement
                ? "Unanimous model agreement"
                : phishingCount === legitimateCount
                ? "Models are evenly divided"
                : "Models disagree on this URL"}
            </p>
          </div>
        </div>
      )}

      {!loading && !complete && (
        <p className="analysis-note">
          Some model results are unavailable.
          Scan again to retry.
        </p>
      )}
    </section>
  );
}
