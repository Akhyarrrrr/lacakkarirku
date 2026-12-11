import Link from 'next/link';

export const metadata = {
  title: { absolute: 'LacakKarirku · Every new job worth your time, in one inbox' },
  description:
    'A personal job inbox: openings from LinkedIn, JobStreet, Glints, Kalibrr, Dealls and remote boards, scored against your CV, triaged with a swipe, tracked to the offer.',
};

const STEPS = [
  {
    head: 'Collect',
    body: 'Job boards and remote boards are read every morning. LinkedIn and Glints come from a small collector on a laptop, JobStreet, Indeed and KitaLulus from their alert emails, and anything else by sharing a link from your phone.',
  },
  {
    head: 'Triage',
    body: 'Each opening is scored 1 to 5 against your CV and search profile, with the reasons in plain words. Swipe right to circle it, left to strike it. Duplicates across sites show once.',
  },
  {
    head: 'Track',
    body: 'Record which CV you sent, set a follow-up date, and get a nudge on the day. Every status change lands on a timeline, so nothing slips.',
  },
];

function DemoAd({ title, company, place, fit, reason, mark }: { title: string; company: string; place: string; fit: number; reason: string; mark: 'circle' | 'strike' }) {
  return (
    <figure className={`box relative p-5 ${mark === 'strike' ? 'text-ink-faint' : ''}`}>
      <div className="flex justify-between text-sm text-ink-soft">
        <span>{mark === 'circle' ? 'Glints and LinkedIn' : 'JobStreet'}</span>
        <span className="num">{mark === 'circle' ? '3 h ago' : '2 d ago'}</span>
      </div>
      <p className="head mt-3 text-[length:var(--text-xl)]">{title}</p>
      <p className="mt-2 font-semibold">{company}</p>
      <p className="meta">{place}</p>
      <div className="mt-4 flex items-end gap-3 border-t border-rule-soft pt-3">
        <span className="head num text-[length:var(--text-2xl)] leading-none">{fit}<span className="text-base font-semibold text-ink-faint">/5</span></span>
        <span className="meta pb-0.5">{reason}</span>
      </div>
      <svg aria-hidden className="pointer-events-none absolute inset-[-12px] overflow-visible" viewBox="0 0 400 240" preserveAspectRatio="none">
        <path
          className="pen-draw"
          pathLength={1}
          d={mark === 'circle'
            ? 'M30 18 C 12 4, 300 -6, 372 26 C 410 44, 404 150, 352 196 C 290 248, 60 246, 22 196 C -6 158, 6 70, 48 40'
            : 'M16 92 C 120 86, 260 82, 386 76'}
          fill="none"
          stroke="var(--pen)"
          strokeWidth="5"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <figcaption className="sr-only">{mark === 'circle' ? 'A demo job, circled to save it' : 'A demo job, struck out to skip it'}</figcaption>
    </figure>
  );
}

export default function LandingPage() {
  return (
    <div className="mx-auto max-w-5xl px-5 pb-16 pt-[max(env(safe-area-inset-top),20px)] lg:px-10">
      <header className="flex items-center justify-between py-3">
        <span className="head text-xl">LacakKarirku</span>
        <Link href="/sign-in" className="btn btn-quiet -mr-3">Sign in</Link>
      </header>
      <div className="h-[var(--rule-heavy)] bg-ink" />

      <main>
        <section className="grid gap-10 py-10 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:py-16">
          <div>
            <h1 className="head text-[clamp(2.75rem,11vw,5.25rem)]">Every new job worth your time, in one inbox.</h1>
            <p className="mt-6 max-w-[34rem] text-lg leading-relaxed text-ink-soft">
              LacakKarirku gathers openings from the sites Indonesians actually use, scores each one against your CV, and lets you
              decide in a swipe. One calm list a day, instead of ten apps.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <form method="post" action="/api/demo">
                <button className="btn btn-pen btn-lg">Try the demo</button>
              </form>
              <Link href="/sign-in" className="btn btn-lg">Sign in</Link>
            </div>
            <p className="meta mt-3">The demo is a shared account with made-up jobs. It resets every night.</p>
          </div>
          <div className="flex flex-col gap-8 px-3 pt-2" aria-label="How a job looks">
            <DemoAd title="Frontend Engineer" company="Ruang Reka" place="Hybrid · Jakarta" fit={4} reason="Matches React, TypeScript, Tailwind" mark="circle" />
            <DemoAd title="Senior Frontend Engineer" company="Nusantara Cloud" place="Remote · Indonesia" fit={4} reason="Asks for 6+ years" mark="strike" />
          </div>
        </section>

        <section aria-labelledby="how" className="border-t-2 border-ink pt-8">
          <h2 id="how" className="sr-only">How it works</h2>
          <div className="grid gap-8 md:grid-cols-3 md:gap-0 md:divide-x md:divide-rule-soft">
            {STEPS.map((s) => (
              <div key={s.head} className="md:px-6 md:first:pl-0 md:last:pr-0">
                <h3 className="head text-[length:var(--text-xl)]">{s.head}</h3>
                <p className="mt-3 leading-relaxed text-ink-soft">{s.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="built" className="mt-14 border-t border-rule-soft pt-8">
          <h2 id="built" className="head text-[length:var(--text-lg)]">How it is built</h2>
          <p className="mt-3 max-w-prose leading-relaxed text-ink-soft">
            Next.js on Vercel with Postgres on Neon. Collection runs on a schedule on the server and on a laptop for sites that block
            servers; every posting is normalised, deduplicated by fingerprint, checked for liveness and scored with transparent rules,
            with an optional AI read for the best matches. Installable on iPhone as a web app with push notifications.
          </p>
        </section>
      </main>

      <footer className="mt-14 flex flex-wrap items-center justify-between gap-3 border-t border-rule-soft pt-6 text-sm text-ink-soft">
        <span>A personal tool by Akhyar</span>
        <a href="https://akhyar.dev" className="underline">akhyar.dev</a>
      </footer>
    </div>
  );
}
