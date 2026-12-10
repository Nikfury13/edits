#!/usr/bin/env node
// Real archive photos for Vox-style collages: searches Wikimedia Commons for free-licence images
// (public domain, CC0, CC BY, CC BY-SA), downloads them and writes the credit lines.
// Usage: node photos.mjs "<search words>" <outDir> [count=4]
//   e.g. node photos.mjs "de Havilland Comet 1953" renders/vox/assets 4
// Rules: prefer public domain; always keep CREDITS.md; never use a photo of a private person.
import fs from 'node:fs';
import path from 'node:path';

const [q, outDir = 'assets', nArg = '4'] = process.argv.slice(2);
if (!q) { console.error('usage: node photos.mjs "<search words>" <outDir> [count]'); process.exit(1); }
const UA = { 'User-Agent': 'MD-Style-Lab/1.0 (free archive photo finder; educational video)' };
const api = 'https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({
  action: 'query', format: 'json', generator: 'search', gsrsearch: `filetype:bitmap ${q}`, gsrnamespace: '6', gsrlimit: '20',
  prop: 'imageinfo', iiprop: 'url|extmetadata|size', iiurlwidth: '1600' });
const ok = l => /public domain|^pd|cc0|cc by(-sa)? ?[1-4]/i.test(l || '');
const strip = h => (h || '').replace(/<[^>]+>/g, '').trim();
try {
  const r = await fetch(api, { headers: UA }); const j = await r.json();
  const pages = Object.values(j.query?.pages || {}).filter(p => p.imageinfo?.[0]);
  const good = pages.map(p => ({ p, i: p.imageinfo[0], lic: p.imageinfo[0].extmetadata?.LicenseShortName?.value }))
    .filter(x => ok(x.lic) && x.i.width >= 600).sort((a, b) => (/public|cc0/i.test(b.lic) ? 1 : 0) - (/public|cc0/i.test(a.lic) ? 1 : 0)).slice(0, +nArg);
  if (!good.length) { console.log('No free-licence photos found. Try other words (a name + a year works best).'); process.exit(0); }
  fs.mkdirSync(outDir, { recursive: true });
  for (const [k, x] of good.entries()) {
    const url = x.i.thumburl || x.i.url, ext = (url.match(/\.(jpe?g|png)/i)?.[1] || 'jpg').toLowerCase();
    const file = path.join(outDir, `${q.replace(/[^a-z0-9]+/gi, '_').slice(0, 40)}_${k + 1}.${ext}`);
    const img = await fetch(url, { headers: UA }); fs.writeFileSync(file, Buffer.from(await img.arrayBuffer()));
    const credit = `- ${path.basename(file)}: "${strip(x.i.extmetadata?.ObjectName?.value) || x.p.title}" by ${strip(x.i.extmetadata?.Artist?.value) || 'unknown'}, ${x.lic}, ${x.i.descriptionurl}`;
    fs.appendFileSync(path.join(outDir, 'CREDITS.md'), credit + '\n'); console.log('saved', file, '|', x.lic);
  }
  console.log('Credits added to', path.join(outDir, 'CREDITS.md'), '(put them in the video description).');
} catch (e) { console.error('Photo search failed:', e.message); process.exit(1); }
