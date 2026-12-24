/* ============================================================
   Q&A knowledge base for the portfolio chat widget.
   Answers use only facts that exist on the page itself.
   kw = normalized (lowercase, no diacritics) trigger keywords.
   a  = answer text (HTML allowed: <b> only).
   actions:
     { t: "case",    v: "c1", l: "View case study" }  -> opens tab + scrolls
     { t: "section", v: "tools", l: "..." }           -> scrolls to section
     { t: "mailto",  href: "...", l: "..." }          -> link
   ============================================================ */

window.PORTFOLIO_QA = [
  {
    kw: ["binrou", "bakery", "banh", "local", "hyper-local", "hyperlocal", "message lead", "message leads", "radius", "pacing", "cost per message"],
    a: "Case <b>Binrou Bakery</b> (local retail, Message Lead): a 50M VND monthly budget on an audience pool of about 900k. I adjusted the radius exclusions to stop paying CPM for areas the shop could not serve, and fixed uneven budget delivery with manual pacing. CPM fell by half (about 20k VND on average), the campaign reached <b>1,972 messages</b>, and cost per message fell from 30k to <b>21.7k VND</b>.",
    actions: [{ t: "case", v: "c5", l: "View case study" }]
  },
  {
    kw: ["user acquisition", "ua", "keo user", "chay app", "mobile app", "app marketing", "mmp", "appsflyer", "adjust", "postback", "cohort", "d7", "d1",
         "acquisition", "app campaigns", "app installs", "installs", "apps and games", "mobile games"],
    a: "I run <b>cross-platform user acquisition</b> for apps and games: <b>Ling Tutor</b> (IAA, US market, D7 ROAS 70%), <b>Traindoku Puzzle</b> (IAA, US and Tier 1, D1 ROAS 66%), <b>Galaxy Play</b> (IAP subscription, 23,435 paying subscribers across App + Web), <b>Bonboncar</b> (in-app event optimization on the booking event, 226 bookings), and games at <b>Blue Media</b> on AppLovin, Moloco, TikTok and Meta. I read CPI, D1/D7 ROAS, retention and LTV by cohort, and check them against postback data from the MMP (AppsFlyer, Adjust).",
    actions: [{ t: "section", v: "ua", l: "View User Acquisition" }]
  },
  {
    kw: ["ling tutor", "ling", "tiktok moi", "rating thap", "70%", "thi truong my", "us market",
         "language app", "language learning", "new tiktok account", "low rating"],
    a: "<b>Ling Tutor</b> is a language learning app that earns money from in-app ads (IAA). I ran it for the US market on TikTok and reached <b>D7 ROAS 70%</b> at 3,600 USD per month, with budget still growing, even with a brand-new TikTok account, no original creatives from the client and a low store rating. I structured the account by creative concept: each campaign holds one concept and one creative batch, and bids on IAA revenue or on target ROAS D0 at 65% to 85%.",
    actions: [{ t: "section", v: "ua", l: "View User Acquisition" }]
  },
  {
    kw: ["traindoku", "traindoku puzzle", "puzzle", "puzzle game", "puzzle games", "game giai do", "tier 1", "0.45", "66%", "split by geo"],
    a: "<b>Traindoku Puzzle</b> is a puzzle game that earns money from in-app ads (IAA). I ran it on AppLovin for the US and Tier 1 markets and reached <b>D1 ROAS 66%</b> at a <b>CPI of $0.45</b>. I split campaigns by GEO, so each market received budget in line with its own performance. At Blue Media I also ran two other puzzle games on Yandex Direct: Coffee Run Puzzle and Water Loop Puzzle.",
    actions: [{ t: "section", v: "ua", l: "View User Acquisition" }]
  },
  {
    kw: ["bonboncar", "thue xe", "o to", "booking", "226", "852", "lead form", "message ads",
         "car rental", "rent a car", "bookings", "lead ads"],
    a: "<b>Bonboncar</b> is a car rental app. The campaign used <b>in-app event optimization</b>, which means optimizing for the booking event inside the app. I ran it on Facebook, Google and Apple Search Ads, from a new ad account with a budget of 190M VND: <b>226 verified bookings</b> at a CPR of about 314k (71M spent) and 852 qualified message leads at a CPL of about 139.6k (119M spent).",
    actions: [{ t: "section", v: "ua", l: "View User Acquisition" }]
  },
  {
    kw: ["blue media", "game", "moloco", "applovin", "axon", "cpi", "reverse 1999", "bluepoch", "whilefun", "aerosync", "mihoyo", "yandex", "iec",
         "games", "gaming", "game app optimizer", "rewarded ads"],
    a: "At <b>Blue Media</b> (Game App Optimizer), I optimized UA for games by CPV, CPI and D1/D7 ROAS: WhileFun (AeroSync), a multi-game app, reached a <b>blended CPI of $0.20</b> in Indonesia on Facebook and TikTok by splitting campaigns into multi-game (MG) creatives that sell the app concept and single-game (SG) creatives for one game; Reverse: 1999 (Bluepoch) reached <b>D1 ROAS 10% and D7 ROAS 40%</b> on Moloco; IEC in Russia on Yandex Direct reached a CPI of $0.27 for Coffee Run Puzzle and a CPA of $0.4 for the Rewarded Ads event in Water Loop Puzzle.",
    actions: [{ t: "section", v: "experience", l: "View Experience" }]
  },
  {
    kw: ["lacoste", "8.3", "roas thang 9", "off peak", "eos", "asc", "advantage",
         "off-peak", "end of season", "september"],
    a: "Case <b>Lacoste (September, after the EOS scheme)</b>: in the same period last year, the brand spent 187M and reached only 3.6 ROAS. Instead of keeping spend high, I cut the budget to 116M (38% lower) to protect net profit. I also set aside 30% of the budget for Advantage+ Shopping Campaigns on D-Day to reach buyers who still had high purchase intent. Result: <b>8.3 ROAS, a 130% improvement</b> over the same period last year.",
    actions: [{ t: "case", v: "c1", l: "View case study" }]
  },
  {
    kw: ["lyn", "cir", "9.62", "10.2", "pre warm", "pre-warm", "holding demand", "atc", "retargeting",
         "add to cart", "d-day", "pre-sale", "momentum"],
    a: "Case <b>LyN</b>: the September CIR target was set at a strict 10.2%. Historical data showed that customers held back their purchases during the pre-warm days: %ATC and CTR rose sharply while conversions stayed low, a sign of <b>holding demand</b>. I kept the budget on Add to Cart and ViewContent objectives to build a large retargeting pool (pre-sale guard), then scaled hard on D-Day when the held-back purchases came in (momentum capture). Final CIR was <b>9.62%</b>, 0.58 points better than the plan.",
    actions: [{ t: "case", v: "c2", l: "View case study" }]
  },
  {
    kw: ["jnto", "unit cost", "420", "305", "message start", "tin nhan", "vung tau", "tay ninh", "long an", "tinh ve tinh", "mien trung quoc doi",
         "japan", "satellite", "provinces", "location targeting", "geo targeting"],
    a: "Case <b>JNTO</b>: Message Start campaigns ran only in Ho Chi Minh City, which pushed the unit cost to 420,000 VND, 17% above the KPI of 360,000 VND. I saw that the nearby satellite provinces (Vung Tau, Tay Ninh, Long An) had high-income audiences but lower auction competition. I advised the client to remove the location limit and move targeting to these satellite hubs. Unit cost fell to about <b>305,000 VND (down 27%)</b>, which is below the original KPI.",
    actions: [{ t: "case", v: "c3", l: "View case study" }]
  },
  {
    kw: ["acfc", "sem", "dsa", "brand search", "ctr 41", "41%", "sku", "crawl", "index", "html", "long tail", "kiem tra ma nguon",
         "dynamic search", "search ads", "source code", "long-tail"],
    a: "Case <b>ACFC</b>: Brand Search had already reached a CTR of 41%, and the main keyword groups were almost fully used. Instead of only optimizing at the campaign level, I audited the HTML source code of the site. Product metadata sat neatly inside <b>div.product-item-details</b>, and the h3 and a.product-item-link tags were nested in a consistent way, so Google's bot could index 100% of the pages. Based on that pattern, I confirmed that DSA (Dynamic Search Ads) was feasible to capture long tail queries and cover 100% of SKUs.",
    actions: [{ t: "case", v: "c4", l: "View case study" }]
  },
  {
    kw: ["galaxy play", "galaxy", "23435", "23,435", "dang ky", "app", "ngan sach bi cat", "61.2", "web",
         "subscription", "subscribers", "budget cut", "streaming"],
    a: "For <b>Galaxy Play</b>, the budget was cut by 61.2% in the middle of the campaign (1.52B to 590M VND). The platforms were Facebook, Google, TikTok, Unity and ad networks. The page also had a tracking error: some clicks on it dropped the tracking link, so not every platform could record its results. I audited the MMP data and split the budget to match: <b>TikTok for iOS and Android, Meta for Android and Web</b>, with campaigns on each platform also split by region (North and South Vietnam). Gross revenue held at 1.45B VND, with 23,435 paying subscribers across App + Web, and blended CIR fell from 62.6% to 40.4%. The site has simulations of the campaign planner, cross-platform dashboard and UA command center, the three tools I used for this account. You can find them under Try my tool, in the Planning tools tab.",
    actions: [{ t: "section", v: "tools", l: "Open Planning tools" }]
  },
  {
    kw: ["roi", "roas", "tinh roi", "may tinh", "breakeven", "hoa von", "loi nhuan",
         "roi calculator", "profit", "net profit", "margin"],
    a: "In <b>Try my tool</b>, the Calculators tab has an ROI/ROAS calculator. You enter budget, CPC, conversion rate, order value and profit margin, and it shows revenue, ROAS, net profit and the break-even point right away. Everything runs in your browser, and no data is sent anywhere.",
    actions: [{ t: "section", v: "grpCalc", l: "Open ROI calculator" }]
  },
  {
    kw: ["csv", "upload", "tai data", "tai file", "phan tich data", "phan tich csv", "kpi", "dashboard", "ctr", "cpc", "cpm", "cpa",
         "campaign data", "data analysis", "analyze data", "analyzer", "spreadsheet"],
    a: "In <b>Try my tool</b>, the Calculators tab has a campaign data analyzer. By default it creates sample data, so you can see KPIs, a spend chart and top campaigns right away. Click “Generate new data” to create a new set, or upload a real CSV from Facebook, TikTok or Google Ads (columns are detected automatically). There is nothing to install and no login, and your data stays on your device.",
    actions: [{ t: "section", v: "grpCalc", l: "Open CSV analyzer" }]
  },
  {
    kw: ["ltv", "break even", "break-even", "breakeven", "iaa", "iap", "in-app", "hybrid", "payer", "arppu", "goi mua", "retention", "arpdau", "ecpm", "minigame", "ab test", "a/b", "funnel", "kiem dinh", "significance", "p-value", "diem nghen", "bottleneck",
         "lifetime value", "in-app ads", "in-app purchase", "ab testing", "a/b test", "z-test"],
    a: "In <b>Try my tool</b>, the Calculators tab has: <b>A/B Test Significance</b> (a z-test with sample numbers already filled in, which you can change), <b>Funnel Diagnostic</b> (draws a 5-step funnel and shows the bottleneck against a benchmark for each step), <b>LTV & Break-Even IAA</b> (uses the same formulas as the media plan I run in real work: 7-bucket retention gives LTV D30/60/90/120, plus the chain Budget → Installs → Avg DAU → Revenue → ROAS), and <b>IAP & Hybrid</b> for games that earn money from in-app purchases. ARPDAU(IAP) = payer% × spend/payer/day × 0.7 (after the 30% store fee), and a hybrid tab combines ad revenue and IAP revenue to give total ROAS.",
    actions: [{ t: "section", v: "grpCalc", l: "Open Calculators" }]
  },
  {
    kw: ["pdf", "tai ho so", "tai profile", "tai tai lieu", "tai xuong", "cv",
         "download", "profile", "resume", "print"],
    a: "At the end of Try my tool there is a <b>“Download PDF profile”</b> button. Your browser opens the print dialog, and you choose “Save as PDF” to get a profile with app UA results, all 5 case studies, experience and contact details.",
    actions: [{ t: "section", v: "lab", l: "Go to PDF download" }]
  },
  {
    kw: ["cach lam", "quy trinh", "brief", "approach", "nguyen nhan goc", "chi so bac hai", "chien luoc", "phan tich",
         "handle a brief", "process", "workflow", "root cause", "secondary metrics", "how do you work", "strategy"],
    a: "My process for a performance brief: I read <b>secondary metrics</b> such as CTR and CPC/CPR before I decide on a strategy, and I look for the <b>root cause</b> of a problem before I make a decision, because ROAS is only the result of the metrics that come before it. The three steps are in the About section.",
    actions: [{ t: "section", v: "approach", l: "View my process" }]
  },
  {
    kw: ["kinh nghiem", "background", "market research", "media planning", "gioi thieu", "ban la ai", "muc tieu nghe nghiep", "3 nam", "3+ nam",
         "experience", "about you", "who are you", "career", "work history", "3 years", "3+ years"],
    a: "I am <b>Ho Dac Hieu Thong</b>, a Performance Marketer and User Acquisition specialist in Ho Chi Minh City, with more than 3 years in marketing. I started in Market Research (qualitative and quantitative), then moved to Media Planning and hands-on ad optimization. I have a background in data, planning and client-facing work, and UA experience for apps and games from FADO GO to my current freelance projects. The full list of roles is in the Experience section.",
    actions: [{ t: "section", v: "experience", l: "View Experience" }]
  },
  {
    kw: ["lien he", "contact", "email", "mail", "dien thoai", "so dien thoai", "phone", "goi", "zalo", "o dau", "dia chi", "tphcm",
         "reach you", "get in touch", "phone number", "call", "ho chi minh"],
    a: "You can contact me by email at <b>hieuthong.workmail@gmail.com</b> or by phone at <b>(+84) 826 057 370</b>. I work in Ho Chi Minh City, Vietnam. If you want to leave a question here, type it in the chat box and I will draft an email to Thong for you.",
    actions: [{ t: "mailto", href: "mailto:hieuthong.workmail@gmail.com", l: "Write an email" }]
  },
  {
    kw: ["cong cu", "tool", "martech", "planner", "naming convention", "command center", "commandcenter", "tu xay",
         "planning tools", "campaign structure", "budget allocation", "naming"],
    a: "I built 3 planning tools for my daily work: <b>Campaign Structure Planner</b> (splits budget by OS, audience and objective, and creates the naming convention), <b>Cross-platform Dashboard</b> (upload CSV files from FB/TikTok to calculate spend, CAC and CPM), and <b>UA Command Center</b> (tracks conversions in real time). You can try all three in Try my tool, in the Planning tools tab.",
    actions: [{ t: "section", v: "tools", l: "Open Planning tools" }]
  },
  {
    kw: ["client", "khach hang", "lam viec voi", "thuong hieu", "hang", "brand",
         "clients", "worked with", "brands", "industries", "customers"],
    a: "I have worked with clients in fashion retail, travel, e-commerce and apps. The full list, split into Performance and Branding groups, is in the Clients and platforms section.",
    actions: [{ t: "section", v: "clients", l: "View client list" }]
  }
];

window.PORTFOLIO_FALLBACK = {
  a: "This question is not covered on the site yet, so I do not want to guess. You can send it to Thong by email. The message is already drafted, so you only need to press send.",
  actions: []
};
