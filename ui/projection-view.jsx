import React, {
  useState,
  useLayoutEffect,
  useRef,
  useId,
  useMemo,
} from "react";
import {
  ChartLine,
  ListChecks,
  ChevronRight,
  ChevronLeft,
  ArrowRight,
  CalendarClock,
  Info,
  Table2,
  ChevronDown,
  LockKeyhole,
} from "lucide-react";
import { useApp } from "./common.jsx";
import { projectEmissions } from "../src/projection";
import { now, toAction } from "./model.jsx";
import { num, span } from "./format.js";

function scenario(city, items, scope = "all") {
  return projectEmissions(
    { baselineEmissions: city.baseline, targetYear: city.year },
    items.map(toAction),
    { firstYear: now, scope },
  );
}
const value = (p) => span(p.low, p.high);
const referenceLabel = (n) =>
  n > 1000 && !Number.isInteger(n) ? "≈ " + num(Math.round(n)) : num(n);
const axis = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumSignificantDigits: 3,
});
const ticks = (size, n) => [
  ...new Set(
    Array.from({ length: n }, (_, i) => Math.round(((size - 1) * i) / (n - 1))),
  ),
];

export function StaffTabs({ tab, setTab }) {
  return (
    <div className="staffTabs" role="group" aria-label="City workspace">
      {[
        [ListChecks, "actions", "Actions"],
        [ChartLine, "projection", "Emissions projection"],
      ].map(([Icon, id, label]) => (
        <button
          key={id}
          type="button"
          aria-pressed={tab === id}
          className={"tab-" + id}
          onClick={() => setTab(id)}
        >
          <Icon size={17} />
          {label}
        </button>
      ))}
    </div>
  );
}
function SeriesChart({ series, previous, baseline, index, choose, small }) {
  const ref = useRef(null);
  const [width, setWidth] = useState(small ? 360 : 700);
  useLayoutEffect(() => {
    const node = ref.current;
    const measure = () => setWidth(Math.max(180, Math.floor(node.clientWidth)));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const pts = series.points,
    last = pts.length - 1;
  const w = width,
    h = small ? 163 : width < 420 ? 215 : 253;
  const left = width < 340 ? 54 : 65,
    top = 16,
    bottom = h - 33,
    right = w - 21;
  const x = (i) => left + ((right - left) * i) / last;
  const y = (v) => bottom - (bottom - top) * (v / baseline);
  const steps = (data, k) =>
    data
      .map((p, i) =>
        i ? "H" + x(i) + "V" + y(p[k]) : "M" + left + "," + y(p[k]),
      )
      .join("");
  const band = (data) => {
    let path = steps(data, "high") + "L" + right + "," + y(data[last].low);
    for (let i = last - 1; i >= 0; i--)
      path += "V" + y(data[i].low) + "H" + x(i);
    return path + "Z";
  };
  const pointer = (e) => {
    const rect = ref.current.getBoundingClientRect();
    const fraction = (e.clientX - rect.left - left) / (right - left);
    choose(Math.min(last, Math.max(0, Math.round(fraction * last))));
  };
  const plot = (s, before) => {
    const color = before ? "#455f8b" : "#007359";
    return (
      <g>
        {s.hasRange && (
          <path d={band(s.points)} fill={before ? "#819ace66" : "#51bf9080"} />
        )}
        {(s.hasRange ? ["high", "low"] : ["high"]).map((key) => (
          <path
            key={key}
            d={steps(s.points, key)}
            stroke={color}
            fill="none"
            strokeWidth={s.hasRange ? 1.35 : before ? 2 : 2.8}
            strokeDasharray={before ? "6 5" : undefined}
            strokeLinejoin="round"
          />
        ))}
      </g>
    );
  };
  const p = pts[index];
  return (
    <div
      ref={ref}
      className="projPlot"
      onPointerMove={(e) => {
        if (e.pointerType === "mouse") pointer(e);
      }}
      onClick={pointer}
    >
      <svg
        viewBox={"0 0 " + w + " " + h}
        width={w}
        height={h}
        role="img"
        aria-label={
          "Projected annual CO₂ emissions for " +
          pts[0].year +
          " to " +
          pts[last].year +
          ". " +
          pts[last].year +
          " estimate of " +
          value(pts[last]) +
          " tonnes. Use the year selector for exact values."
        }
      >
        {Array.from({ length: 5 }, (_, i) => {
          const v = (baseline * (4 - i)) / 4;
          return (
            <g key={i}>
              <line
                x1={left}
                x2={right}
                y1={y(v)}
                y2={y(v)}
                stroke={i === 4 ? "#b7cbc4" : "#dbe7e1"}
                strokeDasharray={i === 4 ? undefined : "3 4"}
              />
              <text x={left - 10} y={y(v) + 4} textAnchor="end">
                {axis.format(v)}
              </text>
            </g>
          );
        })}
        {ticks(
          pts.length,
          Math.max(2, Math.floor((right - left) / 55) + 1),
        ).map((i) => (
          <text
            key={i}
            x={x(i)}
            y={h - 9}
            textAnchor="middle"
            className={i === index ? "chosenTick" : ""}
          >
            {pts[i].year}
          </text>
        ))}
        <line
          x1={left}
          x2={right}
          y1={top}
          y2={bottom}
          stroke="#b46b22"
          strokeWidth="2"
          strokeDasharray="3 5"
          strokeLinecap="round"
        />
        {previous && plot(previous, true)}
        {plot(series, false)}
        <line
          x1={x(index)}
          y1={top}
          x2={x(index)}
          y2={bottom}
          stroke="#638677"
          strokeDasharray="3 3"
        />
        <circle
          cx={x(index)}
          cy={y(p.reference)}
          r="4"
          fill="#fff"
          stroke="#ac631d"
          strokeWidth="2"
        />
        {previous &&
          [
            ...new Set([
              previous.points[index].low,
              previous.points[index].high,
            ]),
          ].map((v) => (
            <circle
              key={v}
              cx={x(index)}
              cy={y(v)}
              r="5"
              fill="white"
              stroke="#455f8b"
              strokeWidth="2"
            />
          ))}
        {[...new Set([p.low, p.high])].map((v) => (
          <circle
            key={v}
            cx={x(index)}
            cy={y(v)}
            r="5"
            fill="#007359"
            stroke="white"
            strokeWidth="1.8"
          />
        ))}
      </svg>
    </div>
  );
}

function YearReadout({ points, index, choose, old, compact }) {
  const p = points[index],
    cap = points.length - 1;
  return (
    <div className="yearReadout">
      <div className="yearStepper">
        <button
          type="button"
          aria-label="Previous year"
          disabled={index === 0}
          onClick={() => choose(index - 1)}
        >
          <ChevronLeft size={17} />
        </button>
        <div>
          <select
            aria-label="Projection year"
            value={index}
            onChange={(e) => choose(+e.target.value)}
          >
            {points.map((point, i) => (
              <option key={point.year} value={i}>
                {point.year}
              </option>
            ))}
          </select>
          <ChevronDown size={14} />
        </div>
        <button
          type="button"
          aria-label="Next year"
          disabled={index === cap}
          onClick={() => choose(index + 1)}
        >
          <ChevronRight size={17} />
        </button>
      </div>
      <dl aria-live="polite" aria-atomic="true">
        {old && (
          <div>
            <dt>
              <i className="beforeLine" />
              Before
            </dt>
            <dd className="beforeValue">{value(old[index])}</dd>
          </div>
        )}
        <div>
          <dt>
            <i />
            {old ? "With draft" : "Projected emissions"}
          </dt>
          <dd className="projectedValue">{value(p)}</dd>
        </div>
        <div>
          <dt>
            <i className="pathLine" />
            Straight path to zero
          </dt>
          <dd className="referenceValue">{referenceLabel(p.reference)}</dd>
        </div>
      </dl>
      {!compact && (
        <p>
          {p.count} {p.count === 1 ? "action" : "actions"} included in {p.year}.
          {p.planned
            ? " " +
              p.planned +
              (p.planned === 1 ? " is" : " are") +
              " currently planned."
            : ""}
        </p>
      )}
    </div>
  );
}

function Chart({ series, city, before, initialYear }) {
  const compact = !!before;
  const pts = series.points;
  const [choice, setChoice] = useState(null);
  const index =
    choice ??
    Math.max(0, Math.min(pts.length - 1, (initialYear ?? city.year) - now));
  return (
    <div className={"scenarioView" + (compact ? " isDraft" : "")}>
      <div className="projGraphic">
        <div className="projUnit">Tonnes of CO₂ per year</div>
        <SeriesChart
          series={series}
          previous={before}
          baseline={city.baseline}
          index={index}
          choose={setChoice}
          small={compact}
        />
        {(series.hasRange || before?.hasRange) && (
          <p className="bandNote">
            <i />
            Shading shows the range of estimates.
          </p>
        )}
      </div>
      <YearReadout
        points={pts}
        index={index}
        choose={setChoice}
        old={before?.points}
        compact={compact}
      />
    </div>
  );
}

function YearTable({ points }) {
  return (
    <details className="annualTable">
      <summary>
        <Table2 size={16} />
        Yearly figures
        <ChevronDown size={16} />
      </summary>
      <div
        className="tableScroll"
        tabIndex={0}
        role="region"
        aria-label="Annual emissions figures"
      >
        <table>
          <caption>Annual emissions in tonnes of CO₂</caption>
          <thead>
            <tr>
              <th scope="col">Year</th>
              <th scope="col">Projection</th>
              <th scope="col">Straight path</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.year}>
                <th scope="row">{p.year}</th>
                <td>{value(p)}</td>
                <td>{referenceLabel(p.reference)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
function Assumptions({ city }) {
  return (
    <details className="scenarioAssumptions">
      <summary>
        <Info size={16} />
        How this works
        <ChevronDown size={16} />
      </summary>
      <ul>
        <li>
          The city’s baseline stays at {num(city.baseline)} t CO₂ per year
          without these actions. We assume the baseline does not already reflect
          their effects.
        </li>
        <li>
          Each action contributes its full estimated annual cut from its listed
          start year, including earlier starts. It continues each year and is
          counted once. We assume no overlap between projects.
        </li>
        <li>
          All actions includes plans even if work has not started. Started only
          includes actions in progress or completed. The amounts remain
          estimates in both cases.
        </li>
        <li>
          For ranges, the largest cut gives the lowest emissions. The smallest
          cut gives the highest emissions. The chart stops at zero.
        </li>
        <li>
          The dotted line falls evenly from the baseline in {now} to zero in{" "}
          {city.year}. We use {now} as the first scenario year. The tracker has
          no baseline year or official annual path.
        </li>
      </ul>
    </details>
  );
}

export function ProjectionPage({ onManage }) {
  const { city, actions, edit, config } = useApp();
  const [scope, setScope] = useState("all");
  const series = useMemo(
    () => (city.year > now ? scenario(city, actions, scope) : null),
    [city, actions, scope],
  );
  const late = actions.filter((a) => a.status === 0 && a.year < now);
  const final = series?.points.at(-1);
  return (
    <div className="projectionPage">
      <div className="projectionTitle">
        <div>
          <h1>Emissions projection</h1>
          <p>
            {city.name}
            {city.region ? " · " + city.region : ""} <span>·</span> {now}–
            {city.year}
          </p>
        </div>
        {actions.length > 0 && series && (
          <div
            className="scopeChoice"
            role="group"
            aria-label="Actions to include"
          >
            {[
              ["all", "All actions"],
              ["started", "Started only"],
            ].map(([key, label]) => (
              <button
                key={key}
                aria-pressed={scope === key}
                onClick={() => setScope(key)}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
      {!series || !actions.length ? (
        <section className="noProjection">
          <ChartLine size={34} />
          <h2>
            {series
              ? "Add an action to see a projection"
              : "Check the target year"}
          </h2>
          <p>
            {series
              ? "This city has a target but no published actions yet."
              : "Choose a future target year to compare emissions over time."}
          </p>
          <button className="btn primary" onClick={series ? onManage : config}>
            {series ? "Go to actions" : "Edit city target"}
            <ArrowRight />
          </button>
        </section>
      ) : (
        <>
          <section className="projectionCard" aria-label="Emissions projection">
            <div className="scenarioTitle">
              <h2>Estimated emissions in {city.year}</h2>
              <strong className="projTotal">
                {value(final)} <small>t CO₂ / year</small>
              </strong>
              <p>
                {scope === "all"
                  ? "Assumes full impact from the listed start year, including planned actions."
                  : "Includes only actions in progress or completed, at full estimated impact."}
              </p>
            </div>
            <Chart key={city.year} series={series} city={city} />
            <div className="scenarioFooter">
              <Assumptions city={city} />
              <YearTable points={series.points} />
            </div>
          </section>
          <p className="scenarioDisclaimer">
            <Info size={16} />
            These estimates cannot tell us whether the city is on schedule. That
            requires measured emissions over time.
          </p>
          {final.count === 0 && (
            <p className="scopeNote">
              No actions in this selection start by {city.year}. The projection
              stays at the baseline.
            </p>
          )}
          {series.excluded > 0 && (
            <p className="scopeNote">
              {series.excluded}{" "}
              {series.excluded === 1 ? "action starts" : "actions start"} after{" "}
              {city.year} and {series.excluded === 1 ? "is" : "are"} excluded.
            </p>
          )}
          {series.atFloor && (
            <p className="scopeNote">
              Estimated cuts can exceed the baseline. Projected emissions stop
              at zero.
            </p>
          )}
          {late.length > 0 && (
            <section className="projectionReview">
              <h2>
                <CalendarClock size={18} />
                Check{" "}
                {late.length === 1
                  ? "a planned start date"
                  : "planned start dates"}
              </h2>
              {late.map((a) => (
                <div key={a.id}>
                  <p>
                    <strong>{a.title}</strong> is still planned, with a start
                    year of {a.year}.{" "}
                    {scope === "all"
                      ? "This scenario includes its estimated cut."
                      : "This scenario excludes it."}
                  </p>
                  <button className="link" onClick={() => edit(a)}>
                    Review action
                    <ArrowRight size={15} />
                  </button>
                </div>
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}

export function DraftComparison({ proposed, pendingYear, year }) {
  const { city, actions } = useApp();
  const [open, setOpen] = useState(false);
  const id = useId();
  if (city.year <= now) return null;
  const valid = !!proposed && !pendingYear;
  const initialYear = year > city.year ? city.year : Math.max(now, year);
  return (
    <div className="comparison">
      <button
        type="button"
        className="compareToggle"
        aria-expanded={open}
        aria-controls={id}
        onClick={(e) => {
          const trigger = e.currentTarget;
          setOpen(!open);
          requestAnimationFrame(() => {
            if (window.matchMedia("(min-width: 861px)").matches)
              trigger.closest("dialog")?.scrollTo({ top: 0 });
            else
              trigger.closest(".afterBox")?.scrollIntoView({ block: "start" });
          });
        }}
      >
        <ChartLine size={17} />
        {open ? "Back to totals" : "Compare projections"}
        <ChevronDown size={16} />
      </button>
      <div id={id} hidden={!open}>
        {open && valid && (
          <>
            <p className="comparisonNote">
              <LockKeyhole size={14} />
              Both scenarios assume full reductions from each start year,
              including planned actions.
            </p>
            <Chart
              key={initialYear}
              city={city}
              series={scenario(city, proposed)}
              before={scenario(city, actions)}
              initialYear={initialYear}
            />
            <p className="comparisonNote">
              Matching lines overlap. The dotted line is a reference from the{" "}
              {now} starting point to zero in {city.year}.
            </p>
            {year > city.year && (
              <p className="delayed">
                The draft starts after {city.year}. It adds no reduction to this
                projection.
              </p>
            )}
          </>
        )}
        {open && !valid && (
          <p className="comparisonNote">
            {pendingYear
              ? "Confirm the start year or enter a different year to compare scenarios."
              : "Complete the action details to compare scenarios."}
          </p>
        )}
      </div>
    </div>
  );
}
