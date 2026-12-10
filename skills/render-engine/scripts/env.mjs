// Makes ffmpeg and ffprobe findable without any manual install.
// Order: tools/ in this folder (a local Node), then the system PATH, then the ffmpeg/ffprobe
// that `npm install` downloaded (ffmpeg-static, ffprobe-static). Import it first in any script that runs them.
import path from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const req = createRequire(path.join(ROOT, 'package.json'));
const dirs = [path.join(ROOT, 'tools')];
const onPath = name => (process.env.PATH || '').split(path.delimiter).some(d => d && ['', '.exe', '.cmd'].some(e => fs.existsSync(path.join(d, name + e))));
if (!onPath('ffmpeg')) { try { const p = req('ffmpeg-static'); if (p && fs.existsSync(p)) dirs.push(path.dirname(p)); } catch {} }
if (!onPath('ffprobe')) { try { const p = req('ffprobe-static').path; if (p && fs.existsSync(p)) dirs.push(path.dirname(p)); } catch {} }
process.env.PATH = [...dirs, process.env.PATH || ''].join(path.delimiter);

export function has(name) { return onPath(name); }
