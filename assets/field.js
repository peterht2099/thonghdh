/* Hero ground: a character field on an 8 by 16 cell.
   Density follows the LyN case's Add-to-cart rate, 4.10% on 04/09 to 18.50% on D-Day 09/09,
   so the field is quiet at the left and densest at the right edge.
   With a fine pointer, the cursor is a lens: glyphs around it rise a few
   steps on the ramp, so the visitor "reads" the data under the cursor. Only the cells under
   the old and new lens are repainted each frame. */
(function () {
  "use strict";
  var canvas = document.getElementById("fieldCanvas");
  if (!canvas || !canvas.getContext) return;
  var hero = canvas.parentElement;
  var RAMP = " .:-=+*#%@";
  var CW = 8, CH = 16, R = 180, BOOST = 0.95;
  var SERIES = [4.10, 7.80, 13.45, 18.50];
  var ctx = null, cols = 0, rows = 0, levels = null, tints = [];
  var lens = null, target = null, lastBox = null, raf = 0;

  function css(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
  function hash(x, y) { var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); }
  function noise(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function ramp(t) {
    var pos = t * (SERIES.length - 1), i = Math.min(SERIES.length - 2, Math.floor(pos)), f = pos - i;
    var v = SERIES[i] + (SERIES[i + 1] - SERIES[i]) * f;
    return (v - SERIES[0]) / (SERIES[SERIES.length - 1] - SERIES[0]);
  }
  /* the old CSS mask, baked in: transparent at the left edge, full from 46% */
  function fade(x) { var t = Math.min(1, x / 0.46); return t * t * (3 - 2 * t); }

  function compute() {
    var rect = canvas.getBoundingClientRect();
    var W = Math.max(1, Math.round(rect.width)), H = Math.max(1, Math.round(rect.height));
    var dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = "12px " + (css("--font-outlier") || "monospace");
    ctx.textBaseline = "top";
    tints = [css("--color-glyph-1"), css("--color-glyph-2"), css("--color-glyph-3"), css("--color-glyph-4"), css("--color-accent-deep")];
    cols = Math.ceil(W / CW); rows = Math.ceil(H / CH);
    levels = new Float32Array(cols * rows);
    var narrow = window.matchMedia("(max-width: 40rem)").matches;
    for (var r = 0; r < rows; r++) {
      var vy = 1 - Math.abs(r / rows - 0.35) * 1.4;
      for (var c = 0; c < cols; c++) {
        var x = c / cols;
        var base = ramp(x) * Math.max(0, vy);
        var n = noise(c * 0.16, r * 0.34) * 0.75 + hash(c, r) * 0.25;
        var level = Math.max(0, Math.min(1, base * (0.35 + n * 0.9) - (1 - x) * 0.12));
        if (x < 0.5) level *= 0.4 * (x / 0.5);
        if (!narrow) level *= fade(x);
        levels[r * cols + c] = level;
      }
    }
  }

  function boostAt(c, r) {
    if (!lens) return 0;
    var dx = c * CW + CW / 2 - lens.x, dy = r * CH + CH / 2 - lens.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    if (d >= R) return 0;
    var k = 1 - d / R;
    return BOOST * Math.pow(k, 1.4) * (0.6 + hash(c + 7, r + 3) * 0.4);
  }
  function paintCell(c, r) {
    var l = levels[r * cols + c] + boostAt(c, r);
    if (l > 1) l = 1;
    var idx = Math.floor(l * (RAMP.length - 1));
    if (idx < 1) return;
    ctx.fillStyle = tints[Math.min(tints.length - 1, Math.floor(l * tints.length))];
    ctx.fillText(RAMP.charAt(idx), c * CW, r * CH + 1);
  }
  function paintBox(b) {
    ctx.clearRect(b.c0 * CW, b.r0 * CH, (b.c1 - b.c0 + 1) * CW, (b.r1 - b.r0 + 1) * CH);
    for (var r = b.r0; r <= b.r1; r++) for (var c = b.c0; c <= b.c1; c++) paintCell(c, r);
  }
  function drawAll() {
    if (!cols) return;
    paintBox({ c0: 0, c1: cols - 1, r0: 0, r1: rows - 1 });
  }
  function boxFor(p) {
    return {
      c0: Math.max(0, Math.floor((p.x - R) / CW)), c1: Math.min(cols - 1, Math.ceil((p.x + R) / CW)),
      r0: Math.max(0, Math.floor((p.y - R) / CH)), r1: Math.min(rows - 1, Math.ceil((p.y + R) / CH))
    };
  }
  function union(a, b) {
    if (!a) return b;
    if (!b) return a;
    return { c0: Math.min(a.c0, b.c0), c1: Math.max(a.c1, b.c1), r0: Math.min(a.r0, b.r0), r1: Math.max(a.r1, b.r1) };
  }

  /* the lens trails the pointer a little, so it glides instead of snapping */
  function frame() {
    raf = 0;
    if (!target) {
      lens = null;
      if (lastBox) { paintBox(lastBox); lastBox = null; }
      return;
    }
    if (!lens) lens = { x: target.x, y: target.y };
    lens.x += (target.x - lens.x) * glide;
    lens.y += (target.y - lens.y) * glide;
    var nb = boxFor(lens);
    paintBox(union(lastBox, nb));
    lastBox = nb;
    if (Math.abs(target.x - lens.x) > 0.5 || Math.abs(target.y - lens.y) > 0.5) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  /* the lens is direct feedback to the pointer, not autoplay motion, so it stays on under
     reduced motion; it only stops gliding and snaps to the cursor */
  var glide = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0.22;
  function enableLens() {
    var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!fine || !hero) return;
    hero.addEventListener("pointermove", function (e) {
      if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      var rect = canvas.getBoundingClientRect();
      target = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      kick();
    }, { passive: true });
    hero.addEventListener("pointerleave", function () { target = null; kick(); });
  }

  var timer;
  function rebuild() { compute(); lastBox = null; drawAll(); }
  function schedule() { clearTimeout(timer); timer = setTimeout(rebuild, 120); }
  var started = false;
  var go = function () {
    if (started) return;
    started = true;
    rebuild();
    window.addEventListener("resize", schedule);
    enableLens();
  };
  if (document.fonts && document.fonts.load) {
    document.fonts.load('12px "JetBrains Mono"').then(go, go);
  } else { go(); }
})();
