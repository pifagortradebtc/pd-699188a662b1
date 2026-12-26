/* Проигрыватель. Шесть фильмов лежат готовыми видеофайлами (films/films.js), играет их сам браузер: на айфоне это тот же проигрыватель, что у любого ролика, поэтому «на весь экран» — действительно весь экран, а поворот телефона поворачивает фильм. Поверх картинки ничего своего нет. */
(function () {
  'use strict';
  var FILMS = window.FILMS || [], LINKS = window.FILM_LINKS || [], $ = function (id) { return document.getElementById(id); };
  var video = $('video'), cover = $('cover'), watch = $('watch'), rows = [], TITLE = document.title, KEY = 'film-place-2';
  var now = -1, goal = 0, kept = 0, hevc = null, tries = 0, again = 0;
  function el(tag, cls, parent, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; }
  function clock(d) { d = Math.round(d); return Math.floor(d / 60) + ':' + ('0' + d % 60).slice(-2); }
  function nop() {}
  function quiet(p) { if (p && p.catch) p.catch(nop); }
  function start() { quiet(video.play()); }

  /* ---------- фильм ---------- */
  /* HEVC чище при том же весе; кто его не умеет, получает H.264 */
  function canHevc() { return !!video.canPlayType('video/mp4; codecs="hvc1.1.6.L120.B0, mp4a.40.2"'); }
  function load(i, t, run) {
    var f = FILMS[i], text = false, tr; now = i; goal = kept = t || 0; clearTimeout(again); $('oops').hidden = true; if (hevc === null) hevc = canHevc();
    [].slice.call(video.querySelectorAll('track')).forEach(function (q) { text = text || q.track.mode === 'showing'; q.remove(); });
    tr = el('track', '', video); tr.kind = 'subtitles'; tr.srclang = 'ru'; tr.label = 'Русские'; tr.src = f.vtt; if (text) tr.track.mode = 'showing';   /* включил субтитры — они остаются и в следующем фильме */
    if (run) video.removeAttribute('poster'); else video.poster = f.poster;   /* заставка нужна только неподвижной странице: перед идущим фильмом она мигнула бы */
    video.src = hevc && f.hevc ? f.hevc : f.h264; name();
    rows.forEach(function (r, k) { if (k === i) r.setAttribute('aria-current', 'true'); else r.removeAttribute('aria-current'); });
    if (run) start();
  }
  function name() { var f = FILMS[now]; $('name').textContent = f.b; $('where').textContent = f.a + '. ' + f.where; document.title = f.b + '. Пять дорог к тебе'; }
  video.addEventListener('loadedmetadata', function () { if (goal > 0 && Math.abs(video.currentTime - goal) > 1) video.currentTime = Math.min(goal, video.duration - 1); goal = 0; });
  video.addEventListener('playing', function () { tries = 0; $('oops').hidden = true; });
  /* Не пошло. Сначала H.264 вместо HEVC, потом тот же фильм с того же места ещё трижды: чаще всего это связь */
  video.addEventListener('error', function () {
    var f = FILMS[now], t = goal || kept; if (!f || !video.error || watch.hidden) return;
    if (hevc && f.hevc && video.error.code !== 2 && navigator.onLine !== false) { hevc = false; load(now, t, true); return; }
    goal = kept = t; if (tries++ < 3) { clearTimeout(again); again = setTimeout(retry, tries * 2500); if (tries === 1) return; }
    shrink(); $('oops').hidden = false;
  });
  function retry() { if (watch.hidden || now < 0 || !video.error) return; hevc = null; load(now, goal || kept, true); }
  $('retry').onclick = function () { tries = 0; hevc = null; load(now, goal || kept, true); };
  addEventListener('online', function () { tries = 0; retry(); });

  /* Место, где остановились. Заглянули в фильм на пару секунд — прежнее место не теряется */
  function save(done) { try { if (done) localStorage.removeItem(KEY); else if (now >= 0 && video.readyState > 0 && video.currentTime > 10) localStorage.setItem(KEY, JSON.stringify({ c: now, t: Math.floor(video.currentTime) })); } catch (e) {} }
  function place() { try { var p = JSON.parse(localStorage.getItem(KEY)); if (p && FILMS[p.c] && p.t >= FILMS[p.c].dur - 5) p = { c: p.c + 1, t: 0 }; return p && FILMS[p.c] && (p.c > 0 || p.t > 8) ? p : null; } catch (e) { return null; } }
  function resume() { var p = place(), b = $('resume'); b.hidden = !p; if (p) { b.textContent = 'Продолжить: ' + FILMS[p.c].b.replace(/\. .*/, ''); b.onclick = function () { open(p.c, p.t); }; } }
  video.addEventListener('timeupdate', function () { if (now < 0 || video.readyState < 1 || video.seeking || goal > 0) return; if (Math.abs(video.currentTime - kept) > 4) { kept = video.currentTime; save(); } });
  addEventListener('pagehide', function () { if (!watch.hidden) save(); });
  /* дороги идут одна за другой; после последней — на главную */
  video.addEventListener('ended', function () { if (FILMS[now + 1]) load(now + 1, 0, true); else { save(true); shrink(); setTimeout(leave, 400); } });

  /* ---------- весь экран ---------- */
  var TOUCH = matchMedia('(pointer:coarse)'), side = matchMedia('(orientation:landscape)'), soon = 0, wait = 0, turned = false, closed = false, stopped = 0, left = 0;
  function phone() { return TOUCH.matches && Math.min(screen.width, screen.height) <= 500; }
  function lying() { return phone() && side.matches; }
  function isWide() { return !!(document.fullscreenElement || document.webkitFullscreenElement || video.webkitDisplayingFullscreen); }
  function widen() {
    if (isWide()) return;
    if (TOUCH.matches && video.webkitEnterFullscreen) { apple(); return; }   /* на айфоне — собственный проигрыватель системы, в остальных местах — полный экран браузера */
    var p = video.requestFullscreen ? video.requestFullscreen() : video.webkitRequestFullscreen ? video.webkitRequestFullscreen() : apple(); quiet(p);
  }
  /* Айфон ставит картинку криво, если раскрыть фильм раньше, чем на странице появился первый кадр. Поэтому ждём кадр и ещё треть секунды */
  function apple() {
    if (!video.webkitEnterFullscreen) return; clearInterval(soon); var from = video.currentTime, n = 0, seen = 0;
    if (video.paused && video.readyState < 2) start();
    soon = setInterval(function () {
      var shown = video.readyState >= 2 && !video.seeking && (video.paused || video.currentTime !== from); if (shown && !seen) seen = Date.now();
      if (watch.hidden || isWide() || ++n > 200) { clearInterval(soon); return; }
      if (seen && Date.now() - seen > 330) { clearInterval(soon); try { video.webkitEnterFullscreen(); } catch (e) {} }
    }, 50);
  }
  function shrink() { clearInterval(soon); clearTimeout(wait); try { if (document.fullscreenElement) quiet(document.exitFullscreen()); else if (video.webkitDisplayingFullscreen) video.webkitExitFullscreen(); } catch (e) {} }
  $('wide').onclick = function () { turned = closed = false; widen(); if (video.paused) start(); };
  /* Телефон лежит набок — фильм на весь экран, на паузе он или идёт. Повернули обратно — возвращается на страницу.
     closed: человек сам нажал крестик, больше не раскрываем, пока он не повернёт телефон снова */
  function turn() {
    if (watch.hidden || !phone()) return; clearTimeout(wait); closed = false;
    if (side.matches) { scrollTo(0, 0); if (!video.webkitEnterFullscreen && !isWide()) { turned = true; widen(); } }   /* Андроид разрешает раскрыть фильм без касания только в самый миг поворота */
    wait = setTimeout(function () {   /* а айфону надо дать закончить поворот */
      if (watch.hidden) return;
      if (side.matches) { if (!isWide()) { turned = true; widen(); } } else if (turned) { turned = false; shrink(); }
    }, 600);
  }
  if (side.addEventListener) side.addEventListener('change', turn); else side.addListener(turn);
  video.addEventListener('play', function () { if (lying() && !closed && !isWide()) { turned = true; widen(); } });
  /* Айфон, выходя из полного экрана по крестику, ставит паузу дважды: в тот же миг и ещё раз, когда кончится анимация. Если до крестика фильм шёл, пусть идёт дальше. Паузу, которую нажал человек, не трогаем */
  video.addEventListener('pause', function () { var t = Date.now(); if (watch.hidden) return; if (t - left < 1500 && !video.ended) setTimeout(go, 50); else { stopped = t; save(); } });
  function go() { if (!watch.hidden && left) start(); }
  function out() { if (lying()) closed = true; }
  video.addEventListener('webkitendfullscreen', function () { out(); if (watch.hidden || video.ended || video.paused && Date.now() - stopped > 300) return; left = Date.now(); if (video.paused) setTimeout(go, 50); });
  document.addEventListener('fullscreenchange', function () { if (!document.fullscreenElement) out(); });
  addEventListener('touchstart', function () { left = 0; }, { capture: true, passive: true });

  /* ---------- страницы ---------- */
  /* Фильм — отдельный шаг в истории браузера: «Назад» возвращает на главную, а не уводит с сайта */
  function inFilm() { try { return !!(history.state && history.state.film); } catch (e) { return false; } }
  function show(on) { cover.hidden = on; watch.hidden = !on; scrollTo(0, 0); }
  function open(i, t) {
    closed = turned = false; tries = 0;
    if (watch.hidden) { try { if (!inFilm()) history.pushState({ film: 1 }, ''); } catch (e) {} show(true); watch.style.pointerEvents = 'none'; setTimeout(function () { watch.style.pointerEvents = ''; }, 450); }   /* второе касание подряд не должно попасть в другой фильм */
    else if (i === now && !video.error && !video.ended) { scrollTo(0, 0); start(); return; }
    load(i, t || 0, true); scrollTo(0, 0);
  }
  function home() { save(); left = stopped = 0; clearTimeout(again); shrink(); video.pause(); show(false); resume(); document.title = TITLE; }
  function leave() { if (inFilm()) history.back(); else home(); }
  addEventListener('popstate', function () { if (inFilm()) { if (watch.hidden && now >= 0) { show(true); name(); } } else if (!watch.hidden) home(); });
  $('home').onclick = leave; $('go').onclick = function () { open(0, 0); };
  /* клавиши те же, что на Ютубе */
  addEventListener('keydown', function (e) {
    if (watch.hidden || e.ctrlKey || e.metaKey || e.altKey) return; var k = e.key.toLowerCase(), b = e.target.closest && e.target.closest('button,a'), d = video.duration || 0;
    if (k === 'f' || k === 'а') { if (isWide()) shrink(); else widen(); }
    else if (k === 'k' || k === 'л' || k === ' ' && !b) { if (video.paused) start(); else video.pause(); }
    else if (k === 'arrowright' || k === 'arrowleft') video.currentTime = Math.max(0, Math.min(d - .5, video.currentTime + (k === 'arrowright' ? 5 : -5)));
    else if (k === 'm' || k === 'ь') video.muted = !video.muted; else return;
    e.preventDefault();
  });

  FILMS.forEach(function (f, i) {
    var b = el('button', 'film', el('li', '', $('films'))), m = el('img', '', b), t; m.src = f.thumb; m.alt = ''; m.loading = 'lazy';
    t = el('span', 't', b); el('small', '', t, f.a); el('b', '', t, f.b); el('small', '', t, f.where.replace(/–/g, '\u2060–\u2060') + '. ' + clock(f.dur)); b.onclick = function () { open(i, 0); };
    var r = el('button', 'row', el('li', '', $('list'))); m = el('img', '', r); m.src = f.thumb; m.alt = ''; m.loading = 'lazy'; t = el('span', '', r); var top = el('small', '', t); el('span', '', top, f.a); el('span', '', top, clock(f.dur)); el('b', '', t, f.b); r.onclick = function () { open(i, 0); }; rows.push(r);
  });
  /* меню сайта есть только там, где страница сайта дала ссылки; верхнее меню сборка сайта уже вписала в страницу */
  LINKS.forEach(function (q) { ($('nav').hidden ? ['nav-in', 'links'] : ['links']).forEach(function (id) { var a = el('a', '', $(id), q[0]); a.href = q[1]; }); });
  if (LINKS.length) $('nav').hidden = $('links').hidden = false;
  resume();
  /* обновили страницу посреди фильма — остаёмся в нём, на том же месте */
  if (inFilm()) { var p = place(); if (p) { show(true); load(p.c, p.t, false); } else try { history.replaceState(null, ''); } catch (e) {} }
  /* Страницу, открытую на айфоне лёжа, Safari показывает сдвинутой вбок на ширину чёлки: возвращаем на место */
  function straight() { if (lying()) { scrollTo(1, scrollY); scrollTo(0, scrollY); } }
  addEventListener('load', function () { straight(); setTimeout(straight, 400); });
})();
