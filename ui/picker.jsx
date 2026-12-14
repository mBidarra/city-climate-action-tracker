"use client";
import React, { useRef, useLayoutEffect } from "react";
import $ from "jquery";

import { MapPin } from "lucide-react";
export const place = (c) => c.name + (c.region ? " · " + c.region : "");
export function Picker({ cities, value, change, label = "Choose your city" }) {
  const node = useRef(null),
    latest = useRef(change);
  latest.current = change;
  useLayoutEffect(() => {
    if (!$.fn.select2) {
      const init = require("select2");
      if (!$.fn.select2) init(window, $);
    }
    const el = $(node.current);
    const dialog = el.closest("dialog");
    el.select2({
      placeholder: "Type a city or region",
      width: "100%",
      minimumResultsForSearch: 0,
      dropdownParent: dialog.length ? dialog : $(document.body),
      language: {
        noResults: () => "No matching city. Try a different spelling.",
      },
    });
    el.next().find(".select2-selection").attr("aria-label", label);
    el.on("select2:select", (e) => latest.current(Number(e.params.data.id)));
    el.on("select2:open", () => {
      const input = document.querySelector(".select2-search__field");
      if (input) {
        input.placeholder = "Search by city or region";
        input.setAttribute("aria-label", "Search by city or region");
        input.focus();
      }
    });
    return () => {
      el.off("select2:select select2:open");
      el.select2("destroy");
    };
  }, [cities, label]);
  useLayoutEffect(() => {
    $(node.current)
      .val(value || "")
      .trigger("change.select2");
  }, [value, cities]);
  return (
    <div className="finder">
      <span className="finderLabel">{label}</span>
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
