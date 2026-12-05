"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { ApiError, fetchModels, scanUrl } from "@/lib/api";
import type {
  ModelInfo,
  ModelsResponse,
  ScanResult,
  ScanHistoryEntry,
} from "@/lib/types";

import DashboardIcon from "@/components/DashboardIcon";
import ModelSelector from "@/components/ModelSelector";
import MetricsBar from "@/components/MetricsBar";
import ResultCard from "@/components/ResultCard";
import ScanHistory from "@/components/ScanHistory";
import SecurityAnalysis from "@/components/SecurityAnalysis";
import MultiModelAnalysis from "@/components/MultiModelAnalysis";
import ScanStatistics from "@/components/ScanStatistics";

const SCAN_HISTORY_KEY = "phishbuster-scan-history";
const MAX_SCAN_HISTORY = 50;

function BrandShield() {
 return <svg className="brand-shield" viewBox="0 0 64 72" aria-hidden="true" fill="none" stroke="#6515e8" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
 <path d="M32 4 58 14v17c0 16-10 28-26 37C16 59 6 47 6 31V14Z"/>
 <path d="m29 25 5-5a9 9 0 0 1 13 13l-7 7a9 9 0 0 1-13 0m8 7-5 5a9 9 0 0 1-13-13l7-7a9 9 0 0 1 13 0"/>
 </svg>;
}

function HeroArtwork() {
  return (
    <div className="hero-art" aria-hidden="true">
      <svg viewBox="0 0 420 350">
        <defs>
          <linearGradient id="lensRing" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#ffffff" />
            <stop offset=".25" stopColor="#d5b5ff" />
            <stop offset=".55" stopColor="#8b46ff" />
            <stop offset=".8" stopColor="#f2ddff" />
            <stop offset="1" stopColor="#7132e8" />
          </linearGradient>

          <radialGradient id="lensGlass">
            <stop stopColor="#a35aff" stopOpacity=".12" />
            <stop offset=".7" stopColor="#7c3aed" stopOpacity=".35" />
            <stop offset="1" stopColor="#d4a5ff" stopOpacity=".65" />
          </radialGradient>

          <linearGradient id="handleGradient">
            <stop stopColor="#7132db" />
            <stop offset=".5" stopColor="#e0b8ff" />
            <stop offset="1" stopColor="#8c43f5" />
          </linearGradient>

          <filter id="purpleGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="7" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g fill="none" stroke="#c9a7ff">
          <circle cx="195" cy="155" r="147" opacity=".35" />
          <circle cx="195" cy="155" r="121" opacity=".25" />
          <circle cx="195" cy="155" r="99" opacity=".2" />
        </g>

        <path
          d="M254 224 318 288"
          stroke="url(#handleGradient)"
          strokeWidth="28"
          strokeLinecap="round"
          filter="url(#purpleGlow)"
        />

        <circle
          cx="195"
          cy="155"
          r="85"
          fill="url(#lensGlass)"
          stroke="url(#lensRing)"
          strokeWidth="13"
          filter="url(#purpleGlow)"
        />

        <circle
          cx="195"
          cy="155"
          r="76"
          fill="none"
          stroke="#f4dcff"
          strokeWidth="2"
          opacity=".8"
        />

        <path
          d="M117 155h156"
          stroke="#d6a1ff"
          strokeWidth="8"
          filter="url(#purpleGlow)"
        />

        <path
          d="M117 155h156"
          stroke="#fff"
          strokeWidth="2"
        />
      </svg>
    </div>
  );
}

