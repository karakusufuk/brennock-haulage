/* Brennock Haulage — home page: the sector band's trailing glide and the page rhythm read back from a free scroll. */
/* Pictures below the hero (the seven sector cards, the closing truck) wait for the page to finish and settle before
   they are fetched, so the first screen gets the whole connection. They are long since in by the time anyone scrolls. */
function loadDeferred() {
  document.querySelectorAll('img[data-src]').forEach(function (img) {
    var pic = img.parentNode;
    if (pic.tagName === 'PICTURE') pic.querySelectorAll('source[data-srcset]').forEach(function (s) { s.srcset = s.getAttribute('data-srcset'); s.removeAttribute('data-srcset'); });
    img.src = img.getAttribute('data-src'); img.removeAttribute('data-src');
  });
}
window.addEventListener('load', function () { setTimeout(loadDeferred, 400); });

/* sectors: mouse-driven horizontal glide. The card at the front of the motion leads,
   each card behind follows its neighbour a touch late, so the gaps breathe open a little
   while moving and close again as the followers catch up. */
(function () {
  var vp = document.getElementById('viewport');
  var track = document.getElementById('track');
  var band = document.getElementById('sectors');
  var cards = Array.prototype.slice.call(track.children);
  var imgs = cards.map(function (c) { return c.querySelector('img'); });
  var bars = document.querySelectorAll('#rail i');
  var finePointer = window.matchMedia('(hover: hover) and (min-width: 761px)');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var n = cards.length, xs = cards.map(function () { return 0; });
  var target = 0, sm = 0, dirS = 1, raf = 0, dir = 1, last = 0;
  /* Everything is eased by time, not by frame, and in two stages: the pointer's own position is smoothed first (a fast
     flick left and right is absorbed instead of being followed), then every card eases toward that. The cards at the front
     of the motion ease quickest, those behind a touch slower, so the gaps breathe open a little and close again as the
     followers settle. The direction is smoothed too, so turning round never swaps leader and followers abruptly. */
  var POINTER_MS = 170, CARD_MS = 260, SPREAD = 0.28;

  // how far the track can slide: measured from layout (offsetLeft ignores the cards' own transforms), so the
  // answer is the same whether the cards are at rest or already shifted
  function maxShift() { var last = cards[n - 1]; return Math.max(0, last.offsetLeft + last.offsetWidth - vp.clientWidth); }

  function render(now) {
    var dt = Math.min(50, last ? now - last : 16); last = now;
    var moving = false;
    if (reduce) { sm = target; xs = xs.map(function () { return target; }); }
    else {
      sm += (target - sm) * (1 - Math.exp(-dt / POINTER_MS));
      dirS += (dir - dirS) * (1 - Math.exp(-dt / 260));
      if (Math.abs(target - sm) < 0.2) sm = target;
      for (var i = 0; i < n; i++) {
        var u = n > 1 ? (i / (n - 1)) * 2 - 1 : 0;                         // -1 first card … +1 last card
        var tau = CARD_MS * (1 + SPREAD * dirS * u);                       // moving right: the first card is quickest; left: the last
        xs[i] += (sm - xs[i]) * (1 - Math.exp(-dt / tau));
      }
      if (sm !== target) moving = true;
    }
    var vw = vp.clientWidth, swiped = !finePointer.matches;
    cards.forEach(function (c, i) {
      if (Math.abs(sm - xs[i]) < 0.25) xs[i] = sm; else moving = true;
      c.style.transform = 'translate3d(' + (-xs[i]).toFixed(2) + 'px,0,0)';
      // swiped band (phones): each card comes to rest where the first one sits, so every photo is framed like the first
      var center = (swiped ? 0 : c.offsetLeft - xs[i]) + c.offsetWidth / 2;
      imgs[i].style.transform = 'translate3d(' + (((center - vw / 2) / vw) * -7).toFixed(3) + '%,0,0)';
    });
    var cardW = cards[0].offsetWidth + 36, first = Math.round(xs[0] / cardW);
    bars.forEach(function (b, i) { b.classList.toggle('on', i >= first && i < first + 4); });
    if (moving) raf = requestAnimationFrame(render); else { raf = 0; last = 0; }
  }
  function kick() { if (!raf) raf = requestAnimationFrame(render); }

  band.addEventListener('pointermove', function (e) {
    if (!finePointer.matches) return;
    var r = vp.getBoundingClientRect();
    var t = (e.clientX - r.left) / r.width;
    t = Math.min(1, Math.max(0, (t - 0.12) / 0.76));                    // dead zones at both edges
    var nt = t * maxShift();
    if (Math.abs(nt - target) > 4) dir = nt > target ? 1 : -1;         // a few pixels of pointer wobble never turns the direction
    target = nt;
    kick();
  });
  window.addEventListener('resize', function () { target = Math.min(target, maxShift()); kick(); });
  if (finePointer.addEventListener) finePointer.addEventListener('change', kick);
  kick();
})();

