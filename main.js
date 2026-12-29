(function () {
  "use strict";
  document.documentElement.classList.add("js");
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // ---------------------------------------------------------------- words
  // For what is written by this file; the rest is in index.html and lang-vi.js.
  var WORDS = {
    en: {
      noLink: "The Steam page is not linked yet. Put the app id into config.js.",
      slots: { muzzle: "Muzzle", sight: "Sight", under: "Underbarrel", mag: "Magazine", stock: "Stock" },
      mods: { supp: "Suppressor", comp: "Compensator", lbarrel: "Long barrel", reddot: "Red dot", scope4: "4x scope", scope8: "8x scope", vgrip: "Vertical grip", agrip: "Angled grip", laser: "Laser", light: "Flashlight", xmag: "Extended", fmag: "Fast", hstock: "Heavy", lstock: "Light" },
      stats: { damage: "Damage", range: "Range", spread: "Spread", recoil: "Recoil", mag: "Magazine", reload: "Reload", noise: "Noise", weight: "Weight" }
    },
    vi: {
      noLink: "Chưa có link trang Steam. Điền app id vào file config.js.",
      slots: { muzzle: "Đầu nòng", sight: "Ống ngắm", under: "Dưới nòng", mag: "Băng đạn", stock: "Báng súng" },
      mods: { supp: "Giảm thanh", comp: "Bù giật", lbarrel: "Nòng dài", reddot: "Chấm đỏ", scope4: "Kính 4x", scope8: "Kính 8x", vgrip: "Tay cầm đứng", agrip: "Tay cầm nghiêng", laser: "Laser", light: "Đèn pin", xmag: "Mở rộng", fmag: "Thay nhanh", hstock: "Báng nặng", lstock: "Báng nhẹ" },
      stats: { damage: "Sát thương", range: "Tầm bắn", spread: "Độ tản", recoil: "Độ giật", mag: "Băng đạn", reload: "Nạp đạn", noise: "Tiếng ồn", weight: "Cân nặng" }
    }
  };
  var ARIA = { "bench.tabs": "Chọn súng", "floors": "Chọn tầng", "sky.tabs": "Chọn thời tiết" };
  var TITLE = { en: document.title, vi: "Project Extraction: game bắn súng extraction góc nhìn từ trên xuống" };
  var lang = "en";
  $$("[data-t]").forEach(function (e) { e._en = e.textContent; });
  $$("[data-t-alt]").forEach(function (e) { e._en = e.alt; });
  $$("[data-t-aria]").forEach(function (e) { e._en = e.getAttribute("aria-label"); });

  function speak(to) {
    lang = to === "vi" ? "vi" : "en";
    var vi = lang === "vi";
    document.documentElement.lang = lang;
    document.title = TITLE[lang];
    $$("[data-t]").forEach(function (e) { e.textContent = vi && window.VI[e.dataset.t] || e._en; });
    $$("[data-t-alt]").forEach(function (e) { e.alt = vi && window.VI[e.dataset.tAlt] || e._en; });
    $$("[data-t-aria]").forEach(function (e) { e.setAttribute("aria-label", vi && ARIA[e.dataset.tAria] || e._en); });
    $$("[data-lang]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.lang === lang)); });
    drawBench();
    measure();
  }
  $$("[data-lang]").forEach(function (b) {
    b.addEventListener("click", function () {
      try { localStorage.setItem("lang", b.dataset.lang); } catch (e) { /* private window */ }
      speak(b.dataset.lang);
    });
  });

  // ---------------------------------------------------------------- the Steam link, see config.js
  var id = String((window.SITE || {}).steamAppId || "").trim();
  var known = /^\d+$/.test(id) && id !== "480";          // 480 is Valve's test app
  var toast = $(".toast"), toastTimer = 0;
  $$("[data-wishlist]").forEach(function (a) {
    if (known) {
      a.href = "https://store.steampowered.com/app/" + id + "/";
      a.target = "_blank";
      a.rel = "noopener";
      return;
    }
    a.addEventListener("click", function (e) {
      e.preventDefault();
      toast.textContent = WORDS[lang].noLink;
      toast.hidden = false;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toast.hidden = true; }, 5000);
    });
  });

  // ---------------------------------------------------------------- how far it is to the exit
  var far = $("#far"), end = $("#wishlist"), waiting = false;
  function measure() {
    waiting = false;
    var left = Math.max(0, end.getBoundingClientRect().top - innerHeight * 0.35);
    far.textContent = Math.round(left / 10).toLocaleString(lang) + " m";
    document.body.classList.toggle("at-exit", left < 1);
  }
  function soon() { if (!waiting) { waiting = true; requestAnimationFrame(measure); } }
  addEventListener("scroll", soon, { passive: true });
  addEventListener("resize", soon);
  addEventListener("load", soon);

  // ---------------------------------------------------------------- floors and weather
  function choose(buttons, picture, path) {
    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        buttons.forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
        picture.src = path(b);
      });
    });
  }
  choose($$("[data-floor]"), $("#floor"), function (b) { return "img/maps/" + b.dataset.floor + ".webp"; });
  choose($$("[data-sky]"), $("#sky"), function (b) { return "img/shots/weather" + b.dataset.sky + ".webp"; });

  // ---------------------------------------------------------------- the gun bench: like stats_of() and parts_on() in lootdata.py
  var SLOTS = ["muzzle", "sight", "under", "mag", "stock"];
  var STATS = [["damage", 1, 0], ["range", 1, 0], ["mag", 1, 0], ["spread", 0, 1], ["recoil", 0, 1], ["reload", 0, 1], ["noise", 0, 0], ["weight", 0, 1]];   // name, is more better, digits
  var MODS = window.GUNS.mods;
  var guns = ["m4", "akm", "vector", "awm"];
  var gun = "m4";
  var on = { m4: { muzzle: "supp", sight: "reddot", under: "vgrip" }, akm: {}, vector: {}, awm: {} };
  var most = {};
  STATS.forEach(function (s) { most[s[0]] = Math.max.apply(null, guns.map(function (g) { return window.GUNS[g].base[s[0]]; })); });
  most.damage = 100;                       // the AWM is far above all others, its bar is simply full
  most.mag = 45;

  function stats(g, mods) {
    var out = {}, base = window.GUNS[g].base;
    Object.keys(base).forEach(function (k) { out[k] = base[k]; });
    mods.forEach(function (m) {
      Object.keys(out).forEach(function (k) {
        if (k === "weight") { out.weight += MODS[m].weight || 0; } else if (MODS[m][k]) { out[k] *= MODS[m][k]; }
      });
    });
    out.mag = Math.floor(out.mag + 0.5);
    return out;
  }
  function make(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (text !== undefined) { e.textContent = text; }
    return e;
  }
  function drawBench(focus) {
    var data = window.GUNS[gun], w = WORDS[lang], worn = on[gun];
    var tabs = $(".bench-tabs"), mat = $(".bench-gun"), list = $(".bench-stats"), slots = $(".bench-slots");
    tabs.textContent = mat.textContent = list.textContent = slots.textContent = "";
    guns.forEach(function (g) {
      var b = make("button", "", window.GUNS[g].name);
      b.type = "button"; b.dataset.key = "gun-" + g;
      b.setAttribute("aria-pressed", String(g === gun));
      b.addEventListener("click", function () { gun = g; drawBench("gun-" + g); });
      tabs.appendChild(b);
    });
    mat.style.setProperty("--w", data.canvas[0]);
    mat.style.setProperty("--h", data.canvas[1]);
    mat.setAttribute("aria-label", data.name);
    ["body"].concat(SLOTS.map(function (s) { return worn[s] || s; })).forEach(function (part) {
      if (data.parts.indexOf(part) < 0) { return; }
      var i = make("img");
      i.alt = ""; i.src = "img/guns/" + gun + "_" + part + ".png";
      mat.appendChild(i);
    });
    var now = stats(gun, SLOTS.filter(function (s) { return worn[s]; }).map(function (s) { return worn[s]; }));
    STATS.forEach(function (s) {
      var k = s[0], v = now[k], b = data.base[k], row = make("div");
      var d = Math.abs(v - b) < 0.001 ? "" : (v > b) === !!s[1] ? "good" : "bad";
      row.className = d;
      row.appendChild(make("dt", "", w.stats[k]));
      var bar = make("i"); bar.style.setProperty("--v", Math.min(1, v / most[k]));
      var dd = make("dd", "", v.toLocaleString(lang, { minimumFractionDigits: s[2], maximumFractionDigits: s[2] }));
      row.appendChild(bar); row.appendChild(dd); list.appendChild(row);
    });
    SLOTS.forEach(function (s) {
      var kinds = Object.keys(MODS).filter(function (m) { return MODS[m].slot === s && data.kinds.indexOf(m) >= 0; });
      if (!kinds.length) { return; }
      var box = make("fieldset"); box.appendChild(make("legend", "", w.slots[s]));
      kinds.forEach(function (m) {
        var b = make("button", "", w.mods[m]);
        b.type = "button"; b.dataset.key = m;
        b.setAttribute("aria-pressed", String(worn[s] === m));
        b.addEventListener("click", function () { worn[s] = worn[s] === m ? "" : m; drawBench(m); });
        box.appendChild(b);
      });
      slots.appendChild(box);
    });
    if (focus) { var f = $('#bench [data-key="' + focus + '"]'); if (f) { f.focus({ preventScroll: true }); } }
  }

  // ---------------------------------------------------------------- animated sprites only while they are seen
  if ("IntersectionObserver" in window) {
    var eyes = new IntersectionObserver(function (seen) {
      seen.forEach(function (s) { s.target.classList.toggle("asleep", !s.isIntersecting); });
    });
    $$(".sprite, .belt").forEach(function (e) { eyes.observe(e); });
  }

  var asked = /[?&]lang=(en|vi)\b/.exec(location.search), kept = null;
  try { kept = localStorage.getItem("lang"); } catch (e) { /* private window */ }
  speak(asked ? asked[1] : kept || "en");
})();
