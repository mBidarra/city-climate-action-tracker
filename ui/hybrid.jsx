import React from "react";
import { Eye, ArrowRight, CalendarClock } from "lucide-react";
import { ChangeIcon, ActionSymbol } from "./icons.jsx";
import { DraftComparison } from "./projection-view.jsx";
import { figure, estimate } from "./format.js";
import { now, metrics } from "./model.jsx";
import { useApp, Status } from "./common.jsx";

export function DraftImpact({
  data,
  original,
  error,
  changeIcon,
  pendingYear,
}) {
  const { m, city, actions, num, pct } = useApp();
  const clean = {
    ...data,
    sector: +data.sector,
    year: +data.year,
    amount: data.range ? null : +data.amount,
    range: data.range ? { low: +data.range.low, high: +data.range.high } : null,
    status: +data.status,
  };
  const proposed = error
    ? null
    : [...actions.filter((a) => a.id !== original?.id), clean];
  const after = proposed ? metrics(proposed, city) : null;
  const delayed =
    data.status !== "" &&
    clean.status === 0 &&
    data.year !== "" &&
    clean.year < now;
  return (
    <div className="afterBox">
      <div className="previewLabel">
        <Eye size={16} />
        Public preview
        <ChangeIcon action={data} onChange={changeIcon} />
      </div>
      <div className="miniAction">
        <div className="miniTitle">
          <ActionSymbol a={data} />
          <div>
            <b>{data.title.trim() || "Action title"}</b>
            <div className="miniMeta">
              {data.status !== "" && <Status value={data.status} />}
              {(data.range
                ? !error
                : data.amount != null &&
                  data.amount !== "" &&
                  clean.amount >= 0 &&
                  Number.isFinite(clean.amount)) && (
                <span>{estimate(clean)} t CO₂/year</span>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="after" aria-live="polite">
        <b>City totals after publishing</b>
        {after ? (
          <>
            {[
              ["potential", "Potential annual cut"],
              ["gap", "Remaining gap"],
              ["coverage", "Target coverage"],
            ].map(([key, label]) => {
              const render = (summary) =>
                figure(summary, key) + (key === "coverage" ? "" : " t/yr");
              const changed = render(m) !== render(after);
              return (
                <div className={"between result-" + key} key={key}>
                  <span>{label}</span>
                  <span className={"row " + (changed ? "diff" : "same")}>
                    {changed && (
                      <>
                        <s>{render(m)}</s>
                        <ArrowRight size={13} />
                      </>
                    )}
                    <b>{render(after)}</b>
                  </span>
                </div>
              );
            })}
          </>
        ) : (
          <p>Complete the five fields to preview the city totals.</p>
        )}
      </div>
      <DraftComparison
        proposed={proposed}
        pendingYear={pendingYear}
        year={clean.year}
      />
      {delayed && (
        <p className="delayed">
          <CalendarClock size={15} />
          The planned start year has passed. Check whether the status is up to
          date.
        </p>
      )}
    </div>
  );
}
