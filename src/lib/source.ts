function matchesDomain(host: string, domain: string) {
  return host === domain || host.endsWith(`.${domain}`);
}

// Names match what the collectors write into jobs.source, so a shared link merges into the same job.
const SITES: [string, string][] = [
  ["linkedin.com", "LinkedIn"],
  ["jobstreet.com", "JobStreet"],
  ["jobstreet.co.id", "JobStreet"],
  ["glints.com", "Glints"],
  ["kalibrr.com", "Kalibrr"],
  ["dealls.com", "Dealls"],
  ["indeed.com", "Indeed"],
  ["kitalulus.com", "KitaLulus"],
  ["himalayas.app", "Himalayas"],
  ["jobicy.com", "Jobicy"],
  ["remotive.com", "Remotive"],
  ["remoteok.com", "RemoteOK"],
  ["weworkremotely.com", "WeWorkRemotely"],
  ["greenhouse.io", "Greenhouse"],
  ["lever.co", "Lever"],
  ["ashbyhq.com", "Ashby"],
  ["upwork.com", "Upwork"],
  ["google.com", "Google"],
];

export function inferJobSource(link: string) {
  try {
    const host = new URL(link).hostname.toLowerCase().replace(/^www\./, "").replace(/\.$/, "");

    for (const [domain, name] of SITES) if (matchesDomain(host, domain)) return name;

    return host;
  } catch {
    return "Manual";
  }
}
