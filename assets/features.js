/* ============================================================
   Portfolio add-on features (vanilla JS, no dependencies):
   1. ROI / ROAS calculator
   2. Generic CSV analyzer (upload + auto column mapping + KPIs)
   3. PDF export via browser print (print-only one-pager)
   4. Case-study Q&A chat widget (contextual keyword matching,
      unanswered questions become a prefilled email)
   ============================================================ */

(function () {
  "use strict";

  /* ---------------------------------------------------------
     helpers
     --------------------------------------------------------- */
  function $(id) { return document.getElementById(id); }
  var reduceMotion = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
    : false;

  function norm(s) {
    return String(s || "").toLowerCase().normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
  }
  function fmtInt(n) {
    if (!isFinite(n)) return "-";
    return Math.round(n).toLocaleString("en-US");
  }
  function fmtShort(n) {
    if (!isFinite(n)) return "-";
    var a = Math.abs(n);
    if (a >= 1e9) return (n / 1e9).toFixed(2).replace(/\.?0+$/, "") + "B";
    if (a >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
    if (a >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, "") + "K";
    return String(Math.round(n));
  }
  function fmtVnd(n) {
    if (!isFinite(n)) return "-";
    return Math.round(n).toLocaleString("en-US") + " VND";
  }
  /* Robust number parser: understands both en (1,234,567.89) and
     vi/eu (1.234.567,89) grouping. A single separator with exactly 3
     trailing digits is read as thousands grouping (1.234 -> 1234). */
  function num(v) {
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
  /* escape user/CSV-supplied text before it goes into innerHTML */
  var ESC_MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ESC_MAP[c]; });
  }
  function scrollToId(id) {
    var el = document.getElementById(id);
    if (!el) return;
    /* a target inside a closed tool group opens that group first */
    var grp = el.closest ? el.closest(".tool-group") : null;
    if (grp && !grp.classList.contains("active") && window.showToolGroup) window.showToolGroup(grp.id);
    var top = el.getBoundingClientRect().top + window.pageYOffset - 84;
    window.scrollTo({ top: top, behavior: reduceMotion ? "auto" : "smooth" });
  }

  /* =========================================================
     1. ROI / ROAS CALCULATOR
     ========================================================= */
  (function () {
    var ids = ["roiBudget", "roiCpc", "roiCvr", "roiAov", "roiMargin"];
    if (!$(ids[0])) return;

    function calc() {
      var budget = num($("roiBudget").value);
      var cpc = num($("roiCpc").value);
      var cvr = num($("roiCvr").value);
      var aov = num($("roiAov").value);
      var margin = num($("roiMargin").value);

      var clicks = cpc > 0 ? budget / cpc : 0;
      var convs = clicks * cvr / 100;
      var revenue = convs * aov;
      var roas = budget > 0 ? revenue / budget : 0;
      var profit = revenue * margin / 100 - budget;
      var breakeven = margin > 0 ? 100 / margin : 0;

      $("roiClicks").textContent = fmtInt(clicks);
      $("roiConvs").textContent = fmtInt(convs);
      $("roiRevenue").textContent = fmtShort(revenue);
      $("roiRoas").textContent = budget > 0 ? roas.toFixed(2) : "-";
      $("roiProfit").textContent = (profit >= 0 ? "+" : "−") + fmtShort(Math.abs(profit));
      $("roiBreakeven").textContent = breakeven > 0 ? breakeven.toFixed(2) : "-";

      var v = $("roiVerdict");
      if (budget <= 0) {
        v.className = "roi-verdict";
        v.innerHTML = "Enter a budget to start. The numbers are calculated only on your device and are not sent anywhere.";
        return;
      }
      if (budget < 0 || cpc < 0 || cvr < 0 || aov < 0 || margin < 0) {
        v.className = "roi-verdict";
        v.innerHTML = "One of the inputs is negative. Please check it, as the results below may not be valid.";
        return;
      }
      if (cvr > 100 || margin > 100) {
        v.className = "roi-verdict";
        v.innerHTML = "Conversion rate and profit margin are percentages (0-100). One value is above 100%. Please check the inputs.";
        return;
      }
      if (breakeven > 0 && roas >= breakeven) {
        v.className = "roi-verdict ok";
        v.innerHTML = "With these numbers, ROAS <b>" + roas.toFixed(2) + "</b> is above the break-even point of <b>" +
          breakeven.toFixed(2) + "</b>. The campaign makes a net profit of about <b>" + fmtVnd(Math.abs(profit)) +
          "</b>. See case study 1 for how I kept net profit positive for Lacoste.";
      } else {
        v.className = "roi-verdict";
        v.innerHTML = "ROAS <b>" + roas.toFixed(2) + "</b> is below the break-even point of <b>" +
          (breakeven > 0 ? breakeven.toFixed(2) : "∞") +
          "</b> (break-even = 100 / profit margin). To make a profit, increase AOV or conversion rate, or lower CPC. These are the secondary metrics I usually check before I decide on a strategy.";
      }
    }

    ids.forEach(function (id) {
      $(id).addEventListener("input", calc);
    });
    calc();
  })();

  /* =========================================================
     2. CAMPAIGN DATA ANALYZER
     (random simulated data on load + optional real CSV upload)
     ========================================================= */
  (function () {
    if (!$("labSpend")) return;
    var fileInput = $("labFile");
    var header = [];
    var rows = [];

    function parseCSV(text) {
      var firstLine = (text.split(/\r?\n/)[0] || "");
      var delim = ",";
      [",", ";", "\t"].forEach(function (d) {
        if (firstLine.split(d).length > firstLine.split(delim).length) delim = d;
      });
      var out = [], row = [], field = "", inQ = false, i, ch;
      for (i = 0; i < text.length; i++) {
        ch = text[i];
        if (inQ) {
          if (ch === '"') {
            if (text[i + 1] === '"') { field += '"'; i++; }
            else inQ = false;
          } else field += ch;
        } else if (ch === '"') inQ = true;
        else if (ch === delim) { row.push(field); field = ""; }
        else if (ch === "\n") {
          row.push(field); field = "";
          if (row.length > 1 || row[0] !== "") out.push(row);
          row = [];
        } else if (ch !== "\r") field += ch;
      }
      row.push(field);
      if (row.length > 1 || row[0] !== "") out.push(row);
      return out;
    }

    var ALIASES = {
      spend: ["amount spent", "amount spent (vnd)", "spend", "chi phi", "chi tieu", "cost", "total cost", "ngan sach", "budget", "gia tri su dung"],
      imp: ["impressions", "impression", "lan hien thi", "luot hien thi", "hien thi", "reach", "luot xem", "imp"],
      clicks: ["link clicks", "clicks", "so click", "luot click", "click"],
      conv: ["conversions", "conversion", "results", "result", "ket qua", "purchases", "purchase", "chuyen doi", "dang ky", "subs", "leads"],
      rev: ["purchase conversion value", "conversion value", "purchase value", "sales value", "revenue", "doanh thu", "gia tri chuyen doi", "value"],
      dim: ["campaign name", "ten chien dich", "ten campaign", "campaign id", "campaign", "ad set name", "nhom quang cao", "adset name", "ad set", "adset", "ad name", "placement", "channel", "kenh", "platform", "nhom", "date", "ngay", "day"]
    };

    /* columns that are derived ratios, not raw sums — never aggregate these */
    var RATIO_HINTS = ["per ", "cpa", "cpc", "cpm", "ctr", "roas", "rate", "ty le", "/", "%", "avg", "trung binh", "binh quan"];
    function isRatio(colNorm) {
      for (var i = 0; i < RATIO_HINTS.length; i++) {
        if (colNorm.indexOf(RATIO_HINTS[i]) !== -1) return true;
      }
      return false;
    }

    function autoDetect(colNorm) {
      if (!colNorm || isRatio(colNorm)) return null;
      /* exact match first */
      for (var k in ALIASES) {
        if (ALIASES[k].indexOf(colNorm) !== -1) return k;
      }
      /* then substring match — longest matching alias wins, so
         "purchase value" beats "value", "campaign name" beats "campaign" */
      var best = null, bestLen = 0;
      for (var k2 in ALIASES) {
        ALIASES[k2].forEach(function (al) {
          if (colNorm.indexOf(al) !== -1 && al.length > bestLen) { best = k2; bestLen = al.length; }
        });
      }
      return best;
    }

    function analyze(m) {

      var agg = { spend: 0, imp: 0, clicks: 0, conv: 0, rev: 0 };
      var groups = {};
      rows.forEach(function (r) {
        var s = m.spend > -1 ? num(r[m.spend]) : 0;
        agg.spend += s; agg.imp += m.imp > -1 ? num(r[m.imp]) : 0;
        agg.clicks += m.clicks > -1 ? num(r[m.clicks]) : 0;
        agg.conv += m.conv > -1 ? num(r[m.conv]) : 0;
        agg.rev += m.rev > -1 ? num(r[m.rev]) : 0;
        if (m.dim > -1) {
          var key = String(r[m.dim] || "(empty)").slice(0, 40);
          if (!groups[key]) groups[key] = { spend: 0, clicks: 0, conv: 0 };
          groups[key].spend += s;
          groups[key].clicks += m.clicks > -1 ? num(r[m.clicks]) : 0;
          groups[key].conv += m.conv > -1 ? num(r[m.conv]) : 0;
        }
      });

      $("labSpend").textContent = fmtShort(agg.spend);
      $("labConvs").textContent = m.conv > -1 ? fmtInt(agg.conv) : "-";
      $("labCpa").textContent = (m.conv > -1 && agg.conv > 0) ? fmtVnd(agg.spend / agg.conv) : "-";
      $("labCtr").textContent = (m.imp > -1 && agg.imp > 0) ? (agg.clicks / agg.imp * 100).toFixed(2) + "%" : "-";
      $("labCpc").textContent = agg.clicks > 0 ? fmtVnd(agg.spend / agg.clicks) : "-";
      $("labRoas").textContent = (m.rev > -1 && agg.spend > 0) ? (agg.rev / agg.spend).toFixed(2) : "-";
      $("labKpis").hidden = false;

      /* bar chart + table by dimension */
      var charts = $("labCharts");
      if (m.dim > -1) {
        var list = Object.keys(groups).map(function (k) {
          return { name: k, spend: groups[k].spend, clicks: groups[k].clicks, conv: groups[k].conv };
        }).sort(function (a, b) { return b.spend - a.spend; }).slice(0, 8);
        var max = Math.max.apply(null, list.map(function (x) { return x.spend; })) || 1;
        var colors = ["var(--color-glyph-4)", "var(--color-glyph-3)", "var(--color-glyph-2)"];
        $("labBars").innerHTML = list.map(function (x, i) {
          var h = Math.max(Math.round(x.spend / max * 100), 2);
          var nm = esc(x.name);
          return '<div class="bar-col">' +
            '<div class="bar-label" title="' + nm + '">' + nm + "</div>" +
            '<div class="bar-track"><div class="bar" style="width:' + h + "%;background:" + colors[i % colors.length] + '"></div></div>' +
            '<div class="bar-val">' + fmtShort(x.spend) + "</div></div>";
        }).join("");
        $("labDimTh").textContent = header[m.dim] || "Group";
        $("labTable").innerHTML = list.map(function (x) {
          var cpa = x.conv > 0 ? fmtVnd(x.spend / x.conv) : "-";
          return "<tr><td>" + esc(x.name) + "</td><td>" + fmtShort(x.spend) + "</td><td>" +
            fmtInt(x.clicks) + "</td><td>" + fmtInt(x.conv) + "</td><td>" + cpa + "</td></tr>";
        }).join("");
        charts.hidden = false;
      } else {
        charts.hidden = true;
      }

      /* quick commentary (pure arithmetic on user's own data) */
      var c = $("labComment");
      if (m.conv > -1 && agg.conv > 0 && m.dim > -1) {
        var best = Object.keys(groups).map(function (k) {
          return { name: k, cpa: groups[k].conv > 0 ? groups[k].spend / groups[k].conv : Infinity };
        }).sort(function (a, b) { return a.cpa - b.cpa; })[0];
        c.innerHTML = "Best group by CPA: <b>" + esc(best.name) + "</b> (CPA " +
          fmtVnd(best.cpa) + "). Quick note: check CTR and CPC, the secondary metrics, before you draw conclusions about ROAS.";
        c.hidden = false;
      } else {
        c.hidden = true;
      }
    }

    function showSource(label) {
      var el = $("labSrc");
      if (el) el.innerHTML = label;
    }

    /* --- random simulated campaign data (default experience) --- */
    var NAME_POOL = [
      "AND_GP_FB_SUB_PROS", "AND_GP_FB_SUB_RET", "AND_AGENCY_TT_SUB_LAL",
      "AND_AGENCY_TT_SUB_PROS", "AND_WEB_GG_SEM_BRAND", "AND_WEB_GG_SEM_DSA",
      "AND_LIQUID_ATC_WARM", "AND_LIQUID_RET_VIEW", "AND_GP_FB_ATC_RET"
    ];
    function rnd(min, max) { return min + Math.random() * (max - min); }

    function genRandom() {
      header = ["campaign", "spend", "impressions", "clicks", "conversions", "revenue"];
      rows = [];
      var pool = NAME_POOL.slice();
      var n = 6 + Math.floor(Math.random() * 3);
      for (var i = 0; i < n && pool.length; i++) {
        var name = pool.splice(Math.floor(Math.random() * pool.length), 1)[0] +
          "_0" + Math.floor(rnd(60, 89)) + "0326";
        var spend = Math.round(rnd(12e6, 96e6) / 1e5) * 1e5;
        var imp = Math.round(spend / rnd(18000, 42000) * 1000);
        var clicks = Math.max(Math.round(imp * rnd(0.008, 0.034)), 1);
        var conv = Math.round(clicks * rnd(0.012, 0.038));
        /* revenue derived from a realistic per-campaign ROAS (1.4–5.0x)
           so the blended demo ROAS stays believable, not ~27x */
        var rev = Math.round(spend * rnd(1.4, 5.0) / 1e5) * 1e5;
        rows.push([name, spend, imp, clicks, conv, rev]);
      }
      analyze({ spend: 1, imp: 2, clicks: 3, conv: 4, rev: 5, dim: 0 });
      showSource("<b>Simulated</b> data: " + rows.length +
        " random campaigns generated on your device. Have a real file? Upload a CSV in the top right corner.");
    }

    /* --- optional real CSV upload (auto column detection) --- */
    function loadFile(file) {
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        var table = parseCSV(String(reader.result));
        if (table.length < 2) {
          showSource("Could not read data from the file '" + esc(file.name) + "'. Try exporting it again as CSV.");
          return;
        }
        var newHeader = table[0];
        var found = { spend: -1, imp: -1, clicks: -1, conv: -1, rev: -1, dim: -1 };
        newHeader.forEach(function (h, ci) {
          var hit = autoDetect(norm(h).trim());
          if (hit && found[hit] === -1) found[hit] = ci;
        });
        if (found.spend === -1) {
          showSource("No cost column (Spend / Amount spent / Cost) found in the file '" +
            esc(file.name) + "'. The results shown are still from the previous data.");
          return;
        }
        /* commit new data only after it passes validation (no stale state) */
        header = newHeader;
        rows = table.slice(1);
        analyze(found);
        showSource("Read from the file <b>" + esc(file.name) + "</b>: " + rows.length +
          " rows, columns detected automatically.");
      };
      reader.onerror = function () {
        showSource("Could not read the file '" + esc(file.name) + "'. The results shown are still from the previous data.");
      };
      reader.readAsText(file);
    }

    var regen = $("labRegen");
    if (regen) regen.addEventListener("click", genRandom);
    if (fileInput) fileInput.addEventListener("change", function (e) { loadFile(e.target.files[0]); });
    genRandom();
  })();

  /* =========================================================
     3. PDF EXPORT (print-only one-pager)
     ========================================================= */
  (function () {
    var sheet = $("print-sheet");
    if (!sheet) return;

    function txt(el) { return el ? el.textContent.trim() : ""; }

    function build() {
      var out = ['<div class="ps-doc">'];
      out.push(
        '<div class="ps-head">' +
        '<div class="ps-name">Ho Dac Hieu Thong</div>' +
        '<div class="ps-role">Performance Marketer, User Acquisition, Ho Chi Minh City, Viet Nam</div>' +
        '<div class="ps-contact"><span>hieuthong.workmail@gmail.com</span><span>(+84) 826 057 370</span></div>' +
        "</div>"
      );

      out.push('<div class="ps-sec">User Acquisition/App Performance</div><div class="ps-metrics">');
      [].forEach.call(document.querySelectorAll(".metric"), function (m) {
        out.push('<div class="ps-metric"><div class="n">' + txt(m.querySelector(".num")) +
          '</div><div class="l">' + txt(m.querySelector(".lbl")) + "</div></div>");
      });
      out.push("</div>");

      out.push('<div class="ps-sec">Case study</div>');
      [].forEach.call(document.querySelectorAll(".case-panel"), function (p) {
        out.push('<div class="ps-case">');
        out.push('<div class="ps-case-title">' + txt(p.querySelector(".case-top h3")) +
          '</div> <span class="ps-case-tag">' + txt(p.querySelector(".case-tag")) + "</span>");
        out.push('<div class="ps-case-sub">' + txt(p.querySelector(".case-sub")) + "</div>");
        [].forEach.call(p.querySelectorAll(".cell"), function (cell) {
          var ps = [].map.call(cell.querySelectorAll("p"), function (pp) { return txt(pp); }).join(" ");
          out.push("<p><h5>" + txt(cell.querySelector("h4")) + ":</h5> " + ps + "</p>");
        });
        var r = p.querySelector(".result");
        if (r) out.push('<div class="ps-result">' + txt(r.querySelector(".rv")) + ": " +
          txt(r.querySelector(".rd")) + "</div>");
        out.push("</div>");
      });

      out.push('<div class="ps-sec">Experience</div>');
      [].forEach.call(document.querySelectorAll(".exp-item"), function (it) {
        var lis = [].map.call(it.querySelectorAll(".exp-inner li"), function (li) { return txt(li); });
        out.push('<div class="ps-exp"><b>' + txt(it.querySelector(".exp-role")) + "</b>, " +
          txt(it.querySelector(".exp-org")) + ' <span class="ps-date">(' +
          txt(it.querySelector(".exp-date")) + ")</span><br>" + lis.join("; ") + "</div>");
      });

      out.push('<div class="ps-sec">Contact</div>');
      out.push('<div class="ps-contact-line">Email: hieuthong.workmail@gmail.com, Phone: (+84) 826 057 370, Ho Chi Minh City, Viet Nam</div>');
      out.push('<div class="ps-foot">Profile, updated 2026. Printed from Ho Dac Hieu Thong\'s website.</div>');
      out.push("</div>");
      sheet.innerHTML = out.join("");
    }

    build();
    var btn = $("printPdf");
    if (btn) btn.addEventListener("click", function () { window.print(); });
  })();

  /* =========================================================
     4. CHAT Q&A WIDGET
     Matching lives in qa-match.js, answers in qa-data.js and
     qa-proposals.js.
     ========================================================= */
  (function () {
    var fab = $("chatFab");
    if (!fab || !window.PortfolioMatch) return;
    var panel = $("chatPanel"), body = $("chatBody"), form = $("chatForm"), input = $("chatText");
    var EMAIL = "hieuthong.workmail@gmail.com";
    var PLANS = window.PORTFOLIO_PLANS || {}, PLAN_QA = window.PORTFOLIO_PLAN_QA || [], ABOUT_QA = window.PORTFOLIO_ABOUT_QA || [], PM_QA = window.PORTFOLIO_PM_QA || [];
    var bot = window.PortfolioMatch.create({ site: window.PORTFOLIO_QA, about: ABOUT_QA, pm: PM_QA, planQa: PLAN_QA, plans: PLANS });

    var ctx = { plan: null, plans: false };  /* what the conversation is about now */
    var pending = null;                      /* question waiting for a plan name */
    var mailMode = false, greeted = {}, asked = {}, opener = null, lastUser = null;

    /* suggestion buttons carry a short label; the full question is sent */
    var SITE_QS = [
      { s: "Ling Tutor: 70% D7 ROAS", q: "How did Ling Tutor reach 70% D7 ROAS?" },
      { s: "Lacoste: 8.3 ROAS", q: "How did Lacoste reach 8.3 ROAS?" },
      { s: "Handling a brief", q: "How do you handle a brief?" },
      { s: "JNTO: lower unit cost", q: "How did JNTO lower its unit cost?" },
      { s: "Traindoku: CPI $0.45", q: "How did Traindoku Puzzle reach a CPI of $0.45?" },
      { s: "LTV tool", q: "What does the LTV and IAA tool calculate?" }
    ];
    var MAIL = { s: "Send a message", q: "__MAIL__" };
    function summaryOf(p) {
      var e = PLAN_QA.filter(function (x) { return x.p === p; })[0];
      return { s: PLANS[p].name, q: e.q };
    }
    var ALL_QA = PLAN_QA.filter(function (e) { return e.p === "all"; });
    var TOPICS = {
      general: {
        hi: "Hello, I am the assistant on <b>Thong</b>'s website. Ask about experience, work methods, the app and game campaigns, the case studies or the 3 media proposals.",
        qs: [ABOUT_QA[0], ALL_QA[0]].concat(SITE_QS.slice(0, 1), PM_QA.filter(function (e) { return e.s === "Creative testing" || e.s === "ROAS drops"; }), [MAIL])
      },
      proposals: {
        hi: "Ask about any of the three proposals, for example budget, creatives, risks or expected results. The answer is short and gives you the slide number.",
        qs: Object.keys(PLANS).map(summaryOf).concat([ALL_QA[2]])
      },
      about: {
        hi: "What do you want to know about <b>Thong</b>? You can start with one of the questions below.",
        qs: ABOUT_QA.slice(0, 4).concat(ABOUT_QA.filter(function (e) { return e.s === "Current work"; }))
      }
    };

    function reveal() {
      /* keep the question at the top, so a long answer is read from its start */
      if (!lastUser) { body.scrollTop = body.scrollHeight; return; }
      body.scrollTop += lastUser.getBoundingClientRect().top - body.getBoundingClientRect().top - 12;
    }

    function addUserMsg(text) {
      clearSuggestions();
      var m = document.createElement("div");
      m.className = "chat-msg user";
      m.textContent = text;
      body.appendChild(m);
      lastUser = m;
      body.scrollTop = body.scrollHeight;
    }

    var sugs = $("chatSugs");
    function clearSuggestions() { sugs.innerHTML = ""; sugs.hidden = true; }
    function suggest(title, items) {
      clearSuggestions();
      if (!items.length) return;
      var h = document.createElement("div");
      h.className = "chat-sugs-title";
      h.textContent = title;
      sugs.appendChild(h);
      items.forEach(function (it) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "chat-sug";
        b.textContent = it.s;
        if (it.q !== "__MAIL__") b.title = it.show || it.q;
        b.addEventListener("click", function () {
          addUserMsg(it.show || (it.q === "__MAIL__" ? "Send Thong a message" : it.q));
          respond(it.q);
          panel.focus({ preventScroll: true });
        });
        sugs.appendChild(b);
      });
      sugs.hidden = false;
    }

    function addActions(container, actions) {
      var wrap = document.createElement("div");
      wrap.className = "chat-actions";
      actions.forEach(function (act) {
        if (act.t === "mailto" || act.t === "file") {
          var a = document.createElement("a");
          a.href = act.href || ("mailto:" + EMAIL);
          if (act.t === "file") { a.target = "_blank"; a.rel = "noopener"; }
          a.textContent = act.l || "Write an email";
          wrap.appendChild(a);
        } else {
          var b = document.createElement("button");
          b.type = "button";
          b.textContent = act.l || "View details";
          b.addEventListener("click", function () {
            if (act.t === "case") {
              var tab = document.querySelector('.tab[data-case="' + act.v + '"]');
              if (tab) tab.click();
              scrollToId("work");
            } else if (act.t === "section") {
              scrollToId(act.v);
            }
            panel.classList.remove("open");
          });
          wrap.appendChild(b);
        }
      });
      container.appendChild(wrap);
    }

    function addBotMsg(html, actions) {
      var m = document.createElement("div");
      m.className = "chat-msg bot";
      m.innerHTML = html;
      body.appendChild(m);
      if (actions && actions.length) addActions(m, actions);
    }

    function typing(cb) {
      var t = document.createElement("div");
      t.className = "chat-typing";
      t.innerHTML = "<span></span><span></span><span></span>";
      body.appendChild(t);
      body.scrollTop = body.scrollHeight;
      setTimeout(function () {
        t.remove();
        cb();
        reveal();
      }, reduceMotion ? 0 : 420);
    }

    function mailtoLink(question) {
      return "mailto:" + EMAIL +
        "?subject=" + encodeURIComponent("Question from the portfolio website") +
        "&body=" + encodeURIComponent(question + "\n\nSent from the chat on the portfolio website.");
    }

    function entryActions(e, q) {
      if (e.direct) return [{ t: "mailto", href: mailtoLink(q), l: "Send this question by email" }];
      if (e.pg && PLANS[e.p]) {
        return [{ t: "file", href: PLANS[e.p].file + "#page=" + e.pg, l: "Open slide " + e.pg }];
      }
      if (e.p === "all") return [{ t: "section", v: "proposals", l: "View the proposals" }];
      return e.actions || [];
    }

    /* next questions: same plan first, then the rest of the site */
    function nextQuestions(entry, plan) {
      var from;
      if (plan) {
        var own = PLAN_QA.filter(function (e) { return e.p === plan; });
        var at = own.indexOf(entry);
        from = own.slice(at + 1).concat(own.slice(0, at + 1));
      } else if (PM_QA.indexOf(entry) !== -1) {
        var n = PM_QA.indexOf(entry);
        from = PM_QA.slice(n + 1).concat(PM_QA.slice(0, n));
      } else if (ABOUT_QA.indexOf(entry) !== -1) {
        from = ABOUT_QA.concat(SITE_QS);
      } else if (entry && entry.p === "all") {
        from = TOPICS.proposals.qs.concat(ALL_QA);
      } else {
        from = entry ? SITE_QS.concat(ALL_QA[0], ABOUT_QA) : [ABOUT_QA[0], ABOUT_QA[2], ALL_QA[0]].concat(SITE_QS, ABOUT_QA);
      }
      return from.filter(function (x) {
        if (x === entry || !x.q || asked[x.q]) return false;
        /* leave out a question that leads to the answer just given */
        return !(entry && !entry.q && bot.find(x.q, {}).entries && bot.find(x.q, {}).entries[0] === entry);
      }).slice(0, 3);
    }

    function respond(q) {
      if (/^__MAIL__/.test(q)) {
        typing(function () {
          mailMode = true;
          addBotMsg("OK. Type your message in the box below. I will prepare an email to <b>" +
            EMAIL + "</b> so Thong can read it and reply to you directly.");
        });
        return;
      }
      if (mailMode) {
        mailMode = false;
        typing(function () {
          addBotMsg("I opened an email to <b>" + EMAIL +
            "</b> with the text you typed. If your browser does not open it, click the button below.",
            [{ t: "mailto", href: mailtoLink(q), l: "Open email" }]);
          window.location.href = mailtoLink(q);
        });
        return;
      }
      if (/^\s*(hi|hello|hey|xin chao|chao( ban)?|good (morning|afternoon|evening)|how are you)[\s!.,?]*$/.test(norm(q))) {
        typing(function () {
          addBotMsg("Hello. What do you want to know?");
          suggest("Try one of these", nextQuestions(null, ctx.plan));
        });
        return;
      }
      if (/^\s*(ok|okay|thanks?|thank you( very much)?|cam on( ban)?|bye|goodbye|great|good|nice|cool)[\s!.,]*$/.test(norm(q))) {
        typing(function () {
          addBotMsg("You are welcome. You can ask another question, or write to Thong directly.",
            [{ t: "mailto", href: "mailto:" + EMAIL, l: "Write an email" }]);
          suggest("You can also ask", nextQuestions(null, ctx.plan));
        });
        return;
      }
      asked[q] = true;
      var res = bot.find(q, ctx);
      /* the visitor typed only a plan name after "which plan?" */
      if (pending && res.plan && window.PortfolioMatch.tokens(q).length <= 3) {
        q = pending + " " + PLANS[res.plan].name + " plan";
        res = bot.find(q, ctx);
      }
      pending = null;

      typing(function () {
        if (res.type === "answer") {
          var many = res.entries.length > 1;
          res.entries.forEach(function (e) {
            if (e.q) asked[e.q] = true;
            addBotMsg(e.a, entryActions(e, q));
          });
          ctx.plan = res.plan;
          ctx.plans = !!(res.plan || many || res.entries[0].p);
          suggest("You can also ask", nextQuestions(res.entries[0], res.plan));
        } else if (res.type === "which") {
          pending = res.ask;
          ctx.plans = true;
          addBotMsg("Which proposal do you mean?");
          suggest("Choose one", res.plans.map(function (p) {
            return { s: PLANS[p].name, show: PLANS[p].name, q: res.ask + " " + PLANS[p].name + " plan" };
          }));
        } else {
          addBotMsg((window.PORTFOLIO_FALLBACK || {}).a || "I do not have an answer to this question yet.",
            [{ t: "mailto", href: mailtoLink(q), l: "Send this question by email" }]);
          suggest("Questions I can answer", nextQuestions(null, res.plan));
        }
      });
    }

    function open(topic, from) {
      topic = TOPICS[topic] ? topic : "general";
      opener = from || fab;
      panel.classList.add("open");
      if (!greeted[topic] && (topic !== "general" || !body.children.length)) {
        greeted[topic] = true;
        clearSuggestions();
        lastUser = null;
        if (topic === "proposals") { ctx.plans = true; ctx.plan = null; }
        if (topic === "about") { ctx.plans = false; ctx.plan = null; }
        addBotMsg(TOPICS[topic].hi);
        suggest("Try one of these", TOPICS[topic].qs);
        reveal();
      }
      /* on a phone the keyboard would cover the questions */
      var touch = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
      (touch ? panel : input).focus({ preventScroll: true });
    }
    function close() {
      if (!panel.classList.contains("open")) return;
      panel.classList.remove("open");
      if (opener) opener.focus({ preventScroll: true });
    }

    fab.addEventListener("click", function () {
      panel.classList.contains("open") ? close() : open("general", fab);
    });
    [].forEach.call(document.querySelectorAll("[data-chat]"), function (b) {
      b.addEventListener("click", function () { open(b.getAttribute("data-chat"), b); });
    });
    $("chatClose").addEventListener("click", close);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") close();
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var q = input.value.trim();
      if (!q) return;
      input.value = "";
      addUserMsg(q);
      respond(q);
    });
  })();

})();
