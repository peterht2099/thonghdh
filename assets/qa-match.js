/* ============================================================
   Contextual matching for the chat (no network, no model).
   A question is read in four steps:
   1. normalise: lowercase, no diacritics, simple plural, small typos
   2. add the topic for words with the same meaning (English, Vietnamese)
   3. find which plan or project it is about, from the question itself
      or from the last answer
   4. score every answer in that context: rare and longer keywords
      count more than common ones
   ============================================================ */
(function (root) {
  "use strict";

  function plain(s) {
    return String(s || "").toLowerCase().normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "").replace(/\u0111/g, "d");
  }
  function stem(w) {
    if (/^[a-z]+$/.test(w) && w.length > 3 && /s$/.test(w) && !/(ss|us|is|as)$/.test(w)) {
      return /ies$/.test(w) ? w.slice(0, -3) + "y" : w.slice(0, -1);
    }
    return w;
  }
  function tokens(s) {
    return (plain(s).match(/\$?[a-z0-9]+(?:[.,][0-9]+)*%?/g) || []).map(stem);
  }

  /* topic word -> other ways to say it */
  var SAME = {
    "budget": ["ngan sach", "chi tieu", "how much money", "how much", "investment", "media cost", "bao nhieu tien", "phan bo", "spending"],
    "result": ["ket qua", "outcome", "forecast", "du kien", "ky vong", "du doan", "performance", "estimate", "chi tieu kpi", "expected", "expect"],
    "creative": ["mau quang cao", "noi dung quang cao", "ad concept", "visual", "hinh anh", "sang tao", "artwork"],
    "risk": ["rui ro", "downside", "go wrong", "danger", "van de"],
    "test": ["thu nghiem", "kiem thu", "testing", "a b test", "experimenting"],
    "schedule": ["lich", "lich chay", "thoi gian", "how long", "duration", "tien do", "roadmap", "timing", "khi nao", "plan by month"],
    "audience": ["doi tuong", "khach hang muc tieu", "who do you target", "target audience", "target group", "target user", "tep khach"],
    "channel": ["kenh", "nen tang", "media mix"],
    "renewal": ["gia han", "giu chan", "giu nguoi dung", "keep user", "keep customer", "come back", "returning user"],
    "measure": ["do luong", "theo doi", "measurement", "measuring", "tracked", "track"],
    "scale": ["tang ngan sach", "scaling", "scale up", "increase spend", "raise the budget", "raise budget", "mo rong"],
    "structure": ["cau truc", "setup", "account structure", "structured", "organise", "organize"],
    "market": ["thi truong"],
    "summary": ["tom tat", "tong quan", "tldr", "tl dr", "gist", "in brief", "quick version", "noi ve gi", "explain", "summarize", "summarise"],
    "payback": ["hoan von", "hoa von", "pay back"],
    "assumption": ["gia dinh", "assume", "where do the number", "how do you estimate", "co so"],
    "proposal": ["de xuat", "ke hoach", "deck", "slide", "pdf plan"],
    "experience": ["kinh nghiem", "lam o dau", "work at"],
    "contact": ["lien lac", "lien he", "hire", "hire you", "tuyen dung"]
  };

  var STOP = {};
  ("a an the is are was were be been do does did can could would will should i you your me my we it its this that these those to of in on for with and or " +
   "by from at as about what which who why how when where tell show give explain more please hi hello hey there have has use used using thong his her their " +
   "plan proposal deck slide project campaign app game la gi cua va cho cac nhung nhu the nao ve co khong bao nhieu toi ban minh trong o duoc work any one many " +
   "much know want get let us so then ok thank thanks go into if not no yes also just").split(" ").forEach(function (w) { STOP[stem(w)] = 1; });

  /* names that belong to one real project on this site, never to a plan */
  var SITE_NAMES = ["lacoste", "lyn", "jnto", "acfc", "binrou", "ling tutor", "traindoku", "bonboncar", "blue media", "whilefun", "coffee run", "water loop", "fado", "yandex"];
  var PLAN_CUE = ["plan", "proposal", "expect", "estimate", "forecast", "2027", "would", "will", "q1", "budget split"];
  var REAL_CUE = ["did", "actual", "actually", "achieved", "reached", "real", "was", "were", "happened", "ran", "got", "2026"];

  function join(t) { return " " + t.join(" ") + " "; }
  function has(hay, phrase) { return hay.indexOf(" " + phrase + " ") !== -1; }
  function any(hay, list) { return list.some(function (p) { return has(hay, tokens(p).join(" ")); }); }

  function near(a, b) { /* one letter added, missing, changed or swapped */
    if (Math.abs(a.length - b.length) > 1) return false;
    var i = 0; while (i < a.length && a[i] === b[i]) i++;
    if (a.length === b.length) {
      return a.slice(i + 1) === b.slice(i + 1) ||
        (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
    }
    return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
  }

  function create(data) {
    var plans = data.plans || {};
    var all = [];
    function add(list, kind) {
      (list || []).forEach(function (e) {
        var kws = {};
        e.kw.forEach(function (k) { var t = tokens(k); if (t.length) kws[t.join(" ")] = t.length; });
        all.push({ src: e, kind: kind, plan: e.p && e.p !== "all" ? e.p : null, kws: kws,
          qt: e.q ? tokens(e.q).filter(function (w) { return !STOP[w]; }) : [], keys: (e.q ? [e.q] : []).concat(e.alias || []).map(function (x) { return tokens(x).join(" "); }) });
      });
    }
    add(data.site, "site"); add(data.about, "site"); add(data.pm, "site"); add(data.planQa, "plan");

    var df = {}, vocab = {};
    function learn(p) { p.split(" ").forEach(function (w) { vocab[w] = 1; }); }
    all.forEach(function (e) {
      Object.keys(e.kws).forEach(function (k) { df[k] = (df[k] || 0) + 1; learn(k); });
      e.qt.forEach(function (w) { vocab[w] = 1; });
    });
    Object.keys(SAME).forEach(function (k) { learn(k); SAME[k].forEach(function (v) { learn(tokens(v).join(" ")); }); });
    var names = {};
    Object.keys(plans).forEach(function (p) {
      names[p] = plans[p].names.map(function (n) { var t = tokens(n).join(" "); learn(t); return t; });
    });
    Object.keys(STOP).forEach(function (w) { vocab[w] = 1; });
    SITE_NAMES.forEach(function (n) { learn(tokens(n).join(" ")); });
    var words = Object.keys(vocab).filter(function (w) { return w.length >= 5 && /^[a-z]+$/.test(w); });

    function read(q) {
      var t = tokens(q).map(function (w) {
        if (w.length < 5 || vocab[w] || !/^[a-z]+$/.test(w)) return w;
        for (var i = 0; i < words.length; i++) if (near(w, words[i])) return words[i];
        return w;
      });
      var base = join(t), extra = [];
      Object.keys(SAME).forEach(function (k) {
        if (!has(base, k) && any(base, SAME[k])) extra.push(k);
      });
      return { t: t, base: base, full: extra.length ? base + "| " + extra.join(" | ") + " " : base };
    }

    function score(e, r) {
      var s = 0, hit = [];
      Object.keys(e.kws).sort(function (a, b) { return e.kws[b] - e.kws[a]; }).forEach(function (k) {
        if (!has(r.full, k)) return;
        /* a word already counted inside a longer phrase does not count twice */
        if (hit.some(function (h) { return has(" " + h + " ", k); })) return;
        hit.push(k);
        s += (1 + 0.9 * (e.kws[k] - 1)) * (1 + 1.2 / Math.sqrt(df[k]));
      });
      e.qt.forEach(function (w) { if (has(r.full, w) && !r.nameWords[w]) s += 0.35; });
      return s;
    }
    function best(pool, r) {
      var top = null, ts = 0;
      pool.forEach(function (e) { var s = score(e, r); if (s > ts + 1e-9) { ts = s; top = e; } });
      return { e: top, s: ts };
    }
    var siteAll = all.filter(function (e) { return !e.plan; });
    function pool(p) { return all.filter(function (e) { return e.plan === p; }); }
    var MIN = 1.2;

    /* returns { type: "answer", entries, plan } | { type: "which", plans, ask } | { type: "none", plan } */
    function find(q, ctx) {
      ctx = ctx || {};
      var r = read(q), key = r.t.join(" ");
      r.nameWords = {};
      var exact = all.filter(function (e) { return e.keys.indexOf(key) !== -1; })[0];
      if (exact) return { type: "answer", entries: [exact.src], plan: exact.plan };

      var named = Object.keys(plans).filter(function (p) {
        return names[p].some(function (n) { return has(r.base, n); });
      });
      if (any(r.base, ["all three", "each plan", "every plan", "compare the plans", "compare the three", "ca ba", "3 plan"])) named = Object.keys(plans);
      named.forEach(function (p) { names[p].forEach(function (n) { n.split(" ").forEach(function (w) { r.nameWords[w] = 1; }); }); });
      var siteName = any(r.base, SITE_NAMES);
      var planCue = any(r.base, PLAN_CUE), realCue = any(r.base, REAL_CUE);
      var left = r.t.filter(function (w) { return !STOP[w] && !r.nameWords[w]; });
      var site = best(siteAll, r);

      if (named.length && !siteName) {
        /* remove the names, so that only the topic is scored */
        var topic = { t: r.t, nameWords: r.nameWords, base: r.base, full: r.full };
        named.forEach(function (p) { names[p].forEach(function (n) { topic.full = topic.full.split(" " + n + " ").join(" ~ "); }); });
        if (named.length > 1) {
          var list = named.map(function (p) { var b = best(pool(p), topic); return b.s >= MIN ? b.e.src : pool(p)[0].src; });
          return { type: "answer", entries: list, plan: null };
        }
        var p = named[0], b = best(pool(p), topic);
        var own = siteAll.filter(function (e) { return names[p].some(function (n) { return n in e.kws; }); })[0];
        var ownTopic = own ? score(own, topic) : 0;
        if (own && !planCue && !ctx.plans) {
          if (realCue || !left.length || ownTopic > b.s) return { type: "answer", entries: [own.src], plan: p };
        }
        if (b.s >= MIN) return { type: "answer", entries: [b.e.src], plan: p };
        if (!left.length) return { type: "answer", entries: [pool(p)[0].src], plan: p };
        return { type: "none", plan: p };
      }

      if (siteName) return site.s >= MIN ? { type: "answer", entries: [site.e.src], plan: null } : { type: "none" };

      var per = Object.keys(plans).map(function (p) { var b = best(pool(p), r); return { p: p, e: b.e, s: b.s }; })
        .filter(function (x) { return x.s >= MIN; }).sort(function (a, b) { return b.s - a.s; });
      if (ctx.plan) {
        var here = per.filter(function (x) { return x.p === ctx.plan; })[0];
        if (here && here.s * 1.5 >= site.s) return { type: "answer", entries: [here.e.src], plan: ctx.plan };
      }
      var top = per[0] ? per[0].s : 0;
      /* "you", "your", "Thong": the question is about the person */
      var person = !planCue && any(r.base, ["you", "your", "yourself", "thong", "ban"]);
      if (person && site.s >= MIN) return { type: "answer", entries: [site.e.src], plan: null };
      if (site.s >= MIN && site.s >= top * (ctx.plans || planCue ? 1.3 : 0.9)) {
        return { type: "answer", entries: [site.e.src], plan: null };
      }
      if (per.length) {
        var close = per.filter(function (x) { return x.s >= top * 0.55; });
        if (close.length === 1) return { type: "answer", entries: [close[0].e.src], plan: close[0].p };
        return { type: "which", plans: close.map(function (x) { return x.p; }), ask: q };
      }
      if (site.s >= MIN) return { type: "answer", entries: [site.e.src], plan: null };
      return { type: "none", plan: ctx.plan || null };
    }
    return { find: find };
  }

  root.PortfolioMatch = { create: create, tokens: tokens };
})(typeof window !== "undefined" ? window : globalThis);
