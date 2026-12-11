import type { RawJob, SourceAdapter } from '../jobs/types';
import { getJson, perKeyword } from './http';
import { arr, obj, plain, str } from './text';

export function mapKalibrr(payload: unknown): RawJob[] {
  return arr(obj(payload).jobs).map((j) => {
    const company = obj(j.company);
    const place = obj(obj(j.google_location).address_components);
    const where = [str(place.city), str(place.country)].filter(Boolean).join(', ');
    const mode = j.is_work_from_home ? 'Remote' : j.is_hybrid ? 'Hybrid' : '';
    return {
      source: 'Kalibrr',
      title: str(j.name),
      company: str(company.name) || str(j.company_name),
      link: `https://www.kalibrr.com/c/${str(company.code)}/jobs/${j.id}/${str(j.slug)}`,
      location: [mode && (where ? `${mode} (${where})` : mode), !mode && where].filter(Boolean).join('') || 'Indonesia',
      description: plain(`${str(j.description)} ${str(j.qualifications)}`),
      postedAt: str(j.activation_date) || null,
      salaryMin: Number(j.base_salary) || undefined,
      salaryMax: Number(j.maximum_salary) || undefined,
      currency: str(j.salary_currency) || undefined,
      jobType: str(j.tenure),
      externalId: String(j.id ?? ''),
    };
  });
}

export const kalibrrSource: SourceAdapter = {
  name: 'Kalibrr',
  runner: 'server',
  fetch: (profile) =>
    perKeyword(profile.keywords, async (k) =>
      mapKalibrr(
        await getJson(`https://www.kalibrr.com/kjs/job_board/search?limit=50&offset=0&country=Indonesia&text=${encodeURIComponent(k)}`),
      ),
    ),
};
