export type Runner = 'server' | 'laptop' | 'email' | 'manual';
export type RemoteScope = 'indonesia' | 'worldwide' | 'restricted' | 'unknown';
export type WorkMode = 'remote' | 'hybrid' | 'onsite' | 'unknown';

export type RawJob = {
  source: string;
  title: string;
  company: string;
  link: string;
  location?: string;
  description?: string;
  postedAt?: Date | string | null;
  salaryMin?: number;
  salaryMax?: number;
  currency?: string;
  externalId?: string;
  jobType?: string;
};

export type NormalizedJob = {
  source: string;
  title: string;
  company: string;
  link: string;
  location: string;
  description: string;
  postedAt: Date | null;
  fingerprint: string;
  remoteScope: RemoteScope;
  workMode: WorkMode;
  externalId: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string | null;
};

export type SearchProfile = {
  keywords: string[];
  locations: string[];
  excludeKeywords: string[];
  level: 'junior' | 'mid' | 'senior' | null;
  skills: string[];
};

export type SourceAdapter = {
  name: string;
  runner: Runner;
  fetch(profile: SearchProfile): Promise<RawJob[]>;
};
