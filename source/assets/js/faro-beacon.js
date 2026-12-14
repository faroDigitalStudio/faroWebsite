/* A shared 12-second lighting cycle, with the original artwork always visible. */
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const epoch = performance.now();
  let pausedAt = document.hidden || reduced.matches ? epoch : null;
  let pausedDuration = 0;

  function syncClock() {
    const now = performance.now();
    const paused = document.hidden || reduced.matches;
    if (paused && pausedAt === null) pausedAt = now;
    else if (!paused && pausedAt !== null) {
      pausedDuration += now - pausedAt;
      pausedAt = null;
    }
  }
  function sceneTime(now = performance.now()) {
    return Math.max(0, ((pausedAt === null ? now : pausedAt) - epoch - pausedDuration) / 1000);
  }
  function cyclePhase(time) { return (time % 12) / 12; }
  function cycleLight(time) { return Math.sin(Math.PI * cyclePhase(time)) ** 2; }
  document.addEventListener('visibilitychange', syncClock);
  reduced.addEventListener('change', syncClock);

/* Original artwork remains visible; Canvas adds water and atmospheric light. */
(() => {
  'use strict';
  const canvas = document.querySelector('.faro-beacon');
  if (!canvas) return;
  const wrap = canvas.parentElement;
  const image = wrap.querySelector('.hero-base-img');
  const ctx = canvas.getContext('2d');
  if (!ctx || !image || !('ResizeObserver' in window) || !('IntersectionObserver' in window)) return;

  let visible = false;
  let frame = 0;
  let last = 0;
  let painted = false;
  let width = 0;
  let height = 0;
  const particles = Array.from({length: 20}, (_, i) => ({
    x: ((i * 73 + 19) % 997) / 997,
    y: ((i * 137 + 31) % 991) / 991
  }));
  // Cache a soft cone once. One composite avoids the bands of stacked low-alpha gradients.
  const beamTexture = document.createElement('canvas');
  beamTexture.width = 1024;
  beamTexture.height = 384;
  const textureContext = beamTexture.getContext('2d');
  if (!textureContext) return;
  const texture = textureContext.createImageData(beamTexture.width, beamTexture.height);
  for (let row = 0; row < beamTexture.height; row++) {
    const lateral = (row / (beamTexture.height - 1) - .5) * 2;
    for (let column = 0; column < beamTexture.width; column++) {
      const travel = column / (beamTexture.width - 1);
      const spread = .012 + travel * .98;
      const feather = Math.exp(-3.2 * (lateral / spread) ** 2);
      const falloff = (1 - travel) ** 1.25;
      const dither = ((column * 73 + row * 151) % 17) / 17 - .5;
      const offset = (row * beamTexture.width + column) * 4;
      texture.data[offset] = Math.round(255 - travel * 44);
      texture.data[offset + 1] = Math.round(217 - travel * 63);
      texture.data[offset + 2] = Math.round(155 - travel * 65);
      texture.data[offset + 3] = Math.max(0, Math.round(255 * feather * falloff + dither));
    }
  }
  textureContext.putImageData(texture, 0, 0);

  function ready() {
    return image.complete && image.naturalWidth > 0 && width > 0 && height > 0;
  }

  function resize() {
    width = image.clientWidth;
    height = image.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx.setTransform(canvas.width / Math.max(1, width), 0, 0, canvas.height / Math.max(1, height), 0, 0);
    painted = false;
    sync();
  }

  function water(time, illumination) {
    const sourceWidth = image.naturalWidth;
    const sourceHeight = image.naturalHeight;
    ctx.save();
    // The waterline stays below the rocky shore; only the ocean texture moves.
    ctx.beginPath();
    ctx.moveTo(0, height * .741);
    ctx.bezierCurveTo(width * .28, height * .741, width * .63, height * .754, width, height * .812);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.clip();
    ctx.globalAlpha = .93;
    const rows = 48;
    const start = .735;
    const step = (1 - start) / rows;
    for (let row = 0; row < rows; row++) {
      const y = start + row * step;
      const depth = (y - start) / (1 - start);
      const drift = Math.sin(time * .72 + row * .38) * width * (.0008 + depth * .0028);
      const lift = Math.sin(time * .62 + row * .47) * .0007 * depth;
      const sourceY = Math.max(0, Math.min(sourceHeight - 1, (y + lift) * sourceHeight));
      const sourceSlice = Math.min(step * sourceHeight + 1, sourceHeight - sourceY);
      ctx.drawImage(image, 0, sourceY, sourceWidth, sourceSlice,
        drift - 4, y * height, width + 8, step * height + 1);
    }
    ctx.globalAlpha = 1;
    // Broken, shallow highlights follow the moving surface instead of a floating image.
    for (let i = 0; i < 18; i++) {
      const depth = i / 18;
      const y = height * (.773 + depth * .174);
      const x = width * (.66 + Math.sin(i * 2.17 + time * .28) * (.05 + depth * .055));
      const radius = width * (.007 + depth * .023);
      const alpha = (.035 + illumination * .13) * (1 - depth * .65) * (.6 + .4 * Math.sin(time * .9 + i));
      ctx.save();
      ctx.translate(x, y + Math.sin(time * .8 + i) * height * .0015);
      ctx.scale(radius, Math.max(.6, height * .0012));
      const glint = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      glint.addColorStop(0, `rgba(246,194,124,${alpha})`);
      glint.addColorStop(1, 'rgba(246,194,124,0)');
      ctx.fillStyle = glint;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
    ctx.restore();
  }

  function beam(time, x, y) {
    // Follow the broad leftward beam already painted into the artwork.
    // A full rotation would conflict with that permanent light direction.
    const phase = cyclePhase(time);
    const illumination = cycleLight(time);
    const angle = Math.PI + .025 + Math.sin(phase * Math.PI * 2) * .075;
    const length = width * .95;
    const edge = width * (.215 + illumination * .025);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    const haze = ctx.createRadialGradient(x - width * .11, y, 0, x, y, width * .35);
    haze.addColorStop(0, `rgba(216,158,87,${.018 + illumination * .028})`);
    haze.addColorStop(1, 'rgba(216,158,87,0)');
    ctx.fillStyle = haze;
    ctx.fillRect(x - width * .48, y - width * .36, width * .85, width * .75);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = .14 + illumination * .18;
    ctx.drawImage(beamTexture, 0, -edge, length, edge * 2);
    ctx.globalAlpha = 1;
    particles.forEach(particle => {
      const travel = (particle.x + time * .009) % 1;
      const alpha = Math.sin(Math.PI * travel) * (.025 + illumination * .04);
      ctx.fillStyle = `rgba(255,221,170,${alpha})`;
      ctx.beginPath();
      ctx.arc(travel * length, (particle.y - .5) * edge * travel,
        Math.max(.4, width * .00055), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    const radius = width * (.035 + illumination * .012);
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, `rgba(255,234,194,${.12 + illumination * .16})`);
    glow.addColorStop(.2, `rgba(249,186,107,${.045 + illumination * .065})`);
    glow.addColorStop(1, 'rgba(219,155,78,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    ctx.restore();
    return .35 + .65 * illumination;
  }

  function draw(time) {
    if (!ready()) return;
    ctx.clearRect(0, 0, width, height);
    // Coordinates remain anchored to the original 1536 × 1024 artwork at every size.
    const x = width * 1252 / 1536;
    const y = height * 294 / 1024;
    const illumination = beam(time, x, y);
    water(time, illumination);
    painted = true;
  }

  function active() {
    return ready() && visible && !document.hidden && !reduced.matches;
  }

  function tick(now) {
    frame = 0;
    if (!active()) { sync(); return; }
    if (!last || now - last >= 1000 / 30 - .5) {
      last = now;
      draw(sceneTime(now));
    }
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    const enhanced = ready() && !reduced.matches;
    wrap.classList.toggle('beacon-running', active());
    if (enhanced && !painted) draw(sceneTime());
    if (active() && !frame) {
      last = 0;
      frame = requestAnimationFrame(tick);
    } else if (!active()) {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
      if (!enhanced) {
        ctx.clearRect(0, 0, width, height);
        painted = false;
      }
    }
  }

  new ResizeObserver(resize).observe(image);
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; sync(); }).observe(wrap);
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
  image.addEventListener('load', resize);
  resize();
})();

/* Visible glass surfaces share one light phase. Chart geometry updates only on scroll. */
(() => {
  const sections = [...document.querySelectorAll('[data-ambient]')];
  if (!sections.length || !('IntersectionObserver' in window)) return;

  const visible = new Set();
  let chartFrame = 0;
  let chartPrevious = 0;
  let lightFrame = 0;
  let lightPrevious = 0;

  function drawChart(now) {
    chartFrame = 0;
    if (document.hidden || reduced.matches) return;
    if (now - chartPrevious < 1000 / 30) {
      chartFrame = requestAnimationFrame(drawChart);
      return;
    }
    chartPrevious = now;
    visible.forEach(section => {
      if (section.dataset.ambient !== 'chart') return;
      const bounds = section.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1,
        (window.innerHeight * .8 - bounds.top) / (window.innerHeight * .6 + bounds.height * .55)
      ));
      section.style.setProperty('--chart-progress', progress.toFixed(3));
    });
  }

  function scheduleChart() {
    if (chartFrame || document.hidden || reduced.matches || ![...visible].some(section => section.dataset.ambient === 'chart')) return;
    chartFrame = requestAnimationFrame(drawChart);
  }

  function hasVisibleLight() {
    return [...visible].some(section => section.hasAttribute('data-beacon-light'));
  }

  function drawLight(now) {
    lightFrame = 0;
    if (document.hidden || reduced.matches || !hasVisibleLight()) return;
    if (!lightPrevious || now - lightPrevious >= 1000 / 30 - .5) {
      lightPrevious = now;
      const time = sceneTime(now);
      const phase = cyclePhase(time).toFixed(4);
      const light = cycleLight(time).toFixed(4);
      visible.forEach(section => {
        if (!section.hasAttribute('data-beacon-light')) return;
        section.style.setProperty('--beacon-phase', phase);
        section.style.setProperty('--beacon-light', light);
      });
    }
    lightFrame = requestAnimationFrame(drawLight);
  }

  function sync() {
    const active = !document.hidden && !reduced.matches;
    sections.forEach(section => {
      section.classList.toggle('motion-active', active && visible.has(section));
      if (reduced.matches) {
        if (section.dataset.ambient === 'chart') section.style.setProperty('--chart-progress', '1');
        if (section.hasAttribute('data-beacon-light')) section.style.setProperty('--beacon-light', '0');
      }
    });
    if (!active) {
      cancelAnimationFrame(chartFrame);
      chartFrame = 0;
      chartPrevious = 0;
    } else scheduleChart();
    if (active && hasVisibleLight()) {
      if (!lightFrame) lightFrame = requestAnimationFrame(drawLight);
    } else {
      cancelAnimationFrame(lightFrame);
      lightFrame = 0;
      lightPrevious = 0;
    }
  }

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    });
    sync();
  });
  sections.forEach(section => observer.observe(section));
  window.addEventListener('scroll', scheduleChart, { passive: true });
  window.addEventListener('resize', scheduleChart, { passive: true });
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
  sync();
})();

})();
