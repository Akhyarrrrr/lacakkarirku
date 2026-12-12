import { Check } from 'lucide-react';
import Link from 'next/link';
import { FitRing } from '@/components/FitRing';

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

const CIRCLE = 'M30 18 C 12 4, 300 -6, 372 26 C 410 44, 404 150, 352 196 C 290 248, 60 246, 22 196 C -6 158, 6 70, 48 40';
const STRIKE = 'M16 80 C 120 77, 260 74, 386 70';
const STEP_MARK = ['mark', 'mark mark-pink', 'mark mark-mint'];

function DemoAd({ title, company, place, fit, reason, mark, source, age }: { title: string; company: string; place: string; fit: number; reason: string; mark: 'circle' | 'strike'; source: string; age: string }) {
  const kept = mark === 'circle';
  return (
    <figure className={`box relative p-5 pt-6 ${kept ? '' : 'rotate-[1.2deg] text-ink-faint'}`}>
      <span className="tape absolute -top-3 left-5">via {source}</span>
      <span className="hand num absolute top-3 right-5 text-lg text-ink-soft">{age}</span>
      <p className="head mt-3 text-[length:var(--text-xl)]">{kept ? <span className="mark mark-sweep on">{title}</span> : title}</p>
      <p className="mt-2 font-semibold">{company}</p>
      <p className="meta">{place}</p>
      <div className="mt-4 flex items-center gap-4">
        <FitRing fit={fit} size={52} label={false} />
        <span className="flex gap-1.5 text-[15px] leading-snug">
          {kept && <Check size={18} strokeWidth={3} className="mt-0.5 shrink-0 text-tick" aria-hidden />}
          {reason}
        </span>
      </div>
      <svg aria-hidden className="pointer-events-none absolute inset-[-12px] overflow-visible" viewBox="0 0 400 240" preserveAspectRatio="none">
        <path
          className="pen-draw"
          pathLength={1}
          d={kept ? CIRCLE : STRIKE}
          fill="none"
          stroke={kept ? 'var(--tick)' : 'var(--ink-soft)'}
          strokeOpacity={kept ? 1 : 0.7}
          strokeWidth={kept ? 6 : 4}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <figcaption className="sr-only">{kept ? 'A demo job, circled to save it' : 'A demo job, struck out to skip it'}</figcaption>
    </figure>
  );
}

export default function LandingPage() {
  return (
    <div className="mx-auto max-w-5xl px-5 pb-16 pt-[max(env(safe-area-inset-top),20px)] lg:px-10">
      <header className="flex items-center justify-between py-3">
        <span className="head text-xl"><span className="mark mark-sky">LacakKarirku</span></span>
        <Link href="/sign-in" className="btn">Sign in</Link>
      </header>

      <main>
        <section className="grid gap-10 py-10 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:py-16">
          <div>
            <h1 className="head text-[clamp(2.6rem,10vw,4.75rem)]">
              Every new job worth your time, in <span className="mark mark-sweep on">one inbox.</span>
            </h1>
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
            <p className="hand mt-4 text-[21px] text-pen">The demo is a shared account with made-up jobs. It resets every night.</p>
          </div>
          <div className="relative flex flex-col gap-9 px-3 pt-4" aria-label="How a job looks">
            <DemoAd title="Frontend Engineer" company="Ruang Reka" place="Hybrid · Jakarta" fit={4} reason="Matches React, TypeScript, Tailwind" mark="circle" source="Glints and LinkedIn" age="3 h ago" />
            <DemoAd title="Senior Frontend Engineer" company="Nusantara Cloud" place="Remote · Indonesia" fit={4} reason="Asks for 6+ years" mark="strike" source="JobStreet" age="2 d ago" />
            <div aria-hidden className="postit absolute -right-1 -bottom-6 w-44 rotate-[3deg] px-3 py-2 sm:-right-4">
              <p className="hand text-[22px]">Follow up!</p>
              <p className="text-sm font-semibold">Studio Sela · today</p>
            </div>
          </div>
        </section>

        <section aria-labelledby="how" className="pt-10">
          <h2 id="how" className="sr-only">How it works</h2>
          <div className="grid gap-5 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <div key={s.head} className="box p-6">
                <h3 className="head text-[length:var(--text-xl)]"><span className={STEP_MARK[i]}>{s.head}</span></h3>
                <p className="mt-3 leading-relaxed text-ink-soft">{s.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="built" className="mt-14">
          <h2 id="built" className="head text-[length:var(--text-lg)]"><span className="mark mark-apricot">How it is built</span></h2>
          <p className="mt-3 max-w-prose leading-relaxed text-ink-soft">
            Next.js on Vercel with Postgres on Neon. Collection runs on a schedule on the server and on a laptop for sites that block
            servers; every posting is normalised, deduplicated by fingerprint, checked for liveness and scored with transparent rules,
            with an optional AI read for the best matches. Installable on iPhone as a web app with push notifications.
          </p>
        </section>
      </main>

      <footer className="mt-14 flex flex-wrap items-center justify-between gap-3 border-t-2 border-dashed border-rule-soft pt-6 text-sm text-ink-soft">
        <span>A personal tool by Akhyar</span>
        <a href="https://akhyar.dev" className="underline">akhyar.dev</a>
      </footer>
    </div>
  );
}
