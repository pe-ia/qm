/* Week 5, Health dimensions: the quiz bank and the interactive labs of this page.
   Every constant cites its source: a lecture slide, a video time stamp, the "Physical exercise data" tab of the
   exercise workbook (which holds no database values), or a clearly labelled illustrative value. No per-process
   values of the course's adapted ecoinvent database are used, in line with its DTU-only licence. */
(function () {
  "use strict";
  const h = QM.h;
  const fmt = QM.fmt;

  /* =====================================================================
     Data from the course material
     ===================================================================== */
  const MIN_PER_YEAR = 365.25 * 24 * 60; // 525,960 min in one DALY (Definition 5.3)
  const MIN_PER_DAY = 1440;

  /* Global deaths (millions) and DALYs (millions) attributable to each risk factor, GBD 2017, both sexes,
     all ages: read off the two IHME GBD Compare bar charts of slide 9 (video lecture 1, 7:04) and rounded.
     Order = the slide's order by deaths. */
  const GBD = [
    ["Dietary risks", 10.9, 254],
    ["High blood pressure", 10.4, 218],
    ["Tobacco", 8.1, 213],
    ["High fasting plasma glucose", 6.5, 170],
    ["Air pollution", 4.9, 147],
    ["High body-mass index", 4.7, 148],
    ["High LDL cholesterol", 4.3, 95],
    ["Malnutrition", 3.2, 326],
    ["Alcohol use", 2.8, 108],
    ["Impaired kidney function", 2.6, 61],
    ["Unsafe water and sanitation", 1.6, 84],
    ["Low physical activity", 1.3, 23],
    ["Occupational risks", 1.17, 64],
    ["Other environmental (lead, radon)", 1.14, 26],
    ["Unsafe sex", 1.0, 50],
    ["Drug use", 0.6, 41],
    ["Low bone mineral density", 0.3, 10],
    ["Intimate partner violence", 0.06, 6.6],
    ["Childhood maltreatment", 0, 5.1],
  ];

  /* GBD standard remaining life expectancy by age, slide 7 (video lecture 1, 5:02), "L-standard" column. */
  const LSTD_AGES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100, 105, 110];
  const LSTD = [86.6, 81.8, 76.8, 71.9, 66.9, 62.0, 57.0, 52.1, 47.2, 42.4, 37.6, 32.9, 28.3, 23.8, 19.4, 15.3, 11.5, 8.2, 5.5, 3.7, 2.5, 1.6, 1.4];
  function lstd(age) {
    if (age <= 0) return LSTD[0];
    if (age >= 110) return LSTD[LSTD.length - 1];
    const i = Math.floor(age / 5);
    const t = (age - LSTD_AGES[i]) / 5;
    return LSTD[i] + t * (LSTD[i + 1] - LSTD[i]);
  }
  /* Age at which the standard remaining life expectancy equals L (inverse of lstd), or null. */
  function ageForL(L) {
    if (L > LSTD[0] || L < LSTD[LSTD.length - 1]) return null;
    for (let i = 0; i < LSTD.length - 1; i++) {
      if (L <= LSTD[i] && L >= LSTD[i + 1]) return LSTD_AGES[i] + 5 * (LSTD[i] - L) / (LSTD[i] - LSTD[i + 1]);
    }
    return null;
  }

  /* Disability weights, slide 8 (video lecture 1, 5:58); the first entry is the lecture's rounded example. */
  const DW_PRESETS = [
    { name: "Cancer, the lecture's example", w: 0.3 },
    { name: "Cancer, controlled phase", w: 0.049 },
    { name: "Cancer, diagnosis and primary therapy", w: 0.288 },
    { name: "Cancer, metastatic phase", w: 0.451 },
    { name: "Cancer, terminal phase with medication", w: 0.540 },
    { name: "Mild Parkinson disease", w: 0.010 },
    { name: "Moderate Parkinson disease", w: 0.267 },
    { name: "Severe Parkinson disease", w: 0.575 },
  ];

  /* Minutes of healthy life lost per person per day against the annual PM2.5 concentration (µg/m3):
     points read off the curve of slide 28 (video lecture 3, 4:10), after Apte et al. (2015) and Wannaz (2018).
     New York (17.6, 12.3), Beijing (47.5, 25.5), New Delhi (108.5, 35.4), indoor wood stove (250, 44.7). */
  const PM_CURVE = [[0, 0], [8, 6.5], [17.6, 12.3], [47.5, 25.5], [108.5, 35.4], [250, 44.7], [559, 53.2], [600, 53.8]];
  function pmF(c) {
    if (c <= 0) return 0;
    for (let i = 0; i < PM_CURVE.length - 1; i++) {
      const [x0, y0] = PM_CURVE[i], [x1, y1] = PM_CURVE[i + 1];
      if (c <= x1) return y0 + (c - x0) * (y1 - y0) / (x1 - x0);
    }
    const n = PM_CURVE.length;
    const [xa, ya] = PM_CURVE[n - 2], [xb, yb] = PM_CURVE[n - 1];
    return yb + (c - xb) * (yb - ya) / (xb - xa);
  }
  /* Marginal slope (min per person per day per µg/m3), smoothed over +-2.5 µg/m3. */
  function pmSlope(c) {
    const a = Math.max(0, c - 2.5), b = c + 2.5;
    return (pmF(b) - pmF(a)) / (b - a);
  }
  const PM_PLACES = [
    { id: "ny", name: "New York", c: 18 },
    { id: "bj", name: "Beijing", c: 48 },
    { id: "dl", name: "New Delhi", c: 108 },
    { id: "ws", name: "Indoor wood stove", c: 250 },
  ];
  /* Indoor candle, slide 29: "1 to 17 min (medium 3.5) of healthy life lost for 1 hour". */
  const CANDLE = { low: 1, medium: 3.5, high: 17 };
  /* Adult breathing rate: a standard assumption (13 m3 per day), not on the slides. */
  const BREATHING = 13;

  /* Physical exercise data tab of the mobility workbook (after J. Namovitc and O. Jolliet, 2024):
     minutes of healthy life gained per marginal MET-hour by activity level (row 11, columns E to H) and the
     population shares (row 8). The tab holds no ecoinvent data. */
  const PA_LEVELS = [
    { id: "inactive", name: "Inactive (under 10 min a week)", short: "Inactive", cf: 77.495595628714355, share: 0.114 },
    { id: "low", name: "Low (under 150 min a week)", short: "Low", cf: 54.938323095217413, share: 0.177 },
    { id: "moderate", name: "Moderate (150 to 300 min a week)", short: "Moderate", cf: 29.051197735464697, share: 0.453 },
    { id: "high", name: "High (over 300 min a week)", short: "High", cf: 16.909872080313963, share: 0.256 },
  ];
  const PA_AVG_CF = PA_LEVELS.reduce((s, l) => s + l.cf * l.share, 0); // 36.05, cell I11
  function paCF(id) {
    if (id === "average") return PA_AVG_CF;
    const l = PA_LEVELS.find((x) => x.id === id);
    return l ? l.cf : PA_AVG_CF;
  }
  const PA_LEVEL_OPTIONS = PA_LEVELS.map((l) => [l.id, l.name]).concat([["average", "Population average (unspecified)"]]);
  /* Marginal MET-hours per km = the tab's minutes per km (rows 17 to 25) divided by the CF of row 11, which is the
     same for every level: e.g. driving 1.5 mMET at 60 km/h = 0.025. */
  const PA_KM = [
    { id: "walk", name: "Walking or running", mh: 0.927349 },
    { id: "bike", name: "Bicycling (average)", mh: 0.321032 },
    { id: "ebike", name: "E-biking (two thirds of bicycling)", mh: 0.214021 },
    { id: "drive", name: "Driving a car (1.5 mMET at 60 km/h)", mh: 0.025 },
    { id: "car", name: "Riding in a car (0.3 mMET at 60 km/h)", mh: 0.005 },
    { id: "bus", name: "Riding in a bus (0.3 mMET at 20 km/h)", mh: 0.015 },
    { id: "train", name: "Riding in a train (0.3 mMET at 100 km/h)", mh: 0.003 },
    { id: "plane", name: "Flying (0.8 mMET at 600 km/h)", mh: 0.8 / 600 },
    { id: "moto", name: "Motor scooter or motorcycle (2.5 mMET at 60 km/h)", mh: 2.5 / 60 },
  ];
  const paKm = (id) => PA_KM.find((x) => x.id === id).mh;
  /* MET values of the 2011 Compendium of Physical Activities as listed in the same tab (rows 31 onwards). */
  const ACTIVITIES = [
    ["Bicycling, general", 7.5],
    ["Bicycling to or from work, self-selected pace", 6.8],
    ["Bicycling, leisure, under 10 mph", 4.0],
    ["Walking, 2.8 to 3.2 mph, moderate pace", 3.5],
    ["Walking, 3.5 mph, brisk", 4.3],
    ["Jogging, general", 7.0],
    ["Running, 6 mph (10 min per mile)", 9.8],
    ["Stair climbing, slow pace", 4.0],
    ["Yoga, Hatha", 2.5],
    ["Cleaning the house, moderate effort", 3.3],
    ["Kitchen activity (cooking, washing dishes)", 3.3],
    ["Driving a car or light truck", 2.5],
    ["Riding in a car", 1.3],
  ];

  /* Aggregated per-km results shown in the lectures (no database values):
     v2023: video lecture 2 (13:48 to 14:38, totals of the spreadsheet as shown on screen): carbon in
            kg CO2-eq per vehicle-km, health in min lost per km; e-bike exercise gain 1.333 min/km (2/3 of 2).
     v2025: teaching session slides 34 (carbon), 35 and 36 (health), 37 (ecosystem quality, PDF·m2·yr) and
            38 (energy, MJ), read off the charts per person-km. The gasoline health value 0.17 is implied by
            slide 36 (net -0.73 with the -0.90 driving benefit); slide 35 shows about 0.33 for that bar. */
  const MOB = {
    v2023: {
      name: "Video lecture 2 (2023 tool)",
      modes: [
        { id: "gas", short: "Gasoline", name: "Gasoline car", co2: 0.311, hh: 0.439, car: true },
        { id: "ev-coal", short: "EV coal", name: "Electric car, hard coal", co2: 0.318, hh: 0.523, car: true },
        { id: "ev-eu", short: "EV EU", name: "Electric car, EU mix", co2: 0.134, hh: 0.221, car: true },
        { id: "ev-wind", short: "EV wind", name: "Electric car, wind", co2: 0.037, hh: 0.104, car: true },
        { id: "ev-pv", short: "EV PV", name: "Electric car, photovoltaics", co2: 0.054, hh: 0.132, car: true },
        { id: "ebike", short: "E-bike", name: "E-bike, EU mix", co2: 0.0124, hh: 0.025, gain: 1.333 },
      ],
    },
    v2025: {
      name: "Teaching session (2025 tool)",
      modes: [
        { id: "gas", short: "Gasoline", name: "Gasoline car", co2: 0.31, hh: 0.17, eco: 0.069, mj: 9.5, act: "drive", car: true },
        { id: "ev-coal", short: "EV coal", name: "Electric car, hard coal", co2: 0.345, hh: 0.18, eco: 0.072, mj: 3.8, act: "drive", car: true },
        { id: "ev-eu", short: "EV EU", name: "Electric car, EU mix", co2: 0.15, hh: 0.10, eco: 0.033, mj: 2.9, act: "drive", car: true },
        { id: "ev-wind", short: "EV wind", name: "Electric car, wind", co2: 0.068, hh: 0.07, eco: 0.021, mj: 0.95, act: "drive", car: true },
        { id: "ev-pv", short: "EV PV", name: "Electric car, photovoltaics", co2: 0.085, hh: 0.085, eco: 0.068, mj: 1.15, act: "drive", car: true },
        { id: "ebike", short: "E-bike", name: "E-bike, EU mix", co2: 0.015, hh: 0.0095, eco: 0.003, mj: 0.2, act: "ebike" },
        { id: "bike", short: "Bike", name: "Conventional bike", co2: 0.008, hh: 0.0055, eco: 0.0018, mj: 0.1, act: "bike" },
      ],
    },
  };
  /* The 2-person electric car of slides 34 to 38 (EU mix): per person-km. */
  const EV2 = { short: "EV EU, 2 pers.", co2: 0.075, hh: 0.05, eco: 0.016, mj: 1.45 };

  /* Food and coffee: teaching session slides 6, 7, 10 and 16 to 19; video lecture 3 (hot dog, nuts). */
  const HOTDOG = 36;          // min lost per hot dog (slide 32)
  const NUTS = 25;            // min gained per daily serving of nuts (video lecture 3, summary)
  const LEGUME_PER_G = 0.0026 * (1620 / 100000) * MIN_PER_DAY; // 0.061 min gained per g (slide 7)
  const COFFEE_CUPS = 3.5;    // average of "three to four cups a day" (slide 16)
  const CVD = { rr: 0.85, rrLo: 0.80, rrHi: 0.90, R: 3900, RLo: 3570, RHi: 4230 }; // slides 16 and 17
  const CANCER = { rr: 0.82, rrLo: 0.74, rrHi: 0.89 };                             // slide 16
  const perCup = (rr) => (1 - rr) / COFFEE_CUPS;
  const burden = (R) => R / 100000 * MIN_PER_DAY; // min lost per person per day (Definition 5.11)

  /* =====================================================================
     Small helpers
     ===================================================================== */
  function verdictEl(parent) {
    const v = h("div", { class: "verdict" });
    parent.append(v);
    return v;
  }
  function say(v, tone, html) {
    v.className = "verdict" + (tone ? " " + tone : "");
    v.innerHTML = html;
  }
  /* Horizontal bars around a zero axis. rows: [{ label, value, color, on, text }]. */
  function hbars(parent, rows, o) {
    o = o || {};
    parent.innerHTML = "";
    let lo = 0, hi = 0;
    rows.forEach((r) => { if (isFinite(r.value)) { lo = Math.min(lo, r.value); hi = Math.max(hi, r.value); } });
    if (o.min != null) lo = Math.min(lo, o.min);
    if (o.max != null) hi = Math.max(hi, o.max);
    if (hi === lo) hi = lo + 1;
    const span = hi - lo, z = (0 - lo) / span * 100;
    const wrap = h("div", { class: "hb" });
    if (o.head) wrap.append(h("div", { class: "hb-head", html: o.head }));
    rows.forEach((r) => {
      const v = isFinite(r.value) ? r.value : 0;
      const a = (Math.min(0, v) - lo) / span * 100, b = (Math.max(0, v) - lo) / span * 100;
      const col = r.color || (v < 0 ? "ok" : "hi");
      const fill = h("div", { class: "hb-fill", style: "left:" + a.toFixed(2) + "%;width:" + Math.max(b - a, v ? 0.6 : 0).toFixed(2) + "%;background:var(--" + col + ")" });
      const track = h("div", { class: "hb-track" }, [fill, lo < 0 ? h("div", { class: "hb-zero", style: "left:" + z.toFixed(2) + "%" }) : null]);
      wrap.append(h("div", { class: "hb-row" + (r.on ? " on" : ""), title: r.label }, [
        h("span", { class: "hb-label", text: r.label }), track,
        h("span", { class: "hb-val", html: r.text != null ? r.text : fmt(r.value) }),
      ]));
    });
    parent.append(wrap);
  }
  /* Ranks (1 = largest) with ties averaged. */
  function ranks(vals) {
    const idx = vals.map((v, i) => i).sort((a, b) => vals[b] - vals[a]);
    const r = new Array(vals.length);
    for (let i = 0; i < idx.length;) {
      let j = i;
      while (j + 1 < idx.length && vals[idx[j + 1]] === vals[idx[i]]) j++;
      for (let k = i; k <= j; k++) r[idx[k]] = (i + j) / 2 + 1;
      i = j + 1;
    }
    return r;
  }
  function pearson(x, y) {
    const n = x.length, mx = x.reduce((a, b) => a + b, 0) / n, my = y.reduce((a, b) => a + b, 0) / n;
    let sxy = 0, sxx = 0, syy = 0;
    for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; }
    return sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0;
  }
  const hours = (min) => min / 60;
  const daysPerYear = (minPerDay) => minPerDay * 365.25 / MIN_PER_DAY;
  const sci = (x, s) => QM.fmt(x, s == null ? 2 : s);

  /* =====================================================================
     Quiz bank: one entry per data-quiz block. Every option is [html, correct, why].
     ===================================================================== */
  const QUIZ = {
    "health-dimension": [
      { q: "How many minutes of healthy life are there in one DALY?", options: [
        ["525,960", true, "One DALY is one year: $365.25 \\times 24 \\times 60 = 525\\,960$ minutes. The course tool shows health in these minutes."],
        ["8,766", false, "That is the number of hours in a year ($365.25 \\times 24$), not minutes."],
        ["1,440", false, "That is the number of minutes in one day, not in a year."],
        ["31,557,600", false, "That is the number of seconds in a year; the tool works in minutes."],
      ] },
      { q: "A product needs 0.006 kg of a material per functional unit, and the database gives 2.5 min lost per kg of that material (illustrative value). What does this row contribute?", options: [
        ["0.015 min lost per FU", true, "Quantity per FU times score per unit: $0.006 \\times 2.5 = 0.015$ min per FU, exactly as for the carbon footprint."],
        ["0.0024 min lost per FU", false, "That divides 0.006 by 2.5. The score per unit is multiplied by the quantity, not divided."],
        ["417 min lost per FU", false, "That is $2.5 / 0.006$: the quantity and the score are multiplied, never divided."],
        ["2.5 min lost per FU", false, "2.5 is the score per kg of material, not per functional unit; it still has to be multiplied by the 0.006 kg used."],
      ] },
      { q: "You have built the carbon footprint inventory of a product in the course spreadsheet. What do you need to add to get its human health score?", options: [
        ["Nothing in the inventory: expand the hidden columns, where the same quantities per FU are multiplied by minutes lost per unit of each process", true, "That is the lecturer's \"for free\": the database (with IMPACT World+) gives each process a health score per unit next to its carbon footprint (Tool instructions, section 4)."],
        ["A new inventory listing the particulate matter emitted by each process", false, "The database already contains the emissions of each process's supply chain; you keep working with processes and quantities per FU."],
        ["A single factor that converts kg CO<sub>2</sub>-eq into DALY", false, "Health impacts are not proportional to CO<sub>2</sub>: particles, toxics and the use phase behave differently. Each process has its own health score."],
        ["A different functional unit, expressed in persons", false, "The functional unit stays the same; only the impact indicator changes."],
      ] },
      { q: "Which of these is an area of protection (a damage indicator) in the UNEP framework of slide 20?", options: [
        ["Ecosystem quality", true, "The three damage indicators are human health (DALY), ecosystem quality (PDF·yr) and socio-economic assets (money)."],
        ["Fine particulate matter formation", false, "That is a midpoint impact category, one of the pathways that lead to the human health damage."],
        ["Carbon footprint", false, "The carbon footprint is an indicator of one impact category (climate change), not an area of protection."],
        ["The functional unit", false, "The functional unit is the reference of the study, not something being protected."],
      ] },
      { q: "IMPACT World+ footprint version reports human health as \"residual\" damage. What does that mean?", options: [
        ["The damage of the impact pathways other than climate change and water scarcity, which are reported as their own footprints", true, "The footprint version shows a carbon footprint and a water scarcity footprint separately and the remaining human health and ecosystem damage next to them, so nothing is counted twice."],
        ["The damage that remains after filters have removed the particles", false, "\"Residual\" has nothing to do with control technology; it is about which pathways are included."],
        ["Only the uncertain part of the damage", false, "It is a full damage estimate for the included pathways, not an uncertainty."],
        ["Only the damage to workers in the factories", false, "Worker health is one pathway among many; the residual damage covers the general population."],
      ] },
    ],

    gbd: [
      { q: "What does the burden of disease of the GBD measure?", options: [
        ["The gap between current health and an ideal situation where everyone lives into old age free of disease and disability", true, "That is the definition on slide 5, measured in DALYs."],
        ["The number of deaths in each country", false, "Deaths are one input; the burden also counts years lived with disability and how early people die."],
        ["How much each country spends on health care", false, "GBD measures health losses, not money."],
        ["Life expectancy at birth", false, "Life expectancy is one summary of mortality; the burden of disease adds morbidity and is split by cause and risk factor."],
      ] },
      { q: "Which of these is a risk factor rather than a cause in the GBD?", options: [
        ["High blood pressure", true, "Risk factors are potentially modifiable causes of disease and injury (slide 10); high blood pressure raises the risk of stroke and heart disease."],
        ["Ischaemic heart disease", false, "That is a cause: a disease to which DALYs are attributed."],
        ["Road injuries", false, "That is a cause (an injury). The related risk factors would be, for example, alcohol use."],
        ["Lower respiratory infections", false, "That is a cause; air pollution and smoking are among its risk factors."],
      ] },
      { q: "Malnutrition is the 8th risk factor for deaths but the 1st for DALYs (slide 9). Why?", options: [
        ["It mainly kills young children, and each child death loses some 80 or more years of life", true, "YLL per death is the standard life expectancy at the age of death: 86.6 years at birth against about 15 at 75. On the chart malnutrition has about 100 DALYs per death, dietary risks about 23."],
        ["It causes more deaths in high-income countries", false, "Malnutrition is concentrated in low-income countries, and the ranking is about age at death, not location."],
        ["Its disability weight is 1", false, "Disability weights are below 1; the jump comes from years of life lost of children."],
        ["DALYs count only years lived with disability", false, "DALYs are YLL plus YLD, and here YLL dominates."],
      ] },
      { q: "In the GBD 2017 chart of slide 9, which risk factor causes the most deaths worldwide?", options: [
        ["Dietary risks, about 11 million deaths a year", true, "Mainly through cardiovascular disease: \"much more than COVID, and it happens every year\". High blood pressure follows closely."],
        ["Air pollution, about 5 million deaths a year", false, "Air pollution is 5th on this chart; video 3 quotes 6.5 million from another source, still below diet."],
        ["Tobacco, about 8 million deaths a year", false, "Tobacco is 3rd, after dietary risks and high blood pressure."],
        ["Malnutrition", false, "Malnutrition is 8th for deaths; it is 1st only for DALYs."],
      ] },
      { q: "Dietary risks cause about 254 million DALYs and about 10.9 million deaths (slide 9). How many DALYs is that per death?", options: [
        ["About 23", true, "$254 / 10.9 = 23$ DALYs per death, typical of deaths in older age (the standard life expectancy is 23.8 at 65)."],
        ["About 0.043", false, "That is deaths per DALY, the inverse ratio."],
        ["About 2,770", false, "That multiplies the two numbers; a ratio per death divides DALYs by deaths."],
        ["86.6", false, "86.6 is the standard life expectancy at birth; diet-related deaths happen much later in life."],
      ] },
      { q: "Diet causes about 254 million DALYs, high blood pressure 218 million and high body-mass index 148 million. How many DALYs do the three cause together?", options: [
        ["Fewer than 620 million, because the attributable burdens overlap", true, "A poor diet acts partly through blood pressure and body weight, and one death can be attributed to several risks. Causes add up to the total; risk factors do not."],
        ["Exactly 620 million", false, "That assumes the burdens are separate. Risk factors overlap, so their bars cannot be added."],
        ["254 million, the largest of the three", false, "The joint burden is at least as large as the largest one, but usually larger: the risks are not fully nested in one another."],
        ["More than 620 million, because of interactions", false, "Overlap makes the joint burden smaller than the sum, not larger."],
      ] },
    ],

    daly: [
      { q: "A person gets cancer at 72 and dies at 75. The standard life expectancy at 75 is 15.3 years and the disability weight 0.3. How many DALYs?", options: [
        ["16.2", true, "$\\YLL = 15.3$, $\\YLD = 0.3 \\times 3 = 0.9$, $\\DALY = 16.2$ (slide 6)."],
        ["15.3", false, "That is only the years of life lost; the three years of illness add $0.3 \\times 3 = 0.9$."],
        ["18.3", false, "That counts the three ill years fully. They are weighted by the disability weight 0.3."],
        ["0.9", false, "That is only the years lived with disability; the early death adds 15.3."],
      ] },
      { q: "200 people die at age 60, where the standard life expectancy is 28.3 years. How many years of life lost?", options: [
        ["5,660", true, "$\\YLL = N \\times L = 200 \\times 28.3 = 5\\,660$ years."],
        ["28.3", false, "That is the loss per death; multiply by the number of deaths."],
        ["12,000", false, "That multiplies by the age at death (60). YLL uses the remaining life expectancy at that age."],
        ["7.1", false, "That divides 200 by 28.3; the formula multiplies."],
      ] },
      { q: "500 people develop moderate Parkinson disease (disability weight 0.267) and live with it for 8 years on average. How many years lived with disability?", options: [
        ["1,068", true, "$\\YLD = I \\times \\mathit{DW} \\times L = 500 \\times 0.267 \\times 8 = 1\\,068$."],
        ["133.5", false, "That forgets the duration: $500 \\times 0.267$."],
        ["4,000", false, "That counts each ill year as a full year lost: $500 \\times 8$. The disability weight scales it down."],
        ["2.14", false, "That is the YLD of a single case ($0.267 \\times 8$); multiply by the 500 cases."],
      ] },
      { q: "In $\\YLD = I \\times \\mathit{DW} \\times L$ (slide 8), what is $L$?", options: [
        ["The average duration of the case until remission or death", true, "Slide 8 defines it so. The letter $L$ in YLL is something else: the standard life expectancy at the age of death."],
        ["The standard life expectancy at the age of onset", false, "That would mix up the two formulas; life expectancy belongs to YLL."],
        ["The standard life expectancy at the age of death", false, "That is the $L$ of $\\YLL = N \\times L$, not of YLD."],
        ["The national life expectancy at birth", false, "Neither formula uses the national life expectancy."],
      ] },
      { q: "In the GBD standard table the expected age at death rises from 86.6 at birth to 90.3 at age 75. Why?", options: [
        ["Someone who has reached 75 has already escaped the risks of younger ages, so the remaining years shrink by less than the age grows", true, "Remaining life expectancy falls from 86.6 to 15.3, but age rises by 75, so age plus remaining years goes up."],
        ["Old people are healthier than young people", false, "They are not; they are survivors, which is a different thing."],
        ["It is a typo on the slide", false, "It is a general property of life tables."],
        ["The table mixes US and standard data", false, "The column \"expected age at death\" is age plus the standard remaining life expectancy."],
      ] },
      { q: "Person A lives 10 years with a condition of weight 0.05 and recovers. Person B dies suddenly at 85 (standard life expectancy 8.2). Who loses more DALYs?", options: [
        ["Person B: 8.2 against 0.5", true, "A: $\\YLD = 0.05 \\times 10 = 0.5$. B: $\\YLL = 8.2$, no YLD."],
        ["Person A, because 10 years is longer than 8.2", false, "A's years are weighted by 0.05; only 0.5 healthy years are lost."],
        ["They are equal", false, "They are not: A loses 0.5 healthy years, B loses 8.2, sixteen times more."],
        ["They cannot be compared", false, "Comparing death and disability on one scale is exactly what the DALY is for."],
      ] },
    ],

    minutes: [
      { q: "About how many minutes is one micro-DALY (µDALY)?", options: [
        ["About 0.53 minutes", true, "$10^{-6} \\times 525\\,960 = 0.526$ min: \"a micro-DALY is about half a minute\" (video 3, slide 32: 0.52 min per µDALY)."],
        ["Exactly 1 minute", false, "The video says a micro-DALY is \"a minute of life gained or lost\" in round terms, but a year has about half a million minutes, so it is about half a minute."],
        ["525,960 minutes", false, "That is one whole DALY (a year of minutes), a million times more than a micro-DALY."],
        ["0.0014 minutes", false, "That divides by a million twice; one µDALY is $10^{-6}$ of 525,960 minutes."],
      ] },
      { q: "GBD gives a burden rate of 5,000 DALY per 100,000 persons per year. How many minutes of healthy life per person per day is that?", options: [
        ["72", true, "$5\\,000 / 100\\,000 = 0.05$ DALY per person per year $= 0.05$ days per person per day, times 1,440 = 72 min (teaching session, slide 18)."],
        ["0.05", false, "0.05 is the DALY per person per year, which equals 0.05 days per person per day; convert days to minutes."],
        ["0.2", false, "That divides by 365.25 a second time. Years per year are already days per day."],
        ["26,298", false, "That is the minutes per person per <em>year</em> ($0.05 \\times 525\\,960$); per day it is 72."],
      ] },
      { q: "A 75-year-old who eats 60 g of legumes a day has a relative risk of ischaemic heart disease of 0.89. What is the average risk reduction per gram per day?", options: [
        ["0.18% per g/pers/day", true, "$(1 - 0.89) / 60 = 0.11 / 60 = 0.0018$ (slide 6)."],
        ["11% per g/pers/day", false, "11% is the reduction for the full 60 g; divide by 60."],
        ["1.5% per g/pers/day", false, "That divides the relative risk itself (0.89) by 60; use the reduction $1 - \\mathit{RR}$."],
        ["0.89% per g/pers/day", false, "0.89 is the relative risk at 60 g, not a reduction per gram."],
      ] },
      { q: "Ischaemic heart disease in Denmark: 1,620 DALY/100,000/yr. Legumes reduce the risk by 0.26% per g per person per day. How many minutes are gained per gram of legumes?", options: [
        ["About 0.06", true, "$0.0026 \\times 0.0162 \\times 1\\,440 = 0.061$ min per g (teaching session, slide 7). 100 g: about 6 min."],
        ["About 23", false, "23 min per person per day is the burden of IHD; multiply by the 0.26% per gram."],
        ["About 4.2", false, "That takes 0.26 as a fraction instead of a percentage: $0.26 \\times 0.0162 \\times 1\\,440$."],
        ["About 0.00004", false, "That forgets the conversion of days to minutes (× 1,440)."],
      ] },
      { q: "Bulle et al. (2019, slide 38) put a damage of 0.01 DALY per person per year next to an axis in minutes per person per day. About how many minutes per day is it?", options: [
        ["About 14 to 15", true, "$0.01$ days per person per day $\\times 1\\,440 = 14.4$ min per day."],
        ["About 5,260", false, "That is the minutes per person per year ($0.01 \\times 525\\,960$)."],
        ["0.01", false, "That is the DALY per person per year (equal to days per day), not minutes."],
        ["About 1.4", false, "That is a factor 10 too small: $0.01 \\times 1\\,440 = 14.4$."],
      ] },
      { q: "In the course spreadsheet, how do you enter a health benefit of 2 minutes per serving?", options: [
        ["As −2 min lost per serving", true, "The column is \"min lost\"; a gain is a negative loss (\"a negative number of min lost is a benefit\")."],
        ["As +2 min lost per serving", false, "That would count the benefit as a damage."],
        ["As 2 / 525,960 DALY in the carbon column", false, "Health goes in the health column, in minutes, not in the carbon footprint."],
        ["It cannot be entered: the tool only counts damages", false, "The extra processes (biking gain, coffee benefit) exist precisely to enter benefits."],
      ] },
    ],

    "impact-pathway": [
      { q: "What is the intake fraction of an emission?", options: [
        ["The mass taken in by the whole population divided by the mass emitted", true, "Definition 5.14: kg taken in per kg emitted, a tiny dimensionless number for outdoor emissions."],
        ["The fraction of the emission that falls to the ground", false, "Deposition is part of fate; the intake fraction is about what ends up inside people."],
        ["The fraction of the population that is exposed", false, "It is a mass ratio, not a share of people."],
        ["The concentration in air divided by the emission rate", false, "That is a fate factor (concentration per emission); intake adds breathing and eating."],
      ] },
      { q: "1 kg of a pollutant is emitted. Its intake fraction is $2 \\times 10^{-5}$ and the damage per kg taken in is 100 DALY (illustrative values). How many minutes of healthy life are lost?", options: [
        ["About 1,050 minutes", true, "$1 \\times 2 \\times 10^{-5} \\times 100 = 2 \\times 10^{-3}$ DALY, times 525,960 = 1,052 min, about 17.5 hours."],
        ["0.002 minutes", false, "0.002 is the damage in DALY; convert with 525,960 min per DALY."],
        ["About 53 million minutes", false, "That forgets the intake fraction: only $2 \\times 10^{-5}$ of the kilogram is taken in."],
        ["About 105 minutes", false, "Check the powers of ten: $2 \\times 10^{-3} \\times 525\\,960 = 1\\,052$."],
      ] },
      { q: "Why does a kilogram of PM2.5 emitted at ground level in a city cause more damage than the same kilogram emitted in a remote area?", options: [
        ["Many more people breathe it: the intake fraction is much higher", true, "The effect per kg inhaled is similar; the number of people exposed differs by orders of magnitude."],
        ["Particles are chemically more toxic in cities", false, "The particles are the same; the exposure differs."],
        ["The effect factor is zero in remote areas", false, "People who do inhale it are harmed; there are just very few of them."],
        ["The severity of the diseases is higher in cities", false, "Severity (DALY per case) is the same; it is the intake that changes."],
      ] },
      { q: "$\\CF = \\mathit{iF} \\times \\mathit{EF} \\times \\mathit{SF}$. What is the unit of this characterisation factor?", options: [
        ["DALY per kg emitted", true, "iF (kg in per kg emitted) × EF (cases per kg in) × SF (DALY per case) = DALY per kg emitted."],
        ["DALY per kg taken in", false, "That is $\\mathit{EF} \\times \\mathit{SF}$ without the intake fraction."],
        ["kg taken in per kg emitted", false, "That is the intake fraction alone."],
        ["Cases per DALY", false, "The severity factor goes the other way: DALY per case."],
      ] },
      { q: "In the course tool, where are these characterisation factors?", options: [
        ["Inside the database: each process's \"min lost per unit\" already sums all emissions of its supply chain times their IMPACT World+ factors", true, "That is why the tool needs only process numbers and quantities per FU."],
        ["You enter one factor per emission in the \"Carbon &amp; health footprint\" sheet", false, "The tool works per process, not per emission."],
        ["They exist only for CO<sub>2</sub>", false, "IMPACT World+ covers particles, toxics, ozone and the other categories feeding human health."],
        ["In the functional unit", false, "The functional unit is the reference flow, not a characterisation factor."],
      ] },
      { q: "On slide 21 the four cars are compared in every IMPACT World+ category on a log scale. What does the lecturer conclude?", options: [
        ["The ranking of the scenarios is basically the same in nearly all categories; the exceptions are about a thousand times less important", true, "So the summed human health and ecosystem results tell a consistent story, and the details can be explored in a full LCA course."],
        ["Each category ranks the cars completely differently", false, "The ranking is mostly the same; only a few minor categories differ."],
        ["The electric car is the worst in every category", false, "It depends on the electricity, and the gasoline car usually ranks worst or near worst."],
        ["Only climate change shows any difference", false, "Toxicity, particulate matter, acidification and others also differ between cars."],
      ] },
    ],

    pm25: [
      { q: "Air pollution causes about 6.5 million deaths a year (slide 27). About how many per day?", options: [
        ["17,800", true, "$6.5 \\times 10^{6} / 365 = 17\\,800$: about 60 airliners of 300 passengers each, every day."],
        ["540,000", false, "That is about one month's worth (divided by 12)."],
        ["178", false, "Check the powers of ten: $6\\,500\\,000 / 365 = 17\\,808$."],
        ["6,500", false, "That divides by 1,000, not by the number of days in a year."],
      ] },
      { q: "The curve of slide 28 bends: steep at low concentrations, flat at high ones. Where does cutting PM2.5 by 10 µg/m<sup>3</sup> save more healthy life per person?", options: [
        ["In a fairly clean city such as New York", true, "Near 15 µg/m<sup>3</sup> the curve rises by about 0.6 min per day per µg/m<sup>3</sup>; near New Delhi by about 0.16, beyond it by less than 0.1."],
        ["In New Delhi", false, "Delhi has the larger total burden, but the marginal gain per microgram is about four times smaller there."],
        ["The same everywhere", false, "That would be a straight line; the curve is concave."],
        ["Next to an indoor wood stove", false, "At 250 µg/m<sup>3</sup> the curve is almost flat: 10 µg/m<sup>3</sup> less changes little."],
      ] },
      { q: "Living in New Delhi costs about 35 minutes of healthy life per day. How much is that per year?", options: [
        ["About 9 days", true, "$35 \\times 365.25 = 12\\,800$ min $= 12\\,800 / 1\\,440 = 8.9$ days."],
        ["35 days", false, "35 minutes a day are not 35 days a year; convert: $35 \\times 365 / 1\\,440$."],
        ["About 12,800 days", false, "12,800 is the number of minutes per year."],
        ["About 0.02 days", false, "That is one day's loss in days ($35 / 1\\,440$), not a year's."],
      ] },
      { q: "A medium candle costs about 3.5 minutes of healthy life per hour indoors (slide 29). You burn it 2 hours every evening. How much per day?", options: [
        ["7 minutes", true, "$2 \\times 3.5 = 7$ min per day, a fifth of what living in New Delhi costs."],
        ["1.75 minutes", false, "That divides by 2; two hours cost twice one hour."],
        ["34 minutes", false, "That uses the high end (17 min per hour) for a medium candle."],
        ["3.5 minutes", false, "That is for one hour only."],
      ] },
      { q: "At New Delhi levels the average harm is about 0.33 min per day per µg/m<sup>3</sup> and the marginal harm about 0.16. Which do you use for the damage of one extra emission in a life cycle assessment?", options: [
        ["The marginal one", true, "An extra emission raises today's concentration a little; its effect is the slope at the current level (Definition 5.17)."],
        ["The average one", false, "The average spreads the harm of all micrograms, including the first, most harmful ones; it overstates the effect of one more."],
        ["Neither: LCA ignores background concentrations", false, "Effect factors depend on the background concentration exactly because the curve is concave."],
        ["They are the same", false, "They differ by a factor of two here, because the curve bends."],
      ] },
      { q: "How much of the particles can the best available control technology remove from a stack (slide 52)?", options: [
        ["99 to 99.9%", true, "Filters are very effective; the open question on the slide is the cost, and who pays it."],
        ["About 50%", false, "Modern filters do much better than half."],
        ["About 10%", false, "Far too low for current technology."],
        ["100%, always", false, "The slide gives 99 to 99.9%: never quite all."],
      ] },
    ],

    mobility: [
      { q: "The lecturer's e-bike has a 3.5 kg battery and a lifetime of 20,000 km. How much battery per km goes into the inventory?", options: [
        ["$1.75 \\times 10^{-4}$ kg per km", true, "$3.5 / 20\\,000 = 0.000175$ kg/km (video 2)."],
        ["5,714 kg per km", false, "That divides the distance by the mass; it is mass per distance."],
        ["0.175 kg per km", false, "Check the powers of ten: $3.5 / 20\\,000$ is $1.75 \\times 10^{-4}$."],
        ["3.5 kg per km", false, "That is the battery per bike, not per km."],
      ] },
      { q: "The 18.5 kg e-bike is shipped 10,000 km and lasts 20,000 km. How many tonne-km of freight per km ridden?", options: [
        ["$9.25 \\times 10^{-3}$ t·km per km", true, "$10\\,000 \\times 18.5 / 1\\,000 / 20\\,000 = 0.00925$ (video 2: put the 1,000 kg per tonne in a cell)."],
        ["9.25 t·km per km", false, "That forgets the conversion from kg to tonnes (÷ 1,000)."],
        ["185 t·km per km", false, "That is $18.5 \\times 10$; divide by 1,000 kg per tonne and by the lifetime distance."],
        ["0.0185 t·km per km", false, "That is the bike's mass in tonnes; multiply by the 10,000 km shipped and divide by the 20,000 km ridden."],
      ] },
      { q: "In video 2 the e-bike's emissions cost 0.025 min per km and its exercise gains 1.333 min per km. What is its net health score?", options: [
        ["−1.31 min per km (a gain)", true, "$0.025 - 1.333 = -1.308$: \"you are gaining 1.3 minutes\"."],
        ["+1.36 min per km", false, "That adds the gain as a loss; the benefit has a minus sign."],
        ["−1.333 min per km", false, "That ignores the emissions of building and charging the e-bike."],
        ["+0.025 min per km", false, "That leaves out the physical activity benefit."],
      ] },
      { q: "The gasoline car costs 0.44 min of healthy life per km (video 2). You drive 5,000 km a year. How much healthy life is that?", options: [
        ["About 37 hours", true, "$0.44 \\times 5\\,000 = 2\\,200$ min $= 36.7$ h."],
        ["2,200 hours", false, "2,200 is the number of minutes."],
        ["About 0.6 hours", false, "Check: $2\\,200 / 60 = 36.7$."],
        ["About 3.7 hours", false, "A factor ten too small: 2,200 min is about 37 h."],
      ] },
      { q: "Teaching session, slide 34: how does the carbon footprint of an electric car charged with hard coal electricity compare with the gasoline car?", options: [
        ["Slightly higher: about 0.35 against 0.31 kg CO<sub>2</sub>-eq per pers-km", true, "Coal electricity plus battery manufacturing can make the electric car worse than gasoline for the climate."],
        ["Always much lower, because electric cars have no exhaust", false, "The emissions move to the power plant and the battery factory."],
        ["Zero, because electricity is clean", false, "Electricity is only as clean as the power plant; hard coal is the most carbon-intensive option on the slide."],
        ["Ten times lower", false, "Only wind or solar charging bring the electric car far below gasoline."],
      ] },
      { q: "For an electric car charged with wind power, which life cycle stage dominates the health score (slide 35)?", options: [
        ["Manufacturing and raw materials (battery, metals)", true, "About 0.067 of the 0.07 min per pers-km comes from manufacturing; charging with wind adds little."],
        ["Charging electricity", false, "Wind electricity contributes only a small part; with coal it would dominate."],
        ["Disposal", false, "Disposal is small and partly offset by recovered energy."],
        ["Tailpipe emissions", false, "An electric car has none; its use-phase impacts come from the electricity."],
      ] },
    ],

    "physical-activity": [
      { q: "Bicycling in general is 7.5 MET. What are its marginal MET and the weekly physical activity of 2 hours of cycling?", options: [
        ["6.5 mMET and 13 mMET-h", true, "mMET = MET − 1 (the energy above resting), and weekly activity = mMET × hours. The video speaks of 15 MET-h, which still includes the resting MET."],
        ["7.5 mMET and 15 mMET-h", false, "That keeps the resting metabolism; the marginal MET subtracts 1."],
        ["8.5 mMET and 17 mMET-h", false, "The resting MET is subtracted, not added."],
        ["6.5 mMET and 3.25 mMET-h", false, "Weekly activity multiplies by the hours; it does not divide."],
      ] },
      { q: "One hour of cycling (6.5 mMET) by a moderately active person (29.05 min per mMET-h). How much healthy life is gained?", options: [
        ["About 189 minutes", true, "$6.5 \\times 29.05 = 189$ min, about three hours of healthy life for one hour of cycling."],
        ["About 4.5 minutes", false, "That divides 29.05 by 6.5; multiply."],
        ["29 minutes", false, "That is the gain per mMET-hour; cycling gives 6.5 of them per hour."],
        ["About 1,890 minutes", false, "A factor ten too large: $6.5 \\times 29.05 = 188.8$."],
      ] },
      { q: "Driving a car is 2.5 MET at about 60 km/h. With 29.05 min per mMET-h (moderate activity), how much does the tool credit per km?", options: [
        ["About 0.73 min per km", true, "$(2.5 - 1) / 60 \\times 29.05 = 0.025 \\times 29.05 = 0.73$. With the population average (36.05) it is the 0.90 of the exercise."],
        ["About 1.21 min per km", false, "That uses the full 2.5 MET; the marginal MET is 1.5."],
        ["About 43.6 min per km", false, "That is the gain per hour of driving; per km divide by 60 km/h."],
        ["0.025 min per km", false, "0.025 is the marginal MET-hours per km; multiply by the minutes per mMET-h."],
      ] },
      { q: "Why is the gain per marginal MET-hour 77.5 min for an inactive person but only 16.9 min for a highly active one?", options: [
        ["The risk reductions flatten with weekly activity: the first MET-hours of the week lower disease risks most", true, "The relative risk curves (slide 26) and the cumulative benefit (slide 27) are steep at first and level off."],
        ["Inactive people are older", false, "The levels are defined by weekly activity, not by age."],
        ["Inactive people move faster", false, "Speed has nothing to do with the characterisation factor per MET-hour."],
        ["It is an error in the spreadsheet", false, "Diminishing returns are the expected shape of a dose-response curve for exercise."],
      ] },
      { q: "The tool credits a car driver with −0.90 min per km of physical activity. What is the point of the teaching question about this credit?", options: [
        ["The credit compares driving (2.5 MET) with lying still (1 MET); compared with ordinary home activities (about 3.3 MET) driving is no exercise, so the credit is an artefact of the reference", true, "Every car scenario gets the same credit, so it does not change the comparison between cars; it only shifts them all."],
        ["Driving is good exercise and should be encouraged", false, "2.5 MET is light activity; cooking or cleaning is more intense."],
        ["The credit should be much larger", false, "It is already generous, given the reference of 1 MET."],
        ["It shows that cars are healthier than bikes", false, "Bikes gain about 10 times more per km than the driving credit."],
      ] },
      { q: "A moderately active commuter cycles 20 km a week; the tool gives 9.33 min per km. About how much healthy life is gained per day?", options: [
        ["About 27 minutes", true, "$20 \\times 9.33 = 187$ min per week, divided by 7 = 27 min per day."],
        ["About 187 minutes", false, "That is per week, not per day."],
        ["About 1.3 minutes", false, "That divides 9.33 by 7 and forgets the 20 km."],
        ["9.33 minutes", false, "That is the gain per km; multiply by 20 km and divide the week by 7 days."],
      ] },
    ],

    exposome: [
      { q: "How does Wild (2012) define the exposome?", options: [
        ["Every exposure to which an individual is subjected from conception to death", true, "Slide 24: internal, specific external and general external exposures and their changes over time."],
        ["The set of genes a person inherits", false, "That is the genome; the exposome is its non-genetic complement."],
        ["The chemical exposures at the workplace", false, "Occupation is one part of the specific external exposures, not the whole exposome."],
        ["The outdoor air pollution in a city", false, "Air pollution is one exposure among many."],
      ] },
      { q: "In Wild's three categories, where does the gut microflora belong?", options: [
        ["Internal", true, "Internal exposures include metabolism, hormones, body shape, physical activity, gut microflora, inflammation, oxidative stress and ageing."],
        ["Specific external", false, "Specific external exposures are things like radiation, pollutants, diet, tobacco, occupation."],
        ["General external", false, "General external exposures are social and environmental conditions: education, income, stress, climate."],
        ["It is part of the genome", false, "The microflora is not inherited DNA; it changes with diet and life."],
      ] },
      { q: "Which exposure has the largest number on the screening slide (slide 39), in minutes per person per day?", options: [
        ["Worker exposure, up to 600 minutes lost per day in the worst sectors", true, "Occupational chemical exposure across 10,000 sectors can dwarf the other exposures for the workers concerned."],
        ["Outdoor and indoor PM2.5, 35 minutes lost", false, "Large, but an order of magnitude below the worst occupational exposures."],
        ["Chemicals in consumer products, 80 minutes lost", false, "Second largest loss on the slide, still far below 600."],
        ["Physical exercise, 70 minutes gained", false, "The largest gain, but the question asks for the largest number."],
      ] },
      { q: "A person's daily balance is a net gain of 34 minutes of healthy life. About how much is that per year?", options: [
        ["About 8.6 days", true, "$34 \\times 365.25 / 1\\,440 = 8.6$ days of healthy life per year."],
        ["34 days", false, "Minutes per day are not days per year; convert with 365.25 / 1,440."],
        ["About 12,400 days", false, "12,400 is the number of minutes in a year."],
        ["About 0.02 days", false, "That is one day's gain expressed in days."],
      ] },
      { q: "Which of these is a <em>synergy</em> between health and climate?", options: [
        ["Cycling instead of driving: lower carbon footprint and minutes of healthy life gained", true, "Both indicators improve at once. Diet shifts from meat to plants are another synergy (48 min per day, a third less dietary carbon)."],
        ["Charging an electric car with photovoltaics: lower carbon but ecosystem damage almost as high as gasoline", false, "That is a trade-off: one indicator improves while another does not."],
        ["An electric car on coal power: higher carbon footprint than gasoline", false, "That is worse for the climate, not a synergy."],
        ["Painting without a mask to save money", false, "That harms health and has nothing to do with the climate."],
      ] },
    ],

    products: [
      { q: "What is the product intake fraction (PiF)?", options: [
        ["The mass of a chemical taken in by people divided by the mass of the chemical in the product", true, "Definition 5.26: the near-field counterpart of the intake fraction of emissions."],
        ["The mass taken in divided by the mass emitted outdoors", false, "That is the ordinary intake fraction of an emission."],
        ["The fraction of the population that uses the product", false, "That is $f_{\\text{users}}$ on slide 31, a different number."],
        ["The mass of product per functional unit", false, "That is the inventory flow, not an intake fraction."],
      ] },
      { q: "A product used at 10 g per day contains 2% of a chemical. PiF = 0.1 and the damage per kg taken in is 2 DALY (illustrative values). About how many minutes per day of use?", options: [
        ["About 21 minutes", true, "Chemical used: $0.2$ g $= 2 \\times 10^{-4}$ kg; taken in: $2 \\times 10^{-5}$ kg; damage $4 \\times 10^{-5}$ DALY $\\times 525\\,960 = 21$ min."],
        ["About 210 minutes", false, "That forgets the product intake fraction: only 10% of the chemical is taken in."],
        ["About 2,100 minutes", false, "That uses 2 instead of 2% for the mass fraction and forgets PiF; check each factor."],
        ["$4 \\times 10^{-5}$ minutes", false, "$4 \\times 10^{-5}$ is the damage in DALY; convert to minutes."],
      ] },
      { q: "Why can a gram of a chemical used in a product weigh thousands of times more than a gram emitted from a chimney?", options: [
        ["Its intake fraction is much larger: it is used close to people (on the skin, in the room), not diluted in the environment", true, "Result 5.28: the ratio of damage per kg is $\\mathit{PiF} / \\mathit{iF}$, often $10^{2}$ to $10^{5}$."],
        ["Chemicals become more toxic indoors", false, "The toxicity per kg taken in is the same; the exposure differs."],
        ["Indoor air volumes are larger than outdoor air", false, "The opposite: small indoor volumes keep concentrations high."],
        ["Products contain only carcinogens", false, "The difference is exposure, not the type of chemical."],
      ] },
      { q: "Which products dominate the impacts on <em>freshwater ecosystems</em> in the household study of slide 31?", options: [
        ["Cleaning products", true, "They go down the drain into rivers; for user health, strippers, paints and some cosmetics dominate instead."],
        ["Paint strippers", false, "They matter most for the users' health, not for freshwater ecosystems."],
        ["Leave-on cosmetics", false, "Most of a lotion stays on or in the skin; little reaches rivers."],
        ["Toys", false, "Toys matter for children's mouthing exposure, not for freshwater ecotoxicity in this study."],
      ] },
      { q: "Slide 31 reports 20 to 1,500 minutes lost per user per day. What does \"per user per day\" mean?", options: [
        ["Per person who uses the product, on a day of use; a population average also needs the fraction of users and how often they use it", true, "The fractions of users $f_{\\text{users}}$ are printed above the bars: often a few per cent or less."],
        ["Per person in the whole population, every day", false, "Most people do not strip paint every day; the numbers apply to users on days of use."],
        ["Over a whole lifetime", false, "The unit is per day of use, not per lifetime."],
        ["Per kilogram of product", false, "The unit is per user and day; the per-kg factor is the characterisation factor."],
      ] },
    ],

    nutrition: [
      { q: "A hot dog contains 61 g of processed meat; the dietary risk factor is 0.86 µDALY per g and one µDALY is 0.52 min. How many minutes does the processed meat cost?", options: [
        ["About 27 minutes", true, "$61 \\times 0.86 \\times 0.52 = 27.3$ min (slide 32; teaching slide 10: 0.45 min per g × 61 g)."],
        ["About 52 minutes", false, "That is the damage in µDALY ($61 \\times 0.86 = 52.5$); convert with 0.52 min per µDALY."],
        ["About 0.45 minutes", false, "0.45 is per gram of processed meat; the hot dog has 61 g."],
        ["About 101 minutes", false, "That divides by 0.52 instead of multiplying."],
      ] },
      { q: "The processed meat of a hot dog costs 27 min, sodium 7 min and trans fat 3 min; calcium, fibre and PUFA give back about 1 min. What is the hot dog's HENI?", options: [
        ["About 36 minutes lost", true, "$27 + 7 + 3 - 1 = 36$ min, with an uncertainty range of about 20 to 45 min (video 3)."],
        ["27 minutes lost", false, "That is only the processed meat."],
        ["About 38 minutes lost", false, "That forgets the small gain from calcium, fibre and PUFA."],
        ["About 36 minutes gained", false, "The harmful components dominate: the hot dog is a loss."],
      ] },
      { q: "Where do the dietary risk factors of HENI come from?", options: [
        ["From GBD relative risks per gram of each food component, combined with the background burden of the diseases they affect", true, "The same method as the legume example of topic 04: risk change per gram times burden."],
        ["From the emissions of growing and processing the food", false, "Those are environmental impacts of production; HENI is the direct effect of eating."],
        ["From the calorie content of the food", false, "Calories are not a GBD dietary risk factor."],
        ["From the price of the food", false, "Prices play no role in HENI."],
      ] },
      { q: "What does the HENI paper find for replacing 10% of daily calories from beef and processed meat by fruits, vegetables, nuts, legumes and selected seafood?", options: [
        ["48 minutes of healthy life gained per person per day and a 33% smaller dietary carbon footprint", true, "A synergy between health and climate (slide 33, abstract of Stylianou et al. 2021)."],
        ["48 minutes lost per day", false, "Replacing processed meat by plant foods gains healthy life."],
        ["A gain in health but no change in carbon footprint", false, "Beef has a large carbon footprint; the substitution cuts the dietary footprint by a third."],
        ["33 minutes gained and a 48% smaller carbon footprint", false, "The two numbers are swapped."],
      ] },
      { q: "Across the 5,853 foods of the US diet, what range does HENI cover per serving?", options: [
        ["From about 74 minutes lost to 80 minutes gained", true, "As in the paper's abstract (slide 33)."],
        ["From 0 to 36 minutes lost", false, "Many foods gain healthy life, and some lose more than a hot dog."],
        ["From 1 to 5 minutes either way", false, "The range is much wider: a hot dog alone costs 36 minutes."],
        ["Up to 600 minutes lost", false, "600 min per day is the worst occupational exposure on slide 39, not a food."],
      ] },
    ],

    coffee: [
      { q: "Poole et al.: incident cancer has a relative risk of 0.82 at 3 to 4 cups a day (3.5 on average) against none. What is the risk reduction per cup per day?", options: [
        ["About 5.1%", true, "$(1 - 0.82) / 3.5 = 0.18 / 3.5 = 0.051$."],
        ["18%", false, "18% is the reduction for 3.5 cups; divide by 3.5."],
        ["About 23%", false, "That divides the relative risk itself by 3.5; use $1 - \\mathit{RR}$."],
        ["0.82%", false, "0.82 is the relative risk, not a reduction per cup."],
      ] },
      { q: "For cardiovascular disease, RR = 0.85 (0.80 to 0.90) and the Danish rate 3,900 (3,570 to 4,230) DALY/100,000. Which pair gives the <em>low</em> end of the slide's interval?", options: [
        ["RR = 0.90 with 3,570", true, "The smallest risk reduction comes from the highest RR, $(1 - 0.90)/3.5 = 2.9\\%$, and the smallest burden: $0.0286 \\times 51.4 = 1.47$ min per cup."],
        ["RR = 0.80 with 3,570", false, "RR = 0.80 gives the largest reduction (5.7% per cup), which belongs to the high end."],
        ["RR = 0.85 with 4,230", false, "That mixes the central RR with the high burden."],
        ["RR = 0.90 with 4,230", false, "4,230 is the high end of the burden; the low end combines both low values."],
      ] },
      { q: "If the Danish neoplasm rate were 5,000 DALY/100,000 (an illustrative value), how many minutes would a cup of coffee gain through cancer?", options: [
        ["About 3.7 minutes", true, "Burden $= 0.05 \\times 1\\,440 = 72$ min per person per day; $72 \\times 0.0514 = 3.7$ min per cup."],
        ["About 13 minutes", false, "That uses the 18% reduction of 3.5 cups for one cup."],
        ["About 0.05 minutes", false, "That forgets to convert the burden to minutes per day."],
        ["72 minutes", false, "72 min is the whole cancer burden per person per day; one cup removes 5.1% of it."],
      ] },
      { q: "What advice about coffee in pregnancy follows from slide 16?", options: [
        ["Limit or avoid it: high consumption was associated with low birth weight, preterm birth and pregnancy loss", true, "These harmful associations remained after adjusting for smoking, unlike the others."],
        ["Drink 3 to 4 cups a day as everyone else", false, "The beneficial associations do not apply in pregnancy, where harmful ones remain."],
        ["There is no evidence either way", false, "Poole et al. report odds ratios of 1.31 (birth weight) and 1.46 (pregnancy loss)."],
        ["Only decaffeinated coffee is a problem", false, "The study does not single out decaf; the associations concern high consumption."],
      ] },
      { q: "How do you enter the coffee's health benefit in the spreadsheet (teaching session, slide 21)?", options: [
        ["As a negative min lost per cup in the extra process \"Health benefit\" of \"Selected processes\", then select it in the use phase of \"Carbon &amp; health footprint\" with 1 cup per FU", true, "A benefit is a negative loss; selecting the process number brings it into the footprint and its graphs."],
        ["As a positive min lost per cup", false, "That would count the benefit as damage."],
        ["By subtracting it from the carbon footprint", false, "Health and carbon are separate indicators."],
        ["By editing the database values of the coffee beans", false, "The direct effect of drinking is a separate extra process, not a change to bean production."],
      ] },
      { q: "How does the health damage of <em>producing</em> a cup of coffee compare with the direct effect of drinking it?", options: [
        ["The direct effect, several minutes gained per cup, is much larger than the production damage", true, "As for the bike, the effect on the user dominates the supply chain's pollution; slide 23 asks you to check it in the expanded columns."],
        ["Production costs far more than drinking gains", false, "The coffee's life cycle pollution is small per cup compared with the minutes of the direct effect."],
        ["They are about equal", false, "They are not: the direct effect of drinking is clearly the larger one."],
        ["They cannot be compared because they are in different units", false, "Both are in minutes of healthy life per cup; that is the point of the common unit."],
      ] },
    ],

    disparities: [
      { q: "What is the consumption-based (induced) health damage of a region?", options: [
        ["All health damage caused anywhere in the world by that region's final consumption", true, "Definition 5.32: $D^{\\text{induced}}_c = \\sum_r D_{c \\to r}$, including damage in exporting countries."],
        ["The damage that happens inside the region's borders", false, "That is the received (or production-based) damage."],
        ["The damage suffered by the region's consumers only", false, "Induced damage is about who causes it, not who suffers it."],
        ["The emissions of the region's own factories", false, "Domestic production serves exports too; consumption-based accounting follows the final consumer."],
      ] },
      { q: "Slide 37 (Rupcic 2023): which regions receive the most climate-related health damage from heat and cold per capita?", options: [
        ["Sub-Saharan Africa and South Asia", true, "Up to about 200 min lost per capita per day on the chart, while North America, the largest inducer per capita, receives almost none."],
        ["North America", false, "North America induces the most per capita but receives the least."],
        ["Europe and Central Asia", false, "Europe is among the larger inducers and smaller receivers."],
        ["All regions equally", false, "The point of the slide is the disparity."],
      ] },
      { q: "What do the 46,000 deaths of the global trade slides refer to?", options: [
        ["Additional particulate-matter deaths in Asia induced by the consumption of goods and services elsewhere (the notes speak of the North American consumer)", true, "\"We are inducing 46,000 additional deaths in Asia only by consumption of goods and services.\""],
        ["Deaths in Europe caused by pollution blown over from Asia", false, "The deaths are in Asia, where the goods are produced."],
        ["Deaths from climate change", false, "These are particulate matter deaths."],
        ["Deaths caused by North American factories at home", false, "The point is the deaths induced abroad."],
      ] },
      { q: "On slide 51, how do the PM deaths that a North American consumer induces in Asia compare with those induced locally?", options: [
        ["They are about equal", true, "The notes: the impact induced locally (blue) is the same as the impact induced in Asia (red)."],
        ["Those in Asia are ten times smaller", false, "They are about the same size."],
        ["There are none in Asia", false, "Asia receives a large share through traded goods."],
        ["Those in Asia are ten times larger", false, "The notes say they are about equal for this consumer."],
      ] },
      { q: "Which two models does the global trade study combine?", options: [
        ["An environmentally extended multiregional economic trade model and a pollutant transport and impact model", true, "Trade links consumption to production and emissions; the pollutant model links emissions to intake and DALYs (slides 45 to 47)."],
        ["The GBD and the HENI", false, "Those are about disease burden and food, not trade."],
        ["The AHP and life cycle costing", false, "Those are decision-making and cost tools of other weeks."],
        ["A climate model only", false, "The PM study needs economic and pollutant models."],
      ] },
    ],
  };

  /* =====================================================================
     Formatting for slider outputs (plain text, no HTML)
     ===================================================================== */
  const SUP = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
  function plainSci(x, dig) {
    if (!isFinite(x) || x === 0) return "0";
    let e = Math.floor(Math.log10(Math.abs(x)));
    if (e >= -2 && e <= 4) return QM.fmt(x, 2, { plain: true });
    let m = x / Math.pow(10, e);
    if (Number(m.toFixed(dig == null ? 1 : dig)) >= 10) { m /= 10; e += 1; }
    return m.toFixed(dig == null ? 1 : dig) + " × 10" + String(e).split("").map((c) => SUP[c]).join("");
  }
  function massFmt(kg) {
    if (kg >= 1000) return QM.fmt(kg / 1000, 2, { plain: true }) + " t";
    if (kg >= 1) return QM.fmt(kg, 2, { plain: true }) + " kg";
    return QM.fmt(kg * 1000, 2, { plain: true }) + " g";
  }
  function timeFmt(min) {
    const a = Math.abs(min);
    if (a < 120) return fmt(min, 3) + " min";
    if (a < 48 * 60) return fmt(min / 60, 3) + " h";
    return fmt(min / MIN_PER_DAY, 3) + " days";
  }

  /* =====================================================================
     Labs
     ===================================================================== */

  /* --- 1. GBD: deaths against DALYs (slide 9) --- */
  function labGbd(el) {
    const { controls, view } = QM.lab(el, {
      title: "Rank the 19 risk factors: deaths against DALYs",
      hint: "Slide 54 asks you to rank the risk factors by global deaths before looking anything up. Switch the values off, make your ranking, then switch them on. Values are read off the GBD 2017 charts of slide 9 and rounded.",
    });
    el.classList.add("wide");
    const measure = QM.seg(controls, { label: "Rank by", options: [["deaths", "Deaths"], ["dalys", "DALYs"], ["ratio", "DALYs per death"]], value: "deaths" });
    const pick = QM.select(controls, { label: "Highlight a risk factor", options: GBD.map((r, i) => [String(i), r[0]]), value: "7" });
    const show = QM.toggle(controls, { label: "Show the values", value: true });
    const stats = QM.stats(view, [
      { key: "d", label: "Deaths per year" },
      { key: "D", label: "DALYs per year" },
      { key: "rk", label: "Rank by deaths / DALYs" },
      { key: "ratio", label: "DALYs per death" },
      { key: "age", label: "Age at death if all were YLL" },
    ]);
    const list = h("div");
    view.append(list);
    const v = verdictEl(view);
    const ratio = (r) => (r[1] > 0 ? r[2] / r[1] : Infinity);
    const NOTES = {
      0: "Dietary risks are 1st for deaths and 2nd for DALYs. About 23 DALYs per death is what a death at about 66 would cost: cardiovascular disease of middle and old age. With high blood pressure, high fasting plasma glucose and high body-mass index, much of the top of the list is about food.",
      4: "Air pollution is 5th for deaths here (about 4.9 million in GBD 2017; video 3 quotes 6.5 million from another source) and 7th for DALYs, with about 30 DALYs per death: mostly cardiovascular and respiratory deaths of adults, plus lower respiratory infections of children.",
      7: "Malnutrition is 8th for deaths but 1st for DALYs. About 100 DALYs per death is more than the 86.6 years a newborn could live: the deaths are of small children, and years lived with disability come on top.",
      10: "Unsafe water and sanitation: about 52 DALYs per death, because diarrhoea kills mainly young children.",
      11: "Low physical activity: 12th for deaths but only 16th for DALYs, about 18 DALYs per death: its deaths come late in life.",
      17: "Intimate partner violence causes few deaths but about 110 DALYs per death: most of its burden is years lived with disability.",
      18: "Childhood maltreatment has no visible deaths on the chart but about 5 million DALYs: all of them years lived with disability (mental disorders). Deaths alone would miss it completely.",
    };
    function render() {
      const m = measure.value, sel = +pick.value;
      const val = (r) => (m === "deaths" ? r[1] : m === "dalys" ? r[2] : ratio(r));
      const order = GBD.map((r, i) => i).sort((a, b) => val(GBD[b]) - val(GBD[a]));
      const finiteMax = Math.max.apply(null, GBD.map(val).filter((x) => isFinite(x)));
      const rows = order.map((i) => {
        const r = GBD[i], x = val(r);
        const text = !show.value ? "?" : m === "deaths" ? fmt(r[1], 2) + " M" : m === "dalys" ? fmt(r[2], 3) + " M" : isFinite(x) ? fmt(x, 2) + " yr" : "YLD only";
        return { label: r[0], value: isFinite(x) ? x : finiteMax * 1.08, color: i === sel ? "accent" : m === "ratio" ? "formal" : "tech", on: i === sel, text };
      });
      hbars(list, rows, { head: "<span>" + (m === "deaths" ? "Deaths per year (millions)" : m === "dalys" ? "DALYs per year (millions)" : "DALYs per death (years)") + "</span><span>GBD 2017, global, both sexes, all ages</span>" });
      const r = GBD[sel];
      if (!show.value) {
        ["d", "D", "rk", "ratio", "age"].forEach((k) => stats.set(k, "?"));
        say(v, "", "Values hidden. Rank the risk factors in your head (or on paper, as in the in-class activity), and guess the deaths of the first and the last. Then switch the values on.");
        return;
      }
      const rd = ranks(GBD.map((x) => x[1]))[sel], rD = ranks(GBD.map((x) => x[2]))[sel];
      const q = ratio(r);
      stats.set("d", r[1] > 0 ? fmt(r[1], 2) + " M" : "about 0");
      stats.set("D", fmt(r[2], 3) + " M");
      stats.set("rk", rd + " / " + rD, rD < rd ? "good" : rD > rd ? "warn" : "");
      stats.set("ratio", isFinite(q) ? fmt(q, 2) + " yr" : "no deaths");
      const age = isFinite(q) ? ageForL(q) : null;
      stats.set("age", !isFinite(q) ? "-" : age == null ? (q > LSTD[0] ? "below 0: YLD add" : "over 110") : "about " + Math.round(age));
      const generic = r[0] + " is " + rd + (rd === 1 ? "st" : rd === 2 ? "nd" : rd === 3 ? "rd" : "th") + " for deaths and " + rD + (rD === 1 ? "st" : rD === 2 ? "nd" : rD === 3 ? "rd" : "th") + " for DALYs, with about " + (isFinite(q) ? fmt(q, 2) : "infinitely many") + " DALYs per death. If every DALY were a year of life lost, that would mean deaths at about " + (age != null ? Math.round(age) : "-") + " (standard life table of slide 7); the younger the deaths and the more disability, the higher the ratio.";
      say(v, NOTES[sel] ? "good" : "", "<b>" + r[0] + ".</b> " + (NOTES[sel] || generic) + " Remember: the bars overlap, so they cannot be added up.");
    }
    measure.onchange = render;
    pick.onchange = render;
    show.onchange = render;
    render();
  }

  /* --- 2. DALY calculator (slides 6 to 8) --- */
  function labDaly(el) {
    const { controls, view } = QM.lab(el, {
      title: "A DALY calculator: years lost plus years lived with disability",
      hint: "Set the age at onset, the duration and the disability weight. With \"Dies at the end\" the years of life lost come from the GBD standard life table of slide 7. The chart draws the lifespan as on slide 6: blue for YLD, orange for YLL.",
    });
    el.classList.add("wide");
    const outcome = QM.seg(controls, { label: "Outcome", options: [["die", "Dies at the end"], ["recover", "Recovers"]], value: "die" });
    const onset = QM.slider(controls, { label: "Age at onset", min: 0, max: 100, step: 1, value: 72, fmt: (x) => x + " yr" });
    const dur = QM.slider(controls, { label: "Duration of the illness", min: 0, max: 20, step: 0.5, value: 3, fmt: (x) => x + " yr" });
    const preset = QM.select(controls, { label: "Health state (slide 8)", options: DW_PRESETS.map((d, i) => [String(i), d.name + " (" + d.w + ")"]), value: "0" });
    const dw = QM.slider(controls, { label: "Disability weight", min: 0, max: 1, step: 0.001, value: 0.3, fmt: (x) => x.toFixed(3) });
    const cases = QM.slider(controls, { label: "Number of cases", min: 1, max: 1000, step: 1, value: 1, fmt: (x) => QM.fixed(x) });
    const stats = QM.stats(view, [
      { key: "death", label: "Age at death" },
      { key: "L", label: "Standard life expectancy then" },
      { key: "yll", label: "YLL" },
      { key: "yld", label: "YLD" },
      { key: "daly", label: "DALY" },
    ]);
    const canvas = h("canvas", { class: "chart" });
    view.append(canvas);
    const v = verdictEl(view);
    let st = { a: 72, e: 75, w: 0.3, L: 15.3, die: true };
    const draw = QM.plot(canvas, () => {
      const pts = [[0, 1], [st.a, 1], [st.a, 1 - st.w], [st.e, 1 - st.w]];
      if (st.die) pts.push([st.e, 0], [st.e + st.L, 0]);
      else pts.push([st.e, 1], [Math.max(st.e + 5, 100), 1]);
      const bands = [];
      if (st.e > st.a) bands.push({ x0: st.a, x1: st.e, color: "lo", alpha: 0.25 });
      if (st.die) bands.push({ x0: st.e, x1: st.e + st.L, color: "hi", alpha: 0.22 });
      const xmax = Math.max(115, Math.ceil(st.e + (st.die ? st.L : 5) + 3));
      return {
        x: { min: 0, max: xmax, label: "Age (years)" },
        y: { min: 0, max: 1.05, label: "Health (1 = full)" },
        series: [{ points: pts, color: "tech", width: 2.4 }],
        bands,
        marks: st.die ? [{ x: st.e + st.L, label: "expected age at death " + fmt(st.e + st.L, 3), color: "muted" }] : [],
      };
    });
    function update() {
      const a = onset.value, d = dur.value, w = dw.value, n = cases.value, die = outcome.value === "die";
      const e = a + d, L = lstd(e);
      st = { a, e, w, L, die };
      const yll = die ? n * L : 0, yld = n * w * d, tot = yll + yld;
      stats.set("death", die ? fmt(e, 3) + " yr" : "recovers");
      stats.set("L", die ? fmt(L, 3) + " yr" : "-");
      stats.set("yll", fmt(yll, 3), yll > 0 ? "hi" : "");
      stats.set("yld", fmt(yld, 3), yld > 0 ? "lo" : "");
      stats.set("daly", fmt(tot, 3), "warn");
      const perCase = tot / n;
      const lecture = die && a === 72 && d === 3 && Math.abs(w - 0.3) < 1e-9;
      let msg = "Per case: " + (die ? "YLL = L<sub>std</sub>(" + fmt(e, 3) + ") = " + fmt(L, 3) + ", " : "no years of life lost, ") + "YLD = " + fmt(w, 3) + " × " + fmt(d, 3) + " = " + fmt(w * d, 3) + ", so <b>" + fmt(perCase, 3) + " DALY</b>" + (n > 1 ? " per case and " + fmt(tot, 4) + " for the " + QM.fixed(n) + " cases" : "") + ". ";
      if (lecture) msg += "This is the lecture's example of slide 6: 15.3 + 0.9 = 16.2. ";
      if (die && tot > 0) msg += "Years of life lost make up " + QM.pct(yll / tot) + " of the total: an early death weighs much more than a few years of illness. ";
      if (!die) msg += "Without death only the disability counts; a weight of " + fmt(w, 3) + " means each ill year costs " + fmt(w, 3) + " healthy years. ";
      msg += "In minutes: " + fmt(perCase * MIN_PER_YEAR, 3) + " per case.";
      say(v, lecture ? "good" : "", msg);
      draw();
    }
    preset.onchange = () => { dw.set(DW_PRESETS[+preset.value].w); update(); };
    [outcome, onset, dur, dw, cases].forEach((c) => (c.onchange = update));
    update();
  }

  /* --- 3. Emission to damage chain (topic 05) --- */
  const IF_PRESETS = { city: -4.4, rural: -5.4, remote: -7 }; // illustrative orders of magnitude (log10 of iF)
  function labChain(el) {
    const { controls, view } = QM.lab(el, {
      title: "From a kilogram emitted to minutes of healthy life",
      hint: "Primary PM2.5. The intake fractions of the three places are illustrative orders of magnitude, not course data. The damage per kg inhaled is derived from the course's PM2.5 curve (slide 28) at the concentration where people live, assuming 13 m³ of air breathed per person per day.",
    });
    el.classList.add("wide");
    const mass = QM.slider(controls, { label: "Mass emitted", min: -3, max: 6, step: 0.1, value: 0, map: (x) => Math.pow(10, x), unmap: (m) => Math.log10(m), fmt: massFmt });
    const place = QM.seg(controls, { label: "Where (sets the intake fraction)", options: [["city", "City"], ["rural", "Rural"], ["remote", "Remote"]], value: "city" });
    const ifS = QM.slider(controls, { label: "Intake fraction", min: -8, max: -3, step: 0.1, value: IF_PRESETS.city, map: (x) => Math.pow(10, x), unmap: (y) => Math.log10(y), fmt: (x) => plainSci(x) });
    const conc = QM.slider(controls, { label: "PM2.5 where people live (µg/m³)", min: 1, max: 300, step: 1, value: 15 });
    const mode = QM.seg(controls, { label: "Effect per microgram", options: [["marginal", "Marginal"], ["average", "Average"]], value: "marginal" });
    const chain = h("div", { class: "chain" });
    view.append(chain);
    const stats = QM.stats(view, [
      { key: "ef", label: "Damage per kg inhaled" },
      { key: "cf", label: "CF, DALY per kg emitted" },
      { key: "cfm", label: "CF, healthy life per kg emitted" },
    ]);
    const tbl = h("div", { class: "table-wrap" });
    view.append(tbl);
    const v = verdictEl(view);
    function efsf(c) {
      const slope = mode.value === "average" ? pmF(c) / c : pmSlope(c); // min per person per day per µg/m3
      return slope / (BREATHING * 1e-9) / MIN_PER_YEAR;                 // DALY per kg inhaled
    }
    function box(k, val, end) { return "<div class='chain-box" + (end ? " end" : "") + "'><div class='ck'>" + k + "</div><div class='cv'>" + val + "</div></div>"; }
    function update() {
      const m = mass.value, iF = ifS.value, c = conc.value;
      const ef = efsf(c), intake = m * iF, dal = intake * ef, minutes = dal * MIN_PER_YEAR, cf = iF * ef;
      chain.innerHTML = box("Emitted", massFmt(m)) + "<span class='chain-op'>× iF</span>" + box("Taken in", fmt(intake, 2) + " kg") + "<span class='chain-op'>× EF·SF</span>" + box("Damage", fmt(dal, 2) + " DALY") + "<span class='chain-op'>× 525,960</span>" + box("Healthy life lost", timeFmt(minutes), true);
      stats.set("ef", fmt(ef, 2) + " DALY/kg");
      stats.set("cf", fmt(cf, 2));
      stats.set("cfm", timeFmt(cf * MIN_PER_YEAR) + "/kg", "hi");
      let t = "<table class='dt compact'><thead><tr><th>Place (illustrative iF)</th><th>iF</th><th>CF (DALY/kg)</th><th>Healthy life per kg emitted</th></tr></thead><tbody>";
      [["city", "City, ground level"], ["rural", "Rural"], ["remote", "Remote"]].forEach(([k, name]) => {
        const f = Math.pow(10, IF_PRESETS[k]);
        t += "<tr" + (k === place.value ? " class='on'" : "") + "><td>" + name + "</td><td class='num'>" + fmt(f, 2) + "</td><td class='num'>" + fmt(f * ef, 2) + "</td><td class='num'>" + timeFmt(f * ef * MIN_PER_YEAR) + "</td></tr>";
      });
      tbl.innerHTML = t + "</tbody></table>";
      const sl = pmSlope(c), av = pmF(c) / c;
      say(v, "", "At " + c + " µg/m³ the curve of slide 28 rises by <b>" + fmt(sl, 2) + " min per person per day per µg/m³</b> (marginal; the average is " + fmt(av, 2) + "). One more µg/m³ means " + BREATHING + " µg more inhaled per person per day, so one kg inhaled costs " + fmt(sl, 2) + " / (" + BREATHING + " × 10<sup>−9</sup> × 525,960) = <b>" + fmt(efsf(c), 2) + " DALY</b>" + (mode.value === "average" ? " (here with the average rate)" : "") + ". Times the intake fraction gives the characterisation factor: " + fmt(cf, 2) + " DALY, or " + timeFmt(cf * MIN_PER_YEAR) + " of healthy life, per kg emitted. Moving the same emission from a city to a remote place divides the damage by " + fmt(Math.pow(10, IF_PRESETS.city - IF_PRESETS.remote), 2) + "; moving the population to cleaner air raises the marginal damage per kg, because the curve is steepest at low concentrations.");
    }
    place.onchange = () => { ifS.set(Math.pow(10, IF_PRESETS[place.value])); update(); };
    [mass, ifS, conc, mode].forEach((c) => (c.onchange = update));
    update();
  }

  /* --- 4. PM2.5 curve and indoor sources (slides 28 and 29) --- */
  function labPm(el) {
    const { controls, view } = QM.lab(el, {
      title: "PM2.5: minutes of healthy life lost per day where you live",
      hint: "The curve interpolates the points read off slide 28. Pick a place or slide the concentration, then add hours of an indoor candle (slide 29: 1 to 17 min per hour, 3.5 for a medium candle).",
    });
    el.classList.add("wide");
    const place = QM.seg(controls, { label: "Place", options: PM_PLACES.map((p) => [p.id, p.name]), value: "ny" });
    const conc = QM.slider(controls, { label: "Annual PM2.5 (µg/m³)", min: 0, max: 600, step: 1, value: 18 });
    const hrs = QM.slider(controls, { label: "Candle indoors (hours per day)", min: 0, max: 6, step: 0.25, value: 0 });
    const kind = QM.seg(controls, { label: "Candle", options: [["low", "Low (1)"], ["medium", "Medium (3.5)"], ["high", "Smoky (17)"]], value: "medium" });
    const stats = QM.stats(view, [
      { key: "out", label: "Outdoor, min per day" },
      { key: "marg", label: "Marginal, min/day per µg/m³" },
      { key: "avg", label: "Average, min/day per µg/m³" },
      { key: "in", label: "Indoor candle, min per day" },
      { key: "year", label: "Total per year" },
    ]);
    const canvas = h("canvas", { class: "chart" });
    view.append(canvas);
    const v = verdictEl(view);
    const curve = [];
    for (let c = 0; c <= 600; c += 3) curve.push([c, pmF(c)]);
    const draw = QM.plot(canvas, () => ({
      x: { min: 0, max: 600, label: "PM2.5 (µg/m³)" },
      y: { min: 0, max: 60, label: "min lost per person per day" },
      series: [{ points: curve, color: "hi", width: 2.2 }],
      dots: PM_PLACES.map((p) => ({ x: p.c, y: pmF(p.c), r: 3.5, color: "muted" })).concat([{ x: conc.value, y: pmF(conc.value), r: 6, color: "accent", label: fmt(pmF(conc.value), 3) + " min/day" }]),
    }));
    function update() {
      const c = conc.value, out = pmF(c), ind = hrs.value * CANDLE[kind.value], tot = out + ind;
      stats.set("out", fmt(out, 3), "hi");
      stats.set("marg", fmt(pmSlope(Math.max(c, 0.5)), 2));
      stats.set("avg", c > 0 ? fmt(out / c, 2) : "-");
      stats.set("in", fmt(ind, 3), ind > 0 ? "warn" : "");
      stats.set("year", fmt(daysPerYear(tot), 3) + " days", "bad");
      const near = PM_PLACES.find((p) => Math.abs(p.c - c) <= 2);
      say(v, "", (near ? "<b>" + near.name + ".</b> " : "") + "Living at " + c + " µg/m³ costs about <b>" + fmt(out, 3) + " min of healthy life per day</b>" + (ind > 0 ? ", and " + fmt(hrs.value, 3) + " h of a " + kind.value + " candle adds " + fmt(ind, 3) + " min" : "") + ": " + fmt(tot * 365.25, 3) + " min, or " + fmt(daysPerYear(tot), 3) + " days, per year. Here one more µg/m³ costs " + fmt(pmSlope(Math.max(c, 0.5)), 2) + " min per day; near New York it costs about 0.6, beyond New Delhi less than 0.1: the curve is concave, so the first micrograms do the most harm.");
      draw();
    }
    place.onchange = () => { conc.set(PM_PLACES.find((p) => p.id === place.value).c); update(); };
    [conc, hrs, kind].forEach((c) => (c.onchange = update));
    update();
  }

  /* --- 5. Mobility per km and per year (video 2, teaching slides 34 to 36) --- */
  function labMobility(el) {
    const { controls, view } = QM.lab(el, {
      title: "Gasoline, electric or bike: minutes of healthy life per km and per year",
      hint: "Per person-km results shown in the lectures: video 2 (2023 tool) or the teaching-session slides 34 to 36 (2025 tool). The 2025 activity benefit is computed from the \"Physical exercise data\" tab: marginal MET-hours per km × minutes per MET-hour for the traveller's activity level. The video's tool credits only the e-bike (1.333 min/km).",
    });
    el.classList.add("wide");
    const ds = QM.seg(controls, { label: "Data", options: [["v2025", "2025 slides"], ["v2023", "2023 video"]], value: "v2025" });
    const show = QM.seg(controls, { label: "Show", options: [["km", "Health per km"], ["year", "Health per year"], ["co2", "Carbon per km"]], value: "km" });
    const ex = QM.toggle(controls, { label: "Count the physical activity benefit", value: true });
    const lvl = QM.select(controls, { label: "Activity level of the traveller", options: PA_LEVEL_OPTIONS, value: "average" });
    const km = QM.slider(controls, { label: "Distance per year", min: 0, max: 20000, step: 500, value: 5000, fmt: (x) => QM.fixed(x) + " km" });
    const occ = QM.slider(controls, { label: "Persons per car", min: 1, max: 5, step: 1, value: 1 });
    const stats = QM.stats(view, [
      { key: "gas", label: "Gasoline car" },
      { key: "ev", label: "Electric car, EU mix" },
      { key: "ebike", label: "E-bike" },
      { key: "bike", label: "Conventional bike" },
    ]);
    const canvas = h("canvas", { class: "chart tall" });
    view.append(canvas);
    const tbl = h("div", { class: "table-wrap" });
    view.append(tbl);
    const v = verdictEl(view);
    function compute() {
      const set = MOB[ds.value], cf = paCF(lvl.value), n = occ.value;
      return set.modes.map((m) => {
        const k = m.car ? n : 1;
        let gain = 0;
        if (ex.value) gain = ds.value === "v2023" ? (m.gain || 0) : m.act ? paKm(m.act) * cf : 0;
        const em = m.hh / k;
        return { m, em, gain, net: em - gain, co2: m.co2 / k };
      });
    }
    const unit = () => (show.value === "km" ? "min lost per pers-km" : show.value === "year" ? "hours lost per year" : "kg CO2-eq per pers-km");
    const draw = QM.bars(canvas, () => {
      const rows = compute(), f = show.value === "year" ? km.value / 60 : 1;
      const bars = rows.map((r) => show.value === "co2"
        ? { label: r.m.short, value: r.co2, color: "tech" }
        : { label: r.m.short, parts: [{ value: r.em * f, color: "hi", label: "Emissions" }, { value: -r.gain * f, color: "ok", label: "Physical activity" }] });
      return { bars, y: { label: unit(), fmt: (x) => QM.fmt(x, 2, { plain: true }) }, legend: show.value !== "co2", marks: [] };
    });
    function update() {
      lvl.select.disabled = ds.value === "v2023" || !ex.value;
      const rows = compute(), kmy = km.value;
      const get = (id) => rows.find((r) => r.m.id === id);
      const val = (r) => !r ? "-" : show.value === "co2" ? fmt(r.co2, 2) + " kg" : show.value === "year" ? fmt(r.net * kmy / 60, 3) + " h" : fmt(r.net, 3) + " min";
      const tone = (r) => (!r ? "" : show.value === "co2" ? "" : r.net < 0 ? "good" : "bad");
      ["gas", "ebike", "bike"].forEach((id) => stats.set(id, val(get(id)), tone(get(id))));
      stats.set("ev", val(get("ev-eu")), tone(get("ev-eu")));
      let t = "<table class='dt compact'><thead><tr><th>Mode</th><th>Emissions (min/km)</th><th>Activity (min/km)</th><th>Net (min/km)</th><th>Net per year</th><th>Carbon (kg/km)</th></tr></thead><tbody>";
      rows.forEach((r) => {
        t += "<tr><td>" + r.m.name + "</td><td class='num pos'>" + fmt(r.em, 2) + "</td><td class='num neg'>" + (r.gain ? "−" + fmt(r.gain, 3) : "0") + "</td><td class='num " + (r.net < 0 ? "neg" : "pos") + "'>" + fmt(r.net, 3) + "</td><td class='num'>" + timeFmt(r.net * kmy) + "</td><td class='num'>" + fmt(r.co2, 2) + "</td></tr>";
      });
      tbl.innerHTML = t + "</tbody></table>";
      const g = get("gas"), b = get("bike") || get("ebike");
      let msg = "";
      if (show.value === "co2") {
        msg = "Carbon per person-km: " + rows.map((r) => r.m.short + " " + fmt(r.co2, 2)).join(", ") + ". " + (ds.value === "v2025" ? "As on slide 34, the electric car on hard coal is slightly worse than gasoline, wind and solar charging bring it far below, and the bikes are lowest. " : "As in video 2: the electric car on coal is no better than gasoline. ") + (occ.value > 1 ? "With " + occ.value + " persons per car every car value is divided by " + occ.value + ". " : "");
      } else {
        msg = "Over " + QM.fixed(kmy) + " km a year the gasoline car " + (g.net >= 0 ? "costs " : "nets a gain of ") + timeFmt(Math.abs(g.net * kmy)) + " and the " + b.m.name.toLowerCase() + " " + (b.net < 0 ? "gains " : "costs ") + timeFmt(Math.abs(b.net * kmy)) + " of healthy life. ";
        if (ds.value === "v2025" && ex.value && lvl.value === "average" && occ.value === 1) msg += "<b>Check:</b> these are the net values of slide 36: gasoline about −0.73, electric cars −0.72 to −0.83, e-bike −7.7, bike −11.6 min per pers-km. ";
        else if (ds.value === "v2023" && ex.value) msg += "<b>Check:</b> the video's e-bike nets 0.025 − 1.333 = −1.31 min per km, and the cars lose 0.10 to 0.52 min per km. ";
        else if (!ex.value) msg += "Emissions only (slide 35 for 2025): the cars lose 0.07 to 0.18 min per km in the 2025 data (0.10 to 0.52 in the video), the bikes 0.005 to 0.025. ";
        if (ex.value && ds.value === "v2025") msg += "The activity level matters: for an inactive person a km of cycling is worth " + fmt(paKm("bike") * paCF("inactive"), 3) + " min, for a highly active one " + fmt(paKm("bike") * paCF("high"), 3) + ". ";
        if (occ.value > 1) msg += "Sharing the car divides its emissions per person by " + occ.value + "; like the tool's 2-person bar, the lab keeps the driver's activity credit for every person-km, although only one person drives. ";
        msg += "The bike wins by minutes per km; the cars differ by tenths of a minute.";
      }
      say(v, "", msg);
      draw();
    }
    [ds, show, ex, lvl, km, occ].forEach((c) => (c.onchange = update));
    update();
  }

  /* --- 6. Carbon against health and other indicators (slides 34 to 38) --- */
  function labTradeoff(el) {
    const { controls, view } = QM.lab(el, {
      title: "Carbon against health: synergies and trade-offs",
      hint: "Each dot is a transport mode of the teaching session (2025 tool, values read off slides 34 to 38, per person-km). The x axis is the carbon footprint; choose the second indicator. Ranks that agree mean a synergy; dots that swap order are trade-offs.",
    });
    el.classList.add("wide");
    const metric = QM.seg(controls, { label: "Second indicator", options: [["hh", "Health, emissions"], ["net", "Health with activity"], ["eco", "Ecosystems"], ["mj", "Energy"]], value: "hh" });
    const two = QM.toggle(controls, { label: "Include the electric car with 2 persons", value: true });
    const stats = QM.stats(view, [
      { key: "sp", label: "Rank correlation (Spearman)" },
      { key: "pe", label: "Linear correlation (Pearson)" },
      { key: "sw", label: "Pairs in opposite order" },
    ]);
    const canvas = h("canvas", { class: "chart tall" });
    view.append(canvas);
    const v = verdictEl(view);
    const UNITS = { hh: "min lost per pers-km", net: "min lost per pers-km (with activity)", eco: "PDF·m²·yr per pers-km", mj: "MJ per pers-km" };
    function points() {
      const cf = PA_AVG_CF;
      const pts = MOB.v2025.modes.map((m) => ({ name: m.short, x: m.co2, y: metric.value === "net" ? m.hh - (m.act ? paKm(m.act) * cf : 0) : m[metric.value] }));
      if (two.value) pts.push({ name: EV2.short, x: EV2.co2, y: metric.value === "net" ? EV2.hh - paKm("drive") * cf : EV2[metric.value] });
      return pts;
    }
    const draw = QM.plot(canvas, () => {
      const pts = points();
      const ys = pts.map((p) => p.y);
      const ylo = Math.min(0, Math.min.apply(null, ys)), yhi = Math.max.apply(null, ys);
      return {
        x: { min: 0, max: 0.38, label: "Carbon footprint (kg CO2-eq per pers-km)" },
        y: { min: ylo - (yhi - ylo) * 0.05, max: yhi + (yhi - ylo) * 0.12, label: UNITS[metric.value] },
        series: [],
        marks: ylo < 0 ? [{ y: 0, color: "muted" }] : [],
        dots: pts.map((p) => ({ x: p.x, y: p.y, label: p.name, color: p.name.indexOf("ike") >= 0 ? "ok" : p.name === "Gasoline" ? "hi" : "tech", r: 5 })),
      };
    });
    function update() {
      const pts = points(), xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
      const sp = pearson(ranks(xs), ranks(ys)), pe = pearson(xs, ys);
      const swaps = [];
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const dx = xs[i] - xs[j], dy = ys[i] - ys[j];
        if (dx * dy < 0 && Math.abs(dx) > 0.004) swaps.push(pts[i].name + " / " + pts[j].name);
      }
      stats.set("sp", fmt(sp, 2), sp > 0.8 ? "good" : sp > 0.4 ? "warn" : "bad");
      stats.set("pe", fmt(pe, 2));
      stats.set("sw", String(swaps.length), swaps.length ? "warn" : "good");
      const notes = {
        hh: "Carbon and health from emissions rank the modes similarly: lower carbon goes with lower health damage, a synergy. The differences are in the details: the gasoline car's health score is low for its carbon (its manufacturing is light), while electric cars carry the battery and metals.",
        net: "With the activity benefit the bikes drop far below everything else: the health axis is now dominated by exercise, not by emissions, and the car scores cluster near −0.8 because every car gets the same driving credit.",
        eco: "Ecosystem quality is where the trade-offs are: charging with photovoltaics lowers carbon but scores almost as badly as gasoline on ecosystems (slide 37), while wind stays low on both.",
        mj: "Fossil and nuclear energy follows carbon for the gasoline car (oil) but not for electric cars on the EU mix, which includes nuclear power: energy and carbon are not the same thing.",
      };
      say(v, swaps.length ? "warn" : "good", "<b>Spearman " + fmt(sp, 2) + ".</b> " + notes[metric.value] + (swaps.length ? " Pairs in opposite order: " + swaps.slice(0, 4).join("; ") + (swaps.length > 4 ? "; ..." : "") + "." : ""));
      draw();
    }
    metric.onchange = update;
    two.onchange = update;
    update();
  }

  /* --- 7. Physical activity calculator ("Physical exercise data" tab) --- */
  function labActivity(el) {
    const { controls, view } = QM.lab(el, {
      title: "Physical activity: minutes of healthy life gained",
      hint: "Per hour of an activity: (MET − 1) × hours × minutes per mMET-hour. Per km of transport: mMET-hours per km × km × minutes per mMET-hour. The minutes per mMET-hour depend on how active the person already is (\"Physical exercise data\" tab).",
    });
    el.classList.add("wide");
    const mode = QM.seg(controls, { label: "Count", options: [["hour", "Per hour"], ["km", "Per km"]], value: "km" });
    const act = QM.select(controls, { label: "Activity (MET, 2011 Compendium)", options: ACTIVITIES.map((a, i) => [String(i), a[0] + " (" + a[1] + ")"]), value: "0" });
    const tr = QM.select(controls, { label: "Transport mode", options: PA_KM.map((m) => [m.id, m.name]), value: "bike" });
    const hrs = QM.slider(controls, { label: "Hours per week", min: 0, max: 20, step: 0.5, value: 3 });
    const kms = QM.slider(controls, { label: "Km per week", min: 0, max: 300, step: 5, value: 20 });
    const lvl = QM.select(controls, { label: "Activity level", options: PA_LEVEL_OPTIONS, value: "moderate" });
    const stats = QM.stats(view, [
      { key: "mm", label: "mMET-h per unit" },
      { key: "pa", label: "mMET-h per week" },
      { key: "wk", label: "Gained per week" },
      { key: "day", label: "Gained per day" },
      { key: "yr", label: "Gained per year" },
    ]);
    const canvas = h("canvas", { class: "chart short" });
    view.append(canvas);
    const v = verdictEl(view);
    function pa() {
      if (mode.value === "hour") { const met = ACTIVITIES[+act.value][1]; return { unit: met - 1, week: (met - 1) * hrs.value }; }
      const mh = paKm(tr.value);
      return { unit: mh, week: mh * kms.value };
    }
    const draw = QM.bars(canvas, () => {
      const w = pa().week;
      const bars = PA_LEVELS.map((l) => ({ label: l.short, value: w * l.cf, color: l.id === lvl.value ? "accent" : "tech" }));
      bars.push({ label: "Average", value: w * PA_AVG_CF, color: lvl.value === "average" ? "accent" : "formal" });
      return { bars, y: { label: "min gained per week", min: 0, fmt: (x) => QM.fmt(x, 3, { plain: true }) } };
    });
    function update() {
      const isH = mode.value === "hour";
      act.wrap.style.display = isH ? "" : "none";
      hrs.wrap.style.display = isH ? "" : "none";
      tr.wrap.style.display = isH ? "none" : "";
      kms.wrap.style.display = isH ? "none" : "";
      const p = pa(), cf = paCF(lvl.value), wk = p.week * cf;
      stats.set("mm", isH ? fmt(p.unit, 2) + " per h" : fmt(p.unit, 3) + " per km");
      stats.set("pa", fmt(p.week, 3));
      stats.set("wk", timeFmt(wk), "good");
      stats.set("day", fmt(wk / 7, 3) + " min", "good");
      stats.set("yr", fmt(wk * 52.18 / 60, 3) + " h", "good");
      const per = isH ? fmt(p.unit * cf, 3) + " min per hour" : fmt(p.unit * cf, 3) + " min per km";
      let msg = (isH ? ACTIVITIES[+act.value][0] + ": " + ACTIVITIES[+act.value][1] + " MET, so " + fmt(p.unit, 2) + " mMET; " : PA_KM.find((m) => m.id === tr.value).name + ": " + fmt(p.unit, 3) + " mMET-h per km; ") + "at " + fmt(cf, 3) + " min per mMET-h that is <b>" + per + "</b>. ";
      if (!isH && tr.value === "bike" && (lvl.value === "moderate" || lvl.value === "average")) msg += "This is the value the exercise enters for the bike (" + (lvl.value === "moderate" ? "9.33 for moderate activity" : "11.57 for the population average") + "), with a minus sign. ";
      if (!isH && tr.value === "drive") msg += "This is the driving credit of the tool (0.90 with the population average): driving is compared with lying still at 1 MET, which is why the teaching session questions it. ";
      msg += "The bars show the same week for each activity level: an inactive person gains " + fmt(paCF("inactive") / paCF("high"), 2) + " times more per MET-hour than a highly active one, because the benefit curve flattens.";
      say(v, "good", msg);
      draw();
    }
    [mode, act, tr, hrs, kms, lvl].forEach((c) => (c.onchange = update));
    update();
  }

  /* --- 8. The exposome ledger (slides 28, 29, 31, 32, 39; teaching slides 7 and 19) --- */
  function labExposome(el) {
    const { controls, view } = QM.lab(el, {
      title: "Your exposome in minutes per day",
      hint: "A screening-level daily balance built from the lectures' numbers: PM2.5 curve (slide 28), candle 3.5 min/h (slide 29), hot dog 36 min (slide 32), nuts 25 min per daily serving (video 3), coffee 2.4 min per cup for cardiovascular disease only (teaching slide 19), cycling 9.33 min/km (moderate activity), painting without a mask about 1,000 min per day of painting (video 3). Losses to the right, gains to the left.",
    });
    el.classList.add("wide");
    const g1 = QM.group(controls, "Air");
    const pm = QM.slider(g1, { label: "PM2.5 where you live (µg/m³)", min: 0, max: 300, step: 1, value: 18 });
    const cand = QM.slider(g1, { label: "Candle indoors (h per day)", min: 0, max: 4, step: 0.5, value: 0 });
    const g2 = QM.group(controls, "Food and drink");
    const dogs = QM.slider(g2, { label: "Hot dogs per week", min: 0, max: 14, step: 1, value: 2 });
    const nuts = QM.slider(g2, { label: "Servings of nuts per day", min: 0, max: 2, step: 0.5, value: 0 });
    const cups = QM.slider(g2, { label: "Cups of coffee per day", min: 0, max: 4, step: 1, value: 2 });
    const g3 = QM.group(controls, "Activity and products");
    const bike = QM.slider(g3, { label: "Cycling (km per week)", min: 0, max: 200, step: 5, value: 0 });
    const paint = QM.slider(g3, { label: "Days of painting without a mask per year", min: 0, max: 10, step: 1, value: 0 });
    const stats = QM.stats(view, [
      { key: "lost", label: "Lost per day" },
      { key: "gain", label: "Gained per day" },
      { key: "net", label: "Net per day" },
      { key: "yr", label: "Net per year" },
    ]);
    const list = h("div");
    view.append(list);
    const v = verdictEl(view);
    function update() {
      const cvdCup = perCup(CVD.rr) * burden(CVD.R); // 2.4 min per cup (slide 19)
      const items = [
        { label: "Outdoor PM2.5", value: pmF(pm.value) },
        { label: "Candle indoors", value: cand.value * CANDLE.medium },
        { label: "Hot dogs", value: dogs.value * HOTDOG / 7 },
        { label: "Painting without a mask", value: paint.value * 1000 / 365.25 },
        { label: "Nuts", value: -nuts.value * NUTS },
        { label: "Coffee (cardiovascular only)", value: -cups.value * cvdCup },
        { label: "Cycling", value: -bike.value * paKm("bike") * paCF("moderate") / 7 },
      ];
      const lost = items.filter((i) => i.value > 0).reduce((s, i) => s + i.value, 0);
      const gain = -items.filter((i) => i.value < 0).reduce((s, i) => s + i.value, 0);
      const net = lost - gain;
      hbars(list, items.map((i) => ({ label: i.label, value: i.value, text: (i.value < 0 ? "+" + fmt(-i.value, 3) : i.value > 0 ? "−" + fmt(i.value, 3) : "0") + " min" })), { head: "<span>← gained</span><span>min of healthy life per day</span><span>lost →</span>" });
      stats.set("lost", fmt(lost, 3) + " min", "bad");
      stats.set("gain", fmt(gain, 3) + " min", "good");
      stats.set("net", (net > 0 ? fmt(net, 3) + " min lost" : fmt(-net, 3) + " min gained"), net > 0 ? "bad" : "good");
      stats.set("yr", fmt(Math.abs(daysPerYear(net)), 3) + " days " + (net > 0 ? "lost" : "gained"), net > 0 ? "bad" : "good");
      const big = items.slice().sort((a, b) => Math.abs(b.value) - Math.abs(a.value))[0];
      say(v, net > 0 ? "bad" : "good", "Net balance: <b>" + (net > 0 ? fmt(net, 3) + " min lost" : fmt(-net, 3) + " min gained") + " per day</b>, about " + fmt(Math.abs(daysPerYear(net)), 3) + " days of healthy life per year. The largest item is " + big.label.toLowerCase() + " (" + fmt(Math.abs(big.value), 3) + " min per day). Everyday choices of the same order of magnitude, tens of minutes, add up; slide 39 puts the screening values at 35 min lost for PM2.5, 80 for products, 40 lost or 25 gained for food and 70 gained for exercise. Adding them ignores interactions: a first approximation.");
    }
    [pm, cand, dogs, nuts, cups, bike, paint].forEach((c) => (c.onchange = update));
    update();
  }

  /* --- 9. Product intake fraction (topic 10), illustrative values --- */
  const PRODUCTS = {
    lotion: { name: "Leave-on body lotion (skin)", g: 5, pif: 0.5 },
    shampoo: { name: "Rinse-off shampoo (skin)", g: 10, pif: 0.005 },
    paint: { name: "Interior paint, a day of painting (air)", g: 1000, pif: 0.05 },
    spray: { name: "Cleaning spray (air)", g: 20, pif: 0.02 },
  };
  const IF_OUTDOOR = 1e-5; // illustrative intake fraction of an outdoor emission
  function labPif(el) {
    const { controls, view } = QM.lab(el, {
      title: "Near field against far field: the product intake fraction",
      hint: "All presets are illustrative values, not course data: they show orders of magnitude. Damage per day = product used × mass fraction × PiF × damage per kg taken in. The comparison emits the same mass of chemical outdoors with an intake fraction of 10⁻⁵.",
    });
    el.classList.add("wide");
    const prod = QM.seg(controls, { label: "Product", options: [["lotion", "Lotion"], ["shampoo", "Shampoo"], ["paint", "Paint"], ["spray", "Spray"]], value: "lotion" });
    const use = QM.slider(controls, { label: "Product used per day", min: -1, max: 3.5, step: 0.05, value: Math.log10(5), map: (x) => Math.pow(10, x), unmap: (g) => Math.log10(g), fmt: (g) => QM.fmt(g, 2, { plain: true }) + " g" });
    const frac = QM.slider(controls, { label: "Mass fraction of the chemical (%)", min: 0.1, max: 10, step: 0.1, value: 1 });
    const pif = QM.slider(controls, { label: "Product intake fraction", min: -5, max: 0, step: 0.1, value: Math.log10(0.5), map: (x) => Math.pow(10, x), unmap: (y) => Math.log10(y), fmt: (x) => plainSci(x, 1) });
    const tox = QM.slider(controls, { label: "Damage per kg taken in (DALY)", min: -2, max: 2, step: 0.1, value: Math.log10(5), map: (x) => Math.pow(10, x), unmap: (y) => Math.log10(y), fmt: (x) => QM.fmt(x, 2, { plain: true }) });
    const chain = h("div", { class: "chain" });
    view.append(chain);
    const stats = QM.stats(view, [
      { key: "near", label: "Near field, per day of use" },
      { key: "far", label: "Same mass emitted outdoors" },
      { key: "ratio", label: "Ratio PiF / iF" },
      { key: "cf", label: "CF, DALY per kg in product" },
    ]);
    const v = verdictEl(view);
    function box(k, val, end) { return "<div class='chain-box" + (end ? " end" : "") + "'><div class='ck'>" + k + "</div><div class='cv'>" + val + "</div></div>"; }
    function update() {
      const chemKg = use.value / 1000 * frac.value / 100;
      const intake = chemKg * pif.value, dal = intake * tox.value, minutes = dal * MIN_PER_YEAR;
      const far = chemKg * IF_OUTDOOR * tox.value * MIN_PER_YEAR;
      chain.innerHTML = box("Chemical used", fmt(chemKg * 1e6, 3) + " mg") + "<span class='chain-op'>× PiF</span>" + box("Taken in", fmt(intake * 1e6, 3) + " mg") + "<span class='chain-op'>× EF·SF</span>" + box("Damage", fmt(dal, 2) + " DALY") + "<span class='chain-op'>× 525,960</span>" + box("Per day of use", timeFmt(minutes), true);
      stats.set("near", timeFmt(minutes), "bad");
      stats.set("far", timeFmt(far));
      stats.set("ratio", fmt(pif.value / IF_OUTDOOR, 2), "warn");
      stats.set("cf", fmt(pif.value * tox.value, 2));
      say(v, "", "<b>" + PRODUCTS[prod.value].name + ".</b> " + fmt(chemKg * 1e6, 3) + " mg of the chemical per day, of which a fraction " + plainSci(pif.value, 1) + " is taken in: " + timeFmt(minutes) + " of healthy life per day of use. Emitted from a chimney, the same mass would cost " + timeFmt(far) + ": the near field weighs " + fmt(pif.value / IF_OUTDOOR, 2) + " times more, only because of where the chemical meets people. Slide 31 finds 20 to 1,500 min per user per day for real household products; the lecture's advice: gloves and a real vapour mask when painting, and nothing on the skin you would not drink.");
    }
    prod.onchange = () => { const p = PRODUCTS[prod.value]; use.set(p.g); pif.set(p.pif); update(); };
    [use, frac, pif, tox].forEach((c) => (c.onchange = update));
    update();
  }

  /* --- 10. Coffee: minutes per cup from relative risks (teaching slides 16 to 20) --- */
  function labCoffee(el) {
    const { controls, view } = QM.lab(el, {
      title: "Minutes gained per cup of coffee",
      hint: "Cardiovascular disease uses the slides' values (RR 0.85, 0.80 to 0.90; 3,900 DALY/100,000, 3,570 to 4,230). For cancer (RR 0.82, 0.74 to 0.89) set the Danish neoplasm rate you look up in GBD Compare; the default of 6,000 is an illustrative value.",
    });
    el.classList.add("wide");
    const Rc = QM.slider(controls, { label: "Neoplasm rate (DALY per 100,000 per year)", min: 1000, max: 12000, step: 100, value: 6000, fmt: (x) => QM.fixed(x) });
    const cups = QM.slider(controls, { label: "Cups per day", min: 0, max: 4, step: 0.5, value: 2 });
    const preg = QM.toggle(controls, { label: "Pregnant", value: false });
    const stats = QM.stats(view, [
      { key: "cvd", label: "CVD, min per cup" },
      { key: "can", label: "Cancer, min per cup" },
      { key: "tot", label: "Total per cup" },
      { key: "day", label: "Per day" },
      { key: "yr", label: "Per year" },
    ]);
    const tbl = h("div", { class: "table-wrap" });
    view.append(tbl);
    const canvas = h("canvas", { class: "chart short" });
    view.append(canvas);
    const v = verdictEl(view);
    let tot = 0;
    const draw = QM.bars(canvas, () => ({
      bars: [
        { label: "Coffee (1 cup)", value: tot, color: "ok" },
        { label: "Legumes 100 g", value: LEGUME_PER_G * 100, color: "ok" },
        { label: "Nuts (1 serving)", value: NUTS, color: "ok" },
        { label: "Hot dog", value: -HOTDOG, color: "bad" },
      ],
      y: { label: "min gained per serving", fmt: (x) => QM.fmt(x, 2, { plain: true }) },
    }));
    function update() {
      const cvd = [perCup(CVD.rrHi) * burden(CVD.RLo), perCup(CVD.rr) * burden(CVD.R), perCup(CVD.rrLo) * burden(CVD.RHi)];
      const bc = burden(Rc.value);
      const can = [perCup(CANCER.rrHi) * bc, perCup(CANCER.rr) * bc, perCup(CANCER.rrLo) * bc];
      tot = cvd[1] + can[1];
      const day = tot * cups.value;
      stats.set("cvd", fmt(cvd[1], 3), "good");
      stats.set("can", fmt(can[1], 3), "good");
      stats.set("tot", fmt(tot, 3) + " min", "good");
      stats.set("day", fmt(day, 3) + " min", preg.value ? "warn" : "good");
      stats.set("yr", fmt(day * 365.25 / 60, 3) + " h", preg.value ? "warn" : "good");
      tbl.innerHTML = "<table class='dt compact'><thead><tr><th>Outcome</th><th>Risk reduction per cup</th><th>Burden (min/pers/day)</th><th>Low-low</th><th>Central</th><th>High-high</th></tr></thead><tbody>" +
        "<tr><td>Cardiovascular disease</td><td class='num'>" + QM.pct(perCup(CVD.rr), 1) + " (" + QM.pct(perCup(CVD.rrHi), 1) + " to " + QM.pct(perCup(CVD.rrLo), 1) + ")</td><td class='num'>" + fmt(burden(CVD.R), 3) + " (" + fmt(burden(CVD.RLo), 3) + " to " + fmt(burden(CVD.RHi), 3) + ")</td><td class='num'>" + fmt(cvd[0], 3) + "</td><td class='num'><b>" + fmt(cvd[1], 3) + "</b></td><td class='num'>" + fmt(cvd[2], 3) + "</td></tr>" +
        "<tr><td>Cancer</td><td class='num'>" + QM.pct(perCup(CANCER.rr), 1) + " (" + QM.pct(perCup(CANCER.rrHi), 1) + " to " + QM.pct(perCup(CANCER.rrLo), 1) + ")</td><td class='num'>" + fmt(bc, 3) + "</td><td class='num'>" + fmt(can[0], 3) + "</td><td class='num'><b>" + fmt(can[1], 3) + "</b></td><td class='num'>" + fmt(can[2], 3) + "</td></tr>" +
        "<tr><td><b>Sum</b></td><td></td><td></td><td class='num'>" + fmt(cvd[0] + can[0], 3) + "</td><td class='num'><b>" + fmt(tot, 3) + "</b></td><td class='num'>" + fmt(cvd[2] + can[2], 3) + "</td></tr></tbody></table>";
      let msg = "Cardiovascular disease: (1 − 0.85) / 3.5 = 4.3% per cup × 56.2 min per person per day = <b>" + fmt(cvd[1], 2) + " min per cup</b> (" + fmt(cvd[0], 3) + " to " + fmt(cvd[2], 3) + "), the slide's 2.4. Cancer at " + QM.fixed(Rc.value) + " DALY/100,000: 5.1% × " + fmt(bc, 3) + " = " + fmt(can[1], 3) + " min. Together about <b>" + fmt(tot, 2) + " min gained per cup</b>, or " + fmt(day, 3) + " min a day for " + cups.value + " cups (the slope holds up to about 4 cups). In the spreadsheet this becomes −" + fmt(tot, 2) + " min lost per cup; compare it with the production damage per cup in the expanded columns, which is much smaller.";
      if (preg.value) msg = "<b>Pregnancy:</b> the benefits above do not apply. High consumption was associated with low birth weight (odds ratio 1.31), preterm birth (1.22 and 1.12) and pregnancy loss (1.46), even after adjusting for smoking: the advice is to limit or avoid coffee. " + msg;
      say(v, preg.value ? "warn" : "good", msg);
      draw();
    }
    [Rc, cups, preg].forEach((c) => (c.onchange = update));
    update();
  }

  QM.boot("health", {
    gbd: labGbd, daly: labDaly, chain: labChain, pm: labPm, mobility: labMobility,
    tradeoff: labTradeoff, activity: labActivity, exposome: labExposome, pif: labPif, coffee: labCoffee,
  }, QUIZ);
})();
