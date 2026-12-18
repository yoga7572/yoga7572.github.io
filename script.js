/* Xinrui Zhou — a personal index, drawn as a 1-bit timeline.
 * No build step, no dependencies. */
(() => {
  'use strict';

  const SITE = window.SITE || {};
  const USER = SITE.github || 'yoga7572';
  const NS = 'http://www.w3.org/2000/svg';
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

  /* ───────── helpers ───────── */

  function seeded(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const utc = iso => new Date(String(iso).slice(0, 10) + 'T00:00:00Z');
  const fmtDate = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' });
  const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch { /* storage unavailable */ } },
  };
  const session = {
    get(key) { try { return sessionStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { sessionStorage.setItem(key, value); } catch { /* storage unavailable */ } },
  };
  const el = (tag, attrs = {}, text) => {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (text != null) node.textContent = text;
    return node;
  };
  const svgEl = (tag, attrs = {}, text) => {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (text != null) node.textContent = text;
    return node;
  };
  // Draw a tiny bitmap ("#" = ink) as a crisp SVG icon.
  function pixelIcon(rows) {
    let rects = '';
    rows.forEach((row, y) => [...row].forEach((c, x) => {
      if (c === '#') rects += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
    }));
    return `<svg class="px" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
  }

  // Draw a larger bitmap ("#" = ink) as one SVG, merging runs of ink into single rects.
  function bitmapSVG(rows, label) {
    const w = rows[0].length, h = rows.length;
    let rects = '';
    rows.forEach((row, y) => {
      for (let x = 0; x < w; x++) {
        if (row[x] !== '#') continue;
        let end = x;
        while (row[end + 1] === '#') end++;
        rects += `<rect x="${x}" y="${y}" width="${end - x + 1}" height="1"/>`;
        x = end;
      }
    });
    const node = svgEl('svg', { viewBox: `0 0 ${w} ${h}`, 'shape-rendering': 'crispEdges', role: 'img', 'aria-label': label });
    node.innerHTML = rects;
    return node;
  }

  // Pages, in menu order. The key is the hash route.
  const PAGES = [
    ['about', 'About'],
    ['reading', 'Projects'],
    ['kitchen', 'Kitchen'],
    ['work', 'Chapters'],
    ['visitors', 'World'],
  ];
  const PAGE_NAME = Object.fromEntries(PAGES.map(([k, v]) => [`#/${k}`, v]));


  /* ───────── Today: festivals and solar terms (SITE.occasions) ─────────
   * Worked out once, when the page loads, by the date where I am rather than where the visitor is.
   * ?day=2026-12-22 pretends it is that day. */

  // The wall-clock time in `tz` at `ms`, as if it were UTC (so differences give the zone's offset).
  function wallClock(ms, tz) {
    const parts = {};
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
    });
    for (const { type, value } of fmt.formatToParts(new Date(ms))) parts[type] = +value;
    return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
  }

  // The sun's apparent longitude along the ecliptic, in degrees, at `ms`. Good to about 0.01°,
  // a quarter of an hour of the sun's travel: enough to put a solar term on the right day.
  function sunLongitude(ms) {
    const n = ms / 864e5 + 2440587.5 - 2451545;
    const g = (357.528 + 0.9856003 * n) * Math.PI / 180;
    const L = 280.460 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g);
    return ((L % 360) + 360) % 360;
  }

  function occasionToday() {
    const cfg = SITE.occasions;
    if (!cfg || !Array.isArray(cfg.list) || !cfg.list.length) return null;
    let tz = cfg.timeZone;
    try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); } catch { tz = undefined; }

    const asked = new URLSearchParams(location.search).get('day');
    let day;   // 'YYYY-MM-DD'
    if (asked && /^\d{4}-\d{2}-\d{2}$/.test(asked) && !Number.isNaN(Date.parse(asked))) day = asked;
    else day = new Date(wallClock(Date.now(), tz)).toISOString().slice(0, 10);

    // When that day starts and ends where I am, for the solar terms.
    const noonUTC = Date.parse(`${day}T12:00:00Z`);
    const start = Date.parse(`${day}T00:00:00Z`) - (wallClock(noonUTC, tz) - noonUTC);
    const a = sunLongitude(start), b = sunLongitude(start + 864e5);
    const turn = deg => ((deg % 360) + 360) % 360;
    const sunCrosses = deg => { const r = turn(deg - a); return r > 0 && r <= turn(b - a); };

    return cfg.list.find(o => o && o.name && (
      (Number.isFinite(o.sun) && sunCrosses(o.sun))
      || [].concat(o.on || []).some(d => d === day || d === day.slice(5))
    )) || null;
  }
  const OCCASION = occasionToday();


  /* ───────── The timeline (home) ───────── */

  // 1-bit fills: [id, tile size, ink rects]. Mirrors .pat-0 … .pat-5 in styles.css.
  const PATTERNS = [
    ['tl-p0', 4, [[0, 0, 4, 4]]],
    ['tl-p1', 4, [[0, 0, 2, 2], [2, 2, 2, 2]]],
    ['tl-p2', 4, [[0, 0, 4, 2]]],
    ['tl-p3', 8, [[0, 0, 2, 2], [2, 2, 2, 2], [4, 4, 2, 2], [6, 6, 2, 2]]],
    ['tl-p4', 4, [[0, 0, 2, 2]]],
    ['tl-p5', 4, [[0, 0, 2, 4]]],
  ];
  // Past chapters in time order: checker, stripes, diagonal, sparse dots (the pause), then around again.
  // The open-ended chapter (now) is always solid.
  const CHAPTER_FILL = ['tl-p1', 'tl-p2', 'tl-p3', 'tl-p4', 'tl-p5'];
  const HABIT_DASH = '6 2';            // one dash for every habit, as in the legend
  const FADE_MS = 450;
  const SETTLE_MS = 200;               // a pointer merely passing over the chart does not send the walker anywhere

  // Drawn at the SVG's real width, so text is always its CSS size (no scaling).
  function geometry(width) {
    const W = Math.max(280, width);
    return W < 600
      ? { compact: true, W, X0: 14, X1: W - 14, TOP: 64, LANE: 52, AXIS_GAP: 46, V_GAP: 54, V_STEP: 30 }
      : { compact: false, W, X0: 204, X1: W - 34, TOP: 52, LANE: 46, AXIS_GAP: 34, V_GAP: 42, V_STEP: 26 };
  }

  /* The little me (SITE.walker) who walks the axis from the start of the timeline to "now" each time
   * it plays, then stands by the cursor. After that it walks over to whatever is being looked at, and
   * stays there. Drawn in 2 px pixels like the rest; the position snaps to them. The sprite faces
   * right, and is mirrored to walk left. With reduced motion it is simply standing where it should be.
   * Survives rebuilds: a resize mid-walk carries on.
   *
   * It has a little life of its own, too. It blinks (`eye`). It puts up an umbrella when it is raining
   * or snowing where I am (`umbrella`). And at night it dozes off once it has stood still for a while,
   * and wakes the moment it is sent somewhere. None of this needs anything from the visitor. */
  const WALK_PX = 2;
  const STEP_MS = 160;                 // one frame of the walk
  const BLINK_MS = 150;                // eyes shut for this long, every few seconds
  const DOZE_MS = 8000;                // at night: asleep after standing still this long
  const HEADROOM = 5;                  // rows kept clear above the head, for the "z" (and most umbrellas)
  const ZED = ['####', '..#.', '.#..', '####']; // "z", drawn above the head while asleep
  const ZED_AT = [8, -5];              // its top left, in the sprite's pixels (never mirrored: a z stays a z)
  // `hold` names one of the sprite's `props`, carried in front of it all day (see SITE.occasions).
  function createWalker(sprite, hold) {
    const frames = (sprite && Array.isArray(sprite.frames) ? sprite.frames : []).filter(f => Array.isArray(f) && f.length);
    const w = frames.length ? Math.max(...frames.flat().map(r => r.length)) * WALK_PX : 0;
    const h = frames.length ? Math.max(...frames.map(f => f.length)) * WALK_PX : 0;
    const eye = frames.length && Array.isArray(sprite.eye) && sprite.eye.every(Number.isFinite) ? sprite.eye : null;
    const cover = frames.length && sprite.umbrella && Array.isArray(sprite.umbrella.rows) && sprite.umbrella.rows.length ? sprite.umbrella : null;
    const coverAt = cover && Array.isArray(cover.at) && cover.at.every(Number.isFinite) ? cover.at : [0, -HEADROOM];
    const prop = frames.length && hold && sprite.props && sprite.props[hold];
    const carried = prop && Array.isArray(prop.rows) && prop.rows.length && Array.isArray(prop.at) && prop.at.every(Number.isFinite) ? prop : null;
    // How far a prop sticks out in front, so it stops short of the "now" cursor all the same.
    const reach = carried ? Math.max(0, (carried.at[0] + Math.max(...carried.rows.map(r => r.length))) * WALK_PX - w) : 0;
    const room = Math.max(eye ? HEADROOM : 0, cover ? -coverAt[1] : 0, carried ? -carried.at[1] : 0, 0) * WALK_PX;
    let node = null, poses = [], lid = null, brolly = null, zed = null, from = 0, to = 0, feet = 0;
    // `p` is where it stands and `goal` where it is headed, both as a share of the way from `from` to `to`.
    let shown = false, p = 1, goal = 1, facing = 1, walked = 0, ms = 0, raf = 0, last = 0;
    let wet = false, night = false, asleep = false, shut = false, dozeTimer = 0, blinkTimer = 0;

    // A bitmap as runs of ink ("#") and paper ("o") pixels, with its top left at (dx, dy) sprite pixels.
    function bitmap(rows, dx = 0, dy = 0) {
      const g = svgEl('g');
      rows.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) {
          const c = row[x];
          if (c !== '#' && c !== 'o') continue;
          let end = x;
          while (row[end + 1] === c) end++;
          g.append(svgEl('rect', { class: c === '#' ? 'tl-me-ink' : 'tl-me-paper', x: (x + dx) * WALK_PX, y: (y + dy) * WALK_PX, width: (end - x + 1) * WALK_PX, height: WALK_PX }));
          x = end;
        }
      });
      return g;
    }
    function place() {
      if (!node) return;
      const x = from + Math.round(p * Math.max(0, to - from) / WALK_PX) * WALK_PX;
      node.setAttribute('transform', facing < 0 ? `translate(${x + w} ${feet - h}) scale(-1 1)` : `translate(${x} ${feet - h})`);
      node.setAttribute('visibility', shown ? 'visible' : 'hidden');
      const f = p !== goal ? Math.floor(walked / STEP_MS) % poses.length : poses.length - 1;
      poses.forEach((g, i) => g.setAttribute('visibility', i === f ? 'inherit' : 'hidden'));
      if (lid) lid.setAttribute('visibility', shut || asleep ? 'inherit' : 'hidden');
      if (brolly) brolly.setAttribute('visibility', wet ? 'inherit' : 'hidden');
      // No "z" under an umbrella: there is no room, and closed eyes say enough.
      zed.setAttribute('transform', `translate(${x} ${feet - h})`);
      zed.setAttribute('visibility', shown && asleep && !(wet && brolly) ? 'visible' : 'hidden');
    }
    // Standing still: at night, start nodding off. By day, be awake.
    function rest() {
      clearTimeout(dozeTimer);
      dozeTimer = 0;
      if (!night) { if (asleep) { asleep = false; place(); } return; }
      if (eye && shown && !asleep && p === goal) dozeTimer = setTimeout(() => { dozeTimer = 0; asleep = true; place(); }, DOZE_MS);
    }
    function blinkSoon() {
      clearTimeout(blinkTimer);
      if (!eye) return;
      blinkTimer = setTimeout(() => {
        if (shown && !asleep && !shut && !reduceMotion.matches && !document.hidden) {
          shut = true;
          place();
          setTimeout(() => { shut = false; place(); }, BLINK_MS);
        }
        blinkSoon();
      }, 2500 + Math.random() * 3500);
    }
    function tick(now) {
      const dt = last ? Math.min(100, now - last) : 0;
      last = now;
      walked += dt;
      const step = dt / ms, left = goal - p;
      p = Math.abs(left) <= step ? goal : p + Math.sign(left) * step;
      place();
      if (p !== goal) { raf = requestAnimationFrame(tick); return; }
      raf = 0;
      rest();
    }
    // Set off for `goal` from wherever it is standing (or walking: the stride carries on).
    function head() {
      const walking = raf !== 0;
      cancelAnimationFrame(raf);
      raf = 0;
      if (goal !== p) {
        facing = goal < p ? -1 : 1;
        clearTimeout(dozeTimer);
        dozeTimer = 0;
        asleep = false;
      }
      if (reduceMotion.matches || !(ms > 0)) p = goal;
      if (p === goal) { place(); rest(); return; }
      if (!walking) { walked = 0; last = 0; }
      place();
      raf = requestAnimationFrame(tick);
    }
    return {
      // How much room it needs above the axis, head to toe and whatever it may hold over its head.
      height: h ? h + room : 0,
      // Called by each build: where the axis runs and where its feet go, in the SVG's units.
      mount(layer, x0, x1, y) {
        if (!frames.length) return;
        from = x0; to = x1 - w - reach; feet = y;
        // The whole axis takes this long. Faster across a wide timeline, but never a sprint or a crawl.
        ms = clamp(Math.max(0, to - from) / 160, 2.5, 5) * 1000;
        node = svgEl('g', { class: 'tl-me', 'aria-hidden': 'true', 'shape-rendering': 'crispEdges' });
        poses = frames.map(rows => bitmap(rows));
        node.append(...poses);
        // A closed eye: paper over the top half of the eye's pixel, leaving a thin line.
        lid = eye ? svgEl('rect', { class: 'tl-me-paper', x: eye[0] * WALK_PX, y: eye[1] * WALK_PX, width: WALK_PX, height: WALK_PX / 2 }) : null;
        brolly = cover ? bitmap(cover.rows, coverAt[0], coverAt[1]) : null;
        if (lid) node.append(lid);
        if (carried) node.append(bitmap(carried.rows, carried.at[0], carried.at[1]));
        if (brolly) node.append(brolly);
        zed = bitmap(ZED, ZED_AT[0], ZED_AT[1]);
        zed.setAttribute('class', 'tl-me tl-me-zed');
        zed.setAttribute('aria-hidden', 'true');
        layer.append(node, zed);
        place();
      },
      // The opening walk: from the start of the axis to "now".
      walk() {
        if (!frames.length) return;
        if (!shown) blinkSoon();
        shown = true;
        p = 0; goal = 1;
        head();
      },
      // Walk over to stand at `x` on the axis (the SVG's units), at the same pace.
      go(x) {
        if (!frames.length || !shown || to <= from) return;
        goal = clamp((x - w / 2 - from) / (to - from), 0, 1);
        head();
      },
      // What it is like outside where I am: { wet, night }.
      weather(state) {
        if (!frames.length) return;
        const was = night;
        wet = !!(state && state.wet);
        night = !!(state && state.night);
        place();
        if (night !== was) rest();
      },
    };
  }

  function createTimeline(svg, lens) {
    let items = [];          // animated nodes: { node, key, delay }
    let started = null;      // when the first reveal began (performance.now())
    let wantShow = false;    // the home view is visible, so reveal as soon as there is something to show
    let life = null;
    let lastW = 0;
    let stripTimer = 0;
    let goTimer = 0;         // the walker sets off only once the pointer has settled on something
    const seen = new Set();  // keys already revealed once
    const walker = createWalker(SITE.walker, OCCASION && OCCASION.hold);

    const lensK = lens.querySelector('.lens-kicker');
    const lensT = lens.querySelector('.lens-title');
    const lensM = lens.querySelector('.lens-meta');
    const lensL = lens.querySelector('.lens-list');
    const lensMore = lens.querySelector('.lens-more');
    // The habits named under the chart, each one a way into the lens like the chart's own parts.
    const habits = svg.parentElement.querySelector('.tl-habits');
    // What the lens says. `list` is [when, text] rows; `when` may be empty.
    function setLens(info, on = true) {
      const { kicker = '', title = '', meta = '', list = [], more = null } = info;
      lensK.textContent = kicker; lensT.textContent = title; lensM.textContent = meta;
      lensL.replaceChildren(...list.map(([when, text]) => {
        const li = el('li');
        if (when) li.append(el('span', { class: 'when' }, when));
        li.append(el('span', {}, text));
        return li;
      }));
      lensL.hidden = !list.length;
      lensMore.hidden = !more;
      if (more) { lensMore.href = more; lensMore.textContent = `More on ${PAGE_NAME[more] || 'this'} →`; }
      lens.classList.toggle('on', on);
    }
    // At rest, the lens shows the chapter I am in now, so there is something to read without touching anything.
    let restLens = null;
    function resetLens() {
      setLens(restLens || { kicker: 'Up close', title: 'Hover over or tap the timeline.' }, false);
    }
    function clear() {
      clearTimeout(goTimer);
      svg.classList.remove('dim');
      for (const n of [...svg.querySelectorAll('.on, .lit'), ...(habits ? habits.querySelectorAll('.on') : [])]) n.classList.remove('on', 'lit');
      resetLens();
    }
    // `at` is where on the axis this happened, if it has a place in time: the walker goes and stands there.
    function highlight(lit, on, info, at) {
      clear();
      if (lit.length) svg.classList.add('dim');
      for (const n of lit) n.classList.add('lit');
      on.classList.add('on');
      setLens(info);
      if (at != null) goTimer = setTimeout(() => walker.go(at), SETTLE_MS);
    }
    function examine(node, show, label) {
      node.setAttribute('tabindex', '0');
      node.setAttribute('role', 'button');
      if (label) node.setAttribute('aria-label', label);
      node.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(); });
      node.addEventListener('focus', show);
      node.addEventListener('blur', e => { if (!lens.contains(e.relatedTarget)) clear(); });
      node.addEventListener('click', show);
    }

    /* Reveal */
    function prep(list) {
      for (const { node } of list) { node.classList.remove('tl-in'); node.classList.add('tl-pre'); }
    }
    function run(list) {
      if (!list.length) return;
      if (reduceMotion.matches) { for (const { node } of list) node.classList.remove('tl-pre'); return; }
      void svg.getBoundingClientRect(); // commit the hidden state so the fade has a start
      let longest = 0;
      for (const { node, delay } of list) {
        node.style.setProperty('--d', `${Math.round(delay)}ms`);
        node.classList.add('tl-in');
        node.classList.remove('tl-pre');
        longest = Math.max(longest, delay);
      }
      clearTimeout(stripTimer);
      stripTimer = setTimeout(() => svg.querySelectorAll('.tl-in').forEach(n => n.classList.remove('tl-in')), longest + FADE_MS + 60);
    }
    function start() {
      started = performance.now();
      for (const it of items) seen.add(it.key);
      run(items);
      walker.walk();
    }

    function build(data) {
      life = data;
      const width = Math.round(svg.getBoundingClientRect().width);
      if (!width) return; // hidden; the resize observer builds it once it shows
      lastW = width;
      const G = geometry(width);
      const { X0, X1, TOP, LANE, W } = G;
      svg.replaceChildren();
      items = [];
      restLens = null;
      const tStart = utc(life.start || '2020-01-01').getTime();
      const tEnd = Math.max(Date.now(), ...life.limbs.map(ch=>utc(ch.start).getTime()+86400000));
      const xOf = d => Math.round(X0 + clamp((d.getTime() - tStart) / (tEnd - tStart), 0, 1) * (X1 - X0));
      const track = (node, key, delay) => items.push({ node, key, delay });

      const chapters = (life.limbs || [])
        .map(l => ({ ...l, start: utc(l.start), end: l.end === 'now' ? null : utc(l.end) }))
        .sort((a, b) => a.start - b.start);
      const marks = life.marks || [];
      // A habit is a line only once it has a personal best to hold up: a bare line from edge to edge
      // says nothing the sentence under the chart doesn't. Adding a best to a habit gives it its line.
      const allVines = life.vines || [];
      const vines = allVines.filter(v => marks.some(m => m.vine === v.label));
      // Room above the axis for the walker: clear of the last bar, and on narrow screens of the names under it.
      const walkRoom = walker.height ? walker.height + 1 + (G.compact ? 30 : 10) : 0;
      const axisY = TOP + (chapters.length - 1) * LANE + 16 + Math.max(G.AXIS_GAP, walkRoom);
      const vTop = axisY + G.V_GAP;
      const height = vTop + Math.max(0, vines.length - 1) * G.V_STEP + 22;
      svg.setAttribute('viewBox', `0 0 ${W} ${height}`);

      // Pattern tiles
      const defs = svgEl('defs');
      for (const [id, size, rects] of PATTERNS) {
        const p = svgEl('pattern', { id, width: size, height: size, patternUnits: 'userSpaceOnUse' });
        p.append(svgEl('rect', { class: 'pp', width: size, height: size }));
        for (const [x, y, w, h] of rects) p.append(svgEl('rect', { class: 'pk', x, y, width: w, height: h }));
        defs.append(p);
      }
      svg.append(defs);

      const layers = {};
      for (const name of ['grid', 'rows', 'vines', 'marks', 'walker', 'now']) {
        layers[name] = svgEl('g', { class: `layer-${name}` });
        svg.append(layers[name]);
      }

      // Keep at most six calendar ticks, even after several years.
      const startDate = new Date(tStart), endDate = new Date(tEnd);
      const months = 12*(endDate.getUTCFullYear()-startDate.getUTCFullYear())+endDate.getUTCMonth()-startDate.getUTCMonth();
      const step = Math.max(1, Math.ceil((months+1)/(G.compact ? 3 : 6)));
      for(let i=0; i<=months; i+=step){
        const day = new Date(Date.UTC(startDate.getUTCFullYear(),startDate.getUTCMonth()+i,1));
        const x=xOf(day);
        const label = day.toLocaleDateString('en-US',{month:'short',timeZone:'UTC',...(months>11 ? {year:'2-digit'} : {})});
        if (X1-x < 24) continue;
        layers.grid.append(svgEl('line',{class:'tl-grid',x1:x,y1:TOP-26,x2:x,y2:axisY}));
        layers.grid.append(svgEl('text',{class:'tl-year',x,y:axisY+22,'text-anchor':i?'middle':'start'},label));
      }
      layers.grid.append(svgEl('line', { class: 'tl-axis', x1: X0, y1: axisY, x2: X1, y2: axisY }));

      /* Chapter rows */
      chapters.forEach((ch, i) => {
        const cy = TOP + i * LANE + 16;
        const xs = xOf(ch.start);
        const xe = ch.end ? xOf(ch.end) : X1;
        const leaves = ch.leaves || [];
        const span = ch.span || '';
        const g = svgEl('g', { class: 'ch' });
        const [nameAt, spanAt] = G.compact
          ? [{ x: X0, y: cy + 21 }, { x: X1, y: cy + 21, 'text-anchor': 'end' }]
          : [{ x: X0 - 26, y: cy - 1, 'text-anchor': 'end' }, { x: X0 - 26, y: cy + 15, 'text-anchor': 'end' }];
        const fill = ch.end ? CHAPTER_FILL[i % CHAPTER_FILL.length] : 'tl-p0';
        g.append(
          svgEl('rect', { class: 'tl-hit', x: 0, y: cy - 20, width: W, height: G.compact ? 46 : 42 }),
          svgEl('text', { class: 'ch-name', ...nameAt }, ch.name),
          svgEl('text', { class: 'ch-span', ...spanAt }, span),
          svgEl('rect', { class: 'ch-bar', x: xs, y: cy - 4, width: Math.max(8, xe - xs), height: 8, fill: `url(#${fill})` }));
        layers.rows.append(g);
        track(g, `ch:${ch.key}`, 60 + i * 80);

        // The details are listed in the lens rather than drawn: they have no single day to sit on, and
        // a tick on a time axis would claim one. A detail's dates are left out when they are the chapter's own.
        const info = {
          kicker: ch.end ? `Chapter · ${span}` : `Now · ${span}`, title: ch.name, meta: ch.blurb || '', more: ch.more,
          list: leaves.length > 1 ? leaves.map(l => [l.year && l.year !== span ? l.year : '', l.title]) : [],
        };
        if (!ch.end || !restLens) restLens = info; // the open chapter, or else the latest
        examine(g, () => highlight([g], g, info, (xs + xe) / 2),
          `${ch.name}, ${span}. ${ch.blurb || ''}${leaves.length > 1 ? ` Includes ${leaves.map(l => l.title).join(', ')}.` : ''}`);
      });

      /* Habits with a personal best: dashed threads that started before the timeline does */
      const since = `since before ${new Date(tStart).getUTCFullYear()}`;
      const habitInfo = vine => ({ kicker: `Track`, title: vine.title, meta: vine.text || '', more: vine.more });
      const vineAt = {};
      vines.forEach((vine, i) => {
        const y = vTop + i * G.V_STEP;
        const g = svgEl('g', { class: 'tl-vine-g' });
        g.append(
          svgEl('rect', { class: 'tl-hit', x: 0, y: y - (G.compact ? 22 : 12), width: W, height: G.compact ? 28 : 24 }),
          svgEl('line', { class: 'tl-vine-line', x1: X0, y1: y, x2: X1, y2: y, 'stroke-dasharray': HABIT_DASH }),
          // A small arrowhead at the left: the habit runs back past 2020.
          svgEl('path', { class: 'tl-vine-tail', d: `M${X0 - 6} ${y}l5 -4v8z` }),
          svgEl('text', G.compact ? { class: 'tl-vine-label', x: X0, y: y - 8 }
            : { class: 'tl-vine-label', x: X0 - 26, y: y + 4, 'text-anchor': 'end' }, vine.label));
        layers.vines.append(g);
        vineAt[vine.label] = { y, g };
        track(g, `vine:${vine.label}`, 300 + i * 60);
        examine(g, () => highlight([g, ...(g._marks || [])], g, habitInfo(vine)), `Track: ${vine.title}. ${vine.text}`);
      });

      /* Milestones, pinned to their habit on the day */
      marks.forEach((mark, i) => {
        const vine = vineAt[mark.vine];
        if (!vine) return;
        const date = utc(mark.date);
        const x = xOf(date), y = vine.y;
        const g = svgEl('g', { class: 'tl-mark-g' });
        g.append(
          svgEl('rect', { class: 'tl-hit', x: x - 12, y: y - 12, width: 24, height: 24 }),
          svgEl('rect', { class: 'tl-mark', x: x - 5, y: y - 5, width: 10, height: 10 }),
          svgEl('rect', { class: 'tl-mark-dot', x: x - 1, y: y - 1, width: 2, height: 2 }));
        layers.marks.append(g);
        (vine.g._marks ||= []).push(g);
        track(g, `mark:${mark.vine}:${mark.date}`, 520 + i * 60);
        const when = fmtDate.format(date);
        const info = { kicker: `Milestone · ${when}`, title: mark.title, meta: mark.text || '' };
        examine(g, () => highlight([vine.g, g], g, info, x), `Milestone, ${when}: ${mark.title}. ${mark.text || ''}`);
      });

      /* Every habit, line or not, named in one sentence under the chart */
      if (habits) {
        habits.hidden = !allVines.length;
        const words = allVines.map(vine => {
          const info = habitInfo(vine);
          const b = el('button', { type: 'button', class: 'tl-habit' }, vine.label);
          const drawn = vineAt[vine.label];
          examine(b, () => {
            if (drawn) highlight([drawn.g, ...(drawn.g._marks || [])], drawn.g, info); else highlight([], b, info);
            b.classList.add('on');
          });
          return b;
        });
        // Each word keeps its comma, so a line never starts with one.
        habits.replaceChildren(`Explore · `);
        words.forEach((b, i) => {
          const w = el('span', { class: 'nowrap' });
          w.append(b, i < words.length - 1 ? ',' : '.');
          habits.append(...(i ? [' ', w] : [w]));
        });
      }
      clear();

      /* "Now" at the end of the axis: a blinking cursor */
      const nowG = svgEl('g', { class: 'tl-now', 'aria-hidden': 'true' });
      nowG.append(
        svgEl('line', { class: 'tl-today-line', x1: X1, y1: TOP - 26, x2: X1, y2: axisY }),
        svgEl('rect', { class: 'tl-now-cur', x: X1 - 3, y: axisY - 12, width: 6, height: 11 }),
        svgEl('text', { class: 'tl-now-label', x: X1, y: TOP - 32, 'text-anchor': 'end' }, 'now'));
      layers.now.append(nowG);
      track(nowG, 'now', 600);

      // The walker's feet on the axis (2 px thick, centred on axisY); it stops a step short of the cursor.
      walker.mount(layers.walker, X0, X1 - 3 - 4, axisY - 1);

      // Before the first reveal everything waits hidden. After it, only what is new
      // (or still mid-fade) animates; a rebuild never replays what is already on screen.
      if (started === null) { prep(items); if (wantShow) start(); return; }
      const t = performance.now();
      const fresh = items
        .filter(it => !seen.has(it.key) || started + it.delay + FADE_MS > t)
        .map(it => ({ ...it, delay: Math.max(0, started + it.delay - t) }));
      for (const it of items) seen.add(it.key);
      prep(fresh);
      run(fresh);
    }

    /* Wiring that survives rebuilds */
    const zone = [svg, lens, habits].filter(Boolean);
    const offTimeline = n => !zone.some(z => z.contains(n));
    for (const z of zone) {
      z.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && offTimeline(e.relatedTarget)) clear(); });
    }
    lensMore.addEventListener('blur', e => { if (offTimeline(e.relatedTarget)) clear(); });
    for (const z of [svg, habits].filter(Boolean)) {
      z.addEventListener('keydown', e => {
        if (e.key === 'Escape') { clear(); document.activeElement?.blur?.(); }
      });
    }
    lens.querySelector('.lens-close')?.addEventListener('click', clear);
    document.addEventListener('pointerdown', e => {
      if (lens.classList.contains('on') && offTimeline(e.target)) clear();
    });
    let pending = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(() => {
        const w = Math.round(svg.getBoundingClientRect().width);
        if (life && w && Math.abs(w - lastW) >= 2) build(life);
      });
    }).observe(svg);

    return {
      build,
      reset: clear,
      show() {
        wantShow = true;
        if (started === null && items.length) start();
      },
      // What it is like outside where I am, for the walker: { wet, night }.
      weather(state) { walker.weather(state); },
    };
  }


  /* ───────── Masthead, Now, reading, kitchen ───────── */

  function buildMastheads() {
    for (const head of document.querySelectorAll('[data-masthead]')) {
      const nav = el('nav', { class: 'site-nav', 'aria-label': 'Site' });
      for (const [key, label] of PAGES) nav.append(el('a', { href: `#/${key}`, 'data-page': key }, label));
      head.replaceChildren(
        el('a', { class: 'wordmark', href: '#/' }, SITE.name || 'Home'),
        nav);
    }
  }

  function renderNow() {
    const list = document.querySelector('[data-now]');
    if (list) {
      list.replaceChildren(...(SITE.now || []).map(([label, text]) => {
        const row = el('div');
        row.append(el('dt', {}, label), el('dd', {}, text));
        return row;
      }));
      // On a festival or solar term, a line about it (just above the weather, which is added later).
      if (OCCASION) {
        const row = el('div');
        const dd = el('dd', {}, `${OCCASION.name}: ${OCCASION.text || ''}`.replace(/: $/, ''));
        if (OCCASION.more) {
          dd.append(' ');
          dd.append(el('a', { href: OCCASION.more }, `${PAGE_NAME[OCCASION.more] || 'More'} →`));
        }
        row.append(el('dt', {}, 'Today'), dd);
        list.append(row);
      }
    }
    const stamp = SITE.updated ? `Updated ${SITE.updated}` : '';
    for (const n of document.querySelectorAll('[data-updated]')) n.textContent = stamp;
  }

  function renderAvatar() {
    const card = document.querySelector('[data-avatar]');
    const a = SITE.avatar;
    if (!card) return;
    if (!a) { card.remove(); return; }
    const head = el('div', { class: 'avatar-head' });
    head.append(el('span', {}, a.title || ''));
    const screen = el('div', { class: 'avatar-screen' });
    screen.append(el('img',{src:'lamb.png',width:128,height:128,alt:a.alt}));
    card.replaceChildren(head, screen);
  }

  function renderPersonalIndexes() {
    const reading = document.querySelector('[data-reading-list]');
    const kitchen = document.querySelector('[data-kitchen-list]');
    if (reading) {
      reading.replaceChildren(...(SITE.reading || []).map(book => {
        const item = el('article', { class: 'reading-entry' });
        item.append(el('h3', {}, book.title));
        if (book.original) item.append(el('p', { class: 'reading-original', lang: 'zh' }, book.original));
        item.append(el('p', { class: 'reading-author' }, book.author));
        if (book.note) item.append(el('p', { class: 'reading-note' }, book.note));
        const links = el('p',{class:'project-links'});
        for (const [title, path] of book.links) links.append(el('a',{href:'https://github.com/'+path},title+' ↗'));
        item.append(links);
        return item;
      }));
    }
    if (kitchen) {
      const data = SITE.kitchen || {};
      const groups = [
        ['Dishes', data.dishes],
        ['Buns and bread', data.pastries],
        ['Dumplings and wontons', data.filled],
      ].filter(([, list]) => (list || []).length);
      // On a festival with a dish of its own (SITE.occasions), the page says so up top and marks the dish,
      // so following "Kitchen →" from the Now box lands on something.
      const dish = OCCASION && OCCASION.dish;
      const nodes = groups.map(([title, list]) => {
        const section = el('section', { class: 'kitchen-group' });
        const ul = el('ul');
        for (const item of list) {
          const li = el('li');
          const dishButton = el('button',{type:'button',class:'dish-pick'},item);
          dishButton.onclick=()=>{ stove.pick(item); };
          li.append(dishButton);
          if (dish && item === dish) li.append(' ', el('span', { class: 'kitchen-today' }, 'Today'));
          ul.append(li);
        }
        section.append(el('h3', {}, title), ul);
        return section;
      });
      // The little kitchen: a picture beside the lists, unframed so it does not read as another list.
      // The caption goes above, so the counter stands on the same line as the bottom of the lists.
      // Filled in by createStoveCard.
      if (window.createStove && groups.length) {
        const card = el('figure', { class: 'kitchen-stove', 'data-stove': '' });
        const caption = el('figcaption');
        caption.append('On the stove: ', el('span', { class: 'stove-dish' }));
        card.append(caption, el('canvas', { 'aria-hidden': 'true' }));
        nodes.push(card);
      }
      if (OCCASION && OCCASION.more === '#/kitchen') {
        const today = el('p', { class: 'kitchen-favorite' });
        today.append(el('span', { class: 'mono' }, 'Today'), document.createTextNode(`${OCCASION.name}: ${OCCASION.text || ''}`.replace(/: $/, '')));
        nodes.unshift(today);
      }
      if (data.favoriteFilling) {
        const favorite = el('p', { class: 'kitchen-favorite' });
        favorite.append(el('span', { class: 'mono' }, 'Favorite filling'), document.createTextNode(data.favoriteFilling));
        nodes.push(favorite);
      }
      kitchen.replaceChildren(...nodes);
    }
  }


  // The Chapters page, from the same LIFE.limbs that draw the timeline (newest first).
  function renderChapters() {
    const host = document.querySelector('[data-chapters]');
    if (!host) return;
    const life = window.LIFE || {};
    const section = (label, title) => {
      const sec = el('section', { class: 'work-sec' });
      const h2 = el('h2');
      h2.append(el('span', { class: 'sec-letter' }, label), document.createTextNode(` ${title}`));
      sec.append(h2);
      return sec;
    };
    const nodes = (life.limbs || [])
      .filter(l => l.page)
      .sort((a, b) => utc(b.start) - utc(a.start))
      .map(({ page }) => {
        const sec = section(page.label || '', page.title || '');
        if (page.when) sec.append(el('p', { class: 'when' }, page.when));
        if (page.text) sec.append(el('p', {}, page.text));
        if ((page.list || []).length) {
          const ul = el('ul', { class: 'entries timeline' });
          for (const [when, text] of page.list) {
            const li = el('li');
            li.append(el('span', { class: 'mono' }, when), document.createTextNode(` ${text}`));
            ul.append(li);
          }
          sec.append(ul);
        }
        if (page.url) sec.append(el('a',{href:page.url}, '查看项目 ↗'));
        return sec;
      });
    if ((life.awards || []).length) {
      const sec = section('Awards', 'Recognition');
      const ul = el('ul', { class: 'entries' });
      for (const award of life.awards) ul.append(el('li', {}, award));
      sec.append(ul);
      nodes.push(sec);
    }
    host.replaceChildren(...nodes);
  }


  // A local, selectable globe. No visitor counter or geolocation.
  function createVisitors(host) {
    const canvas = el('canvas',{class:'globe',tabindex:0,'aria-label':'用方向键旋转地球，或在城市列表里选择城市'});
    const stage = el('div',{class:'vis-stage'});
    const side = el('div',{class:'city-side'});
    const name = el('h2',{},SITE.weather.place);
    const buttons = el('div',{class:'city-list'});
    const home = el('a',{class:'city-home'},'带回首页 ↗');
    const fig = el('figure',{class:'vis-figure vis-body'});
    stage.append(canvas,el('p',{class:'mono'},'Drag to spin · 拖动旋转'));
    side.append(el('p',{class:'eyebrow'},'Pick a sky'), name, buttons, home);
    fig.append(stage,side);
    host.append(fig);
    const globe = window.createGlobe(canvas,{onPick:city=>{if(city)select(city,false)}});
    globe.setPlaces(SITE.cities);
    function select(city, turn=true) {
      name.textContent=city.place;
      home.href='?city='+encodeURIComponent(city.key)+'#/';
      globe.mark([city.key]);
      if(turn) globe.focus(city.lat,city.lon);
      for (const b of buttons.children) b.setAttribute('aria-pressed',String(b.textContent===city.key));
    }
    for (const city of SITE.cities) {
      const b=el('button',{type:'button'},city.place);
      b.onclick=()=>select(city);
      buttons.append(b);
    }
    globe.look(SITE.weather.lat,SITE.weather.lon);
    select(SITE.weather,false);
    return globe;
  }

  /* ───────── footer, theme ───────── */

  const ICONS = {
    github: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.44 9.8 8.21 11.39.6.11.82-.26.82-.58v-2.03c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.33-1.76-1.33-1.76-1.09-.74.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.5.99.11-.78.42-1.3.76-1.6-2.66-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.11-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.65 1.66.24 2.88.12 3.18.77.84 1.23 1.91 1.23 3.22 0 4.61-2.81 5.63-5.49 5.92.43.37.82 1.1.82 2.22v3.29c0 .32.22.7.83.58A12 12 0 0 0 24 12c0-6.63-5.37-12-12-12z"/></svg>',
    linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.45 20.45h-3.55v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.55V9h3.57v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z"/></svg>',
    x: '<span aria-hidden="true">𝕏</span>',
    email: pixelIcon([
      '##########',
      '##......##',
      '#.#....#.#',
      '#..#..#..#',
      '#...##...#',
      '#........#',
      '##########',
    ]),
    moon: pixelIcon([
      '..####..',
      '.##.....',
      '##......',
      '##......',
      '##......',
      '##.....#',
      '.##..##.',
      '..####..',
    ]),
    sun: pixelIcon([
      '....#....',
      '.#.....#.',
      '...###...',
      '..#####..',
      '#.#####.#',
      '..#####..',
      '...###...',
      '.#.....#.',
      '....#....',
    ]),
  };

  const darkQuery = matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => {
    const forced = document.documentElement.dataset.theme;
    return forced ? forced === 'dark' : darkQuery.matches;
  };
  const savedTheme = store.get('theme');
  if (savedTheme === 'light' || savedTheme === 'dark') document.documentElement.dataset.theme = savedTheme;

  function buildFooters() {
    const links = SITE.links || {};
    const items = [
      links.email && ['Email', `mailto:${links.email}`, ICONS.email],
      ['GitHub', `https://github.com/${USER}`, ICONS.github],
      links.linkedin && ['LinkedIn', links.linkedin, ICONS.linkedin],
      links.x && ['X', links.x, ICONS.x],
    ].filter(Boolean);
    const toggles = [];
    const paint = () => {
      const dark = isDark();
      for (const t of toggles) {
        t.innerHTML = `${dark ? ICONS.sun : ICONS.moon}<span>${dark ? 'light' : 'dark'}</span>`;
        t.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
      }
    };
    for (const footer of document.querySelectorAll('[data-social]')) {
      const nav = el('nav', { class: 'social', 'aria-label': 'Contact and profiles' });
      for (const [label, href, icon] of items) {
        const a = el('a', { href, 'aria-label': label, title: label });
        if (!href.startsWith('mailto:')) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
        a.innerHTML = icon;
        nav.append(a);
      }
      const stamp = el('span', { class: 'mono footer-stamp' }, SITE.updated ? `Updated ${SITE.updated}` : '');
      const toggle = el('button', { class: 'theme-toggle', type: 'button' });
      toggle.addEventListener('click', () => {
        const next = isDark() ? 'light' : 'dark';
        document.documentElement.dataset.theme = next;
        store.set('theme', next);
        paint();
      });
      toggles.push(toggle);
      footer.replaceChildren(nav, el('a',{class:'mono',href:'https://github.com/xinrui-z/xinrui-z.github.io'},'Design · Xinrui Zhou'), toggle);
    }
    darkQuery.addEventListener('change', paint);
    paint();
  }


  /* ───────── the little kitchen (stove.js) ─────────
   * Each time the Kitchen page opens, the little me cooks one dish from SITE.kitchen, picked at random
   * (never the same one twice running). On a festival with a dish (SITE.occasions), it cooks that. */
  function createStoveCard() {
    const card = document.querySelector('[data-stove]');
    if (!card || !window.createStove) return { setActive() {} };
    const stove = window.createStove(card.querySelector('canvas'), SITE.walker);
    const caption = card.querySelector('.stove-dish');
    const data = SITE.kitchen || {};
    // How each dish is made, from which list it is in and what it is called.
    const menu = [
      ...(data.dishes || []).map(d => [d, /soup|stew|broth/i.test(d) ? 'pot' : 'wok']),
      ...(data.pastries || []).map(d => [d, /loa(f|ves)|bread|cake|cookie/i.test(d) ? 'oven' : 'steamer']),
      ...(data.filled || []).map(d => [d, /wonton/i.test(d) ? 'wontons' : 'dumplings']),
    ];
    // ?cook=wok (or pot, steamer, oven, dumplings, wontons) previews one way of cooking.
    const asked = new URLSearchParams(location.search).get('cook');
    const preview = menu.find(([, how]) => how === asked);
    let shown = null, open = false;
    return {
      pick(item) {
        shown = menu.find(([d])=>d===item);
        caption.textContent=shown[0];
        stove.cook(shown[1]);
        card.scrollIntoView({block:'nearest'});
      },
      setActive(on) {
        if (on && !open && menu.length) {
          const festive = preview || (OCCASION && OCCASION.dish && menu.find(([d]) => d === OCCASION.dish));
          const choices = menu.length > 1 ? menu.filter(m => m !== shown) : menu;
          shown = festive || choices[Math.floor(Math.random() * choices.length)];
          caption.textContent = shown[0];
          stove.cook(shown[1]);
        }
        open = !!on;
        stove.setActive(on);
      },
    };
  }


  /* ───────── weather ─────────
   * The sky over the front page follows the weather where I am (SITE.weather), from Open-Meteo,
   * and the Now box says what it is. Fresh for 30 minutes; after that the last reading is still drawn
   * straight away (up to 3 hours old) while a new one loads, so a slow or failed request never leaves
   * the sky blank. ?weather=rain (etc.) previews a sky. */
  const WEATHER_TTL = 30 * 60 * 1000;
  const WEATHER_STALE = 3 * 60 * 60 * 1000;
  const SKY_PREVIEWS = {
    clear: 0, 'clear-night': 0, cloudy: 2, overcast: 3, fog: 45, drizzle: 53,
    rain: 63, 'heavy-rain': 65, snow: 73, 'heavy-snow': 75, storm: 95,
  };

  const weatherKey = ({ lat, lon }) => `weather:${lat},${lon}`;

  // The last reading kept, if it is young enough to draw: { now, fresh } or null.
  function keptWeather(cfg) {
    try {
      const kept = JSON.parse(store.get(weatherKey(cfg)));
      const age = Date.now() - kept.at;
      if (!Number.isFinite(kept.now.code) || !(age >= 0 && age < WEATHER_STALE)) return null;
      return { now: kept.now, fresh: age < WEATHER_TTL };
    } catch { return null; }
  }

  // Today's and tomorrow's daylight as [sunrise, sunset] pairs in epoch ms, so day and night can be
  // told by the clock rather than by a reading that may be hours old. Open-Meteo gives local times
  // ("2026-12-11T06:38") and the place's UTC offset; the visitor's own time zone plays no part.
  function daylight(data) {
    const d = data.daily || {};
    const offset = Number(data.utc_offset_seconds);
    if (!Array.isArray(d.sunrise) || !Array.isArray(d.sunset) || !Number.isFinite(offset)) return null;
    const at = local => Date.parse(`${local}Z`) - offset * 1000;
    const sun = d.sunrise.map((rise, i) => [at(rise), at(d.sunset[i])])
      .filter(([rise, set]) => Number.isFinite(rise) && Number.isFinite(set) && rise < set);
    return sun.length ? sun : null;
  }

  // Day or night right now: by the kept sunrise and sunset when there are any, else as reported.
  function isDayNow(now, t = Date.now()) {
    if (!Array.isArray(now.sun) || !now.sun.length) return now.isDay;
    return now.sun.some(([rise, set]) => t >= rise && t < set);
  }

  function fetchWeather(cfg) {
    const { lat, lon } = cfg;
    const key = weatherKey(cfg);
    const url = 'https://api.open-meteo.com/v1/forecast'
      + `?latitude=${lat}&longitude=${lon}&timezone=auto`
      + '&current=temperature_2m,weather_code,is_day,wind_speed_10m,wind_direction_10m'
      + '&daily=sunrise,sunset&forecast_days=2';
    return fetch(url, { signal: AbortSignal.timeout ? AbortSignal.timeout(10000) : undefined })
      .then(res => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then(data => {
        const c = data.current || {};
        if (!Number.isFinite(c.weather_code)) throw new Error('no weather code');
        const now = {
          code: c.weather_code, isDay: c.is_day !== 0, temp: c.temperature_2m,
          windSpeed: c.wind_speed_10m, windDir: c.wind_direction_10m,
          sun: daylight(data),
        };
        store.set(key, JSON.stringify({ at: Date.now(), now }));
        return now;
      });
  }

  // `tell`, if given, hears what it is like outside each time a reading is shown: { wet, night }.
  function createSky(tell) {
    const host = document.querySelector('[data-sky]');
    const cfg = SITE.weather;
    const list = document.querySelector('[data-now]');
    if (!host || !list || !window.createWeather || !cfg || !Number.isFinite(+cfg.lat) || !Number.isFinite(+cfg.lon)) {
      return { setActive() {} };
    }
    const sky = window.createWeather(host);
    const place = cfg.place || '';


    // A line in the Now box, so the rain has a caption, and a switch for anyone who'd rather not.
    const text = el('span', {}, `looking outside…`);
    const toggle = el('button', { class: 'wx-toggle', type: 'button', hidden: '' });
    const row = el('div');
    const dd = el('dd');
    const selector = el('select', {class:'scenes','aria-label':'选择天气场景'});
    for(const [key,label] of Object.entries({live:'Live',cloudy:'Clouds',rain:'Rain',snow:'Snow',fog:'Fog',storm:'Storm','clear-night':'Stars'}))
      selector.append(el('option',{value:key},label));
    const cityLink = el('a',{href:'#/visitors'},place);
    dd.append(cityLink,' · ',text, document.createElement('br'), selector, toggle, el('a',{class:'weather-source',href:'https://open-meteo.com/'},'Open-Meteo'));
    row.append(el('dt', {}, 'Weather'), dd);
    list.append(row);

    let enabled = store.get('weather') !== 'off';
    const paintToggle = () => {
      toggle.textContent = enabled ? 'hide' : 'show';
      toggle.setAttribute('aria-label', enabled ? 'Hide the weather drawn behind this page' : 'Show the weather behind this page');
    };
    toggle.addEventListener('click', () => {
      enabled = !enabled;
      store.set('weather', enabled ? 'on' : 'off');
      sky.setEnabled(enabled);
      paintToggle();
    });
    sky.setEnabled(enabled);
    paintToggle();

    // From just under the masthead (nothing falls on the name or the links) to just past the hero;
    // the last stretch dithers away above the timeline.
    const home = host.closest('.view');
    const hero = home.querySelector('.hero');
    const masthead = home.querySelector('.masthead');
    const fit = () => {
      if (home.hidden || !hero) return;
      const top = masthead ? Math.ceil(masthead.getBoundingClientRect().bottom + window.scrollY) : 0;
      const bottom = Math.ceil(hero.getBoundingClientRect().bottom + window.scrollY + 48);
      host.style.top = `${top}px`;
      host.style.height = `${Math.max(0, bottom - top)}px`;
    };
    const ro = new ResizeObserver(fit);
    for (const node of [hero, masthead]) if (node) ro.observe(node);

    const show = (now, note = '') => {
      const d = window.createWeather.describe(now.code);
      if (tell) tell({ wet: !!d && (d.rain > 0 || d.snow > 0), night: !isDayNow(now) });
      if (!d) { text.textContent = 'unavailable'; toggle.hidden = true; return; }
      const t = Number(now.temp);
      const temp = Number.isFinite(t) && now.temp !== null ? `${Math.round(t)}°C (${Math.round(t * 9 / 5 + 32)}°F), ` : '';
      text.textContent = `${temp}${d.text}${note}`;
      toggle.hidden = !sky.set({ ...now, isDay: isDayNow(now) });
    };

    selector.addEventListener('change',()=>{
      const next = new URL(location.href);
      if(selector.value==='live') next.searchParams.delete('weather');
      else next.searchParams.set('weather',selector.value);
      location.assign(next.href);
    });
    const preview = new URLSearchParams(location.search).get('weather');
    if (preview && Object.hasOwn(SKY_PREVIEWS, preview)) {
      if(![...selector.options].some(o=>o.value===preview)) selector.append(el('option',{value:preview},preview));
      selector.value=preview;
      show({ code: SKY_PREVIEWS[preview], isDay: !preview.endsWith('-night'), windSpeed: 15, windDir: 260 }, ' (preview)');
    } else {
      let fetching = false;
      let shown = false;
      const refresh = () => {
        if (fetching || document.hidden) return;
        // Draw what we have at once; only go to the network when it has gone stale.
        const kept = keptWeather(cfg);
        if (kept && (!shown || kept.fresh)) { show(kept.now); shown = true; }
        if (kept?.fresh) return;
        if (!shown) show({code:2,isDay:true,windSpeed:10}, ' (preview loading…)');
        fetching = true;
        fetchWeather(cfg)
          .then(now => { show(now); shown = true; }, () => {
            // Offline or slow: keep whatever sky is up; only drop the "looking outside…" if there is none.
            if (!shown) show({code:2,isDay:true,windSpeed:10}, ' (offline preview)');
          })
          .finally(() => { fetching = false; });
      };
      refresh();
      // Keep it current for anyone who leaves the tab open; the cache keeps this to one call per 30 minutes,
      // and a failed call is tried again on the next tick or as soon as the connection comes back.
      setInterval(refresh, 5 * 60 * 1000);
      document.addEventListener('visibilitychange', refresh);
      window.addEventListener('online', refresh);
    }

    return {
      setActive(on) {
        if (on) fit();
        sky.setActive(on);
      },
    };
  }


  /* ───────── wiring ───────── */

  buildMastheads();
  renderAvatar();
  renderNow();
  renderPersonalIndexes();
  renderChapters();
  buildFooters();

  const timeline = createTimeline(document.getElementById('timeline'), document.getElementById('lens'));
  const visitors = createVisitors(document.querySelector('[data-visitors]'));
  const stove = createStoveCard();

  const weather = createSky(state => timeline.weather(state));

  const TITLES = { '': SITE.name || 'Home' };
  for (const [key, label] of PAGES) TITLES[key] = `${label} · ${SITE.name}`;
  const views = [...document.querySelectorAll('[data-route]')];
  let first = true;
  function route() {
    const hash = location.hash;
    if (hash && hash !== '#' && !hash.startsWith('#/')) return; // in-page anchors such as the skip link
    let name = hash.replace(/^#\/?/, '').replace(/\/$/, '');
    if (!(name in TITLES)) name = '';
    for (const v of views) v.hidden = v.dataset.route !== name;
    for (const a of document.querySelectorAll('.site-nav a')) {
      if (a.dataset.page === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    }
    document.title = TITLES[name];
    if (name === '') timeline.show(); else timeline.reset();
    visitors.setActive(name === 'visitors');
    stove.setActive(name === 'kitchen');
    weather.setActive(name === '');
    if (!first) {
      window.scrollTo(0, 0);
      document.getElementById('content').focus({ preventScroll: true });
    }
    first = false;
  }
  window.addEventListener('hashchange', route);
  route();
  timeline.build(window.LIFE || {});
})();
