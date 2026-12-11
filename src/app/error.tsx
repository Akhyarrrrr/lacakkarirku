'use client';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <div className="box max-w-sm p-6">
        <h1 className="head text-2xl">This page did not load</h1>
        <p className="meta mt-2">Nothing you saved was lost. Try again in a moment.</p>
        <button className="btn btn-pen mt-5" onClick={reset}>Try again</button>
      </div>
    </main>
  );
}
