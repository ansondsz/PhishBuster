
"use client";

import type { ScanResult } from "@/lib/types";
import FeaturesTable from "./FeaturesTable";

export default function ResultCard({
  result,
}: {
  result: ScanResult;
}) {
  const phishing = result.is_phishing;

  const phishingProbability =
    result.probabilities.phishing * 100;

  const legitimateProbability =
    result.probabilities.legitimate * 100;

  const mainProbability = phishing
    ? phishingProbability
    : legitimateProbability;

  const secondaryProbability = phishing
    ? legitimateProbability
    : phishingProbability;

  const resultColor = phishing
    ? "#dc2626"
    : "#15803d";

  return (
    <section
      className={`result-card new-result-card ${
        phishing ? "is-phishing" : "is-legit"
      }`}
      aria-live="polite"
    >
      <div className="new-result-grid">
        <div className="result-summary">
          <svg
            className="result-shield"
            viewBox="0 0 64 72"
            fill="none"
            stroke="currentColor"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M32 4 59 15v19
              c0 16-11 27-27 34
              C16 61 5 50 5 34V15Z" />

            {phishing ? (
              <>
                <path d="M32 21v19" />
                <circle cx="32" cy="51" r="1.5" />
              </>
            ) : (
              <path d="m19 35 9 9 18-21" />
            )}
          </svg>

          <div>
            <div className="scan-result-title">
              Scan Result
            </div>

            <div className="result-label">
              {phishing ? "Phishing" : "Legitimate"}
            </div>

            <p>
              {phishing
                ? "This URL is likely a phishing website."
                : "This URL appears to be legitimate."}
            </p>
          </div>
        </div>

        <div className="result-probability">
          <span style={{ color: resultColor }}>
            {phishing
              ? "Phishing Probability"
              : "Legitimate Probability"}
          </span>

          <strong style={{ color: resultColor }}>
            {mainProbability.toFixed(1)}%
          </strong>

          <small>
            {phishing ? "Legitimate" : "Phishing"}:{" "}
            {secondaryProbability.toFixed(1)}%
          </small>
        </div>
      </div>

      <div className="result-meta">
        <span className="chip">
          {result.model_display_name}
        </span>

        <span className="result-url mono">
          {result.url}
        </span>
      </div>

      <p className="analysis-note">
        URL-based prediction, not a guarantee of safety.
      </p>

      <FeaturesTable features={result.features} />
    </section>
  );
}
