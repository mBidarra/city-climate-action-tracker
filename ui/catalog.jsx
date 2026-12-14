import React, { useRef, useState } from "react";
import {
  Search,
  X,
  ChevronDown,
  CalendarDays,
  ArrowDownRight,
  CircleHelp,
} from "lucide-react";
import { useApp, Select, Status, TonnesCO2 } from "./common.jsx";
import { sectors, statusNames, fold } from "./model.jsx";
import { ActionSymbol } from "./icons.jsx";
import { span, estimate } from "./format.js";
import { countsTowardTarget } from "../src/coverage";

function PublicList({ items }) {
  const { num, m, pct, showCalc } = useApp();
  const [opened, setOpen] = useState(null);
  return (
    <div className="initiatives">
      {items.map((a) => {
        const open = opened === a.id;
        const inPlan = countsTowardTarget(a.year, m.year);
        return (
          <article
            className={"initiative" + (open ? " opened" : "")}
            key={a.id}
          >
            <button
              className="inspect"
              aria-expanded={open}
              aria-controls={"detail-" + a.id}
              onClick={() => setOpen(open ? null : a.id)}
            >
              <ActionSymbol a={a} />
              <span className="titleBlock">
                <strong>{a.title}</strong>
                <span className="byline">
                  {sectors[a.sector].name}
                  <i />
                  {a.status === 0 ? "Planned for" : "Started in"} {a.year}
                </span>
              </span>
              <Status value={a.status} />
              <span className="actionCut">
                <span>
                  {
                    [
                      "Potential yearly cut",
                      "Yearly cut once finished",
                      "Estimated yearly cut",
                    ][a.status]
                  }
                </span>
                <b>
                  {estimate(a)} <TonnesCO2 />
                </b>
              </span>
              <span className="expandIcon">
                <ChevronDown size={18} />
              </span>
            </button>
            <div className="expanded" id={"detail-" + a.id} hidden={!open}>
              <div className="record">
                <CalendarDays size={19} />
                <div>
                  <b>{statusNames[a.status]}</b>
                  <p>
                    {a.status === 0
                      ? "The city lists " +
                        a.year +
                        " as the planned start year."
                      : a.status === 1
                        ? "The city started work in " +
                          a.year +
                          ". The action is still underway."
                        : "Work began in " +
                          a.year +
                          " and the city has marked this action as complete."}
                  </p>
                  {!inPlan && (
                    <p>
                      Its start year is after {m.year}, so the estimate is
                      outside this plan’s totals.
                    </p>
                  )}
                  <button className="link" onClick={() => showCalc()}>
                    <CircleHelp size={15} />
                    How is this calculated?
                  </button>
                </div>
              </div>
              <div className="benefit">
                <ArrowDownRight size={20} />
                <div>
                  <b>
                    {
                      [
                        "If the plan goes ahead",
                        "When work is complete",
                        "Estimated impact",
                      ][a.status]
                    }
                  </b>
                  <p>
                    {
                      [
                        "If the project goes ahead, the city expects to cut emissions by ",
                        "Once the work is finished, the city expects to cut emissions by ",
                        "The city estimates this project reduces emissions by ",
                      ][a.status]
                    }
                    <strong>{estimate(a)} tonnes of CO₂</strong> per year. That
                    equals{" "}
                    <strong>
                      {a.range
                        ? span(
                            a.range.low / m.baseline,
                            a.range.high / m.baseline,
                            pct,
                          )
                        : pct(a.amount / m.baseline)}
                    </strong>{" "}
                    of the city’s annual baseline.
                  </p>
                  {a.status === 2 && (
                    <p>
                      The work is finished. The city has not reported measured
                      savings here.
                    </p>
                  )}
                  {a.range && (
                    <p>The city gave a range. Both ends are estimates.</p>
                  )}
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
export function Catalog() {
  const { actions, filter: f, setFilter } = useApp();
  const set = (k, v) => setFilter({ ...f, [k]: v });
  const items = actions.filter(
    (a) =>
      (!f.s || a.sector === +f.s) &&
      (!f.st || a.status === +f.st) &&
      fold(a.title).includes(fold(f.q.trim())),
  );
  const n = items.length;
  const filtered = !!(f.s || f.st || f.q);

  const all = useRef(null);
  const reset = () => {
    setFilter({ q: "", s: "", st: "" });
    all.current?.focus();
  };
  return (
    <section
      className="catalog publicCat"
      tabIndex={-1}
      aria-label="Climate actions"
    >
      <div className="listTools">
        <h2>
          Climate actions <small>{actions.length}</small>
        </h2>
        <div
          className="stagesFilter"
          role="group"
          aria-label="Filter actions by status"
        >
          {["All", ...statusNames].map((title, i) => {
            const st = i === 0 ? "" : String(i - 1);
            return (
              <button
                className="stageFilter"
                ref={i === 0 ? all : undefined}
                key={title}
                aria-pressed={f.st === st}
                onClick={() => set("st", st)}
              >
                {title}
              </button>
            );
          })}
        </div>
        <div className="row gap8 rightFilters">
          <Select
            label="Sector"
            value={f.s}
            change={(v) => set("s", v)}
            options={sectors.map((s) => s.name)}
            placeholder="All sectors"
          />
        </div>
      </div>
      <span className="sr" role="status" aria-atomic="true">
        {filtered ? "Matching actions" : "All actions"} {n}
      </span>
      {filtered && (
        <div className="results">
          <span>
            {n} {n === 1 ? "result" : "results"}
          </span>
          <button className="link" onClick={reset}>
            Clear filters
            <X size={14} />
          </button>
        </div>
      )}
      {!n ? (
        <div className="empty">
          <Search size={26} />
          <h3>{filtered ? "No matching actions" : "No actions yet"}</h3>
          {filtered && (
            <button className="link" onClick={reset}>
              View all actions
            </button>
          )}
        </div>
      ) : (
        <PublicList items={items} />
      )}
    </section>
  );
}