/* ---------------------------------------------------------------------------
   Page rhythm. The page scrolls freely on every screen: nothing glides, snaps or locks. Every beat is read
   back from where the page is, and the two scenes that need time hold still while the scroll plays them:
   the hero (wide layout) stays put while its truck cross-fades through three stops, and the closing scene
   stays under the menu while day turns to night. Then the page moves on. Beats:
   0 far truck · 1 middle truck · 2 near truck (the road's lower edge on the bottom of the screen)
   3 statement · 4 sectors · 5 closing truck rises in + headline · 6 night falls, lamps, details
--------------------------------------------------------------------------- */
(function () {
  var header = document.querySelector('header');
  var hero = document.getElementById('hero');
  var heroStage = document.getElementById('stage');
  var frame = document.getElementById('frame');
  var trucks = document.querySelectorAll('.truck');
  var textEls = document.querySelectorAll('.line');
  var rules = document.querySelectorAll('.rule');
  var statement = document.querySelector('.statement');
  var sectors = document.getElementById('sectors');
  var dusk = document.getElementById('dusk');
  var stage = document.getElementById('duskStage');
  var dLines = dusk.querySelectorAll('.ln');
  var lede = document.getElementById('duskLede');
  var cta = document.getElementById('duskCta');
  var rig = document.getElementById('rig');
  var ground = document.getElementById('duskGround');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var stops = [0, 0, 0, 0, 0, 0];                                         // scroll positions of beats 0 … 5 (5: the closing scene reaches the menu)
  var pos = 0, pinLen = 0;                                                // pinLen: how far the page travels while the closing scene holds
  var introK = reduce ? 1 : 0;                                            // the first slogan writes itself in on load

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function sm(a, b, t) { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function mix(a, b, t) { return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }).join(',') + ')'; }
  function pageTop(el) { return el.getBoundingClientRect().top + window.scrollY; }

  /* ---------- layout: where every beat sits ---------- */
  function layout() {
    var vh = window.innerHeight, hh = header.offsetHeight;
    // the hero holds while its truck cross-fades (a sticky stage in a taller section); phones show one still picture and need no room
    var drawn = rules[2].offsetParent !== null;
    hero.style.height = heroStage.style.position = heroStage.style.top = '';
    var H = frame.getBoundingClientRect().height, top = pageTop(hero);
    var end = Math.max(0, Math.round(top + 0.855 * H - vh));            // road's lower edge on the bottom of the screen
    var hold = drawn ? Math.round(vh * 0.9) : 0;                          // the page travels this far while the hero holds: half for each cross-fade
    if (hold) {
      hero.style.height = (hero.offsetHeight + hold) + 'px';
      heroStage.style.position = 'sticky';
      heroStage.style.top = (top + heroStage.offsetTop - end) + 'px';    // it stops with the road's edge on the bottom of the screen
    }
    function centre(el) {                                                // centre a band in the space under the menu
      var t = pageTop(el), h = el.offsetHeight, room = vh - hh;
      return Math.round(h >= room ? t - hh : t + h / 2 - (hh + vh) / 2);
    }
    var maxY = Math.max(0, document.documentElement.scrollHeight - vh);
    var pin = Math.round(pageTop(dusk) + (parseFloat(getComputedStyle(dusk).paddingTop) || 0) - hh);
    var heroEnd = top + end + hold;
    stops = [top, top + Math.round((end + hold) / 2), heroEnd, centre(statement), centre(sectors), pin];
    for (var i = 1; i < stops.length; i++) stops[i] = clamp(stops[i], stops[i - 1], maxY);
    pinLen = Math.max(1, dusk.offsetHeight - (parseFloat(getComputedStyle(dusk).paddingTop) || 0) - stage.offsetHeight);

    // hero slogans: centred in open sky inside what is on screen at their own stop
    var shifts = [0, Math.min(stops[1] - top, end), end], at = [0.30, 0.30, 0.36];
    textEls.forEach(function (el, i) {
      var lh = el.offsetHeight;
      var y = Math.max(0.04 * H, shifts[i] + vh * at[i] - lh / 2);
      el.style.top = y + 'px';
      rules[i].style.top = Math.round(frame.offsetTop + y + lh + Math.max(10, lh * 0.18)) + 'px';
    });

    rig.style.width = rig.style.marginTop = '';
    var inner = rig.parentNode, cs = getComputedStyle(inner);
    if (cs.gridTemplateColumns.split(' ').length === 1) {                // portrait: the headline above, the whole truck below it, both inside the small viewport
      var room = inner.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - inner.querySelector('.dusk-copy').offsetHeight - 28 - 8;
      var colW = inner.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      rig.style.marginTop = '28px';                                       // clear of the button above
      rig.style.width = Math.max(120, Math.floor(Math.min(colW * 0.8, room / 1.06 * 1081 / 1147))) + 'px';   // 1.06: the lamp pool under the wheels
    }
    ground.style.top = (rig.offsetTop + rig.offsetHeight * 0.955) + 'px';
  }

  /* ---------- the page read back as a beat ---------- */
  function beatAt(y) {                                                    // 0 … 4 along the hero, statement and sectors
    var s = stops.slice(0, 5);
    if (s[2] - s[0] < 40 && s[3] > 0) { s[1] = s[3] * 0.3; s[2] = s[3] * 0.6; }   // a still hero (phones): its beats pass on the way to the statement
    for (var i = 3; i >= 0; i--) if (y >= s[i]) { var span = s[i + 1] - s[i]; return i + (span > 0 ? clamp((y - s[i]) / span, 0, 1) : 1); }
    return 0;
  }
  function beat() {
    var y = window.scrollY, pin = stops[5], lead = stage.offsetHeight * 0.6;
    if (y >= pin) return 5 + clamp((y - pin) / (pinLen * 0.85), 0, 1);    // held under the menu: the scroll carries day into night, the last stretch holds the night
    if (y >= pin - lead) return 4.4 + 0.6 * clamp(3.5 * (y - (pin - lead)) / lead, 0, 1);   // the stage rises into place: truck and headline arrive as they come on screen
    return Math.min(beatAt(y), 4.4);
  }

  /* ---------- draw everything for a beat position ---------- */
  var day = [241, 238, 230], night = [22, 30, 38], inkD = [42, 51, 46], inkN = [236, 239, 236];
  function draw(p) {
    // hero
    var h = clamp(p, 0, 2), a = sm(0.08, 0.92, h), b = sm(1.08, 1.92, h);
    var w = [1 - a, a * (1 - b), b];
    var wi = w.slice(); wi[0] = w[0] * sm(0, 1, introK);                    // opening: the slogan fades up while the amber rule draws across
    trucks.forEach(function (el, i) { el.style.opacity = w[i].toFixed(3); });
    textEls.forEach(function (el, i) {
      el.style.opacity = wi[i].toFixed(3);
      el.style.transform = 'translateY(' + ((1 - wi[i]) * 16).toFixed(1) + 'px)';
    });
    rules.forEach(function (el, i) { el.style.transform = 'scaleX(' + sm(0.15, 1, i === 0 ? w[0] * sm(0.25, 1, introK) : w[i]).toFixed(3) + ')'; });

    // closing scene: truck and headline arrive on white, then night falls with the details
    rig.classList.toggle('in', p > 4.45);
    dLines[0].classList.toggle('on', p > 4.75);
    dLines[1].classList.toggle('on', p > 4.88);
    var d = clamp(p - 5, 0, 1);
    stage.style.setProperty('--dusk-bg', mix(day, night, sm(0, 0.75, d)));
    stage.style.setProperty('--dusk-fg', mix(inkD, inkN, sm(0.18, 0.5, d)));
    stage.style.setProperty('--night', sm(0, 0.75, d).toFixed(3));
    stage.style.setProperty('--lamps', sm(0.12, 0.7, d).toFixed(3));
    stage.style.setProperty('--ground', sm(0, 0.6, d).toFixed(3));
    lede.classList.toggle('on', d > 0.55);
    cta.classList.toggle('on', d > 0.72);

    headerState(p);
  }

  function headerState(p) {
    var hb = header.getBoundingClientRect().bottom;
    header.classList.toggle('over', frame.getBoundingClientRect().bottom >= hb + 4);
    var settled = p >= 2;
    var drawn = rules[2].offsetParent !== null;                           // phones draw no hero rules: the menu takes its line once the photo has gone under it
    var docked = drawn ? settled && rules[2].getBoundingClientRect().top <= hb : frame.getBoundingClientRect().bottom < hb + 4;
    header.classList.toggle('ruled', docked);
    if (drawn) rules[2].style.visibility = docked ? 'hidden' : '';
    if (settled) {                                                        // last slogan fades before it reaches the menu
      var lt = textEls[2].getBoundingClientRect().top;
      textEls[2].style.opacity = clamp((lt - hb - 10) / 90, 0, 1).toFixed(3);
    }
    if (!drawn) textEls[2].style.setProperty('--l3', clamp((textEls[2].getBoundingClientRect().top - hb - 10) / 90, 0, 1).toFixed(3));   // phones: the still hero's slogan, likewise
  }

  var fr = 0, fetched = false;
  function update() {
    fr = 0;
    pos = beat();
    if (pos >= 3 && !fetched) { fetched = true; loadDeferred(); }
    draw(pos);
  }

  // the logo and other links home: back to the top of this page
  document.querySelectorAll('a[href="/"]').forEach(function (a) { a.addEventListener('click', function (e) {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  }); });

  window.addEventListener('scroll', function () { if (!fr) fr = requestAnimationFrame(update); }, { passive: true });
  function relayout() { layout(); update(); }
  window.addEventListener('resize', relayout);
  window.addEventListener('load', relayout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);

  /* opening: once everything is laid out, the first slogan fades up and the amber rule draws across */
  function runIntro() {
    if (introK >= 1) return;
    var t0i = 0, DUR = 1500;
    function f(now) {
      if (!t0i) t0i = now;
      introK = clamp((now - t0i) / DUR, 0, 1);
      draw(pos);
      if (introK < 1) requestAnimationFrame(f);
    }
    requestAnimationFrame(f);
  }
  var loadedOnce = false;
  function startIntro() { if (loadedOnce) return; loadedOnce = true; setTimeout(runIntro, 350); }
  window.addEventListener('load', startIntro);
  if (document.readyState === 'complete') startIntro();

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);
  relayout();
})();
