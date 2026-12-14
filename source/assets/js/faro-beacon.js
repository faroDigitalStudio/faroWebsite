(() => {
  "use strict";
  const canvas = document.querySelector('.faro-beacon');
  if (!canvas) return;
  const wrap = canvas.parentElement, image = wrap.querySelector('.hero-base-img');
  const ctx = canvas.getContext('2d');
  if (!ctx || !image || !('ResizeObserver' in window) || !('IntersectionObserver' in window)) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false, raf = 0, last = 0, elapsed = 0, w = 0, h = 0;
  const particles = Array.from({length: 34}, (_,i) => ({x: ((i*73+19)%997)/997, y: ((i*137+31)%991)/991, phase:i*2.399}));
  function resize() {
    w = image.clientWidth; h = image.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(1, Math.round(w*dpr)); canvas.height = Math.max(1, Math.round(h*dpr));
    ctx.setTransform(canvas.width/Math.max(1,w),0,0,canvas.height/Math.max(1,h),0,0);
  }
  function draw(t) {
    ctx.clearRect(0,0,w,h);
    if (!w || !h) return;
    // Lantern center measured in supplied 1536 x 1024 artwork.
    const x = w*1252/1536, y = h*294/1024;
    const phase = t*Math.PI*2/10, pulse = .5+.5*Math.sin(phase);
    const angle = Math.PI + .085*Math.sin(phase), length = w*.65;
    ctx.save(); ctx.translate(x,y); ctx.rotate(angle);
    // Feathered overlapping lobes follow the existing painted beam.
    for(let i=0;i<9;i++) {
      const spread = (.065+i*.009)*( .92+.16*pulse );
      const g = ctx.createLinearGradient(0,0,length,0);
      g.addColorStop(0,`rgba(255,201,132,${.035+.045*pulse})`);
      g.addColorStop(.25,`rgba(235,166,91,${.025+.045*pulse})`);
      g.addColorStop(1,'rgba(211,154,90,0)');
      ctx.fillStyle=g; ctx.beginPath(); ctx.moveTo(0,0);
      ctx.quadraticCurveTo(length*.48,-length*spread,length,-length*spread);
      ctx.lineTo(length,length*spread); ctx.quadraticCurveTo(length*.48,length*spread,0,0); ctx.fill();
    }
    for(const p of particles) {
      const u=(p.x+t*.009)%1, px=u*length, py=(p.y-.5)*px*.19;
      const a=Math.sin(Math.PI*u)*(.025+.06*pulse)*(.5+.5*Math.sin(t*.7+p.phase));
      ctx.fillStyle=`rgba(255,211,156,${a})`; ctx.beginPath(); ctx.arc(px,py,Math.max(.45,w*.0012),0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
    const r=w*.085, glow=ctx.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,`rgba(255,220,165,${.14+.36*pulse})`); glow.addColorStop(1,'rgba(255,185,100,0)');
    ctx.fillStyle=glow;ctx.fillRect(x-r,y-r,2*r,2*r);
    // Small, soft highlights in the existing illuminated water, not on the rocks.
    for(let i=0;i<12;i++) {
      const yy=h*(.755+i*.012), xx=w*(.65+.045*Math.sin(i*2.1+t*.6));
      const rx=w*(.018+.015*Math.sin(i*1.7)**2), ry=Math.max(.5,h*.002);
      ctx.save();ctx.translate(xx,yy);ctx.scale(rx,ry);
      const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,`rgba(239,184,115,${(.05+.14*pulse)*(.5+.5*Math.sin(t*1.2+i))})`);g.addColorStop(1,'rgba(239,184,115,0)');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
    }
  }
  function active(){return visible && !document.hidden && !reduced.matches && image.complete && image.naturalWidth>0;}
  function tick(now){raf=0;if(!active()){sync();return;}if(!last || now-last>=1000/30){elapsed+=last?Math.min((now-last)/1000,.1):0;last=now;draw(elapsed);}raf=requestAnimationFrame(tick);}
  function sync(){const run=active();wrap.classList.toggle('beacon-running',run);if(run && !raf){last=0;raf=requestAnimationFrame(tick);}else if(!run){cancelAnimationFrame(raf);raf=0;last=0;if(reduced.matches)ctx.clearRect(0,0,w,h);}}
  new ResizeObserver(()=>{resize();if(active())draw(elapsed);}).observe(image);
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();}).observe(wrap);
  document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);image.addEventListener('load',()=>{resize();sync();});resize();sync();
})();

/* Light on glass and a scroll-linked chart. No continuous scroll-render loop. */
(() => {
  'use strict';
  const sections = [...document.querySelectorAll('[data-ambient]')];
  if (!sections.length || !('IntersectionObserver' in window)) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const visible = new Set();
  let frame = 0;
  let previous = 0;

  function drawChart(now) {
    frame = 0;
    if (document.hidden || reduced.matches) return;
    if (now - previous < 1000 / 30) {
      frame = requestAnimationFrame(drawChart);
      return;
    }
    previous = now;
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
    if (frame || document.hidden || reduced.matches || ![...visible].some(section => section.dataset.ambient === 'chart')) return;
    frame = requestAnimationFrame(drawChart);
  }

  function sync() {
    const active = !document.hidden && !reduced.matches;
    sections.forEach(section => {
      section.classList.toggle('motion-active', active && visible.has(section));
      if (reduced.matches && section.dataset.ambient === 'chart') section.style.setProperty('--chart-progress', '1');
    });
    if (!active) {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
    } else scheduleChart();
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
