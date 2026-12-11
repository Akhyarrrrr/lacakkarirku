import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <div className="box max-w-sm p-6">
        <h1 className="head text-2xl">Nothing here</h1>
        <p className="meta mt-2">The link may be old, or the job was removed.</p>
        <Link className="btn btn-pen mt-5" href="/dashboard">Back to Today</Link>
      </div>
    </main>
  );
}
