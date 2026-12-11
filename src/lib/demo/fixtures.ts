// Fictional jobs for the public demo account. Companies and links are made up; links point at example.com.
import type { RawJob } from '../jobs/types';

export const DEMO_SKILLS = ['React', 'TypeScript', 'Next.js', 'JavaScript', 'Node.js', 'Tailwind CSS', 'Git', 'REST API'];
export const DEMO_KEYWORDS = ['frontend', 'fullstack', 'react', 'software engineer'];

type Sample = [slug: string, title: string, company: string, location: string, source: string, daysAgo: number, description: string, salary?: [number, number]];

const SAMPLES: Sample[] = [
  ['fullstack-kolektif', 'Fullstack Engineer', 'Kolektif Pixel', 'Remote, Indonesia', 'Glints', 0,
    'Build tools for creative studios with a distributed Indonesian team. Stack: TypeScript, React, Next.js, Node.js and PostgreSQL. 2+ years of experience. Weekly online planning, async by default.', [10_000_000, 16_000_000]],
  ['frontend-ruang-reka', 'Frontend Engineer', 'Ruang Reka', 'Hybrid, Jakarta, Indonesia', 'JobStreet', 1,
    'Build interfaces that help small businesses manage daily orders. React, TypeScript, Tailwind CSS, accessibility and Testing Library. You will create reusable components and test across devices.', [12_000_000, 18_000_000]],
  ['react-teras', 'React Developer', 'Teras Digital', 'Remote, Indonesia', 'LinkedIn', 1,
    'Improve a public-services web app used by thousands of residents. React, Next.js, REST API and Git. Junior to mid level, mentoring included.'],
  ['software-sela', 'Software Engineer', 'Studio Sela', 'On-site, Jakarta Selatan, Indonesia', 'Kalibrr', 2,
    'Build scheduling tools with the product and operations teams. JavaScript, Node.js, SQL and Git. 1–3 years of experience.', [9_000_000, 13_000_000]],
  ['web-pola', 'Web Developer', 'Pola Studio', 'Hybrid, Yogyakarta, Indonesia', 'Dealls', 3,
    'Ship marketing sites and a customer portal. Laravel, PHP, MySQL, JavaScript and Tailwind CSS.'],
  ['frontend-awan', 'Frontend Engineer (Remote)', 'Awan Produk', 'Remote, Worldwide', 'WeWorkRemotely', 3,
    'Work on a design-system-driven SaaS dashboard. React, TypeScript, Storybook, GraphQL. Fully remote, any time zone with 3 hours overlap with UTC+7.'],
  ['backend-arus', 'Backend Engineer', 'Arus Data', 'On-site, Bandung, Indonesia', 'JobStreet', 4,
    'Develop shipment tracking services. Node.js, PostgreSQL, Docker and REST API design. You will monitor database performance and document changes.'],
  ['mobile-lintas', 'Mobile Engineer', 'Lintas Aplikasi', 'Remote, Indonesia', 'LinkedIn', 5,
    'Help a small team improve an Android app. Kotlin, REST API, Git. Contract, open to applicants based in Indonesia.'],
  ['qa-awan', 'QA Automation Engineer', 'Awan Produk', 'Remote, Worldwide', 'Himalayas', 6,
    'Own end-to-end tests for a web platform. Playwright, TypeScript and REST API testing. Remote from any country.'],
  ['senior-nusantara', 'Senior Frontend Engineer', 'Nusantara Cloud', 'Remote, Indonesia', 'Glints', 7,
    'Lead the frontend of a cloud console. React, TypeScript, Next.js, performance work. Minimum 6 years of experience.'],
  ['data-simpul', 'Data Engineering Intern', 'Simpul Analitik', 'On-site, Surabaya, Indonesia', 'Indeed', 8,
    'Learn to build data pipelines with mentoring. Python, SQL and Git.'],
  ['fullstack-us', 'Full-Stack Engineer', 'Northwind Labs', 'Remote (USA)', 'Jobicy', 9,
    'Build internal tools with React and Node.js. Must reside in the United States.'],
];

/** The demo jobs with dates counted back from `now`, so a nightly reseed keeps them fresh. */
export function demoJobs(now = new Date()): RawJob[] {
  return SAMPLES.map(([slug, title, company, location, source, daysAgo, description, salary]) => ({
    source,
    title,
    company,
    location,
    description,
    link: `https://example.com/demo/${slug}`,
    postedAt: new Date(now.getTime() - (daysAgo * 24 + 3) * 3_600_000),
    ...(salary ? { salaryMin: salary[0], salaryMax: salary[1], currency: 'IDR' } : {}),
  }));
}

type DemoApplication = { link: string; status: string; daysAgo: number; followUpInDays?: number; notes?: string };

export const demoApplications: DemoApplication[] = [
  { link: 'https://example.com/demo/frontend-ruang-reka', status: 'Interview', daysAgo: 1, followUpInDays: 0, notes: 'Second interview with the design lead.' },
  { link: 'https://example.com/demo/software-sela', status: 'Applied', daysAgo: 2, followUpInDays: 5 },
  { link: 'https://example.com/demo/web-pola', status: 'Saved', daysAgo: 3 },
  { link: 'https://example.com/demo/backend-arus', status: 'Rejected', daysAgo: 4 },
];
