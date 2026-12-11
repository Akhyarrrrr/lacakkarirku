import { ingestJobs, recordRun } from '../jobs/ingest';
import type { SearchProfile, SourceAdapter } from '../jobs/types';
import { deallsSource } from './dealls';
import { himalayasSource } from './himalayas';
import { jobicySource } from './jobicy';
import { kalibrrSource } from './kalibrr';
import { remoteOkSource } from './remoteok';
import { remotiveSource } from './remotive';
import { wwrSource } from './wwr';
import { atsSource } from './ats';

export const serverSources: SourceAdapter[] = [
  remotiveSource,
  remoteOkSource,
  jobicySource,
  wwrSource,
  himalayasSource,
  kalibrrSource,
  deallsSource,
  atsSource,
];

export async function runSources(
  adapters: SourceAdapter[],
  profile: SearchProfile,
  deps: { recordRun: typeof recordRun; ingestJobs: typeof ingestJobs } = { recordRun, ingestJobs },
): Promise<void> {
  const queue = [...adapters];
  const worker = async () => {
    for (let adapter = queue.shift(); adapter; adapter = queue.shift()) {
      const { name, runner } = adapter;
      await deps.recordRun(name, runner, () => adapter.fetch(profile).then((raws) => deps.ingestJobs(name, runner, raws)));
    }
  };
  await Promise.all([worker(), worker(), worker()]);
}
