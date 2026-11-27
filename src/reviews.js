/* Footer review strip: adds live 5-star Google reviews from /api/reviews/ to any written into
   the page from reviews.json, then runs them as a seamless loop sized to the screen width.
   Without JavaScript, or with "reduce motion" on, the cards sit in a row people can swipe. */
(function () {
  var sec = document.getElementById("reviews");
  if (!sec) return;
  var vp = sec.querySelector(".rv-viewport");
  var track = sec.querySelector(".rv-track");
  var sum = sec.querySelector(".rv-sum");
  var attr = sec.querySelector(".rv-attr");
  if (!vp || !track) return;

  var SPEED = 32; // pixels per second
  var mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var lastW = 0;

  function esc(t) {
    return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function safeUrl(u) { return /^https:\/\//.test(u || "") ? u : ""; }

  function card(r) {
    var who = safeUrl(r.profile)
      ? '<a href="' + esc(r.profile) + '" target="_blank" rel="noopener nofollow">' + esc(r.name) + "</a>"
      : esc(r.name);
    var src = safeUrl(r.link)
      ? '<a href="' + esc(r.link) + '" target="_blank" rel="noopener nofollow">Google review</a>'
      : "Google review";
    return '<figure class="rv-card"><span class="rv-stars" role="img" aria-label="5 out of 5 stars">★★★★★</span>' +
      "<blockquote><p>" + esc(r.text) + "</p></blockquote>" +
      "<figcaption><b>" + who + "</b><span>" + src + (r.when ? " · " + esc(r.when) : "") + "</span></figcaption></figure>";
  }

  function originals() {
    return Array.prototype.filter.call(track.children, function (c) { return !c.classList.contains("rv-clone"); });
  }

  function layout() {
    Array.prototype.slice.call(track.querySelectorAll(".rv-clone")).forEach(function (c) { c.remove(); });
    track.classList.remove("rv-anim");
    vp.classList.remove("rv-running");
    var cards = originals();
    vp.hidden = !cards.length;
    if (!cards.length) return;
    lastW = vp.clientWidth;
    // Reduced motion, or too few reviews to loop without looking repetitive: leave a swipeable row.
    if ((mq && mq.matches) || cards.length < 3) return;

    var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    var baseW = 0;
    cards.forEach(function (c) { baseW += c.getBoundingClientRect().width + gap; });
    if (!baseW) return;
    // One "set" is the cards repeated until it is at least a screen wide; two sets make the loop.
    var reps = Math.max(1, Math.ceil(lastW / baseW));
    var frag = document.createDocumentFragment();
    for (var i = 1; i < reps * 2; i++) {
      cards.forEach(function (c) {
        var k = c.cloneNode(true);
        k.classList.add("rv-clone");
        k.setAttribute("aria-hidden", "true");
        Array.prototype.forEach.call(k.querySelectorAll("a"), function (a) { a.tabIndex = -1; });
        frag.appendChild(k);
      });
    }
    track.appendChild(frag);
    var shift = baseW * reps;
    track.style.setProperty("--rv-shift", shift + "px");
    track.style.setProperty("--rv-secs", (shift / SPEED).toFixed(1) + "s");
    track.classList.add("rv-anim");
    vp.classList.add("rv-running");
  }

  function addLive(data) {
    if (!data || !data.ok) return;
    if (sum && data.rating && data.count) {
      sum.textContent = data.rating.toFixed(1) + " out of 5 from " + data.count + " Google reviews";
      sum.hidden = false;
    }
    var live = (data.reviews || []).filter(function (r) { return r && r.name && r.text; });
    if (!live.length) return;
    // Drop manual entries that repeat a live review (same opening words, or same first name + initial).
    function textKey(t) { return String(t).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 40); }
    function nameKey(n) {
      var p = String(n).toLowerCase().replace(/[^a-z\s]/g, "").trim().split(/\s+/);
      return p[0] + (p[1] ? p[1].charAt(0) : "");
    }
    var seen = {};
    live.forEach(function (r) { seen["t" + textKey(r.text)] = 1; seen["n" + nameKey(r.name)] = 1; });
    originals().forEach(function (c) {
      var b = c.querySelector("figcaption b"), q = c.querySelector("blockquote");
      if ((q && seen["t" + textKey(q.textContent)]) || (b && seen["n" + nameKey(b.textContent)])) c.remove();
    });
    track.insertAdjacentHTML("afterbegin", live.map(card).join(""));
    if (attr) attr.hidden = false;
    layout();
  }

  function load() {
    var src = sec.getAttribute("data-src");
    if (!src || !window.fetch) return;
    fetch(src, { headers: { Accept: "application/json" } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(addLive)
      .catch(function () {});
  }

  layout();

  // Fetch the live reviews as the footer comes near the screen; pause the loop while it is off screen.
  if ("IntersectionObserver" in window) {
    var asked = false;
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting && !asked) { asked = true; load(); }
      });
    }, { rootMargin: "800px 0px" }).observe(sec);
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { track.classList.toggle("rv-off", !e.isIntersecting); });
    }).observe(vp);
  } else {
    load();
  }

  var t;
  window.addEventListener("resize", function () {
    clearTimeout(t);
    t = setTimeout(function () { if (vp.clientWidth !== lastW) layout(); }, 150);
  });
  if (mq && mq.addEventListener) mq.addEventListener("change", layout);
  // Touch: hold to pause (needs a listener for :active to apply on iOS).
  vp.addEventListener("touchstart", function () {}, { passive: true });
})();
