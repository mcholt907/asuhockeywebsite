import React from "react";
import { useDataStatus } from "../../hooks/queries/useDataStatus";

export const number = (value, digits = 1) =>
  value == null ? "—" : value.toFixed(digits);
export const signed = (value, digits = 1) =>
  value == null ? "—" : `${value > 0 ? "+" : ""}${number(value, digits)}`;
export const pct = (value) => (value == null ? "—" : `${number(value)}%`);
export const iceTime = (seconds) =>
  seconds == null
    ? "—"
    : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export function Metric({ label, value, note, testId }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        <strong data-testid={testId}>{value}</strong>
        <span>{note}</span>
      </dd>
    </div>
  );
}

// Use the cache check time, not the API response time. Keep warnings local
// to this dataset so they never appear on the historical season.
export function SourceNote({ dataset, children, failedRefresh }) {
  const { data, isError } = useDataStatus();
  const source = data?.datasets.find((item) => item.name === dataset);
  const checked = source?.timestamp && new Date(source.timestamp);
  const warning =
    failedRefresh || source?.status === "stale"
      ? "These results may be out of date."
      : isError || (data && source?.status !== "ok")
        ? "Could not verify data freshness."
        : null;
  return (
    <p className="footnote analytics-source">
      {warning && <strong role="status">{warning} </strong>}
      {children}
      {checked && checked <= new Date() && (
        <>
          {" "}
          · Last checked{" "}
          <time dateTime={source.timestamp}>
            {checked.toLocaleString("en-US", {
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            })}
          </time>
        </>
      )}
    </p>
  );
}

export function QueryMessage({ query, label, children }) {
  if (query.isLoading)
    return (
      <p className="loading-message" role="status">
        Loading {label}…
      </p>
    );
  if (query.isError)
    return (
      <div className="error-message" role="alert">
        <p>Couldn’t load {label}.</p>
        <button
          className="button"
          disabled={query.isFetching}
          onClick={() => query.refetch()}
        >
          {query.isFetching ? "Retrying…" : "Try again"}
        </button>
      </div>
    );
  return (
    <p className="empty-message" role="status">
      {children}
    </p>
  );
}
