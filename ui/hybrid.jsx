import React from "react";
import {
  CalendarClock,
  Info,
  TriangleAlert,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { ChangeIcon, ActionSymbol } from "./icons.jsx";
import { figure, estimate, num } from "./format.js";
import { metrics, now, fold } from "./model.jsx";
import { useApp } from "./common.jsx";

function SolarScene() {
  return (
    <svg
      className="scene"
      width="164"
      height="126"
      viewBox="0 0 164 126"
      aria-hidden="true"
    >
      <circle cx="105" cy="47" r="25" fill="#ffcf68" />
      <path
        d="M55 38q1-6 8-6 5-11 16-2 8-1 10 6l5 2z M121 57q4-7 13-5 12-12 20 0 9-1 13 5z"
        fill="white"
        opacity=".93"
      />
      <path
        d="M53 51q4-1 6 3 2-5 7-5m-33 14q4-2 7 2 1-4 5-4"
        stroke="#367663"
        fill="none"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path d="M0 126C48 111 104 54 169 67v62H0Z" fill="#b6e3d3" />
      <path d="M3 126Q46 88 91 91T169 71V128Z" fill="#83c9b0" />
      <path d="M100 117q44-24 64-22v33H86Z" fill="#42977a" />
      <g fill="#509b68">
        <ellipse cx="143" cy="83" rx="12" ry="24" />
        <ellipse cx="156" cy="94" rx="14" ry="27" fill="#237e60" />
        <ellipse cx="38" cy="99" rx="11" ry="19" fill="#74af62" />
      </g>
      <path
        d="M143 113V76m-6 5 6 8 6-10m7 35V89m-6 4 6 7 7-8M38 117V95l-4-5m4 13 5-7"
        stroke="#1c6249"
        fill="none"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path fill="#e5b365" d="M46 83h90v38H46z" />
      <path d="M46 82h74v39H46z" fill="#fff6d9" />
      <path d="M43 88l11-22h75l11 22z" fill="#387d75" />
      <path d="M43 88l11-22h74l-10 22z" fill="#174b56" />
      <g
        transform="matrix(1 0 -.44 1 57 68)"
        stroke="#ade1df"
        strokeWidth=".85"
        fill="#387895"
      >
        <path d="M0 0h65v17H0z" />
        <path d="M0 8.5h65M11 0v17M22 0v17M33 0v17M44 0v17M55 0v17" />
      </g>
      <path d="M48 92h70M48 104h70" stroke="#f3cc81" strokeWidth="1.8" />
      <g fill="#498e91">
        {[51, 61, 94, 104, 114, 125].map((x) => (
          <g key={x}>
            <rect x={x} y="95" width="5" height="6" />
            <rect x={x} y="107" width="5" height="6" />
          </g>
        ))}
      </g>
      <path d="M69 119V87L81 76l12 11v32" fill="#ffdb91" />
      <path
        d="M66 88l15-13 15 13"
        stroke="#22584f"
        strokeWidth="3.4"
        fill="none"
      />
      <circle cx="81" cy="90" r="4.6" stroke="#4c8078" fill="#fffbef" />
      <path d="M81 87v3l2 1" fill="none" stroke="#3e776c" />
      <path d="M76 119v-17h10v17" fill="#27645e" />
      <path d="M81 102v18" stroke="#92cfc4" />
      <path d="M0 126q28-15 66-10l40 3q30-3 68-16v23Z" fill="#6bb688" />
      <path
        d="M10 126q28-19 66-6l17 6M102 126q54-28 68-10v10Z"
        fill="#23775d"
      />
      <path d="M0 126q23-16 51-4l14 4M116 126q33-15 55-4v4" fill="#135a4a" />
    </svg>
  );
}
const solarSchool = (t) =>
  /solar|photovolta|fotovolta/.test(fold(t)) && /school|escola/.test(fold(t));
const interval = (m, key) => [m[key], m.upper[key]];
const precise = (value) =>
  Math.abs(value) < 0.001 ? value : Math.round(value * 1e6) / 1e6;
function pointLabel(lo, hi) {
  const fmt = (x) => {
    const v = Math.abs(x);
    return (
      (x < 0 ? "−" : x > 0 ? "+" : "") +
      (v > 0 && v < 0.001 ? "<0.001" : num(v))
    );
  };
  return (
    (lo === hi ? fmt(lo) : fmt(lo) + " to " + fmt(hi)) +
    " percentage point" +
    (lo === hi && Math.abs(lo) === 1 ? "" : "s")
  );
}
function CoverageBar({ m, after, original }) {
  const [lo, hi] = interval(m, "coverage");
  return (
    <div className={"coverageRow" + (after ? " proposed" : "")}>
      <span>
        {after
          ? original
            ? "With edits"
            : "With this action"
          : "Current plan"}
      </span>
      <div className="progressLine" aria-hidden="true">
        <i style={{ width: 100 * lo + "%" }} />
        {hi > lo && (
          <i className="uncertainty" style={{ width: 100 * (hi - lo) + "%" }} />
        )}
      </div>
      <strong>{figure(m, "coverage")}</strong>
    </div>
  );
}
export function DraftImpact({ data, original, error, pendingYear }) {
  const { city, actions, m } = useApp();
  const clean = {
    ...data,
    year: +data.year,
    status: +data.status,
    sector: +data.sector,
    amount: data.range ? null : +data.amount,
    range: data.range ? { low: +data.range.low, high: +data.range.high } : null,
  };
  if (error || pendingYear)
    return (
      <div className="afterBox">
        <div className="impactBox">
          <div className="impactLead">
            <h3>How would this action help?</h3>
            <p>
              {pendingYear
                ? "Confirm or change the suggested start year to see the impact."
                : "Complete the five fields with valid values to see the impact on the city’s plan."}
            </p>
          </div>
        </div>
      </div>
    );
  const after = metrics(
    [...actions.filter((a) => a.id !== original?.id), clean],
    city,
  );
  const late = clean.year > city.year;
  const points = [
    precise(100 * (after.coverage - m.coverage)),
    precise(100 * (after.upper.coverage - m.upper.coverage)),
  ].sort((a, b) => a - b);
  const zero = points[0] === 0 && points[1] === 0;
  const hasRange = m.hasRange || after.hasRange;
  const isSolar = solarSchool(clean.title) && estimate(clean).length < 12;
  const decrease = points[1] <= 0 && points[0] < 0;
  const mixed = points[0] < 0 && points[1] > 0;
  const delta = zero ? "No change" : pointLabel(...points);
  return (
    <div className="afterBox">
      <p className="sr" role="status" aria-atomic="true">
        Target coverage with {original ? "edits" : "this action"} is{" "}
        {figure(after, "coverage")}.{" "}
        {late ? "Starts after the target year." : delta}
      </p>
      <section className="impactBox" aria-label="Estimated impact">
        <div className="impactLead">
          {isSolar && <SolarScene />}
          <h3>
            {original ? "What would change?" : "How would this action help?"}
          </h3>
          <div
            className={
              "impactAmount" + (estimate(clean).length > 11 ? " long" : "")
            }
          >
            {estimate(clean)}
          </div>
          <div className="unitPhrase">
            {estimate(clean) === "1"
              ? "tonne of CO₂ avoided per year"
              : original
                ? "tonnes of CO₂ avoided per year"
                : "fewer tonnes of CO₂ per year"}
          </div>
          <p>Estimated at full impact from {clean.year}.</p>
        </div>
        <div className="compareBody">
          <div className="coverHeading">
            <h4>Share of the {city.year} target</h4>
            <strong
              className={
                "delta" + (zero ? " unchanged" : decrease ? " decreased" : "")
              }
            >
              {!mixed &&
                !zero &&
                (decrease ? (
                  <ArrowDownRight size={14} />
                ) : (
                  <ArrowUpRight size={14} />
                ))}
              {delta}
            </strong>
          </div>
          <div className={"coverageRows" + (hasRange ? " twoBounds" : "")}>
            <CoverageBar m={m} />
            <CoverageBar m={after} after original={original} />
          </div>
          <table className="impactTable">
            <caption className="sr">
              Estimated annual impact in {city.year} in tonnes of carbon dioxide
            </caption>
            <thead>
              <tr>
                <th scope="col">Tonnes of CO₂ / year</th>
                <th scope="col">Current plan</th>
                <th scope="col">With {original ? "edits" : "action"}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Annual reduction</th>
                <td>{figure(m, "potential")}</td>
                <td>{figure(after, "potential")}</td>
              </tr>
              <tr>
                <th scope="row">Remaining emissions</th>
                <td>{figure(m, "gap")}</td>
                <td>{figure(after, "gap")}</td>
              </tr>
            </tbody>
          </table>
          {late && (
            <p className="afterDeadline">
              This action starts after {city.year}. It is excluded from the
              target totals.
            </p>
          )}
          {hasRange && (
            <p className="rangeCaption">
              Shading shows the range of estimates. The change compares the low
              estimates with each other and the high estimates with each other.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

export function ActionHeading({ data, changeIcon }) {
  return (
    <div className="reviewHeading">
      <ActionSymbol a={data} small />
      <h3>Action details</h3>
      <ChangeIcon action={data} onChange={changeIcon} />
    </div>
  );
}
export function ReviewNote({ data, original }) {
  const { city, actions } = useApp();
  const pair = actions.find(
    (a) =>
      a.id !== original?.id &&
      a.year <= city.year &&
      Number(a.sector) === Number(data.sector) &&
      (fold(a.title) === fold(data.title) ||
        (solarSchool(a.title) && solarSchool(data.title))),
  );
  return (
    <>
      {pair && (
        <div className="overlapNote">
          <TriangleAlert size={17} />
          <div>
            <h4>Check for overlap</h4>
            <p>
              The plan includes “{pair.title}”. Count only the additional
              reduction from this project.
            </p>
          </div>
        </div>
      )}
      {data.status !== "" &&
        +data.status === 0 &&
        data.year !== "" &&
        +data.year < now && (
          <p className="delayed">
            <CalendarClock size={15} />
            The planned start year has passed. Check whether the status is up to
            date.
          </p>
        )}
      <details className="reviewDetails">
        <summary>
          <Info size={16} />
          How is the impact calculated?
        </summary>
        <p>
          {city.name}’s baseline is {num(city.baseline)} tonnes of CO₂ per year.
          We add the estimated yearly reductions for all actions starting by{" "}
          {city.year}, including planned projects.
        </p>
        <p>
          We divide this total by the baseline to calculate target coverage.
          Remaining emissions are the baseline minus those reductions, down to
          zero. The estimates assume full impact from the start year and no
          double counting.
        </p>
        <p>
          The status records the stage of the work. It does not tell us how much
          CO₂ the city has already avoided.
        </p>
      </details>
    </>
  );
}
