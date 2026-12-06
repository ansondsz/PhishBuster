
"use client";

import type { ScanResult } from "@/lib/types";

export default function SecurityAnalysis({
  result,
}: {
  result: ScanResult;
}) {
  const parsed = new URL(result.url);
  const hostname = parsed.hostname;

  const https = parsed.protocol === "https:";
  const length = result.url.length;
  const isPhishing = result.is_phishing;

  const keywords = [
    "login", "verify", "secure", "account",
    "update", "password", "wallet", "signin",
    "confirm", "bank",
  ];

  const detected = keywords.filter((word) =>
    result.url.toLowerCase().includes(word)
  );

  const ipAddress =
    /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname) ||
    hostname.includes(":");

  const dots = hostname.split(".").length - 1;
  const manyDots = !ipAddress && dots > 3;

  const checks = [
    {
      text: https
        ? "HTTPS detected (not proof of safety)"
        : "Unencrypted HTTP protocol",
      risk: !https,
    },
    {
      text: `URL length (${length} characters)`,
      risk: length > 75,
    },
    {
      text: detected.length
        ? `Sensitive keywords (${detected.join(", ")})`
        : "No sensitive keywords detected",
      risk: detected.length > 0,
    },
    {
      text: manyDots
        ? "Multiple hostname components detected"
        : "No excessive hostname components",
      risk: manyDots,
    },
    {
      text: ipAddress
        ? "IP address used as hostname"
        : "No IP address in hostname",
      risk: ipAddress,
    },
  ];

  return (
    <section className="analysis-panel">
      <h2 className="analysis-heading">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="M12 2 3 6v6c0 5 4 8 9 10
            5-2 9-5 9-10V6Z" />
          <path d="m8 12 3 3 5-6" />
        </svg>
        URL Security Analysis
      </h2>

      <div className="security-checks">
        {checks.map((check, index) => (
          <div className="security-row" key={index}>
            <span
              className={`security-symbol ${
                check.risk ? "risk" : "neutral"
              }`}
              aria-hidden="true"
            >
              {check.risk ? "!" : "i"}
            </span>

            <span className="security-text">
              {check.text}
            </span>

            <span
              className={`security-badge ${
                check.risk ? "risk" : "neutral"
              }`}
            >
              {check.risk ? "Risk" : "Neutral"}
            </span>
          </div>
        ))}
      </div>

      <div
        className={`security-summary ${
          isPhishing ? "threat" : "informational"
        }`}
      >
        <div className="security-summary-heading">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 2 3 6v6c0 5 4 8 9 10
              5-2 9-5 9-10V6Z" />
            <path d="M12 8v4" />
            <path d="M12 16h.01" />
          </svg>

          <strong>
            {isPhishing
              ? "Potential Phishing Threat"
              : "Legitimate URL Prediction"}
          </strong>
        </div>

        <p>
          {isPhishing
            ? "The selected machine learning model has identified this URL as potentially malicious. Normal URL characteristics do not guarantee website safety."
            : "The selected machine learning model predicts this URL as legitimate. However, this prediction does not guarantee that the website is safe."}
        </p>
      </div>

      <p className="analysis-note">
        These are URL-based heuristic indicators, not live
        website verification or the model&apos;s exact reasoning.
        A risk indicator alone does not prove phishing.
      </p>
    </section>
  );
}
