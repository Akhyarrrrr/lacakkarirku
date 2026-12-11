import { execFile } from 'node:child_process';

/** Runs the agent-reach CLI and returns its parsed JSON output. */
export function agentReach(args: string[], timeoutMs = 90_000): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    execFile('agent-reach', args, { timeout: timeoutMs, maxBuffer: 20 * 1024 * 1024, windowsHide: true }, (error, stdout) => {
      if (error) return reject(new Error(`agent-reach ${args.slice(0, 2).join(' ')}: ${error.message.slice(0, 200)}`));
      try {
        resolve(JSON.parse(stdout));
      } catch {
        reject(new Error(`agent-reach ${args.slice(0, 2).join(' ')} returned non-JSON output`));
      }
    });
  });
}
