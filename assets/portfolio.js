/* ============================================================
   Portfolio v2 — Ho Dac Hieu Thong
   Theme system, motion, segmented tabs, martech tools
   ============================================================ */
(function () {
  "use strict";

  var html = document.documentElement;

  /* escape user-supplied text before it is inserted as innerHTML */
  var ESC_MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ESC_MAP[c]; });
  }
  /* robust number parser: handles en (1,234.56) and vi/eu (1.234,56) grouping */
  function parseNum(v) {
    var s = String(v == null ? "" : v).trim().replace(/[^\d.,\-]/g, "");
    if (!s) return 0;
    var neg = /^-/.test(s);
    s = s.replace(/-/g, "");
    var commas = (s.match(/,/g) || []).length;
    var dots = (s.match(/\./g) || []).length;
    var dec = null;
    if (commas && dots) {
      dec = s.lastIndexOf(",") > s.lastIndexOf(".") ? "," : ".";
    } else if (commas === 1 || dots === 1) {
      var sep = commas ? "," : ".";
      var after = s.length - s.lastIndexOf(sep) - 1;
      if (after !== 3) dec = sep;
    }
    var intPart, frac = "";
    if (dec) {
      var li = s.lastIndexOf(dec);
      intPart = s.slice(0, li).replace(/[.,]/g, "");
      frac = s.slice(li + 1).replace(/[.,]/g, "");
    } else {
      intPart = s.replace(/[.,]/g, "");
    }
    var val = parseFloat((intPart || "0") + (frac ? "." + frac : ""));
    if (!isFinite(val)) return 0;
    return neg ? -val : val;
  }

  /* ==========================================================
     THEME
     ========================================================== */
  function currentDark() { return html.dataset.theme === "dark"; }

  var segMovers = [];
  function positionAllSegs() {
    segMovers.forEach(function (fn) { fn(); });
  }
  window.addEventListener("resize", positionAllSegs);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { positionAllSegs(); });
  }

  window.drawVelocity = null; /* gán sau bởi command center */

  function applyTheme(dark, opts) {
    opts = opts || {};
    dark = !!dark;
    if (dark === currentDark()) return;

    var toggle = document.getElementById("themeToggle");
    var rect = toggle ? toggle.getBoundingClientRect() : null;
    var x = opts.x != null ? opts.x : (rect ? rect.left + rect.width / 2 : window.innerWidth - 60);
    var y = opts.y != null ? opts.y : (rect ? rect.top + rect.height / 2 : 44);

    function commit() {
      html.dataset.theme = dark ? "dark" : "light";
      try { localStorage.setItem("hd-theme", dark ? "dark" : "light"); } catch (e) {}
      if (toggle) toggle.setAttribute("aria-pressed", String(dark));
    }
    function after() {
      window.dispatchEvent(new Event("themechange"));
      if (typeof window.drawVelocity === "function") window.drawVelocity();
      positionAllSegs();
    }

    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches || html.dataset.motion === "off";
    if (document.startViewTransition && !reduce) {
      html.style.setProperty("--vt-x", Math.round(x) + "px");
      html.style.setProperty("--vt-y", Math.round(y) + "px");
      html.classList.add("theme-switching");
      var vt = document.startViewTransition(commit);
      vt.ready.then(function () {
        var r = Math.hypot(
          Math.max(x, window.innerWidth - x),
          Math.max(y, window.innerHeight - y)
        );
        document.documentElement.animate(
          {
            clipPath: [
              "circle(0px at " + x + "px " + y + "px)",
              "circle(" + r + "px at " + x + "px " + y + "px)"
            ]
          },
          {
            duration: 520,
            easing: "cubic-bezier(.3,.1,.3,1)",
            pseudoElement: "::view-transition-new(root)"
          }
        );
      }).catch(function () {});
      vt.finished.then(function () {
        html.classList.remove("theme-switching");
        after();
      }, function () {
        html.classList.remove("theme-switching");
        after();
      });
    } else {
      html.classList.add("theme-fade");
      commit();
      window.setTimeout(function () {
        html.classList.remove("theme-fade");
        after();
      }, 380);
    }
  }
  window.applyTheme = applyTheme;

  window.applyAccent = function (name) {
    if (name === "terracotta" || name === "indigo") {
      if (html.dataset.accent === name) return;
      html.dataset.accent = name;
    } else {
      if (!html.dataset.accent || html.dataset.accent === "forest") return;
      delete html.dataset.accent;
    }
    try { localStorage.setItem("hd-accent", name || "forest"); } catch (e) {}
  };

  window.applyMotion = function (m) {
    if (m !== "rich" && m !== "subtle" && m !== "off") return;
    if (html.dataset.motion === m) return;
    html.dataset.motion = m;
    try { localStorage.setItem("hd-motion", m); } catch (e) {}
    if (m === "off") {
      document.querySelectorAll(".reveal:not(.in)").forEach(function (el) { el.classList.add("in"); });
      if (typeof window.drawVelocity === "function") window.drawVelocity();
    }
  };

  window.applyRadius = function (r) {
    if (r !== "sharp" && r !== "soft" && r !== "pill") return;
    if (html.dataset.radius === r) return;
    html.dataset.radius = r;
    try { localStorage.setItem("hd-radius", r); } catch (e) {}
  };

  var themeToggle = document.getElementById("themeToggle");
  if (themeToggle) {
    themeToggle.setAttribute("aria-pressed", String(currentDark()));
    themeToggle.addEventListener("click", function (e) {
      applyTheme(!currentDark(), { x: e.clientX, y: e.clientY });
    });
  }

  /* ==========================================================
     NAV: progress, scrolled, active link, drawer
     ========================================================== */
  var progress = document.getElementById("progress");
  var nav = document.getElementById("nav");

  function onScroll() {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    var pct = max > 0 ? (h.scrollTop / max) * 100 : 0;
    if (progress) progress.style.width = pct + "%";
    if (nav) nav.classList.toggle("scrolled", h.scrollTop > 12);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  var burger = document.getElementById("navBurger");
  var drawer = document.getElementById("navDrawer");
  if (burger && drawer) {
    burger.addEventListener("click", function () {
      var open = drawer.classList.toggle("open");
      burger.classList.toggle("open", open);
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Đóng menu" : "Mở menu");
    });
    drawer.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        drawer.classList.remove("open");
        burger.classList.remove("open");
        burger.setAttribute("aria-expanded", "false");
        burger.setAttribute("aria-label", "Mở menu");
      });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && drawer.classList.contains("open")) {
        drawer.classList.remove("open");
        burger.classList.remove("open");
        burger.setAttribute("aria-expanded", "false");
        burger.setAttribute("aria-label", "Mở menu");
      }
    });
  }

  var navLinks = document.querySelectorAll(".nav-links a");
  var navSections = [];
  navLinks.forEach(function (link) {
    var id = link.getAttribute("href").slice(1);
    var section = document.getElementById(id);
    if (section) navSections.push({ link: link, section: section });
  });
  if ("IntersectionObserver" in window && navSections.length) {
    var navObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          navLinks.forEach(function (l) { l.classList.remove("active"); });
          var match = navSections.filter(function (s) { return s.section === entry.target; })[0];
          if (match) match.link.classList.add("active");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    navSections.forEach(function (s) { navObserver.observe(s.section); });
  }

  /* ==========================================================
     REVEAL + STAGGER
     ========================================================== */
  document.querySelectorAll("[data-stagger]").forEach(function (group) {
    Array.prototype.forEach.call(group.children, function (child, i) {
      if (child.classList.contains("reveal")) {
        child.style.transitionDelay = (i * 70) + "ms";
      }
    });
  });

  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -60px 0px" });
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }

  /* ==========================================================
     COUNTERS
     ========================================================== */
  function animateCount(el) {
    var target = parseFloat(el.dataset.target);
    var decimals = parseInt(el.dataset.decimals || "0", 10);
    var prefix = el.dataset.prefix || "";
    var suffix = el.dataset.suffix || "";
    var duration = 1100;
    var start = null;
    function step(now) {
      if (start === null) start = now;
      var p = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      var value = target * eased;
      el.textContent = prefix + value.toLocaleString("en-US", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      }) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  var counters = document.querySelectorAll(".count");
  if ("IntersectionObserver" in window) {
    var countObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCount(entry.target);
          countObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { countObserver.observe(el); });
  } else {
    counters.forEach(animateCount);
  }

  /* ==========================================================
     SEGMENTED CONTROL (case tabs + tool tabs)
     ========================================================== */
  function initSeg(container, onSelect) {
    var btns = container.querySelectorAll(".seg-btn");
    var ind = document.createElement("span");
    ind.className = "seg-ind";
    ind.setAttribute("aria-hidden", "true");
    container.appendChild(ind);

    function move() {
      var b = container.querySelector(".seg-btn.active");
      if (!b) { ind.style.opacity = "0"; return; }
      ind.style.opacity = "1";
      ind.style.left = b.offsetLeft + "px";
      ind.style.width = b.offsetWidth + "px";
    }

    btns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        btns.forEach(function (x) { x.classList.remove("active"); });
        btn.classList.add("active");
        move();
        if (onSelect) onSelect(btn);
      });
    });

    requestAnimationFrame(function () { requestAnimationFrame(move); });
    segMovers.push(move);
    return move;
  }

  var caseTabs = document.getElementById("caseTabs");
  if (caseTabs) {
    initSeg(caseTabs, function (btn) {
      var target = document.getElementById(btn.dataset.case);
      document.querySelectorAll(".case-panel").forEach(function (p) { p.classList.remove("active"); });
      if (target) target.classList.add("active");
    });
  }

  var toolTabs = document.getElementById("toolTabs");
  if (toolTabs) {
    initSeg(toolTabs, function (btn) {
      var target = document.getElementById(btn.dataset.tool);
      document.querySelectorAll(".tool-panel").forEach(function (p) { p.classList.remove("active"); });
      if (target) target.classList.add("active");
      if (btn.dataset.tool === "tool3") cmdResume();
      else cmdPause();
    });
  }

  /* ==========================================================
     EXPERIENCE ACCORDION
     ========================================================== */
  document.querySelectorAll(".exp-head").forEach(function (head) {
    head.addEventListener("click", function () {
      var item = head.parentElement;
      var isOpen = item.classList.contains("open");
      item.classList.toggle("open", !isOpen);
      head.setAttribute("aria-expanded", String(!isOpen));
    });
  });

  /* ==========================================================
     CLIENT FILTER
     ========================================================== */
  var chips = document.querySelectorAll(".chip");
  var cards = document.querySelectorAll(".client-card");
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      chips.forEach(function (c) { c.classList.remove("active"); });
      chip.classList.add("active");
      var filter = chip.dataset.filter;
      cards.forEach(function (card) {
        var show = filter === "all" || card.dataset.type === filter;
        card.classList.toggle("hidden", !show);
      });
    });
  });

  /* ==========================================================
     TYPING — campaign naming convention
     ========================================================== */
  var typeTarget = document.getElementById("typeTarget");
  if (typeTarget) {
    var typeStrings = [
      "AND_GP_FB_SUB_PROS_060326",
      "IOS_COS_TT_SUB_RET_090926",
      "AND_GP_TT_SUB_PROS_201026"
    ];
    var ti = 0, tj = typeStrings[0].length, tDel = true;
    function typeTick() {
      if (html.dataset.motion === "off") { typeTarget.textContent = typeStrings[0]; return; }
      var s = typeStrings[ti];
      if (tDel) {
        tj--;
        if (tj <= 0) {
          tDel = false;
          ti = (ti + 1) % typeStrings.length;
        }
      } else {
        tj++;
        if (tj >= typeStrings[ti].length) {
          tDel = true;
          typeTarget.textContent = typeStrings[ti];
          window.setTimeout(typeTick, 2200);
          return;
        }
      }
      typeTarget.textContent = typeStrings[ti].slice(0, Math.max(0, tj));
      window.setTimeout(typeTick, tDel ? 34 : 64);
    }
    window.setTimeout(typeTick, 1800);
  }

  /* ==========================================================
     TOOL 1: CAMPAIGN STRUCTURE PLANNER
     ========================================================== */
  (function () {
    var cpPlan = document.getElementById("cpPlan");
    var cpUsed = document.getElementById("cpUsed");
    var cpRemain = document.getElementById("cpRemain");
    if (!cpPlan) return;

    var osSlider = document.getElementById("osSlider");
    var audSlider = document.getElementById("audSlider");
    var agSlider = document.getElementById("agSlider");
    var cpOS = document.getElementById("cpOS");
    var cpDate = document.getElementById("cpDate");
    var cpUnit = document.getElementById("cpUnit");
    var cpChannel = document.getElementById("cpChannel");
    var cpObj = document.getElementById("cpObj");
    var cpAud = document.getElementById("cpAud");
    var cpNamePreview = document.getElementById("cpNamePreview");
    var cpAdSetInput = document.getElementById("cpAdSetInput");
    var cpAddAdSet = document.getElementById("cpAddAdSet");
    var cpAdSetList = document.getElementById("cpAdSetList");
    var cpCreate = document.getElementById("cpCreate");
    var cpExport = document.getElementById("cpExport");
    var cpClear = document.getElementById("cpClear");
    var cpOpMap = document.getElementById("cpOpMap");

    var campaigns = [];
    var currentAdSets = [];

    function formatVND(n) { return Math.round(n).toLocaleString("en-US"); }

    function updateBudget() {
      var plan = parseFloat(cpPlan.value) || 0;
      var used = parseFloat(cpUsed.value) || 0;
      var remain = Math.max(0, plan - used);
      cpRemain.textContent = formatVND(remain);

      var osPct = parseInt(osSlider.value, 10);
      var audPct = parseInt(audSlider.value, 10);
      var agPct = parseInt(agSlider.value, 10);

      document.getElementById("osA").textContent = osPct + "%";
      document.getElementById("osI").textContent = (100 - osPct) + "%";
      document.getElementById("osAv").textContent = formatVND(remain * osPct / 100);
      document.getElementById("osIv").textContent = formatVND(remain * (100 - osPct) / 100);

      document.getElementById("audRet").textContent = audPct + "%";
      document.getElementById("audPros").textContent = (100 - audPct) + "%";
      document.getElementById("audRetV").textContent = formatVND(remain * audPct / 100);
      document.getElementById("audProsV").textContent = formatVND(remain * (100 - audPct) / 100);

      document.getElementById("agGp").textContent = agPct + "%";
      document.getElementById("agCos").textContent = (100 - agPct) + "%";
      document.getElementById("agGpV").textContent = formatVND(remain * agPct / 100);
      document.getElementById("agCosV").textContent = formatVND(remain * (100 - agPct) / 100);
    }

    function updateName() {
      var date = cpDate.value || "000000";
      var name = [cpOS.value, cpUnit.value, cpChannel.value, cpObj.value, cpAud.value, date].join("_");
      cpNamePreview.textContent = name;
      return name;
    }

    function renderAdSetList() {
      if (currentAdSets.length === 0) {
        cpAdSetList.innerHTML = '<span style="font-family:var(--font-mono);font-size:12.5px;color:var(--muted)">Chưa có ad set</span>';
        return;
      }
      cpAdSetList.innerHTML = currentAdSets.map(function (a, i) {
        return '<span class="adset-chip">' + esc(a) +
          ' <button data-i="' + i + '" class="adset-del" type="button" aria-label="Xóa ad set">×</button></span>';
      }).join("");
      cpAdSetList.querySelectorAll(".adset-del").forEach(function (btn) {
        btn.addEventListener("click", function () {
          currentAdSets.splice(parseInt(btn.dataset.i, 10), 1);
          renderAdSetList();
        });
      });
    }

    function renderOpMap() {
      if (campaigns.length === 0) {
        cpOpMap.innerHTML = '<p class="opmap-empty">Chưa có campaign nào. Điền form và bấm Tạo campaign.</p>';
        return;
      }
      cpOpMap.innerHTML = campaigns.map(function (c, ci) {
        var out = '<div class="opmap-camp">';
        out += '<div class="opmap-camp-top">';
        out += '<span class="opmap-camp-name">' + esc(c.name) + '</span>';
        out += '<button data-ci="' + ci + '" class="opmap-del" type="button" aria-label="Xóa campaign">×</button>';
        out += '</div>';
        if (c.adsets.length > 0) {
          c.adsets.forEach(function (a) {
            out += '<div class="opmap-adset">';
            out += '<div class="opmap-adset-name">' + esc(a) + '</div>';
            out += '<div class="opmap-ad">Ads</div>';
            out += '</div>';
          });
        } else {
          out += '<div class="opmap-adset"><div class="opmap-adset-name" style="color:var(--muted)">Chưa có ad set</div></div>';
        }
        out += '</div>';
        return out;
      }).join("");
      cpOpMap.querySelectorAll(".opmap-del").forEach(function (btn) {
        btn.addEventListener("click", function () {
          campaigns.splice(parseInt(btn.dataset.ci, 10), 1);
          renderOpMap();
        });
      });
    }

    function addAdSet() {
      var name = cpAdSetInput.value.trim();
      if (!name) return;
      currentAdSets.push(name);
      cpAdSetInput.value = "";
      renderAdSetList();
    }

    function createCampaign() {
      campaigns.push({ name: updateName(), adsets: currentAdSets.slice() });
      currentAdSets = [];
      renderAdSetList();
      renderOpMap();
    }

    function exportCSV() {
      var rows = [["Campaign", "Ad Set", "Ad"]];
      campaigns.forEach(function (c) {
        if (c.adsets.length === 0) rows.push([c.name, "", ""]);
        else c.adsets.forEach(function (a) { rows.push([c.name, a, "Ads"]); });
      });
      var csv = rows.map(function (r) {
        return r.map(function (v) {
          var s = String(v);
          /* neutralise spreadsheet formula injection (=, +, -, @, tab, CR) */
          if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
          return '"' + s.replace(/"/g, '""') + '"';
        }).join(",");
      }).join("\n");
      var blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "campaign_structure.csv";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    [cpPlan, cpUsed].forEach(function (el) { el.addEventListener("input", updateBudget); });
    [osSlider, audSlider, agSlider].forEach(function (el) { el.addEventListener("input", updateBudget); });
    [cpOS, cpUnit, cpChannel, cpObj, cpAud].forEach(function (el) { el.addEventListener("change", updateName); });
    cpDate.addEventListener("input", updateName);
    cpAddAdSet.addEventListener("click", addAdSet);
    cpAdSetInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); addAdSet(); }
    });
    cpCreate.addEventListener("click", createCampaign);
    cpExport.addEventListener("click", exportCSV);
    cpClear.addEventListener("click", function () {
      campaigns = [];
      currentAdSets = [];
      renderAdSetList();
      renderOpMap();
    });

    updateBudget();
    updateName();
    renderAdSetList();
    renderOpMap();
  })();

  /* ==========================================================
     TOOL 2: OPERATIONAL HIERARCHY DASHBOARD
     ========================================================== */
  (function () {
    var dashSample = document.getElementById("dashSample");
    var dashKpis = document.getElementById("dashKpis");
    var dashChartWrap = document.getElementById("dashChartWrap");
    if (!dashSample) return;

    var fbFile = document.getElementById("fbFile");
    var ttFile = document.getElementById("ttFile");
    var fbZone = document.getElementById("fbZone");
    var ttZone = document.getElementById("ttZone");
    var fbName = document.getElementById("fbName");
    var ttName = document.getElementById("ttName");

    var sample = {
      totalSpend: 432500000,
      totalSubs: 28410,
      avgCAC: 15222,
      avgCPM: 41300,
      byType: [
        { label: "RET", value: 168000000 },
        { label: "PROS", value: 152000000 },
        { label: "REM", value: 112500000 }
      ],
      channels: [
        { name: "GP", spend: 320000000, subs: 21000, cac: 15238 },
        { name: "COS", spend: 112500000, subs: 7410, cac: 15182 }
      ]
    };

    function formatShort(n) {
      if (n >= 1000000000) return (n / 1000000000).toFixed(1) + "B";
      if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
      if (n >= 1000) return (n / 1000).toFixed(0) + "K";
      return String(n);
    }

    /* parsed real uploads per platform (null until a valid file is read) */
    var uploads = { fb: null, tt: null };

    function normHead(s) {
      return String(s || "").toLowerCase().normalize("NFD")
        .replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").trim();
    }
    var RATIO_HINTS = ["per ", "cpa", "cpc", "cpm", "ctr", "roas", "rate", "ty le", "/", "%", "avg", "trung binh"];
    var COLS = {
      spend: ["amount spent", "spend", "chi phi", "chi tieu", "cost", "ngan sach", "budget"],
      subs: ["conversions", "conversion", "results", "result", "ket qua", "purchases", "purchase", "subs", "dang ky", "leads", "chuyen doi"],
      imp: ["impressions", "impression", "lan hien thi", "luot hien thi", "reach", "imp"]
    };
    function detectCols(headRow) {
      var found = { spend: -1, subs: -1, imp: -1 };
      headRow.forEach(function (h, ci) {
        var c = normHead(h);
        if (!c) return;
        var ratio = RATIO_HINTS.some(function (r) { return c.indexOf(r) !== -1; });
        if (ratio) return;
        for (var k in COLS) {
          if (found[k] !== -1) continue;
          if (COLS[k].some(function (al) { return c === al || c.indexOf(al) !== -1; })) { found[k] = ci; break; }
        }
      });
      return found;
    }
    function parseCSV(text) {
      var first = (text.split(/\r?\n/)[0] || "");
      var delim = ",";
      [",", ";", "\t"].forEach(function (d) {
        if (first.split(d).length > first.split(delim).length) delim = d;
      });
      var out = [], row = [], field = "", inQ = false, i, ch;
      for (i = 0; i < text.length; i++) {
        ch = text[i];
        if (inQ) {
          if (ch === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else inQ = false; }
          else field += ch;
        } else if (ch === '"') inQ = true;
        else if (ch === delim) { row.push(field); field = ""; }
        else if (ch === "\n") { row.push(field); field = ""; if (row.length > 1 || row[0] !== "") out.push(row); row = []; }
        else if (ch !== "\r") field += ch;
      }
      row.push(field);
      if (row.length > 1 || row[0] !== "") out.push(row);
      return out;
    }
    function processText(text) {
      var table = parseCSV(text);
      if (table.length < 2) return null;
      var map = detectCols(table[0]);
      if (map.spend === -1) return null;
      var agg = { spend: 0, subs: 0, imp: 0 };
      for (var i = 1; i < table.length; i++) {
        var r = table[i];
        agg.spend += parseNum(r[map.spend]);
        if (map.subs > -1) agg.subs += parseNum(r[map.subs]);
        if (map.imp > -1) agg.imp += parseNum(r[map.imp]);
      }
      return agg;
    }

    function buildFromUploads() {
      var chans = [];
      if (uploads.fb) chans.push({ name: "Facebook", spend: uploads.fb.spend, subs: uploads.fb.subs, imp: uploads.fb.imp });
      if (uploads.tt) chans.push({ name: "TikTok", spend: uploads.tt.spend, subs: uploads.tt.subs, imp: uploads.tt.imp });
      var totalSpend = 0, totalSubs = 0, totalImp = 0;
      chans.forEach(function (c) { totalSpend += c.spend; totalSubs += c.subs; totalImp += c.imp; });
      return {
        totalSpend: totalSpend,
        totalSubs: totalSubs,
        avgCAC: totalSubs > 0 ? Math.round(totalSpend / totalSubs) : 0,
        avgCPM: totalImp > 0 ? Math.round(totalSpend / totalImp * 1000) : 0,
        byType: chans.map(function (c) { return { label: c.name, value: c.spend }; }),
        channels: chans.map(function (c) {
          return { name: c.name, spend: c.spend, subs: c.subs, cac: c.subs > 0 ? Math.round(c.spend / c.subs) : 0 };
        })
      };
    }

    function renderDashboard(data) {
      document.getElementById("kpiSpend").textContent = formatShort(data.totalSpend);
      document.getElementById("kpiSubs").textContent = data.totalSubs.toLocaleString("en-US");
      document.getElementById("kpiCac").textContent = data.avgCAC ? data.avgCAC.toLocaleString("en-US") : "—";
      document.getElementById("kpiCpm").textContent = data.avgCPM ? data.avgCPM.toLocaleString("en-US") : "—";

      var vals = data.byType.map(function (b) { return b.value; });
      var maxVal = Math.max.apply(null, vals.length ? vals : [1]) || 1;
      document.getElementById("dashBars").innerHTML = data.byType.map(function (b, i) {
        var h = Math.round((b.value / maxVal) * 100);
        return '<div class="bar-col">' +
          '<div class="bar-val">' + formatShort(b.value) + '</div>' +
          '<div class="bar b' + ((i % 3) + 1) + '" style="height:' + h + '%"></div>' +
          '<div class="bar-label">' + esc(b.label) + '</div>' +
          '</div>';
      }).join("");

      document.getElementById("dashCompare").innerHTML = data.channels.map(function (c) {
        return '<tr><td>' + esc(c.name) + '</td><td>' + formatShort(c.spend) + '</td><td>' +
          c.subs.toLocaleString("en-US") + '</td><td>' + (c.cac ? c.cac.toLocaleString("en-US") : "—") + '</td></tr>';
      }).join("");

      dashKpis.style.display = "grid";
      dashChartWrap.style.display = "block";
    }

    function refresh() {
      renderDashboard((uploads.fb || uploads.tt) ? buildFromUploads() : sample);
    }

    dashSample.addEventListener("click", function () {
      uploads.fb = null;
      uploads.tt = null;
      fbZone.classList.add("has-file");
      ttZone.classList.add("has-file");
      fbName.textContent = "FB_RAW.csv (mẫu)";
      ttName.textContent = "TikTok_RAW.csv (mẫu)";
      renderDashboard(sample);
    });

    function handleFile(file, zone, nameEl, key) {
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        var agg = processText(String(reader.result));
        zone.classList.add("has-file");
        if (!agg) {
          nameEl.textContent = file.name + " — không đọc được cột chi phí";
          return;
        }
        uploads[key] = agg;
        nameEl.textContent = file.name;
        refresh();
      };
      reader.onerror = function () { nameEl.textContent = file.name + " — lỗi đọc file"; };
      reader.readAsText(file);
    }

    fbFile.addEventListener("change", function (e) { handleFile(e.target.files[0], fbZone, fbName, "fb"); });
    ttFile.addEventListener("change", function (e) { handleFile(e.target.files[0], ttZone, ttName, "tt"); });
  })();

  /* ==========================================================
     TOOL 3: UA COMMAND CENTER
     ========================================================== */
  var cmdStreamTimer = null;
  var velocityTimer = null;
  var velocityData = [];
  var cmdPaused = false;

  function cmdPause() {
    cmdPaused = true;
    var btn = document.getElementById("cmdPause");
    if (btn) btn.textContent = "Tiếp tục";
  }
  function cmdResume() {
    cmdPaused = false;
    var btn = document.getElementById("cmdPause");
    if (btn) btn.textContent = "Tạm dừng";
    if (!cmdStreamTimer) startStream();
    if (!velocityTimer) startVelocity();
  }

  var networkList = [
    { name: "AdFlex", subs: 48, spend: 32644862 },
    { name: "AccessTrade", subs: 120, spend: 85331158 },
    { name: "Dinos", subs: 16, spend: 28330159 },
    { name: "Omega", subs: 90, spend: 55642817 },
    { name: "Cô Cô Cô", subs: 211, spend: 118532815 }
  ];

  function renderNetworks() {
    var tbody = document.getElementById("cmdNetworks");
    if (!tbody) return;
    var withCac = networkList.map(function (n) {
      return { name: n.name, subs: n.subs, cac: Math.round(n.spend / Math.max(1, n.subs)) };
    });
    var sorted = withCac.map(function (n) { return n.cac; }).sort(function (a, b) { return a - b; });
    var mid = sorted.length / 2;
    var median = sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[mid - 1] + sorted[mid]) / 2;
    tbody.innerHTML = withCac.map(function (n) {
      /* status derives from CAC, not a hardcoded label: cheap vs the median
         = SCALING (green), >1.5x median = WARNING (red), else STEADY */
      var status, cls;
      if (n.cac > median * 1.5) { status = "WARNING"; cls = "warn"; }
      else if (n.cac <= median * 0.9) { status = "SCALING"; cls = "pos"; }
      else { status = "STEADY"; cls = ""; }
      return "<tr><td>" + esc(n.name) + "</td><td>" + n.subs + "</td><td>" + n.cac.toLocaleString("en-US") +
        "</td><td class='" + cls + "'>" + status + "</td></tr>";
    }).join("");
  }

  function randomTime() {
    var d = new Date();
    return d.toTimeString().slice(0, 8) + "." + String(d.getMilliseconds()).padStart(3, "0").slice(0, 2);
  }
  function randomItem(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function addStreamRow() {
    var tbody = document.getElementById("cmdStream");
    if (!tbody) return;
    var networks = ["Omega", "AdFlex", "AccessTrade", "Cô Cô Cô", "Dinos"];
    var actions = ["App Install", "App Install", "App Install", "VIP Subscription"];
    var platforms = ["Android", "iOS", "SmartTV"];
    var cost = (Math.random() * 22000 + 18000).toFixed(0);
    var row = document.createElement("tr");
    row.innerHTML = "<td>" + randomTime() + "</td><td>" + randomItem(networks) + "</td><td>" +
      randomItem(actions) + "</td><td>" + randomItem(platforms) + "</td><td>" +
      parseInt(cost, 10).toLocaleString("en-US") + " đ</td>";
    tbody.insertBefore(row, tbody.firstChild);
    while (tbody.children.length > 8) tbody.removeChild(tbody.lastChild);
  }

  function seedStream() {
    var tbody = document.getElementById("cmdStream");
    if (!tbody) return;
    tbody.innerHTML = "";
    for (var i = 0; i < 6; i++) addStreamRow();
  }

  function startStream() {
    if (cmdStreamTimer) return;
    seedStream();
    cmdStreamTimer = setInterval(function () {
      if (!cmdPaused) addStreamRow();
    }, 1800);
  }

  function cmdPalette() {
    var cs = getComputedStyle(html);
    function v(name) { return cs.getPropertyValue(name).trim(); }
    return { line: v("--cmd-line"), gold: v("--cmd-gold") };
  }

  function drawVelocity() {
    var canvas = document.getElementById("velocityChart");
    if (!canvas) return;
    var pal = cmdPalette();
    var dpr = window.devicePixelRatio || 1;
    var W = canvas.offsetWidth;
    var H = canvas.offsetHeight;
    if (!W || !H) return;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 1;
    for (var i = 1; i < 4; i++) {
      var y = (H / 4) * i + 0.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    if (velocityData.length < 2) return;

    var max = Math.max.apply(null, velocityData);
    var min = Math.min.apply(null, velocityData);
    var range = max - min || 1;
    var stepX = W / (velocityData.length - 1);

    ctx.beginPath();
    velocityData.forEach(function (v, idx) {
      var x = idx * stepX;
      var y = H - 8 - ((v - min) / range) * (H - 20);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = pal.gold;
    ctx.lineWidth = 1.5;
    ctx.lineJoin = "round";
    ctx.stroke();

    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.globalAlpha = 0.13;
    ctx.fillStyle = pal.gold;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  window.drawVelocity = drawVelocity;

  function pushVelocity() {
    var base = velocityData.length > 0 ? velocityData[velocityData.length - 1] : 50;
    var next = base + (Math.random() - 0.5) * 30;
    next = Math.max(10, Math.min(100, next));
    velocityData.push(next);
    if (velocityData.length > 40) velocityData.shift();
    drawVelocity();
  }

  function startVelocity() {
    if (velocityTimer) return;
    velocityData = [];
    for (var i = 0; i < 20; i++) velocityData.push(Math.random() * 80 + 10);
    drawVelocity();
    velocityTimer = setInterval(function () {
      if (!cmdPaused) pushVelocity();
    }, 1200);
  }

  var cmdPauseBtn = document.getElementById("cmdPause");
  if (cmdPauseBtn) {
    cmdPauseBtn.addEventListener("click", function () {
      if (cmdPaused) cmdResume();
      else cmdPause();
    });
  }

  function updateClock() {
    var el = document.getElementById("cmdClock");
    if (!el) return;
    var d = new Date();
    el.textContent = "LIVE " + d.toTimeString().slice(0, 8);
  }

  renderNetworks();
  if (document.getElementById("tool3") && document.getElementById("tool3").classList.contains("active")) {
    cmdResume();
  } else {
    cmdPause();
  }
  setInterval(function () {
    updateClock();
    if (!cmdPaused) renderNetworks();
  }, 5000);

  window.addEventListener("resize", function () { drawVelocity(); });

})();
