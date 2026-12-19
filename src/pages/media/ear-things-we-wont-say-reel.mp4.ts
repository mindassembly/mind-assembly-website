import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// Reassemble the original, unmodified MP4 at build time. The GitHub
// upload connector has a per-request size limit; visitors receive one file.
export const prerender = true;
export async function GET() {
  const directory = resolve(process.cwd(), 'media-source');
  const parts = await Promise.all([
    readFile(resolve(directory, 'ear-things-we-wont-say-reel.part-01')),
    readFile(resolve(directory, 'ear-things-we-wont-say-reel.part-02'))
  ]);
  return new Response(Buffer.concat(parts), {
    headers: { 'Content-Type': 'video/mp4' }
  });
}
