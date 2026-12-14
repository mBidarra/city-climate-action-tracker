import React, { useState, useEffect, useRef } from "react";
import { publish, reviewAction, removeAction, saveCity } from "../app/actions";
import { ArrowLeft, ArrowRight, CheckCircle2, X, Eye } from "lucide-react";

import { empty, metrics } from "./model.jsx";
import { blank, num, pct } from "./format.js";
import { Context, Dialog } from "./common.jsx";
import { ProjectionPage, StaffTabs } from "./projection-view.jsx";
import { Admin, Review } from "./admin.jsx";
import { ResidentView } from "./resident.jsx";
import { CityConfig } from "./setup.jsx";
import { TeamHeader } from "./access.jsx";

export function Workspace({
  tab,
  setTab,
  switcher,
  cities,
  city,
  actions,
  signOut,
}) {
  const [filter, setFilter] = useState(blank),
    [modal, setModal] = useState(null);
  const [source, setSource] = useState(""),
    [draft, change] = useState(null);
  const [toast, setToast] = useState(""),
    [preview, setPreview] = useState(false);
  const [failure, warn] = useState("");
  const [loading, load] = useState(false);
  const timer = useRef(),
    busy = useRef(false);
  const lastScroll = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const m = metrics(actions, city);
  const close = () => {
    warn("");
    setModal(null);
    change(null);
  };
  const notice = (text) => {
    clearTimeout(timer.current);
    setToast(text);
    timer.current = setTimeout(() => setToast(""), 5000);
  };
  const review = (d) => {
    change({
      confirmation: crypto.randomUUID(),
      ...d,
      initialRange: d.data.range,
    });
    setModal("review");
  };
  const edit = (original) => {
    if (busy.current) return;
    const data = original
      ? {
          title: original.title,
          sector: original.sector,
          amount: original.amount,
          range: original.range,
          status: original.status,
          year: original.year,
          iconKey: original.iconKey,
        }
      : { ...empty };
    review({ data, source: original?.source || "", original });
  };
  const run = async (task, success) => {
    if (busy.current) return;
    busy.current = true;
    warn("");
    load(true);
    try {
      const r = await task();
      if (!r.ok) warn(r.error);
      else success(r.value);
    } catch {
      warn(
        "Connection interrupted. Please check the latest data and try again.",
      );
    } finally {
      busy.current = false;
      load(false);
    }
  };
  const extract = () => {
    if (!source.trim() || busy.current) return;
    const confirmation = crypto.randomUUID();
    run(
      () => reviewAction({ text: source, city: city.id, confirmation }),
      (proposal) => {
        review({ ...proposal, source, yearHint: proposal.data.year });
      },
    );
  };
  const save = (data, original) =>
    run(
      () =>
        publish(city.id, {
          ...data,
          id: original?.id,
          confirmation: draft.confirmation,
          proof: draft.proof,
          confirmed: !!draft.confirmed,
        }),
      () => {
        if (!original && data.source) setSource("");
        close();
        setFilter(blank);
        notice(original ? "Changes saved" : "Action published");
      },
    );
  const remove = (id) =>
    run(
      () => removeAction(city.id, id),
      () => {
        close();
        setFilter(blank);
        notice("Action removed");
      },
    );
  const updateCity = (next) =>
    run(
      () => saveCity(city.id, next),
      () => {
        close();
        notice("Target updated");
      },
    );
  const config = () => {
    if (!busy.current) {
      warn("");
      setModal("city");
    }
  };
  const openPreview = () => {
    lastScroll.current = window.scrollY;
    setToast("");
    setPreview(true);
    window.scrollTo(0, 0);
  };
  const back = () => {
    setPreview(false);
    requestAnimationFrame(() => window.scrollTo(0, lastScroll.current));
  };
  const app = {
    city,
    actions,
    m,
    num,
    pct,
    filter,
    setFilter,
    config,
    cities,
    superAdmin: !!switcher,
    edit,
    remove,
    save,
    updateCity,
    extract,
    source,
    setSource,
    backImport: close,
    loading,
    failure,
  };
  if (preview)
    return (
      <>
        <div
          className="demoBar previewBar"
          role="region"
          aria-label="Preview controls"
        >
          <div className="container">
            <span>
              <Eye size={16} />
              Public preview
            </span>
            <button className="leaveDemo" onClick={back}>
              <ArrowLeft size={16} />
              Back to admin
            </button>
          </div>
        </div>
        <ResidentView city={city} records={actions} preview />
      </>
    );
  return (
    <Context.Provider value={app}>
      <div className="app variantC merged team">
        <TeamHeader
          city={city}
          allCities={!!switcher}
          configure={config}
          preview={openPreview}
          signOut={signOut}
        />
        <main className="container">
          {switcher}
          {failure && !modal && (
            <p className="formError" role="alert">
              {failure} <a href="/login">Sign in</a>
            </p>
          )}
          <StaffTabs tab={tab} setTab={setTab} />
          {tab === "projection" ? (
            <ProjectionPage onManage={() => setTab("actions")} />
          ) : (
            <Admin />
          )}
        </main>
        <footer className="container">
          <span>
            Climate Tracker · {city.name} · {city.region}
          </span>
          <span>Saved changes appear in the public report.</span>
        </footer>
        {modal === "city" && <CityConfig close={close} />}
        {modal === "review" && draft && (
          <Review draft={draft} change={change} close={close} />
        )}
        {toast && (
          <div className="toast" role="status">
            <CheckCircle2 size={19} />
            {toast}
            <button onClick={openPreview}>
              View report <ArrowRight size={15} />
            </button>
            <button
              className="toClose"
              aria-label="Dismiss"
              onClick={() => setToast("")}
            >
              <X size={17} />
            </button>
          </div>
        )}
      </div>
    </Context.Provider>
  );
}
