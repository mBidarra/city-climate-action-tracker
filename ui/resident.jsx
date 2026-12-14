import React, { useLayoutEffect, useEffect, useRef, useState } from "react";
import { LockKeyhole } from "lucide-react";
import { blank, num, pct } from "./format.js";
import { metrics } from "./model.jsx";
import { Logo } from "./art.jsx";
import { Context } from "./common.jsx";
import { Overview, Method } from "./dashboard.jsx";
import { Home, Learn, PageLink } from "./welcome.jsx";

const titles = {
  home: "Home",
  report: "Climate report",
  "climate-actions": "What are climate actions?",
  "greenhouse-gases": "What are greenhouse gases?",
};
export function residentRecord({
  id,
  title,
  sector,
  amount,
  status,
  year,
  iconKey,
  range,
}) {
  return {
    id,
    title,
    sector,
    amount,
    status,
    year,
    iconKey,
    range: range ? { low: range.low, high: range.high } : null,
  };
}
export function ResidentView({
  finder,
  loggedIn,
  city,
  records,
  calculated,
  preview = false,
}) {
  const actions = records.map(residentRecord);
  const [page, setPage] = useState(() => (preview ? "report" : "home"));
  const [filter, setFilter] = useState(blank);
  const [method, setMethod] = useState(false);
  const [jump, setJump] = useState(0);
  const main = useRef(null);
  const m = city ? metrics(actions, city, calculated) : null;
  const adminPage = loggedIn ? "/admin" : "/login";
  const showActions = (opts = {}) => {
    setFilter({ ...blank, ...opts });
    setJump((n) => n + 1);
  };
  useLayoutEffect(() => {
    if (jump === 0 || page !== "report") return;
    const list = main.current?.querySelector(".publicCat");
    list?.focus({ preventScroll: true });
    list?.scrollIntoView({ block: "start" });
  }, [jump]);
  const navigate = (next) => {
    setMethod(false);
    setFilter(blank);
    setPage(next);
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  };
  useEffect(() => {
    if (preview) return;
    if (!Object.hasOwn(titles, location.hash.slice(1)))
      history.replaceState(null, "", "#" + page);
    const routeChange = () =>
      navigate(
        Object.hasOwn(titles, location.hash.slice(1))
          ? location.hash.slice(1)
          : "home",
      );
    if (location.hash !== "#" + page) routeChange();
    window.addEventListener("hashchange", routeChange);
    return () => window.removeEventListener("hashchange", routeChange);
  }, [preview]);
  useLayoutEffect(() => {
    if (preview) return;
    document.title = titles[page] + " · " + (city?.name || "Climate Tracker");
  }, [page, preview, city]);
  const follow = (event, next) => {
    if (preview || page === next) {
      event.preventDefault();
      navigate(next);
    }
  };
  const app = {
    m,
    actions,
    num,
    pct,
    follow,
    filter,
    setFilter,
    showActions,
    finder,
    showCalc: () => setMethod(true),
  };
  return (
    <Context.Provider value={app}>
      <div
        className={
          "app variantC merged resident " + (page === "home" ? "atHome" : "")
        }
      >
        <header>
          <div className="container headerInner">
            <PageLink to="home" className="brand" title="Home">
              <Logo />
              <span title={city?.name}>{city?.name || "Climate Tracker"}</span>
              {city && (
                <>
                  <i />
                  Climate
                </>
              )}
            </PageLink>
            <nav aria-label="Public pages">
              {["home", "report"].map((key) => (
                <PageLink
                  key={key}
                  to={key}
                  aria-current={page === key ? "page" : undefined}
                >
                  {titles[key]}
                </PageLink>
              ))}
            </nav>
            {!preview && (
              <a className="btn adminLogin" href={adminPage}>
                <LockKeyhole size={16} />
                {loggedIn ? "City team" : "Admin sign in"}
              </a>
            )}
          </div>
        </header>
        <main
          ref={main}
          tabIndex={-1}
          className={page === "home" ? "homeMain" : "container"}
          aria-label={titles[page]}
        >
          {page === "home" ? (
            <Home />
          ) : page === "report" ? (
            <>
              {finder && <div className="reportPicker">{finder}</div>}
              {city ? (
                <Overview />
              ) : (
                <div className="awaitCity">
                  <h1>Find your climate report</h1>
                  <p>
                    Choose a city above to see its target and climate actions.
                  </p>
                </div>
              )}
            </>
          ) : (
            <Learn topic={page} />
          )}
        </main>
        {page === "report" && city && actions.length > 0 && (
          <footer className="container residentFoot">
            <span>Climate Tracker · {city.name}</span>
            <button className="link" onClick={() => setMethod(true)}>
              How the estimates work
            </button>
          </footer>
        )}
        {method && <Method close={() => setMethod(false)} />}
      </div>
    </Context.Provider>
  );
}
