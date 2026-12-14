import React, { useState, useRef } from "react";
import {
  ArrowRight,
  ChevronDown,
  Info,
  Sparkles,
  Plus,
  PenLine,
  FileText,
  Check,
  CircleCheck,
  Globe2,
  Trash2,
  TriangleAlert,
  LockKeyhole,
} from "lucide-react";
import { useApp, Dialog, Source, Select, Effect } from "./common.jsx";
import { DraftImpact } from "./hybrid.jsx";
import { TeamCatalog } from "./team-list.jsx";
import { now, sectors, statusNames, examples } from "./model.jsx";

export function Admin() {
  const { edit, actions, city, num, config } = useApp();
  return (
    <div className="admin">
      <div className="between pageHeading">
        <div>
          <h1>{actions.length ? "Manage actions" : "Add your first action"}</h1>
          {actions.length ? (
            <p>Preview what residents will see after you save an action.</p>
          ) : (
            <p>
              Paste a paragraph to create a draft, or enter the action manually.
            </p>
          )}
        </div>
        <button className="btn" onClick={() => edit()}>
          <Plus />
          Add manually
        </button>
      </div>
      <Paste />
      {actions.length ? (
        <TeamCatalog />
      ) : (
        <div className="firstSummary">
          <div>
            <Check size={18} />
            <strong>{city.name}</strong>
          </div>
          <div>
            <span>Baseline</span>
            <b>{num(city.baseline)} t CO₂/year</b>
          </div>
          <div>
            <span>Net-zero target</span>
            <b>{city.year}</b>
          </div>
          <button className="link" onClick={config}>
            <PenLine size={15} />
            Edit city
          </button>
        </div>
      )}
    </div>
  );
}
function Paste() {
  const { source, setSource, extract, loading } = useApp();
  const sample = examples.indexOf(source);
  const field = useRef();
  const setExample = (i) => {
    setSource(i === "" ? "" : examples[Number(i)]);
    field.current?.focus();
  };
  return (
    <div className="paste">
      <div className="between pasteHeading">
        <div className="row gap10">
          <span className="wand">
            <Sparkles size={18} />
          </span>
          <h2>Import from text</h2>
        </div>
        <div className="samples">
          <select
            aria-label={"Choose example"}
            disabled={loading}
            value={sample < 0 ? "" : String(sample)}
            onChange={(e) => setExample(e.target.value)}
          >
            <option value="" disabled>
              Try a sample
            </option>
            <option value="0">LED streetlights</option>
            <option value="1">Composting</option>
            <option value="2">Solar panels</option>
            <option value="3">Tram line · 2029</option>
          </select>
          <ChevronDown size={15} />
        </div>
      </div>
      <textarea
        aria-label={"Source text"}
        ref={field}
        disabled={loading}
        maxLength={12000}
        placeholder={
          "Paste a paragraph from meeting notes, a report or a plan describing one climate initiative…"
        }
        value={source}
        onChange={(e) => {
          setSource(e.target.value);
        }}
      />
      <div className="between pasteBottom">
        <span className="row gap8">
          <LockKeyhole size={15} />
          Use public text only. AI processing may send it to OpenRouter.
        </span>
        <button
          className="btn primary"
          disabled={loading || !source.trim()}
          onClick={extract}
        >
          {loading ? "Preparing draft…" : "Review action"}
          <ArrowRight />
        </button>
      </div>
    </div>
  );
}
function amountIssue(value) {
  if (value === "" || value == null) return "Enter the annual reduction.";
  if (
    !Number.isFinite(+value) ||
    +value < 0 ||
    +value > 999999999 ||
    Math.round(+value * 1000) / 1000 !== +value
  )
    return "Use 0 to 999,999,999 with up to 3 decimal places.";
  return null;
}
export function Review({ draft, change, close }) {
  const { remove, save, backImport } = useApp();
  const {
    data: d,
    original,
    source,
    amountNote,
    multi,
    highlights,
    inferred,
    confirmed,
  } = draft;
  const existing = !!original,
    importing = !!source && !existing;
  const [deleting, setDeleting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const set = (k, v) =>
    change((old) => ({
      ...old,
      data: { ...old.data, [k]: v },
      confirmed: k === "year" ? false : old.confirmed,
    }));
  const yearInferred = inferred && String(d.year) === String(draft.yearHint);
  const verify = yearInferred && !confirmed;
  const issues = {
    title: !d.title.trim() ? "Enter a title." : null,
    sector: d.sector === "" ? "Select a sector." : null,
    status: d.status === "" ? "Select a status." : null,
    amount: d.range ? null : amountIssue(d.amount),
    low: d.range ? amountIssue(d.range.low) : null,
    high: d.range
      ? amountIssue(d.range.high) ||
        (!amountIssue(d.range.low) && +d.range.high <= +d.range.low
          ? "The upper estimate must exceed the lower one."
          : null)
      : null,
    year:
      d.year === "" ||
      +d.year < 1900 ||
      +d.year > 2200 ||
      !Number.isInteger(+d.year)
        ? "Use a year between 1900 and 2200."
        : Number(d.status) > 0 && +d.year > now
          ? "An action in progress or completed must have started by " +
            now +
            "."
          : null,
  };
  const errorCode = Object.keys(issues).find((k) => issues[k]);
  const isError = (k) => !!issues[k] && (submitted || importing);
  const error = (k) =>
    isError(k) ? <span className="error">{issues[k]}</span> : null;
  const submit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    const key = errorCode || (verify ? "confirm" : "");
    if (key) {
      e.currentTarget.elements.namedItem(key)?.focus();
      return;
    }
    const result = {
      ...d,
      amount: d.range ? null : +d.amount,
      range: d.range ? { low: +d.range.low, high: +d.range.high } : null,
      status: +d.status,
      sector: +d.sector,
      year: +d.year,
      title: d.title.trim(),
      source: source || "",
    };
    save(result, original);
  };
  const title = existing
    ? "Edit action"
    : importing
      ? "Review action"
      : "New action";
  const subtitle = importing
    ? "Check the draft against the original text before publishing."
    : "All five fields are visible to the public.";
  const submitText = existing ? "Save changes" : "Publish action";

  const sourceSection = source && (
    <aside className="sourceSection">
      <h3>
        <FileText size={18} />
        Source text
      </h3>
      <Source text={source} highlights={highlights} />
      <p className="row gap8 private">
        <LockKeyhole size={14} />
        Hidden from the public dashboard
      </p>
      {importing && (
        <button type="button" className="link" onClick={backImport}>
          <PenLine size={15} />
          Edit text
        </button>
      )}
    </aside>
  );
  const form = (
    <form onSubmit={submit} noValidate>
      <div className="reviewBody split">
        <div className="together">
          {sourceSection}
          <DraftImpact
            data={d}
            original={original}
            error={errorCode}
            pendingYear={verify}
            changeIcon={(key) => set("iconKey", key)}
          />
        </div>
        <div className="formFields">
          {draft.notes?.length > 0 && (
            <p className="smallInfo">{draft.notes.join(" ")}</p>
          )}
          {multi && (
            <div role="alert" className="warning">
              <TriangleAlert size={17} />
              Multiple actions detected. Verify that the fields describe only
              the first one.
            </div>
          )}
          {importing && (
            <div className="draftlabel" role="status">
              <Sparkles size={15} />
              {draft.mode === "ai"
                ? "AI draft · verify before publishing"
                : draft.mode === "fallback"
                  ? "AI unavailable · local rules applied"
                  : "Local draft · AI is not configured"}
            </div>
          )}
          <label>
            Action title
            <input
              name="title"
              maxLength={120}
              aria-invalid={isError("title")}
              value={d.title}
              onChange={(e) => set("title", e.target.value)}
              placeholder={"e.g. Cycle network expansion"}
            />
            {error("title")}
          </label>
          <div className="fieldpair">
            <label>
              Sector
              <Select
                name="sector"
                label={"Action sector"}
                value={d.sector}
                aria-invalid={isError("sector")}
                change={(v) => set("sector", v)}
                options={sectors.map((s) => s.name)}
                placeholder={"Select"}
              />
              {error("sector")}
            </label>
            <label>
              Status
              <Select
                name="status"
                label={"Action status"}
                value={d.status}
                aria-invalid={isError("status")}
                change={(v) => set("status", v)}
                options={statusNames}
                placeholder={"Select"}
              />
              {error("status")}
            </label>
          </div>
          {d.range && (
            <div className="amountHeading">
              <b>Estimated annual reduction</b>
              <button
                className="link toggleRange"
                type="button"
                onClick={() => set("range", null)}
              >
                Use a single value
              </button>
            </div>
          )}
          {d.range && (
            <div className="rangeFields">
              <div className="fieldpair">
                {["low", "high"].map((key, i) => (
                  <label key={key}>
                    {i ? "High estimate" : "Low estimate"}
                    <div className="unitField">
                      <input
                        name={key}
                        type="number"
                        step="any"
                        min="0"
                        aria-invalid={isError(key)}
                        value={d.range[key]}
                        onChange={(e) =>
                          set("range", { ...d.range, [key]: e.target.value })
                        }
                      />
                      <span>t CO₂</span>
                    </div>
                    {error(key)}
                  </label>
                ))}
              </div>
              <p>
                {amountNote && amountNote + " "}Both estimates will appear in
                the report and count toward the low and high totals.
              </p>
            </div>
          )}
          <div className={"fieldpair amounts" + (d.range ? " hasRange" : "")}>
            {!d.range && (
              <div className="pointField">
                <label>
                  Estimated annual reduction
                  <div className="unitField">
                    <input
                      name="amount"
                      aria-invalid={isError("amount")}
                      type="number"
                      step="any"
                      min="0"
                      value={d.amount ?? ""}
                      onChange={(e) => set("amount", e.target.value)}
                      placeholder="9500"
                    />
                    <span>t CO₂</span>
                  </div>
                  {amountNote && !draft.sourceRange && (
                    <small>{amountNote}</small>
                  )}
                  {error("amount")}
                </label>
                <button
                  className="link toggleRange"
                  type="button"
                  onClick={() =>
                    set(
                      "range",
                      draft.initialRange
                        ? { ...draft.initialRange }
                        : { low: "", high: "" },
                    )
                  }
                >
                  Use a range
                </button>
              </div>
            )}
            <label className="startField">
              Start year
              <input
                name="year"
                type="number"
                min="1900"
                max="2200"
                step="1"
                aria-invalid={isError("year")}
                value={d.year}
                onChange={(e) => set("year", e.target.value)}
                placeholder="2027"
              />
              {error("year")}
            </label>
          </div>
          {yearInferred && (
            <div className={"warnBox " + (confirmed ? "accepted" : "")}>
              <div className="row gap8">
                {confirmed ? (
                  <CircleCheck size={17} />
                ) : (
                  <TriangleAlert size={17} />
                )}
                {"The year is a deadline"}
              </div>
              <p>
                The start date is unclear. Change the year above or confirm the
                suggestion.
              </p>
              <label>
                <input
                  type="checkbox"
                  name="confirm"
                  checked={!!confirmed}
                  onChange={(e) =>
                    change({ ...draft, confirmed: e.target.checked })
                  }
                />
                {"I confirm "}
                {d.year}
                {" as the start year."}
              </label>
              {submitted && verify && (
                <span className="error">Confirm or change the year.</span>
              )}
            </div>
          )}
          {!errorCode && (
            <div className="effect">
              <Info size={16} />
              <div>
                <Effect a={{ ...d, year: +d.year, status: +d.status }} />
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="modalfoot">
        {existing && (
          <button
            type="button"
            className="dangerLink"
            onClick={() => setDeleting(true)}
          >
            <Trash2 size={16} />
            Delete
          </button>
        )}
        <button className="btn plain" type="button" onClick={close}>
          Cancel
        </button>
        <button className="btn primary" type="submit">
          {existing ? <Check /> : <Globe2 />}
          {submitText}
        </button>
      </div>
    </form>
  );
  if (deleting)
    return (
      <Dialog title={"Delete this action?"} close={() => setDeleting(false)}>
        <div className="pad">
          <p>
            {"“"}
            {d.title}
            {
              "” will be removed from the public dashboard and totals will be recalculated."
            }
          </p>
        </div>
        <div className="modalfoot">
          <button className="btn" onClick={() => setDeleting(false)}>
            Cancel
          </button>
          <button className="btn red" onClick={() => remove(original.id)}>
            Delete action
          </button>
        </div>
      </Dialog>
    );
  return (
    <Dialog
      title={title}
      subtitle={subtitle}
      wide
      close={close}
      cls="reviewDialog"
    >
      {form}
    </Dialog>
  );
}
