// Matcha Strawberry e-Portfolio — small, dependency-free interactions
(function () {
  const root = document.documentElement;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  };

  // ---- light / dark ----
  const themeBtn = document.getElementById('themeBtn');
  const savedTheme = store.get('theme');
  if (savedTheme) root.setAttribute('data-theme', savedTheme);
  themeBtn && themeBtn.addEventListener('click', () => {
    const isDark = root.getAttribute('data-theme') === 'dark' ||
      (!root.getAttribute('data-theme') && matchMedia('(prefers-color-scheme: dark)').matches);
    const next = isDark ? 'light' : 'dark';
    root.setAttribute('data-theme', next); store.set('theme', next);
    dispatchEvent(new Event('themechange'));
  });

  // ---- motion (live background) on/off ----
  const motionBtn = document.getElementById('motionBtn');
  function applyMotion(m) {
    if (m === 'off') root.setAttribute('data-motion', 'off'); else root.removeAttribute('data-motion');
    if (motionBtn) {
      motionBtn.setAttribute('aria-pressed', m === 'off' ? 'true' : 'false');
      motionBtn.title = m === 'off' ? 'Play background animation' : 'Pause background animation';
      motionBtn.setAttribute('aria-label', motionBtn.title);
      motionBtn.querySelector('.ic-pause').style.display = m === 'off' ? 'none' : '';
      motionBtn.querySelector('.ic-play').style.display = m === 'off' ? '' : 'none';
    }
    dispatchEvent(new Event('motionchange'));
  }
  applyMotion(store.get('motion') || 'on');
  motionBtn && motionBtn.addEventListener('click', () => {
    const next = root.getAttribute('data-motion') === 'off' ? 'on' : 'off';
    store.set('motion', next); applyMotion(next);
  });

  // ---- rotating headline words (typing effect) ----
  const rot = document.querySelector('.rotator');
  if (rot && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const words = rot.dataset.words.split('|');
    let wi = 0, ci = words[0].length, del = true;
    const tick = () => {
      if (root.getAttribute('data-motion') === 'off') { rot.textContent = words[wi]; return setTimeout(tick, 1000); }
      const w = words[wi];
      if (del) { ci--; if (ci <= 0) { del = false; wi = (wi + 1) % words.length; } }
      else { ci++; if (ci >= words[wi].length) { del = true; rot.textContent = words[wi]; return setTimeout(tick, 2200); } }
      rot.textContent = (del ? w : words[wi]).slice(0, Math.max(0, ci)) || '​';
      setTimeout(tick, del ? 45 : 85);
    };
    setTimeout(tick, 2600);
  }

  // ---- mobile menu ----
  const menuBtn = document.getElementById('menuBtn');
  const mobileMenu = document.getElementById('mobileMenu');
  menuBtn && menuBtn.addEventListener('click', () => {
    const open = mobileMenu.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open);
  });
  mobileMenu && mobileMenu.addEventListener('click', e => {
    if (e.target.closest('a')) { mobileMenu.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }
  });

  // ---- career tabs ----
  const tabs = Array.from(document.querySelectorAll('[role="tab"][aria-controls]'));
  function selectTab(tab) {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => selectTab(t));
    t.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
        selectTab(n); n.focus();
      }
    });
  });

  // ---- scroll progress, active nav link, back-to-top ----
  const progress = document.querySelector('.progress');
  const toTop = document.querySelector('.to-top');
  const links = Array.from(document.querySelectorAll('.nav__links a')).filter(a => (a.getAttribute('href') || '').startsWith('#'));
  const sections = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  function onScroll() {
    const h = document.documentElement;
    const pct = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
    if (progress) progress.style.width = (pct * 100).toFixed(2) + '%';
    if (toTop) toTop.classList.toggle('show', h.scrollTop > 700);
    let current = null;
    sections.forEach(s => { if (s.getBoundingClientRect().top < 140) current = s.id; });
    links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + current));
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---- reveal + skill meters ----
  const fillMeters = el => el.querySelectorAll('.meter__now').forEach(m => { m.style.width = m.dataset.now + '%'; });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add('in'); fillMeters(en.target); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('.reveal, .meters').forEach(el => io.observe(el));
  } else {
    document.querySelectorAll('.reveal').forEach(el => el.classList.add('in'));
    document.querySelectorAll('.meters').forEach(fillMeters);
  }
  document.querySelectorAll('.meter__need').forEach(n => { n.style.left = 'calc(' + n.dataset.need + '% - 1px)'; });

  // ---- lightbox for evidence photos ----
  const lb = document.getElementById('lightbox');
  const lbImg = lb && lb.querySelector('img');
  const lbCap = lb && lb.querySelector('p');
  document.querySelectorAll('.shot button').forEach(b => {
    b.addEventListener('click', () => {
      const img = b.querySelector('img');
      lbImg.src = img.src; lbImg.alt = img.alt;
      lbCap.textContent = b.closest('figure').querySelector('figcaption b').textContent;
      lb.classList.add('open'); lb.querySelector('button').focus();
    });
  });
  function closeLb() { lb && lb.classList.remove('open'); }
  lb && lb.addEventListener('click', e => { if (e.target === lb || e.target.closest('.lightbox__close')) closeLb(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') closeLb(); });

  const yr = document.getElementById('year');
  if (yr) yr.textContent = new Date().getFullYear();
})();

// open the brief checklist when a link points to it
(function () {
  const brief = document.getElementById('brief');
  if (!brief) return;
  const openIt = () => { if (location.hash === '#brief') brief.open = true; };
  document.querySelectorAll('a[href="#brief"]').forEach(a => a.addEventListener('click', () => { brief.open = true; }));
  addEventListener('hashchange', openIt); openIt();
})();

// achievement pop-ups around the portrait: each badge cycles through its items
(function () {
  const badges = Array.from(document.querySelectorAll('[data-rotate]'));
  if (!badges.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const root = document.documentElement;
  badges.forEach((badge, i) => {
    const items = Array.from(badge.querySelectorAll('.b'));
    if (items.length < 2) return;
    let k = 0, hover = false;
    badge.addEventListener('mouseenter', () => { hover = true; });
    badge.addEventListener('mouseleave', () => { hover = false; });
    const next = () => {
      if (hover || document.hidden || root.getAttribute('data-motion') === 'off') return;
      badge.classList.add('swap');
      setTimeout(() => {
        items[k].classList.remove('on');
        k = (k + 1) % items.length;
        items[k].classList.add('on');
        badge.classList.remove('swap');
      }, 350);
    };
    setTimeout(() => setInterval(next, 4200), 1200 + i * 1400);
  });
})();

// ---- evidence: category tabs, cards with multiple photos, and the evidence popup ----
(function () {
  const grid = document.getElementById('evgrid');
  const modal = document.getElementById('evm');
  if (!grid || !modal) return;
  const CATS = { cert: ['🎓', 'Certificates & results'], comp: ['🏆', 'Competitions'], lead: ['🌱', 'Leadership & activities'], proj: ['🛠️', 'Projects'], exp: ['💼', 'Experience'], career: ['🔎', 'Career research'] };
  const GAPS = { G1: 'Front-end & UI design', G2: 'Back-end & APIs', G3: 'Programming', G4: 'Databases & SQL', G5: 'Networking', G6: 'Secure coding', G7: 'Authentication & access', G8: 'Security testing tools', G9: 'Git, testing & automation', G10: 'IoT device security', G11: 'Industry experience', G12: 'AI tools & AI security', G13: 'Communication & leadership', G14: 'Security certification' };
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const gapLabel = g => g + ' · ' + (GAPS[g] || '');

  // media helpers: photos, video files (.mp4 .webm .mov) and YouTube links can all go in data-img
  const isVid = src => /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(src);
  const ytId = src => { const m = src.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/))([\w-]{11})/); return m ? m[1] : null; };
  const kindOf = src => ytId(src) || isVid(src) ? 'video' : 'photo';
  const thumbHTML = (src, alt, lazy) => {
    const y = ytId(src);
    if (y) return `<img src="https://i.ytimg.com/vi/${y}/hqdefault.jpg" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ''}><span class="ev__play" aria-hidden="true">▶</span>`;
    if (isVid(src)) return `<video src="${esc(src)}#t=0.5" muted playsinline preload="metadata" aria-label="${esc(alt)}"></video><span class="ev__play" aria-hidden="true">▶</span>`;
    return `<img src="${esc(src)}" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ''}>`;
  };
  const countLabel = list => {
    const v = list.filter(x => kindOf(x) === 'video').length, p = list.length - v, out = [];
    if (v) out.push(`🎬 ${v} video${v > 1 ? 's' : ''}`);
    if (p) out.push(`📷 ${p} photo${p > 1 ? 's' : ''}`);
    return out.join(' · ');
  };

  const data = Array.from(grid.querySelectorAll('.ev')).map((c, i) => {
    const d = { el: c, id: c.id, i, cat: c.dataset.cat, year: c.dataset.year || '',
      imgs: (c.dataset.img || '').split(',').map(x => x.trim()).filter(Boolean),
      link: c.dataset.link || '', linkLabel: c.dataset.linkLabel || 'Open',
      title: c.querySelector('h4').textContent, sub: (c.querySelector('p:not(.ev__why)') || {}).textContent || '',
      why: (c.querySelector('.ev__why') || {}).textContent || '', gaps: (c.dataset.gap || '').split(/[\s,]+/).filter(g => GAPS[g]) };
    const body = c.innerHTML;
    c.innerHTML = `<div class="ev__thumb"></div>
      <div class="ev__body">${d.year ? `<span class="ev__year">${esc(d.year)}</span>` : ''}${body}<button type="button" class="ev__btn">View evidence →</button></div>`;
    paint(d);
    c.querySelector('.ev__btn').addEventListener('click', () => open(d));
    c.querySelector('.ev__thumb').addEventListener('click', () => open(d));
    c.querySelector('.ev__thumb').style.cursor = 'pointer';
    return d;
  });

  // card thumbnail + badge (redrawn if a file turns out to be missing)
  function paint(d) {
    const cat = CATS[d.cat] || ['📁', 'Evidence'];
    const n = d.imgs.length;
    const badge = n ? countLabel(d.imgs) : d.link ? '🔗 Online' : '⏳ Coming soon';
    const thumb = n ? thumbHTML(d.imgs[0], d.title, true) : `<span class="ev__ph"><em>${cat[0]}</em></span>`;
    d.el.querySelector('.ev__thumb').innerHTML = `${thumb}<span class="ev__badge">${badge}</span>`;
  }

  // files listed in data-img but not uploaded yet are skipped quietly, so nothing shows as broken
  const probe = src => new Promise(ok => {
    if (ytId(src)) return ok(true);
    if (isVid(src)) {
      const v = document.createElement('video');
      v.preload = 'metadata'; v.muted = true;
      v.onloadedmetadata = () => { ok(true); v.removeAttribute('src'); v.load(); };
      v.onerror = () => ok(false);
      v.src = src;
    } else {
      const im = new Image();
      im.onload = () => ok(true); im.onerror = () => ok(false);
      im.src = src;
    }
  });
  data.forEach(d => {
    if (!d.imgs.length) return;
    Promise.all(d.imgs.map(probe)).then(res => {
      if (res.every(Boolean)) return;
      d.imgs = d.imgs.filter((_, i) => res[i]);
      paint(d);
      if (cur === d && !modal.hidden) show(d);
    });
  });

  // tabs
  const tabs = Array.from(document.querySelectorAll('.evtab'));
  let tab = tabs.length ? tabs[0].dataset.tab : 'cert';
  tabs.forEach(b => b.insertAdjacentHTML('beforeend', `<small>${data.filter(d => d.cat === b.dataset.tab).length}</small>`));
  function setTab(t) {
    tab = t;
    tabs.forEach(b => { const on = b.dataset.tab === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    data.forEach(d => { d.el.hidden = d.cat !== t; });
  }
  tabs.forEach((b, k) => {
    b.addEventListener('click', () => setTab(b.dataset.tab));
    b.addEventListener('keydown', e => {
      const m = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!m) return;
      const nb = tabs[(k + m + tabs.length) % tabs.length]; nb.focus(); setTab(nb.dataset.tab);
    });
  });
  setTab(tab);

  // popup
  const $ = id => document.getElementById(id);
  const stage = $('evm-stage');
  let cur = null, photo = 0, lastFocus = null;
  const inTab = () => data.filter(d => d.cat === (cur ? cur.cat : tab));
  const fullHref = src => { const y = ytId(src); return y ? 'https://www.youtube.com/watch?v=' + y : src; };
  function showPhoto(k) {
    const n = cur.imgs.length;
    stage.classList.remove('zoom');
    if (!n) {
      const cat = CATS[cur.cat] || ['📁', ''];
      stage.innerHTML = `<span class="ev__ph"><em>${cat[0]}</em>${cur.link ? 'This evidence is an online source. Use the button to open it.' : 'The photo for this evidence will be uploaded soon.'}</span>`;
    } else {
      photo = (k + n) % n;
      const src = cur.imgs[photo], y = ytId(src);
      if (y) stage.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${y}?rel=0" title="${esc(cur.title)}, video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe>`;
      else if (isVid(src)) stage.innerHTML = `<video src="${esc(src)}" controls playsinline preload="metadata" aria-label="${esc(cur.title)}, video"></video>`;
      else stage.innerHTML = `<img src="${esc(src)}" alt="${esc(cur.title)}, photo ${photo + 1} of ${n}">`;
    }
    const kind = n ? (kindOf(cur.imgs[photo]) === 'video' ? 'Video' : 'Photo') : '';
    $('evm-count').textContent = n > 1 ? `${kind} ${photo + 1} of ${n}` : (kind === 'Video' ? 'Video' : '');
    modal.querySelectorAll('[data-photo]').forEach(b => { b.hidden = n < 2; });
    $('evm-thumbs').querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === photo));
  }
  function show(d) {
    cur = d; photo = 0;
    const cat = CATS[d.cat] || ['📁', 'Evidence'];
    $('evm-thumbs').innerHTML = d.imgs.length > 1 ? d.imgs.map((src, i) => `<button type="button" data-thumb="${i}" aria-label="${kindOf(src) === 'video' ? 'Video' : 'Photo'} ${i + 1}">${thumbHTML(src, '', false)}</button>`).join('') : '';
    showPhoto(0);
    $('evm-meta').innerHTML = `<span class="tag tag--accent">${cat[0]} ${esc(cat[1])}</span>${d.year ? `<span class="tag">${esc(d.year)}</span>` : ''}`;
    $('evm-title').textContent = d.title;
    $('evm-sub').textContent = d.sub;
    $('evm-why').textContent = d.why;
    $('evm-sup').innerHTML = d.gaps.map(g => `<a href="#gap-${g}" data-close>${esc(gapLabel(g))}</a>`).join('');
    $('evm-gaps').hidden = !d.gaps.length;
    let act = '';
    if (d.link) act += `<a class="btn btn--solid" href="${esc(d.link)}" target="_blank" rel="noopener">${esc(d.linkLabel)} ↗</a>`;
    if (d.imgs.length) act += `<a class="btn btn--ghost" href="${esc(fullHref(d.imgs[0]))}" target="_blank" rel="noopener" data-full>Open full size ↗</a>`;
    $('evm-act').innerHTML = act;
    const list = inTab();
    $('evm-pos').innerHTML = `<span class="evm__cat">${esc(cat[1])} · </span>${list.indexOf(d) + 1} of ${list.length}`;
  }
  function open(d) {
    if (d.cat !== tab) setTab(d.cat);
    lastFocus = document.activeElement;
    modal.hidden = false; document.documentElement.style.overflow = 'hidden';
    show(d); modal.querySelector('.evm__x').focus();
  }
  function close() {
    if (modal.hidden) return;
    modal.hidden = true; document.documentElement.style.overflow = '';
    stage.innerHTML = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  function step(n) { const list = inTab(); show(list[(list.indexOf(cur) + n + list.length) % list.length]); }
  function stepPhoto(n) {
    if (!cur || cur.imgs.length < 2) return;
    showPhoto(photo + n);
    const full = modal.querySelector('[data-full]'); if (full) full.href = fullHref(cur.imgs[photo]);
  }

  // 📎 chips and any other "#ev-…" link on the page open the popup instead of jumping
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#ev-"]'); if (!a) return;
    const d = data.find(x => '#' + x.id === a.getAttribute('href')); if (!d) return;
    e.preventDefault(); open(d);
  });
  modal.addEventListener('click', e => {
    if (e.target === modal || e.target.closest('[data-close]')) { close(); return; }
    const s = e.target.closest('[data-step]'); if (s) { step(+s.dataset.step); return; }
    const ph = e.target.closest('[data-photo]'); if (ph) { stepPhoto(+ph.dataset.photo); return; }
    const th = e.target.closest('[data-thumb]'); if (th) { stepPhoto(+th.dataset.thumb - photo); return; }
    if (e.target.closest('.evm__stage img')) stage.classList.toggle('zoom');
  });
  addEventListener('keydown', e => {
    if (modal.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') cur.imgs.length > 1 && photo < cur.imgs.length - 1 ? stepPhoto(1) : step(1);
    else if (e.key === 'ArrowLeft') cur.imgs.length > 1 && photo > 0 ? stepPhoto(-1) : step(-1);
    else if (e.key === 'Tab') {
      const f = Array.from(modal.querySelectorAll('button, a[href]')).filter(x => x.offsetParent);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  let sx = null;
  stage.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50 && !stage.classList.contains('zoom')) stepPhoto(dx < 0 ? 1 : -1); sx = null; });

  // a link like …/#ev-mpi opens that evidence straight away
  const fromHash = () => { const d = data.find(x => '#' + x.id === location.hash); if (d) open(d); };
  fromHash();
  addEventListener('hashchange', fromHash);
})();
