import React, { useState } from "react";
import { MapPin, Info, ArrowRight } from "lucide-react";
import { now } from "./model.jsx";
import { Dialog, useApp } from "./common.jsx";
export const blankCity = { name: "", baseline: "", year: "" };
export function CityForm({
  cities = [],
  creating = false,
  superAdmin = false,
  values,
  setValues,
  save,
  close,
}) {
  const update = (key) => (event) =>
    setValues({ ...values, [key]: event.target.value });
  const submit = (e) => {
    e.preventDefault();
    const city = {
      name: values.name.trim(),
      region: (values.region || "").trim(),
      baseline: Number(values.baseline),
      year: Number(values.year),
    };
    if (
      !city.name ||
      !Number.isFinite(city.baseline) ||
      city.baseline <= 0 ||
      !Number.isInteger(city.year)
    )
      return;
    const normal = (v) => v.trim().toLowerCase();
    if (
      cities.some(
        (c) =>
          c.id !== values.id &&
          normal(c.name) === normal(city.name) &&
          normal(c.region) === normal(city.region),
      )
    ) {
      e.currentTarget.elements.cityName.setCustomValidity(
        "This city and region are already listed.",
      );
      e.currentTarget.reportValidity();
      return;
    }
    save(city);
  };
  return (
    <form
      onSubmit={submit}
      className="cityForm"
      onChange={(e) => e.currentTarget.elements.cityName.setCustomValidity("")}
    >
      <div className="formFields">
        <label>
          City name
          <div className="cityName">
            <MapPin size={17} />
            <input
              name="cityName"
              readOnly={!superAdmin}
              placeholder="Enter the city name"
              value={values.name}
              maxLength={80}
              required
              pattern=".*\S.*"
              title="Enter a city name"
              autoComplete="off"
              onChange={update("name")}
            />
          </div>
        </label>
        <label>
          Region
          <input
            name="region"
            readOnly={!superAdmin}
            value={values.region || ""}
            required
            maxLength={100}
            pattern=".*\S.*"
            placeholder="State, province or region"
            onChange={update("region")}
          />
        </label>
        <label>
          Annual baseline emissions
          <div className="unitField">
            <input
              name="baseline"
              type="number"
              inputMode="decimal"
              value={values.baseline}
              min="0.001"
              max="999999999"
              step="0.001"
              required
              onChange={update("baseline")}
              aria-describedby="baselineHelp"
              placeholder="Annual total"
            />
            <span>t CO₂ / year</span>
          </div>
          <small id="baselineHelp">
            The annual CO₂ emissions used to compare estimated cuts.
          </small>
        </label>
        <label>
          Net-zero target year
          <input
            name="targetYear"
            type="number"
            inputMode="numeric"
            min={now + 1}
            max={2200}
            step={1}
            required
            value={values.year}
            placeholder="YYYY"
            aria-describedby="yearHelp"
            onChange={update("year")}
          />
          <small id="yearHelp">Choose a year after {now}.</small>
        </label>
        {close && !creating && (
          <div className="effect">
            <Info size={17} />
            Updates recalculate the dashboard and keep all saved actions.
          </div>
        )}
      </div>
      {close ? (
        <div className="modalfoot">
          <button type="button" className="btn plain" onClick={close}>
            Cancel
          </button>
          <button className="btn primary" type="submit">
            {creating ? "Add city" : "Save target"}
          </button>
        </div>
      ) : (
        <button className="btn primary createCity" type="submit">
          Save and add actions <ArrowRight size={18} />
        </button>
      )}
    </form>
  );
}
export function CityConfig({ close }) {
  const { city, cities, superAdmin, updateCity } = useApp();
  const [values, setValues] = useState(city);
  return (
    <Dialog title="City target" close={close}>
      <CityForm
        values={values}
        setValues={setValues}
        cities={cities}
        superAdmin={superAdmin}
        save={updateCity}
        close={close}
      />
    </Dialog>
  );
}
