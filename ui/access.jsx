"use client";
import React, { useState, useRef } from "react";
import {
  ArrowRight,
  ArrowLeft,
  LogOut,
  Landmark,
  LockKeyhole,
  Eye,
  EyeOff,
  Mail,
  Info,
  Flag,
  AlertCircle,
  KeyRound,
} from "lucide-react";
import { Logo, Landscape } from "./art.jsx";
import { signIn } from "../app/auth";

export function TeamHeader({ allCities, city, preview, configure, signOut }) {
  return (
    <header>
      <div className="container headerInner">
        <div className="brand">
          <Logo />
          <span title={city?.name}>{city?.name || "Climate Tracker"}</span>
          <i />
          {allCities ? "Super admin" : "City team"}
        </div>
        {!signOut && (
          <a className="returnHome link" href="/">
            <ArrowLeft size={16} />
            Home
          </a>
        )}
        {signOut && (
          <div className="navRight">
            {city && (
              <>
                <button
                  className="navConfig"
                  aria-label="City target"
                  title="City target"
                  onClick={configure}
                >
                  <Flag size={16} />
                  City target
                </button>
                <button
                  className="btn publicNav"
                  onClick={preview}
                  aria-label="Public preview"
                  title="Public preview"
                >
                  <Eye />
                  <span>Public preview</span>
                </button>
              </>
            )}
            <button
              className="signOut"
              onClick={signOut}
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut size={17} />
              <span>Sign out</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
export function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [reveal, setReveal] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const passwordField = useRef(null);
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const ok = await signIn(email.trim().toLowerCase(), password);
      if (ok) {
        location.assign("/admin");
        return;
      }
      setError(
        "Check your email and password. If you have tried several times, wait ten minutes.",
      );
      passwordField.current?.focus();
    } catch {
      setError("Sign-in is temporarily unavailable. Please try again.");
    }
    setBusy(false);
  };
  return (
    <div className="app variantC access">
      <TeamHeader />
      <main className="container accessMain">
        <div className="accessPanel">
          <div className="accessArt">
            <div className="artCopy">
              <div className="setupKicker">
                <Landmark size={17} />
                City team
              </div>
              <h2>Your climate actions</h2>
              <p>
                Review ongoing projects, update their status and publish changes
                for residents.
              </p>
            </div>
            <Landscape />
          </div>
          <section className="signinPanel">
            <div className="signinMark">
              <LockKeyhole size={22} />
            </div>
            <h1>Admin sign in</h1>
            <p>Access the city team workspace.</p>
            <form
              onSubmit={submit}
              className="formFields loginForm"
              autoComplete="on"
            >
              <label>
                Work email
                <div className="authInput">
                  <Mail size={18} />
                  <input
                    type="email"
                    required
                    name="email"
                    value={email}
                    placeholder="name@example.org"
                    autoComplete="username"
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setError("");
                    }}
                  />
                </div>
              </label>
              <div className="passwordBlock">
                <label htmlFor="password">Password</label>
                <div className="authInput">
                  <KeyRound size={17} />
                  <input
                    ref={passwordField}
                    type={reveal ? "text" : "password"}
                    id="password"
                    name="password"
                    required
                    value={password}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError("");
                    }}
                  />
                  <button
                    type="button"
                    className="reveal"
                    onClick={() => setReveal(!reveal)}
                    aria-label={reveal ? "Hide password" : "Show password"}
                    title={reveal ? "Hide password" : "Show password"}
                  >
                    {reveal ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
              {error && (
                <p role="alert" className="badLogin">
                  <AlertCircle size={16} />
                  {error}
                </p>
              )}
              <button
                type="submit"
                className="btn primary signIn"
                disabled={busy}
              >
                {busy ? "Signing in…" : "Sign in"}
                <ArrowRight size={17} />
              </button>
            </form>
            <div className="loginTip">
              <Info size={16} />
              <span>
                Need access? Contact your city’s account administrator.
              </span>
            </div>
          </section>
        </div>
        <p className="sessionNote">
          For authorized city staff only. Sessions last up to eight hours.
        </p>
      </main>
    </div>
  );
}
