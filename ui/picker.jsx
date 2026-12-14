"use client";
import React, { useId, useRef, useLayoutEffect } from "react";
import $ from "jquery";

import { MapPin } from "lucide-react";
export const place = (c) => c.name + (c.region ? " · " + c.region : "");
export function Picker({ cities, value, change, label = "Choose your city" }) {
  const labelId = useId();
  const node = useRef(null),
    feedback = useRef(null),
    restoreFocus = useRef(false),
    latest = useRef(change);
  latest.current = change;
  useLayoutEffect(() => {
    if (!$.fn.select2) {
      const init = require("select2");
      if (!$.fn.select2) init(window, $);
    }
    const el = $(node.current);
    const parent = el.closest("dialog, main");
    el.select2({
      placeholder: "Type a city or region",
      width: "100%",
      minimumResultsForSearch: 0,
      dropdownParent: parent.length ? parent : $(document.body),
      language: {
        noResults: () => "No matching city. Try a different spelling.",
      },
    });
    // Select2 adds a second read-only textbox around the value. Give the
    // combobox the visible name and expose its value as the description.
    const selection = el.next().find(".select2-selection");
    const rendered = selection.find(".select2-selection__rendered");
    rendered.removeAttr("role aria-readonly");
    selection.attr({
      "aria-labelledby": labelId,
      "aria-haspopup": "listbox",
      "aria-describedby": rendered.attr("id"),
    });
    if (restoreFocus.current) selection[0].focus({ preventScroll: true });
    el.on("select2:select", (e) => latest.current(Number(e.params.data.id)));
    // Select2 puts an alert inside the listbox and keeps the last match
    // active when the result set becomes empty. Announce it separately.
    const widget = el.data("select2");
    const search = widget.dropdown.$search;
    widget.on("results:message", () => {
      selection.add(search).removeAttr("aria-activedescendant");
      const message = widget.$results.find(".select2-results__message");
      message
        .removeAttr("aria-live")
        .attr({ role: "option", "aria-disabled": "true" });
      feedback.current.textContent = message.text();
    });
    widget.on("results:all", () => {
      const count = widget.$results.find("[role=option][aria-selected]").length;
      if (count)
        feedback.current.textContent =
          count === 1 ? "1 city found" : count + " cities found";
    });
    el.on("select2:open", () => {
      const resultsId = selection.attr("aria-owns");
      if (resultsId) {
        selection.attr("aria-controls", resultsId);
        document
          .getElementById(resultsId)
          ?.setAttribute("aria-label", "City and region suggestions");
      }
      const input = search[0];
      if (input) {
        input.placeholder = "Search by city or region";
        input.setAttribute("aria-label", "Search by city or region");
        input.focus();
      }
    });
    el.on("select2:close", () => {
      selection.removeAttr("aria-controls");
      feedback.current.textContent = "";
    });
    return () => {
      restoreFocus.current = selection[0] === document.activeElement;
      el.off("select2:select select2:open select2:close");
      el.select2("destroy");
    };
  }, [cities, label, labelId]);
  useLayoutEffect(() => {
    $(node.current)
      .val(value || "")
      .trigger("change.select2");
  }, [value, cities]);
  return (
    <div className="finder">
      <span className="finderLabel" id={labelId}>
        {label}
      </span>
      <span className="sr" ref={feedback} role="status" aria-atomic="true" />
      <div className="pickerBox">
        <MapPin size={17} />
        <select ref={node} defaultValue={value || ""} aria-label={label}>
          <option value=""></option>
          {cities.map((c) => (
            <option key={c.id} value={c.id}>
              {place(c)}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
