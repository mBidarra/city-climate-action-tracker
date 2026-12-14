"use client";
import React from "react";
import { ResidentView } from "./resident";
import { Picker } from "./picker";
import { useRouter } from "next/navigation";
export function HomePage({ cities, report }) {
  const router = useRouter();
  const { actions, summary, ...city } = report || {};
  const finder = cities.length ? (
    <Picker
      cities={cities}
      value={report?.id}
      change={(id) =>
        router.push("/?city=" + id + (window.location.hash || "#home"), {
          scroll: false,
        })
      }
    />
  ) : (
    <p className="smallInfo">No city has published a report yet.</p>
  );
  return (
    <ResidentView
      key={report?.id || 0}
      finder={finder}
      calculated={summary}
      city={report ? city : null}
      records={actions ?? []}
    />
  );
}
