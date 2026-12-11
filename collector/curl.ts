import { execFile } from 'node:child_process';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const MARK = '\n@@status:';

/** Fetches a page with the system curl: Cloudflare blocks Node's own TLS fingerprint on some job sites (Glints). */
export function curlText(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(
      'curl',
      ['-s', '-L', '-m', '20', '-A', UA, '-H', 'Accept-Language: id-ID,id;q=0.9,en;q=0.8', '-w', `${MARK}%{http_code}`, url],
      { maxBuffer: 30 * 1024 * 1024, windowsHide: true },
      (error, stdout) => {
        if (error) return reject(new Error(`curl ${new URL(url).hostname}: ${error.message.slice(0, 150)}`));
        const at = stdout.lastIndexOf(MARK);
        const status = Number(stdout.slice(at + MARK.length));
        if (status < 200 || status >= 300) return reject(new Error(`${new URL(url).hostname} answered ${status}`));
        resolve(stdout.slice(0, at));
      },
    );
  });
}
