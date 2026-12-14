import React from "react";
import { Search, X, PenLine } from "lucide-react";
import { useApp, Select, Status, Sector } from "./common.jsx";
import { sectors, statusNames, fold } from "./model.jsx";
import { estimate } from "./format.js";
import { ActionSymbol } from "./icons.jsx";
function TeamList({ items }) {
  const { edit, num } = useApp();
  return (
    <div className="tablePanel">
      <div className="tabgrid thead">
        <span>Action</span>
        <span>Sector</span>
        <span>Status</span>
        <span>Start</span>
        <span>Est. reduction / year</span>
        <span />
      </div>
      {items.map((a) => (
        <button className="tabgrid trow" key={a.id} onClick={() => edit(a)}>
          <div className="row gap12">
            <ActionSymbol a={a} small />
            <b>{a.title}</b>
          </div>
          <Sector id={a.sector} icon={false} />
          <div>
            <Status value={a.status} />
          </div>
          <span>{a.year}</span>
          <span className="numericCol">
            {estimate(a)} <small>t CO₂</small>
          </span>
          <div className="go">
            <PenLine size={16} />
          </div>
        </button>
      ))}
    </div>
  );
}
export function TeamCatalog() {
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

  const reset = () => setFilter({ q: "", s: "", st: "" });
  return (
    <section className="catalog adminCat" aria-label="Action register">
      <div className="filters">
        <div className="search">
          <Search size={17} />
          <input
            aria-label="Search actions"
            placeholder="Search actions…"
            value={f.q}
            onChange={(e) => set("q", e.target.value)}
          />
          {f.q && (
            <button aria-label="Clear search" onClick={() => set("q", "")}>
              <X size={16} />
            </button>
          )}
        </div>
        <div className="row gap8 rightFilters">
          <Select
            label="Sector"
            value={f.s}
            change={(v) => set("s", v)}
            options={sectors.map((s) => s.name)}
            placeholder="All sectors"
          />

          <>
            <Select
              label="Status"
              value={f.st}
              change={(v) => set("st", v)}
              options={statusNames}
              placeholder="All statuses"
            />
            <span className="count">
              {n} {n === 1 ? "action" : "actions"}
            </span>
          </>
        </div>
      </div>
      {filtered && (
        <div className="results">
          <span role="status">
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
        <TeamList items={items} />
      )}
    </section>
  );
}
