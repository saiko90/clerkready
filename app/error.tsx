"use client";
import Link from "next/link";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main id="main" className="band">
      <div className="narrow">
        <h1>Something went wrong</h1>
        <p className="lede">Please try again. If it keeps happening, email <a href="mailto:support@getclerkready.com">support@getclerkready.com</a>.</p>
        <div className="cta" style={{ marginTop: 24 }}>
          <button type="button" className="btn big" onClick={() => reset()}>Try again</button>
          <Link className="btn ghost big" href="/">Home page</Link>
        </div>
      </div>
    </main>
  );
}
