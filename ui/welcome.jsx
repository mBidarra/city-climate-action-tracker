import React from "react";
import $ from "jquery";
import {
  ArrowRight,
  ChevronRight,
  ExternalLink,
  Bike,
  House,
  Car,
  Trash2,
} from "lucide-react";
import { Landscape } from "./art.jsx";
import { useApp } from "./common.jsx";

export function PageLink({ to, children, ...props }) {
  const { follow } = useApp();
  return (
    <a href={"#" + to} onClick={(event) => follow(event, to)} {...props}>
      {children}
    </a>
  );
}
function ReportLink({ home = false }) {
  const { m, finder } = useApp();
  if (home && !m && finder)
    return (
      <button
        className="btn primary viewReport"
        onClick={() => $(".welcomeCity .finder select").select2("open")}
      >
        View climate report <ArrowRight />
      </button>
    );
  return (
    <PageLink className="btn primary viewReport" to="report">
      View climate report <ArrowRight />
    </PageLink>
  );
}
export function Home() {
  const { m, finder } = useApp();
  return (
    <section className="welcomeCity">
      <div className="container introFrame">
        <div className="welcomeCopy">
          <h1>
            Welcome to the
            <br />
            <strong>Climate Tracker</strong>
          </h1>
          <p>
            Explore the{" "}
            <PageLink to="climate-actions">climate actions</PageLink>{" "}
            {m ? m.name : "your city"} is taking to meet its goals for reducing
            emissions of{" "}
            <PageLink to="greenhouse-gases">greenhouse gases</PageLink>.
          </p>
          {finder}
          <ReportLink home />
        </div>
      </div>
      <Landscape wide />
    </section>
  );
}
const articles = {
  "greenhouse-gases": {
    label: "Greenhouse gases",
    headline: "What are greenhouse gases?",
    intro:
      "These gases hold some of Earth’s heat in the air. As more of them build up, the planet gets warmer.",
    section: "Where do they come from?",
    examples: [
      [
        Car,
        "Carbon dioxide (CO₂)",
        "A car releases CO₂ when it burns petrol or diesel.",
      ],
      [
        Trash2,
        "Methane (CH₄)",
        "Food scraps can release methane as they break down in a landfill.",
      ],
    ],
    takeaway:
      "The climate report focuses on carbon dioxide. You’ll see “t CO₂” for tonnes of carbon dioxide.",
    related: "climate-actions",
    source: "US Environmental Protection Agency",
    url: "https://www.epa.gov/ghgemissions/overview-greenhouse-gases",
  },
  "climate-actions": {
    label: "Climate actions",
    headline: "What are climate actions?",
    intro:
      "Climate actions are steps a city takes to cut emissions or protect people from changes like hotter days and heavier rain.",
    section: "How can a city cut emissions?",
    examples: [
      [
        Bike,
        "Build safer bike lanes",
        "When people can bike instead of driving, fewer cars burn fuel.",
      ],
      [
        House,
        "Improve public buildings",
        "Better insulation helps a school stay warm while using less energy.",
      ],
    ],
    takeaway:
      "The report tracks projects to cut CO₂. Each project has a status and an estimated yearly impact. Even after work finishes, the amount of CO₂ saved is still an estimate.",
    related: "greenhouse-gases",
    source: "C40 Cities",
    url: "https://www.c40.org/what-we-do/raising-climate-ambition/1-5c-climate-action-plans/",
  },
};
function GreenhouseArt() {
  return (
    <svg viewBox="0 0 360 190" className="atmosphere" aria-hidden="true">
      <circle cx="70" cy="52" r="30" fill="#ffc961" />
      <g stroke="#f5b743" strokeWidth="3" strokeLinecap="round">
        {Array.from({ length: 12 }, (_, i) => (
          <path
            key={i}
            d="M70 11V4"
            transform={"rotate(" + i * 30 + " 70 52)"}
          />
        ))}
      </g>
      <path
        d="M8 216 Q181 -65 394 134"
        fill="none"
        stroke="#9ad9ce"
        strokeWidth="25"
        opacity=".65"
      />
      <circle cx="230" cy="317" r="205" fill="#52b1b1" />
      <path
        d="M68 190Q101 140 164 123Q200 133 198 151T228 171L212 190M261 115Q314 122 360 159V190H289Q297 168 269 154T261 115"
        fill="#4f9265"
      />
      <path
        d="M120 147q26 -14 43 -14m132 11 20 8M60 177l19 -18"
        stroke="#b1d588"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <g
        fill="none"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M106 74l51 35m-18 0h18l-6 -16" stroke="#b97410" />
        <path
          d="M202 101q12 -18 0 -30t0 -30l11 -14m-18 4 18 -4 1 16M243 102 Q290 10 326 119L311 109M326 119l5 -18"
          stroke="#c15c43"
        />
      </g>
    </svg>
  );
}
export function Learn({ topic }) {
  const a = articles[topic];
  return (
    <article className="lesson">
      <div className="crumbs" role="navigation" aria-label="Breadcrumb">
        <PageLink to="home">Home</PageLink>
        <ChevronRight size={15} />
        <span aria-current="page">{a.label}</span>
      </div>
      <section className="lessonHead">
        <div>
          <h1>{a.headline}</h1>
          <p>{a.intro}</p>
        </div>
        {topic === "climate-actions" ? <Landscape /> : <GreenhouseArt />}
      </section>
      <div className="reading">
        <h2>{a.section}</h2>
        <div className="examplePair">
          {a.examples.map(([Icon, title, copy]) => (
            <div className="localExample" key={title}>
              <span>
                <Icon size={24} />
              </span>
              <div>
                <h3>{title}</h3>
                <p>{copy}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="takeaway">
          <h2>Reading the report</h2>
          <p>{a.takeaway}</p>
          <div className="lessonActions">
            <ReportLink />
            <PageLink to={a.related} className="related">
              {articles[a.related].headline}
              <ArrowRight size={16} />
            </PageLink>
          </div>
        </div>
        <a
          className="citation"
          href={a.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          Learn more from {a.source}
          <ExternalLink size={14} />
        </a>
      </div>
    </article>
  );
}
