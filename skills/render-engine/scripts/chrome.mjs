// Finds a Chrome/Chromium/Edge/Brave install for headless rendering. Override with CHROME=/path/to/browser.
import fs from 'node:fs';

export function chromePath() {
  const c = [process.env.CHROME,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    process.env.LOCALAPPDATA && process.env.LOCALAPPDATA + '/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].filter(Boolean);
  return c.find(p => { try { return fs.existsSync(p); } catch { return false; } }) || null;
}

export function findChrome() {
  const hit = chromePath();
  if (!hit) {
    console.error('No Chrome found. Install Google Chrome, or run:\n  npx @puppeteer/browsers install chrome-headless-shell@stable\nthen set CHROME=<path it prints>.');
    process.exit(1);
  }
  return hit;
}
