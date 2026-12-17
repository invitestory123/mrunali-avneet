(() => {
  'use strict';

  const config = window.INVITATION_CONFIG;
  if (!config) {
    console.error('INVITATION_CONFIG must load before app.js');
    return;
  }

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  function bindObject(obj, prefix = '') {
    if (!obj || typeof obj !== 'object') return;
    Object.entries(obj).forEach(([key, value]) => {
      const path = prefix ? `${prefix}.${key}` : key;
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        bindObject(value, path);
      } else if (typeof value === 'string') {
        $$(`[data-bind="${path}"]`).forEach((el) => {
          el.textContent = value;
        });
      }
    });
  }

  function applyTheme() {
    if (!config.theme) return;
    const rootStyle = document.documentElement.style;
    Object.entries(config.theme).forEach(([key, value]) => {
      if (typeof value === 'string') {
        rootStyle.setProperty(`--${key}`, value);
      }
    });
  }

  function formatDisplayName(fullName) {
    const parts = String(fullName || '').trim().split(/\s+/);
    if (!parts[0]) return '';
    return parts.length > 1 ? `${parts[0]} <span>${parts.slice(1).join(' ')}</span>` : parts[0];
  }

  function firstWord(fullName) {
    return String(fullName || '').trim().split(/\s+/)[0] || '';
  }

  function hydrateContent() {
    applyTheme();
    bindObject(config.copy, 'copy');
    bindObject(config.couple, 'couple');
    bindObject(config.wedding, 'wedding');
    bindObject(config.venue, 'venue');
    bindObject(config.dressCode, 'dressCode');
    bindObject(config.rsvp, 'rsvp');
    bindObject(config.enzo, 'enzo');
    bindObject(config.families, 'families');

    const brideEl = $('#brideName');
    const groomEl = $('#groomName');
    if (brideEl) brideEl.innerHTML = formatDisplayName(config.couple.bride.name);
    if (groomEl) groomEl.innerHTML = formatDisplayName(config.couple.groom.name);

    const coupleInline = `${firstWord(config.couple.groom.name)} <span>&amp;</span> ${firstWord(config.couple.bride.name)}`;
    const welcomeSig = $('#welcomeSignature');
    const closingNames = $('#closingNames');
    if (welcomeSig) welcomeSig.innerHTML = coupleInline;
    if (closingNames) closingNames.innerHTML = coupleInline;

    const closingDetails = $('#closingDetails');
    if (closingDetails) {
      closingDetails.textContent = `${config.wedding.date} · ${config.wedding.day} · ${config.wedding.time}`;
    }

    const mapLink = $('#mapLink');
    if (mapLink && config.venue?.mapUrl) {
      mapLink.href = config.venue.mapUrl;
    }

    const videoSource = $('#introVideoSource');
    const introVideo = $('#introVideo');
    if (videoSource && config.media?.introVideo) {
      videoSource.src = config.media.introVideo;
      if (introVideo) introVideo.load();
    }
    if (introVideo && config.media?.introPoster) {
      introVideo.poster = config.media.introPoster;
    }

    const bgMusic = $('#backgroundMusic');
    if (bgMusic && config.media?.music) {
      bgMusic.src = config.media.music;
    }

    const enzoPhoto = $('#enzoPhoto');
    if (enzoPhoto && config.media?.enzo?.src) {
      enzoPhoto.src = config.media.enzo.src;
      enzoPhoto.alt = config.media.enzo.alt || 'Enzo';
    }

    if (config.site?.title) {
      document.title = config.site.title;
    }
  }

  let isMusicPlaying = false;

  function updateMusicUI() {
    const label = $('#musicLabel');
    if (label) {
      label.textContent = isMusicPlaying ? 'Playing' : 'Music';
    }
  }

  function startMusic() {
    const audio = $('#backgroundMusic');
    const toggle = $('#musicToggle');
    if (!audio || !audio.src) return;
    audio.volume = 0.45;
    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          isMusicPlaying = true;
          toggle?.classList.add('is-playing');
          updateMusicUI();
        })
        .catch(() => {
          isMusicPlaying = false;
          toggle?.classList.remove('is-playing');
          updateMusicUI();
        });
    }
  }

  function initMusicToggle() {
    const audio = $('#backgroundMusic');
    const toggle = $('#musicToggle');
    if (!audio || !toggle) return;

    toggle.addEventListener('click', () => {
      if (isMusicPlaying) {
        audio.pause();
        isMusicPlaying = false;
        toggle.classList.remove('is-playing');
      } else {
        audio
          .play()
          .then(() => {
            isMusicPlaying = true;
            toggle.classList.add('is-playing');
          })
          .catch(() => {});
      }
      updateMusicUI();
      toggle.setAttribute('aria-label', isMusicPlaying ? 'Pause background music' : 'Play background music');
    });
  }

  function initHeroOpening() {
    const hero = $('#hero');
    const introVideo = $('#introVideo');
    const body = document.body;
    if (!hero) return;

    if ('scrollRestoration' in history) {
      history.scrollRestoration = 'manual';
    }

    const keepAtTop = () => {
      if (body.classList.contains('intro-locked')) {
        window.scrollTo(0, 0);
      }
    };
    keepAtTop();
    window.addEventListener('load', keepAtTop);
    window.addEventListener('pageshow', keepAtTop);

    const openingLabel = $('.opening-label', hero);
    if (openingLabel) {
      openingLabel.textContent = 'Tap to open invitation';
    }

    function openHero() {
      if (hero.classList.contains('is-open')) return;
      hero.classList.remove('is-closed');
      hero.classList.add('is-open');
      body.classList.remove('intro-locked');
      hero.removeAttribute('role');
      hero.removeAttribute('tabindex');
      hero.removeAttribute('aria-label');

      if (introVideo) {
        introVideo.currentTime = 0;
        const p = introVideo.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
      startMusic();
    }

    hero.addEventListener('click', openHero);
    hero.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openHero();
      }
    });
  }

  function launchPetalShower() {
    const container = document.createElement('div');
    container.className = 'petal-shower';
    document.body.appendChild(container);

    const count = 50;
    const petals = [];
    const width = window.innerWidth;
    const height = window.innerHeight;
    const colors = config.theme?.petalColors || [
      'linear-gradient(135deg, #C9414F, #8C1620)',
      'linear-gradient(135deg, #E8B4B4, #A51520)',
      'linear-gradient(135deg, #E3C08A, #C9A35F)',
      'linear-gradient(135deg, #6F0B17, #3A070C)',
      'linear-gradient(135deg, #D9B36A, #C9A35F)',
    ];

    for (let i = 0; i < count; i++) {
      const el = document.createElement('i');
      const size = 8 + Math.random() * 14;
      el.style.width = `${size}px`;
      el.style.height = `${size * 0.6}px`;
      el.style.borderRadius = '50% 0 50% 50%';
      el.style.background = colors[Math.floor(Math.random() * colors.length)];
      el.style.opacity = '0';
      container.appendChild(el);

      petals.push({
        el,
        x: Math.random() * width,
        y: -(Math.random() * height * 0.3 + 30),
        vx: (Math.random() - 0.5) * 1.6,
        vy: 1.2 + Math.random() * 2.5,
        rot: Math.random() * 360,
        rotV: (Math.random() - 0.5) * 4,
        sway: Math.random() * Math.PI * 2,
        swayAmp: 0.4 + Math.random() * 0.8,
        opacity: 0,
        fadeIn: true,
      });
    }

    let elapsed = 0;
    const duration = 4800;

    function tick() {
      elapsed += 16;
      const progress = elapsed / duration;
      petals.forEach((p) => {
        if (p.fadeIn) {
          p.opacity = Math.min(p.opacity + 0.06, 0.9);
          if (p.opacity >= 0.9) p.fadeIn = false;
        }
        if (progress > 0.7) {
          p.opacity -= 0.015;
        }
        p.sway += 0.03;
        p.x += p.vx + Math.sin(p.sway) * p.swayAmp + Math.sin(elapsed * 0.001 + p.sway) * 0.3;
        p.y += p.vy;
        p.rot += p.rotV;
        p.el.style.transform = `translate(${p.x}px, ${p.y}px) rotate(${p.rot}deg)`;
        p.el.style.opacity = String(Math.max(0, p.opacity));
      });

      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        container.remove();
      }
    }

    requestAnimationFrame(tick);
  }

  function initScratchCard() {
    const canvas = $('#scratchCanvas');
    const wrap = $('#scratchCard');
    if (!canvas || !wrap) return;

    const ctx = canvas.getContext('2d');
    let isDrawing = false;
    let isRevealed = false;
    let lastPoint = null;
    let maskAlpha = null;

    function loadMaskAlpha() {
      maskAlpha = null;
      const maskImg = new Image();
      const w = canvas.width;
      const h = canvas.height;
      maskImg.onload = () => {
        if (!w || !h || canvas.width !== w || canvas.height !== h) return;
        const off = document.createElement('canvas');
        off.width = w;
        off.height = h;
        const offCtx = off.getContext('2d');
        offCtx.drawImage(maskImg, 0, 0, w, h);
        maskAlpha = offCtx.getImageData(0, 0, w, h).data;
      };
      maskImg.src = 'assets/images/scratch-window.png';
    }

    function paintFoil(w, h) {
      const foil = config.theme?.scratchFoil || ['#5C0F16', '#8C1620', '#C9A35F', '#8C1620', '#4A0B10'];
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, foil[0]);
      grad.addColorStop(0.3, foil[1]);
      grad.addColorStop(0.5, foil[2]);
      grad.addColorStop(0.7, foil[3]);
      grad.addColorStop(1, foil[4]);

      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 160; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        const r = Math.random() * 2 + 0.3;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 248, 232, ${Math.random() * 0.5 + 0.12})`;
        ctx.fill();
      }

      ctx.save();
      const fontSize = Math.max(9, Math.min(w * 0.024, 15));
      ctx.font = `600 ${fontSize}px "Cormorant Infant", Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 246, 230, 0.92)';
      ctx.shadowColor = 'rgba(40, 5, 10, 0.45)';
      ctx.shadowBlur = 4;
      ctx.fillText('✦ SCRATCH TO REVEAL ✦', w / 2, h / 2);
      ctx.restore();
    }

    function sizeCanvas() {
      const rect = wrap.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paintFoil(rect.width, rect.height);
      loadMaskAlpha();
    }

    function getPoint(e) {
      const rect = canvas.getBoundingClientRect();
      const pt = e.touches ? e.touches[0] : e;
      return {
        x: pt.clientX - rect.left,
        y: pt.clientY - rect.top,
      };
    }

    function scratchAt(pt) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 52;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (lastPoint) {
        ctx.beginPath();
        ctx.moveTo(lastPoint.x, lastPoint.y);
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      lastPoint = pt;
    }

    function revealDate() {
      if (isRevealed) return;
      isRevealed = true;
      canvas.style.opacity = '0';
      canvas.style.transform = 'scale(1.03)';
      canvas.style.pointerEvents = 'none';
      wrap.classList.add('is-revealed');

      const note = $('#scratchNote');
      if (note) note.style.opacity = '0.75';

      const heading = $('#scratchHeading');
      if (heading) heading.textContent = 'Save the Date';

      document.dispatchEvent(new CustomEvent('invitation:date-revealed'));
      setTimeout(launchPetalShower, 300);
      canvas.setAttribute('aria-hidden', 'true');
    }

    function checkProgress() {
      if (isRevealed) return;
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const mask = maskAlpha && maskAlpha.length === data.length ? maskAlpha : null;
      let cleared = 0;
      let total = 0;
      for (let i = 3; i < data.length; i += 16) {
        if (mask && mask[i] < 128) continue;
        total++;
        if (data[i] === 0) cleared++;
      }
      const ratio = total ? cleared / total : 0;
      if (ratio > 0.42) revealDate();
    }

    canvas.addEventListener('mousedown', (e) => {
      isDrawing = true;
      scratchAt(getPoint(e));
    });
    canvas.addEventListener('mousemove', (e) => {
      if (isDrawing) scratchAt(getPoint(e));
    });
    canvas.addEventListener('mouseup', () => {
      isDrawing = false;
      lastPoint = null;
      checkProgress();
    });
    canvas.addEventListener('mouseleave', () => {
      lastPoint = null;
      if (isDrawing) {
        isDrawing = false;
        checkProgress();
      }
    });

    canvas.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        isDrawing = true;
        scratchAt(getPoint(e));
      },
      { passive: false }
    );
    canvas.addEventListener(
      'touchmove',
      (e) => {
        e.preventDefault();
        if (isDrawing) scratchAt(getPoint(e));
      },
      { passive: false }
    );
    canvas.addEventListener('touchend', () => {
      isDrawing = false;
      lastPoint = null;
      checkProgress();
    });

    canvas.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && !isRevealed) {
        e.preventDefault();
        revealDate();
      }
    });

    sizeCanvas();
    if (window.ResizeObserver) {
      new ResizeObserver(() => {
        if (!isRevealed) sizeCanvas();
      }).observe(wrap);
    }
  }

  function initGallery() {
    const slidesWrap = $('#gallerySlides');
    const dotsWrap = $('#galleryDots');
    const frame = $('#galleryFrame');
    const items = config.media?.gallery;
    if (!slidesWrap || !items || !items.length) return;

    let current = 0;
    let timer;

    items.forEach((item, idx) => {
      const fig = document.createElement('figure');
      fig.className = `gallery-slide${idx === 0 ? ' is-active' : ''}`;

      const img = document.createElement('img');
      img.src = item.src;
      img.alt = item.alt || '';
      img.loading = idx === 0 ? 'eager' : 'lazy';

      const cap = document.createElement('figcaption');
      cap.textContent = item.caption || '';

      fig.appendChild(img);
      fig.appendChild(cap);
      slidesWrap.appendChild(fig);
    });

    if (dotsWrap) {
      items.forEach((_, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('aria-label', `Gallery image ${idx + 1}`);
        if (idx === 0) btn.classList.add('is-active');
        btn.addEventListener('click', () => goTo(idx));
        dotsWrap.appendChild(btn);
      });
    }

    function goTo(index) {
      const slides = $$('.gallery-slide', slidesWrap);
      const dots = dotsWrap ? $$('button', dotsWrap) : [];
      slides.forEach((s, i) => s.classList.toggle('is-active', i === index));
      dots.forEach((d, i) => d.classList.toggle('is-active', i === index));
      current = index;
      resetTimer();
    }

    function next() {
      goTo((current + 1) % items.length);
    }

    function prev() {
      goTo((current - 1 + items.length) % items.length);
    }

    function resetTimer() {
      clearInterval(timer);
      if (items.length > 1) {
        timer = setInterval(next, 5200);
      }
    }

    if (frame && items.length > 1) {
      let startX = 0;
      let startY = 0;
      let tracking = false;

      frame.addEventListener(
        'touchstart',
        (e) => {
          startX = e.touches[0].clientX;
          startY = e.touches[0].clientY;
          tracking = true;
        },
        { passive: true }
      );

      frame.addEventListener(
        'touchend',
        (e) => {
          if (!tracking) return;
          tracking = false;
          const dx = e.changedTouches[0].clientX - startX;
          const dy = e.changedTouches[0].clientY - startY;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
            if (dx < 0) next();
            else prev();
          }
        },
        { passive: true }
      );

      frame.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        const rect = frame.getBoundingClientRect();
        if (e.clientX - rect.left > rect.width / 2) next();
        else prev();
      });
    }

    resetTimer();
  }

  function initCountdown() {
    const daysEl = $('#countdownDays');
    const hoursEl = $('#countdownHours');
    const minsEl = $('#countdownMinutes');
    const secsEl = $('#countdownSeconds');
    if (!daysEl || !config.wedding?.isoDate) return;

    const targetTime = new Date(config.wedding.isoDate).getTime();

    function update() {
      const diff = Math.max(0, targetTime - Date.now());
      const days = Math.floor(diff / 86400000);
      const hours = Math.floor((diff % 86400000) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);

      daysEl.textContent = String(days).padStart(2, '0');
      hoursEl.textContent = String(hours).padStart(2, '0');
      minsEl.textContent = String(mins).padStart(2, '0');
      secsEl.textContent = String(secs).padStart(2, '0');
    }

    update();
    setInterval(update, 1000);
  }

  function initProgramTimeline() {
    const timeline = $('#programTimeline');
    const items = config.program;
    if (!timeline || !items || !items.length) return;

    items.forEach((item) => {
      const article = document.createElement('article');
      const time = document.createElement('time');
      time.textContent = item.time;

      const content = document.createElement('div');
      const title = document.createElement('h3');
      title.textContent = item.title;
      content.appendChild(title);

      if (item.note) {
        const note = document.createElement('p');
        note.textContent = item.note;
        content.appendChild(note);
      }

      article.appendChild(time);
      article.appendChild(content);
      timeline.appendChild(article);
    });
  }

  const EVENT_ICONS = {
    mehndi:
      '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M24 6c4.5 6.5 7 12.2 7 17.5a7 7 0 0 1-14 0C17 18.2 19.5 12.5 24 6Z"/><path d="M24 14v17"/><path d="M12 24c2.8 4 6.8 6.5 12 6.5S33.2 28 36 24"/><path d="M16 38c3 2 5.7 3 8 3s5-1 8-3"/><circle cx="24" cy="40" r="1.5" fill="currentColor"/></svg>',
    sangeet:
      '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M18 35V14l18-4v21"/><circle cx="14" cy="36" r="4"/><circle cx="32" cy="32" r="4"/><path d="M18 20l18-4"/></svg>',
    rings:
      '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="19" cy="29" r="10"/><circle cx="29" cy="29" r="10"/><path d="M29 15.5l-3-3.5 3-3 3 3z"/></svg>',
    anandkaraj:
      '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="M10 38h28"/><path d="M14 38V23c0-6 4.5-10 10-13 5.5 3 10 7 10 13v15"/><path d="M24 6v4"/><circle cx="24" cy="23" r="4.5"/><path d="M19.5 38v-5.5a4.5 4.5 0 0 1 9 0V38"/></svg>',
    barat:
      '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="M9 39h30"/><path d="M13 39V22l11-9 11 9v17"/><path d="M20 39v-9a4 4 0 0 1 8 0v9"/><path d="M24 7v4"/><circle cx="24" cy="6" r="1.5"/></svg>',
    cocktail:
      '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 11h24l-12 14v13"/><path d="M17 38h14"/><path d="M16 16h16"/><path d="M31 11l4-5"/></svg>',
    valima:
      '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="M14 21a10 10 0 0 1 20 0"/><path d="M10 37h28"/><path d="M14 37V21M34 37V21"/><path d="M20 37v-8a4 4 0 0 1 8 0v8"/><path d="M24 8v3"/></svg>',
  };

  const CALENDAR_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15.5" rx="1.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';

  function coupleShortTitle() {
    return `${firstWord(config.couple.groom.name)} & ${firstWord(config.couple.bride.name)}`;
  }

  function buildEventData(ev) {
    const start = new Date(ev.start);
    const end = new Date(ev.end);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
    const descLines = [`${ev.name} of ${coupleShortTitle()} Wedding`, ev.location];
    if (ev.mapLink) descLines.push(`Map: ${ev.mapLink}`);
    return {
      uid: `${ev.name.toLowerCase().replace(/\W+/g, '-')}-${start.getTime()}@wedding.invitestory`,
      title: `${ev.name} · ${coupleShortTitle()}`,
      start,
      end,
      location: ev.location,
      description: descLines.join('\n'),
    };
  }

  const pad2 = (n) => String(n).padStart(2, '0');

  function formatUtcStamp(date) {
    return (
      date.getUTCFullYear() +
      pad2(date.getUTCMonth() + 1) +
      pad2(date.getUTCDate()) +
      'T' +
      pad2(date.getUTCHours()) +
      pad2(date.getUTCMinutes()) +
      pad2(date.getUTCSeconds()) +
      'Z'
    );
  }

  function googleCalUrl(evData) {
    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: evData.title,
      dates: `${formatUtcStamp(evData.start)}/${formatUtcStamp(evData.end)}`,
      details: evData.description,
      location: evData.location,
    });
    return `https://calendar.google.com/calendar/render?${params.toString().replace(/\+/g, '%20')}`;
  }

  function outlookCalUrl(evData) {
    const params = new URLSearchParams({
      path: '/calendar/action/compose',
      rru: 'addevent',
      subject: evData.title,
      startdt: evData.start.toISOString(),
      enddt: evData.end.toISOString(),
      body: evData.description,
      location: evData.location,
    });
    return `https://outlook.live.com/calendar/0/deeplink/compose?${params.toString().replace(/\+/g, '%20')}`;
  }

  function escapeIcsText(str) {
    return String(str).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,');
  }

  function foldIcsLine(line) {
    const out = [];
    while (line.length > 73) {
      out.push(line.slice(0, 73));
      line = ' ' + line.slice(73);
    }
    out.push(line);
    return out.join('\r\n');
  }

  function createIcsContent(events) {
    const nowStamp = formatUtcStamp(new Date());
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//InviteStory//Wedding Invitation//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
    ];
    events.forEach((ev) => {
      lines.push(
        'BEGIN:VEVENT',
        `UID:${ev.uid}`,
        `DTSTAMP:${nowStamp}`,
        `DTSTART:${formatUtcStamp(ev.start)}`,
        `DTEND:${formatUtcStamp(ev.end)}`,
        `SUMMARY:${escapeIcsText(ev.title)}`,
        `LOCATION:${escapeIcsText(ev.location)}`,
        `DESCRIPTION:${escapeIcsText(ev.description)}`,
        'BEGIN:VALARM',
        'TRIGGER:-PT2H',
        'ACTION:DISPLAY',
        'DESCRIPTION:Wedding Celebration Reminder',
        'END:VALARM',
        'END:VEVENT'
      );
    });
    lines.push('END:VCALENDAR');
    return lines.map(foldIcsLine).join('\r\n') + '\r\n';
  }

  function downloadIcs(events, filename) {
    const blob = new Blob([createIcsContent(events)], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  let activeCalMenu = null;
  let cleanupCalMenu = null;

  function closeCalMenu() {
    if (cleanupCalMenu) cleanupCalMenu();
    if (activeCalMenu) activeCalMenu.remove();
    activeCalMenu = null;
    cleanupCalMenu = null;
  }

  function openCalMenu(anchor, ev) {
    closeCalMenu();
    const evData = buildEventData(ev);
    if (!evData) return;

    const menu = document.createElement('div');
    menu.className = 'cal-menu';
    menu.setAttribute('role', 'dialog');
    menu.setAttribute('aria-label', `Add ${ev.name} to calendar`);

    const title = document.createElement('div');
    title.className = 'cal-menu-title';
    title.textContent = `Add ${ev.name} to calendar`;
    menu.appendChild(title);

    const makeExternalLink = (label, href) => {
      const a = document.createElement('a');
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.setAttribute('role', 'menuitem');
      a.textContent = label;
      a.addEventListener('click', closeCalMenu);
      return a;
    };

    const icsBtn = document.createElement('button');
    icsBtn.type = 'button';
    icsBtn.setAttribute('role', 'menuitem');
    icsBtn.textContent = 'Apple / Outlook app (.ics)';
    icsBtn.addEventListener('click', () => {
      downloadIcs([evData], `${ev.name.toLowerCase().replace(/\W+/g, '-')}.ics`);
      closeCalMenu();
    });

    menu.appendChild(makeExternalLink('Google Calendar', googleCalUrl(evData)));
    menu.appendChild(icsBtn);
    menu.appendChild(makeExternalLink('Outlook Web', outlookCalUrl(evData)));

    document.body.appendChild(menu);

    const rect = anchor.getBoundingClientRect();
    const menuW = menu.offsetWidth;
    const menuH = menu.offsetHeight;
    let left = rect.left + rect.width / 2 - menuW / 2;
    left = Math.max(8, Math.min(left, document.documentElement.clientWidth - menuW - 8));
    let top = rect.bottom + 10;
    if (top + menuH > window.innerHeight - 8 && rect.top - menuH - 10 > 8) {
      top = rect.top - menuH - 10;
    }

    menu.style.left = `${left + window.scrollX}px`;
    menu.style.top = `${top + window.scrollY}px`;

    const onOutside = (e) => {
      if (!menu.contains(e.target) && !anchor.contains(e.target)) {
        closeCalMenu();
      }
    };
    const onEscape = (e) => {
      if (e.key === 'Escape') {
        closeCalMenu();
        anchor.focus();
      }
    };

    document.addEventListener('pointerdown', onOutside);
    document.addEventListener('keydown', onEscape);
    activeCalMenu = menu;
    cleanupCalMenu = () => {
      document.removeEventListener('pointerdown', onOutside);
      document.removeEventListener('keydown', onEscape);
    };

    const firstFocus = $('a, button', menu);
    if (firstFocus) firstFocus.focus({ preventScroll: true });
  }

  function initCalendarControls() {
    $$('[data-cal-icon]').forEach((btn) => {
      btn.insertAdjacentHTML('afterbegin', `<span class="cal-ico" aria-hidden="true">${CALENDAR_SVG}</span>`);
    });

    const events = config.preWeddingEvents || [];
    const mainEvent =
      events.find((ev) => ev.name === config.wedding?.calendarEvent) || events[0];

    if (mainEvent) {
      const saveBtn = $('#saveDateBtn');
      if (saveBtn) {
        saveBtn.addEventListener('click', () => openCalMenu(saveBtn, mainEvent));
      }

      document.addEventListener('invitation:date-revealed', () => {
        if (saveBtn) saveBtn.hidden = false;
        const dateReveal = $('.date-reveal');
        if (dateReveal) {
          dateReveal.classList.add('is-actionable');
          dateReveal.setAttribute('role', 'button');
          dateReveal.setAttribute('tabindex', '0');
          dateReveal.setAttribute('aria-label', `Add ${mainEvent.name} to your calendar`);
          dateReveal.addEventListener('click', () => openCalMenu(dateReveal, mainEvent));
          dateReveal.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openCalMenu(dateReveal, mainEvent);
            }
          });
        }
      });
    }

    const addAllBtn = $('#addAllCal');
    if (addAllBtn) {
      addAllBtn.addEventListener('click', () => {
        const list = events.map(buildEventData).filter(Boolean);
        if (list.length) {
          downloadIcs(list, 'wedding-celebrations.ics');
        }
      });
    }
  }

  function initEventsGrid() {
    const container = $('#preWeddingEvents');
    const events = config.preWeddingEvents;
    if (!container || !events || !events.length) return;

    events.forEach((ev) => {
      const card = document.createElement('article');
      const theme = ev.theme || {};
      if (theme.bg) card.style.background = theme.bg;
      if (theme.text) card.style.color = theme.text;
      card.style.setProperty('--event-accent', theme.accent || '');
      card.style.setProperty('--event-meta', theme.meta || theme.accent || '');
      card.style.setProperty('--event-on-accent', theme.onAccent || theme.text || '');
      card.style.setProperty('--event-border', theme.border || theme.meta || '');
      card.style.setProperty('--event-btn', theme.button || '');
      card.style.setProperty('--event-icon', theme.icon || '');

      const iconSvg = ev.icon && EVENT_ICONS[ev.icon];
      if (iconSvg) {
        const iconSpan = document.createElement('span');
        iconSpan.className = 'event-icon';
        iconSpan.setAttribute('aria-hidden', 'true');
        iconSpan.innerHTML = iconSvg;
        card.appendChild(iconSpan);
      }

      const heading = document.createElement('h3');
      heading.textContent = ev.name;
      card.appendChild(heading);

      const evData = buildEventData(ev);
      const dateStr = `${ev.date} · ${ev.time}`;
      if (evData) {
        const dateBtn = document.createElement('button');
        dateBtn.type = 'button';
        dateBtn.className = 'event-date';
        dateBtn.setAttribute('aria-label', `${ev.name}, ${dateStr}. Add to calendar`);
        dateBtn.innerHTML = `<span class="cal-ico" aria-hidden="true">${CALENDAR_SVG}</span><span></span>`;
        dateBtn.lastElementChild.textContent = dateStr;
        dateBtn.addEventListener('click', () => openCalMenu(dateBtn, ev));
        card.appendChild(dateBtn);
      } else {
        const p = document.createElement('p');
        p.textContent = dateStr;
        card.appendChild(p);
      }

      const loc = document.createElement('small');
      loc.textContent = ev.location;
      card.appendChild(loc);

      const actions = document.createElement('div');
      actions.className = 'event-actions';

      if (ev.mapLink) {
        const mapA = document.createElement('a');
        mapA.className = 'event-btn';
        mapA.href = ev.mapLink;
        mapA.target = '_blank';
        mapA.rel = 'noopener noreferrer';
        mapA.textContent = 'View on Map';
        actions.appendChild(mapA);
      }

      if (evData) {
        const calBtn = document.createElement('button');
        calBtn.type = 'button';
        calBtn.className = 'event-btn';
        calBtn.textContent = 'Add to Calendar';
        calBtn.addEventListener('click', () => openCalMenu(calBtn, ev));
        actions.appendChild(calBtn);
      }

      card.appendChild(actions);
      container.appendChild(card);
    });
  }

  function initDressPalette() {
    const palette = $('#dressPalette');
    const swatches = config.dressCode?.swatches;
    if (!palette || !swatches || !swatches.length) return;

    swatches.forEach((color) => {
      const swatch = document.createElement('i');
      swatch.style.background = color;
      swatch.setAttribute('aria-label', color);
      palette.appendChild(swatch);
    });
  }

  function initRevealObserver() {
    const elements = $$('.reveal');
    if (!elements.length) return;
    if (!('IntersectionObserver' in window)) {
      elements.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    elements.forEach((el) => observer.observe(el));
  }

  function init() {
    hydrateContent();
    initHeroOpening();
    initMusicToggle();
    initScratchCard();
    initGallery();
    initCountdown();
    initProgramTimeline();
    initEventsGrid();
    initCalendarControls();
    initDressPalette();
    initRevealObserver();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
