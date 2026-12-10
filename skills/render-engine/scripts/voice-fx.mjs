// Voice helpers shared by tts.mjs, voice-import.mjs and voice-audition.mjs.
//  - prepText():      what the voice engine reads (symbols and abbreviations spoken the way a person says them,
//                     plus the user's pronunciation list in library/pronounce.json). Captions keep the ORIGINAL text.
//  - splitLine():     long sentences are cut at commas into breaths of at most ~14 words (AI voices lose their
//                     rhythm on very long inputs; a person breathes there anyway).
//  - pauseWeight():   a pause after a full stop is longer than after a comma or a question; the style's pace sets the average.
//  - polish():        broadcast-style clean-up chain so a flat AI voice sounds like a mic'd narrator.
import './env.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from './env.mjs';

export function loadPronounce() {
  const p = path.join(ROOT, 'library', 'pronounce.json');
  try { const j = JSON.parse(fs.readFileSync(p, 'utf8')); delete j._help; return j; } catch { return {}; }
}

export function prepText(text, dict = loadPronounce()) {
  let t = text.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim();
  t = t.replace(/\bvs\.?(?=\s)/gi, 'versus').replace(/\be\.g\./gi, 'for example').replace(/\bi\.e\./gi, 'that is')
       .replace(/\bDr\./g, 'Doctor').replace(/\bMr\./g, 'Mister').replace(/\bMrs\./g, 'Missus').replace(/\bSt\./g, 'Saint')
       .replace(/&/g, ' and ').replace(/(\d)\s?%/g, '$1 percent').replace(/\+/g, ' plus ')
       .replace(/\$(\d[\d,]*(?:\.\d+)?)\s?(million|billion|thousand|m|bn|k)?\b/gi, (_, n, u) => `${n.replace(/,/g, '')} ${({ m: 'million', bn: 'billion', k: 'thousand' })[(u || '').toLowerCase()] || (u || '')} dollars`.replace(/\s+/g, ' '))
       .replace(/(\d+)\s?[-–]\s?(\d+)/g, '$1 to $2')
       .replace(/(\d)\s?km\/h\b/gi, '$1 kilometers per hour').replace(/(\d)\s?mph\b/gi, '$1 miles per hour')
       .replace(/(\d)\s?kg\b/gi, '$1 kilograms').replace(/(\d)\s?km\b/gi, '$1 kilometers').replace(/(\d)\s?cm\b/gi, '$1 centimeters')
       .replace(/(\d)\s?mm\b/gi, '$1 millimeters').replace(/(\d)\s?°\s?C\b/g, '$1 degrees Celsius').replace(/(\d)\s?°\s?F\b/g, '$1 degrees Fahrenheit')
       .replace(/\.\.\./g, '…').replace(/\s*[—–]\s*/g, ', ').replace(/\s+/g, ' ').replace(/\s+([,.!?…])/g, '$1').trim();
  for (const [from, to] of Object.entries(dict)) if (from && typeof to === 'string') t = t.replace(new RegExp(`\\b${from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'g'), to);
  return t;
}

export function splitLine(text, max = 14) {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length <= max) return [text];
  // cut after commas / semicolons / colons nearest the middle, repeatedly, until every piece is short enough
  const cut = s => {
    const w = s.split(/\s+/); if (w.length <= max) return [s];
    let best = -1, bestD = 1e9;
    w.forEach((x, i) => { if (/[,;:]$/.test(x) && i >= 3 && i < w.length - 3) { const d = Math.abs(i + 1 - w.length / 2); if (d < bestD) { bestD = d; best = i; } } });
    if (best < 0) return [s];
    return [...cut(w.slice(0, best + 1).join(' ')), ...cut(w.slice(best + 1).join(' '))];
  };
  return cut(text);
}

export function pauseWeight(text) {
  const t = text.trim();
  if (/(…|\.\.\.)$/.test(t)) return 1.5;
  if (/[?]$/.test(t)) return 1.2;
  if (/[!]$/.test(t)) return 1.0;
  if (/[.]$/.test(t)) return 1.0;
  if (/[:;—–-]$/.test(t)) return 0.8;
  if (/[,]$/.test(t)) return 0.55;
  return 0.9;
}

// Clean-up chain. Mild on purpose: it removes rumble and harshness, adds a little body and presence, evens the level,
// and ends with a limiter so nothing clips. `strength` 0 = off, 1 = default, 2 = stronger (very thin voices).
export function polishFilter(strength = 1) {
  if (!strength) return 'anull';
  const s = +strength;
  return [
    'highpass=f=70',
    `equalizer=f=140:t=q:w=1:g=${(1.2 * s).toFixed(1)}`,        // body
    `equalizer=f=3200:t=q:w=1.1:g=${(1.8 * s).toFixed(1)}`,     // presence (words cut through music)
    `equalizer=f=7500:t=q:w=2:g=${(-1.5 * s).toFixed(1)}`,      // tame the synthetic hiss
    'deesser=i=0.35:m=0.5:f=0.5',
    `acompressor=threshold=-21dB:ratio=${(2 + 0.5 * s).toFixed(1)}:attack=6:release=140:makeup=${(2.5 * s).toFixed(1)}`,
    'alimiter=limit=0.89:level=false',
  ].join(',');
}

export function polish(inFile, outFile, strength = 1) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', inFile, '-af', polishFilter(strength), '-ar', '48000', '-ac', '1', outFile], { stdio: 'inherit' });
  return r.status === 0;
}

export const dur = f => +spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' }).stdout.trim();
