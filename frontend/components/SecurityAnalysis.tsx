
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
        ? "HTTPS protocol detected"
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
        <svg viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="1.8">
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
                check.risk ? "risk" : "positive"
              }`}
            >
              {check.risk ? "!" : "✓"}
            </span>

            <span className="security-text">
              {check.text}
            </span>

            <span
              className={`security-badge ${
                check.risk ? "risk" : "positive"
              }`}
            >
              {check.risk ? "Risk" : "Positive"}
            </span>
          </div>
        ))}
      </div>

      <p className="analysis-note">
        URL-based security indicators, not proof of safety
        or the model's exact reasoning.
      </p>
    </section>
  );
}
