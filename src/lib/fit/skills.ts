/** Canonical skill name → extra spellings (the lowercased name always matches). */
export const SKILLS: Record<string, string[]> = {
  JavaScript: ['js', 'ecmascript', 'es6'],
  TypeScript: ['ts'],
  React: ['react.js', 'reactjs'],
  'React Native': ['react-native'],
  'Next.js': ['nextjs', 'next js'],
  Vue: ['vue.js', 'vuejs', 'vue 3'],
  Nuxt: ['nuxt.js', 'nuxtjs'],
  Angular: ['angularjs', 'angular.js'],
  Svelte: ['sveltekit'],
  Astro: [],
  Remix: [],
  Redux: ['redux toolkit'],
  Zustand: [],
  'React Query': ['tanstack query', 'react-query'],
  HTML: ['html5'],
  CSS: ['css3'],
  Sass: ['scss'],
  'Tailwind CSS': ['tailwind', 'tailwindcss'],
  Bootstrap: [],
  'Material UI': ['mui', 'material-ui'],
  'shadcn/ui': ['shadcn'],
  'Styled Components': ['styled-components'],
  jQuery: [],
  Webpack: [],
  Vite: [],
  Storybook: [],
  Figma: [],
  'Framer Motion': ['motion.dev'],
  'Three.js': ['threejs'],
  D3: ['d3.js'],
  'Web Accessibility': ['accessibility', 'a11y', 'wcag'],
  'Responsive Design': ['responsive web design', 'mobile-first'],
  SEO: [],
  PWA: ['progressive web app'],
  WebSockets: ['websocket', 'socket.io'],
  'Node.js': ['nodejs', 'node js', 'node'],
  Express: ['express.js', 'expressjs'],
  NestJS: ['nest.js', 'nestjs'],
  Fastify: [],
  Hono: [],
  Deno: [],
  Bun: [],
  PHP: [],
  Laravel: [],
  CodeIgniter: ['codeigniter 4', 'ci4'],
  Symfony: [],
  WordPress: ['wp'],
  Python: [],
  Django: [],
  Flask: [],
  FastAPI: [],
  Java: [],
  'Spring Boot': ['spring', 'springboot'],
  Kotlin: [],
  Go: ['golang'],
  Rust: [],
  'C#': ['csharp', 'c sharp'],
  '.NET': ['dotnet', 'asp.net', '.net core'],
  'C++': ['cpp'],
  Ruby: [],
  'Ruby on Rails': ['rails', 'ror'],
  Elixir: ['phoenix'],
  Scala: [],
  Swift: ['swiftui'],
  'Objective-C': [],
  Flutter: [],
  Dart: [],
  Android: [],
  iOS: [],
  Expo: [],
  Electron: [],
  Tauri: [],
  SQL: [],
  MySQL: ['mariadb'],
  PostgreSQL: ['postgres', 'psql'],
  SQLite: [],
  'SQL Server': ['mssql', 'microsoft sql server'],
  Oracle: ['oracle db', 'pl/sql'],
  MongoDB: ['mongo', 'mongoose'],
  Redis: [],
  Elasticsearch: ['elastic search', 'opensearch'],
  Firebase: ['firestore'],
  Supabase: [],
  Prisma: [],
  Drizzle: ['drizzle orm'],
  GraphQL: ['apollo'],
  'REST API': ['rest', 'restful', 'rest apis', 'restful api'],
  gRPC: [],
  Kafka: ['apache kafka'],
  RabbitMQ: [],
  Docker: ['containers', 'docker compose'],
  Kubernetes: ['k8s'],
  Terraform: [],
  AWS: ['amazon web services', 'ec2', 'lambda', 's3'],
  'Google Cloud': ['gcp', 'google cloud platform'],
  Azure: ['microsoft azure'],
  Vercel: [],
  Cloudflare: ['cloudflare workers'],
  Nginx: [],
  Linux: ['ubuntu', 'debian'],
  'CI/CD': ['ci cd', 'continuous integration', 'github actions', 'gitlab ci', 'jenkins'],
  Git: [],
  GitHub: [],
  Jest: [],
  Vitest: [],
  Cypress: [],
  Playwright: [],
  'Testing Library': ['react testing library', 'rtl'],
  'Unit Testing': ['unit tests', 'tdd', 'test-driven'],
  Microservices: ['microservice'],
  'System Design': [],
  OOP: ['object-oriented', 'object oriented'],
  Agile: ['scrum', 'kanban'],
  'Machine Learning': ['ml', 'deep learning'],
  LLM: ['llms', 'openai', 'langchain', 'rag', 'generative ai', 'genai'],
  'Data Analysis': ['pandas', 'numpy'],
  Excel: ['microsoft excel'],
  Jira: [],
  'UI/UX': ['ui design', 'ux design', 'user experience'],
};

/** Words that are also everyday English: matched only in their capitalised form and not before a verb phrase. */
const CASE_SENSITIVE = new Set(['Go', 'Swift', 'Express', 'Dart', 'Rust', 'Bun', 'Remix', 'Astro', 'Expo', 'Oracle', 'Agile']);
const NOT_AFTER = '(?!\\s+(?:to|ahead|beyond|live|further|back|out|for|with|on|through)\\b)';

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const bounded = (s: string) => `(?<![a-z0-9.+#])${escape(s)}(?![a-z0-9+#]|\\.[a-z0-9])`;

const MATCHERS: [string, RegExp[]][] = Object.entries(SKILLS).map(([name, aliases]) => {
  const loose = aliases.map((a) => new RegExp(bounded(a.toLowerCase()), 'i'));
  const own = CASE_SENSITIVE.has(name)
    ? new RegExp(`(?<![A-Za-z0-9.+#])${escape(name)}(?![A-Za-z0-9+#])${NOT_AFTER}`)
    : new RegExp(bounded(name.toLowerCase()), 'i');
  return [name, [own, ...loose]];
});

/** Canonical skills mentioned in the text, in order of first mention. */
export function extractSkills(text: string): string[] {
  const hits: [string, number][] = [];
  for (const [name, patterns] of MATCHERS) {
    const at = Math.min(...patterns.map((p) => text.search(p)).filter((i) => i >= 0));
    if (Number.isFinite(at)) hits.push([name, at]);
  }
  return hits.sort((a, b) => a[1] - b[1]).map(([name]) => name);
}

/** Maps free-form skills from a CV or profile onto canonical names. */
export function canonicalSkills(list: string[]): Set<string> {
  const out = new Set(extractSkills(list.join(', ')));
  for (const item of list) {
    const lower = item.trim().toLowerCase();
    for (const [name, aliases] of Object.entries(SKILLS)) {
      if (name.toLowerCase() === lower || aliases.includes(lower)) out.add(name);
    }
  }
  return out;
}
