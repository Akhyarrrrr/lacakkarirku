/** Location text for boards that only list remote jobs: "UK" → "Remote (UK)". */
export const remoteLocation = (where: string) =>
  !where ? 'Remote' : /remote/i.test(where) ? where : /^(anywhere|worldwide)/i.test(where) ? `Remote - ${where}` : `Remote (${where})`;
