import React, { useContext, useRef, useLayoutEffect } from "react";
import {
  Bike,
  Lightbulb,
  X,
  Clock3,
  CircleDashed,
  CircleCheck,
  ChevronDown,
} from "lucide-react";
import { sectors, statusNames, fold } from "./model.jsx";

export const Context = React.createContext();
export const useApp = () => useContext(Context);
export function TonnesCO2() {
  return (
    <small>
      <span aria-hidden="true">t CO₂</span>
      <span className="sr">tonnes of carbon dioxide</span>
    </small>
  );
}
export function Status({ value }) {
  const Icon = [CircleDashed, Clock3, CircleCheck][value];
  if (!Icon) return null;
  return (
    <span className={"status status" + value}>
      <Icon size={14} />
      {statusNames[value]}
    </span>
  );
}
export function Sector({ id, icon = true }) {
  if (!sectors[id]) return null;
  return (
    <span className="sec">
      {icon && <SectorIcon id={id} small />}
      {sectors[id].name}
    </span>
  );
}
export function SectorIcon({ id, small = false, title = "" }) {
  const item = sectors[id];
  if (!item) return null;
  const Icon =
    id === 0 && /ciclo|cycle|bike/.test(fold(title))
      ? Bike
      : id === 1 && /led|ilumin|streetlight/.test(fold(title))
        ? Lightbulb
        : item.icon;
  return (
    <span
      className={"secicon " + (small ? "small" : "")}
      style={{ background: item.tint, color: item.color }}
    >
      <Icon size={small ? 15 : 20} strokeWidth={2.1} />
    </span>
  );
}
export function Select({
  value,
  change,
  options,
  placeholder,
  label,
  required = false,
  className = "",
  ...props
}) {
  return (
    <div className={"select " + className}>
      <select
        required={required}
        aria-label={label}
        value={value}
        onChange={(e) => change(e.target.value)}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((text, i) => (
          <option key={i} value={i}>
            {text}
          </option>
        ))}
      </select>
      <ChevronDown size={16} />
    </div>
  );
}
export function Dialog({
  title,
  subtitle,
  children,
  close,
  wide = false,
  drawer = false,
  cls = "",
}) {
  const { failure, loading } = useContext(Context) ?? {};
  const d = useRef();

  useLayoutEffect(() => {
    const dialog = d.current;
    const trigger = document.activeElement;
    dialog.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = old;
      if (trigger instanceof HTMLElement && trigger.isConnected)
        trigger.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={d}
      className={[wide ? "wide" : "", drawer ? "drawer" : "", cls].join(" ")}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === d.current) {
          const pos = d.current.getBoundingClientRect();
          if (
            e.clientX < pos.left ||
            e.clientX > pos.right ||
            e.clientY < pos.top ||
            e.clientY > pos.bottom
          )
            close();
        }
      }}
    >
      <div className="modalhead">
        <div>
          <h2 id="dialog-title">{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <button className="icbtn" aria-label={"Close"} onClick={close}>
          <X size={20} />
        </button>
      </div>
      {failure && (
        <p className="formError" role="alert">
          {failure}
        </p>
      )}
      {loading && (
        <p role="status" className="saving">
          Saving changes…
        </p>
      )}
      {children}
    </dialog>
  );
}
export function Source({ text, highlights = [] }) {
  let parts = [text];
  for (const h of highlights)
    parts = parts.flatMap((s) =>
      typeof s === "string"
        ? s.split(h).flatMap((seg, i) => (i ? [{ match: h }, seg] : [seg]))
        : s,
    );
  return (
    <div className="srcQuote">
      {parts.map((part, i) =>
        typeof part === "string" ? part : <mark key={i}>{part.match}</mark>,
      )}
    </div>
  );
}
