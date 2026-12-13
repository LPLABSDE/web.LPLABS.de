/* LPLABS – Interaktionen & Animationen (ohne Abhängigkeiten) */
(function () {
  'use strict';

  var doc = document, root = doc.documentElement;
  var SCRIPT_SRC = doc.currentScript && doc.currentScript.src;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(Math.max(v, a), b); };
  var store = {
    get: function (k, s) { try { return (s ? sessionStorage : localStorage).getItem(k); } catch (e) { return null; } },
    set: function (k, v, s) { try { (s ? sessionStorage : localStorage).setItem(k, v); } catch (e) { /* privat */ } }
  };

  /* ---------------- Wörter aufteilen ---------------- */
  function split(el, mode) {
    var i = 0;
    var walk = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = doc.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(doc.createTextNode(' ')); return; }
            if (mode === 'hero') {
              var w = doc.createElement('span'); w.className = 'word';
              var inner = doc.createElement('span'); inner.style.setProperty('--i', i++); inner.textContent = part;
              w.appendChild(inner); frag.appendChild(w);
            } else {
              var s = doc.createElement('span'); s.className = 'w'; s.textContent = part; frag.appendChild(s); i++;
            }
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) { walk(n); }
      });
    };
    walk(el);
  }
  function splitAll() { $$('[data-split]').forEach(function (el) { split(el, el.getAttribute('data-split')); }); scrubUpdate(); }

  /* ---------------- Sprache ---------------- */
  var EN = window.LP_I18N_EN || {};
  var i18nEls = $$('[data-i18n]');
  var attrEls = $$('[data-i18n-attr]');
  i18nEls.forEach(function (el) { el.__de = el.tagName === 'TITLE' ? doc.title : el.innerHTML; });
  attrEls.forEach(function (el) {
    el.__deAttr = {};
    el.getAttribute('data-i18n-attr').split(';').forEach(function (pair) {
      var a = pair.split(':')[0]; el.__deAttr[a] = el.getAttribute(a);
    });
  });
  var decoder = doc.createElement('textarea');
  var decode = function (s) { decoder.innerHTML = s; return decoder.value; };
  var lang = store.get('lp-lang') || ((navigator.language || 'de').toLowerCase().indexOf('de') === 0 ? 'de' : 'en');
  var legalLang = root.getAttribute('lang');

  function applyLang(l, user) {
    lang = l;
    i18nEls.forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      var val = l === 'en' && EN[key] != null ? EN[key] : el.__de;
      if (el.tagName === 'TITLE') { doc.title = decode(val); return; }
      el.innerHTML = val;
    });
    attrEls.forEach(function (el) {
      el.getAttribute('data-i18n-attr').split(';').forEach(function (pair) {
        var p = pair.split(':'), a = p[0], key = p[1];
        el.setAttribute(a, l === 'en' && EN[key] ? decode(EN[key]) : el.__deAttr[a]);
      });
    });
    if (!doc.body.hasAttribute('data-legal')) root.setAttribute('lang', l);
    else root.setAttribute('lang', legalLang);
    $$('[data-privacy-link]').forEach(function (a) { a.setAttribute('href', a.getAttribute('href').replace(/(datenschutz|privacy)\.html/, l === 'en' ? 'privacy.html' : 'datenschutz.html')); });
    $$('.lang').forEach(function (g) {
      g.setAttribute('data-lang', l);
      $$('[data-set-lang]', g).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-set-lang') === l)); });
    });
    splitAll();
    if (user) {
      store.set('lp-lang', l);
      var hero = $('.hero');
      if (hero && hero.classList.contains('play')) { hero.classList.remove('play'); void hero.offsetWidth; requestAnimationFrame(function () { hero.classList.add('play'); }); }
      toast(l === 'en' ? 'Language: English' : 'Sprache: Deutsch');
    }
    root.classList.remove('i18n-wait');
  }
  $$('[data-set-lang]').forEach(function (b) {
    b.addEventListener('click', function () { if (b.getAttribute('data-set-lang') !== lang) applyLang(b.getAttribute('data-set-lang'), true); });
  });

  /* ---------------- Toast ---------------- */
  var toastEl = $('.toast'), toastT;
  function toast(msg) {
    if (!toastEl) return;
    $('.toast-text', toastEl).textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }

  /* ---------------- Navigation ---------------- */
  var nav = $('#nav'), lastY = window.scrollY;
  function onNavScroll() {
    var y = window.scrollY;
    if (!nav) return;
    nav.classList.toggle('scrolled', y > 30);
    if (!doc.body.classList.contains('menu-open')) nav.classList.toggle('hide', y > 500 && y > lastY + 4);
    if (y < lastY - 4 || y < 500) nav.classList.remove('hide');
    lastY = y;
  }
  window.addEventListener('scroll', onNavScroll, { passive: true });
  onNavScroll();

  var pill = $('.nav-pill'), navLinks = $$('[data-nav]');
  function movePill(link) {
    if (!pill) return;
    if (!link) { pill.style.opacity = 0; return; }
    pill.style.left = link.offsetLeft + 'px';
    pill.style.width = link.offsetWidth + 'px';
    pill.style.opacity = 1;
  }
  if (doc.body.classList.contains('home') && 'IntersectionObserver' in window) {
    var current = null;
    var secIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          current = e.target.id;
          navLinks.forEach(function (a) { a.classList.toggle('active', a.getAttribute('data-nav') === current); });
          movePill(navLinks.filter(function (a) { return a.classList.contains('active'); })[0]);
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['apps', 'studio', 'roadmap', 'kontakt'].forEach(function (id) { var s = doc.getElementById(id); if (s) secIO.observe(s); });
    var hero = $('.hero');
    if (hero) new IntersectionObserver(function (en) { if (en[0].isIntersecting) { navLinks.forEach(function (a) { a.classList.remove('active'); }); movePill(null); } }, { rootMargin: '-45% 0px -50% 0px' }).observe(hero);
    window.addEventListener('resize', function () { movePill(navLinks.filter(function (a) { return a.classList.contains('active'); })[0]); });
  }

  // Mobilmenü
  var burger = $('.burger'), menu = $('#mobile-menu');
  function setMenu(open) {
    doc.body.classList.toggle('menu-open', open);
    doc.body.classList.toggle('locked', open);
    if (burger) burger.setAttribute('aria-expanded', String(open));
    if (menu) menu.setAttribute('aria-hidden', String(!open));
  }
  if (burger) burger.addEventListener('click', function () { setMenu(!doc.body.classList.contains('menu-open')); });
  $$('[data-close-menu]').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') { setMenu(false); closeLightbox(); } });

  /* ---------------- Cursor ---------------- */
  if (finePointer && !reduced) {
    var cur = $('.cursor'), dot = $('.cursor-dot'), label = cur && $('.cursor-label', cur);
    var mx = -100, my = -100, cx = -100, cy = -100;
    if (cur && dot) {
      root.classList.add('has-cursor');
      window.addEventListener('pointermove', function (e) {
        mx = e.clientX; my = e.clientY;
        dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
      }, { passive: true });
      (function loop() {
        cx += (mx - cx) * 0.18; cy += (my - cy) * 0.18;
        cur.style.transform = 'translate(' + cx + 'px,' + cy + 'px)';
        requestAnimationFrame(loop);
      })();
      doc.addEventListener('pointerover', function (e) {
        var t = e.target.closest && e.target.closest('a, button, [data-cursor], [data-phone], .gallery');
        cur.classList.toggle('hover', !!t);
        label.textContent = t && t.getAttribute('data-cursor') ? t.getAttribute('data-cursor') : (t && t.classList.contains('gallery') ? 'Drag' : '');
      });
      doc.addEventListener('pointerdown', function () { cur.classList.add('down'); });
      doc.addEventListener('pointerup', function () { cur.classList.remove('down'); });
      doc.addEventListener('mouseleave', function () { root.classList.remove('has-cursor'); });
      doc.addEventListener('mouseenter', function () { root.classList.add('has-cursor'); });
    }
  }

  /* ---------------- Magnet-Buttons ---------------- */
  if (finePointer && !reduced) {
    $$('[data-magnetic]').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
        el.style.transform = 'translate(' + x * 0.22 + 'px,' + y * 0.3 + 'px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  /* ---------------- Tilt + Spotlight ---------------- */
  function tilt(el, strength) {
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      el.style.setProperty('--mx', px * 100 + '%');
      el.style.setProperty('--my', py * 100 + '%');
      if (finePointer && !reduced) {
        el.classList.add('tilting');
        el.style.setProperty('--rx', ((0.5 - py) * strength) + 'deg');
        el.style.setProperty('--ry', ((px - 0.5) * strength) + 'deg');
      }
    });
    el.addEventListener('pointerleave', function () {
      el.classList.remove('tilting');
      el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg');
    });
  }
  $$('[data-tilt]').forEach(function (el) { tilt(el, el.classList.contains('wide') ? 5 : 8); });

  // Ganze Karte klickbar
  $$('[data-href]').forEach(function (card) {
    card.addEventListener('click', function (e) {
      if (e.target.closest('a, button')) return;
      var sel = window.getSelection && String(window.getSelection());
      if (sel) return;
      window.location.href = card.getAttribute('data-href');
    });
  });

  /* ---------------- Reveal + Zähler ---------------- */
  function countUp(el) {
    var target = parseFloat(el.getAttribute('data-count')) || 0;
    if (reduced || target === 0) { el.textContent = target; return; }
    var t0 = performance.now(), dur = 1400;
    (function step(now) {
      var p = clamp((now - t0) / dur, 0, 1), e = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(target * e);
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        $$('[data-count]', e.target).forEach(countUp);
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    $$('[data-reveal]').forEach(function (el) { io.observe(el); });
  } else {
    $$('[data-reveal]').forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------------- Ticker ---------------- */
  $$('.ticker-track').forEach(function (track) {
    var g = track.firstElementChild;
    if (g) track.appendChild(g.cloneNode(true));
  });

  /* ---------------- Scroll-Effekte (Scrub + Roadmap) ---------------- */
  var ticking = false;
  function scrubUpdate() {
    var vh = window.innerHeight;
    $$('.scrub').forEach(function (p) {
      var words = $$('.w', p); if (!words.length) return;
      var r = p.getBoundingClientRect();
      var prog = reduced ? 1 : clamp((vh * 0.82 - r.top) / (r.height + vh * 0.3), 0, 1);
      var lit = Math.round(prog * words.length);
      words.forEach(function (w, i) { w.classList.toggle('lit', i < lit); });
    });
    var rm = $('#roadmap-track');
    if (rm) {
      var rr = rm.getBoundingClientRect();
      var trigger = vh * 0.62;
      rm.style.setProperty('--p', clamp((trigger - rr.top) / rr.height, 0, 1).toFixed(4));
      $$('[data-rm]', rm).forEach(function (it) {
        var d = $('.rm-dot', it).getBoundingClientRect();
        it.classList.toggle('on', d.top + d.height / 2 < trigger);
      });
    }
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(function () { scrubUpdate(); ticking = false; }); }
  }, { passive: true });
  window.addEventListener('resize', scrubUpdate);

  /* ---------------- Kopieren ---------------- */
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var txt = b.getAttribute('data-copy');
      var done = function () { toast(lang === 'en' ? (EN['toast.copied'] || 'Copied!') : 'E-Mail-Adresse kopiert!'); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(done, function () { fallbackCopy(txt); done(); });
      else { fallbackCopy(txt); done(); }
    });
  });
  function fallbackCopy(txt) {
    var ta = doc.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
    doc.body.appendChild(ta); ta.select(); try { doc.execCommand('copy'); } catch (e) { /* egal */ } ta.remove();
  }

  /* ---------------- Hero ---------------- */
  var heroEl = $('.hero');
  function startHero() {
    if (!heroEl) return;
    requestAnimationFrame(function () { heroEl.classList.add('play'); });
    var canvas = $('.hero-canvas', heroEl);
    var conn = navigator.connection || {};
    if (!canvas || conn.saveData || !SCRIPT_SRC) return;
    var test = doc.createElement('canvas');
    var gl = test.getContext && (test.getContext('webgl2') || test.getContext('webgl'));
    if (!gl) return;
    var go = function () {
      import(new URL('hero-gears.js', SCRIPT_SRC).href).then(function (m) {
        var api = m.initHeroGears(canvas, { reducedMotion: reduced });
        if (!api) return;
        requestAnimationFrame(function () { canvas.classList.add('ready'); });
        heroEl.addEventListener('pointerdown', function (e) {
          if (e.target.closest('a, button')) return;
          api.burst();
        });
      }).catch(function () { /* Fallback-SVG bleibt sichtbar */ });
    };
    if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 900 }); else setTimeout(go, 200);
  }
  if (heroEl && finePointer) {
    var glow = $('.hero-glow', heroEl);
    heroEl.addEventListener('pointermove', function (e) {
      var r = heroEl.getBoundingClientRect();
      glow.style.setProperty('--gx', ((e.clientX - r.left) / r.width * 100) + '%');
      glow.style.setProperty('--gy', ((e.clientY - r.top) / r.height * 100) + '%');
    });
  }

  /* ---------------- Intro ---------------- */
  var intro = $('.intro');
  function finishIntro() {
    if (intro) intro.classList.add('done');
    store.set('lp-intro', '1', true);
    setTimeout(startHero, intro ? 350 : 0);
  }
  if (intro && !root.classList.contains('no-intro') && !reduced) {
    var t0 = performance.now(), fired = false;
    var end = function () { if (fired) return; fired = true; setTimeout(finishIntro, Math.max(0, 1250 - (performance.now() - t0))); };
    if (doc.readyState === 'complete') end(); else window.addEventListener('load', end);
    setTimeout(end, 2600);
  } else {
    if (intro) intro.classList.add('done');
    startHero();
  }

  /* ---------------- Handy-Mockup (App-Seiten) ---------------- */
  var phone = $('[data-phone]');
  if (phone) {
    var popTxt = doc.body.getAttribute('data-pop') || '+1';
    var screen = $('.phone-screen', phone);
    var tapCount = 0;
    var hit = function (x, y) {
      var r = screen.getBoundingClientRect();
      var lx = x - r.left, ly = y - r.top;
      var rip = doc.createElement('span'); rip.className = 'ripple'; rip.style.left = lx + 'px'; rip.style.top = ly + 'px';
      var pop = doc.createElement('span'); pop.className = 'pop'; pop.style.left = lx + 'px'; pop.style.top = (ly - 10) + 'px';
      tapCount++;
      pop.textContent = popTxt === '+1' && tapCount % 10 === 0 ? '+10' : popTxt;
      screen.appendChild(rip); screen.appendChild(pop);
      setTimeout(function () { rip.remove(); pop.remove(); }, 1000);
      if (navigator.vibrate && !finePointer) { try { navigator.vibrate(8); } catch (e) { /* egal */ } }
    };
    phone.addEventListener('pointerdown', function (e) { hit(e.clientX, e.clientY); });
    phone.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); var r = screen.getBoundingClientRect(); hit(r.left + r.width / 2, r.top + r.height / 2); }
    });
    if (finePointer && !reduced) {
      var stage = phone.parentElement;
      stage.addEventListener('pointermove', function (e) {
        var r = stage.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        phone.classList.add('tilting');
        phone.style.setProperty('--ry', (px * 18) + 'deg');
        phone.style.setProperty('--rx', (-py * 14) + 'deg');
      });
      stage.addEventListener('pointerleave', function () { phone.classList.remove('tilting'); phone.style.setProperty('--ry', '0deg'); phone.style.setProperty('--rx', '0deg'); });
    }
  }

  /* ---------------- Galerie ---------------- */
  var lightbox;
  function openLightbox(src, alt) {
    if (!lightbox) {
      lightbox = doc.createElement('div'); lightbox.className = 'lightbox'; lightbox.setAttribute('role', 'dialog'); lightbox.setAttribute('aria-modal', 'true');
      lightbox.innerHTML = '<img alt=""><button type="button" aria-label="Schließen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>';
      doc.body.appendChild(lightbox);
      lightbox.addEventListener('click', closeLightbox);
    }
    var img = $('img', lightbox); img.src = src; img.alt = alt || '';
    lightbox.classList.add('open'); doc.body.classList.add('locked');
    $('button', lightbox).focus();
  }
  function closeLightbox() { if (lightbox && lightbox.classList.contains('open')) { lightbox.classList.remove('open'); doc.body.classList.remove('locked'); } }

  $$('[data-gallery]').forEach(function (gal) {
    var list = (gal.getAttribute('data-screens') || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    if (list.length) {
      var dir = gal.getAttribute('data-dir') || '';
      gal.innerHTML = list.map(function (f, i) {
        return '<div class="shot"><button type="button" class="shot-in" data-full="' + dir + f + '" aria-label="Screenshot ' + (i + 1) + ' vergrößern"><img src="' + dir + f + '" alt="Screenshot ' + (i + 1) + '" loading="lazy" decoding="async"></button></div>';
      }).join('');
      $$('[data-full]', gal).forEach(function (b) { b.addEventListener('click', function () { if (!gal.__moved) openLightbox(b.getAttribute('data-full'), $('img', b).alt); }); });
    }
    var sec = gal.closest('section');
    var prev = sec && $('[data-g-prev]', sec), next = sec && $('[data-g-next]', sec), bar = sec && $('.g-progress i', sec);
    var stepW = function () { var s = $('.shot', gal); return s ? s.offsetWidth + 19 : 250; };
    var upd = function () {
      var max = gal.scrollWidth - gal.clientWidth;
      var p = max > 0 ? gal.scrollLeft / max : 0;
      if (bar) { var w = max > 0 ? clamp(gal.clientWidth / gal.scrollWidth, 0.15, 1) : 1; bar.style.width = (w * 100) + '%'; bar.style.transform = 'translateX(' + (p * (1 / w - 1) * 100) + '%)'; }
      if (prev) prev.disabled = gal.scrollLeft < 4;
      if (next) next.disabled = gal.scrollLeft > max - 4;
    };
    if (prev) prev.addEventListener('click', function () { gal.scrollBy({ left: -stepW(), behavior: 'smooth' }); });
    if (next) next.addEventListener('click', function () { gal.scrollBy({ left: stepW(), behavior: 'smooth' }); });
    gal.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd);
    upd();
    // Ziehen mit der Maus
    var down = false, sx = 0, sl = 0;
    gal.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') return; down = true; gal.__moved = false; sx = e.clientX; sl = gal.scrollLeft; });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - sx;
      if (Math.abs(dx) > 5) { gal.__moved = true; gal.classList.add('dragging'); }
      gal.scrollLeft = sl - dx;
    });
    window.addEventListener('pointerup', function () {
      if (!down) return; down = false; gal.classList.remove('dragging');
      setTimeout(function () { gal.__moved = false; }, 50);
    });
  });

  /* ---------------- Start ---------------- */
  applyLang(lang, false);
})();
