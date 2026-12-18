/* The little kitchen on the Kitchen page: the little me at the counter, cooking one dish, drawn 1-bit
 * on a 72 × 40 canvas that CSS scales up without smoothing. Colours come from the page's --ink and
 * --paper, so it follows the theme. No dependencies.
 *
 *   const stove = createStove(canvas, SITE.walker);
 *   stove.cook('wok');          // or 'pot', 'steamer', 'oven', 'dumplings', 'wontons'
 *   stove.setActive(true);      // only moves while its page is showing
 *
 * It moves at 8 frames a second, stops while the tab is hidden, and with reduced motion it is
 * one still picture. Nothing in it asks anything of the visitor. */
(() => {
  'use strict';

  const W = 72, H = 40;
  const FRAME_MS = 125;
  const WARM_UP = 24;            // frames run before the first picture, so the steam is already up
  const COOK = [2, 21];          // where the cook's top left stands; feet on the floor at y = 37
  const SHOULDER = [11, 32];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

  const WOK = ['#...............#', '.#.............#.', '..##.........##..', '....#########....'];
  const LID = ['......#######......', '...###ooooooo###...', '.##ooooooooooooo##.', '#ooooooooooooooooo#'];
  const DUMPLING = ['.#.#.', '#ooo#', '.###.'];
  const WONTON = ['..#..', '.#o#.', '#ooo#', '.###.'];

  // For each dish, where steam comes from: [chance per frame, x from, x to, y].
  const STEAM = { wok: [0.35, 23, 35, 22], pot: [0.5, 23, 37, 20], steamer: [0.55, 25, 43, 11] };
  const BOWL = ['..###..', '#######', '#ooooo#', '.#ooo#.'];

  window.createStove = function createStove(canvas, sprite) {
    const ctx = canvas.getContext('2d');
    canvas.width = W; canvas.height = H;
    const frames = sprite && Array.isArray(sprite.frames) ? sprite.frames.filter(f => Array.isArray(f) && f.length) : [];
    const cook = frames.length ? frames[frames.length - 1] : null;
    const eye = sprite && Array.isArray(sprite.eye) ? sprite.eye : null;

    let scene = 'wok', t = 0, steam = [], food = [], shut = 0, nextBlink = 0;
    let active = false, raf = 0, last = 0;
    let ink = '#111', paper = '#fff';

    const rand = (a, b) => a + Math.random() * (b - a);
    const px = (x, y) => ctx.fillRect(x, y, 1, 1);
    const rect = (x, y, w, h) => ctx.fillRect(x, y, w, h);
    function box(x, y, w, h) {   // a 1 px outline, paper inside
      ctx.fillStyle = paper; rect(x, y, w, h);
      ctx.fillStyle = ink; rect(x, y, w, 1); rect(x, y + h - 1, w, 1); rect(x, y, 1, h); rect(x + w - 1, y, 1, h);
    }
    function bitmap(rows, x, y) {  // "#" ink, "o" paper, anything else see-through
      rows.forEach((row, j) => [...row].forEach((c, i) => {
        if (c === '#' || c === 'o') { ctx.fillStyle = c === '#' ? ink : paper; px(x + i, y + j); }
      }));
      ctx.fillStyle = ink;
    }
    function line(x0, y0, x1, y1) { // Bresenham, so the arm stays one pixel wide
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      for (;;) {
        px(x0, y0);
        if (x0 === x1 && y0 === y1) return;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
      }
    }
    const tri = (period, lo, hi) => {  // a triangle wave from lo to hi and back
      const u = (t % period) / period;
      return Math.round(lo + (hi - lo) * (u < 0.5 ? u * 2 : 2 - u * 2));
    };

    // The wok's toss: every 1.8 s it jerks up, and whatever is in it goes flying and lands back in it.
    const TOSS_MS = 1800;
    function toss() {
      food = Array.from({ length: 5 }, (_, i) => {
        const peak = rand(4, 11);
        return { x: 25 + i * 2, drift: Math.round(rand(-2, 2)), peak, from: t + i * 40, ms: 450 + peak * 35, wide: i % 2 === 0 };
      });
    }

    function step() {
      t += FRAME_MS;
      if (scene === 'wok' && t % TOSS_MS < FRAME_MS) toss();
      const s = STEAM[scene];
      let rate = s ? s[0] : 0;
      // The steamer's lid rattles for half a second every few, and lets out a puff.
      if (scene === 'steamer' && t % 3500 < 500) rate = 1;
      if (s && Math.random() < rate) steam.push({ x: Math.round(rand(s[1], s[2])), y: s[3], age: 0, life: rand(1400, 2600), lean: Math.random() < 0.5 ? -1 : 1 });
      for (const p of steam) {
        p.age += FRAME_MS;
        if (Math.random() < 0.7) p.y -= 1;
        if (Math.random() < 0.3) p.x += p.lean;
        if (Math.random() < 0.15) p.lean = -p.lean;
      }
      steam = steam.filter(p => p.y > 0 && p.age < p.life);
      if (shut) shut -= 1;
      else if (t >= nextBlink) { shut = 1; nextBlink = t + rand(2500, 6000); }
    }

    function drawCook(hand) {
      if (!cook) return;
      bitmap(cook, COOK[0], COOK[1]);
      if (eye && shut) { ctx.fillStyle = paper; px(COOK[0] + eye[0], COOK[1] + eye[1]); ctx.fillStyle = ink; }
      if (hand) line(SHOULDER[0], SHOULDER[1], hand[0], hand[1]);
    }

    function drawCounter() {
      rect(0, 38, W, 1);                         // the floor
      box(16, 30, W - 16, 8);                    // the counter, with two cupboard doors
      box(19, 32, 23, 5); box(45, 32, 24, 5);
      px(39, 34); px(48, 34);
    }

    function drawScene() {
      if (scene === 'wok') {
        const up = t % TOSS_MS < 250 ? 2 : t % TOSS_MS < 375 ? 1 : 0;
        for (let x = 25; x <= 33; x++) if (Math.random() < 0.6) px(x, 29);       // the flame
        if (up) { px(24, 29); px(34, 29); }
        bitmap(WOK, 21, 25 - up);
        line(20, 26 - up, 16, 27 - up);                                           // the handle
        for (const f of food) {
          const u = (t - f.from) / f.ms;
          const fly = u > 0 && u < 1;
          const x = f.x + (fly ? Math.round(f.drift * u) : u >= 1 ? f.drift : 0);
          const y = 27 - up - (fly ? Math.round(4 * f.peak * u * (1 - u)) : 0);
          rect(Math.max(24, Math.min(32, x)), y, f.wide ? 2 : 1, 1);
        }
        drawCook([16, 27 - up]);
      } else if (scene === 'pot') {
        box(22, 21, 17, 9);
        rect(21, 21, 19, 1); rect(19, 23, 2, 1); rect(40, 23, 2, 1);           // rim and handles
        for (let x = 23; x <= 37; x++) if ((x + Math.floor(t / 250)) % 3) px(x, 24); // the soup, moving
        if (Math.random() < 0.4) px(Math.round(rand(24, 36)), 23);               // a bubble
        const sway = tri(1600, -2, 2);
        line(30 + sway, 25, 20 + sway, 19);                                       // the ladle
        drawCook([20 + sway, 20]);
      } else if (scene === 'steamer') {
        const rattle = t % 3500 < 500 && Math.floor(t / FRAME_MS) % 2 ? 1 : 0;
        box(27, 25, 15, 5);                                                       // the pot under it
        for (const y of [13, 19]) {                                               // two bamboo tiers
          box(25, y, 19, 6);
          for (let x = 28; x <= 41; x += 3) px(x, y + 3);
        }
        bitmap(LID, 25, 9 - rattle);
        rect(33, 8 - rattle, 3, 1);
        drawCook(null);
      } else if (scene === 'oven') {
        const BAKE = 9000;
        const u = (t % BAKE) / BAKE;
        box(24, 12, 33, 18);                                                      // the oven
        rect(29, 14, 18, 1);                                                      // its handle
        box(27, 16, 22, 12);                                                      // the window
        ctx.fillStyle = ink;
        for (let y = 17; y < 27; y++) for (let x = 28; x < 48; x++) if ((x + y) % 4 === 0 && (x * 3 + y) % 8 === 0) px(x, y);
        rect(29, 25, 18, 1);                                                      // the tray
        const h = u > 0.95 ? 0 : 2 + Math.min(3, Math.floor(u * 5));             // the loaf rises
        for (let k = 0; k < h; k++) {
          const inset = k === h - 1 ? 2 : k === h - 2 && h > 3 ? 1 : 0;
          rect(32 + inset, 24 - k, 12 - inset * 2, 1);
        }
        if (h >= 4) { ctx.fillStyle = paper; px(35, 24 - h + 2); px(38, 24 - h + 2); px(41, 24 - h + 2); ctx.fillStyle = ink; }
        box(51, 16, 3, 3); box(51, 21, 3, 3);                                    // two dials
        if (u > 0.7 && Math.floor(t / 250) % 2) px(52, 26);                       // done: the light blinks
        for (const cx of [31, 40, 49]) {                                          // heat above it
          for (let y = 3; y < 11; y += 2) px(cx + Math.round(Math.sin((y + t / 140) / 1.6)), y);
        }
        drawCook(null);
      } else {
        rect(18, 29, 24, 1);                                                      // the board
        rect(21, 28, 17, 1);                                                      // the dough, rolled thin
        const pin = tri(1200, 20, 30);
        box(pin, 25, 8, 3);                                                       // the rolling pin
        px(pin - 1, 26); px(pin + 8, 26);
        bitmap(BOWL, 43, 26);                                                     // the filling
        const n = Math.floor(t / 2400) % 4;                                       // one more every 2.4 s
        const shape = scene === 'wontons' ? WONTON : DUMPLING;
        for (let i = 0; i < n; i++) bitmap(shape, 52 + i * 6, 30 - shape.length);
        drawCook([pin - 1, 26]);
      }
      ctx.fillStyle = ink;
      for (const p of steam) px(p.x, p.y);
    }

    function draw() {
      const cs = getComputedStyle(canvas);
      ink = cs.getPropertyValue('--ink').trim() || '#111';
      paper = cs.getPropertyValue('--paper').trim() || '#fff';
      ctx.fillStyle = paper; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = ink;
      drawCounter();
      drawScene();
    }

    function tick(now) {
      raf = requestAnimationFrame(tick);
      if (last && now - last < FRAME_MS - 4) return;
      last = now;
      step();
      draw();
    }
    function run() {
      cancelAnimationFrame(raf);
      raf = 0; last = 0;
      draw();
      if (active && !reduceMotion.matches) raf = requestAnimationFrame(tick);
    }
    reduceMotion.addEventListener('change', run);
    const recolor = () => { if (!raf) draw(); };
    new MutationObserver(recolor).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', recolor);

    return {
      // Start cooking something new: 'wok', 'pot', 'steamer', 'oven', 'dumplings' or 'wontons'.
      cook(what) {
        scene = what;
        t = 0; steam = []; food = []; shut = 0; nextBlink = rand(1500, 4000);
        if (scene === 'wok') toss();
        for (let i = 0; i < WARM_UP; i++) step();
        // A still picture shows the moment worth seeing: food in the air, a few dumplings made.
        if (reduceMotion.matches && scene === 'wok') { t = Math.floor(t / TOSS_MS) * TOSS_MS; toss(); t += 375; }
        if (reduceMotion.matches && (scene === 'dumplings' || scene === 'wontons')) t = 2400 * 3 + 300;
        if (reduceMotion.matches && scene === 'oven') t = 6000;
        run();
      },
      setActive(on) {
        active = !!on;
        run();
      },
    };
  };
})();
