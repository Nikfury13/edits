#!/usr/bin/env node
// Free 3D assets for code scenes. Everything here is CC0 (Poly Haven) or the free three.js example models.
// Usage:
//   node assets.mjs hdri <name> <outDir>          e.g. hdri quarry_01 renders/fern/assets      (Poly Haven, 1k .hdr)
//   node assets.mjs texture <name> <outDir>       e.g. texture concrete_wall_004 ...           (diffuse/rough/normal 1k .jpg)
//   node assets.mjs model <name> <outDir>         e.g. model wooden_chair_01 ...               (Poly Haven glTF + its files)
//   node assets.mjs search <hdris|textures|models> <word>   lists matching Poly Haven names
//   node assets.mjs three <Xbot|Michelle|Soldier|LittlestTokyo> <outDir>   free three.js example models
//      Xbot = faceless white mannequin (Fern), Michelle / Soldier = realistic rigged people with animations.
// Writes/extends <outDir>/CREDITS.md. Downloads only from api.polyhaven.com, dl.polyhaven.org and raw.githubusercontent.com.
import fs from 'node:fs';
import path from 'node:path';

const [kind, name, outDir = 'assets'] = process.argv.slice(2);
const UA = { 'User-Agent': 'MD-Style-Lab/1.0 (free asset fetcher)' };
const get = async (u, json = true) => { const r = await fetch(u, { headers: UA }); if (!r.ok) throw new Error(`${r.status} for ${u}`); return json ? r.json() : Buffer.from(await r.arrayBuffer()); };
const save = async (u, file) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, await get(u, false)); console.log('saved', file); };
const credit = line => { fs.mkdirSync(outDir, { recursive: true }); fs.appendFileSync(path.join(outDir, 'CREDITS.md'), line + '\n'); };

try {
  if (kind === 'search') {
    const all = await get(`https://api.polyhaven.com/assets?t=${name}`);
    const word = (process.argv[4] || '').toLowerCase();
    const hits = Object.entries(all).filter(([id, a]) => !word || id.includes(word) || (a.tags || []).join(' ').includes(word) || (a.categories || []).join(' ').includes(word)).slice(0, 30);
    hits.forEach(([id, a]) => console.log(id.padEnd(32), (a.categories || []).join(', ')));
    if (!hits.length) console.log('nothing found; try another word');
  } else if (kind === 'hdri') {
    const f = await get(`https://api.polyhaven.com/files/${name}`);
    await save(f.hdri['1k'].hdr.url, path.join(outDir, `${name}_1k.hdr`)); credit(`- ${name} HDRI: Poly Haven, CC0 (polyhaven.com/a/${name})`);
  } else if (kind === 'texture') {
    const f = await get(`https://api.polyhaven.com/files/${name}`);
    for (const [map, key] of [['diffuse', 'Diffuse'], ['rough', 'Rough'], ['normal', 'nor_gl']]) if (f[key]?.['1k']?.jpg) await save(f[key]['1k'].jpg.url, path.join(outDir, `${name}_${map}_1k.jpg`));
    credit(`- ${name} texture: Poly Haven, CC0 (polyhaven.com/a/${name})`);
  } else if (kind === 'model') {
    const f = await get(`https://api.polyhaven.com/files/${name}`), g = f.gltf['1k'].gltf;
    const dir = path.join(outDir, name); await save(g.url, path.join(dir, `${name}.gltf`));
    for (const [rel, inc] of Object.entries(g.include || {})) await save(inc.url, path.join(dir, rel));
    credit(`- ${name} model: Poly Haven, CC0 (polyhaven.com/a/${name})`);
  } else if (kind === 'three') {
    await save(`https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/${name}.glb`, path.join(outDir, `${name}.glb`));
    credit(`- ${name}.glb: three.js examples (github.com/mrdoob/three.js), free to use; Mixamo-origin characters`);
  } else {
    console.log('usage: node assets.mjs <hdri|texture|model|search|three> <name> [outDir]'); process.exit(1);
  }
} catch (e) { console.error('Could not download:', e.message, '\nCheck the name with:  node assets.mjs search hdris <word>'); process.exit(1); }
