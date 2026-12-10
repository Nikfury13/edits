// Overlays: the annotation language of explainer videos (arrows, dimension brackets, dashed guide lines, labels, pulses, counters).
// Every piece is a pure function of time t, so frame 0 and frame 900 always look the same no matter how you jump around
// (the renderer requires that). No GSAP needed. Include with <script src="overlays.js"></script> AFTER your scene defines
// window.onSeek (see template/explainer.html). Coordinates are pixels in the 1080x1920 frame unless you set another size.
//
//   const ov = Overlays.layer(stage);                       // one SVG layer on top of the picture
//   ov.arrow({ x: 540, y: 800, angle: 90, len: 160, from: 1.2, to: 3.0, color: '#2fd35b' });   // grows in, fades out at `to`
//   ov.bracket({ x1: 200, x2: 600, y: 900, label: '1/2', from: 2, to: 4, color: '#e0262d' });   // dimension line with ticks
//   ov.dashed({ x1: 540, y1: 300, x2: 540, y2: 900, from: 1, to: 5, color: '#ffe600' });        // guide line drawn progressively
//   ov.label({ x: 540, y: 600, text: 'centre of gravity', from: 2, to: 4 });                    // pop-in text pill
//   ov.pulse({ x: 540, y: 800, r: 60, from: 3, to: 4.2 });                                      // expanding ring (impact, "look here")
//   ov.counter({ x: 540, y: 400, from: 1, to: 5, value: [0, 40], suffix: '%' });                // number that counts up
//   ov.stat({ y: 330, from: 2, to: 5, prefix: '\u00d7', value: [1, 300], caption: 'air pressure' });   // HERO NUMBER + small label under it (v1.4). Use this instead of a HUD panel.
//   Text floors (v1.4): label >= 48 px, bracket text >= 56, counter/stat number >= 90, stat caption >= 48. Smaller values are raised automatically, because
//   anything smaller is unreadable on a phone (the QA polish gate fails text under 40 px tall).
// Timing: each piece eases in over `in` seconds (default 0.25) and out over `out` (default 0.2). Use the words.json times for from/to.
(function () {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const E = {
    linear: x => x,
    outCubic: x => 1 - Math.pow(1 - x, 3),
    inOutCubic: x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2,
    outBack: x => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
    outElastic: x => x === 0 ? 0 : x === 1 ? 1 : Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * (2 * Math.PI) / 3) + 1,
  };
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  // visibility curve of one piece: 0 -> 1 over `in`, hold, 1 -> 0 over `out`
  const vis = (t, o) => { const a = o.in ?? 0.25, b = o.out ?? 0.2; if (t < o.from || t > o.to + b) return null; return { grow: E.outCubic(clamp((t - o.from) / a)), pop: E.outBack(clamp((t - o.from) / a)), alpha: clamp((t - o.from) / 0.08) * (t > o.to ? 1 - clamp((t - o.to) / b) : 1) }; };

  function layer(host, W = window.W || 1080, H = window.H || 1920) {
    const svg = mk('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, style: 'position:absolute;left:0;top:0;pointer-events:none;z-index:40;overflow:visible' });
    host.appendChild(svg);
    const font = "font-family:'Avenir Next','Montserrat','Helvetica Neue',Arial,sans-serif;font-weight:800";
    const add = (o, draw) => { const g = mk('g', { style: 'visibility:hidden' }, svg); const upd = draw(g); (window.onSeek || (() => {}))(t => { const v = vis(t, o); if (!v) { g.style.visibility = 'hidden'; return; } g.style.visibility = 'visible'; g.setAttribute('opacity', v.alpha.toFixed(3)); upd(v, t); }); return g; };
    const shadow = 'filter:drop-shadow(0 4px 6px rgba(0,0,0,.35))';

    return {
      svg,
      arrow(o) {
        const { x, y, angle = 90, len = 150, color = '#2fd35b', width = 22 } = o;   // angle: direction the arrow POINTS (90 = down)
        return add(o, g => {
          g.setAttribute('style', g.getAttribute('style') + ';' + shadow);
          const body = mk('line', { stroke: color, 'stroke-width': width, 'stroke-linecap': 'round' }, g), head = mk('polygon', { fill: color }, g);
          return v => {
            const a = angle * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a), L = len * v.grow, hl = width * 2.1, hw = width * 1.5;
            const x2 = x + dx * L, y2 = y + dy * L, bx = x2 - dx * hl, by = y2 - dy * hl;
            body.setAttribute('x1', x); body.setAttribute('y1', y); body.setAttribute('x2', bx); body.setAttribute('y2', by);
            head.setAttribute('points', `${x2},${y2} ${bx - dy * hw},${by + dx * hw} ${bx + dy * hw},${by - dx * hw}`);
          };
        });
      },
      bracket(o) {
        const { x1, x2, y, label = '', color = '#e0262d', size: size0 = 64, tick = 34, width = 10, textColor = '#7a2cff' } = o, size = Math.max(56, size0);
        return add(o, g => {
          const line = mk('line', { stroke: color, 'stroke-width': width, 'stroke-linecap': 'round' }, g), t1 = mk('line', { stroke: color, 'stroke-width': width, 'stroke-linecap': 'round' }, g), t2 = mk('line', { stroke: color, 'stroke-width': width, 'stroke-linecap': 'round' }, g);
          const tx = mk('text', { 'text-anchor': 'middle', style: `${font};font-size:${size}px;fill:${textColor};paint-order:stroke;stroke:#fff;stroke-width:8px;stroke-linejoin:round` }, g); tx.textContent = label;
          return v => {
            const xm = (x1 + x2) / 2, h = (x2 - x1) / 2 * v.grow;
            line.setAttribute('x1', xm - h); line.setAttribute('x2', xm + h); line.setAttribute('y1', y); line.setAttribute('y2', y);
            t1.setAttribute('x1', xm - h); t1.setAttribute('x2', xm - h); t1.setAttribute('y1', y - tick / 2); t1.setAttribute('y2', y + tick / 2);
            t2.setAttribute('x1', xm + h); t2.setAttribute('x2', xm + h); t2.setAttribute('y1', y - tick / 2); t2.setAttribute('y2', y + tick / 2);
            tx.setAttribute('x', xm); tx.setAttribute('y', y - tick - 8); tx.setAttribute('transform', `scale(${(0.6 + 0.4 * v.pop).toFixed(3)})`); tx.setAttribute('transform-origin', `${xm} ${y - tick - 8}`);
          };
        });
      },
      dashed(o) {
        const { x1, y1, x2, y2, color = '#ffe600', width = 8, dash = 26 } = o;
        return add(o, g => {
          const l = mk('line', { stroke: color, 'stroke-width': width, 'stroke-dasharray': `${dash} ${dash * 0.7}`, 'stroke-linecap': 'round' }, g);
          return v => { l.setAttribute('x1', x1); l.setAttribute('y1', y1); l.setAttribute('x2', x1 + (x2 - x1) * v.grow); l.setAttribute('y2', y1 + (y2 - y1) * v.grow); };
        });
      },
      label(o) {
        const { x, y, text, size: size0 = 54, bg = '#ffffff', fg = '#16202a', pad = 26 } = o, size = Math.max(48, size0);
        return add(o, g => {
          const r = mk('rect', { fill: bg, rx: 22, style: shadow }, g), tx = mk('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central', style: `${font};font-size:${size}px;fill:${fg}` }, g); tx.textContent = text;
          const w = Math.max(80, text.length * size * 0.56 + pad * 2), h = size + pad * 1.2;
          return v => { const s = 0.7 + 0.3 * v.pop; g.setAttribute('transform', `translate(${x} ${y}) scale(${s.toFixed(3)})`); r.setAttribute('x', -w / 2); r.setAttribute('y', -h / 2); r.setAttribute('width', w); r.setAttribute('height', h); tx.setAttribute('x', 0); tx.setAttribute('y', 2); };
        });
      },
      pulse(o) {
        const { x, y, r = 60, color = '#ffffff', width = 8 } = o;
        return add({ ...o, in: 0.05, out: 0.1 }, g => {
          const c = mk('circle', { fill: 'none', stroke: color, 'stroke-width': width }, g);
          return (v, t) => { const k = clamp((t - o.from) / Math.max(0.2, o.to - o.from)); c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', r * (0.4 + 1.4 * E.outCubic(k))); c.setAttribute('opacity', (1 - k).toFixed(3)); c.setAttribute('stroke-width', width * (1 - 0.6 * k)); };
        });
      },
      counter(o) {
        const { x, y, value = [0, 100], suffix = '', prefix = '', size: size0 = 120, color = '#ffffff', decimals = 0 } = o, size = Math.max(90, size0);
        return add(o, g => {
          const tx = mk('text', { 'text-anchor': 'middle', style: `${font};font-size:${size}px;fill:${color};paint-order:stroke;stroke:rgba(0,0,0,.45);stroke-width:10px;stroke-linejoin:round` }, g);
          return (v, t) => { const k = E.outCubic(clamp((t - o.from) / Math.max(0.3, (o.to - o.from) * 0.7))); tx.setAttribute('x', x); tx.setAttribute('y', y); tx.textContent = prefix + (value[0] + (value[1] - value[0]) * k).toFixed(decimals) + suffix; };
        });
      },
      // HERO NUMBER: a big number that counts up (or shows `text`) with a small spaced-out label under it, near the top of the frame.
      // This is the look of "x300 AIR PRESSURE" / "966,820 tons WEIGHT". One stat at a time; never stack several.
      stat(o) {
        const { x = 540, y = 330, value, text, prefix = '', suffix = '', decimals = 0, caption = '', size: size0 = 150, captionSize: cs0 = 52, color = '#ffffff', capColor = '#ffffff', commas = true } = o, size = Math.max(90, size0), captionSize = Math.max(48, cs0);
        return add(o, g => {
          const num = mk('text', { 'text-anchor': 'middle', style: `${font};font-size:${size}px;fill:${color};paint-order:stroke;stroke:rgba(0,0,0,.35);stroke-width:12px;stroke-linejoin:round` }, g);
          const cap = mk('text', { 'text-anchor': 'middle', style: `${font};font-size:${captionSize}px;letter-spacing:6px;fill:${capColor};paint-order:stroke;stroke:rgba(0,0,0,.35);stroke-width:8px;stroke-linejoin:round` }, g);
          cap.textContent = String(caption).toUpperCase(); cap.setAttribute('y', Math.round(captionSize * 1.35));
          return (v, t) => {
            const k = Array.isArray(value) ? E.outCubic(clamp((t - o.from) / Math.max(0.3, (o.to - o.from) * 0.6))) : 1;
            const n = Array.isArray(value) ? value[0] + (value[1] - value[0]) * k : value;
            const str = text ?? (decimals === 0 && commas ? Math.round(n).toLocaleString('en-US') : (+n).toFixed(decimals));
            num.textContent = prefix + str + suffix;
            g.setAttribute('transform', `translate(${x} ${y}) scale(${(0.8 + 0.2 * v.pop).toFixed(3)})`);
          };
        });
      },
    };
  }
  window.Overlays = { layer, ease: E, clamp, MIN: { label: 48, bracket: 56, number: 90, caption: 48 } };
})();
