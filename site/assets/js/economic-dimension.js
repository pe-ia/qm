/* Week 6, Economic dimension: LCC and MCDA. The course data (car and coffee life cycle costing, the AHP bicycle
   example, the Leontief truck economy), the calculations (cost per functional unit, discounting, depreciation and
   scaling, AHP weights and consistency, weighted-sum ranking), the quiz bank and the nine labs of this page.
   Only prices, quantities and cost structure from the "Life cycle costing" sheets and the AHP logic of the
   "Scenario ranking" sheets are used; no value from the course's ecoinvent-based sheets appears here. */
(function () {
  "use strict";
  const h = QM.h;
  const fmt = QM.fmt;
  const fx = QM.fixed;
  const esc = QM.esc;

  /* =====================================================================
     Data from the course material
     ===================================================================== */

  /* Car exercise. W06_StudiesBefore_Exercise (LCC)-solutions, sheet "Life cycle costing":
     gasoline car B9 (lifetime km), B10 (years before resale), F15 (vehicle), F16 (tax at purchase), F18 (insurance
     per year), F19 (registration tax per year), F21 and B21 (maintenance per 10,000 km), C22, F22 and B22 (4 tyres
     at 150 EUR every 20,000 km), C24 (= 0.0619047619 x 0.835 L per km) and F24 (2.05 EUR/L), F26 (resale value).
     Electric car B36, B37, F42, F43, F45, F46, F48, row 49, C51 (0.26 kWh per km), F51 (0.2 EUR/kWh), F53.
     Leasing F74 (8,800 EUR per year over B74 = 22,500 km). Relative electricity price by source M25:O25
     (labelled "GUESS so far" in K25). Conversion rate C29 (7.44 DKK per EUR).
     Spreadsheet totals used as checks: K22 = 0.45096548, L22 = 0.35644444, M22 = 0.34044444, N22 = 0.35844444,
     O22 = 0.38244444, P22 = 0.74755556 EUR per vehicle-km. */
  const CAR_SOL = {
    gas: { label: "Gasoline car", life: 150000, years: 10, purchase: 30000, tax: 2000, insurance: 500, registration: 200,
      maint: 750, maintEvery: 10000, tyres: 4, tyrePrice: 150, tyresEvery: 20000,
      energyPerKm: 0.0619047619047619 * 0.835, energyPrice: 2.05, energyUnit: "L", resale: 3000 },
    ev: { label: "Electric car", life: 225000, years: 10, purchase: 50000, tax: 0, insurance: 700, registration: 100,
      maint: 300, maintEvery: 10000, tyres: 4, tyrePrice: 150, tyresEvery: 20000,
      energyPerKm: 0.26, energyPrice: 0.2, energyUnit: "kWh", resale: 3000 },
    leasing: 8800,
    source: { wind: 0.6, pv: 0.9, coal: 1.3 },
    dkk: 7.44,
  };
  /* Video lecture 3 (1:50 and 3:15) shows an earlier version of the same sheets: gasoline car 40,000 EUR including
     taxes and 0.045 L per km (total 0.491 EUR/km), electric car 60,000 EUR and 0.2 kWh per km (total 0.389 EUR/km). */
  const CAR_VIDEO = {
    gas: Object.assign({}, CAR_SOL.gas, { purchase: 40000, tax: 0, energyPerKm: 0.045 }),
    ev: Object.assign({}, CAR_SOL.ev, { purchase: 60000, energyPerKm: 0.2 }),
    leasing: 8800,
    source: CAR_SOL.source,
    dkk: 7.44,
  };

  /* Coffee exercise (teaching session). W06_TeachingSession_Exercise LCC (coffee)- solutions, sheet "Life cycle
     costing": capsule E17 (2.1 DKK), paper cup E18 (0.5 DKK), standard machine E19 (1,500 DKK) over B13 = 14,600 cups
     (365 days x 2 drinkers x 2 cups x 10 years), bike trip B21 (2 km) at E21 (3.5 DKK/km) per B12 = 500 pods,
     electricity B23 (0.04 kWh per cup) at E23 (2.77 DKK/kWh), water B24 (0.1 L) at E24 (= 1/3 x 9 EUR/m3 in DKK/L),
     coffee waste B26 (0.0115 kg) at E26 (= 2/3 x 9/1000 x 7.46 DKK/kg), capsule waste B27 (0.002 kg) at
     E27 (= 0.05 EUR/kg x 7.44). Expensive pod machine E47 (2,500 DKK) over B41 (25,000 cups). Whole bean machine
     E76 (5,000 DKK) over B70 (30,000 cups), beans E74 (= 123 DKK/kg x 11.5 g), 10 bags of 1 kg per trip (B68, B69),
     grinding B81 (0.00056 kWh per cup). Checks: J18 = 2.83103047, K18 = 2.82829074, L18 = 2.20431461 DKK per cup. */
  const COFFEE = {
    capsule: 2.1, cup: 0.5, elecKWh: 0.04, elecPrice: 2.77, waterL: 0.1,
    waterPrice: (1 / 3) * 9 / 1000 * 7.44,
    coffeeWasteKg: 0.0115, coffeeWastePrice: (2 / 3) * 9 / 1000 * 7.46,
    capsuleWasteKg: 0.002, capsuleWastePrice: 0.05 * 7.44,
    tripKm: 2, tripCost: 3.5,
    std: { label: "Standard pod machine", short: "Standard pod", machine: 1500, cups: 14600, perTrip: 500 },
    exp: { label: "Expensive pod machine", short: "Expensive pod", machine: 2500, cups: 25000, perTrip: 500 },
    bean: { label: "Whole bean machine", short: "Whole bean", machine: 5000, cups: 30000, beanPrice: 123, grams: 11.5, bagsPerTrip: 10, grindKWh: 0.00056 },
  };

  /* AHP bicycle example. Video lecture 2, 2:42 (data), 4:16 to 5:25 (reverse negative, normalisation), 6:42 to 7:15
     (comparison matrix with e-LCA/LCC = 1/2, e-LCA/sLCA = 2, LCC/sLCA = 2), 8:46 (random index table). */
  const BIKES = {
    names: ["Bicycle 1", "Bicycle 2", "Bicycle 3"],
    crit: ["e-LCA (kg CO2-eq)", "LCC (EUR)", "s-LCA (h child labour)"],
    short: ["e-LCA", "LCC", "s-LCA"],
    values: [[20, 2000, 1], [10, 1500, 1.5], [15, 500, 0.3]],
  };
  /* Random index. RI_SLIDE: the table on the slide (video lecture 2, 8:46), which the coffee "Scenario ranking"
     sheet also uses (P41 = CI / 0.52). RI_SAATY: Saaty's values as listed by Canco, Kruja and Iancu (2021), Table 2. */
  const RI_SLIDE = [0, 0, 0, 0.52, 0.88, 1.11, 1.25, 1.35];
  const RI_SAATY = [0, 0, 0, 0.58, 0.90, 1.12, 1.24, 1.32, 1.41, 1.45, 1.49];

  /* Leontief's truck economy. Video lecture 1, 5:40 (slide "Input-Output models"): technical coefficients A
     (column = buying sector, row = supplying sector) and final demand Y of 1,000,000 for trucks. */
  const IO = {
    sectors: ["Trucks", "Metals", "Machines", "Ores"],
    A: [[0, 0.02, 0.02, 0.05], [0.15, 0.2, 0.2, 0], [0.2, 0.1, 0.2, 0.4], [0, 0.1, 0, 0]],
  };

  /* Cars for the ranking lab: costs from the car LCC above; carbon footprints are ILLUSTRATIVE ROUND VALUES, not
     from the course database (replace them with your own results from the tool). */
  const CAR_CARBON_ILLUSTRATIVE = [0.3, 0.15, 0.05, 0.1, 0.35];

  /* =====================================================================
     Calculations
     ===================================================================== */

  /* Cost per functional unit (EUR per vehicle-km) of one car, split as in the summary block J14:J18 of the sheet. */
  function carLines(c, opt) {
    opt = opt || {};
    const kmPerYear = c.life / c.years;
    const energy = c.energyPerKm * c.energyPrice;
    const maintenance = c.maint / c.maintEvery + (c.tyres * c.tyrePrice) / c.tyresEvery;
    const L = {
      purchase: (c.purchase + c.tax) / c.life,
      fixed: (c.insurance + c.registration) / kmPerYear,
      maintenance,
      energy: energy * (opt.factor == null ? 1 : opt.factor),
      leasing: opt.leasing ? opt.leasing / kmPerYear : 0,
      resale: -c.resale / c.life,
    };
    /* The solutions file prices the electricity sources with $L$16 (maintenance) instead of $L$17 (electricity):
       M19 = $L$16*M$25, and M22 = SUM(M14:M16) + M18 + M19 then drops the electricity row. */
    if (opt.sheetBug && opt.factor != null) L.energy = maintenance * opt.factor;
    L.total = L.purchase + L.fixed + L.maintenance + L.energy + L.leasing + L.resale;
    return L;
  }
  /* The six car scenarios of the sheet (petrol, electric with four electricity sources, leasing). */
  function carScenarios(D, corrected) {
    const bug = !corrected;
    return [
      { key: "gas", label: "Petrol", L: carLines(D.gas) },
      { key: "ev", label: "EV, grid", L: carLines(D.ev) },
      { key: "wind", label: "EV, wind", L: carLines(D.ev, { factor: D.source.wind, sheetBug: bug }) },
      { key: "pv", label: "EV, solar PV", L: carLines(D.ev, { factor: D.source.pv, sheetBug: bug }) },
      { key: "coal", label: "EV, hard coal", L: carLines(D.ev, { factor: D.source.coal, sheetBug: bug }) },
      { key: "lease", label: "EV, leasing", L: carLines(D.ev, { leasing: D.leasing }) },
    ];
  }

  /* Cost per cup (DKK) of one coffee system. */
  function coffeeLines(key, P) {
    const C = Object.assign({}, COFFEE, P || {});
    const m = Object.assign({}, COFFEE[key], (P && P[key]) || {});
    const water = C.waterL * C.waterPrice;
    const L = {};
    L.machine = m.machine / m.cups;
    if (key === "bean") {
      L.transport = (C.tripKm * C.tripCost * (m.grams / 1000)) / m.bagsPerTrip;
      L.power = (C.elecKWh + m.grindKWh) * C.elecPrice + water;
      L.consumables = (m.beanPrice * m.grams) / 1000 + C.cup;
      L.waste = C.coffeeWasteKg * C.coffeeWastePrice;
    } else {
      L.transport = (C.tripKm * C.tripCost) / m.perTrip;
      L.power = C.elecKWh * C.elecPrice + water;
      L.consumables = C.capsule + C.cup;
      L.waste = C.coffeeWasteKg * C.coffeeWastePrice + C.capsuleWasteKg * C.capsuleWastePrice;
    }
    L.total = L.machine + L.transport + L.power + L.consumables + L.waste;
    return L;
  }

  /* Car cash flows for discounting: year 0 purchase and tax, years 1..n running costs (escalated by f per year),
     resale credited in the last year. km per year from the sheet (lifetime / years) unless overridden. */
  function carCashFlows(c, d, f, kmPerYear) {
    const n = c.years;
    const km = kmPerYear || c.life / c.years;
    const varPerKm = c.maint / c.maintEvery + (c.tyres * c.tyrePrice) / c.tyresEvery + c.energyPerKm * c.energyPrice;
    const rows = [];
    let pv = 0, pvKm = 0, nominal = 0;
    for (let t = 0; t <= n; t++) {
      let cf = 0;
      if (t === 0) cf = c.purchase + c.tax;
      else cf = (c.insurance + c.registration + km * varPerKm) * Math.pow(1 + f, t);
      if (t === n) cf -= c.resale;
      const df = 1 / Math.pow(1 + d, t);
      pv += cf * df;
      nominal += cf;
      if (t > 0) pvKm += km * df;
      rows.push({ t, cf, df, pv: cf * df, cum: pv });
    }
    return { rows, pv, pvKm, nominal, km, totalKm: km * n, lev: pv / pvKm, simple: nominal / (km * n) };
  }

  /* AHP on a positive reciprocal matrix: the course method (normalise columns by their sums, average the rows),
     the geometric-mean method (Canco et al. 2021) and the principal eigenvector (power iteration). */
  function ahp(A, ri) {
    const n = A.length;
    const colSums = A[0].map((_, j) => A.reduce((s, r) => s + r[j], 0));
    const N = A.map((r) => r.map((v, j) => v / colSums[j]));
    const w = N.map((r) => r.reduce((s, v) => s + v, 0) / n);
    const rowSums = N.map((r) => r.reduce((s, v) => s + v, 0));
    const Aw = A.map((r) => r.reduce((s, v, j) => s + v * w[j], 0));
    const ratios = Aw.map((v, i) => v / w[i]);
    const lambda = ratios.reduce((s, v) => s + v, 0) / n;
    const g = A.map((r) => Math.pow(r.reduce((p, v) => p * v, 1), 1 / n));
    const gs = g.reduce((s, v) => s + v, 0);
    const wGeo = g.map((v) => v / gs);
    let v = new Array(n).fill(1 / n);
    for (let k = 0; k < 300; k++) {
      const u = A.map((r) => r.reduce((s, x, j) => s + x * v[j], 0));
      const s = u.reduce((a, b) => a + b, 0);
      v = u.map((x) => x / s);
    }
    const lambdaEig = A[0].reduce((s, x, j) => s + x * v[j], 0) / v[0];
    const table = ri || RI_SLIDE;
    const RI = table[n] == null ? NaN : table[n];
    const CI = n > 1 ? (lambda - n) / (n - 1) : 0;
    const CR = RI > 0 ? CI / RI : 0;
    return { n, colSums, N, w, rowSums, Aw, ratios, lambda, wGeo, wEig: v, lambdaEig, CI, RI, CR };
  }
  /* Build the reciprocal matrix from the upper-triangle judgements up[i][j] (i < j). */
  function recip(n, up) {
    const A = [];
    for (let i = 0; i < n; i++) {
      A.push([]);
      for (let j = 0; j < n; j++) A[i].push(i === j ? 1 : i < j ? up[i][j] : 1 / up[j][i]);
    }
    return A;
  }

  /* The course's ranking: reverse negative (column max minus value; lower is better for every criterion),
     normalisation by the column max of the reversed values, weighting, total score. */
  function rankScores(values, w, slideMode) {
    const m = values.length, n = w.length;
    const max = [], rev = [], max2 = [], norm = [], weighted = [], total = [];
    for (let j = 0; j < n; j++) max.push(Math.max(...values.map((r) => r[j])));
    values.forEach((r, i) => (rev[i] = r.map((v, j) => max[j] - v)));
    for (let j = 0; j < n; j++) max2.push(Math.max(...rev.map((r) => r[j])));
    rev.forEach((r, i) => (norm[i] = r.map((v, j) => (max2[j] > 0 ? v / max2[j] : NaN))));
    for (let i = 0; i < m; i++) {
      /* slideMode reproduces video lecture 2, 10:18: the s-LCA column enters un-normalised (0.5, 0, 1.2). */
      weighted.push(norm[i].map((v, j) => (slideMode && j === 2 ? rev[i][j] : v) * w[j]));
      total.push(weighted[i].reduce((s, v) => s + v, 0));
    }
    return { max, rev, max2, norm, weighted, total };
  }

  /* Leontief: total output x solving (I - A) x = y, and the supply-chain rounds y, Ay, A^2 y, ... */
  function solveIO(A, y) {
    const n = A.length;
    const M = A.map((r, i) => r.map((v, j) => (i === j ? 1 : 0) - v).concat([y[i]]));
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      [M[c], M[p]] = [M[p], M[c]];
      for (let r = 0; r < n; r++) {
        if (r === c) continue;
        const f = M[r][c] / M[c][c];
        for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
      }
    }
    return M.map((r, i) => r[n] / r[i]);
  }
  const matVec = (A, v) => A.map((r) => r.reduce((s, x, j) => s + x * v[j], 0));

  /* Saaty's scale as the 17 values 1/9 ... 1 ... 9. */
  const SAATY = [];
  for (let k = 9; k >= 2; k--) SAATY.push(1 / k);
  for (let k = 1; k <= 9; k++) SAATY.push(k);
  const saatyLabel = (v) => (v >= 1 ? String(Math.round(v)) : "1/" + Math.round(1 / v));
  const saatyIndex = (v) => SAATY.reduce((b, x, i) => (Math.abs(Math.log(x / v)) < Math.abs(Math.log(SAATY[b] / v)) ? i : b), 0);
  const SAATY_OPTS = SAATY.map((v) => [saatyLabel(v), saatyLabel(v)]);
  const parseSaaty = (s) => (String(s).indexOf("/") >= 0 ? 1 / parseFloat(String(s).split("/")[1]) : parseFloat(s));

  /* Exposed for the page's own consistency checks; nothing else uses it. */
  QM.economic = { carLines, carScenarios, coffeeLines, carCashFlows, ahp, recip, rankScores, solveIO, CAR_SOL, CAR_VIDEO, COFFEE, BIKES, IO };

  /* ---------- small view helpers ---------- */
  const eur = (x, d) => fx(x, d == null ? 3 : d);
  const pill = (text, cls) => '<span class="pill ' + (cls || "") + '">' + esc(text) + "</span>";
  function table(head, rows, opts) {
    opts = opts || {};
    let s = '<table class="dt' + (opts.cls ? " " + opts.cls : "") + '"><thead><tr>' + head.map((x) => "<th>" + x + "</th>").join("") + "</tr></thead><tbody>";
    rows.forEach((r) => {
      const cls = r.cls ? ' class="' + r.cls + '"' : "";
      const cells = r.cells || r;
      s += "<tr" + cls + ">" + cells.map((c, i) => "<td" + (i > 0 || opts.firstNum ? ' class="num"' : "") + ">" + c + "</td>").join("") + "</tr>";
    });
    return s + "</tbody></table>";
  }
  const wrapTable = (html) => h("div", { class: "table-wrap", html });

  /* =====================================================================
     Quiz bank: one entry per data-quiz block. Every option is [html, correct, why].
     ===================================================================== */
  const QUIZ = {
    pillars: [
      { q: "The lecture contrasts three overlapping circles (environment, economy, society) with three nested spheres (econosphere inside sociosphere inside biosphere). What does the nested picture add?", options: [
        ["That the three pillars are equally large and can be traded against each other", false, "That is the overlapping-circles view, which the lecture calls the weak sustainability framework."],
        ["That the market sits inside society, which sits inside the natural environment, so a change in the market can irreversibly affect the environment", true, "This is the lecture's point (video lecture 1, about 1:50): the economy depends on society and both depend on the biosphere."],
        ["That the economy is the largest sphere and contains the other two", false, "The econosphere is the innermost sphere, not the outermost."],
        ["That the three pillars do not interact at all", false, "The point of both pictures is that they interact; the nested one says how."],
      ] },
      { q: "Which pairing of pillar and life cycle tool matches the lecture?", options: [
        ["Environment: s-LCA; economy: e-LCA; society: LCC", false, "The labels are shuffled. s-LCA is the social tool."],
        ["Environment: e-LCA; economy: LCC; society: s-LCA", true, "Environmental life cycle assessment, life cycle costing and social life cycle assessment, one tool per pillar, all built on the same life cycle thinking."],
        ["Environment: LCC; economy: CBA; society: MFA", false, "LCC is the economic tool; MFA tracks material flows and is not a social tool."],
        ["All three pillars are covered by LCA alone", false, "LCA covers environmental impacts; costs and social impacts need LCC and s-LCA."],
      ] },
      { q: "What do the sustainability tools of the lecture have in common, according to video lecture 1?", options: [
        ["They all express results in money", false, "Only LCC, CBA and IO models are monetary; LCA uses impact units, MFA uses mass."],
        ["Life cycle thinking: first fix the system boundaries and the scope, then choose the tool that fits the scope", true, "The common ground is life cycle thinking. The quantified results can then be used to compare products, services or production lines."],
        ["They are all standardised by ISO", false, "LCA is (ISO 14040 and 14044); Toniolo et al. stress that LCC has no general ISO standard."],
        ["They can only be used by experts", false, "The lecture says they are challenging for non-experts, which is why it introduces them, not that they are reserved for experts."],
      ] },
      { q: "Toniolo et al. (2020) describe social LCA. Which statement fits their description?", options: [
        ["s-LCA impacts are always negative, like LCA impacts", false, "Toniolo et al. note that, unlike LCA, social impacts can also be positive."],
        ["s-LCA groups stakeholders into five categories (workers, local community, society, consumers, value chain actors), with subcategories such as child labour or fair salary", true, "That is the UNEP/SETAC (2009) structure. The AHP bicycle example uses one such subcategory: hours of child labour."],
        ["s-LCA is fully harmonised and uses characterisation factors agreed by the scientific community", false, "They describe s-LCA as still at a preliminary stage of harmonisation, often with scoring systems instead of agreed characterisation factors."],
        ["s-LCA ignores the life cycle and only looks at the factory", false, "It covers the whole life cycle, from raw materials to disposal."],
      ] },
    ],

    tools: [
      { q: "Material flow analysis rests on one physical principle. Which one?", options: [
        ["The time value of money", false, "That belongs to discounting in LCC, not to MFA."],
        ["Conservation of matter (mass balance), established in ancient Greece and introduced to modern chemistry by Lavoisier", true, "MFA quantifies flows and stocks of materials or substances in a defined system; what goes in must come out or be stocked. (The transcript's \"Le Boisier\" is Lavoisier.)"],
        ["The second law of thermodynamics", false, "MFA balances mass; it does not need entropy."],
        ["Pairwise comparison of criteria", false, "That is AHP, the decision method of Part 5; MFA balances masses."],
      ] },
      { q: "In the input-output example of video lecture 1 the technical coefficient of metals into trucks is 0.15. The final demand is 1,000,000 (money units) of trucks. How much metal is needed <em>directly</em> by the truck makers?", options: [
        ["150,000", true, "Direct requirement = $a_{\\text{metals,trucks}} \\times y_{\\text{trucks}} = 0.15 \\times 1\\,000\\,000$. The total including all indirect rounds is larger (about 264,700)."],
        ["0.15", false, "That is the coefficient per unit of truck output, not the amount for the whole demand."],
        ["About 264,700", false, "That is the total metal output once all supply-chain rounds are included, $x = (I - A)^{-1} y$, not the direct requirement."],
        ["200,000", false, "That is the direct requirement of machines (coefficient 0.2)."],
      ] },
      { q: "In the same example, total truck output comes out slightly above the 1,000,000 of final demand. Why?", options: [
        ["Because of a rounding error", false, "It is real: the Leontief solution gives about 1,012,600."],
        ["Because other sectors (metals, machines, ores) also buy trucks, so producing the final demand requires a few more trucks: the loops in the supply chain", true, "Total output solves $x = Ax + y$. The lecture points at such loops, for example machines needed to produce machines."],
        ["Because households buy more trucks than ordered", false, "Household purchases are the final demand $y$ itself."],
        ["Because the A matrix has negative entries", false, "All technical coefficients are non-negative."],
      ] },
      { q: "Which tool does the lecture describe as quantifying costs and benefits in monetary terms, mostly applied to political actions to quantify the welfare they provide?", options: [
        ["Life cycle costing", false, "LCC estimates the total cost of an asset over its life cycle; it is not focused on welfare from policy."],
        ["Cost-benefit analysis (CBA)", true, "CBA is a normative policy formulation tool that informs policymakers, and LCA or LCC outputs can feed into it."],
        ["Material flow analysis", false, "MFA works in mass units (flows and stocks of materials), not in welfare or money."],
        ["Analytic hierarchy process", false, "AHP ranks alternatives against several criteria with weights; it is not a monetary welfare measure."],
      ] },
      { q: "The lecture says LCC and environmental LCA are directly connected. In what sense?", options: [
        ["They use the same characterisation factors", false, "LCC has no characterisation factors; it uses prices."],
        ["They start from the same flows (mass and energy balances per functional unit), but LCC translates them into monetary flows and LCA into environmental impacts", true, "Same product system, functional unit, boundaries and inventory; different valuation. That is why the course tool can compute both from one inventory."],
        ["LCC is a subcategory of LCA impact assessment", false, "They are separate tools that share an inventory."],
        ["They were invented at the same time", false, "LCC began in the 1950s (UK construction, per the slides); LCA developed mostly in the 1980s and 1990s."],
      ] },
    ],

    "lcc-basics": [
      { q: "How does the teaching session define life cycle costing?", options: [
        ["The purchase price of a product plus taxes", false, "That is only the capital cost, the starting point of LCC."],
        ["An approach that assesses the total cost of an asset over its life cycle, including initial capital costs, maintenance costs, operating costs and the asset's residual value at the end of its life", true, "That is the teaching-session definition. LCC moves the decision from the cheapest purchase to the cheapest life cycle."],
        ["The environmental impact of a product expressed in euros", false, "Monetising impacts is closer to societal LCC with externalities; the course's LCC counts real costs."],
        ["A method to rank alternatives against several criteria", false, "That is MCDA, for example AHP."],
      ] },
      { q: "According to the slides, which event led to the wider adoption of LCC after its start in UK building construction in the 1950s?", options: [
        ["The 1987 Brundtland report", false, "That defined sustainable development; the slides tie LCC's spread to energy prices."],
        ["The 1973 energy crisis", true, "When energy became expensive, the running costs of buildings and equipment suddenly mattered as much as their purchase price. (Toniolo et al. trace even earlier uses: a US tractor contract in the 1930s and the US Department of Defense in the 1960s.)"],
        ["The first ISO standard for LCC in 1997", false, "1997 is the first LCA standard (ISO 14040); LCC has no general ISO standard."],
        ["The launch of ecoinvent in 2003", false, "That is an LCA database milestone."],
      ] },
      { q: "Toniolo et al. (2020) distinguish three types of LCC (after Hunkeler et al., 2008). Which type includes all costs associated with the life cycle that are borne by <em>anyone</em> in society, today or in the long-term future?", options: [
        ["Conventional LCC", false, "Conventional LCC covers the real, internal costs of the main actor, sometimes without end-of-life costs."],
        ["Environmental LCC", false, "Environmental LCC covers the costs borne by the actors of the life cycle (suppliers, manufacturer, user, end-of-life actors), aligned with an LCA."],
        ["Societal LCC", true, "Societal LCC widens the circle to everybody in society, now and later, so it can include external costs."],
        ["Discounted LCC", false, "Discounting is a calculation step that any type can use, not one of the three types."],
      ] },
      { q: "Unlike LCA, is LCC structured by an international standard, according to Toniolo et al.?", options: [
        ["Yes, ISO 14040 covers both", false, "ISO 14040 and 14044 cover LCA only."],
        ["Only for buildings: ISO 15686-5:2008 gives guidelines for the building sector, so authors propose generic step lists such as Dhillon's 10 steps", true, "The steps run from determining the purpose, through data, sanity checks and sensitivity analysis, to documenting, presenting and updating the analysis."],
        ["Yes, ISO 15686-5 applies to every product", false, "Toniolo et al. stress that it is for buildings and cannot be applied to other contexts."],
        ["No, and LCC has no recognised steps at all", false, "Several step lists exist (Dhillon 2010; Greene and Shaw 1990, grouped in four phases like LCA)."],
      ] },
      { q: "In the teaching session's poll, which of these is <em>not</em> one of the three implications of LCC that the following slide lists?", options: [
        ["Pricing: knowing the LCC ensures an appropriate price for the product", false, "This is one of the three implications."],
        ["Performance management: consequences of releasing a product, areas where cost reduction is most effective", false, "This is one of the three implications."],
        ["Decision-making: premises for introducing or continuing a product", false, "This is one of the three implications."],
        ["Mass and energy balance estimation", true, "LCC uses the mass and energy balances as input; estimating them is not an implication of LCC. (It was also the least chosen answer, 30%.)"],
      ] },
    ],

    "lcc-formula": [
      { q: "In the LCC simple formula of the slides, how does the residual value enter?", options: [
        ["It is added, like the other costs", false, "The residual value is money you get back at the end of life, so it lowers the LCC."],
        ["It is subtracted: LCC = capital + lifetime operating + lifetime maintenance + disposal costs minus residual value", true, "In the car sheet the resale value appears with quantity $-1$, giving a negative cost per km (for example $-3\\,000/150\\,000 = -0.02$ EUR/km)."],
        ["It replaces the disposal cost", false, "Both can occur: you may pay to dispose of parts and still sell the rest."],
        ["It is ignored in LCC", false, "The slides list it as the fifth building block."],
      ] },
      { q: "The gasoline car of the exercise costs 30,000 EUR plus 2,000 EUR tax at purchase and is resold for 3,000 EUR after 10 years. What is the straight-line annual depreciation (teaching session: capital cost minus residual value, divided by useful lifetime)?", options: [
        ["2,900 EUR per year", true, "$(32\\,000 - 3\\,000)/10 = 2\\,900$ EUR per year."],
        ["3,200 EUR per year", false, "That forgets to subtract the residual value."],
        ["2,700 EUR per year", false, "That leaves out the 2,000 EUR tax at purchase, which is part of the capital cost."],
        ["3,500 EUR per year", false, "That adds the residual value instead of subtracting it."],
      ] },
      { q: "A plant costs 10 million EUR. With the teaching session's scaling rule $C_2 = C_1 (S_2/S_1)^n$ and $n = 0.67$, roughly what does a plant of twice the capacity cost?", options: [
        ["20 million EUR", false, "That assumes cost proportional to capacity ($n = 1$), which ignores economies of scale."],
        ["About 15.9 million EUR", true, "$10 \\times 2^{0.67} = 10 \\times 1.59 = 15.9$ million EUR."],
        ["About 13.4 million EUR", false, "That is $10 \\times 2 \\times 0.67$: multiplying by $n$ instead of raising to the power $n$."],
        ["6.7 million EUR", false, "A bigger plant does not get cheaper in total; only the cost per unit of capacity falls."],
      ] },
      { q: "With the same rule ($n = 0.67$), what happens to the capital cost <em>per unit of capacity</em> when the capacity doubles?", options: [
        ["It stays the same", false, "Only with $n = 1$, when cost is proportional to capacity and there is no economy of scale."],
        ["It falls to about 80% of the original: $(S_2/S_1)^{n-1} = 2^{-0.33} \\approx 0.80$", true, "Cost per unit $= C_2/S_2 = (C_1/S_1)(S_2/S_1)^{n - 1}$. This is the \"reduction of per unit fixed cost\" on the slide."],
        ["It falls to 67%", false, "That confuses the exponent with the result."],
        ["It doubles", false, "That would need $n = 2$, strong diseconomies of scale."],
      ] },
      { q: "Video lecture 1 recommends a sensitivity analysis to support an LCC result. Why, according to the lecture?", options: [
        ["Because LCC has no formula", false, "It has one: the sum of the five building blocks."],
        ["Because the estimates depend on technology and prices that change day by day, so the calculations are uncertain", true, "The disadvantages slide lists time consuming, costly and technology (uncertain estimation). A sensitivity analysis shows which assumptions drive the result."],
        ["Because the residual value is always zero", false, "It usually is not zero (3,000 EUR for the cars)."],
        ["Because LCC is only used for low-technology products", false, "The slide says LCC is helpful for low-technology issues such as repair versus replacement, not that it is limited to them."],
      ] },
    ],

    discounting: [
      { q: "Toniolo et al. give $FC = PC\\,(1 + f)^n$. A maintenance job costs 1,000 EUR today. With 3% inflation per year, what will it cost in 10 years?", options: [
        ["About 1,344 EUR", true, "$1\\,000 \\times 1.03^{10} = 1\\,343.9$ EUR."],
        ["1,300 EUR", false, "That is simple interest ($1\\,000 \\times (1 + 10 \\times 0.03)$); prices compound."],
        ["About 744 EUR", false, "That discounts instead of inflating: $1\\,000/1.03^{10}$."],
        ["1,030 EUR", false, "That is one year of inflation."],
      ] },
      { q: "The car is resold for 3,000 EUR in year 10. What is its discounted present value at a discount rate of 5% ($DPV = FC/(1 + d)^n$)?", options: [
        ["About 1,842 EUR", true, "$3\\,000/1.05^{10} = 3\\,000/1.629 = 1\\,842$ EUR. Money received later is worth less today."],
        ["About 4,887 EUR", false, "That multiplies by $1.05^{10}$ instead of dividing."],
        ["1,500 EUR", false, "That subtracts $10 \\times 5\\%$ of the value, simple interest in the wrong direction."],
        ["3,000 EUR", false, "That is the undiscounted value, which is what the course spreadsheet uses ($d = 0$)."],
      ] },
      { q: "According to Toniolo et al., what does a <em>high</em> discount rate favour?", options: [
        ["Options with high capital cost, long life and low recurring costs", false, "That is what a low discount rate favours."],
        ["Options with low capital cost, short life and high recurring costs", true, "A high rate shrinks future costs, so paying later looks cheap and paying up front looks expensive."],
        ["Nothing: the discount rate never changes a ranking", false, "It can: it changes the weight of future costs relative to the purchase."],
        ["Options with the highest residual value", false, "A high rate makes a distant residual value worth less today."],
      ] },
      { q: "An energy saving retrofit costs 10,000 EUR now and saves 3,000 EUR per year for 4 years. What is its NPV at a discount rate of 8%?", options: [
        ["+2,000 EUR", false, "That is the undiscounted sum $4 \\times 3\\,000 - 10\\,000$; at 8% the later savings are worth less."],
        ["About -64 EUR", true, "Present value of the savings $= 3\\,000\\,(1.08^{-1} + 1.08^{-2} + 1.08^{-3} + 1.08^{-4}) = 3\\,000 \\times 3.312 = 9\\,936$ EUR, so NPV $= 9\\,936 - 10\\,000 = -64$ EUR: just not worth it at 8%."],
        ["About +1,205 EUR", false, "That discounts only the last saving ($3 \\times 3\\,000 + 3\\,000/1.08^4 - 10\\,000$)."],
        ["About -1,180 EUR", false, "That discounts every saving by four years."],
      ] },
      { q: "Does the course's car spreadsheet discount future costs?", options: [
        ["Yes, at 5% per year", false, "No discount rate appears in the sheet."],
        ["No: each cost is spread evenly over the lifetime kilometres, which is the same as discounting at $d = 0$", true, "For example insurance $= 500$ EUR per year $/ 15\\,000$ km per year. The NPV lab shows that discounting at 5% raises the levelised cost of both cars but keeps the electric car cheaper per km."],
        ["Yes, but only the resale value", false, "The resale value is divided by lifetime km like everything else."],
        ["It uses inflation but not discounting", false, "Neither appears: all prices are today's prices, spread evenly over the lifetime km."],
      ] },
      { q: "Toniolo et al. report (after Islam et al., 2015) that the discount rate exceeds the inflation rate. Why?", options: [
        ["Because of future risk", true, "Money in the future is uncertain, so it is discounted by more than inflation alone. (The difference is often called the real discount rate, roughly nominal rate minus inflation.)"],
        ["Because taxes are added to the discount rate", false, "Taxes are cost items, not part of the rate."],
        ["Because inflation is always negative", false, "Inflation is usually positive."],
        ["Because the discount rate is set by ISO", false, "No standard fixes it; choosing it is, in Toniolo's words, a fundamental phase of an LCC study."],
      ] },
    ],

    "car-exercise": [
      { q: "The car exercise uses the functional unit \"transporting 1 passenger safely in Europe for 1 km commuting\" and an occupancy of 1 person per vehicle. What is the reference flow?", options: [
        ["1 vehicle", false, "The vehicle is shared over all the km it drives; the flow per FU is a fraction of it."],
        ["1 vehicle-km (1 pers-km at occupancy 1)", true, "Every cost is expressed per vehicle-km, for example the purchase price divided by the lifetime km."],
        ["150,000 km", false, "That is the lifetime of the gasoline car, used to convert costs to the FU."],
        ["1 litre of petrol", false, "That is one input per FU, not the reference flow."],
      ] },
      { q: "The gasoline car costs 30,000 EUR and drives 150,000 km in its lifetime. What is the purchase cost per FU?", options: [
        ["0.20 EUR per km", true, "Quantity per FU $= 1/150\\,000$ vehicle, times $30\\,000$ EUR $= 0.20$ EUR/km. With the 2,000 EUR tax the purchase block is 0.213 EUR/km."],
        ["2.00 EUR per km", false, "Off by a factor of ten: check the zeros."],
        ["0.02 EUR per km", false, "That is the resale value per km ($3\\,000/150\\,000$)."],
        ["3,000 EUR per year", false, "That is a per-year figure; the FU is per km."],
      ] },
      { q: "The electric car pays 700 EUR insurance per year and drives 225,000 km in 10 years. What is the insurance cost per FU?", options: [
        ["About 0.031 EUR per km", true, "km per year $= 225\\,000/10 = 22\\,500$, so $700/22\\,500 = 0.0311$ EUR/km."],
        ["About 0.0031 EUR per km", false, "That divides by lifetime km without multiplying by the 10 years of insurance."],
        ["About 0.047 EUR per km", false, "That uses the gasoline car's 15,000 km per year."],
        ["70 EUR per km", false, "That divides by the 10 years only."],
      ] },
      { q: "Tyres: 4 tyres at 150 EUR every 20,000 km. What is the cost per FU?", options: [
        ["0.0075 EUR per km", false, "That is one tyre ($150/20\\,000$); the car needs four."],
        ["0.03 EUR per km", true, "Quantity per FU $= 4/20\\,000 = 2 \\times 10^{-4}$ tyres per km, times 150 EUR $= 0.03$ EUR/km, the same for both cars."],
        ["0.3 EUR per km", false, "Off by a factor of ten: $600/20\\,000 = 0.03$."],
        ["600 EUR per km", false, "That is the price of a set of tyres, not a cost per km."],
      ] },
      { q: "In the sheet, the column \"fraction costs\" of the gasoline car adds up to about 104% instead of 100%. Why?", options: [
        ["Because of rounding", false, "The gap is too large for rounding."],
        ["Because the sum leaves out the resale value, which is negative (about -4.4% of the total); the positive items alone are 104% of the net LCC", true, "Resale $= -0.02$ EUR/km out of $0.451$ EUR/km $= -4.4\\%$. The video slide shows the same effect (104.1%)."],
        ["Because taxes are counted twice", false, "Each item appears once; the gap is exactly the size of the resale credit."],
        ["Because the fraction column is in DKK", false, "The fractions are dimensionless."],
      ] },
      { q: "The solutions file adds a leasing scenario: 8,800 EUR per year for the electric car (22,500 km per year). What does the leasing fee alone add per FU?", options: [
        ["About 0.039 EUR per km", false, "Off by a factor of ten: $8\\,800/22\\,500 = 0.391$."],
        ["About 0.39 EUR per km", true, "$8\\,800/22\\,500 = 0.391$ EUR/km, which lifts the total from 0.356 to 0.748 EUR/km because the sheet keeps the purchase row as well."],
        ["About 0.059 EUR per km", false, "That divides by the gasoline car's 150,000 km lifetime."],
        ["0 EUR per km, because leasing replaces the purchase", false, "In the solutions file the purchase row stays in the leasing scenario; see the warning in this topic."],
      ] },
    ],

    coffee: [
      { q: "Which functional unit does the coffee exercise use?", options: [
        ["One coffee machine", false, "The machine is spread over the cups it makes."],
        ["Serving 1 cup of 1 dl of hot coffee once in Denmark", true, "The poll answers in the teaching session converged on this. Every cost is per cup."],
        ["1 kg of coffee beans", false, "Beans are an input; 11.5 g go into one cup."],
        ["One year of coffee drinking", false, "That could be a reference flow, but the sheet uses one cup."],
      ] },
      { q: "The standard pod machine costs 1,500 DKK and makes 14,600 cups. Where does 14,600 come from, and what is the machine cost per cup?", options: [
        ["365 days x 2 drinkers x 2 cups per day x 10 years; about 0.103 DKK per cup", true, "$1\\,500/14\\,600 = 0.1027$ DKK per cup."],
        ["365 x 40 cups; about 1.03 DKK per cup", false, "The count is right only by accident, and the cost per cup is ten times too high."],
        ["2 cups per day for 20 years; about 0.21 DKK per cup", false, "2 x 365 x 20 = 14,600 too, but the sheet assumes 2 drinkers for 10 years, and 1,500/14,600 is 0.103."],
        ["It is the price in øre; 1,500 DKK per cup", false, "No unit conversion is involved."],
      ] },
      { q: "Each cup needs 0.04 kWh (stand-by and preparation) at 2.77 DKK per kWh. What does the electricity cost per cup?", options: [
        ["About 0.11 DKK", true, "$0.04 \\times 2.77 = 0.111$ DKK, about 4% of the 2.83 DKK cup."],
        ["About 1.11 DKK", false, "Off by a factor of ten: $0.04 \\times 2.77 = 0.111$."],
        ["About 69 DKK", false, "That divides 2.77 by 0.04."],
        ["0.04 DKK", false, "That is the energy in kWh, not its cost."],
      ] },
      { q: "In the standard pod system (2.83 DKK per cup), which item dominates the life cycle cost?", options: [
        ["The coffee machine", false, "Only 0.10 DKK per cup (3.6%)."],
        ["The aluminium capsule with coffee, 2.10 DKK per cup (about 74%)", true, "Capsule plus paper cup are 2.60 DKK, 92% of the total: the hotspot is the consumable, not the hardware or the energy."],
        ["Electricity", false, "About 0.11 DKK per cup, only 3.9% of the total."],
        ["Waste treatment", false, "About 0.001 DKK per cup, the smallest item of all."],
      ] },
      { q: "The teaching session asked whether the capsule is a capital or a disposal cost (the votes split 47% to 53%). How does the LCC sheet actually treat it?", options: [
        ["As a capital cost, like the machine", false, "Capital costs are one-time purchases spread over all cups; the capsule is bought again for every cup."],
        ["Its purchase is a recurring (variable) cost of 2.1 DKK per cup, and its waste treatment is a separate small end-of-life cost (0.002 kg at 0.372 DKK per kg)", true, "So neither answer is complete: buying the capsule is an operating cost per cup, getting rid of it is a disposal cost."],
        ["As a disposal cost only", false, "The capsule's price (with the coffee in it) is by far the largest cost of the cup."],
        ["It is left out of the LCC", false, "It is in, and it is the largest item of the cup (2.1 of 2.83 DKK)."],
      ] },
    ],

    sensitivity: [
      { q: "What is a one-at-a-time sensitivity analysis?", options: [
        ["Change all inputs together to their worst values", false, "That is a worst-case scenario."],
        ["Change one input (for example by plus or minus 20%) while keeping all others at their base values, and record how much the result moves", true, "Repeating it for each input and sorting the swings gives a tornado diagram."],
        ["Run the model once with random values", false, "That is one draw of a Monte Carlo analysis."],
        ["Remove one input from the model", false, "That changes the model, not the input value."],
      ] },
      { q: "In a tornado diagram of the standard pod cup (plus or minus 20% on each input), which input gives the widest bar?", options: [
        ["The electricity price", false, "Plus or minus 20% of 0.111 DKK is only plus or minus 0.022 DKK."],
        ["The capsule price", true, "Plus or minus 20% of 2.10 DKK is plus or minus 0.42 DKK per cup, about 15% of the total."],
        ["The machine price", false, "Plus or minus 20% of 0.103 DKK."],
        ["The waste treatment price", false, "The smallest item of all."],
      ] },
      { q: "Whole bean coffee costs 2.204 DKK per cup and the standard pod 2.831 DKK. All else equal, below which capsule price would the pod system become the cheaper one?", options: [
        ["About 1.47 DKK", true, "The gap is $2.831 - 2.204 = 0.627$ DKK, so the capsule must fall from 2.10 to $2.10 - 0.63 = 1.47$ DKK."],
        ["About 0.63 DKK", false, "That is the gap itself, not the capsule price that closes it."],
        ["About 2.73 DKK", false, "That raises the capsule price by the gap."],
        ["It can never be cheaper", false, "A cheap enough capsule closes the gap."],
      ] },
      { q: "The expensive pod machine (2,500 DKK) beats the standard one (1,500 DKK for 14,600 cups) per cup only if it lasts long enough. What is the break-even lifetime?", options: [
        ["About 24,300 cups", true, "Equal machine cost per cup: $2\\,500/L = 1\\,500/14\\,600$, so $L = 2\\,500 \\times 14\\,600/1\\,500 = 24\\,333$ cups. The sheet assumes 25,000, just above."],
        ["14,600 cups", false, "At equal lifetime the dearer machine is always dearer per cup."],
        ["25,000 cups", false, "That is the sheet's assumption, not the break-even."],
        ["About 8,800 cups", false, "That inverts the ratio: $1\\,500 \\times 14\\,600/2\\,500 = 8\\,760$."],
      ] },
      { q: "If the Danish electricity price doubles, does the ranking of the three coffee systems change?", options: [
        ["Yes, the pod machines become cheapest", false, "All systems use 0.04 kWh per cup for brewing; the whole bean machine only adds 0.00056 kWh for grinding."],
        ["No: every system pays about 0.11 DKK more per cup, so the gaps barely move", true, "An input that hits all alternatives equally can change the totals without changing the decision. Sensitivity analysis is about both."],
        ["Yes, the whole bean machine becomes the most expensive", false, "Its extra grinding electricity costs only about 0.0016 DKK per cup."],
        ["It cannot be known without a new LCA", false, "The cost model answers it directly."],
      ] },
    ],

    mcda: [
      { q: "Why does the module need multi-criteria decision analysis on top of LCA and LCC?", options: [
        ["Because LCA and LCC always agree", false, "If they always agreed, no method to combine them would be needed."],
        ["Because the criteria are in different units (kg CO2-eq, EUR, hours) and often point to different alternatives, so a structured way to weigh them is needed", true, "In the bicycle example bicycle 2 has the lowest GWP, bicycle 3 the lowest cost and least child labour. Which is best depends on your priorities."],
        ["Because LCC results are not quantitative", false, "LCC gives numbers in money."],
        ["Because MCDA replaces the need for data", false, "AHP combines data with judgements; it does not replace the data."],
      ] },
      { q: "Who developed the analytic hierarchy process, and when?", options: [
        ["Wassily Leontief, 1930s", false, "Leontief developed input-output analysis."],
        ["Thomas Saaty, in the 1970s", true, "Saaty's method, applicable to group decision-making (video lecture 2)."],
        ["Antoine Lavoisier, 18th century", false, "Lavoisier is linked to the mass balance behind MFA."],
        ["The ISO, in 1997", false, "1997 is the first LCA standard."],
      ] },
      { q: "Canco, Kruja and Iancu (2021) describe the AHP hierarchy as three levels. Which?", options: [
        ["Goal, criteria, alternatives", true, "In their case: choose the best new beer (goal), production cost, taste and consistency (criteria), three beers (alternatives)."],
        ["Inventory, impact assessment, interpretation", false, "Those are LCA phases (after goal and scope), not levels of a decision hierarchy."],
        ["Capital, operating, disposal", false, "Those are LCC cost blocks."],
        ["Workers, consumers, society", false, "Those are s-LCA stakeholder categories."],
      ] },
      { q: "According to the teaching session, in which situation is AHP appropriate?", options: [
        ["With very large decision sets", false, "Wrong: AHP gets hard with many criteria (the number of pairwise comparisons grows fast). It was the most chosen wrong answer in the poll."],
        ["When purely quantitative optimisation is needed", false, "AHP mixes judgement with data; pure optimisation needs other methods."],
        ["When expert judgement is needed and the decision must be transparent", true, "The slide lists expert judgement, transparency and stable preferences (decision-makers can keep consistent judgements)."],
        ["In highly political or biased contexts", false, "Biased judgements make AHP results biased too."],
      ] },
      { q: "The total score of AHP is a weighted sum of normalised scores. What does that imply?", options: [
        ["A very bad score on one criterion can never be compensated", false, "In a weighted sum it can: the method is compensatory."],
        ["A bad score on one criterion can be compensated by good scores on others, in proportion to the weights", true, "Bicycle 1 has the worst GWP and cost but some child-labour credit; with other weights a strong criterion can outweigh a weak one."],
        ["The weights must be integers", false, "Weights are fractions that sum to 1."],
        ["The ranking does not depend on the weights", false, "The slides stress the opposite: variations in weight ratios can change the ranking."],
      ] },
    ],

    normalisation: [
      { q: "In the bicycle example, GWP is 20, 10 and 15 kg CO2-eq. What is the reverse-negative value of bicycle 2?", options: [
        ["10", true, "Reverse negative $= \\max - x = 20 - 10 = 10$. The worst bicycle gets 0, better ones get positive values."],
        ["-10", false, "The column max minus the value is positive for every non-worst alternative."],
        ["0.5", false, "That is bicycle 3 after normalisation."],
        ["1", false, "That is bicycle 2 after normalisation ($10/10$)."],
      ] },
      { q: "Reverse-negative costs are 0, 500 and 1,500 EUR. What is the normalised LCC score of bicycle 2?", options: [
        ["0.33", true, "$500/1\\,500 = 0.33$: divide by the column maximum, so the best alternative gets 1."],
        ["0.75", false, "That is $1\\,500/2\\,000$, the raw cost ratio of bicycle 1."],
        ["500", false, "That is the value before normalisation."],
        ["0.25", false, "That divides by the raw maximum 2,000."],
      ] },
      { q: "Why does the course take the reverse negative before normalising?", options: [
        ["To make all values negative", false, "All reverse-negative values are zero or positive."],
        ["Because for every criterion here lower is better (less CO2, cost, child labour), and the ranking should give higher scores to better alternatives", true, "After max minus value, larger means better, so the weighted sum can be read as a score to maximise."],
        ["To remove the units", false, "Normalisation (dividing by the max) removes the units."],
        ["Because AHP requires negative numbers", false, "It does not: all reversed and normalised scores are zero or positive."],
      ] },
      { q: "After the reverse negative and the division by the column maximum, what scores do the best and the worst alternative get on each criterion?", options: [
        ["Best 1, worst 0: the scores are $(\\max - x)/(\\max - \\min)$", true, "The column max of the reversed values is $\\max - \\min$, so each criterion is rescaled to run from 0 (worst) to 1 (best)."],
        ["Best 0, worst 1", false, "The reverse negative flips the direction so that best gets the highest score."],
        ["Best 100, worst 0", false, "The sheet works with fractions; the tool shows the total score as 0% to 100%."],
        ["They keep their original values", false, "Then criteria in kg, EUR and hours could not be added."],
      ] },
      { q: "Before you enter the costs, the exercise's Scenario ranking sheet shows #DIV/0! in the cost column. Why?", options: [
        ["Because Excel cannot handle euros", false, "It can; the problem is a division by a column maximum of zero."],
        ["Because all cost cells are empty (zero), so every reverse-negative value is 0 and the normalisation divides by a maximum of 0", true, "The same happens whenever all alternatives score the same on a criterion: that criterion cannot discriminate and has no meaningful normalised score."],
        ["Because the weights are missing", false, "Missing weights give zeros in the weighted table, not a division by zero in the normalisation."],
        ["Because the CI sheet is not linked", false, "That affects the consistency cell, not the normalisation."],
      ] },
    ],

    pairwise: [
      { q: "The bicycle example sets e-LCA/LCC = 1/2. What goes in the matrix cell row LCC, column e-LCA?", options: [
        ["1/2", false, "That is the cell row e-LCA, column LCC."],
        ["2", true, "The matrix is reciprocal: $a_{ji} = 1/a_{ij}$. LCC is twice as important as e-LCA."],
        ["1", false, "Only the diagonal is 1; this cell is the reciprocal of 1/2."],
        ["-1/2", false, "Entries are positive ratios."],
      ] },
      { q: "On Saaty's scale as given on the slide, what does 5 mean?", options: [
        ["Equal importance", false, "That is 1 on Saaty's scale."],
        ["Somewhat more important", false, "That is 3 on Saaty's scale."],
        ["Much more important", true, "The slide: 1 equal, 3 somewhat more, 5 much more, 7 very much more, 9 absolutely more important (even numbers are in-between values)."],
        ["Absolutely more important", false, "That is 9, the top of Saaty's scale."],
      ] },
      { q: "How many pairwise judgements does a decision-maker give for 4 criteria?", options: [
        ["16", false, "That is the number of cells; the diagonal is 1 and the lower half follows from the upper half."],
        ["6", true, "$n(n-1)/2 = 4 \\times 3/2 = 6$. With 3 criteria it is 3, with 5 it is 10: one reason AHP gets hard with many criteria."],
        ["4", false, "One per criterion would be direct weighting, not pairwise comparison."],
        ["12", false, "That counts both triangles; half of them are reciprocals."],
      ] },
      { q: "Why is the diagonal of the comparison matrix always 1?", options: [
        ["Because it is a convention with no meaning", false, "It has a meaning: comparing a criterion with itself."],
        ["Because each criterion is exactly as important as itself", true, "Video lecture 2: the same parameter has the same importance; $a_{ii} = 1$."],
        ["Because the weights must sum to 1", false, "The weights sum to 1 for another reason (normalisation)."],
        ["Because the matrix is symmetric", false, "It is reciprocal, not symmetric."],
      ] },
      { q: "A decision-maker says criterion 1 is 2 times as important as criterion 2, and criterion 2 is 3 times as important as criterion 3. For perfect consistency, what should $a_{13}$ be?", options: [
        ["5", false, "Importance ratios multiply, they do not add."],
        ["6", true, "Consistency means $a_{13} = a_{12} \\times a_{23} = 2 \\times 3 = 6$."],
        ["3/2", false, "That divides the two ratios."],
        ["1", false, "That would contradict both earlier judgements."],
      ] },
    ],

    weights: [
      { q: "The bicycle comparison matrix is $\\begin{pmatrix} 1 & 1/2 & 2 \\\\ 2 & 1 & 2 \\\\ 1/2 & 1/2 & 1 \\end{pmatrix}$. What are its column sums?", options: [
        ["3.5, 2 and 5", true, "$1 + 2 + 0.5 = 3.5$, $0.5 + 1 + 0.5 = 2$, $2 + 2 + 1 = 5$, as on the slide."],
        ["3.5, 5 and 2", false, "That swaps the last two columns."],
        ["2.5, 2 and 5", false, "Check the first column: $1 + 2 + 0.5$."],
        ["3.5, 3.5 and 3.5", false, "Columns of a reciprocal matrix do not have equal sums unless all entries are 1."],
      ] },
      { q: "The normalised LCC row is 0.571, 0.5 and 0.4. What is the weight of LCC with the course method?", options: [
        ["0.490", true, "The weight is the row average: $(0.571 + 0.5 + 0.4)/3 = 0.490$."],
        ["1.47", false, "That is the row sum; the slide prints it but labels it average. Divide by 3."],
        ["0.571", false, "That is only the first column."],
        ["0.333", false, "That would be equal weights."],
      ] },
      { q: "The slide lists the weights as 0.93, 1.47 and 0.59. What is wrong, and what are the correct weights?", options: [
        ["Nothing, weights can sum to 3", false, "Weights are shares of importance and must sum to 1."],
        ["These are the row sums of the normalised matrix; dividing by 3 gives the weights 0.31, 0.49 and 0.20", true, "The ranking of the bicycles does not change (everything is 3 times larger), but every score and the consistency check built on them do."],
        ["They should be the column sums 3.5, 2 and 5", false, "Column sums are used to normalise, not as weights."],
        ["The correct weights are 0.25, 0.5 and 0.25", false, "Those come from no step of the method."],
      ] },
      { q: "Canco et al. (2021) use the geometric mean method. For criterion K2 their matrix is $\\begin{pmatrix} 1 & 2 & 5 \\\\ 1/2 & 1 & 4 \\\\ 1/5 & 1/4 & 1 \\end{pmatrix}$. What is the weight of the first alternative?", options: [
        ["About 0.57", true, "Row geometric means: $\\sqrt[3]{10} = 2.154$, $\\sqrt[3]{2} = 1.260$, $\\sqrt[3]{0.05} = 0.368$; sum 3.782; first weight $2.154/3.782 = 0.57$ (the paper rounds to 0.571)."],
        ["About 0.54", false, "That divides the first row sum of the raw matrix by the sum of all entries, $8/14.95$: not the geometric mean method (nor the course method, which normalises the columns first)."],
        ["2.154", false, "That is the geometric mean before normalisation."],
        ["1/3", false, "Equal weights would mean all judgements are 1."],
      ] },
      { q: "In the car exercise there are only two criteria. With e-LCA/LCC = 3, what are the weights?", options: [
        ["e-LCA 0.75, LCC 0.25", true, "For two criteria with ratio $r$: $w_1 = r/(1 + r) = 3/4$, $w_2 = 1/(1 + r) = 1/4$."],
        ["e-LCA 3, LCC 1", false, "Those are the ratio's terms; weights must sum to 1."],
        ["e-LCA 0.67, LCC 0.33", false, "That is ratio 2 (the value in the solutions file)."],
        ["e-LCA 0.25, LCC 0.75", false, "That is ratio 1/3, the opposite judgement."],
      ] },
    ],

    consistency: [
      { q: "For the bicycle matrix with weights $w = (0.312, 0.490, 0.198)$, $Aw = (0.952, 1.510, 0.599)$. What is $\\lambda_{\\max}$ with the course method?", options: [
        ["About 3.054", true, "$(Aw)_i/w_i = 3.053, 3.078, 3.030$; their average is 3.054. For a positive reciprocal matrix $\\lambda_{\\max} \\geq n = 3$."],
        ["About 1.21", false, "That is the slide's value, which comes from multiplying cell by cell with the normalised matrix; it is impossible, since $\\lambda_{\\max}$ can never be below $n$."],
        ["3 exactly", false, "Only for a perfectly consistent matrix; here $a_{12}a_{23} = 1/2 \\times 2 = 1 \\neq a_{13} = 2$."],
        ["About 9.16", false, "That is the sum of the three ratios; take their average."],
      ] },
      { q: "With $\\lambda_{\\max} = 3.054$ and $n = 3$, what is the consistency index?", options: [
        ["About 0.027", true, "$CI = (\\lambda_{\\max} - n)/(n - 1) = 0.054/2 = 0.027$."],
        ["About 0.054", false, "That forgets to divide by $n - 1$."],
        ["About 0.018", false, "That divides by $n$ instead of $n - 1$."],
        ["About -0.9", false, "That is the slide's value, built on its impossible $\\lambda_{\\max} = 1.21$."],
      ] },
      { q: "With $CI = 0.027$ and the slide's random index $RI = 0.52$ for $n = 3$, is the matrix acceptably consistent?", options: [
        ["Yes: $CR = 0.027/0.52 = 0.052 < 0.1$", true, "The coffee Scenario ranking sheet computes exactly this (CR 0.0517, shown in green). With Saaty's original $RI = 0.58$ it is 0.046, also fine."],
        ["No: $CR = 0.52/0.027 = 19$", false, "That inverts the ratio; CR is CI divided by RI."],
        ["Yes, because CR is negative", false, "A negative CR (the slide's -1.72) signals an arithmetic error, not consistency."],
        ["No, because any CR above 0 is inconsistent", false, "Saaty's rule accepts CR below 0.1."],
      ] },
      { q: "Why is the car exercise's two-criterion comparison always consistent, whatever ratio you choose?", options: [
        ["Because the sheet hides the consistency ratio", false, "The sheet shows it, and it is always 0 with two criteria."],
        ["Because a 2 x 2 reciprocal matrix always has $\\lambda_{\\max} = 2 = n$, so $CI = 0$ (and $RI = 0$ for $n = 2$)", true, "With one judgement there is nothing to contradict. Inconsistency needs at least three criteria, which is why the tool instructions say the check matters \"when more than two factors are evaluated\"."],
        ["Because ratios above 1 are not allowed", false, "Any ratio on the 1/9 to 9 scale is allowed."],
        ["Because e-LCA and LCC are measured in the same unit", false, "They are not (kg CO2-eq and EUR), and units do not matter for the judgements."],
      ] },
      { q: "What is the random index RI?", options: [
        ["A random number drawn each time you compute CR", false, "It is a fixed table value for each $n$."],
        ["The average consistency index of randomly generated reciprocal matrices of the same size on the 1/9 to 9 scale", true, "Saaty (as quoted by Canco et al.) derived it from samples of 500 random matrices; CR compares your CI with what pure chance would give."],
        ["The weight of a randomly chosen criterion", false, "It is not a weight but a benchmark value of CI."],
        ["Always equal to 0.1", false, "0.1 is the threshold for CR; RI depends on $n$ (0.52 for $n = 3$ on the slide)."],
      ] },
      { q: "Canco et al. (2021) report $RC(A_3) = 0.1$ (10%) for one of their alternative matrices and call its consistency good. How should you read that?", options: [
        ["It is fine, since 0.1 is the limit", false, "The rule is CR below 0.1; a value of 0.1 is at the limit, not below it."],
        ["It is at best borderline: recomputed exactly, $A_3 = (1, 4, 6;\\ 1/4, 1, 5;\\ 1/6, 1/5, 1)$ gives $\\lambda_{\\max} \\approx 3.16$ and $CR \\approx 0.14$, above 0.1, so the judgements should be revised", true, "The paper's rounded geometric means hide part of the inconsistency ($4 \\times 5 = 20$ is far from 6). Always recompute before trusting a CR near the threshold."],
        ["CR above 0.1 is better", false, "Higher CR means less consistent judgements."],
        ["CR does not apply to alternative matrices", false, "It applies to every pairwise comparison matrix with three or more elements."],
      ] },
    ],

    ranking: [
      { q: "Bicycle 3 has normalised scores 0.5 (e-LCA), 1 (LCC) and 1 (s-LCA). With the correct weights 0.312, 0.490 and 0.198, what is its total score?", options: [
        ["About 0.84", true, "$0.5 \\times 0.312 + 1 \\times 0.490 + 1 \\times 0.198 = 0.844$: the highest of the three, so bicycle 3 wins."],
        ["2.65", false, "That is the slide's value, with weights summing to 3 and the s-LCA score left un-normalised (1.2 instead of 1)."],
        ["2.5", false, "That is the unweighted sum of the scores."],
        ["About 0.90", false, "That swaps the weights of e-LCA and s-LCA: $0.5 \\times 0.198 + 0.490 + 0.312$."],
      ] },
      { q: "Bicycle 2 scores 1 on e-LCA, 0.33 on LCC and 0 on s-LCA. With weights 0.312, 0.490 and 0.198, what is its total score?", options: [
        ["About 0.48", true, "$1 \\times 0.312 + 0.333 \\times 0.490 + 0 = 0.475$."],
        ["About 1.42", false, "That is the slide's value with weights that sum to 3."],
        ["About 0.31", false, "That forgets the LCC term."],
        ["1.33", false, "That is the unweighted sum."],
      ] },
      { q: "In the car exercise, task 2 asks for the ranking with e-LCA/LCC = 3, 1/3 and 1. A scenario has normalised scores 0.5 (e-LCA) and 1 (LCC). What is its total score with e-LCA/LCC = 1/3?", options: [
        ["0.875", true, "Weights $0.25$ and $0.75$: $0.5 \\times 0.25 + 1 \\times 0.75 = 0.875$."],
        ["0.625", false, "That uses the weights of ratio 3 (0.75 and 0.25)."],
        ["0.75", false, "That uses equal weights (ratio 1)."],
        ["1.5", false, "That is the unweighted sum."],
      ] },
      { q: "Video lecture 2 lists the disadvantages of AHP. Which is one of them?", options: [
        ["It cannot handle qualitative criteria", false, "Handling qualitative and quantitative criteria together is listed as an advantage."],
        ["It is difficult to add or exclude a criterion or an alternative in an existing analysis: the analysis must be redone", true, "Adding an alternative can even change the column maxima of the reverse negative and normalisation, and with them the scores of all the others."],
        ["It cannot be used by groups", false, "Collaborative decision-making is listed as an advantage."],
        ["It always gives the same ranking whatever the weights", false, "The slides stress that weights change rankings."],
      ] },
      { q: "In the tool's Scenario ranking sheet, what range does the Total Score column cover, and how should it be read?", options: [
        ["0% to 100%, greener is better; the best possible scenario (best on every criterion) gets 100%", true, "Normalised scores run from 0 to 1 and the weights sum to 1, so the weighted sum lies between 0 and 1. A scenario reaches 1 only if it is the best on every criterion; one that is worst on every criterion gets 0."],
        ["Any positive number; lower is better", false, "After the reverse negative, higher is better."],
        ["-1 to 1", false, "No negative scores arise."],
        ["It shows the LCC in EUR", false, "The LCC is one input column; the total score is dimensionless."],
      ] },
      { q: "You add a sixth, very expensive car to the ranking. Without changing any weights, the order of two of the original five cars flips. How can that be?", options: [
        ["It cannot happen; a bug is the only explanation", false, "It can happen with this normalisation."],
        ["The new car changes the column maximum used in the reverse negative and the normalisation, which rescales the cost scores of all the others relative to their carbon scores", true, "Scores are relative to the set of alternatives. This is one reason the slides warn that adding an alternative means redoing the analysis."],
        ["The weights are recomputed from the scores", false, "The weights come only from the pairwise judgements."],
        ["Because CR increased", false, "CR depends only on the judgements, not on the alternatives."],
      ] },
    ],
  };

  /* =====================================================================
     Labs
     ===================================================================== */

  /* --- 1. Leontief's truck economy (topic 02) --- */
  function labIO(el) {
    const { controls, view } = QM.lab(el, {
      title: "Leontief's truck economy: direct and indirect output",
      hint: "The technical coefficients of video lecture 1 (5:40). Pick the sector and the size of the final demand. The table follows the supply chain round by round: the demand itself, what its producers buy (round 1), what their suppliers buy (round 2), and so on. The last column is the exact total $x = (I - A)^{-1} y$.",
    });
    const sec = QM.seg(controls, { label: "Final demand for", options: IO.sectors.map((s, i) => [i, s]), value: 0 });
    const dem = QM.slider(controls, { label: "Final demand (money units)", min: 0, max: 2000000, step: 50000, value: 1000000, fmt: (v) => fx(v) });
    const rounds = QM.slider(controls, { label: "Rounds shown in the table", min: 1, max: 8, step: 1, value: 3 });
    const stats = QM.stats(view, [
      { key: "tot", label: "Total output, all sectors" }, { key: "mult", label: "Output multiplier" },
      { key: "own", label: "Output of the sector itself" }, { key: "cov", label: "Reached after the rounds shown" },
    ]);
    const tbl = h("div", { class: "table-wrap" });
    const canvas = h("canvas", { class: "chart" });
    const verdict = h("div", { class: "verdict" });
    view.append(tbl, canvas, verdict);
    let bars = [];
    const draw = QM.bars(canvas, () => ({ bars, y: { label: "Output (money units)", min: 0, fmt: (v) => fmt(v, 2) }, legend: true, values: false }));
    function update() {
      const k = sec.value, Y = dem.value;
      const y = [0, 0, 0, 0];
      y[k] = Y;
      const x = solveIO(IO.A, y);
      const R = [y];
      for (let r = 1; r <= rounds.value; r++) R.push(matVec(IO.A, R[r - 1]));
      const shown = [0, 1, 2, 3].map((i) => R.reduce((s, v) => s + v[i], 0));
      const head = ["Sector", "Final demand"].concat(R.slice(1).map((_, r) => "Round " + (r + 1))).concat(["Later rounds", "<b>Total</b>"]);
      const rows = IO.sectors.map((s, i) => [s, fx(y[i])].concat(R.slice(1).map((v) => fx(v[i]))).concat([fx(x[i] - shown[i]), "<b>" + fx(x[i]) + "</b>"]));
      tbl.innerHTML = table(head, rows);
      const totX = x.reduce((a, b) => a + b, 0), totShown = shown.reduce((a, b) => a + b, 0);
      stats.set("tot", fx(totX));
      stats.set("mult", Y > 0 ? fmt(totX / Y, 4) : "-", "hi");
      stats.set("own", fx(x[k]));
      stats.set("cov", Y > 0 ? QM.pct(totShown / totX, 1) : "-");
      bars = IO.sectors.map((s, i) => ({ label: s, parts: [
        { value: y[i], color: "accent", label: "Final demand" },
        { value: shown[i] - y[i], color: "tech", label: "Rounds shown" },
        { value: x[i] - shown[i], color: "hi", label: "Later rounds" },
      ] }));
      draw();
      if (Y === 0) { verdict.className = "verdict"; verdict.innerHTML = "No final demand, no production: $x = 0$."; QM.math(verdict); return; }
      const r1 = R[1].reduce((a, b) => a + b, 0);
      verdict.className = "verdict good";
      verdict.innerHTML = "Delivering <b>" + fx(Y) + "</b> of " + IO.sectors[k].toLowerCase() + " to final users makes the economy produce <b>" + fx(totX) + "</b> in total, a multiplier of <b>" + fmt(totX / Y, 4) + "</b>. The first round alone (the direct purchases $Ay$) is " + fx(r1) + "; after " + rounds.value + " round" + (rounds.value > 1 ? "s" : "") + " " + QM.pct(totShown / totX, 1) + " of the total is reached. The rounds shrink because every column of $A$ sums to less than 1 (each sector buys less than one unit of inputs per unit of output), so the series $y + Ay + A^2y + \\cdots$ converges to $(I - A)^{-1}y$." + (k === 0 ? " Note that the truck sector itself produces " + fx(x[0] - Y) + " more than the final demand: metals, machines and ores need trucks too." : "");
      QM.math(verdict);
      QM.math(tbl);
    }
    sec.onchange = update;
    dem.onchange = update;
    rounds.onchange = update;
    update();
  }

  /* --- 2. Depreciation and scaling (topic 04) --- */
  function labDepreciation(el) {
    const { controls, view } = QM.lab(el, {
      title: "Depreciation and the two-thirds scaling rule",
      hint: "Two formulas from the teaching session. <b>Depreciation</b>: how much value an asset loses per year, $(C_{\\text{cap}} - V_{\\text{res}})/T$. <b>Scaling</b>: how the capital cost of a plant grows with its capacity, $C_2 = C_1 (S_2/S_1)^n$.",
    });
    const mode = QM.seg(controls, { label: "Show", options: [["dep", "Depreciation"], ["scale", "Scaling"]], value: "dep" });
    const gDep = QM.group(controls, "Depreciation");
    const PRESETS = {
      gas: { cap: 32000, res: 3000, life: 10, per: 15000, unit: "km", cur: "EUR" },
      ev: { cap: 50000, res: 3000, life: 10, per: 22500, unit: "km", cur: "EUR" },
      coffee: { cap: 1500, res: 0, life: 10, per: 1460, unit: "cup", cur: "DKK" },
    };
    const preset = QM.select(gDep, { label: "Asset", options: [["gas", "Gasoline car (exercise)"], ["ev", "Electric car (exercise)"], ["coffee", "Standard coffee machine (teaching session)"], ["custom", "Your own numbers"]], value: "gas" });
    const cap = QM.slider(gDep, { label: "Capital cost", min: 0, max: 80000, step: 250, value: 32000, fmt: (v) => fx(v) });
    const res = QM.slider(gDep, { label: "Residual value", min: 0, max: 20000, step: 250, value: 3000, fmt: (v) => fx(v) });
    const life = QM.slider(gDep, { label: "Useful lifetime (years)", min: 1, max: 20, step: 1, value: 10 });
    const gSc = QM.group(controls, "Scaling");
    const ratio = QM.slider(gSc, { label: "Capacity ratio $S_2/S_1$", min: -2, max: 3.3, step: 0.05, value: 1, map: (v) => Math.pow(2, v), unmap: (v) => Math.log2(v), fmt: (v) => fmt(v, 3) + " ×" });
    const nexp = QM.slider(gSc, { label: "Scaling factor $n$", min: 0.3, max: 1, step: 0.01, value: 0.67, fmt: (v) => v.toFixed(2) });
    const c1 = QM.slider(gSc, { label: "Cost at the reference scale $C_1$ (million EUR)", min: 1, max: 100, step: 1, value: 10 });
    const stats = QM.stats(view, [{ key: "a", label: "-" }, { key: "b", label: "-" }, { key: "c", label: "-" }]);
    const statLabels = stats.wrap.querySelectorAll ? stats.wrap.querySelectorAll(".stat-k") : [];
    const cDep = h("canvas", { class: "chart short" });
    const cSc = h("canvas", { class: "chart short" });
    const verdict = h("div", { class: "verdict" });
    view.append(cDep, cSc, verdict);
    let depSpec = { series: [] }, scSpec = { series: [] };
    const drawDep = QM.plot(cDep, () => depSpec);
    const drawSc = QM.plot(cSc, () => scSpec);
    function label(i, html) { if (statLabels[i]) statLabels[i].innerHTML = html; }
    function update() {
      const isDep = mode.value === "dep";
      gDep.style.display = isDep ? "" : "none";
      gSc.style.display = isDep ? "none" : "";
      cDep.style.display = isDep ? "" : "none";
      cSc.style.display = isDep ? "none" : "";
      if (isDep) {
        const P = PRESETS[preset.value];
        const cur = P ? P.cur : "";
        const C = cap.value, V = Math.min(res.value, C), T = life.value;
        const dep = (C - V) / T;
        label(0, "Annual depreciation"); label(1, P ? "Per " + P.unit : "Value lost in total"); label(2, "Book value after half the life");
        stats.set("a", fx(dep) + " " + cur + "/yr", "hi");
        stats.set("b", P ? fx(dep / P.per, 3) + " " + cur : fx(C - V) + " " + cur);
        stats.set("c", fx(C - dep * T / 2) + " " + cur);
        depSpec = {
          x: { min: 0, max: T, label: "Years" }, y: { min: 0, label: "Book value" + (cur ? " (" + cur + ")" : ""), fmt: (v) => fmt(v, 3) },
          series: [{ points: [[0, C], [T, V]], color: "accent", label: "Straight-line book value" }],
          marks: [{ y: V, label: "Residual value", color: "muted" }], legend: true,
        };
        drawDep();
        verdict.className = "verdict good";
        let txt = "The asset loses <b>" + fx(dep) + " " + cur + "</b> of value per year: (" + fx(C) + " - " + fx(V) + ") / " + T + " years.";
        if (P && P.unit === "km") txt += " Per km that is <b>" + fx(dep / P.per, 4) + " " + cur + "</b>, exactly the sheet's purchase line minus its resale line (" + fx(C / (P.per * T), 4) + " - " + fx(V / (P.per * T), 4) + "): spreading the purchase over the lifetime km and crediting the resale <em>is</em> straight-line depreciation per functional unit.";
        if (P && P.unit === "cup") txt += " Per cup (1,460 cups a year) that is <b>" + fx(dep / P.per, 3) + " DKK</b>, the machine line of the coffee sheet (1,500/14,600).";
        verdict.innerHTML = txt;
      } else {
        const r = ratio.value, n = nexp.value, C1 = c1.value;
        const C2 = C1 * Math.pow(r, n), unit = Math.pow(r, n - 1);
        label(0, "Cost at the new scale $C_2$"); label(1, "Total cost ratio $C_2/C_1$"); label(2, "Cost per unit of capacity");
        stats.set("a", fmt(C2, 3) + " M EUR", "hi");
        stats.set("b", fmt(C2 / C1, 3) + " ×");
        stats.set("c", fmt(unit, 3) + " × the reference", unit < 1 ? "good" : unit > 1 ? "bad" : "");
        const pts = [], pts1 = [], ptsU = [];
        for (let i = 0; i <= 80; i++) { const s = 0.25 + (i / 80) * 9.75; pts.push([s, Math.pow(s, n)]); pts1.push([s, s]); ptsU.push([s, Math.pow(s, n - 1)]); }
        scSpec = {
          x: { min: 0.25, max: 10, label: "Capacity ratio S2/S1" }, y: { min: 0, max: 10, label: "Relative to the reference scale" },
          series: [{ points: pts, color: "accent", label: "Total cost C2/C1" }, { points: pts1, color: "muted", dash: true, label: "Proportional (n = 1)" }, { points: ptsU, color: "tech", label: "Cost per unit of capacity" }],
          dots: [{ x: r, y: Math.pow(r, n), color: "accent" }, { x: r, y: unit, color: "tech" }], legend: true,
        };
        drawSc();
        verdict.className = "verdict good";
        verdict.innerHTML = "A plant " + fmt(r, 3) + " times the size costs " + fmt(C2 / C1, 3) + " times as much ($" + fmt(r, 3) + "^{" + n.toFixed(2) + "}$), so each unit of capacity costs " + fmt(unit, 3) + " times as much as before. " + (n < 1 ? "With $n < 1$ bigger plants are cheaper per unit: the fixed costs are spread over more output. That is the economy of scale on the slide (two-thirds rule, $n \\approx 0.67$)." : "With $n = 1$ cost is proportional to capacity: no economy of scale.");
      }
      QM.math(verdict);
      QM.math(stats.wrap);
    }
    preset.onchange = () => {
      const P = PRESETS[preset.value];
      if (P) { cap.set(P.cap); res.set(P.res); life.set(P.life); }
      update();
    };
    const toCustom = () => { const P = PRESETS[preset.value]; if (P && (cap.value !== P.cap || res.value !== P.res || life.value !== P.life)) preset.set("custom", true); update(); };
    cap.onchange = toCustom;
    res.onchange = toCustom;
    life.onchange = toCustom;
    mode.onchange = () => { update(); drawDep(); drawSc(); };
    ratio.onchange = update;
    nexp.onchange = update;
    c1.onchange = update;
    update();
  }

  /* --- 3. Discounting the cars (topic 05) --- */
  function labNPV(el) {
    const { controls, view } = QM.lab(el, {
      title: "Discounting the cars: present value and levelised cost per km",
      hint: "The two cars of the exercise (solutions file) as yearly cash flows: purchase and tax in year 0, insurance, registration tax, maintenance, tyres and energy in years 1 to 10, the resale value credited in year 10. At $d = 0$ the levelised cost equals the spreadsheet's cost per km.",
    });
    const dr = QM.slider(controls, { label: "Discount rate $d$", min: 0, max: 0.15, step: 0.005, value: 0.05, fmt: (v) => QM.pct(v, 1) });
    const fr = QM.slider(controls, { label: "Yearly price escalation of running costs $f$", min: 0, max: 0.06, step: 0.005, value: 0, fmt: (v) => QM.pct(v, 1) });
    const same = QM.toggle(controls, { label: "Let both cars drive 15,000 km a year (the sheet assumes 15,000 and 22,500)", value: false });
    const show = QM.seg(controls, { label: "Cash-flow table for", options: [["gas", "Gasoline"], ["ev", "Electric"]], value: "gas" });
    const stats = QM.stats(view, [
      { key: "pg", label: "PV of costs, gasoline" }, { key: "pe", label: "PV of costs, electric" },
      { key: "lg", label: "Levelised, gasoline (EUR/km)" }, { key: "le", label: "Levelised, electric (EUR/km)" },
    ]);
    const canvas = h("canvas", { class: "chart" });
    const tbl = h("div", { class: "table-wrap" });
    const verdict = h("div", { class: "verdict" });
    view.append(canvas, tbl, verdict);
    let spec = { series: [] };
    const draw = QM.plot(canvas, () => spec);
    function update() {
      const d = dr.value, f = fr.value;
      const kmG = same.value ? 15000 : null, kmE = same.value ? 15000 : null;
      const G = carCashFlows(CAR_SOL.gas, d, f, kmG), E = carCashFlows(CAR_SOL.ev, d, f, kmE);
      stats.set("pg", fx(G.pv) + " EUR");
      stats.set("pe", fx(E.pv) + " EUR");
      stats.set("lg", fx(G.lev, 3), G.lev <= E.lev ? "good" : "");
      stats.set("le", fx(E.lev, 3), E.lev < G.lev ? "good" : "");
      spec = {
        x: { min: 0, max: 10, label: "Year" }, y: { min: 0, label: "Cumulative discounted cost (EUR)", fmt: (v) => fmt(v, 2) },
        series: [
          { points: G.rows.map((r) => [r.t, r.cum]), color: "hi", label: "Gasoline", step: true },
          { points: E.rows.map((r) => [r.t, r.cum]), color: "tech", label: "Electric", step: true },
        ],
        legend: true,
      };
      draw();
      const S = show.value === "gas" ? G : E;
      tbl.innerHTML = table(["Year $t$", "Cash flow (EUR)", "Discount factor $1/(1+d)^t$", "Present value (EUR)", "Cumulative PV (EUR)"],
        S.rows.map((r) => [String(r.t), fx(r.cf), fx(r.df, 4), fx(r.pv), fx(r.cum)]).concat([{ cls: "on", cells: ["Total", fx(S.nominal), "", "<b>" + fx(S.pv) + "</b>", ""] }]));
      QM.math(tbl);
      const cheaper = E.lev < G.lev ? "electric" : "gasoline";
      verdict.className = "verdict " + (d === 0 && f === 0 && !same.value ? "good" : "warn");
      let t = "Levelised cost $= PV(\\text{costs})/PV(\\text{km})$: gasoline <b>" + fx(G.lev, 3) + "</b>, electric <b>" + fx(E.lev, 3) + "</b> EUR per km, so the <b>" + cheaper + "</b> car is cheaper per km. ";
      if (d === 0 && f === 0) t += "With $d = 0$ and no escalation these are exactly the sheet's totals (" + fx(G.simple, 3) + " and " + fx(E.simple, 3) + "): the spreadsheet is an undiscounted LCC. ";
      else t += "Undiscounted they would be " + fx(G.simple, 3) + " and " + fx(E.simple, 3) + ". Discounting shrinks the later kilometres as well as the later costs; the up-front purchase is not discounted, so the levelised cost of both cars rises, the expensive-to-buy electric car a little more in absolute terms. ";
      if (same.value) t += "<b>Same mileage:</b> at 15,000 km a year the electric car's 50,000 EUR purchase is spread over only 150,000 km, and its advantage " + (E.lev < G.lev ? "shrinks" : "disappears") + ". Part of the electric car's edge in the sheet comes from the assumption that it drives 225,000 km in 10 years.";
      verdict.innerHTML = t;
      QM.math(verdict);
    }
    dr.onchange = update;
    fr.onchange = update;
    same.onchange = update;
    show.onchange = update;
    update();
  }

  /* --- 4. The car exercise rebuilt (topic 06) --- */
  function labCar(el) {
    const { controls, view } = QM.lab(el, {
      title: "The car exercise rebuilt: cost per vehicle-km",
      hint: "Every line of the \"Life cycle costing\" sheet as cost per functional unit (1 vehicle-km). Switch between the solutions file and the earlier version shown in video lecture 3, change prices, and see which car is cheaper per km. Bars below zero are the resale credit.",
    });
    el.classList.add("wide");
    const ver = QM.seg(controls, { label: "Data", options: [["sol", "Solutions file"], ["video", "Video lecture 3"]], value: "sol" });
    const fix = QM.toggle(controls, { label: "Correct the electricity-source formula (price the electricity row, not maintenance)", value: false });
    const g1 = QM.group(controls, "Gasoline car");
    const gp = QM.slider(g1, { label: "Purchase incl. tax (EUR)", min: 10000, max: 80000, step: 500, value: 32000, fmt: (v) => fx(v) });
    const gl = QM.slider(g1, { label: "Lifetime (km)", min: 50000, max: 400000, step: 5000, value: 150000, fmt: (v) => fx(v) });
    const gu = QM.slider(g1, { label: "Fuel use (L per 100 km)", min: 2, max: 12, step: 0.01, value: 5.17, fmt: (v) => v.toFixed(2) });
    const gc = QM.slider(g1, { label: "Fuel price (EUR/L)", min: 1, max: 3, step: 0.01, value: 2.05, fmt: (v) => v.toFixed(2) });
    const g2 = QM.group(controls, "Electric car");
    const ep = QM.slider(g2, { label: "Purchase incl. tax (EUR)", min: 15000, max: 100000, step: 500, value: 50000, fmt: (v) => fx(v) });
    const elf = QM.slider(g2, { label: "Lifetime (km)", min: 50000, max: 400000, step: 5000, value: 225000, fmt: (v) => fx(v) });
    const eu = QM.slider(g2, { label: "Electricity use (kWh per 100 km)", min: 10, max: 40, step: 0.5, value: 26, fmt: (v) => v.toFixed(1) });
    const ec = QM.slider(g2, { label: "Electricity price (EUR/kWh)", min: 0.05, max: 0.6, step: 0.01, value: 0.2, fmt: (v) => v.toFixed(2) });
    const el8 = QM.slider(g2, { label: "Leasing fee (EUR per year)", min: 0, max: 15000, step: 100, value: 8800, fmt: (v) => fx(v) });
    const stats = QM.stats(view, [
      { key: "gas", label: "Petrol (EUR/km)" }, { key: "ev", label: "Electric, grid (EUR/km)" },
      { key: "lease", label: "Electric, leasing (EUR/km)" }, { key: "dkk", label: "Petrol and electric (DKK/km)" },
    ]);
    const canvas = h("canvas", { class: "chart tall" });
    const tbl = h("div", { class: "table-wrap" });
    const verdict = h("div", { class: "verdict" });
    view.append(canvas, tbl, verdict);
    let bars = [];
    const draw = QM.bars(canvas, () => ({ bars, y: { label: "EUR per vehicle-km", fmt: (v) => fx(v, 2) }, legend: true }));
    function setFrom(D) {
      gp.set(D.gas.purchase + D.gas.tax); gl.set(D.gas.life); gu.set(Math.round(D.gas.energyPerKm * 10000) / 100); gc.set(D.gas.energyPrice);
      ep.set(D.ev.purchase + D.ev.tax); elf.set(D.ev.life); eu.set(D.ev.energyPerKm * 100); ec.set(D.ev.energyPrice); el8.set(D.leasing);
    }
    function data() {
      const base = ver.value === "sol" ? CAR_SOL : CAR_VIDEO;
      /* The fuel slider shows L per 100 km rounded to 0.01; keep the sheet's exact 0.0619 x 0.835 while it is untouched. */
      const gasE = Math.abs(gu.value - Math.round(base.gas.energyPerKm * 10000) / 100) < 1e-9 ? base.gas.energyPerKm : gu.value / 100;
      return {
        gas: Object.assign({}, base.gas, { purchase: gp.value, tax: 0, life: gl.value, energyPerKm: gasE, energyPrice: gc.value }),
        ev: Object.assign({}, base.ev, { purchase: ep.value, tax: 0, life: elf.value, energyPerKm: eu.value / 100, energyPrice: ec.value }),
        leasing: el8.value, source: base.source, dkk: base.dkk,
      };
    }
    const PARTS = [["purchase", "Purchase", "accent"], ["fixed", "Fixed annual", "formal"], ["maintenance", "Maintenance and tyres", "warn"], ["energy", "Fuel or electricity", "hi"], ["leasing", "Leasing", "lo"], ["resale", "Resale", "ok"]];
    function update() {
      const D = data();
      const S = carScenarios(D, fix.value);
      const by = {};
      S.forEach((s) => (by[s.key] = s));
      bars = S.map((s) => ({ label: s.label, parts: PARTS.map(([k, lab, col]) => ({ value: s.L[k], color: col, label: lab })) }));
      draw();
      stats.set("gas", fx(by.gas.L.total, 3));
      stats.set("ev", fx(by.ev.L.total, 3), by.ev.L.total < by.gas.L.total ? "good" : "");
      stats.set("lease", fx(by.lease.L.total, 3));
      stats.set("dkk", fx(by.gas.L.total * D.dkk, 2) + " / " + fx(by.ev.L.total * D.dkk, 2));
      const rows = PARTS.map(([k, lab]) => [lab].concat(S.map((s) => fx(s.L[k], 4))));
      rows.push({ cls: "on", cells: ["<b>Total EUR/km</b>"].concat(S.map((s) => "<b>" + fx(s.L.total, 4) + "</b>")) });
      rows.push({ cells: ["Total DKK/km (× 7.44)"].concat(S.map((s) => fx(s.L.total * D.dkk, 3))) });
      tbl.innerHTML = table(["Cost per FU (EUR/vehicle-km)"].concat(S.map((s) => s.label)), rows);
      /* Check against the spreadsheet when nothing was changed. */
      const base = ver.value === "sol" ? CAR_SOL : CAR_VIDEO;
      const untouched = gp.value === base.gas.purchase + base.gas.tax && gl.value === base.gas.life && gc.value === base.gas.energyPrice &&
        ep.value === base.ev.purchase + base.ev.tax && elf.value === base.ev.life && Math.abs(eu.value - base.ev.energyPerKm * 100) < 1e-9 && ec.value === base.ev.energyPrice && el8.value === base.leasing &&
        Math.abs(gu.value - Math.round(base.gas.energyPerKm * 10000) / 100) < 1e-9;
      let t = "";
      if (untouched && ver.value === "sol") {
        t = "<b>Matches the solutions file</b>: K22 = 0.451 (petrol), L22 = 0.356 (electric), P22 = 0.748 (leasing) EUR per km. " +
          (fix.value ? "With the corrected formula the wind, PV and hard-coal variants price the electricity row (0.052 EUR/km x 0.6, 0.9, 1.3): 0.336, 0.351 and 0.372 EUR/km instead of the sheet's 0.340, 0.358 and 0.382." :
            "The wind, PV and hard-coal bars reproduce M22:O22 (0.340, 0.358, 0.382), which multiply the <em>maintenance</em> cost (0.06 EUR/km) by the relative price. Tick the correction to price the electricity instead.");
      } else if (untouched) {
        t = "<b>Matches video lecture 3</b>: 0.491 EUR/km for the gasoline car (40,000 EUR, 0.045 L/km) and 0.389 EUR/km for the electric car (60,000 EUR, 0.2 kWh/km).";
      } else {
        const diff = by.gas.L.total - by.ev.L.total;
        t = "With your numbers the <b>" + (diff > 0 ? "electric" : "gasoline") + "</b> car is cheaper by <b>" + fx(Math.abs(diff), 3) + " EUR per km</b> (" + fx(Math.abs(diff) * D.dkk, 2) + " DKK). ";
        const evNoBuy = by.ev.L.total - by.ev.L.purchase;
        t += "The break-even purchase price of the electric car (same cost per km as petrol) is about <b>" + fx(Math.max(0, (by.gas.L.total - evNoBuy) * D.ev.life)) + " EUR</b>.";
      }
      verdict.className = "verdict " + (untouched ? "good" : "warn");
      verdict.innerHTML = t;
    }
    ver.onchange = () => { setFrom(ver.value === "sol" ? CAR_SOL : CAR_VIDEO); update(); };
    [fix, gp, gl, gu, gc, ep, elf, eu, ec, el8].forEach((c) => (c.onchange = update));
    setFrom(CAR_SOL);
    update();
  }

  /* --- 5. The coffee LCC (topic 07) --- */
  function labCoffee(el) {
    const { controls, view } = QM.lab(el, {
      title: "A cup of coffee: three machines, one functional unit",
      hint: "The teaching-session sheet (solutions file) per cup of 1 dl. Move the prices you would look up yourself (electricity in Denmark, machines, coffee) and watch the cost per cup. The machine is spread over the cups it makes in its life.",
    });
    el.classList.add("wide");
    const g1 = QM.group(controls, "Prices you look up");
    const pe = QM.slider(g1, { label: "Electricity (DKK/kWh)", min: 0.5, max: 6, step: 0.01, value: 2.77, fmt: (v) => v.toFixed(2) });
    const pc = QM.slider(g1, { label: "Capsule with coffee (DKK each)", min: 0.5, max: 4, step: 0.05, value: 2.1, fmt: (v) => v.toFixed(2) });
    const pb = QM.slider(g1, { label: "Whole beans (DKK/kg)", min: 40, max: 400, step: 1, value: 123 });
    const pu = QM.slider(g1, { label: "Paper cup (DKK each, 0 = own mug)", min: 0, max: 1, step: 0.05, value: 0.5, fmt: (v) => v.toFixed(2) });
    const g2 = QM.group(controls, "Machines (price in DKK, lifetime in cups)");
    const ms = QM.slider(g2, { label: "Standard pod, 14,600 cups", min: 500, max: 5000, step: 50, value: 1500, fmt: (v) => fx(v) });
    const mx = QM.slider(g2, { label: "Expensive pod, 25,000 cups", min: 1000, max: 8000, step: 50, value: 2500, fmt: (v) => fx(v) });
    const mb = QM.slider(g2, { label: "Whole bean, 30,000 cups", min: 1000, max: 12000, step: 100, value: 5000, fmt: (v) => fx(v) });
    const row = QM.btnRow(controls);
    const stats = QM.stats(view, [{ key: "std", label: "Standard pod (DKK/cup)" }, { key: "exp", label: "Expensive pod (DKK/cup)" }, { key: "bean", label: "Whole bean (DKK/cup)" }, { key: "year", label: "Household per year, cheapest" }]);
    const canvas = h("canvas", { class: "chart" });
    const tbl = h("div", { class: "table-wrap" });
    const verdict = h("div", { class: "verdict" });
    view.append(canvas, tbl, verdict);
    const KEYS = ["std", "exp", "bean"];
    const PARTS = [["machine", "Coffee machine", "tech"], ["transport", "Transport", "muted"], ["power", "Power and water", "warn"], ["consumables", "Coffee and paper cup", "accent"], ["waste", "Waste treatment", "bad"]];
    let bars = [];
    const draw = QM.bars(canvas, () => ({ bars, y: { label: "DKK per cup", min: 0, fmt: (v) => fx(v, 2) }, legend: true }));
    QM.button(row, "Reset to the solutions file", () => {
      pe.set(2.77); pc.set(2.1); pb.set(123); pu.set(0.5); ms.set(1500); mx.set(2500); mb.set(5000); update();
    });
    function update() {
      const P = { elecPrice: pe.value, capsule: pc.value, cup: pu.value, std: { machine: ms.value }, exp: { machine: mx.value }, bean: { machine: mb.value, beanPrice: pb.value } };
      const L = {};
      KEYS.forEach((k) => (L[k] = coffeeLines(k, P)));
      bars = KEYS.map((k) => ({ label: COFFEE[k].short, parts: PARTS.map(([p, lab, col]) => ({ value: L[k][p], color: col, label: lab })) }));
      draw();
      const best = KEYS.reduce((b, k) => (L[k].total < L[b].total ? k : b), "std");
      KEYS.forEach((k) => stats.set(k, fx(L[k].total, 3), k === best ? "good" : ""));
      stats.set("year", fx(L[best].total * 1460) + " DKK");
      const rows = PARTS.map(([p, lab]) => [lab].concat(KEYS.map((k) => fx(L[k][p], 4))));
      rows.push({ cls: "on", cells: ["<b>Total DKK per cup</b>"].concat(KEYS.map((k) => "<b>" + fx(L[k].total, 4) + "</b>")) });
      rows.push({ cells: ["Coffee and cup share"].concat(KEYS.map((k) => QM.pct(L[k].consumables / L[k].total, 1))) });
      tbl.innerHTML = table(["Cost per cup (DKK)", "Standard pod", "Expensive pod", "Whole bean"], rows);
      const def = pe.value === 2.77 && pc.value === 2.1 && pb.value === 123 && pu.value === 0.5 && ms.value === 1500 && mx.value === 2500 && mb.value === 5000;
      const gap = L.std.total - L.bean.total;
      let t = def ? "<b>Matches the solutions file</b> (J18:L18): 2.831, 2.828 and 2.204 DKK per cup. " : "";
      t += "Cheapest: <b>" + COFFEE[best].label.toLowerCase() + "</b>. The coffee itself and the paper cup make up " + QM.pct(L.std.consumables / L.std.total, 0) + " of the standard pod cup: the hotspot is the consumable, not the machine or the electricity. ";
      t += gap > 0 ? "The pod system would match the whole bean machine at a capsule price of <b>" + fx(pc.value - gap, 2) + " DKK</b>." : "At these prices the pods are already cheaper than whole beans.";
      t += " A household drinking 4 cups a day spends about " + fx(L[best].total * 1460) + " DKK a year with the cheapest option.";
      verdict.className = "verdict " + (def ? "good" : "warn");
      verdict.innerHTML = t;
    }
    [pe, pc, pb, pu, ms, mx, mb].forEach((c) => (c.onchange = update));
    update();
  }

  /* --- 6. Tornado diagram (topic 08) --- */
  function labTornado(el) {
    const { controls, view } = QM.lab(el, {
      title: "Tornado: which assumption moves the cost of a cup?",
      hint: "One-at-a-time sensitivity analysis on the coffee sheet. Each input is lowered and raised by the chosen percentage while all others stay at the solutions-file value. The bars are sorted by their swing: the widest at the top is the assumption that matters most.",
    });
    const sys = QM.seg(controls, { label: "System", options: [["std", "Standard pod"], ["exp", "Expensive pod"], ["bean", "Whole bean"]], value: "std" });
    const pct = QM.slider(controls, { label: "Variation of each input", min: 5, max: 50, step: 5, value: 20, fmt: (v) => "± " + v + "%" });
    const stats = QM.stats(view, [{ key: "base", label: "Base cost (DKK/cup)" }, { key: "top", label: "Most influential input" }, { key: "range", label: "Its range (DKK/cup)" }]);
    const canvas = h("canvas", { class: "chart tall" });
    const tbl = h("div", { class: "table-wrap" });
    const verdict = h("div", { class: "verdict" });
    view.append(canvas, tbl, verdict);
    /* Each input: label and how a factor k changes the parameters P (a fresh object). */
    const POD = [
      ["Capsule price", (P, k) => (P.capsule = COFFEE.capsule * k)],
      ["Paper cup price", (P, k) => (P.cup = COFFEE.cup * k)],
      ["Machine price", (P, k, s) => (P[s].machine = COFFEE[s].machine * k)],
      ["Machine lifetime (cups)", (P, k, s) => (P[s].cups = COFFEE[s].cups * k)],
      ["Electricity price", (P, k) => (P.elecPrice = COFFEE.elecPrice * k)],
      ["Electricity per cup", (P, k) => (P.elecKWh = COFFEE.elecKWh * k)],
      ["Bike trip cost", (P, k) => (P.tripCost = COFFEE.tripCost * k)],
      ["Water price", (P, k) => (P.waterPrice = COFFEE.waterPrice * k)],
    ];
    const BEAN = [
      ["Bean price", (P, k) => (P.bean.beanPrice = COFFEE.bean.beanPrice * k)],
      ["Grams of coffee per cup", (P, k) => (P.bean.grams = COFFEE.bean.grams * k)],
      ["Paper cup price", (P, k) => (P.cup = COFFEE.cup * k)],
      ["Machine price", (P, k) => (P.bean.machine = COFFEE.bean.machine * k)],
      ["Machine lifetime (cups)", (P, k) => (P.bean.cups = COFFEE.bean.cups * k)],
      ["Electricity price", (P, k) => (P.elecPrice = COFFEE.elecPrice * k)],
      ["Electricity per cup", (P, k) => (P.elecKWh = COFFEE.elecKWh * k)],
      ["Bike trip cost", (P, k) => (P.tripCost = COFFEE.tripCost * k)],
    ];
    let rows = [], base = 0;
    const draw = QM.canvas(canvas, (ctx, w, hgt) => {
      if (!rows.length) return;
      const font = QM.css("--font") || "sans-serif";
      ctx.font = "12px " + font;
      const labW = Math.max(...rows.map((r) => ctx.measureText(r.label).width)) + 14;
      const left = Math.min(w * 0.45, labW), right = 16, top = 26, bottom = 30;
      const W = Math.max(10, w - left - right), H = Math.max(10, hgt - top - bottom);
      let lo = Math.min(...rows.map((r) => Math.min(r.low, r.high))), hi = Math.max(...rows.map((r) => Math.max(r.low, r.high)));
      const span = Math.max(hi - base, base - lo, 1e-6) * 1.08;
      lo = base - span; hi = base + span;
      const sx = (v) => left + ((v - lo) / (hi - lo)) * W;
      const rowH = H / rows.length, bh = Math.min(22, rowH * 0.62);
      ctx.textBaseline = "middle";
      rows.forEach((r, i) => {
        const y = top + rowH * (i + 0.5);
        ctx.fillStyle = QM.css("--ink-2");
        ctx.textAlign = "right";
        ctx.fillText(r.label, left - 8, y);
        [[r.low, QM.color("tech")], [r.high, QM.color("hi")]].forEach(([v, col]) => {
          ctx.fillStyle = col;
          const x0 = sx(Math.min(base, v)), x1 = sx(Math.max(base, v));
          ctx.fillRect(x0, y - bh / 2, Math.max(1, x1 - x0), bh);
        });
      });
      ctx.strokeStyle = QM.css("--ink");
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(sx(base), top - 6); ctx.lineTo(sx(base), top + H); ctx.stroke();
      ctx.fillStyle = QM.css("--ink-2");
      ctx.textAlign = "center"; ctx.textBaseline = "top";
      [lo, base, hi].forEach((v) => ctx.fillText(fx(v, 3), sx(v), top + H + 8));
      ctx.textBaseline = "bottom";
      ctx.fillText("DKK per cup (base " + fx(base, 3) + ")", left + W / 2, top - 8);
      ctx.textAlign = "left"; ctx.fillStyle = QM.color("tech"); ctx.fillRect(left, 6, 10, 10);
      ctx.fillStyle = QM.css("--ink-2"); ctx.textBaseline = "middle"; ctx.fillText("input lowered", left + 14, 11);
      ctx.fillStyle = QM.color("hi"); ctx.fillRect(left + 110, 6, 10, 10);
      ctx.fillStyle = QM.css("--ink-2"); ctx.fillText("input raised", left + 124, 11);
    });
    const fresh = () => ({ std: {}, exp: {}, bean: {} });
    function update() {
      const s = sys.value, p = pct.value / 100;
      base = coffeeLines(s).total;
      const list = s === "bean" ? BEAN : POD;
      rows = list.map(([label, fn]) => {
        const Pl = fresh(), Ph = fresh();
        fn(Pl, 1 - p, s); fn(Ph, 1 + p, s);
        const low = coffeeLines(s, Pl).total, high = coffeeLines(s, Ph).total;
        return { label, low, high, swing: Math.abs(high - low) };
      }).sort((a, b) => b.swing - a.swing);
      draw();
      const top = rows[0];
      stats.set("base", fx(base, 3));
      stats.set("top", top.label, "hi");
      stats.set("range", fx(Math.min(top.low, top.high), 3) + " to " + fx(Math.max(top.low, top.high), 3));
      tbl.innerHTML = table(["Input", "Lowered by " + pct.value + "%", "Raised by " + pct.value + "%", "Swing", "Swing / base"],
        rows.map((r) => [r.label, fx(r.low, 4), fx(r.high, 4), fx(r.swing, 4), QM.pct(r.swing / base, 1)]));
      const other = s === "bean" ? coffeeLines("std").total : coffeeLines("bean").total;
      const extreme = s === "bean" ? Math.max(top.low, top.high) : Math.min(top.low, top.high);
      const flips = s === "bean" ? extreme > other : extreme < other;
      verdict.className = "verdict " + (flips ? "warn" : "good");
      verdict.innerHTML = "The <b>" + top.label.toLowerCase() + "</b> dominates: ± " + pct.value + "% moves the cup by ± " + fx(top.swing / 2, 3) + " DKK (" + QM.pct(top.swing / 2 / base, 1) + "). " +
        "The electricity price, the subject of many discussions, moves it by only ± " + fx(rows.find((r) => r.label === "Electricity price").swing / 2, 3) + " DKK. " +
        (s === "bean" ? "At the unfavourable end of this input the whole bean cup costs " + fx(extreme, 3) + " DKK, " + (flips ? "now <b>more</b> than the standard pod (" + fx(other, 3) + "): the ranking flips." : "still less than the standard pod (" + fx(other, 3) + "): the ranking is robust.")
          : "At the favourable end of this input the pod cup costs " + fx(extreme, 3) + " DKK, " + (flips ? "now <b>less</b> than whole beans (" + fx(other, 3) + "): the ranking flips." : "still more than whole beans (" + fx(other, 3) + "): the ranking is robust."));
    }
    sys.onchange = update;
    pct.onchange = update;
    update();
  }

  /* --- 7. AHP: pairwise matrix, weights, consistency (topic 12) --- */
  function labAHP(el) {
    const { controls, view } = QM.lab(el, {
      title: "Your own AHP: from pairwise judgements to weights and a consistency verdict",
      hint: "Fill the upper triangle with Saaty's scale: the row criterion compared with the column criterion (3 = row somewhat more important, 1/3 = column somewhat more important). The lower triangle follows as reciprocals. The lab computes the weights three ways and runs the consistency check of video lecture 2, done correctly.",
    });
    el.classList.add("wide");
    const PRESETS = {
      bikes: { label: "Bicycles and coffee sheet (1/2, 2, 2)", names: ["e-LCA", "LCC", "s-LCA"], up: { "0,1": 1 / 2, "0,2": 2, "1,2": 2 } },
      cancoC: { label: "Canco et al.: the three criteria", names: ["Cost", "Taste", "Consistency"], up: { "0,1": 3, "0,2": 6, "1,2": 4 } },
      cancoA3: { label: "Canco et al.: three beers under criterion K3", names: ["Beer 1", "Beer 2", "Beer 3"], up: { "0,1": 4, "0,2": 6, "1,2": 5 } },
      cars: { label: "Car task: e-LCA/LCC = 3", names: ["e-LCA", "LCC"], up: { "0,1": 3 } },
      circular: { label: "A circular judgement (illustrative)", names: ["e-LCA", "LCC", "s-LCA"], up: { "0,1": 3, "0,2": 1 / 3, "1,2": 3 } },
      four: { label: "Four criteria, perfectly consistent (illustrative)", names: ["Carbon", "Cost", "Health", "Social"], up: { "0,1": 2, "0,2": 4, "0,3": 8, "1,2": 2, "1,3": 4, "2,3": 2 } },
    };
    const preset = QM.select(controls, { label: "Start from", options: Object.keys(PRESETS).map((k) => [k, PRESETS[k].label]), value: "bikes" });
    const size = QM.seg(controls, { label: "Number of criteria $n$", options: [[2, "2"], [3, "3"], [4, "4"], [5, "5"]], value: 3 });
    const riSel = QM.seg(controls, { label: "Random index table", options: [["slide", "Slide (0.52, 0.88, ...)"], ["saaty", "Saaty, in Canco et al. (0.58, 0.90, ...)"]], value: "slide" });
    const grid = h("div", { class: "table-wrap" });
    controls.append(h("div", { class: "panel-title", text: "Comparison matrix" }), grid);
    const stats = QM.stats(view, [{ key: "lam", label: "$\\lambda_{\\max}$" }, { key: "ci", label: "CI" }, { key: "ri", label: "RI" }, { key: "cr", label: "CR" }]);
    const out1 = h("div", { class: "table-wrap" });
    const out2 = h("div", { class: "table-wrap" });
    const canvas = h("canvas", { class: "chart short" });
    const verdict = h("div", { class: "verdict" });
    view.append(h("div", { class: "panel-title", text: "Normalised matrix and weights" }), out1, canvas, h("div", { class: "panel-title", text: "Consistency check" }), out2, verdict);
    let n = 3, names = [], up = [], lowCells = [], sumCells = [];
    let bars = [];
    const draw = QM.bars(canvas, () => ({ bars, y: { label: "Weight", min: 0, max: 1, fmt: (v) => fx(v, 2) } }));
    const blank = (m) => Array.from({ length: m }, () => new Array(m).fill(1));
    function buildGrid() {
      grid.innerHTML = "";
      lowCells = blank(n).map((r) => r.map(() => null));
      sumCells = [];
      const t = h("table", { class: "dt ed-matrix" });
      const head = h("tr", null, [h("th", { text: "" })].concat(names.map((nm) => h("th", { text: nm }))));
      t.append(h("thead", null, [head]));
      const tb = h("tbody");
      for (let i = 0; i < n; i++) {
        const tr = h("tr", null, [h("th", { text: names[i] })]);
        for (let j = 0; j < n; j++) {
          if (i === j) tr.append(h("td", { class: "num ed-diag", text: "1" }));
          else if (i < j) {
            const sel = h("select", { class: "text-in ed-sel", "aria-label": names[i] + " compared with " + names[j] });
            SAATY.forEach((v) => sel.append(h("option", { value: saatyLabel(v), text: saatyLabel(v) })));
            sel.value = saatyLabel(up[i][j]);
            sel.addEventListener("change", () => { up[i][j] = parseSaaty(sel.value); update(); });
            tr.append(h("td", null, [sel]));
          } else {
            const td = h("td", { class: "num ed-recip" });
            lowCells[i][j] = td;
            tr.append(td);
          }
        }
        tb.append(tr);
      }
      const sr = h("tr", { class: "on" }, [h("th", { text: "Column sum" })]);
      for (let j = 0; j < n; j++) { const td = h("td", { class: "num" }); sumCells.push(td); sr.append(td); }
      tb.append(sr);
      t.append(tb);
      grid.append(t);
    }
    function loadPreset(key) {
      const P = PRESETS[key];
      n = P.names.length;
      names = P.names.slice();
      up = blank(n);
      Object.keys(P.up).forEach((k) => { const [i, j] = k.split(",").map(Number); up[i][j] = P.up[k]; });
      size.set(n, true);
      buildGrid();
      update();
    }
    function resize(m) {
      const old = up, oldNames = names;
      up = blank(m);
      for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) if (old[i] && old[i][j] != null && j < old.length) up[i][j] = old[i][j];
      names = Array.from({ length: m }, (_, i) => oldNames[i] || "C" + (i + 1));
      n = m;
      buildGrid();
      update();
    }
    function update() {
      const A = recip(n, up);
      const R = ahp(A, riSel.value === "slide" ? RI_SLIDE : RI_SAATY);
      for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) if (lowCells[i][j]) lowCells[i][j].textContent = saatyLabel(A[i][j]);
      sumCells.forEach((td, j) => (td.textContent = fx(R.colSums[j], 3)));
      out1.innerHTML = table(["", ...names, "Weight (row average)", "Geometric mean", "Eigenvector"],
        R.N.map((r, i) => [names[i], ...r.map((v) => fx(v, 3)), "<b>" + fx(R.w[i], 3) + "</b>", fx(R.wGeo[i], 3), fx(R.wEig[i], 3)]));
      out2.innerHTML = table(["", "$(Aw)_i$ (weighted sum)", "$w_i$", "$(Aw)_i / w_i$"],
        R.Aw.map((v, i) => [names[i], fx(v, 3), fx(R.w[i], 3), fx(R.ratios[i], 3)]).concat([{ cls: "on", cells: ["Average", "", "", "<b>$\\lambda_{\\max} = " + fx(R.lambda, 3) + "$</b>"] }]));
      bars = names.map((nm, i) => ({ label: nm, value: R.w[i], color: QM.palette[i % QM.palette.length] }));
      draw();
      const ok = n <= 2 || R.CR < 0.1;
      stats.set("lam", fx(R.lambda, 3));
      stats.set("ci", fx(R.CI, 4));
      stats.set("ri", fx(R.RI, 2));
      stats.set("cr", n <= 2 ? "0" : fx(R.CR, 3), ok ? "good" : "bad");
      let t;
      if (n <= 2) t = "<b>Always consistent.</b> With two criteria there is one judgement and nothing to contradict it: $\\lambda_{\\max} = 2$, $CI = 0$, and $RI = 0$ for $n = 2$. The weights are $r/(1+r)$ and $1/(1+r)$: here " + names.map((nm, i) => nm + " " + fx(R.w[i], 3)).join(", ") + ".";
      else if (ok) t = "<b>Consistent enough</b>: $CR = " + fx(R.CI, 4) + "/" + fx(R.RI, 2) + " = " + fx(R.CR, 3) + " < 0.1$. Weights: " + names.map((nm, i) => nm + " " + fx(R.w[i], 3)).join(", ") + ". " + (Math.abs(R.lambda - n) < 1e-9 ? "The matrix is perfectly consistent ($\\lambda_{\\max} = n$), so all three methods give identical weights." : "The three weighting methods differ only in the third decimal.");
      else {
        let worst = null, dev = -1;
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const d = Math.abs(Math.log(A[i][j] * R.w[j] / R.w[i])); if (d > dev) { dev = d; worst = [i, j]; } }
        const [i, j] = worst;
        t = "<b>Not consistent</b>: $CR = " + fx(R.CR, 3) + " \\geq 0.1$; revise the judgements. The cell that disagrees most with the resulting weights is " + names[i] + " vs " + names[j] + " = " + saatyLabel(A[i][j]) + ", while the weights imply about " + fmt(R.w[i] / R.w[j], 2) + " (nearest on the scale: " + saatyLabel(SAATY[saatyIndex(R.w[i] / R.w[j])]) + ").";
      }
      verdict.className = "verdict " + (ok ? "good" : "bad");
      verdict.innerHTML = t;
      QM.math(out1); QM.math(out2); QM.math(verdict);
    }
    preset.onchange = () => loadPreset(preset.value);
    size.onchange = () => resize(Number(size.value));
    riSel.onchange = update;
    loadPreset("bikes");
  }

  /* --- 8. Consistency: bend one judgement (topic 13) --- */
  function labConsistency(el) {
    const { controls, view } = QM.lab(el, {
      title: "Bend one judgement: how the consistency ratio reacts",
      hint: "Three criteria in the order e-LCA, LCC, s-LCA. Perfect consistency needs $a_{13} = a_{12} \\times a_{23}$. The defaults are the bicycle matrix of video lecture 2 ($a_{12} = 1/2$, $a_{23} = 2$, $a_{13} = 2$). Move $a_{13}$ and follow CR on the curve.",
    });
    const opt = (lab, v) => ({ label: lab, min: 0, max: 16, step: 1, value: saatyIndex(v), map: (i) => SAATY[Math.round(i)], unmap: (v2) => saatyIndex(v2), fmt: saatyLabel });
    const s12 = QM.slider(controls, opt("$a_{12}$: e-LCA vs LCC", 1 / 2));
    const s23 = QM.slider(controls, opt("$a_{23}$: LCC vs s-LCA", 2));
    const s13 = QM.slider(controls, opt("$a_{13}$: e-LCA vs s-LCA", 2));
    const riSel = QM.seg(controls, { label: "Random index for $n = 3$", options: [["slide", "0.52 (slide)"], ["saaty", "0.58 (Saaty)"]], value: "slide" });
    const stats = QM.stats(view, [{ key: "cons", label: "Consistent $a_{13} = a_{12}a_{23}$" }, { key: "lam", label: "$\\lambda_{\\max}$" }, { key: "ci", label: "CI" }, { key: "cr", label: "CR" }]);
    const canvas = h("canvas", { class: "chart" });
    const verdict = h("div", { class: "verdict" });
    view.append(canvas, verdict);
    let spec = { series: [] };
    const draw = QM.plot(canvas, () => spec);
    function cr(a12, a23, a13, ri) {
      return ahp([[1, a12, a13], [1 / a12, 1, a23], [1 / a13, 1 / a23, 1]], ri);
    }
    function update() {
      const ri = riSel.value === "slide" ? RI_SLIDE : RI_SAATY;
      const a12 = s12.value, a23 = s23.value, a13 = s13.value;
      const R = cr(a12, a23, a13, ri);
      const ideal = a12 * a23;
      const pts = SAATY.map((v, i) => [i, cr(a12, a23, v, ri).CR]);
      const ymax = Math.max(0.3, Math.min(2, Math.max(...pts.map((p) => p[1])) * 1.05));
      const onScale = ideal >= 1 / 9 - 1e-9 && ideal <= 9 + 1e-9;
      spec = {
        x: { min: 0, max: 16, label: "a13 on Saaty's scale", ticks: [0, 2, 4, 6, 8, 10, 12, 14, 16], fmt: (i) => saatyLabel(SAATY[Math.round(i)]) },
        y: { min: 0, max: ymax, label: "Consistency ratio CR", fmt: (v) => fx(v, 2) },
        series: [{ points: pts, color: "accent", label: "CR as a13 varies" }],
        marks: [{ y: 0.1, label: "CR = 0.1", color: "bad" }].concat(onScale ? [{ x: saatyIndex(ideal), label: "consistent a13", color: "ok" }] : []),
        dots: [{ x: saatyIndex(a13), y: Math.min(R.CR, ymax), color: R.CR < 0.1 ? "ok" : "bad", label: "CR " + fx(R.CR, 3) }],
        bands: [{ y0: 0, y1: 0.1, color: "ok", alpha: 0.1 }],
        legend: true,
      };
      draw();
      stats.set("cons", fmt(ideal, 3) + (onScale ? "" : " (off the scale)"));
      stats.set("lam", fx(R.lambda, 4));
      stats.set("ci", fx(R.CI, 4));
      stats.set("cr", fx(R.CR, 3), R.CR < 0.1 ? "good" : "bad");
      const ok = R.CR < 0.1;
      const okVals = SAATY.filter((v) => cr(a12, a23, v, ri).CR < 0.1).map(saatyLabel);
      verdict.className = "verdict " + (ok ? "good" : "bad");
      verdict.innerHTML = (ok ? "<b>Acceptable</b>" : "<b>Too inconsistent</b>") + ": with $a_{12} = " + saatyLabel(a12) + "$ and $a_{23} = " + saatyLabel(a23) + "$, consistency asks for $a_{13} = " + fmt(ideal, 3) + "$; you entered " + saatyLabel(a13) + ", giving $\\lambda_{\\max} = " + fx(R.lambda, 3) + "$ and $CR = " + fx(R.CR, 3) + "$. " +
        (okVals.length ? "Values of $a_{13}$ that pass the 0.1 test: " + okVals.join(", ") + ". " : "No value of $a_{13}$ on the scale passes: the first two judgements already demand a ratio the scale cannot express. ") +
        "$\\lambda_{\\max}$ never drops below $n = 3$; it equals 3 only at the consistent value.";
      QM.math(verdict);
    }
    s12.onchange = update;
    s23.onchange = update;
    s13.onchange = update;
    riSel.onchange = update;
    update();
  }

  /* --- 9. Ranking: reverse negative, normalise, weight, sum (topic 14) --- */
  function labRanking(el) {
    const { controls, view } = QM.lab(el, {
      title: "Rank the alternatives: reverse negative, normalise, weight, sum",
      hint: "The procedure of video lecture 2 and of the tool's Scenario ranking sheet. Every criterion is \"lower is better\". For the cars, the costs come from the exercise's LCC sheet; the carbon footprints are illustrative round values (not course data): type your own results from the tool to replace them.",
    });
    el.classList.add("wide");
    const ds = QM.seg(controls, { label: "Alternatives", options: [["bikes", "Bicycles (video lecture 2)"], ["cars", "Cars (exercise)"]], value: "bikes" });
    const gB = QM.group(controls, "Weight ratios, bicycles");
    const b1 = QM.select(gB, { label: "e-LCA / LCC", options: SAATY_OPTS, value: "1/2" });
    const b2 = QM.select(gB, { label: "e-LCA / s-LCA", options: SAATY_OPTS, value: "2" });
    const b3 = QM.select(gB, { label: "LCC / s-LCA", options: SAATY_OPTS, value: "2" });
    const slide = QM.toggle(gB, { label: "Reproduce the slide's arithmetic (row sums as weights, s-LCA not normalised)", value: false });
    const gC = QM.group(controls, "Weights and data, cars");
    const c1 = QM.select(gC, { label: "e-LCA / LCC", options: SAATY_OPTS, value: "2" });
    const quick = QM.btnRow(gC);
    [["3", "3"], ["1/3", "1/3"], ["1", "1"], ["2", "2 (solutions file)"]].forEach(([v, lab]) => QM.button(quick, lab, () => { c1.set(v, true); update(); }, "sm"));
    const cost = QM.seg(gC, { label: "Electric car costs", options: [["sheet", "One cost for all (as the sheet)"], ["source", "By electricity source (corrected)"]], value: "sheet" });
    const carb = QM.textInput(gC, { label: "Carbon footprints in kg CO2-eq/km, illustrative (petrol, EV grid, EV wind, EV PV, EV hard coal)", value: CAR_CARBON_ILLUSTRATIVE.map((v) => v.toFixed(2)).join(", ") });
    const stats = QM.stats(view, [{ key: "w", label: "Weights" }, { key: "cr", label: "CR" }, { key: "best", label: "Ranked first" }]);
    const tbl = h("div", { class: "table-wrap" });
    const cBar = h("canvas", { class: "chart short" });
    const cPlot = h("canvas", { class: "chart" });
    const verdict = h("div", { class: "verdict" });
    view.append(tbl, cBar, cPlot, verdict);
    let barSpec = { bars: [] }, plotSpec = { series: [] };
    const drawBar = QM.bars(cBar, () => barSpec);
    const drawPlot = QM.plot(cPlot, () => plotSpec);
    function carData() {
      const S = carScenarios(CAR_SOL, true);
      const ev = S[1].L.total;
      const costs = cost.value === "sheet" ? [S[0].L.total, ev, ev, ev, ev] : [S[0].L.total, S[1].L.total, S[2].L.total, S[3].L.total, S[4].L.total];
      let cv = carb.value.split(/[,;\s]+/).filter(Boolean).map(Number);
      const bad = cv.length !== 5 || cv.some((v) => !isFinite(v) || v < 0);
      carb.bad(bad);
      if (bad) cv = CAR_CARBON_ILLUSTRATIVE.slice();
      return { names: ["Petrol", "EV, grid", "EV, wind", "EV, PV", "EV, hard coal"], crit: ["Carbon (kg/km)", "Cost (EUR/km)"], values: cv.map((c, i) => [c, costs[i]]) };
    }
    function update() {
      const isB = ds.value === "bikes";
      gB.style.display = isB ? "" : "none";
      gC.style.display = isB ? "none" : "";
      cBar.style.display = isB ? "" : "none";
      cPlot.style.display = isB ? "none" : "";
      let D, A, R, w;
      if (isB) {
        D = { names: BIKES.names, crit: BIKES.short, values: BIKES.values };
        A = recip(3, [[1, parseSaaty(b1.value), parseSaaty(b2.value)], [0, 1, parseSaaty(b3.value)], [0, 0, 1]]);
      } else {
        D = carData();
        A = recip(2, [[1, parseSaaty(c1.value)], [0, 1]]);
      }
      R = ahp(A, RI_SLIDE);
      const sm = isB && slide.value;
      w = sm ? R.rowSums : R.w;
      const K = rankScores(D.values, w, sm);
      const order = K.total.map((v, i) => i).sort((a, b) => K.total[b] - K.total[a]);
      const rank = [];
      order.forEach((i, r) => (rank[i] = r + 1));
      const n = D.crit.length;
      const head = ["Alternative"].concat(D.crit.map((c) => "Raw: " + c)).concat(D.crit.map((c) => "Reversed: " + c.split(" ")[0])).concat(D.crit.map((c) => "Normalised: " + c.split(" ")[0])).concat(D.crit.map((c, j) => "× " + fx(w[j], 3))).concat(["<b>Total</b>", "Rank"]);
      const rows = D.names.map((nm, i) => ({ cls: rank[i] === 1 ? "good" : "", cells: [nm]
        .concat(D.values[i].map((v) => fmt(v, 4)))
        .concat(K.rev[i].map((v) => fmt(v, 3)))
        .concat(K.norm[i].map((v) => (isFinite(v) ? fx(v, 3) : "#DIV/0!")))
        .concat(K.weighted[i].map((v) => (isFinite(v) ? fx(v, 3) : "-")))
        .concat(["<b>" + (isFinite(K.total[i]) ? fx(K.total[i], 3) : "-") + "</b>", String(rank[i])]) }));
      tbl.innerHTML = table(head, rows);
      stats.set("w", w.map((x) => fx(x, 3)).join(" / "), sm ? "bad" : "");
      stats.set("cr", n <= 2 ? "0 (n = 2)" : fx(R.CR, 3), n <= 2 || R.CR < 0.1 ? "good" : "bad");
      stats.set("best", D.names[order[0]], "good");
      if (isB) {
        barSpec = { bars: D.names.map((nm, i) => ({ label: nm, value: K.total[i], color: ["ok", "tech", "formal"][i] })), y: { label: "Total score", min: 0, fmt: (v) => fx(v, 2) } };
        drawBar();
        verdict.className = "verdict " + (sm ? "warn" : "good");
        verdict.innerHTML = sm ? "<b>The slide's numbers</b>: 0.30, 1.42 and 2.65. They come from weights that sum to 3 (row sums 0.93, 1.47, 0.59 instead of their averages) and from the un-normalised s-LCA column (0.5, 0, 1.2 instead of 0.42, 0, 1). The winner happens to be the same, but the scores are not on the 0 to 1 scale and the s-LCA criterion gets 20% more influence than its weight says."
          : "<b>" + D.names[order[0]] + "</b> ranks first with " + fx(K.total[order[0]], 3) + ", then " + D.names[order[1]] + " (" + fx(K.total[order[1]], 3) + ") and " + D.names[order[2]] + " (" + fx(K.total[order[2]], 3) + "). " + (R.CR < 0.1 ? "The judgements are consistent ($CR = " + fx(R.CR, 3) + "$)." : "Careful: $CR = " + fx(R.CR, 3) + " \\geq 0.1$, the weights rest on inconsistent judgements.") + " Each score lies between 0 (worst on every criterion) and 1 (best on every criterion).";
      } else {
        const pts = D.names.map(() => []);
        for (let k = 0; k <= 50; k++) { const we = k / 50; D.names.forEach((_, i) => pts[i].push([we, K.norm[i][0] * we + K.norm[i][1] * (1 - we)])); }
        plotSpec = {
          x: { min: 0, max: 1, label: "Weight of e-LCA (the rest goes to LCC)", fmt: (v) => fx(v, 2) }, y: { min: 0, max: 1.05, label: "Total score", fmt: (v) => fx(v, 1) },
          series: D.names.map((nm, i) => ({ points: pts[i], color: QM.palette[i % QM.palette.length], label: nm })),
          marks: [{ x: 0.25, label: "1/3", color: "muted" }, { x: 0.5, label: "1", color: "muted" }, { x: 0.75, label: "3", color: "muted" }, { x: w[0], label: "now", color: "ink", dash: false }],
          legend: true,
        };
        drawPlot();
        const lead = (we) => { let b = 0, bv = -1; D.names.forEach((_, i) => { const s = K.norm[i][0] * we + K.norm[i][1] * (1 - we); if (s > bv + 1e-12) { bv = s; b = i; } }); return D.names[b]; };
        verdict.className = "verdict good";
        verdict.innerHTML = "With e-LCA/LCC = " + c1.value + " the weights are " + fx(w[0], 3) + " and " + fx(w[1], 3) + "; <b>" + D.names[order[0]] + "</b> ranks first (" + fx(K.total[order[0]], 3) + "). Task 2 of the exercise: ratio 3 puts <b>" + lead(0.75) + "</b> first, ratio 1 <b>" + lead(0.5) + "</b>, ratio 1/3 <b>" + lead(0.25) + "</b>. " +
          (cost.value === "sheet" ? "As in the solutions file, all electric cars share one cost, so their cost score is identical (1.000) and only carbon separates them; the petrol car, the most expensive, gets cost score 0. " : "With source-specific electricity prices the electric cars also differ in cost. ") +
          "Each line is a scenario's score as the e-LCA weight runs from 0 to 1: where lines cross, the ranking flips.";
      }
      QM.math(verdict);
    }
    [ds, b1, b2, b3, slide, c1, cost, carb].forEach((c) => (c.onchange = update));
    update();
  }

  QM.boot("economic-dimension", {
    io: labIO, depreciation: labDepreciation, npv: labNPV, "car-lcc": labCar, "coffee-lcc": labCoffee,
    tornado: labTornado, ahp: labAHP, consistency: labConsistency, ranking: labRanking,
  }, QUIZ);
})();
