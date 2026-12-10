#!/usr/bin/env node
// Cut a person or object out of a photo (transparent PNG) for Vox-style collages and hybrid parallax layers.
// Free and local: the background-removal model runs on your computer (downloaded once on first use).
// Usage: node cutout.mjs <in.jpg|png> <out.png>
// Install once (asks first, per AGENTS.md):  npm i @imgly/background-removal-node
import fs from 'node:fs';
const [inp, out] = process.argv.slice(2);
if (!inp || !out) { console.error('usage: node cutout.mjs <in> <out.png>'); process.exit(1); }
let removeBackground;
try { ({ removeBackground } = await import('@imgly/background-removal-node')); }
catch { console.error('Background removal is not installed. Run:  npm i @imgly/background-removal-node'); process.exit(1); }
const blob = await removeBackground((await import('node:url')).pathToFileURL((await import('node:path')).resolve(inp)).href, { output: { format: 'image/png' } });
fs.writeFileSync(out, Buffer.from(await blob.arrayBuffer()));
console.log('saved', out, '(transparent PNG; add the white border + offset shadow in CSS: filter: drop-shadow(...))');
