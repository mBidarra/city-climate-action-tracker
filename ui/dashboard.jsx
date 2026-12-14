import React from "react";
import { EmptyPublic } from "./empty.jsx";
import {
  ChevronRight,
  CircleHelp,
  CircleCheck,
  CircleDashed,
  Clock3,
  Info,
  TriangleAlert,
  ArrowRight,
  ClipboardList,
} from "lucide-react";
import { span, figure } from "./format.js";
import { Landscape } from "./art.jsx";
import { statusNames } from "./model.jsx";
import { Catalog } from "./catalog.jsx";
import { Dialog, useApp, SectorIcon, TonnesCO2 } from "./common.jsx";

function StageStrip() {
  const { actions, m, showActions } = useApp();
  const total = actions.length;
  return (
    <section className="stageStrip" aria-label="City actions by status">
      <button className="allLink" onClick={() => showActions()}>
        <ClipboardList size={21} />
        <span>
          {total} city {total === 1 ? "action" : "actions"}
        </span>
        <ArrowRight size={16} />
      </button>
      <div className="stageBody">
        <div className="stageKeys">
          {[CircleDashed, Clock3, CircleCheck].map((Icon, i) => (
            <button
              className={"stageLink stage" + i}
              key={i}
              onClick={() => showActions({ st: String(i) })}
            >
              <Icon size={17} />
              <b>{m.stages[i]}</b> <span>{statusNames[i]}</span>
              <span className="sr"> actions</span>
            </button>
          ))}
        </div>
        {total > 0 && (
          <div className="stageTrack" aria-hidden="true">
            {m.stages.map(
              (count, i) =>
                count > 0 && (
                  <i className={"stage" + i} key={i} style={{ flex: count }} />
                ),
            )}
          </div>
        )}
      </div>
    </section>
  );
}
function Hero() {
  const { m, num, pct, showCalc } = useApp();
  return (
    <section className="hybridCard">
      <div className="hero">
        <Landscape />
        <div className="heroContent">
          <h1>
            The plan covers <strong>{figure(m, "coverage")}</strong> of the
            target
          </h1>
          {m.stages[0] > 0 && m.stages[1] + m.stages[2] === 0 && (
            <div className="noStarts">
              <Clock3 size={16} />
              All actions are still planned. No work has started.
            </div>
          )}
          <p>
            To reach net zero by {m.year}, {m.name} needs to cut the equivalent
            of <b>{num(m.baseline)} tonnes of CO₂ per year.</b>
          </p>
          <button className="link" onClick={showCalc}>
            <CircleHelp size={16} />
            How is this calculated?
          </button>
        </div>
      </div>
      <StageStrip />
    </section>
  );
}
function ScenarioChart({ m }) {
  const { pct } = useApp();
  return (
    <div className="bounds">
      {[m, m.upper].map((s, i) => (
        <div key={i} className="scenario">
          <div className="between">
            <span>{i ? "High estimate" : "Low estimate"}</span>
            <strong>{pct(s.coverage)} of target</strong>
          </div>
          <div className="scenarioBar" aria-hidden="true">
            <i style={{ width: 100 * s.coverage + "%" }} />
          </div>
        </div>
      ))}
    </div>
  );
}
function RangeMath({ m }) {
  const { num, pct } = useApp();
  return (
    <>
      <h3>Why are there two estimates?</h3>
      <p>
        Some projects give a range. We add the lower figures together, then the
        higher figures. A single estimate counts equally in both sums. We assume
        these projects can happen together.
      </p>
      <p>
        These two scenarios show how much the total could vary. We do not know
        how likely either result is.
      </p>
      {[m, m.upper].map((s, i) => (
        <div key={i}>
          <h3>{i ? "High estimate" : "Low estimate"}</h3>
          <code>
            {num(s.potential)} ÷ {num(m.baseline)} ={" "}
            {pct(s.potential / m.baseline)}
          </code>
          <p>
            {s.surplus
              ? "Above the target by " +
                num(s.surplus) +
                " t CO₂ per year. The chart stops at 100%."
              : "Still needed per year"}
          </p>
          {!s.surplus && (
            <code>
              {num(m.baseline)} − {num(s.covered)} = {num(s.gap)} t CO₂
            </code>
          )}
        </div>
      ))}
    </>
  );
}
function Coverage() {
  const { m, num, pct, actions } = useApp();
  const full = m.coversTarget;
  const Flag = full ? CircleCheck : m.crossesTarget ? Info : TriangleAlert;
  return (
    <section className="panel planPanel">
      <h2>Could the plan reach net zero?</h2>
      <p
        className={
          "verdict " +
          (full ? "enough" : m.crossesTarget ? "uncertain" : "short")
        }
      >
        <Flag size={17} />
        {full
          ? "The estimates cover the target if the actions succeed."
          : m.crossesTarget
            ? "Only the higher estimates cover the target."
            : m.eligibleCount
              ? "Even if all actions succeed, a gap remains."
              : "No actions count toward the target yet."}
      </p>
      <div className={"planChart " + (m.hasRange ? "rangedChart" : "")}>
        {m.hasRange ? (
          <ScenarioChart m={m} />
        ) : (
          <>
            <div
              className="ring"
              role="img"
              aria-label={
                pct(m.coverage) +
                " of the target covered by estimated annual cuts, " +
                pct(m.gap / m.baseline) +
                " still needed"
              }
            >
              <svg viewBox="0 0 120 120" aria-hidden="true">
                <circle
                  className="gapRing"
                  cx="60"
                  cy="60"
                  r="48"
                  strokeWidth="21"
                  fill="none"
                />
                {m.coverage > 0 && (
                  <circle
                    cx="60"
                    cy="60"
                    r="48"
                    strokeWidth="21"
                    fill="none"
                    stroke="var(--cover)"
                    pathLength="100"
                    strokeDasharray={
                      full ? undefined : 100 * m.coverage + " 100"
                    }
                    transform="rotate(-90 60 60)"
                  />
                )}
                {!full &&
                  m.coverage > 0.006 &&
                  m.coverage < 0.994 &&
                  [0, m.coverage].map((n) => (
                    <path
                      key={n}
                      d="M60 1 V23"
                      stroke="white"
                      strokeWidth="1.5"
                      transform={"rotate(" + 360 * n + " 60 60)"}
                    />
                  ))}
              </svg>
              <div aria-hidden="true">
                <strong>{pct(m.coverage)}</strong>
                <span>covered</span>
              </div>
            </div>
          </>
        )}
        <dl className="keyNumbers">
          <div>
            <dt>
              <i />
              Potential annual cut
            </dt>
            <dd>
              {figure(m, "potential")} <TonnesCO2 />
            </dd>
          </div>
          <div className={full ? "zero" : ""}>
            <dt>
              <i />
              Still needed per year
            </dt>
            <dd>
              {figure(m, "gap")} <TonnesCO2 />
            </dd>
          </div>
        </dl>
      </div>
      <div className="pace">
        <Info size={16} />
        <span>
          {!actions.length
            ? "No actions have been added yet."
            : m.hasRange
              ? "These totals show the low and high estimates. They cannot tell us if the city is on schedule."
              : m.surplus
                ? "Potential cuts exceed the baseline by " +
                  num(m.surplus) +
                  " t per year. Timing is unknown."
                : "These estimates cannot tell us if the city is on schedule."}
        </span>
      </div>
    </section>
  );
}
function BySector() {
  const { m, showActions, num } = useApp();
  const scale = m.groups[0].max;
  return (
    <section className="panel breakdown">
      <h2>Potential cuts by sector</h2>
      <p className="sectorSub">Estimated tonnes of CO₂ per year</p>
      <div className="sectorList">
        {m.groups.map((g) => (
          <button
            key={g.id}
            className="sectorline"
            onClick={() => showActions({ s: String(g.id) })}
          >
            <SectorIcon id={g.id} />
            <div>
              <div className="between">
                <span>{g.name}</span>{" "}
                <b>
                  {span(g.amount, g.max)} <span aria-hidden="true">t</span>
                  <span className="sr">tonnes of carbon dioxide per year</span>
                </b>
              </div>
              <div className="track" aria-hidden="true">
                <div
                  style={{
                    width: (scale ? (100 * g.max) / scale : 0) + "%",
                    background:
                      g.max === g.amount
                        ? g.color
                        : "linear-gradient(to right," +
                          g.color +
                          " " +
                          (100 * g.amount) / g.max +
                          "%," +
                          g.color +
                          "55 " +
                          (100 * g.amount) / g.max +
                          "%)",
                  }}
                />
              </div>
            </div>
            <span className="sr">View actions</span>
            <ChevronRight size={16} />
          </button>
        ))}
      </div>
    </section>
  );
}
export function Overview() {
  const { actions } = useApp();
  if (!actions.length) return <EmptyPublic />;
  return (
    <>
      <Hero />
      <div className="stats">
        <Coverage />
        <BySector />
      </div>
      <Catalog />
    </>
  );
}
export function Method({ close }) {
  const { m, num, pct, actions } = useApp();
  const excluded = actions.length - m.eligibleCount;
  return (
    <Dialog
      title="How we calculate the totals"
      close={close}
      cls="methodDialog"
    >
      <div className="pad method">
        <div className="soft">
          <b>Are we on track for {m.year}?</b>
          <p>
            {m.coversTarget
              ? "The plan could cover the target."
              : m.crossesTarget
                ? "The upper estimate covers the target, but the lower estimate falls short."
                : "Even at full effect, the plan falls short."}{" "}
            We need measured emissions over time to tell whether the city is
            reducing emissions fast enough.
          </p>
        </div>
        <h3>Annual baseline</h3>
        <p>
          {m.name} uses {num(m.baseline)} tonnes of CO₂ per year as its starting
          point for comparison. Net zero means cutting or offsetting that amount
          each year.
        </p>
        <h3>Potential cuts</h3>
        <p>
          We add the annual estimates for actions with a start year of {m.year}{" "}
          or earlier. We assume they reach full effect by {m.year} and their
          benefits do not overlap.
        </p>
        {excluded > 0 && (
          <p>
            {excluded} {excluded === 1 ? "action starts" : "actions start"}{" "}
            after {m.year} and {excluded === 1 ? "is" : "are"} excluded from
            these totals.
          </p>
        )}
        {m.hasRange ? (
          <RangeMath m={m} />
        ) : (
          <>
            <code>
              {num(m.potential)} ÷ {num(m.baseline)} ={" "}
              {pct(m.potential / m.baseline)}
            </code>
            <p>
              {m.surplus
                ? "Coverage stops at 100%. The potential exceeds the baseline by " +
                  num(m.surplus) +
                  " t per year."
                : "The chart shows the share of the annual baseline that the plan could cover."}{" "}
              Green shows potential cuts. Red shows the remaining gap.
            </p>
            <h3>Remaining gap</h3>
            <code>
              {num(m.baseline)} − {num(m.covered)} = {num(m.gap)} t CO₂/year
            </code>
          </>
        )}
        <h3>Action status</h3>
        <p>
          The counts include every action in the city register. A change in
          status moves one action between groups. It does not change its
          estimated annual cut.
        </p>
        <p className="closingMethod">
          For actions marked completed within the plan, the city estimates a
          combined reduction of{" "}
          <b>{figure(m, "completedPotential")} t CO₂/year</b>. Actual savings
          have not been measured here.
        </p>
      </div>
    </Dialog>
  );
}
