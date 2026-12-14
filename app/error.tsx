"use client";
export default function ErrorView({ reset }: { reset: () => void }) {
  return (
    <main className="container directory">
      <h1>Unable to load the report</h1>
      <p>Please try again in a moment.</p>
      <button className="btn primary" onClick={reset}>
        Try again
      </button>{" "}
      <a className="btn" href="/">
        Home
      </a>
    </main>
  );
}
