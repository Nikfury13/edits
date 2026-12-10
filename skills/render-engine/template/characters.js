// Rick's Clips-style cartoon cast, drawn in code (SVG) so every character looks identical in every shot.
// Design measured Dec 2026 from the originals: big round white head with a thick dark outline, thick black brows,
// small expressive eyes, a coloured clothing torso (robe / vest / jacket / armour), thin black stick arms and legs,
// small round hands and feet, detailed hats. Characters never talk: no lip-sync, the narrator voices every line.
//
// Use (hybrid.html does this for you from CONFIG.characters):
//   const c = MDCast.make({ hat:'bowler', outfit:'vest', color:'#C9A227', hair:'#3a2a1a' });
//   stage.appendChild(c.el);  c.draw(t, { x:540, y:1500, h:900, expr:'smug', armL:'down', armR:'point', walk:0, flip:false });
// Expressions: neutral, smug, angry, happy, laugh, shock, sad, cry, worried, sleepy
// Arm poses: down, hips, point, wave, up, shrug, hold, cross     Hats: none, bowler, newsboy, top, scholar, helmet, crown, bun, hardhat
// Outfits: robe, vest, jacket, armor, shirt, overalls             walk: 0 = standing, 1 = walking (legs swing with t)
// Optional: headStroke (hex color for head outline, default #1b1b1d), goggles: true (round goggles on hardhat)
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const E = (tag, at, p) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (p) p.appendChild(e); return e; };
  const INK = '#1b1b1d', SKIN = '#F8F7F3', SHADE = '#DCDAD3';
  let uid = 0;

  function make(spec = {}) {
    const id = 'mdc' + (uid++);
    const color = spec.color || '#2F5DA8', trim = spec.trim || '#E1B12C', hair = spec.hair || '#2b211a';
    const root = E('g', {}); root.style.visibility = 'hidden';
    const body = E('g', {}, root);                 // everything in a 100-wide unit space, feet at y=0, head top at about y=-345
    // soft contact shadow
    E('ellipse', { cx: 0, cy: 2, rx: 46, ry: 9, fill: 'rgba(0,0,0,.28)' }, body);
    // legs (thin black sticks with small feet)
    const legL = E('path', { fill: 'none', stroke: INK, 'stroke-width': 6.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, body);
    const legR = E('path', { fill: 'none', stroke: INK, 'stroke-width': 6.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, body);
    const footL = E('ellipse', { rx: 9, ry: 5, fill: INK }, body), footR = E('ellipse', { rx: 9, ry: 5, fill: INK }, body);
    // arms behind the torso edge
    const armL = E('path', { fill: 'none', stroke: INK, 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, body);
    const armR = E('path', { fill: 'none', stroke: INK, 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, body);
    // torso (outfit)
    const outfit = spec.outfit || 'robe';
    const torso = E('g', {}, body);
    const long = outfit === 'robe';
    const top = -235, bot = long ? -18 : -120, w = long ? 44 : 40;
    E('path', { d: `M${-w + 6} ${top} Q0 ${top - 12} ${w - 6} ${top} Q${w + 4} ${top + 30} ${w + (long ? 6 : 2)} ${bot - 8} Q${w} ${bot} ${w - 10} ${bot} L${-w + 10} ${bot} Q${-w} ${bot} ${-w - (long ? 6 : 2)} ${bot - 8} Q${-w - 4} ${top + 30} ${-w + 6} ${top} Z`,
      fill: color, stroke: INK, 'stroke-width': 5, 'stroke-linejoin': 'round' }, torso);
    E('path', { d: `M${w - 14} ${top + 18} Q${w} ${(top + bot) / 2} ${w - 8} ${bot - 6}`, fill: 'none', stroke: 'rgba(0,0,0,.18)', 'stroke-width': 10, 'stroke-linecap': 'round' }, torso); // side shade
    if (outfit === 'robe') {
      E('path', { d: `M-14 ${top + 4} L4 ${top + 70} L18 ${top + 4}`, fill: '#F2F2EE', stroke: INK, 'stroke-width': 3.5 }, torso);          // collar
      E('rect', { x: -w - 2, y: top + 92, width: 2 * w + 4, height: 16, fill: trim, stroke: INK, 'stroke-width': 3.5 }, torso);           // sash
      E('path', { d: `M-8 ${top + 100} l8 22 l8 -22`, fill: 'none', stroke: '#B8322A', 'stroke-width': 5 }, torso);
    } else if (outfit === 'vest') {
      E('path', { d: `M-18 ${top + 2} L0 ${top + 44} L18 ${top + 2}`, fill: '#FFFFFF', stroke: INK, 'stroke-width': 3.5 }, torso);
      E('path', { d: `M-6 ${top + 10} l6 6 l6 -6 z`, fill: INK }, torso);                                                                // bow tie
      for (let i = 0; i < 4; i++) E('circle', { cx: 0, cy: top + 58 + i * 20, r: 4.2, fill: trim, stroke: INK, 'stroke-width': 1.5 }, torso);
      E('rect', { x: -32, y: top + 54, width: 16, height: 4, rx: 2, fill: INK, opacity: .55 }, torso); E('rect', { x: 16, y: top + 54, width: 16, height: 4, rx: 2, fill: INK, opacity: .55 }, torso);
      E('path', { d: `M4 ${top + 84} q14 12 26 -2`, fill: 'none', stroke: trim, 'stroke-width': 3, 'stroke-dasharray': '3 2' }, torso);  // watch chain
    } else if (outfit === 'jacket') {
      E('path', { d: `M-14 ${top + 2} L0 ${top + 30} L14 ${top + 2}`, fill: '#FFFFFF', stroke: INK, 'stroke-width': 3.5 }, torso);
      E('path', { d: `M-6 ${top + 8} l6 10 l6 -10 z`, fill: '#C0392B' }, torso);
      E('line', { x1: -20, y1: top + 6, x2: -20, y2: bot - 4, stroke: trim, 'stroke-width': 5 }, torso); E('line', { x1: 20, y1: top + 6, x2: 20, y2: bot - 4, stroke: trim, 'stroke-width': 5 }, torso);
    } else if (outfit === 'armor') {
      for (let r = 0; r < 6; r++) for (let c = -3; c <= 3; c++) E('path', { d: `M${c * 12 - 6 + (r % 2) * 6} ${top + 16 + r * 14} q6 10 12 0`, fill: 'none', stroke: 'rgba(0,0,0,.45)', 'stroke-width': 2.5 }, torso);
      E('rect', { x: -w - 2, y: top + 104, width: 2 * w + 4, height: 12, fill: '#6B3E1E', stroke: INK, 'stroke-width': 3 }, torso);
    } else if (outfit === 'overalls') {
      E('path', { d: `M${-w + 2} ${top + 26} L${w - 2} ${top + 26} L${w} ${bot - 6} Q${w} ${bot} ${w - 10} ${bot} L${-w + 10} ${bot} Q${-w} ${bot} ${-w} ${bot - 6} Z`, fill: trim || '#2563EB', stroke: INK, 'stroke-width': 4 }, torso);
      E('rect', { x: -24, y: top + 2, width: 11, height: 30, rx: 3, fill: trim || '#2563EB', stroke: INK, 'stroke-width': 3.5 }, torso);
      E('rect', { x: 13, y: top + 2, width: 11, height: 30, rx: 3, fill: trim || '#2563EB', stroke: INK, 'stroke-width': 3.5 }, torso);
      E('circle', { cx: -18.5, cy: top + 28, r: 3.6, fill: '#FACC15', stroke: INK, 'stroke-width': 1.8 }, torso);
      E('circle', { cx: 18.5, cy: top + 28, r: 3.6, fill: '#FACC15', stroke: INK, 'stroke-width': 1.8 }, torso);
      E('rect', { x: -16, y: top + 46, width: 32, height: 22, rx: 4, fill: 'none', stroke: INK, 'stroke-width': 3 }, torso);
    } else {
      E('path', { d: `M-14 ${top + 2} L0 ${top + 22} L14 ${top + 2}`, fill: 'none', stroke: INK, 'stroke-width': 3.5 }, torso);
    }
    // head
    const head = E('g', {}, body);
    const hy = -300, R = 52, headInk = spec.headStroke || spec.outline || INK;
    const clip = E('clipPath', { id: id + 'c' }, E('defs', {}, root)); E('circle', { cx: 0, cy: hy, r: R }, clip);
    E('circle', { cx: 0, cy: hy, r: R, fill: SKIN }, head);
    E('circle', { cx: 16, cy: hy + 18, r: R, fill: SHADE, 'clip-path': `url(#${id}c)`, opacity: .55 }, head);   // soft shading bottom-right
    E('circle', { cx: -6, cy: hy - 6, r: R - 6, fill: SKIN, 'clip-path': `url(#${id}c)` }, head);
    E('circle', { cx: 0, cy: hy, r: R, fill: 'none', stroke: headInk, 'stroke-width': spec.headStroke || spec.outline ? 6.5 : 5.5 }, head);
    const face = E('g', {}, head);
    const brows = E('g', {}, face), eyes = E('g', {}, face), mouth = E('g', {}, face), extra = E('g', {}, face);
    // hats and hair
    const hatG = E('g', {}, head), hat = spec.hat || 'none';
    if (hat === 'bowler') { E('ellipse', { cx: 0, cy: hy - 40, rx: 62, ry: 10, fill: '#232325', stroke: INK, 'stroke-width': 4 }, hatG); E('path', { d: `M-42 ${hy - 42} Q-42 ${hy - 96} 0 ${hy - 96} Q42 ${hy - 96} 42 ${hy - 42} Z`, fill: '#2a2a2d', stroke: INK, 'stroke-width': 4 }, hatG); E('path', { d: `M-24 ${hy - 80} q16 -10 34 -4`, fill: 'none', stroke: '#5b5b60', 'stroke-width': 5, 'stroke-linecap': 'round' }, hatG); }
    if (hat === 'top') { E('rect', { x: -34, y: hy - 130, width: 68, height: 90, rx: 4, fill: '#1f1f22', stroke: INK, 'stroke-width': 4 }, hatG); E('ellipse', { cx: 0, cy: hy - 40, rx: 58, ry: 9, fill: '#1f1f22', stroke: INK, 'stroke-width': 4 }, hatG); E('rect', { x: -34, y: hy - 62, width: 68, height: 10, fill: trim }, hatG); }
    if (hat === 'newsboy') { E('path', { d: `M-54 ${hy - 20} Q-50 ${hy - 72} 6 ${hy - 70} Q58 ${hy - 66} 54 ${hy - 22} Z`, fill: '#3E5C9A', stroke: INK, 'stroke-width': 4 }, hatG); for (let i = -3; i <= 3; i++) E('line', { x1: i * 14, y1: hy - 66, x2: i * 15, y2: hy - 24, stroke: '#EDEDED', 'stroke-width': 3 }, hatG); E('path', { d: `M-48 ${hy - 22} Q-6 ${hy - 6} 40 ${hy - 22}`, fill: '#2B416E', stroke: INK, 'stroke-width': 4 }, hatG); E('path', { d: `M-50 ${hy - 14} q-6 20 4 34`, fill: 'none', stroke: hair, 'stroke-width': 9, 'stroke-linecap': 'round' }, hatG); }
    if (hat === 'scholar') { E('path', { d: `M-46 ${hy - 30} Q0 ${hy - 70} 46 ${hy - 30} L40 ${hy - 46} Q0 ${hy - 78} -40 ${hy - 46} Z`, fill: '#141416', stroke: INK, 'stroke-width': 4 }, hatG); E('rect', { x: -46, y: hy - 42, width: 92, height: 7, fill: trim }, hatG); E('line', { x1: -60, y1: hy - 58, x2: 64, y2: hy - 66, stroke: trim, 'stroke-width': 5, 'stroke-linecap': 'round' }, hatG); E('circle', { cx: -62, cy: hy - 58, r: 5, fill: '#2ECC71' }, hatG); }
    if (hat === 'helmet') { E('path', { d: `M-50 ${hy - 14} Q-50 ${hy - 78} 0 ${hy - 78} Q50 ${hy - 78} 50 ${hy - 14} Z`, fill: '#9AA3AE', stroke: INK, 'stroke-width': 4 }, hatG); E('rect', { x: -52, y: hy - 22, width: 104, height: 9, fill: trim, stroke: INK, 'stroke-width': 3 }, hatG); E('path', { d: `M0 ${hy - 78} q-4 -26 18 -30`, fill: 'none', stroke: '#C0392B', 'stroke-width': 9, 'stroke-linecap': 'round' }, hatG); }
    if (hat === 'crown') { E('path', { d: `M-38 ${hy - 40} L-38 ${hy - 82} L-18 ${hy - 60} L0 ${hy - 90} L18 ${hy - 60} L38 ${hy - 82} L38 ${hy - 40} Z`, fill: '#E1B12C', stroke: INK, 'stroke-width': 4, 'stroke-linejoin': 'round' }, hatG); E('circle', { cx: 0, cy: hy - 52, r: 6, fill: '#C0392B' }, hatG); }
    if (hat === 'bun') { E('circle', { cx: 0, cy: hy - 58, r: 16, fill: hair, stroke: INK, 'stroke-width': 4 }, hatG); E('path', { d: `M-50 ${hy - 10} Q-44 ${hy - 54} 0 ${hy - 52} Q44 ${hy - 54} 50 ${hy - 10} Q30 ${hy - 36} 0 ${hy - 36} Q-30 ${hy - 36} -50 ${hy - 10} Z`, fill: hair, stroke: INK, 'stroke-width': 3.5 }, hatG); E('line', { x1: -26, y1: hy - 70, x2: 30, y2: hy - 48, stroke: trim, 'stroke-width': 4 }, hatG); }
    if (hat === 'hardhat') {
      const hcol = spec.hatColor || '#FACC15', hshade = '#EAB308';
      E('path', { d: `M-52 ${hy - 22} Q-50 ${hy - 84} 0 ${hy - 84} Q50 ${hy - 84} 52 ${hy - 22} Z`, fill: hcol, stroke: INK, 'stroke-width': 4.5 }, hatG);
      E('path', { d: `M-12 ${hy - 84} Q0 ${hy - 90} 12 ${hy - 84} L10 ${hy - 32} L-10 ${hy - 32} Z`, fill: hshade, stroke: INK, 'stroke-width': 3.5 }, hatG);
      E('path', { d: `M-58 ${hy - 22} Q0 ${hy - 12} 62 ${hy - 22} Q56 ${hy - 30} 0 ${hy - 28} Q-56 ${hy - 30} -58 ${hy - 22} Z`, fill: hcol, stroke: INK, 'stroke-width': 4 }, hatG);
      if (spec.goggles !== false) {
        E('rect', { x: -51, y: hy - 48, width: 102, height: 10, rx: 3, fill: '#2B2D33', stroke: INK, 'stroke-width': 3 }, hatG);
        for (const sx of [-19, 19]) {
          E('circle', { cx: sx, cy: hy - 44, r: 15, fill: '#4B5563', stroke: INK, 'stroke-width': 4 }, hatG);
          E('circle', { cx: sx, cy: hy - 44, r: 10.5, fill: '#7DD3FC', stroke: INK, 'stroke-width': 2.5 }, hatG);
          E('path', { d: `M${sx - 6} ${hy - 49} L${sx + 2} ${hy - 41}`, stroke: '#FFFFFF', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.85 }, hatG);
        }
        E('rect', { x: -5, y: hy - 47, width: 10, height: 6, rx: 2, fill: '#2B2D33', stroke: INK, 'stroke-width': 2 }, hatG);
      }
    }
    if (spec.mustache) E('path', { d: `M-20 ${hy + 16} q10 -8 20 0 q10 -8 20 0 q-10 8 -20 2 q-10 6 -20 -2 z`, fill: INK }, face);

    const brow = (side, tilt, lift) => { const s = side, x = s * 17, y = hy - 16 - lift;
      E('path', { d: `M${x - 12 * s} ${y + tilt * s * 0 + (tilt > 0 ? 3 : 0)} Q${x} ${y - 6 - tilt * 0.5} ${x + 12 * s} ${y + (tilt > 0 ? -4 : 4) * Math.sign(tilt || 1) * (tilt ? 1 : 0)}`, fill: 'none', stroke: INK, 'stroke-width': 7, 'stroke-linecap': 'round' }, brows); };
    function setFace(expr, blink) {
      brows.innerHTML = ''; eyes.innerHTML = ''; mouth.innerHTML = ''; extra.innerHTML = '';
      const ey = hy - 2;
      const B = { neutral: [0, 0], smug: [-1, -2], angry: [1, -4], happy: [0, 4], laugh: [0, 5], shock: [0, 9], sad: [-1, 2], cry: [-1, 2], worried: [-1, 4], sleepy: [0, -1] }[expr] || [0, 0];
      // brows: angry = inner ends down, sad/worried = inner ends up
      for (const s of [-1, 1]) { const x = s * 17, y = hy - 18 - B[1], inner = B[0] > 0 ? 6 : B[0] < 0 ? -5 : 0;
        E('path', { d: `M${x - 11 * s} ${y + inner} Q${x - 2 * s} ${y - 5} ${x + 12 * s} ${y - inner * 0.3}`, fill: 'none', stroke: INK, 'stroke-width': 7, 'stroke-linecap': 'round' }, brows); }
      const closed = blink || expr === 'happy' || expr === 'laugh';
      for (const s of [-1, 1]) { const x = s * 17;
        if (closed) E('path', { d: expr === 'happy' || expr === 'laugh' ? `M${x - 8} ${ey + 2} Q${x} ${ey - 7} ${x + 8} ${ey + 2}` : `M${x - 8} ${ey} L${x + 8} ${ey}`, fill: 'none', stroke: INK, 'stroke-width': 4.5, 'stroke-linecap': 'round' }, eyes);
        else if (expr === 'shock') { E('circle', { cx: x, cy: ey, r: 10, fill: '#fff', stroke: INK, 'stroke-width': 3.5 }, eyes); E('circle', { cx: x, cy: ey + 1, r: 3.5, fill: INK }, eyes); }
        else if (expr === 'smug' || expr === 'sleepy') { E('path', { d: `M${x - 9} ${ey - 2} L${x + 9} ${ey - 2}`, stroke: INK, 'stroke-width': 4, 'stroke-linecap': 'round' }, eyes); E('ellipse', { cx: x + 2 * s * 0 + 2, cy: ey + 2, rx: 4.5, ry: 3.2, fill: INK }, eyes); }
        else E('ellipse', { cx: x, cy: ey, rx: 4.6, ry: 6, fill: INK }, eyes);
      }
      const my = hy + 24;
      const M = {
        neutral: `M-8 ${my} q8 -3 16 0`, smug: `M-10 ${my + 1} q12 2 20 -6`, angry: `M-10 ${my + 2} q10 -8 20 0`, sad: `M-9 ${my + 3} q9 -8 18 0`, cry: `M-10 ${my + 4} q10 -12 20 0`,
        worried: `M-9 ${my + 2} q4 -4 9 0 q5 4 9 0`, sleepy: `M-6 ${my} q6 2 12 0`, happy: `M-12 ${my - 2} q12 12 24 0`,
      };
      if (expr === 'laugh') { E('path', { d: `M-17 ${my - 6} Q0 ${my - 2} 17 ${my - 6} Q14 ${my + 18} 0 ${my + 18} Q-14 ${my + 18} -17 ${my - 6} Z`, fill: '#5a1c1c', stroke: INK, 'stroke-width': 3.5 }, mouth); E('path', { d: `M-14 ${my - 5} Q0 ${my - 1} 14 ${my - 5} L13 ${my + 1} Q0 ${my + 4} -13 ${my + 1} Z`, fill: '#fff' }, mouth); }
      else if (expr === 'shock') E('ellipse', { cx: 0, cy: my + 4, rx: 7, ry: 9, fill: '#5a1c1c', stroke: INK, 'stroke-width': 3.5 }, mouth);
      else E('path', { d: M[expr] || M.neutral, fill: 'none', stroke: INK, 'stroke-width': 4.5, 'stroke-linecap': 'round' }, mouth);
      if (expr === 'cry' || expr === 'laugh' && spec.tears) for (const s of [-1, 1]) E('path', { d: `M${s * 22} ${ey + 6} q${s * 6} 14 ${s * 2} 22`, fill: 'none', stroke: '#7FC8F0', 'stroke-width': 5, 'stroke-linecap': 'round' }, extra);
      if (expr === 'worried' || expr === 'shock') E('path', { d: `M${R - 12} ${hy - 30} q8 14 0 18 q-8 -4 0 -18 z`, fill: '#9ED8F5', stroke: INK, 'stroke-width': 2.5 }, extra);
      if (expr === 'happy' || expr === 'laugh') for (const s of [-1, 1]) E('ellipse', { cx: s * 30, cy: hy + 12, rx: 8, ry: 4, fill: '#F2A7A7', opacity: .55 }, extra);
    }
    // arm: shoulder at (±(w-4), top+26); pose sets elbow/hand angle (radians from straight down, positive = outward)
    const ARMS = { down: [.22, .08], hips: [.95, -2.1], point: [1.45, .15], wave: [2.25, -.45], up: [2.45, -.15], shrug: [1.25, -1.9], hold: [.75, -1.3], cross: [-.45, 2.0] };
    function arm(path, side, pose, t) {
      const [a1, a2] = ARMS[pose] || ARMS.down, sx = side * (w - 4), sy = top + 26, L1 = 52, L2 = 50;
      const wob = pose === 'wave' ? Math.sin(t * 9) * .35 : 0;
      const ang1 = side * (a1 + wob * .3), ang2 = ang1 + side * (a2 + wob);
      const ex = sx + Math.sin(ang1) * L1, ey = sy + Math.cos(ang1) * L1, hx = ex + Math.sin(ang2) * L2, hy2 = ey + Math.cos(ang2) * L2;
      path.setAttribute('d', `M${sx} ${sy} Q${(sx + ex) / 2 + side * 3} ${(sy + ey) / 2} ${ex} ${ey} L${hx} ${hy2}`);
      return [hx, hy2];
    }
    const handL = E('circle', { r: 8, fill: INK }, body), handR = E('circle', { r: 8, fill: INK }, body);
    const finger = E('line', { stroke: INK, 'stroke-width': 5, 'stroke-linecap': 'round' }, body);
    let lastExpr = null;
    function draw(t, s) {
      const sc = (s.h || 800) / 400, bob = s.walk ? Math.abs(Math.sin(t * 9)) * -4 : Math.sin(t * 2.2) * 1.2;
      root.setAttribute('transform', `translate(${s.x.toFixed(1)},${s.y.toFixed(1)}) scale(${((s.flip ? -1 : 1) * sc).toFixed(3)},${sc.toFixed(3)})`);
      body.setAttribute('transform', `translate(0,${bob.toFixed(2)})`);
      const blink = (t % 3.3) < 0.12;                                 // natural blink every ~3 s
      const key = (s.expr || 'neutral') + blink; if (key !== lastExpr) { setFace(s.expr || 'neutral', blink); lastExpr = key; }
      // legs
      const hipY = bot - 2, sw = s.walk ? Math.sin(t * 9) * .55 : 0;
      for (const [p, f, side, ph] of [[legL, footL, -1, 1], [legR, footR, 1, -1]]) {
        const a = sw * ph, kx = side * 14 + Math.sin(a) * 40, ky = hipY + 60, fx = side * 12 + Math.sin(a) * 70, fy = -6 + (s.walk ? Math.max(0, -Math.cos(t * 9 + (ph > 0 ? 0 : Math.PI))) * -10 : 0);
        p.setAttribute('d', long ? `M${side * 16} ${-30} L${side * 16 + Math.sin(a) * 30} ${fy}` : `M${side * 16} ${hipY} Q${kx} ${ky} ${fx} ${fy}`);
        f.setAttribute('cx', (long ? side * 16 + Math.sin(a) * 30 : fx) + side * 5); f.setAttribute('cy', fy + 1);
      }
      const [lx, ly] = arm(armL, -1, s.armL || 'down', t), [rx, ry] = arm(armR, 1, s.armR || 'down', t);
      handL.setAttribute('cx', lx); handL.setAttribute('cy', ly); handR.setAttribute('cx', rx); handR.setAttribute('cy', ry);
      if ((s.armR || 'down') === 'point') { finger.style.display = ''; finger.setAttribute('x1', rx); finger.setAttribute('y1', ry); finger.setAttribute('x2', rx + 4); finger.setAttribute('y2', ry - 16); }
      else finger.style.display = 'none';
      head.setAttribute('transform', `rotate(${((s.tilt || 0) + (s.expr === 'laugh' ? Math.sin(t * 16) * 4 : 0)).toFixed(2)} 0 ${-250})`);
    }
    return { el: root, draw };
  }
  window.MDCast = { make };
})();
