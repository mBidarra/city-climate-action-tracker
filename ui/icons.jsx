import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  Bike,
  BusFront,
  TramFront,
  CarFront,
  Footprints,
  Sun,
  Lightbulb,
  Zap,
  Wind,
  PlugZap,
  Building2,
  House,
  School,
  Factory,
  Landmark,
  Recycle,
  Trash2,
  Leaf,
  Droplets,
  PackageOpen,
  Trees,
  Sprout,
  TreePine,
  Flower2,
  Waves,
  PenLine,
  Check,
  X,
  RotateCcw,
} from "lucide-react";
import { fold, sectors } from "./model.jsx";

// This catalog is the only source of graphics. An action can store an optional key.
const groups = [
  [
    ["bike", Bike, "Cycling", /bike|bicycl|cycle|cycling|ciclov/],
    ["bus", BusFront, "Bus", /onibus|bus\b|buses|fleet|frota/],
    ["tram", TramFront, "Rail", /tram|rail|metro|trem|vlt|train/],
    ["car", CarFront, "Car", /vehicle|\bcar|veiculo/],
    ["walk", Footprints, "Walking", /walk|pedestr|calcada/],
  ],
  [
    ["sun", Sun, "Solar", /solar|photovolta|fotovolta/],
    [
      "light",
      Lightbulb,
      "Lighting",
      /\bleds?\b|lighting|streetlight|iluminacao|lampada/,
    ],
    ["wind", Wind, "Wind", /wind|eolic/],
    ["charging", PlugZap, "Charging", /charging|charger|recarga/],
    ["power", Zap, "Electricity", /power|electric|eletric/],
  ],
  [
    ["building", Building2, "Buildings", /building|edific|predio/],
    ["home", House, "Housing", /home|housing|casa|residenc/],
    ["school", School, "Schools", /school|escola/],
    ["industry", Factory, "Industry", /factor|industr/],
    ["public", Landmark, "Civic", /civic|city hall|prefeitura/],
  ],
  [
    ["recycle", Recycle, "Recycling", /recycl|recicla/],
    ["waste", Trash2, "Collection", /landfill|coleta|garbage|rubbish/],
    ["compost", Leaf, "Compost", /compost|organic/],
    ["water", Droplets, "Water", /water|sewage|agua/],
    ["package", PackageOpen, "Packaging", /packag|embalagem/],
  ],
  [
    ["trees", Trees, "Trees", /tree|arvore|reforest|reflorest/],
    ["seedling", Sprout, "Planting", /planting|plantio|agricultur/],
    ["forest", TreePine, "Forest", /forest|floresta/],
    ["garden", Flower2, "Gardens", /garden|park|parque|jardim/],
    ["wetland", Waves, "Wetlands", /wetland|lake|river|lago|mangue/],
  ],
];
const all = groups.flat(),
  byKey = new Map(all.map((entry) => [entry[0], entry]));
const sectorDefaults = ["bus", "power", "building", "recycle", "trees"];
export function suggested(a) {
  const terms = fold(a.title);
  const group = groups[a.sector];
  return (
    group?.find((entry) => entry[3].test(terms))?.[0] ||
    sectorDefaults[a.sector] ||
    all.find((entry) => entry[3].test(terms))?.[0] ||
    "compost"
  );
}
export function currentIcon(a) {
  return byKey.has(a.iconKey) ? a.iconKey : suggested(a);
}
const contrast = ["#2861a4", "#975b05", "#7150ac", "#ad482f", "#137052"];
export function ActionSymbol({ a, small = false }) {
  const key = currentIcon(a);
  const [, Icon, label] = byKey.get(key);
  return (
    <span
      className={small ? "secicon chosenIcon" : "initiativeIcon chosenIcon"}
      data-icon={key}
      aria-hidden="true"
      style={{
        color: contrast[a.sector] || "#126346",
        background: sectors[a.sector]?.tint || "#e9f5ed",
      }}
      title={label}
    >
      <Icon size={small ? 20 : 28} strokeWidth={1.9} />
    </span>
  );
}

function Choices({ action, choose, close }) {
  const ref = useRef(null),
    suggestedKey = suggested(action),
    selected = currentIcon(action);
  const [, Suggested, caption] = byKey.get(suggestedKey);
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    el.querySelector("[aria-pressed=true]")?.focus({ preventScroll: true });
    return () => el.close();
  }, []);
  return createPortal(
    <dialog
      ref={ref}
      className="symbolDialog"
      aria-labelledby="symbolTitle"
      onCancel={(e) => {
        e.preventDefault();
        e.stopPropagation();
        close();
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === ref.current) {
          let r = e.currentTarget.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientY < r.top ||
            e.clientX > r.right ||
            e.clientY > r.bottom
          )
            close();
        }
      }}
    >
      <div className="modalhead">
        <div>
          <h2 id="symbolTitle">Choose an icon</h2>
          <p>The icon appears next to the action title.</p>
        </div>
        <button
          className="icbtn"
          type="button"
          aria-label="Close icon library"
          onClick={close}
        >
          <X size={19} />
        </button>
      </div>
      <div className="symbolGrid">
        <button
          type="button"
          className="autoIcon"
          aria-pressed={!action.iconKey}
          onClick={() => choose(undefined)}
        >
          <span>
            <Suggested size={21} />
          </span>
          <span>
            <b>Automatic</b>
            <small>Suggested for this action · {caption}</small>
          </span>
          {action.iconKey ? <RotateCcw size={17} /> : <Check size={18} />}
        </button>
        {groups.map((entries, idx) => (
          <div
            className="iconGroup"
            key={idx}
            role="group"
            aria-label={sectors[idx].name}
          >
            <div>{sectors[idx].name}</div>
            <div className="iconRow">
              {entries.map(([id, Icon, name]) => (
                <button
                  key={id}
                  type="button"
                  aria-label={name}
                  data-choice={id}
                  aria-pressed={!!action.iconKey && id === selected}
                  className="iconChoice"
                  onClick={() => choose(id)}
                >
                  <Icon
                    size={22}
                    style={{ color: contrast[idx] }}
                    strokeWidth={1.9}
                  />
                  <span>{name}</span>
                  {action.iconKey && id === selected && (
                    <Check className="tileCheck" size={13} />
                  )}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </dialog>,
    document.body,
  );
}
export function ChangeIcon({ action, onChange }) {
  const [open, setOpen] = useState(false),
    button = useRef(null);
  function close() {
    setOpen(false);
    requestAnimationFrame(() => button.current?.focus({ preventScroll: true }));
  }
  function choose(key) {
    onChange(key);
    close();
  }
  return (
    <>
      <button
        type="button"
        ref={button}
        className="link changeSymbol"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <PenLine size={14} />
        Change icon
      </button>
      {open && <Choices action={action} choose={choose} close={close} />}
    </>
  );
}
