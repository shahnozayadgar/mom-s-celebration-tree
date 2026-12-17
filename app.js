/* Builds the tree from the list in #family, plays the first-launch entrance,
   keeps the balloons alive, and plays each person's message.
   Replay the entrance any time by opening index.html?intro */
(() => {
  const root = document.documentElement;
  try { main(); } catch (err) { root.classList.remove('intro'); throw err; }

  function main() {
    const NS = 'http://www.w3.org/2000/svg';
    const W = 760, H = 640, FORK = [380, 470], MOM_Y = 575;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const playIntro = root.classList.contains('intro');
    const GLYPH = (s) => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5c1-4.2 4-6 7.5-6s6.5 1.8 7.5 6"/></svg>`;
    const rng = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    const el = (tag, cls) => { const n = document.createElement(tag); if (cls) n.className = cls; return n; };

    /* ---------- people, read from the list ---------- */
    const branches = [...document.querySelectorAll('#family .branch')].map((b) => ({
      label: b.dataset.treeLabel || b.querySelector('h3').textContent.trim(),
      family: b.querySelector('h3').textContent.trim(),
      people: [...b.querySelectorAll('.person')],
    })).filter((b) => b.people.length);
    const people = branches.flatMap((b) => b.people.map((row) => ({
      row, family: b.family,
      name: row.querySelector('.person__name').textContent.trim(),
      rel: row.querySelector('.person__rel').textContent.trim(),
      video: row.dataset.video || '', photo: row.dataset.photo || '',
    })));
    if (!people.length) { root.classList.remove('intro'); return; }

    const face = (holder, photo, size) => {
      holder.innerHTML = GLYPH(size);
      if (!photo) return;
      const img = new Image();
      img.alt = '';
      img.addEventListener('load', () => holder.replaceChildren(img));
      img.src = photo;
    };
    people.forEach((p) => face(p.row.querySelector('.person__face'), p.photo, 26));

    /* ---------- the tree ---------- */
    const hero = document.querySelector('.hero');
    const tree = document.getElementById('tree');
    const view = el('div', 'tree__view'), zoom = el('div', 'tree__zoom');
    view.append(zoom); tree.append(view);
    const GAP = 0.6, slots = people.length - 1 + (branches.length - 1) * GAP;
    const A0 = 165, A1 = 15, stagger = people.length > 9;
    const at = (deg, r) => { const t = deg * Math.PI / 180; return [380 + 330 * r * Math.cos(t), 450 - 380 * r * Math.sin(t)]; };
    const pct = ([x, y]) => `left:${(x / W * 100).toFixed(2)}%;top:${(y / H * 100).toFixed(2)}%`;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('aria-hidden', 'true');
    const limbs = [], leaves = [], labels = [], nodes = [];
    const limb = (d, cls) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('pathLength', '1'); p.setAttribute('class', 'tree__limb ' + cls); svg.append(p); limbs.push(p); };
    const lr = rng(11), leafLayer = document.createElementNS(NS, 'g');
    const leaf = (x, y, tan, side) => {
      const g = document.createElementNS(NS, 'g'), p = document.createElementNS(NS, 'path');
      g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(tan * 180 / Math.PI + side * (38 + lr() * 28)).toFixed(1)}) scale(${(0.75 + lr() * 0.6).toFixed(2)})`);
      p.setAttribute('d', 'M0 0 C5 -8 17 -9 24 0 C17 9 5 8 0 0Z');
      p.setAttribute('class', 'tree__leaf tree__leaf--' + (1 + Math.floor(lr() * 3)));
      g.append(p); leafLayer.append(g); leaves.push(p);
    };
    const quad = (a, b, c, t) => { const u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1], Math.atan2(2 * u * (b[1] - a[1]) + 2 * t * (c[1] - b[1]), 2 * u * (b[0] - a[0]) + 2 * t * (c[0] - b[0]))]; };
    const cubic = (a, b, c, d, t) => { const u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1], Math.atan2(3 * u * u * (b[1] - a[1]) + 6 * u * t * (c[1] - b[1]) + 3 * t * t * (d[1] - c[1]), 3 * u * u * (b[0] - a[0]) + 6 * u * t * (c[0] - b[0]) + 3 * t * t * (d[0] - c[0]))]; };

    limb(`M380 ${MOM_Y - 40} L${FORK[0]} ${FORK[1]}`, 'tree__limb--trunk');
    let slot = 0, n = 0;
    branches.forEach((b) => {
      const angles = b.people.map(() => { const a = slots ? A0 - (A0 - A1) * (slot / slots) : 90; slot += 1; return a; });
      slot += GAP;
      const hub = at(angles.reduce((s, a) => s + a, 0) / angles.length, 0.56);
      const c1 = [FORK[0], FORK[1] - 70], c2 = [(hub[0] + FORK[0]) / 2, hub[1] + 70];
      limb(`M${FORK[0]} ${FORK[1]} C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${hub[0]} ${hub[1]}`, 'tree__limb--bough');
      [0.5, 0.68, 0.84, 0.95].forEach((t, k) => { const q = cubic(FORK, c1, c2, hub, t); leaf(q[0], q[1], q[2], k % 2 ? 1 : -1); });
      const tag = el('span', 'tree__label');
      tag.style.cssText = pct(hub); tag.textContent = b.label;
      if (Math.abs(hub[0] - 380) > 12) tag.classList.add(hub[0] < 380 ? 'tree__label--left' : 'tree__label--right');
      labels.push(tag);
      angles.forEach((a) => {
        const i = n++, p = people[i];
        const pos = at(a, stagger && i % 2 ? 0.76 : 1), mid = [hub[0], (hub[1] + pos[1]) / 2];
        limb(`M${hub[0]} ${hub[1]} Q${mid[0]} ${mid[1]} ${pos[0]} ${pos[1]}`, 'tree__limb--twig');
        [0.2, 0.34, 0.47, 0.6, 0.72].forEach((t, k) => { const q = quad(hub, mid, pos, t); leaf(q[0], q[1], q[2], (k + i) % 2 ? 1 : -1); });
        const btn = el('button', 'tree__node');
        btn.type = 'button'; btn.style.cssText = pct(pos);
        btn.setAttribute('aria-label', `Play the message from ${p.name}, ${p.family}`);
        const f = el('span', 'tree__face'); face(f, p.photo, 26);
        const nm = el('span', 'tree__name'); nm.textContent = p.name;
        btn.append(f, nm);
        btn.addEventListener('click', () => open(i));
        p.node = btn; nodes.push(btn);
      });
    });
    svg.append(leafLayer);
    const mom = el('div', 'tree__mom');
    mom.innerHTML = `<span class="tree__face">${GLYPH(40)}</span><span class="tree__name">Mom</span>`;
    face(mom.querySelector('.tree__face'), tree.dataset.momPhoto || '', 40);
    zoom.append(svg, ...labels, ...nodes, mom);

    /* ---------- zoom and pan: wheel or pinch to zoom, drag to move ---------- */
    {
      const MAXZ = 3, clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
      let s = 1, tx = 0, ty = 0;
      const bar = el('div', 'zoomer');
      bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Zoom');
      const mk = (label, text) => { const b = el('button', 'btn'); b.type = 'button'; b.setAttribute('aria-label', label); b.textContent = text; bar.append(b); return b; };
      const out = mk('Zoom out', '−'), reset = mk('Reset zoom', 'Reset'), inn = mk('Zoom in', '+');
      hero.append(bar);
      const apply = (ease) => {
        const w = tree.clientWidth, h = tree.clientHeight, mx = Math.min(w * 0.35, (s - 1) * w), my = Math.min(h * 0.35, (s - 1) * h);
        tx = clamp(tx, w * (1 - s) - mx, mx); ty = clamp(ty, h * (1 - s) - my, my);
        view.classList.toggle('is-easing', !!ease);
        view.style.transform = s === 1 ? '' : `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${s.toFixed(3)})`;
        hero.classList.toggle('is-zoomed', s > 1.02); tree.classList.toggle('is-close', s >= 1.7);
        out.disabled = reset.disabled = s <= 1; inn.disabled = s >= MAXZ;
      };
      const zoomAt = (px, py, ns, ease) => {
        ns = clamp(ns, 1, MAXZ);
        tx = px - (px - tx) * ns / s; ty = py - (py - ty) * ns / s; s = ns;
        if (s === 1) tx = ty = 0;
        apply(ease);
      };
      const busy = () => root.classList.contains('intro');
      hero.addEventListener('wheel', (e) => {
        if (busy()) return;
        e.preventDefault();
        const r = tree.getBoundingClientRect();
        zoomAt(e.clientX - r.left, e.clientY - r.top, s * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)));
      }, { passive: false });
      out.addEventListener('click', () => zoomAt(tree.clientWidth / 2, tree.clientHeight / 2, s / 1.5, true));
      inn.addEventListener('click', () => zoomAt(tree.clientWidth / 2, tree.clientHeight / 2, s * 1.5, true));
      reset.addEventListener('click', () => zoomAt(0, 0, 1, true));

      const pts = new Map();
      let dragged = false, moved = 0, startDist = 1, startS = 1;
      const spread = () => { const [a, b] = [...pts.values()]; return [Math.hypot(a.x - b.x, a.y - b.y) || 1, (a.x + b.x) / 2, (a.y + b.y) / 2]; };
      tree.addEventListener('pointerdown', (e) => {
        if (busy()) return;
        pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pts.size === 1) { dragged = false; moved = 0; }
        if (pts.size === 2) { startDist = spread()[0]; startS = s; }
      });
      tree.addEventListener('pointermove', (e) => {
        const p = pts.get(e.pointerId);
        if (!p) return;
        const dx = e.clientX - p.x, dy = e.clientY - p.y;
        p.x = e.clientX; p.y = e.clientY;
        if (pts.size === 2) {
          const [d, cx, cy] = spread(), r = tree.getBoundingClientRect();
          dragged = true;
          tx += dx / 2; ty += dy / 2;
          zoomAt(cx - r.left, cy - r.top, startS * d / startDist);
        } else if (s > 1) {
          moved += Math.abs(dx) + Math.abs(dy);
          if (moved < 6) return;
          if (!dragged) { dragged = true; tree.setPointerCapture(e.pointerId); tree.classList.add('is-dragging'); }
          tx += dx; ty += dy; apply();
        }
      });
      const lift = (e) => { pts.delete(e.pointerId); if (!pts.size) tree.classList.remove('is-dragging'); };
      tree.addEventListener('pointerup', lift); tree.addEventListener('pointercancel', lift);
      /* a drag must not open a video when the finger lifts over a face */
      tree.addEventListener('click', (e) => { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);
      addEventListener('resize', () => apply());
      apply();
    }

    /* ---------- balloons ---------- */
    const SPOTS = [[3, 38, 1, 1], [87, 5, 4, 0.95], [12, 8, 2, 0.9], [93, 36, 6, 1], [6, 70, 5, 0.8], [79, 74, 2, 0.7], [17, 76, 4, 0.7], [89, 70, 3, 0.85]];
    const sky = el('div', 'balloons');
    sky.setAttribute('aria-hidden', 'true');
    const balloons = SPOTS.map(([x, y, c, s], k) => {
      const b = el('div', 'balloon'), sway = el('div', 'balloon__sway'), bob = el('div', 'balloon__bob');
      b.style.cssText = `left:calc(${x}% - ${x > 50 ? 36 : 0}px);top:${y}%;color:var(--party-${c});--s:${s};--bob-delay:${(-k * 0.7).toFixed(1)}s`;
      bob.innerHTML = '<i class="balloon__body"></i><i class="balloon__knot"></i><svg viewBox="0 0 20 120"><path d="M10 0 C16 30 4 60 10 90 S12 112 9 120"/></svg>';
      sway.append(bob); b.append(sway); sky.append(b);
      return { el: b, sway, x: 0, y: 0, vx: 0, vy: 0, hx: 0, hy: 0 };
    });
    hero.prepend(sky);

    /* the cursor pushes nearby balloons away; they swing back on a spring */
    if (!reduce) {
      const R = 170, PUSH = 2600, K = 38, C = 5.5;
      let px = 0, py = 0, near = false, raf = 0, last = 0;
      const measure = () => balloons.forEach((b) => { b.hx = b.el.offsetLeft + b.el.offsetWidth / 2; b.hy = b.el.offsetTop + 44; });
      const frame = (now) => {
        const dt = Math.min(0.032, (now - last) / 1000 || 0.016); last = now;
        let moving = false;
        balloons.forEach((b) => {
          let ax = -K * b.x - C * b.vx, ay = -K * b.y - C * b.vy;
          if (near) {
            const dx = b.hx + b.x - px, dy = b.hy + b.y - py, d = Math.hypot(dx, dy) || 1;
            if (d < R) { const f = PUSH * (1 - d / R) ** 2; ax += f * dx / d; ay += f * dy / d; }
          }
          b.vx += ax * dt; b.vy += ay * dt; b.x += b.vx * dt; b.y += b.vy * dt;
          if (Math.abs(b.x) + Math.abs(b.y) + Math.abs(b.vx) + Math.abs(b.vy) > 0.05) moving = true;
          const lean = Math.max(-22, Math.min(22, b.x * 0.22 + b.vx * 0.02));
          b.el.style.transform = `translate3d(${b.x.toFixed(2)}px, ${b.y.toFixed(2)}px, 0) rotate(${lean.toFixed(2)}deg)`;
        });
        raf = moving || near ? requestAnimationFrame(frame) : 0;
      };
      const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
      const point = (e) => { const r = hero.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; };
      measure();
      addEventListener('resize', measure);
      hero.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; point(e); near = true; wake(); });
      hero.addEventListener('pointerleave', () => { near = false; });
      hero.addEventListener('pointerdown', (e) => {
        point(e);
        balloons.forEach((b) => {
          const dx = b.hx + b.x - px, dy = b.hy + b.y - py, d = Math.hypot(dx, dy) || 1;
          if (d < 220) { const kick = 520 * (1 - d / 220); b.vx += kick * dx / d; b.vy += kick * dy / d; }
        });
        wake();
      });
    }

    /* ---------- confetti: two poppers, once ---------- */
    let stopConfetti = () => {};
    function confetti() {
      const cv = el('canvas', 'confetti');
      cv.setAttribute('aria-hidden', 'true');
      hero.append(cv);
      const ctx = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1);
      const hw = hero.clientWidth, hh = hero.clientHeight;
      cv.width = hw * dpr; cv.height = hh * dpr; ctx.scale(dpr, dpr);
      const css = getComputedStyle(root), colours = [1, 2, 3, 4, 5, 6].map((i) => css.getPropertyValue('--party-' + i).trim());
      const tr = tree.getBoundingClientRect(), hr = hero.getBoundingClientRect(), r = rng(7);
      const oy = tr.top - hr.top + tr.height * 0.62, ox = [Math.max(12, tr.left - hr.left - 30), Math.min(hw - 12, tr.right - hr.left + 30)];
      const bits = Array.from({ length: 130 }, (_, k) => {
        const left = k % 2 === 0, ang = (left ? -100 + r() * 75 : -155 + r() * 75) * Math.PI / 180, sp = 420 + r() * 620;
        return { x: ox[left ? 0 : 1], y: oy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, shape: Math.floor(r() * 4), colour: colours[Math.floor(r() * 6)], rot: r() * 6.28, spin: (r() - 0.5) * 9, tumble: r() * 6.28, tumbleSpeed: 5 + r() * 9, flutter: r() * 6.28, life: 3.2 + r() * 1.2, size: 0.8 + r() * 0.6 };
      });
      let t0 = performance.now(), last = t0, raf = 0;
      const done = () => { cancelAnimationFrame(raf); cv.remove(); };
      const frame = (now) => {
        const t = (now - t0) / 1000, dt = Math.min(0.032, (now - last) / 1000); last = now;
        ctx.clearRect(0, 0, hw, hh);
        let alive = 0;
        for (const b of bits) {
          if (t > b.life) continue;
          alive++;
          b.vy += 820 * dt; b.vx *= 1 - 1.5 * dt; b.vy *= 1 - 1.1 * dt;
          b.flutter += 5 * dt; b.x += (b.vx + Math.sin(b.flutter) * 46) * dt; b.y += b.vy * dt;
          b.rot += b.spin * dt; b.tumble += b.tumbleSpeed * dt;
          ctx.save();
          ctx.globalAlpha = Math.min(1, (b.life - t) / 0.8);
          ctx.translate(b.x, b.y); ctx.rotate(b.rot); ctx.scale(b.size, b.size * Math.cos(b.tumble));
          ctx.fillStyle = b.colour;
          if (b.shape === 1) { ctx.beginPath(); ctx.arc(0, 0, 5, 0, 6.29); ctx.fill(); }
          else { const [w, h] = b.shape === 0 ? [10, 16] : b.shape === 2 ? [5, 26] : [12, 8]; ctx.fillRect(-w / 2, -h / 2, w, h); }
          ctx.restore();
        }
        if (alive) raf = requestAnimationFrame(frame); else done();
      };
      raf = requestAnimationFrame(frame);
      stopConfetti = done;
    }

    /* ---------- the first-launch entrance ---------- */
    if (playIntro) intro(); else root.classList.remove('intro');

    function intro() {
      try { localStorage.setItem('mbt-intro-seen', '1'); } catch (e) {}
      const OUT = 'cubic-bezier(0.16, 1, 0.3, 1)', anims = [], timers = [];
      const A = (node, frames, o) => { const a = node.animate(frames, { fill: 'both', easing: OUT, ...o }); anims.push(a); return a; };
      /* a spring (duration 0.65s, bounce 0.35) sampled over one second */
      const w0 = 2 * Math.PI / 0.65, z = 0.65, wd = w0 * Math.sqrt(1 - z * z);
      const pts = Array.from({ length: 41 }, (_, i) => { const t = i / 40; return (1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + (z * w0 / wd) * Math.sin(wd * t))).toFixed(4); });
      const SPRING = CSS.supports('transition-timing-function', 'linear(0, 1)') ? `linear(${pts.join(', ')})` : 'cubic-bezier(0.34, 1.56, 0.64, 1)';
      const h1 = hero.querySelector('h1'), lead = hero.querySelector('.lead');

      A(zoom, [{ transform: 'scale(2.4)' }, { transform: 'scale(1)' }], { duration: 4400, delay: 1000, easing: 'cubic-bezier(0.65, 0, 0.35, 1)' });
      A(mom, [{ opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1 }], { duration: 600 });
      limbs.forEach((p, i) => A(p, [{ strokeDashoffset: 1, opacity: 0 }, { opacity: 1, offset: 0.02 }, { strokeDashoffset: 0, opacity: 1 }], { duration: 900, delay: 900 + i * 110 }));
      const leafGap = Math.min(28, 1600 / leaves.length);
      leaves.forEach((p, i) => A(p, [{ opacity: 0, transform: 'scale(0.2)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 450, delay: 2200 + i * leafGap }));
      labels.forEach((t, i) => A(t, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 2900 + i * 180, easing: 'ease-out' }));
      const faceGap = Math.min(120, 1000 / nodes.length);
      nodes.forEach((b, i) => A(b, [{ opacity: 0, translate: '0 -14px', rotate: '-5deg', scale: 0.6 }, { opacity: 1, translate: '0 0', rotate: '0deg', scale: 1 }], { duration: 1000, delay: 3300 + i * faceGap, easing: SPRING }));
      A(h1, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 800, delay: 4900 });
      A(lead, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 800, delay: 5500 });
      balloons.forEach((b, i) => {
        A(b.sway, [{ translate: '0 900px' }, { translate: '0 0' }], { duration: 4600, delay: 900 + i * 230, easing: 'cubic-bezier(0.22, 0.8, 0.3, 1)' });
        A(b.sway, [-16, 14, -11, 9, -6, 0].map((d) => ({ rotate: d + 'deg' })), { duration: 6000, delay: 900 + i * 230, easing: 'ease-in-out' });
      });
      timers.push(setTimeout(confetti, 4900));

      let over = false;
      const end = (skipped) => {
        if (over) return; over = true;
        timers.forEach(clearTimeout);
        if (skipped) { anims.forEach((a) => a.finish()); stopConfetti(); }
        root.classList.remove('intro');
        anims.forEach((a) => a.cancel());
        removeEventListener('pointerdown', skip, true); removeEventListener('keydown', skip, true);
      };
      const skip = () => end(true);
      addEventListener('pointerdown', skip, true); addEventListener('keydown', skip, true);
      Promise.all(anims.map((a) => a.finished)).then(() => end(false), () => {});
    }

    /* ---------- the player ---------- */
    const dlg = document.getElementById('player'), video = document.getElementById('player-video');
    const empty = document.getElementById('player-empty');
    let current = 0;
    const stop = () => { video.pause(); video.removeAttribute('src'); video.load(); };
    const missing = () => { video.hidden = true; empty.hidden = false; };
    video.addEventListener('error', () => { if (video.getAttribute('src')) missing(); });
    function open(i) {
      current = (i + people.length) % people.length;
      const p = people[current];
      document.getElementById('player-name').textContent = p.name;
      document.getElementById('player-family').textContent = [p.rel, p.family].filter(Boolean).join(', ');
      document.getElementById('player-count').textContent = `Message ${current + 1} of ${people.length}`;
      stop();
      video.hidden = false; empty.hidden = true;
      if (!dlg.open) dlg.showModal();
      if (p.video) { video.poster = p.photo; video.src = p.video; video.play().catch(() => {}); } else missing();
      p.node.classList.add('is-seen');
    }
    people.forEach((p, i) => p.row.addEventListener('click', () => open(i)));
    dlg.querySelector('[data-close]').addEventListener('click', () => dlg.close());
    dlg.querySelector('[data-prev]').addEventListener('click', () => open(current - 1));
    dlg.querySelector('[data-next]').addEventListener('click', () => open(current + 1));
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => { stop(); people[current].node.focus(); });
  }
})();
