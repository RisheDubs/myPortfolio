(() => {
  'use strict';
  const d = document, root = d.documentElement;
  root.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = d) => el.querySelector(s), $$ = (s, el = d) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  $$('.yr').forEach((e) => { e.textContent = new Date().getFullYear(); });

  // ----- loader: a percent and a row of ticks, once per visit -----
  const loader = $('#loader');
  if (loader) {
    let seen = false; try { seen = sessionStorage.getItem('rb.seen') === '1'; sessionStorage.setItem('rb.seen', '1'); } catch {}
    if (seen || reduce) root.classList.add('no-loader');
    else {
      const ticks = $('#lticks'), pct = $('#lpct'), N = 64;
      ticks.innerHTML = '<i></i>'.repeat(N); const ts = [...ticks.children];
      const t0 = performance.now(), dur = 1100;
      const step = (t) => { const p = clamp((t - t0) / dur), e = 1 - (1 - p) ** 2.2; pct.textContent = Math.round(e * 100) + '%'; const n = Math.round(e * N); ts.forEach((x, i) => x.classList.toggle('on', i < n)); if (p < 1) requestAnimationFrame(step); else setTimeout(() => loader.classList.add('done'), 160); };
      requestAnimationFrame(step);
      setTimeout(() => loader.classList.add('done'), 2400); // safety net when frames are throttled
    }
  }

  // ----- reveal on scroll -----
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }, { rootMargin: '0px 0px -7% 0px', threshold: .06 });
    $$('.reveal').forEach((el, i) => { el.style.transitionDelay = (i % 4) * 60 + 'ms'; io.observe(el); });
  } else $$('.reveal').forEach((el) => el.classList.add('in'));

  // ----- stage: the hero turns into the poster as you scroll -----
  const stage = $('#stage'), name = $('#name');
  if (stage) {
    const fit = () => { // make the name span the screen edge to edge
      const s = name.firstElementChild; name.style.fontSize = ''; const w = s.offsetWidth;
      const pad = clamp(innerWidth * .044, 20, 60), want = innerWidth - pad * 2 - 56;
      if (w > 0) name.style.fontSize = (parseFloat(getComputedStyle(name).fontSize) * want / w).toFixed(2) + 'px';
    };
    const pinned = () => getComputedStyle(stage.firstElementChild).position === 'sticky';
    const onScroll = () => {
      if (!pinned()) { stage.classList.add('late'); return; }
      const p = clamp((scrollY - stage.offsetTop) / Math.max(1, stage.offsetHeight - innerHeight));
      stage.style.setProperty('--p', p.toFixed(4));
      stage.style.setProperty('--a', (1 - smooth(p, .04, .22)).toFixed(4));
      stage.style.setProperty('--k', smooth(p, .16, .46).toFixed(4));
      stage.style.setProperty('--b', smooth(p, .4, .8).toFixed(4));
      stage.classList.toggle('late', p > .3);
    };
    const refit = () => { fit(); onScroll(); };
    addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', refit);
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(refit); refit();
  }

  // ----- blue field: slow drifting light -----
  const field = $('#field');
  if (field) {
    const cx = field.getContext('2d'); let W = 0, H = 0, vis = false, raf = 0;
    const blobs = Array.from({ length: 7 }, (_, i) => ({ x: Math.random(), y: Math.random(), r: .25 + Math.random() * .35, s: .05 + Math.random() * .08, p: Math.random() * 6.28, c: i % 3 }));
    const ACCENT = 'rgba(47,128,73,';
    const size = () => { W = field.width = Math.max(1, field.clientWidth >> 2); H = field.height = Math.max(1, field.clientHeight >> 2); };
    const draw = (t) => { raf = 0; const T = t / 1000; cx.fillStyle = '#EEE9DF'; cx.fillRect(0, 0, W, H);
      for (const b of blobs) { const x = (b.x + .18 * Math.sin(T * b.s + b.p)) * W, y = (b.y + .2 * Math.cos(T * b.s * 1.3 + b.p)) * H, r = b.r * Math.max(W, H); const g = cx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, ACCENT + (b.c ? '.08)' : '.15)')); g.addColorStop(1, ACCENT + '0)'); cx.fillStyle = g; cx.fillRect(0, 0, W, H); }
      if (vis && !reduce) raf = requestAnimationFrame(draw); };
    size(); draw(0); addEventListener('resize', () => { size(); draw(performance.now()); });
    new IntersectionObserver((es) => { vis = es[0].isIntersecting; if (vis && !raf && !reduce) raf = requestAnimationFrame(draw); }).observe(field);
  }

  // ----- wall: clock in the corner and static on the screens that are not finished -----
  const hudT = $('#hudtime'), hudD = $('#huddate');
  if (hudT) {
    const t0 = Date.now(), z = (n) => String(n).padStart(2, '0');
    const now = new Date(); hudD.textContent = `[ ${z(now.getDate())} / ${z(now.getMonth() + 1)} / ${String(now.getFullYear()).slice(2)} ]`;
    setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); hudT.textContent = `[ ${z(Math.floor(s / 3600))}:${z(Math.floor(s / 60) % 60)}:${z(s % 60)} ]`; }, 1000);
  }
  const noise = $$('.scr.noise canvas');
  if (noise.length) {
    const paint = (c) => { const x = c.getContext('2d'), im = x.createImageData(c.width, c.height), a = im.data; for (let i = 0; i < a.length; i += 4) { const t = Math.random(); a[i] = 27 + 211 * t; a[i + 1] = 26 + 207 * t; a[i + 2] = 24 + 199 * t; a[i + 3] = 255; } x.putImageData(im, 0, 0); };
    noise.forEach(paint);
    if (!reduce) { const seen = new Set(); const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target))); noise.forEach((c) => io.observe(c)); setInterval(() => { if (!d.hidden) seen.forEach(paint); }, 90); }
  }

  // ----- game gallery -----
  const shot = $('#shot'), cap = $('#shotcap'), thumbs = $$('.thumbs button');
  thumbs.forEach((b) => b.addEventListener('click', () => {
    if (b.classList.contains('on')) return;
    thumbs.forEach((t) => t.classList.toggle('on', t === b));
    const pre = new Image(); pre.src = b.dataset.src; shot.classList.add('sw');
    const wait = new Promise((r) => { pre.onload = pre.onerror = r; });
    Promise.all([wait, new Promise((r) => setTimeout(r, reduce ? 0 : 220))]).then(() => { shot.src = b.dataset.src; shot.alt = b.dataset.alt; cap.textContent = b.dataset.cap; shot.classList.remove('sw'); });
  }));

  // ----- copy buttons -----
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    const t = b.textContent;
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; } catch { b.textContent = 'Press Ctrl+C'; }
    setTimeout(() => { b.textContent = t; }, 1600);
  }));
})();
