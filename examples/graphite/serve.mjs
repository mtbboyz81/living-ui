// Serve just the offline mockup for browsers that restrict local file access.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const preview = new URL('preview.html', import.meta.url);
const host = '127.0.0.1';
const port = 8766;
createServer(async (req, res) => {
  if (req.headers.host !== `${host}:${port}` || req.method !== 'GET' || req.url !== '/') {
    res.writeHead(404).end();
    return;
  }
  try {
    const html = await readFile(preview);
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'",
    }).end(html);
  } catch {
    res.writeHead(500).end('Run npm run build to generate the preview.');
  }
}).listen(port, host, () => console.log(`Sprinter seat preview at http://${host}:${port}/`));