export default function Home() {
  const [meta, setMeta] = useState<ModelsResponse | null>(null);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState("");
  const [url, setUrl] = useState("");
  const [result, setResult] = useState<ScanResult | null>(null);
  const [history, setHistory] = useState<ScanHistoryEntry[]>([]);
  const [scanError, setScanError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [comparisons, setComparisons] = useState<ScanResult[]>([]);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SCAN_HISTORY_KEY);

      if (saved) {
        const parsed = JSON.parse(saved) as ScanHistoryEntry[];

        if (Array.isArray(parsed)) {
          setHistory(parsed.slice(0, MAX_SCAN_HISTORY));
        }
      }
    } catch {
      // Scanning still works if local storage is unavailable.
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    fetchModels(controller.signal)
      .then((res) => {
        setMeta(res);
        setSelectedModel(res.default_model);
        setBackendError(null);
      })
      .catch((err) => {
        if (err?.name === "AbortError") return;

        setBackendError(
          "Could not reach the backend API. Make sure it is running and reload this page."
        );
      });

    return () => controller.abort();
  }, []);

  const selectedModelInfo: ModelInfo | undefined = useMemo(
    () => meta?.models.find((m) => m.name === selectedModel),
    [meta, selectedModel]
  );

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading || !meta) return;

    const trimmed = url.trim();
    if (!trimmed) {
      setScanError("Enter a URL to scan.");
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setScanError(null);
    setResult(null);
    setComparisons([]);

    try {
      const normalized = trimmed.includes("://")
        ? trimmed
        : `https://${trimmed}`;
      const parsed = new URL(normalized);
      if (!["http:", "https:"].includes(parsed.protocol) || !parsed.hostname) {
        throw new Error("Invalid website URL.");
      }

      const res = await scanUrl(normalized, selectedModel || undefined, controller.signal);
      if (controller.signal.aborted) return;
      setResult(res);
      setComparisons([res]);

      const remainingModels = meta.models.filter((model) => model.name !== res.model);
      const responses = await Promise.allSettled(
        remainingModels.map((model) => scanUrl(normalized, model.name, controller.signal))
      );
      if (controller.signal.aborted) return;

      const allResults: ScanResult[] = [res];
      responses.forEach((response) => {
        if (response.status === "fulfilled") allResults.push(response.value);
      });
      const orderedResults = meta.models
        .map((model) => allResults.find((item) => item.model === model.name))
        .filter((item): item is ScanResult => item !== undefined);
      setComparisons(orderedResults);

      const entry: ScanHistoryEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        scannedAt: new Date().toISOString(),
        result: res,
        comparisons: orderedResults,
      };
      const nextHistory = [entry, ...history].slice(0, MAX_SCAN_HISTORY);
      setHistory(nextHistory);
      try {
        window.localStorage.setItem(SCAN_HISTORY_KEY, JSON.stringify(nextHistory));
      } catch {
        // Storage errors must not affect scanning.
      }
    } catch (err) {
      if ((err as Error)?.name === "AbortError") return;
      setScanError(err instanceof ApiError ? err.message : err instanceof TypeError
        ? "Enter a valid URL or check the backend connection."
        : err instanceof Error ? err.message : "The scan failed. Please try again.");
      setResult(null);
      setComparisons([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="app-shell" id="home">

      <header className="topbar">
        <a className="brand" href="#home" aria-label="PhishBuster home">
          <BrandShield />
          <span className="brand-name">
            Phish<span>Buster</span>
          </span>
        </a>
      </header>

      <section className="hero-section">
        <div className="hero-copy">
          <div className="hero-eyebrow">
            Phishing URL analysis
          </div>

          <h1>
            Check the link.
            <br />
            <em>Then decide.</em>
          </h1>

          <p>
            PhishBuster uses machine learning to look for signs
            of phishing in the URL text.
          </p>
        </div>

        <HeroArtwork />
      </section>

      <section className="scanner-panel" aria-labelledby="scanner-title">

        <div className="refresh-heading scanner-heading">
          <span className="refresh-icon"><DashboardIcon name="scan" /></span>
          <div><h2 id="scanner-title">URL Scanner</h2><p>Detect whether a website is legitimate or phishing</p></div>
        </div>

        <form className="scan-form" onSubmit={onSubmit}>

          <label className="field url-field">
            <span className="field-label">Website URL</span>

            <div className="refresh-input"><DashboardIcon name="link" /><input
              className="input"
              type="text"
              inputMode="url"
              autoComplete="off"
              placeholder="Enter website URL (e.g., google.com)"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={loading || !!backendError}
            /></div>
          </label>

          {meta && (
            <ModelSelector
              models={meta.models}
              selected={selectedModel}
              onChange={setSelectedModel}
              disabled={loading || !!backendError}
            />
          )}

          <button
            className="button"
            type="submit"
            disabled={loading || !!backendError || !meta}
          >
            <DashboardIcon name="play" /> {loading ? "Scanning…" : "Scan URL"}
          </button>

        </form>
      </section>

      {backendError && (
        <div className="banner error">{backendError}</div>
      )}

      {scanError && (
        <div className="banner warn">{scanError}</div>
      )}

      {result && (
        <>
          <ResultCard result={result} />
          <div className="analysis-grid">
            <SecurityAnalysis result={result} />
            <MultiModelAnalysis
              results={comparisons}
              expectedCount={meta?.models.length ?? 4}
              loading={loading}
            />
          </div>
        </>
      )}

      {meta && (
        <MetricsBar
          model={selectedModelInfo}
          nTrain={meta.n_train}
          nTest={meta.n_test}
        />
      )}

      <div className="activity-grid">
        <ScanStatistics entries={history} />
        <ScanHistory
          entries={history}
          onView={(entry) => {
            if (loading) return;
            setUrl(entry.result.url);
            setResult(entry.result);
            setSelectedModel(entry.result.model);
            setComparisons(entry.comparisons ?? [entry.result]);
            setScanError(null);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          onClear={() => {
            if (loading) return;
            setHistory([]);
            try {
              window.localStorage.removeItem(SCAN_HISTORY_KEY);
            } catch {
              // Ignore local storage errors.
            }
          }}
        />
      </div>

      <footer className="footer">
        Built by Anson D Souza
      </footer>

    </main>
  );
}
