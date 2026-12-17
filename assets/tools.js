/* ============================================================
   Portfolio add-on tools, batch 2 (vanilla JS, no dependencies):
   1. A/B Test Significance Calculator (pre-filled random numbers)
   2. Funnel Diagnostic Tool (pre-filled random numbers)
   3. LTV & Break-Even Calculator — formulas replicated from the
      real IAA_Minigame_Media_Plan.xlsx:
      - "IAA Media Plan": Budget/CPI -> Installs -> AvgDAU (30d
        trapezoid retention) -> Daily Rev (x Imp/DAU x eCPM/1000)
        -> Est. Revenue (x Lifespan) -> ROAS
      - "Revenue Model": 7-bucket retention -> LTV D30/D60/D90/D120
   4. Mobile nav toggle (hamburger)
   ============================================================ */

(function () {
  "use strict";

  function $(id) { return document.getElementById(id); }

  /* Robust number parser: understands both en (1,234,567.89) and
     vi/eu (1.234.567,89) grouping. A single separator with exactly
     3 trailing digits is treated as thousands grouping (1.234 -> 1234,
     the common vi case); 1 or 2 trailing digits stay decimal (1,5 -> 1.5). */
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
  function fmtInt(n) { return Math.round(n).toLocaleString("en-US"); }
  function rnd(min, max) { return min + Math.random() * (max - min); }

  /* Shared 7-bucket retention model (same skeleton the IAA/IAP tools use)
     so the LTV tab and the media-plan tab never disagree. */
  var BUCKET_DAYS = [3, 4, 7, 16, 30, 30, 30];
  function bucketAvgs(d1, d3, d7, d14, d30) {
    var avgs = [
      (d1 + d3) / 2, (d3 + d7) / 2, (d7 + d14) / 2, (d14 + d30) / 2,
      (d30 * 0.5 + d30 * 0.25) / 2
    ];
    var prevEnd = d30 * 0.25;
    for (var k = 0; k < 2; k++) {
      avgs.push((prevEnd * 0.5 + prevEnd * 0.25) / 2);
      prevEnd = prevEnd * 0.25;
    }
    return avgs;
  }
  /* Retained user-days across the lifespan (days D1..D_life), using the same
     decaying 7-bucket retention as the LTV tab. The modelled window is 120
     days (bucket lengths sum to 120). This replaces the old "hold the 30-day
     average retention flat for the whole lifespan" shortcut that overstated
     revenue ~3.7x at a 120-day lifespan and made the two tabs disagree. */
  function retainedUserDays(avgs, life) {
    var total = 0, elapsed = 0;
    for (var m = 0; m < avgs.length; m++) {
      if (elapsed >= life) break;
      var dLen = Math.min(BUCKET_DAYS[m], life - elapsed);
      total += avgs[m] * dLen;
      elapsed += dLen;
    }
    return total;
  }
  /* Linear interpolation to fill D3 and D14 when a tool only collects D1/D7/D30. */
  function interp(x0, y0, x1, y1, x) {
    if (x1 === x0) return y0;
    return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
  }

  /* generic mini-tab binding, scoped inside one card */
  function bindTabs(card) {
    if (!card) return;
    card.querySelectorAll(".ltv-tab").forEach(function (t) {
      t.addEventListener("click", function () {
        card.querySelectorAll(".ltv-tab").forEach(function (x) { x.classList.remove("active"); });
        t.classList.add("active");
        card.querySelectorAll(".ltv-panel").forEach(function (p) {
          p.classList.toggle("active", p.id === t.dataset.ltv);
        });
      });
    });
  }

  /* =========================================================
     1. A/B TEST SIGNIFICANCE CALCULATOR
     ========================================================= */
  (function () {
    if (!$("abN1")) return;
    var N1 = $("abN1"), X1 = $("abX1"), N2 = $("abN2"), X2 = $("abX2"),
        confSel = $("abConf"), verdict = $("abVerdict");

    /* Abramowitz-Stegun 7.1.26 error function approximation */
    function erf(x) {
      var sign = x < 0 ? -1 : 1;
      x = Math.abs(x);
      var t = 1 / (1 + 0.3275911 * x);
      /* Abramowitz-Stegun 7.1.26 — coefficients a1..a5 in Horner form */
      var y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
      return sign * y;
    }
    function normCdf(z) { return 0.5 * (1 + erf(z / Math.SQRT2)); }

    function calc() {
      var n1 = num(N1.value), x1 = num(X1.value),
          n2 = num(N2.value), x2 = num(X2.value);
      var p1 = n1 > 0 ? x1 / n1 : 0;
      var p2 = n2 > 0 ? x2 / n2 : 0;
      var uplift = p1 > 0 ? (p2 - p1) / p1 * 100 : 0;
      var diff = p2 - p1;

      var pooled = (n1 + n2) > 0 ? (x1 + x2) / (n1 + n2) : 0;
      var se = (n1 > 0 && n2 > 0 && pooled > 0)
        ? Math.sqrt(pooled * (1 - pooled) * (1 / n1 + 1 / n2)) : 0;
      var z = se > 0 ? diff / se : 0;
      var pval = 2 * (1 - normCdf(Math.abs(z)));
      var conf = num(confSel.value) || 0.95;
      var alpha = 1 - conf;
      var significant = pval < alpha && z !== 0;

      $("abR1").textContent = (p1 * 100).toFixed(2) + "%";
      $("abR2").textContent = (p2 * 100).toFixed(2) + "%";
      $("abUplift").textContent = (uplift >= 0 ? "+" : "") + uplift.toFixed(1) + "%";
      $("abZ").textContent = z.toFixed(2);
      $("abP").textContent = pval < 0.001 ? "< 0.001" : pval.toFixed(3);

      var pTxt = pval < 0.001 ? "p < 0.001" : "p = " + pval.toFixed(3);

      /* input sanity + small-sample guard */
      var warn = "";
      if (x1 > n1 || x2 > n2) {
        warn = "Conversions are higher than visitors. Please check the inputs, as the results below are not reliable. ";
      } else if (n1 < 1000 || n2 < 1000 || x1 < 5 || x2 < 5) {
        warn = "The sample is small (aim for at least ~1,000 visitors and a few dozen conversions per variant). The z-test is not stable yet, so collect more data before you decide. ";
      }
      if (warn) {
        verdict.className = "roi-verdict";
        verdict.innerHTML = warn + "With valid data, " + pTxt + ".";
        return;
      }

      if (significant && diff > 0) {
        verdict.className = "roi-verdict ok";
        verdict.innerHTML = "Variant <b>B wins</b>: CVR uplift of <b>" + uplift.toFixed(1) +
          "%</b> (from " + (p1 * 100).toFixed(2) + "% to " + (p2 * 100).toFixed(2) +
          "%), " + pTxt + ". There is enough evidence to scale at a confidence level of " +
          Math.round(conf * 100) + "%.";
      } else if (significant && diff < 0) {
        verdict.className = "roi-verdict";
        verdict.innerHTML = "Variant <b>B is losing</b> to control by " + Math.abs(uplift).toFixed(1) +
          "% (" + pTxt + "). Stop or roll back this variant and start from a new hypothesis.";
      } else {
        verdict.className = "roi-verdict";
        verdict.innerHTML = "Not enough evidence yet (" + pTxt + " > " + alpha.toFixed(2) +
          "). Keep the test running to collect more data, or calculate the required sample size before you decide.";
      }
    }

    /* fixed, realistic defaults so the demo result is stable across reloads
       (B at 3.6% vs control 3.0% on 12,000 visitors each -> ~+20% uplift) */
    function setDefaults() {
      N1.value = 12000; X1.value = 360;
      N2.value = 12000; X2.value = 432;
      calc();
    }

    [N1, X1, N2, X2].forEach(function (el) { el.addEventListener("input", calc); });
    confSel.addEventListener("change", calc);
    setDefaults();
  })();

  /* =========================================================
     2. FUNNEL DIAGNOSTIC TOOL
     ========================================================= */
  (function () {
    if (!$("fnImp")) return;
    var IDS = ["fnImp", "fnClicks", "fnAtc", "fnCheckout", "fnPurchase"];
    var NAMES = ["Impressions", "Clicks", "Add to cart", "Checkout", "Purchase"];
    var FIELDS = IDS.map($);
    var verdict = $("funnelVerdict");

    var ADVICE = [
      "",
      "The <b>Impressions to Clicks</b> step is the weakest against its benchmark. Check creative, targeting and frequency first. CTR is the secondary metric I read first, before I look at ROAS.",
      "The <b>Clicks to Add to cart</b> step is the weakest against its benchmark. The ads reach the right people, but the landing page does not keep them. Check message match, page speed and the price shown.",
      "The <b>Add to cart to Checkout</b> step is the weakest against its benchmark. There is friction at the cart step. Show shipping fees early, shorten the form, and add urgency or social proof.",
      "The <b>Checkout to Purchase</b> step is the weakest against its benchmark. The drop is usually caused by trust signals and payment methods. Turn on remarketing for this group now, because their purchase intent is already high."
    ];

    /* Benchmark conversion rate (%) expected at each step for e-commerce.
       Bottleneck = step performing worst RELATIVE to its own benchmark,
       not the step with the lowest absolute rate (a 2% CTR is normal, not
       a leak — the old version always blamed Impressions → Clicks). */
    var BENCH = [0, 2.0, 10.0, 45.0, 60.0];

    function calc() {
      var v = FIELDS.map(function (f) { return Math.max(num(f.value), 0); });
      var total = v[0];
      var rates = [100];
      var weakest = 1, worstRatio = Infinity, outOfOrder = false;
      for (var i = 1; i < v.length; i++) {
        if (v[i] > v[i - 1]) outOfOrder = true;
        var r = v[i - 1] > 0 ? v[i] / v[i - 1] * 100 : 0;
        rates.push(r);
        var ratio = BENCH[i] > 0 ? r / BENCH[i] : Infinity;
        if (ratio < worstRatio) { worstRatio = ratio; weakest = i; }
      }

      var html = "";
      for (var j = 0; j < v.length; j++) {
        var w = total > 0 ? Math.max(v[j] / total * 100, 1.5) : 0;
        var weak = j === weakest ? " weak" : "";
        var tag = j === weakest ? '<span class="f-tag">Bottleneck</span>' : "";
        var meta = j === 0
          ? "<b>" + fmtInt(v[j]) + "</b>100%"
          : "<b>" + fmtInt(v[j]) + "</b>from previous step: " + rates[j].toFixed(1) +
            "% (benchmark ~" + BENCH[j].toFixed(0) + "%), drop " + fmtInt(Math.max(v[j - 1] - v[j], 0));
        html += '<div class="f-row' + weak + '">' +
          '<div class="f-name">' + NAMES[j] + tag + "</div>" +
          '<div class="f-bar-wrap"><div class="f-bar" style="width:' + w.toFixed(1) + '%"></div></div>' +
          '<div class="f-meta">' + meta + "</div></div>";
      }
      $("funnelRows").innerHTML = html;

      var overall = total > 0 ? v[v.length - 1] / total * 100 : 0;
      verdict.className = "roi-verdict";
      var oo = outOfOrder
        ? "A later step is larger than the step before it. A funnel usually only decreases, so please check the inputs. "
        : "";
      verdict.innerHTML = oo + "End-to-end conversion: <b>" + overall.toFixed(2) + "%</b>. " +
        ADVICE[weakest] + " Compared with the benchmark for each step, this is the step to fix before you increase the budget. More spend on a funnel that loses users only wastes budget faster.";
    }

    /* fixed defaults that demonstrate a non-CTR bottleneck (Add to cart → Checkout) */
    function setDefaults() {
      FIELDS[0].value = 1000000; /* impressions */
      FIELDS[1].value = 22000;   /* clicks   -> 2.2% CTR (vs 2% bench, ok) */
      FIELDS[2].value = 2600;    /* add to cart -> 11.8% (vs 10%, ok) */
      FIELDS[3].value = 780;     /* checkout -> 30% (vs 45% -> bottleneck) */
      FIELDS[4].value = 500;     /* purchase -> 64% (vs 60%, ok) */
      calc();
    }

    FIELDS.forEach(function (f) { f.addEventListener("input", calc); });
    setDefaults();
  })();

  /* =========================================================
     3. LTV & BREAK-EVEN CALCULATOR (IAA model)
     ========================================================= */
  (function () {
    if (!$("ltvD1")) return;

    /* mini tabs inside the card */
    bindTabs($("ltvCard"));

    function usd(n, d) { return "$" + n.toFixed(d == null ? 2 : d); }

    /* ---- Panel A: 7-bucket retention -> LTV D30/60/90/120 ---- */
    function calcBuckets() {
      var d1 = num($("ltvD1").value) / 100,
          d3 = num($("ltvD3").value) / 100,
          d7 = num($("ltvD7").value) / 100,
          d14 = num($("ltvD14").value) / 100,
          d30 = num($("ltvD30").value) / 100,
          imp = num($("ltvImp").value),
          ecpm = num($("ltvEcpm").value);

      var f = imp * ecpm / 1000; /* $ per retained user per day */
      var labels = ["D1-D3", "D4-D7", "D8-D14", "D15-D30", "D31-D60", "D61-D90", "D91-D120"];
      var days = BUCKET_DAYS;
      var avgs = bucketAvgs(d1, d3, d7, d14, d30);

      var ltv30 = 0, ltv60 = 0, ltv90 = 0, ltv120 = 0;
      for (var j = 0; j < 4; j++) ltv30 += avgs[j] * days[j] * f;
      ltv60 = ltv30 + avgs[4] * days[4] * f;
      ltv90 = ltv60 + avgs[5] * days[5] * f;
      ltv120 = ltv90 + avgs[6] * days[6] * f;

      $("ltvK30").textContent = usd(ltv30, 3);
      $("ltvK60").textContent = usd(ltv60, 3);
      $("ltvK90").textContent = usd(ltv90, 3);
      $("ltvK120").textContent = usd(ltv120, 3);
      $("ltvBeCpi").textContent = usd(ltv120, 3);

      /* bucket table — revenue per install, cumulative, % of LTV120 */
      var cum = 0, rows2 = "";
      for (var m = 0; m < 7; m++) {
        var rv = avgs[m] * days[m] * f;
        cum += rv;
        rows2 += "<tr><td>B" + (m + 1) + "</td><td>" + labels[m] + "</td><td>" +
          (avgs[m] * 100).toFixed(2) + "%</td><td>" + usd(rv, 4) + "</td><td>" +
          usd(cum, 4) + "</td><td>" +
          (ltv120 > 0 ? (rv / ltv120 * 100).toFixed(1) + "%" : "-") + "</td></tr>";
      }
      $("ltvBody").innerHTML = rows2;

      var order = (d1 >= d3 && d3 >= d7 && d7 >= d14 && d14 >= d30)
        ? ""
        : "The retention you entered does not decrease over time (D1 >= D3 >= D7 >= D14 >= D30). Real data almost always decreases, so please check it. ";
      $("ltvVerdict").className = "roi-verdict";
      $("ltvVerdict").innerHTML = order + "LTV per install after 120 days is <b>" + usd(ltv120, 3) +
        "</b>. This is also the <b>break-even CPI cap</b> for this period. If you pay more than this, the install does not pay back within 120 days. If you pay less, the difference is the safety margin per install. The model covers D1 to D120 (install day D0 is not included) and assumes retention after D30 decreases along a preset curve.";
    }

    /* ---- Panel B: media plan chain Budget -> ROAS ---- */
    function calcPlan() {
      var budget = num($("ltpBudget").value),
          cpi = num($("ltpCpi").value),
          d1 = num($("ltpD1").value) / 100,
          d7 = num($("ltpD7").value) / 100,
          d30 = num($("ltpD30").value) / 100,
          life = num($("ltpLife").value),
          imp = num($("ltpImp").value),
          ecpm = num($("ltpEcpm").value);

      var installs = cpi > 0 ? budget / cpi : 0;
      var f = imp * ecpm / 1000; /* $ per retained user per day */
      /* interpolate D3 and D14 so the plan reuses the SAME 7-bucket decay
         as the LTV tab — the two tabs now agree instead of the old version
         that held 30-day retention flat for the whole lifespan */
      var d3 = interp(1, d1, 7, d7, 3);
      var d14 = interp(7, d7, 30, d30, 14);
      var avgs = bucketAvgs(d1, d3, d7, d14, d30);
      var rud = retainedUserDays(avgs, life); /* retained user-days per install */
      var revPerInstall = rud * f;
      var estRev = installs * revPerInstall;
      var avgDau = life > 0 ? installs * rud / life : 0;
      var dailyRev = avgDau * f; /* average daily revenue over the lifespan */
      var roas = budget > 0 ? estRev / budget : 0;
      var beCpi = revPerInstall;

      $("ltpInstalls").textContent = fmtInt(installs);
      $("ltpDau").textContent = avgDau > 1000 ? fmtInt(avgDau) : avgDau.toFixed(1);
      $("ltpDaily").textContent = usd(dailyRev);
      $("ltpEst").textContent = usd(estRev);
      $("ltpRoas").textContent = roas.toFixed(3);
      $("ltpBe").textContent = usd(beCpi, 3);

      var v = $("ltpVerdict");
      if (roas >= 1) {
        v.className = "roi-verdict ok";
        v.innerHTML = "Projected ROAS is <b>" + roas.toFixed(3) + "</b> over " + fmtInt(life) +
          " days, above break-even. Modeled LTV per install: <b>" + usd(beCpi, 3) +
          "</b>. You pay <b>" + usd(cpi, 2) + "</b> per install, so each install leaves a surplus of <b>" +
          usd(beCpi - cpi, 3) + "</b>. There is room to raise CPI or budget step by step.";
      } else {
        v.className = "roi-verdict";
        v.innerHTML = "Projected ROAS is <b>" + roas.toFixed(3) + "</b> over " + fmtInt(life) +
          " days, not yet at break-even for this period (IAA usually needs more time to pay back). " +
          "LTV per install: <b>" + usd(beCpi, 3) + "</b> vs CPI <b>" + usd(cpi, 2) +
          "</b>, so each install is short by <b>" + usd(cpi - beCpi, 3) +
          "</b>. Two options: raise eCPM or impressions per DAU, or negotiate a lower CPI.";
      }
    }

    ["ltvD1", "ltvD3", "ltvD7", "ltvD14", "ltvD30", "ltvImp", "ltvEcpm"].forEach(function (id) {
      $(id).addEventListener("input", calcBuckets);
    });
    ["ltpBudget", "ltpCpi", "ltpD1", "ltpD7", "ltpD30", "ltpLife", "ltpImp", "ltpEcpm"].forEach(function (id) {
      $(id).addEventListener("input", calcPlan);
    });

    calcBuckets();
    calcPlan();
  })();

  /* =========================================================
     3b. IAP LTV & HYBRID PLAN (IAP monetization model)
     Same 7-bucket retention skeleton as the IAA tool; monetization
     factor becomes IAP ARPDAU = payer% on DAU x spend per payer/day.
     The hybrid plan tab extends the media-plan chain with both
     revenue streams: Daily Rev = DAU x (Imp x eCPM/1000 + IAP ARPDAU).
     ========================================================= */
  (function () {
    if (!$("iapD1")) return;
    bindTabs($("iapCard"));

    function usd(n, d) { return "$" + n.toFixed(d == null ? 2 : d); }

    /* App stores keep a cut (15–30%); 30% is the standard full rate.
       IAP revenue here is NET of that cut so it is not overstated. */
    var STORE_FEE = 0.30;
    function iapArpdaU(payerPct, spendPerPayer) {
      return (payerPct / 100) * spendPerPayer * (1 - STORE_FEE);
    }

    /* 7-bucket skeleton shared by both tabs */
    function bucketAvgs(d1, d3, d7, d14, d30) {
      var avgs = [
        (d1 + d3) / 2, (d3 + d7) / 2, (d7 + d14) / 2, (d14 + d30) / 2,
        (d30 * 0.5 + d30 * 0.25) / 2
      ];
      var prevEnd = d30 * 0.25;
      for (var k = 0; k < 2; k++) {
        avgs.push((prevEnd * 0.5 + prevEnd * 0.25) / 2);
        prevEnd = prevEnd * 0.25;
      }
      return avgs;
    }

    function calcIapLtv() {
      var d1 = num($("iapD1").value) / 100,
          d3 = num($("iapD3").value) / 100,
          d7 = num($("iapD7").value) / 100,
          d14 = num($("iapD14").value) / 100,
          d30 = num($("iapD30").value) / 100,
          payerPct = num($("iapPayer").value),
          spendPerPayer = num($("iapSpend").value);

      var arp = iapArpdaU(payerPct, spendPerPayer); /* $ per DAU per day from IAP */
      var labels = ["D1-D3", "D4-D7", "D8-D14", "D15-D30", "D31-D60", "D61-D90", "D91-D120"];
      var days = [3, 4, 7, 16, 30, 30, 30];
      var avgs = bucketAvgs(d1, d3, d7, d14, d30);

      var ltv30 = 0, ltv60 = 0, ltv90 = 0, ltv120 = 0;
      for (var j = 0; j < 4; j++) ltv30 += avgs[j] * days[j] * arp;
      ltv60 = ltv30 + avgs[4] * days[4] * arp;
      ltv90 = ltv60 + avgs[5] * days[5] * arp;
      ltv120 = ltv90 + avgs[6] * days[6] * arp;

      $("iapArp").textContent = usd(arp, 3);
      $("iapK30").textContent = usd(ltv30, 3);
      $("iapK60").textContent = usd(ltv60, 3);
      $("iapK90").textContent = usd(ltv90, 3);
      $("iapK120").textContent = usd(ltv120, 3);
      $("iapBeCpi").textContent = usd(ltv120, 3);

      var cum = 0, rows = "";
      for (var m = 0; m < 7; m++) {
        var rv = avgs[m] * days[m] * arp;
        cum += rv;
        rows += "<tr><td>B" + (m + 1) + "</td><td>" + labels[m] + "</td><td>" +
          (avgs[m] * 100).toFixed(2) + "%</td><td>" + usd(rv, 4) + "</td><td>" +
          usd(cum, 4) + "</td><td>" +
          (ltv120 > 0 ? (rv / ltv120 * 100).toFixed(1) + "%" : "-") + "</td></tr>";
      }
      $("iapBody").innerHTML = rows;

      $("iapVerdict").className = "roi-verdict";
      $("iapVerdict").innerHTML = "IAP alone can pay up to <b>" + usd(ltv120, 3) +
        "</b> per install over 120 days (IAP ARPDAU <b>" + usd(arp, 3) +
        "</b>, after the 30% store fee). Add the IAA LTV from the tool above to get the total CPI cap for a hybrid game. " +
        "If you buy installs below that number, the difference is the margin per install.";
    }

    function calcIapPlan() {
      var budget = num($("ibBudget").value),
          cpi = num($("ibCpi").value),
          d1 = num($("ibD1").value) / 100,
          d7 = num($("ibD7").value) / 100,
          d30 = num($("ibD30").value) / 100,
          life = num($("ibLife").value),
          imp = num($("ibImp").value),
          ecpm = num($("ibEcpm").value),
          payerPct = num($("ibPayer").value),
          spendPerPayer = num($("ibSpend").value);

      var installs = cpi > 0 ? budget / cpi : 0;
      var fAd = imp * ecpm / 1000; /* ad $ per retained user per day */
      var arp = iapArpdaU(payerPct, spendPerPayer); /* net IAP $ per retained user per day */
      /* same decaying 7-bucket retention as the LTV/IAA tabs (no more flat
         30-day retention held across the whole lifespan) */
      var d3 = interp(1, d1, 7, d7, 3);
      var d14 = interp(7, d7, 30, d30, 14);
      var avgs = bucketAvgs(d1, d3, d7, d14, d30);
      var rud = retainedUserDays(avgs, life);
      var adPerInstall = rud * fAd;
      var iapPerInstall = rud * arp;
      var revPerInstall = adPerInstall + iapPerInstall;
      var estRev = installs * revPerInstall;
      var avgDau = life > 0 ? installs * rud / life : 0;
      var dailyTotal = avgDau * (fAd + arp); /* average daily revenue */
      var roas = budget > 0 ? estRev / budget : 0;
      var beCpi = revPerInstall;
      var iapShare = revPerInstall > 0 ? iapPerInstall / revPerInstall * 100 : 0;

      $("ibInstalls").textContent = fmtInt(installs);
      $("ibDau").textContent = avgDau > 1000 ? fmtInt(avgDau) : avgDau.toFixed(1);
      $("ibDaily").textContent = usd(dailyTotal);
      $("ibEst").textContent = usd(estRev);
      $("ibRoas").textContent = roas.toFixed(3);
      $("ibBe").textContent = usd(beCpi, 3);

      var v = $("ibVerdict");
      if (roas >= 1) {
        v.className = "roi-verdict ok";
        v.innerHTML = "Hybrid ROAS is <b>" + roas.toFixed(3) + "</b> over " + fmtInt(life) +
          " days, above break-even. IAP brings in <b>" + iapShare.toFixed(1) +
          "%</b> of revenue. Each install leaves a surplus of <b>" + usd(beCpi - cpi, 3) +
          "</b> over the current CPI.";
      } else {
        v.className = "roi-verdict";
        v.innerHTML = "Hybrid ROAS is <b>" + roas.toFixed(3) + "</b> over " + fmtInt(life) +
          " days. IAP brings in <b>" + iapShare.toFixed(1) + "%</b> of revenue. Each install is short by <b>" +
          usd(cpi - beCpi, 3) + "</b> to reach break-even. Three options: raise payer conversion " +
          "(an early-game offer), raise spend per payer (value packs), or negotiate a lower CPI.";
      }
    }

    ["iapD1", "iapD3", "iapD7", "iapD14", "iapD30", "iapPayer", "iapSpend"].forEach(function (id) {
      $(id).addEventListener("input", calcIapLtv);
    });
    ["ibBudget", "ibCpi", "ibD1", "ibD7", "ibD30", "ibLife", "ibImp", "ibEcpm", "ibPayer", "ibSpend"].forEach(function (id) {
      $(id).addEventListener("input", calcIapPlan);
    });

    calcIapLtv();
    calcIapPlan();
  })();

  /* =========================================================
     4. MOBILE NAV TOGGLE (hamburger)
     ========================================================= */
  (function () {
    var t = $("navToggle");
    var links = document.querySelector(".nav-links");
    if (!t || !links) return;
    t.addEventListener("click", function () {
      var open = links.classList.toggle("open");
      t.classList.toggle("open", open);
      t.setAttribute("aria-expanded", String(open));
      t.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && links.classList.contains("open")) {
        links.classList.remove("open");
        t.classList.remove("open");
        t.setAttribute("aria-expanded", "false");
        t.setAttribute("aria-label", "Open menu");
      }
    });
    links.addEventListener("click", function (e) {
      if (e.target && e.target.tagName === "A") {
        links.classList.remove("open");
        t.classList.remove("open");
        t.setAttribute("aria-expanded", "false");
      }
    });
  })();

})();
