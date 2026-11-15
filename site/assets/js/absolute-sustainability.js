/* Week 7, Planetary boundaries and absolute sustainability: the quiz bank and the interactive labs.
   Data come from the lecture slides and transcripts (M. Hauschild), the readings (Hauschild 2022;
   Steffen et al. 2015; Heide, Hauschild and Ryberg 2023), the tool instructions (section 7) and the
   method cells, scenario totals and country data of the teaching-session spreadsheet
   ("Absolute sustainability", "World carbon footprint" and "Life cycle costing" sheets). Every
   constant cites its source. Values marked "illustrative" are not course data. */
(function () {
  "use strict";
  const h = QM.h;
  const fmt = QM.fmt;
  const fx = QM.fixed;

  /* =====================================================================
     Data from the course material
     ===================================================================== */

  /* Exercise solutions, sheet "Absolute sustainability".
     C6 = 6916000000*985 (Bjørn and Hauschild 2015: 985 kg CO2-eq per person and year),
     C7 = 8000000000 (world population on 15.11.2022), C8 = C6/C7 = 851.5325 kg per person and year. */
  const PB_985 = 985;
  const POP_985 = 6.916e9;
  const POP_2022 = 8e9;
  const SOS_985 = PB_985 * POP_985; // 6.81226e12 kg CO2-eq per year

  /* Same sheet (method cells, rounded): F14 = 11,312 kg (Denmark, total consumption-based footprint,
     "World carbon footprint" column H times 1000), I14 = 432,600 DKK (GDP PPP per person, column K),
     I15 = LCC per FU of the gasoline car ("Life cycle costing": 0.451 EUR per vehicle-km times 7.44 DKK/EUR). */
  const DK_FOOTPRINT_KG = 11312;
  const DK_GDP_DKK = 432600;
  const LCC_REF_EUR = 0.451;
  const DKK_PER_EUR = 7.44;
  const LCC_REF_DKK = LCC_REF_EUR * DKK_PER_EUR; // 3.355 DKK per person-km
  /* "World carbon footprint", Denmark: about 6.055 DKK per US$ PPP (column I; column K = J * I). */
  const DKK_PER_USD_PPP = 6.055;

  /* Aggregated results of the course's solution workbook, rounded: carbon footprint per person-km
     (kg CO2-eq) of each scenario ("tot", sheet "Absolute sustainability" row 24, as printed in the
     solution) and its split by life cycle stage ("st": materials, transportation, use, disposal; rows 35
     to 38, 3 significant digits, used only for the stacked chart). No per-process values. */
  const MODES = [
    { id: "gas", name: "Gasoline car", short: "Gasoline", car: true, tot: 0.3124, st: [0.0331, 0.00101, 0.276, 0.00206] },
    { id: "evcoal", name: "EV, hard coal", short: "EV coal", car: true, tot: 0.3467, st: [0.0603, 0.00108, 0.283, 0.0024] },
    { id: "eveu", name: "EV, EU mix", short: "EV EU", car: true, tot: 0.1498, st: [0.0603, 0.00108, 0.086, 0.0024] },
    { id: "evwind", name: "EV, wind", short: "EV wind", car: true, tot: 0.06774, st: [0.0603, 0.00108, 0.00396, 0.0024] },
    { id: "evpv", name: "EV, photovoltaic", short: "EV PV", car: true, tot: 0.08475, st: [0.0603, 0.00108, 0.021, 0.0024] },
    { id: "ebike", name: "E-bike, EU mix", short: "E-bike", car: false, tot: 0.01464, st: [0.00969, 0.000446, 0.00232, 0.00219] },
    { id: "bike", name: "Bike", short: "Bike", car: false, tot: 0.007615, st: [0.00714, 0.000361, 0, 0.000118] },
  ];
  MODES.forEach((m) => (m.total = m.tot));
  const STAGES = [["Materials", "hi"], ["Transportation", "tech"], ["Use", "lo"], ["Disposal", "muted"]];
  const modeById = (id) => MODES.find((m) => m.id === id);

  /* "World carbon footprint" sheet (ourworldindata.org, 2023), every country with a value in column H:
     [ISO code, name, population (million, column D), total carbon footprint (t CO2-eq per person and
     year, column H), GDP per person (US$ PPP, column J)]. */
  const COUNTRIES = [["ALB","Albania",2.81,2.848,17991],["ARG","Argentina",45.54,9.539,27105],["ARM","Armenia",2.94,3.617,19403],["AUS","Australia",26.45,22.657,60461],["AUT","Austria",9.13,9.72,64394],["AZE","Azerbaijan",10.32,5.67,21311],["BHR","Bahrain",1.57,29.434,57820],["BGD","Bangladesh",171.47,1.738,8242],["BLR","Belarus",9.12,11.162,27782],["BEL","Belgium",11.71,18.693,62921],["BEN","Benin",14.11,3.034,3721],["BOL","Bolivia",12.24,12.522,9844],["BWA","Botswana",2.48,11.595,18932],["BRA","Brazil",211.14,13.279,19080],["BRN","Brunei",0.46,26.054,76617],["BGR","Bulgaria",6.8,6.495,33140],["BFA","Burkina Faso",23.03,2.514,2482],["KHM","Cambodia",17.42,6.259,6695],["CMR","Cameroon",28.37,2.305,4871],["CAN","Canada",39.3,20.344,57517],["CHL","Chile",19.66,5.941,29564],["CHN","China",1422.58,8.871,22687],["COL","Colombia",52.32,4.85,18383],["CRI","Costa Rica",5.11,4.122,25980],["CIV","Cote d'Ivoire",31.17,4.508,6512],["HRV","Croatia",3.9,7.13,41135],["CYP","Cyprus",1.34,7.999,52191],["CZE","Czechia",10.81,10.161,47510],["DNK","Denmark",5.95,11.312,71455],["DOM","Dominican Republic",11.33,4.93,23282],["ECU","Ecuador",17.98,3.697,14343],["EGY","Egypt",114.54,2.847,16691],["SLV","El Salvador",6.31,1.901,11425],["EST","Estonia",1.37,12.3,41707],["ETH","Ethiopia",128.69,1.92,2758],["FIN","Finland",5.6,18.476,56246],["FRA","France",66.44,7.258,54018],["GEO","Georgia",3.81,4.22,22591],["DEU","Germany",84.55,10.151,62687],["GHA","Ghana",33.79,1.697,6809],["GRC","Greece",10.24,6.949,36855],["GTM","Guatemala",18.12,3.969,12385],["GIN","Guinea",14.41,5.621,3905],["HND","Honduras",10.64,2.973,6468],["HKG","Hong Kong",7.44,20.123,64429],["HUN","Hungary",9.69,6.714,40369],["IND","India",1438.07,2.505,9302],["IDN","Indonesia",281.19,6.781,13890],["IRN","Iran",90.61,9.713,15912],["IRL","Ireland",5.2,13.045,115505],["ISR","Israel",9.26,10.764,47527],["ITA","Italy",59.5,8.141,52726],["JAM","Jamaica",2.84,3.152,10332],["JPN","Japan",124.37,9.546,45859],["JOR","Jordan",11.44,3.456,9381],["KAZ","Kazakhstan",20.33,14.697,34703],["KEN","Kenya",55.34,2.066,5683],["KWT","Kuwait",4.84,33.633,47777],["KGZ","Kyrgyzstan",7.07,4.237,6576],["LAO","Laos",7.67,7.012,8372],["LVA","Latvia",1.88,10.98,38797],["LTU","Lithuania",2.85,10.568,46160],["LUX","Luxembourg",0.67,12.421,129022],["MDG","Madagascar",31.2,2.007,1629],["MWI","Malawi",21.1,1.285,1648],["MYS","Malaysia",35.13,11.005,32812],["MLT","Malta",0.53,27.17,59293],["MUS","Mauritius",1.27,6.821,26061],["MEX","Mexico",129.74,5.705,21905],["MNG","Mongolia",3.43,27.755,16223],["MAR","Morocco",37.71,2.729,8869],["MOZ","Mozambique",33.64,1.947,1512],["NAM","Namibia",2.96,7.862,10138],["NPL","Nepal",29.69,2.964,4861],["NLD","Netherlands",18.09,10.127,70674],["NZL","New Zealand",5.17,17.797,49084],["NIC","Nicaragua",6.82,5.762,7497],["NGA","Nigeria",227.88,1.728,5593],["NOR","Norway",5.52,10.507,90086],["OMN","Oman",5.05,23.138,37709],["PAK","Pakistan",247.5,2.048,5439],["PAN","Panama",4.46,6.29,35864],["PRY","Paraguay",6.84,10.645,15826],["PER","Peru",33.85,4.735,15328],["PHL","Philippines",114.89,2.971,9899],["POL","Poland",38.76,8.595,43673],["PRT","Portugal",10.43,6.305,41571],["QAT","Qatar",2.98,35.47,116159],["ROU","Romania",19.12,5.296,40302],["RUS","Russia",145.44,16.129,39887],["RWA","Rwanda",13.95,0.804,3063],["SAU","Saudi Arabia",33.26,23.422,64482],["SEN","Senegal",18.08,2.198,4305],["SGP","Singapore",5.79,33.539,129555],["SVK","Slovakia",5.52,5.149,39498],["SVN","Slovenia",2.12,12.024,47868],["ZAF","South Africa",63.21,6.805,13690],["KOR","South Korea",51.75,14.544,50414],["ESP","Spain",47.91,6.586,47341],["LKA","Sri Lanka",22.97,2.973,13025],["SWE","Sweden",10.55,7.817,62845],["CHE","Switzerland",8.87,14.237,82302],["TJK","Tajikistan",10.39,2.258,4472],["TZA","Tanzania",66.62,2.765,3621],["THA","Thailand",71.7,6.837,21191],["TGO","Togo",9.3,1.929,2768],["TTO","Trinidad and Tobago",1.5,19.215,31194],["TUN","Tunisia",12.2,3.392,12623],["TUR","Turkey",87.27,7.475,34283],["UGA","Uganda",48.66,1.335,2791],["UKR","Ukraine",37.73,6.651,15917],["ARE","United Arab Emirates",10.64,27.017,68578],["GBR","United Kingdom",68.68,8.239,52503],["USA","United States",343.48,19.191,74159],["URY","Uruguay",3.39,12.706,31059],["VNM","Vietnam",100.35,4.629,13546],["ZMB","Zambia",20.72,4.81,3673],["ZWE","Zimbabwe",16.34,2.014,3442]];
  const CTRY = {};
  COUNTRIES.forEach((c) => (CTRY[c[0]] = { iso: c[0], name: c[1], pop: c[2] * 1e6, F: c[3] * 1000, gdpUsd: c[4] }));
  const CTRY_OPTIONS = COUNTRIES.slice().sort((a, b) => a[1].localeCompare(b[1])).map((c) => [c[0], c[1]]);
  // Population-weighted world means over these 118 countries (7.28 billion people).
  const WORLD = (function () {
    let n = 0, f = 0, invY = 0;
    COUNTRIES.forEach((c) => { const p = c[2] * 1e6; n += p; f += p * c[3] * 1000; invY += p / c[4]; });
    return { pop: n, F: f / n, meanInvGdp: invY / n };
  })();
  /* GDP per person in DKK: the sheet's column K is in local currency (Denmark: J * I, about 432,600 DKK).
     For other countries the labs convert with Denmark's PPP rate so that it matches the DKK cost. */
  const gdpDkk = (iso) => (iso === "DNK" ? DK_GDP_DKK : CTRY[iso].gdpUsd * DKK_PER_USD_PPP);
  const footprintKg = (iso) => (iso === "DNK" ? DK_FOOTPRINT_KG : CTRY[iso].F);

  /* Heide, Hauschild and Ryberg (2023), Table 5: safe operating space for climate change
     (IPCC SSP1-1.9), Mt CO2-eq per year, population (million) and per person (t per person and year).
     The per-person values are the paper's own (2020: 6.68). */
  const HEIDE_T5 = {
    2020: { sos: 52069, pop: 7761.6, pc: 6.68 },
    2030: { sos: 30876, pop: 8548.5, pc: 3.61 },
    2040: { sos: 17488, pop: 9198.8, pc: 1.90 },
    2050: { sos: 8327, pop: 9735, pc: 0.86 },
  };
  /* Heide et al., Table 3 (sustainable consumption shares, SC) and text: food 9.6% (EAT-Lancet,
     average of the 11 countries 22.5%, range 14 to 38%), Danish food spending 6%; transport 9.5%
     (average 8.1%); clothing and footwear 2.6% (average 2.2%, range 0.6 to 5%). */
  const SC = { food: 0.096, foodAvg: 0.225, foodDK: 0.06, transport: 0.095, transportAvg: 0.081, cloth: 0.026, clothAvg: 0.022 };
  /* Heide et al. results (2020): peanuts 100 g: SoSOS 0.42 kg CO2-eq (FHN), 0.075 kg (FCE), actual 0.23 kg
     (Stylianou et al. 2021); cotton T-shirt: SoSOS 7.5 kg, actual 5.43 kg, with 4 kg of new clothing per
     person and year (Millward-Hopkins et al.); Danish level 10.9 kg. Other boundaries: Tables 6 and 7. */
  const PEANUT = { sosFHN2020: 0.42, sosFCE2020: 0.075, actual: 0.23 };
  const TSHIRT = { sos2020: 7.5, actual: 5.43, need: 4, dk: 10.9 };
  // Back-calculated product factors (the paper's supporting information is not part of the course):
  // peanuts cover on average 0.42 / (6680 * 0.096 / 365) = 23.9% of a day's reference intake;
  // the T-shirt takes 7.5 / (6680 * 0.026) = 4.32% of a person's clothing share at 4 kg per year.
  const PEANUT_COVER = PEANUT.sosFHN2020 / (HEIDE_T5[2020].pc * 1000 * SC.food / 365);
  const TSHIRT_FRACTION = TSHIRT.sos2020 / (HEIDE_T5[2020].pc * 1000 * SC.cloth);

  /* Steffen et al. (2015), Table 1: control variables, boundary (b), far end of the zone of
     uncertainty (u) and current value (cur). "log": evaluated on a log scale. "fig3": counted as a
     globally quantified status in Fig. 3. */
  const PB = [
    { id: "co2", proc: "Climate change", cv: "Atmospheric CO2 concentration", unit: "ppm", b: 350, u: 450, cur: 396.5, lo: 250, hi: 600, fig3: true, short: "CO2" },
    { id: "rf", proc: "Climate change", cv: "Energy imbalance at top of atmosphere", unit: "W/m²", b: 1.0, u: 1.5, cur: 2.3, range: [1.1, 3.3], lo: 0, hi: 4, fig3: false, short: "Rad. forcing" },
    { id: "emsy", proc: "Biosphere integrity", cv: "Genetic: extinction rate", unit: "E/MSY", b: 10, u: 100, cur: Math.sqrt(100 * 1000), range: [100, 1000], lo: 1, hi: 10000, log: true, fig3: true, short: "E/MSY" },
    { id: "bii", proc: "Biosphere integrity", cv: "Functional: Biodiversity Intactness Index (southern Africa only)", unit: "%", b: 90, u: 30, cur: 84, lo: 0, hi: 100, fig3: false, short: "BII" },
    { id: "arag", proc: "Ocean acidification", cv: "Aragonite saturation, % of pre-industrial", unit: "%", b: 80, u: 70, cur: 84, lo: 50, hi: 100, fig3: true, short: "Aragonite" },
    { id: "pglob", proc: "Biogeochemical flows", cv: "P, global: flow from freshwater to ocean", unit: "Tg P/yr", b: 11, u: 100, cur: 22, lo: 0, hi: 120, fig3: false, short: "P global" },
    { id: "preg", proc: "Biogeochemical flows", cv: "P, regional: fertiliser P to erodible soils", unit: "Tg P/yr", b: 6.2, u: 11.2, cur: 14, lo: 0, hi: 20, fig3: true, short: "P regional" },
    { id: "n", proc: "Biogeochemical flows", cv: "N: industrial and intentional biological fixation", unit: "Tg N/yr", b: 62, u: 82, cur: 150, lo: 0, hi: 180, fig3: true, short: "N" },
    { id: "land", proc: "Land-system change", cv: "Forest cover, % of original", unit: "%", b: 75, u: 54, cur: 62, lo: 30, hi: 100, fig3: true, short: "Forest" },
    { id: "water", proc: "Freshwater use", cv: "Consumptive blue water use", unit: "km³/yr", b: 4000, u: 6000, cur: 2600, lo: 0, hi: 8000, fig3: true, short: "Water" },
    { id: "aod", proc: "Atmospheric aerosol loading", cv: "Aerosol optical depth, South Asia (regional)", unit: "AOD", b: 0.25, u: 0.5, cur: 0.3, lo: 0, hi: 0.7, fig3: false, short: "Aerosols" },
  ];
  // Not quantified as numbers in this lab: stratospheric ozone (boundary < 5% below 290 DU; only transgressed
  // over Antarctica in austral spring, about 200 DU) and novel entities (no control variable yet).
  const pbPos = (v, x) => (v.log ? (Math.log10(x) - Math.log10(v.b)) / (Math.log10(v.u) - Math.log10(v.b)) : (x - v.b) / (v.u - v.b));
  const zoneOf = (p) => (p <= 0 ? "safe" : p <= 1 ? "zone" : "high");
  const ZONE_TXT = { safe: "safe operating space", zone: "zone of uncertainty", high: "beyond the zone (high risk)" };
  const ZONE_COL = { safe: "ok", zone: "warn", high: "bad" };

  /* Lecture 4, slide 2: Earth Overshoot Day; slide 3: Country Overshoot Days 2023 (Global Footprint Network). */
  const EOD = [[2015, "2015-08-07"], [2016, "2016-08-09"], [2017, "2017-08-05"], [2018, "2018-08-01"], [2019, "2019-08-03"], [2020, "2020-08-16"], [2021, "2021-08-03"], [2022, "2022-08-01"], [2023, "2023-08-02"]];
  const COUNTRY_DAYS = [["World (Earth Overshoot Day)", 8, 2], ["Qatar", 2, 10], ["Luxembourg", 2, 14], ["Canada, UAE, USA", 3, 13], ["Australia", 3, 23], ["Denmark", 3, 28], ["Sweden", 4, 3], ["Germany", 5, 4], ["France", 5, 5], ["United Kingdom", 5, 19], ["China", 6, 2], ["Brazil", 8, 12], ["Indonesia", 12, 3], ["Jamaica", 12, 20]];
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const MDAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  function dayOfYear(m, d) { let n = d; for (let i = 0; i < m - 1; i++) n += MDAYS[i]; return n; } // 2023: not a leap year
  function dateOfDay(n) {
    let m = 0;
    n = Math.max(1, Math.round(n));
    while (m < 11 && n > MDAYS[m]) { n -= MDAYS[m]; m++; }
    return n + " " + MONTHS[m];
  }
  function isoDay(s) { const p = s.split("-").map(Number); const leap = p[0] % 4 === 0; return dayOfYear(p[1], p[2]) + (leap && p[1] > 2 ? 1 : 0); }

  const pill = (t, c) => "<span class='pill " + (c || "") + "'>" + t + "</span>";
  const ratioTone = (r) => (r <= 1 ? "good" : r <= 3 ? "warn" : "bad");
  const ratioPill = (r) => pill(fmt(r, 3), r <= 1 ? "ok" : r <= 3 ? "maybe" : "err");

  /* =====================================================================
     Quiz bank: one entry per data-quiz block. Every option is [html, correct, why].
     ===================================================================== */
  const QUIZ = {
    ipat: [
      { q: "In the IPAT equation $I = P \\cdot A \\cdot T$ with the affluence measured as GDP per person, what is the technology factor $T$?", options: [
        ["Environmental impact per unit of GDP (impact per created value)", true, "With $A = \\mathrm{GDP}/P$, the identity only holds if $T = I/\\mathrm{GDP}$: the environmental intensity of the technology that delivers the affluence."],
        ["The total GDP of the world", false, "Total GDP is $P \\cdot A$. $T$ is what turns GDP into impact."],
        ["The eco-efficiency of the economy", false, "Eco-efficiency is the reciprocal, $1/T$: service (value) per impact, not impact per value."],
        ["The growth rate of the population", false, "Population is $P$ itself; $T$ has nothing to do with how many people there are."],
      ] },
      { q: "From 2020 to 2030 greenhouse gas emissions must be halved, the population grows by a factor 1.1 and the affluence by a factor 1.3 (Hauschild 2022). By what factor must $T_{2030}/T_{2020}$ change?", options: [
        ["$0.35$, i.e. about a factor 3 improvement", true, "$T_1/T_0 = i/(p\\,a) = 0.5/(1.1 \\times 1.3) = 0.5/1.43 = 0.35$, so the technology must become $1/0.35 = 2.9 \\approx 3$ times cleaner."],
        ["$0.5$: the same as the impact", false, "That ignores that more people and more wealth increase the impact; $T$ must fall further than $I$."],
        ["$0.72$", false, "That multiplies $0.5 \\times 1.43$ instead of dividing. More growth must make the requirement stricter, not looser."],
        ["$2.86$", false, "2.86 is the improvement factor $T_0/T_1$, not the ratio $T_1/T_0$ that was asked for."],
      ] },
      { q: "All else equal, the population grows by 50%. What happens to the impact according to IPAT?", options: [
        ["It grows by 50%", true, "IPAT is a product, so each factor acts proportionally: $I_1/I_0 = 1.5 \\times 1 \\times 1$."],
        ["It grows by 25%", false, "There is no square root or averaging in IPAT; the effect is fully proportional."],
        ["It stays the same, because GDP per person falls", false, "'All else equal' keeps $A$ (GDP per person) and $T$ fixed; then total GDP grows with the population."],
        ["It grows by 125%", false, "That would be $1.5^2$: as if both $P$ and $A$ grew by 50%."],
      ] },
      { q: "A region wants to keep its impact constant ($i = 1$) for 20 years while its population grows by 20% and its affluence by 50%. What improvement factor in $T$ is needed?", options: [
        ["1.8", true, "$F = p \\cdot a / i = 1.2 \\times 1.5 / 1 = 1.8$; equivalently $T_1/T_0 = 0.56$."],
        ["0.56", false, "0.56 is $T_1/T_0$; the improvement factor asked for is its inverse, 1.8."],
        ["1.7", false, "That adds the growth rates ($1 + 0.2 + 0.5$) instead of multiplying the factors."],
        ["1.5", false, "That only accounts for the affluence and forgets the population growth."],
      ] },
      { q: "Why does Hauschild stress that the 'factor 3' is an <em>average</em> across all technologies?", options: [
        ["Because technologies that cannot improve that fast within a decade force others to improve by more than 3", true, "The required average must be met overall; if, say, agriculture improves less, energy or transport must improve more. Proposals of factor 4, 10 and even 50 exist for this reason."],
        ["Because the Paris Agreement sets a factor 3 for every sector", false, "The Paris Agreement sets temperature goals, not a factor per sector; the factor 3 is derived from IPAT."],
        ["Because GDP is an average income", false, "GDP per person is an average, but that is not why the factor is called an average over technologies."],
        ["Because the three IPAT drivers are averaged", false, "The drivers are multiplied, not averaged."],
      ] },
      { q: "$T$ must fall to 0.35 of its 2020 value in 10 years. At a constant yearly rate, roughly how much must it fall each year?", options: [
        ["About 10% per year", true, "$0.35^{1/10} = 0.90$, so each year $T$ must be 10% lower than the year before."],
        ["About 6.5% per year", false, "That spreads the 65% drop linearly ($65\\%/10$); with a constant <em>rate</em> the compounding gives 10% per year."],
        ["About 3.5% per year", false, "That divides 0.35 by 10, which has no meaning here."],
        ["About 35% per year", false, "After one year at $-35\\%$ you would already be at 0.65, after ten years at $0.65^{10} = 0.013$: far beyond the target."],
      ] },
    ],
    "eco-efficiency": [
      { q: "How is eco-efficiency related to the technology factor $T$ of the IPAT equation?", options: [
        ["Eco-efficiency $= 1/T$: delivered service per environmental impact", true, "Slide 4 of lecture 1: eco-efficiency is the ratio between the functional output and the impact, the reciprocal of the technology factor."],
        ["Eco-efficiency $= T$", false, "$T$ is impact per value; eco-efficiency is value per impact."],
        ["Eco-efficiency $= A \\cdot T$", false, "$A \\cdot T$ is impact per person."],
        ["Eco-efficiency is the total impact $I$", false, "Eco-efficiency is a ratio, not a total."],
      ] },
      { q: "Tsao et al. (2010) found that the world has spent about 0.72% of its GDP on light for three centuries, while lamps became more than a thousand times more efficient. What follows?", options: [
        ["The efficiency gains were taken back by more consumption of light: energy use for light grew with GDP (rebound, even backfire)", true, "Cheaper light per lumen led to more light, keeping the spending share constant. With GDP growing by orders of magnitude, so did the use of energy for lighting."],
        ["Lamps did not really become more efficient", false, "The efficiency data (candle below 0.1 to LEDs at a few hundred lumen per watt) show an exponential improvement."],
        ["The energy used for lighting stayed constant", false, "A constant share of a growing GDP means growing spending, and growing energy use."],
        ["Light became more expensive", false, "Light per lumen became much cheaper; that is what drove consumption up."],
      ] },
      { q: "An efficiency programme was expected to save 100 GWh per year, but measured savings are 30 GWh. What is the rebound?", options: [
        ["70%", true, "$R = 1 - S_{\\text{act}}/S_{\\text{exp}} = 1 - 30/100 = 0.7$: 70% of the expected saving was taken back by increased use."],
        ["30%", false, "30% is the share of the saving that remained, not the share that was lost."],
        ["130%: backfire", false, "Backfire needs a <em>negative</em> actual saving (the use increases); here 30 GWh were still saved."],
        ["0%", false, "Zero rebound would mean the full 100 GWh were saved."],
      ] },
      { q: "What do environmental economists call it when the rebound more than cancels the efficiency gain?", options: [
        ["Backfire", true, "With $R \\gt 1$ the total impact grows despite the efficiency gain (Hertwich 2005), as in the lighting case."],
        ["Decoupling", false, "Decoupling is the opposite: impact falling (or growing slower) while the economy grows."],
        ["Problem shifting", false, "Problem shifting moves impact between life cycle stages or impact categories; LCA is used to reveal it."],
        ["Eco-effectiveness", false, "Eco-effectiveness means being good enough in absolute terms, not a rebound."],
      ] },
      { q: "Hauschild (2022) gives two reasons to measure the impact in eco-efficiency with LCA. Which pair is it?", options: [
        ["Impacts arise in all life cycle stages (avoid problem shifting), and products contribute to many different impact categories", true, "A life cycle view catches shifts from manufacturing to use or end of life, and LCA's consistent set of impact categories covers global, regional and local impacts."],
        ["LCA is legally required, and it is cheaper than other methods", false, "Neither reason is given; ISO 14045 recommends LCA for methodological reasons."],
        ["LCA measures GDP and population", false, "LCA measures environmental impacts per functional unit, not economic or demographic quantities."],
        ["LCA contains the planetary boundaries", false, "Standard LCA is relative; boundaries have to be added (AESA, Part 3)."],
      ] },
    ],
    "relative-absolute": [
      { q: "An LCA shows that commuting by bike has a far lower carbon footprint per km than by car. What does this tell you about absolute sustainability?", options: [
        ["Nothing by itself: you also need the share of the safe operating space assigned to a commuting km", true, "LCA supports relative statements ('more sustainable than'). Whether either mode is sustainable needs a boundary; both, one or neither may pass."],
        ["The bike is sustainable", false, "Being better than the car does not mean being within its share; that needs an absolute assessment."],
        ["The car is unsustainable and the bike sustainable", false, "Plausible, but not something the ranking alone can show."],
        ["Both are sustainable as long as they are below the average", false, "There is no average-based boundary in absolute sustainability; the reference is a share of the safe operating space."],
      ] },
      { q: "Per functional unit, product A emits 0.30 kg CO$_2$-eq and product B 0.15 kg; the assigned share is 0.02 kg. Which statement is correct?", options: [
        ["B is 50% better than A, but both are unsustainable: B is 7.5 times over its share", true, "Relative: $0.15/0.30 = 0.5$. Absolute: $0.15/0.02 = 7.5$ and $0.30/0.02 = 15$, both above 1."],
        ["B is sustainable because it halves the impact", false, "Halving is an improvement, not a pass: B still exceeds 0.02 kg by a factor 7.5."],
        ["A is sustainable because its ratio is 0.067", false, "That inverts the ratio: it is impact over share, $0.30/0.02 = 15$."],
        ["They cannot be compared without a boundary", false, "The relative comparison needs no boundary; only the absolute verdict does."],
      ] },
      { q: "Why does the lecture call the Brundtland definition 'fluffy' for testing a technology?", options: [
        ["It does not say which needs, at which level, how to fulfil them or for how many people; so the course takes a top-down route via biophysical limits", true, "Maslow's pyramid shows how open 'needs' is. Biophysical limits give a concrete level of impact that whatever need fulfilment we aim for must respect."],
        ["It ignores future generations", false, "It explicitly includes them: 'without compromising the ability of future generations to meet their own needs'."],
        ["It only covers the economy", false, "It is about needs, and the report introduced the three dimensions together."],
        ["It was replaced by the SDGs and is no longer used", false, "It is still the most widely used definition; the course paraphrases it for absolute sustainability."],
      ] },
      { q: "In the nested view of sustainability (Hauschild 2022, Fig. 1B), what sits inside what?", options: [
        ["Economies inside human societies inside Earth's life support system", true, "The economy is a means for society, and society depends on and must respect the planet's limits. The triple bottom line instead shows three overlapping circles to be balanced."],
        ["Earth's life support system inside the economy", false, "That reverses the dependency: the economy cannot exist without the life support system."],
        ["Three equal, overlapping circles: people, planet, profit", false, "That is the triple bottom line (Fig. 1A), which the nested view replaces."],
        ["Society inside the economy inside the environment", false, "The economy serves society, so it is nested inside society, not the other way round."],
      ] },
      { q: "What does the lecture mean by moving from eco-efficiency to eco-effectiveness?", options: [
        ["From doing things right (better per unit) to doing the right things (good enough in absolute terms), while keeping both", true, "Efficiency is still needed, but it must be informed by how far we need to go, so that solutions have the potential to become sustainable."],
        ["Stopping all efficiency improvements", false, "The lecture insists on applying both: do the right things, and do them in the right way."],
        ["Measuring eco-efficiency with a better LCA", false, "Effectiveness is about the reference point (good enough), not about the accuracy of the LCA."],
        ["Replacing environmental targets by economic ones", false, "Effectiveness here is environmental: respecting the boundaries."],
      ] },
    ],
    "safe-space": [
      { q: "Why do the planetary boundaries take the Holocene as their reference?", options: [
        ["Its unusually stable climate allowed agriculture, civilisation and a population of billions; we do not want to push the Earth out of a Holocene-like state", true, "The ice-core record shows that the preceding 90,000 years were strongly fluctuating; the stable last ~10,000 years are the outlier that enabled our societies."],
        ["Because temperatures were the highest ever", false, "The Holocene is characterised by stability, not by record temperatures."],
        ["Because it is the period with the most species", false, "The argument is climate stability, not species counts."],
        ["Because the boundaries were measured in the Holocene", false, "Control variables are measured today; the Holocene is the state we want to keep."],
      ] },
      { q: "Where is a planetary boundary placed relative to the zone of uncertainty around a threshold?", options: [
        ["At the lower, 'safe' end of the zone of uncertainty", true, "Precautionary principle: below the boundary we are pretty sure no threshold is crossed; inside the zone the risk increases; beyond it, high risk."],
        ["Exactly at the threshold", false, "Steffen et al. stress that a boundary is not a tipping point; it is placed upstream of it."],
        ["At the upper, 'danger' end of the zone", false, "That would allow crossing the threshold in many plausible cases."],
        ["At the pre-industrial value of the control variable", false, "Pre-industrial values (e.g. 280 ppm CO$_2$) are below the boundaries (350 ppm)."],
      ] },
      { q: "The CO$_2$ boundary is 350 ppm with a zone of uncertainty up to 450 ppm. Today's concentration is about 420 ppm. What is the normalised position $p = (x - B)/(U - B)$?", options: [
        ["0.7: inside the zone of uncertainty", true, "$(420 - 350)/(450 - 350) = 70/100 = 0.7$: past the boundary, not yet past the far end of the zone."],
        ["0.93", false, "That is $420/450$; the position must be measured from the boundary, relative to the width of the zone."],
        ["1.2: beyond the zone", false, "That is $420/350$, the ratio to the boundary, not the position in the zone."],
        ["0.17", false, "That divides by 420 instead of by the zone width of 100 ppm."],
      ] },
      { q: "What does it mean that a boundary has been crossed?", options: [
        ["Not that the system collapses, but that the risk of dramatic and irreversible change grows the further we go", true, "As the lecture puts it: crossing does not mean the climate system collapses, but we have a growing risk, and interacting boundaries increase it."],
        ["That the threshold has certainly been passed", false, "Only beyond the zone of uncertainty is that likely; at the boundary itself it is the start of the uncertainty."],
        ["That nothing can be done any more", false, "The ozone layer is an example where action brought a regional transgression back (Steffen et al.)."],
        ["That the boundary will be moved upwards", false, "Boundaries change only with new science, not because they are crossed."],
      ] },
      { q: "Why is thawing permafrost an example of a positive feedback loop?", options: [
        ["Thawed organic matter is degraded without enough oxygen and releases methane, a strong greenhouse gas, which warms the climate and thaws more permafrost", true, "Methane is 28 times stronger than CO$_2$ over 100 years (lecture 2); more warming means more thawing means more methane."],
        ["Because permafrost reflects sunlight", false, "That is an albedo argument for ice and snow, not the permafrost mechanism of the lecture."],
        ["Because frozen soil absorbs CO$_2$ from the air", false, "Frozen soil stores carbon because microbes are inactive; thawing releases it."],
        ["Because positive feedbacks reduce warming", false, "A positive feedback amplifies a change; it does not dampen it."],
      ] },
      { q: "Some processes (land-system change, freshwater use, nutrient flows) have no known global threshold (Process Y). Why do they still get boundaries?", options: [
        ["Their local and regional thresholds and the loss of resilience feed back on the processes with large-scale thresholds, e.g. weakening carbon sinks", true, "Steffen et al.: these processes regulate biogeochemical flows and the capacity of ecosystems to cope with shocks; eroding them pushes the Earth system closer to large thresholds."],
        ["They do not; only climate change has a boundary", false, "All nine processes have (proposed) boundaries, even if some are not yet quantified."],
        ["Because they are easy to measure", false, "They are often harder to bound than processes with known thresholds."],
        ["Because they are the core boundaries", false, "The core boundaries are climate change and biosphere integrity."],
      ] },
    ],
    "nine-boundaries": [
      { q: "Which two planetary boundaries do Steffen et al. (2015) call the <em>core</em> boundaries?", options: [
        ["Climate change and biosphere integrity", true, "Both are integrated, system-level phenomena connected to all other boundaries; each can on its own push the Earth system out of the Holocene state."],
        ["Climate change and ocean acidification", false, "Ocean acidification is closely linked to CO$_2$, but it is not one of the two core boundaries."],
        ["Land-system change and freshwater use", false, "Both act mainly through the core boundaries (biosphere integrity, climate)."],
        ["Nitrogen and phosphorus flows", false, "Biogeochemical flows are far beyond the boundary, but not core boundaries."],
      ] },
      { q: "Which of these is <em>not</em> one of the nine planetary boundary processes?", options: [
        ["Human toxicity (cancer effects)", true, "Human toxicity is an LCIA midpoint category. The nine processes are climate change, biosphere integrity, ozone, ocean acidification, biogeochemical flows, land-system change, freshwater use, aerosols and novel entities."],
        ["Introduction of novel entities", false, "Novel entities (man-made chemicals, plastics, modified organisms) are one of the nine, though not yet quantified in 2015."],
        ["Atmospheric aerosol loading", false, "Aerosol loading is one of the nine, with a regional boundary for the South Asian monsoon."],
        ["Stratospheric ozone depletion", false, "Ozone depletion is one of the nine, boundary less than 5% below 290 DU."],
      ] },
      { q: "How many boundaries were considered crossed in 2009, 2015 and 2023?", options: [
        ["3, 4 and 6", true, "Rockström et al. (2009): 3; Steffen et al. (2015): 4; Richardson et al. (2023): 6 of 9 (lecture 2)."],
        ["2, 3 and 4", false, "Too low; by 2023 six of the nine were crossed."],
        ["4, 6 and 9", false, "Not all nine are crossed; ozone, ocean acidification and aerosols were still inside in 2023."],
        ["3, 3 and 3", false, "The number grew over time, partly because more boundaries could be quantified."],
      ] },
      { q: "Nitrogen fixation: boundary 62 Tg N/yr, zone of uncertainty 62 to 82, current about 150 Tg N/yr. Where are we?", options: [
        ["Far beyond the zone of uncertainty: $p = (150 - 62)/(82 - 62) = 4.4$", true, "Anything above 82 Tg N/yr is in the high-risk zone; 150 is more than four zone widths beyond the boundary."],
        ["In the zone of uncertainty", false, "The zone ends at 82; 150 is well past it."],
        ["Safe", false, "150 is more than twice the boundary."],
        ["It cannot be said without a regional analysis", false, "There is a global control variable for N; regional distribution matters for impacts, but the global status is clear."],
      ] },
      { q: "Land-system change: boundary 75% forest cover, zone 75 to 54%, current 62%. What is the normalised position?", options: [
        ["$p = (62 - 75)/(54 - 75) = 0.62$: in the zone of uncertainty", true, "For a variable where lower values are worse, both numerator and denominator are negative, and the formula still gives the position within the zone."],
        ["$p = -0.62$: safe", false, "That drops the sign of the denominator; less forest than 75% means we are past the boundary."],
        ["$p = 0.83$", false, "That is $62/75$, the ratio to the boundary, not the position in the zone."],
        ["$p = 1.21$: beyond the zone", false, "That is $75/62$; the zone only ends at 54% forest cover."],
      ] },
      { q: "Which control variables does Steffen et al. (2015) use for climate change?", options: [
        ["Atmospheric CO$_2$ concentration (350 ppm) and the energy imbalance at the top of the atmosphere (+1.0 W m$^{-2}$)", true, "Two variables: CO$_2$ because of its long lifetime and huge emissions; radiative forcing because it is more inclusive. The zone for CO$_2$ was narrowed to 350 to 450 ppm."],
        ["Global mean temperature (+1.5 °C)", false, "Temperature is the Paris target, but the PB control variables are CO$_2$ concentration and radiative forcing."],
        ["Annual CO$_2$ emissions (Gt per year)", false, "Emissions are a flow; the PB uses the resulting concentration and energy imbalance."],
        ["Sea level rise", false, "Sea level is a response, not the control variable."],
      ] },
    ],
    doughnut: [
      { q: "In the doughnut model, what are the inner and the outer ring?", options: [
        ["Inner: the social foundation (minimum need fulfilment); outer: the ecological ceiling (planetary boundaries)", true, "The safe and just space lies between: nobody below the floor, no pressure through the ceiling."],
        ["Inner: the planetary boundaries; outer: the social foundation", false, "Reversed: overshoot points outwards through the ecological ceiling, shortfall inwards below the social foundation."],
        ["Inner: the economy; outer: society", false, "That is the nested model of sustainability, not the doughnut."],
        ["Inner: developing countries; outer: developed countries", false, "The rings are levels of social need fulfilment and environmental pressure, not groups of countries."],
      ] },
      { q: "According to the lecture, what is 'for negotiation'?", options: [
        ["The level of the social foundation (beyond basic physiological needs); the climate's tipping points are not negotiable", true, "Which needs, at which level, is partly a social and political choice; the biophysical limits are there whether we agree or not."],
        ["The planetary boundaries", false, "The lecture stresses the opposite: the tipping points are not for negotiation, even if we do not know exactly where they are."],
        ["Nothing: both rings are fixed by natural science", false, "The social foundation requires social science and negotiation."],
        ["Only the price of carbon", false, "The doughnut is not about prices."],
      ] },
      { q: "How does the course define absolute sustainability?", options: [
        ["Meeting the needs of present and future generations within the biophysical boundaries of our climate and ecosystems: within the safe operating space", true, "Lecture 2 paraphrases Brundtland and adds the biophysical boundaries."],
        ["Having lower impact than the alternative", false, "That is relative sustainability."],
        ["Zero environmental impact", false, "Absolute sustainability allows impact, as long as it stays within the safe operating space."],
        ["Meeting all 17 SDGs", false, "The SDGs mainly address social dimensions; the course's definition is about needs within biophysical boundaries."],
      ] },
      { q: "What do 'overshoot' and 'shortfall' mean in the doughnut?", options: [
        ["Overshoot: pressure beyond the ecological ceiling; shortfall: people below the social foundation", true, "Both are failures of sustainability, in opposite directions."],
        ["Overshoot: too much GDP; shortfall: too little GDP", false, "The doughnut's dimensions are needs and environmental pressures, not GDP."],
        ["Overshoot and shortfall both mean exceeding a planetary boundary", false, "Shortfall refers to the social foundation."],
        ["They are the two parts of the ecological footprint", false, "The footprint has a land part and a CO$_2$ part; 'overshoot' there means exceeding biocapacity."],
      ] },
      { q: "Heide et al. look for countries with HDI above 0.7, an ecological footprint below 3 gha and a carbon footprint below 5 t per person. In doughnut terms these criteria are...", options: [
        ["HDI: a social floor; the two footprints: ecological ceilings", true, "Countries that combine decent human development with a modest footprint come closest to the safe and just space; none meets the strict version of the criteria."],
        ["All three are ecological ceilings", false, "HDI measures human development, a social dimension."],
        ["All three are social floors", false, "Footprints measure environmental pressure, which has a ceiling, not a floor."],
        ["HDI: an ecological ceiling", false, "A higher HDI is better, so it is a floor to stay above, not a ceiling."],
      ] },
    ],
    aesa: [
      { q: "Which order of steps does the lecture give for performing an AESA?", options: [
        ["Identify boundaries and safe operating spaces; allocate the space to activities; calculate the impact with LCA; compare impact and allocated space", true, "Slide 'Performing AESA', lecture 3."],
        ["Calculate the impact; rank the alternatives; pick the best", false, "That is a relative LCA comparison without a boundary."],
        ["Allocate the space; define the boundary; normalise; weight", false, "You cannot allocate a space before you know its size."],
        ["Set a reduction target; check annual progress", false, "That is target setting (SBTi), not the AESA procedure."],
      ] },
      { q: "The course spreadsheet uses a global climate boundary of $6.81 \\times 10^{12}$ kg CO$_2$-eq per year and a world population of 8 billion. What is the equal per capita share?", options: [
        ["About 851.5 kg CO$_2$-eq per person and year", true, "$6.81226 \\times 10^{12} / 8 \\times 10^9 = 851.5$ (cell C8)."],
        ["985 kg per person and year", false, "985 kg is the per-person value for 6.916 billion people; the same total shared by 8 billion gives less."],
        ["About 8,515 kg per person and year", false, "Off by a factor 10: check the powers of ten."],
        ["About 0.85 kg per person and year", false, "Unit slip: the result is in kg, not tonnes."],
      ] },
      { q: "A person's climate space is 851.5 kg per year; an activity is assigned 2% of it and emits 85 kg per year. What is the absolute sustainability ratio and the needed reduction?", options: [
        ["Ratio 5, so the impact must fall by 80%", true, "Share: $0.02 \\times 851.5 = 17$ kg. Ratio $85/17 = 5$. Reducing by a factor 5 means $1 - 1/5 = 80\\%$."],
        ["Ratio 0.2: sustainable", false, "That inverts the ratio; it is impact over share."],
        ["Ratio 5, so the impact must fall by 500%", false, "No impact can fall by more than 100%; a factor 5 reduction is an 80% cut."],
        ["Ratio 5, so the impact must fall by 20%", false, "20% would leave 68 kg, still four times the share."],
      ] },
      { q: "A product's ratio is 0.6 for climate change and 3.0 for freshwater use. Is it absolutely sustainable?", options: [
        ["No: AESA covers all relevant impacts, and the worst ratio decides", true, "Sustainable means within the share for every boundary; freshwater use exceeds its share by a factor 3."],
        ["Yes, because climate change is a core boundary", false, "Being within the climate share does not cancel an exceedance elsewhere."],
        ["Yes, because the average of the two ratios (1.8) is less than twice the share", false, "Ratios are not averaged, and there is no 'twice the share' tolerance: each boundary must be respected on its own."],
        ["It depends only on the sharing principle", false, "The sharing principle changes the shares, but with these ratios it is not sustainable."],
      ] },
      { q: "What are the two ways to bring boundaries into life cycle assessment mentioned in lecture 3?", options: [
        ["Introduce boundaries into existing LCIA (e.g. carrying-capacity based normalisation), or build an LCIA method on the planetary boundaries (PB-LCIA)", true, "Both have been done; the laundry case uses the PB-LCIA of Ryberg et al."],
        ["Use either GDP or population as the boundary", false, "GDP and population are used for sharing, not to set the boundary."],
        ["Normalise by the average European or by the average Dane", false, "Normalisation by an average is relative, not a biophysical boundary."],
        ["Weight the categories by expert panels or by costs", false, "Weighting compares categories; it does not define a boundary."],
      ] },
      { q: "In the two-step approach of Hjalsted et al., what are 'allocation' and 'upscaling'?", options: [
        ["Allocation: from the global space down to the individual; upscaling: from the individual's share up to a product, sector, company, household or nation", true, "The individual is the common unit; that makes it possible to argue about fairness per person before scaling to any level."],
        ["Allocation: between countries; upscaling: to the whole planet", false, "The planet is the starting point; upscaling goes from the individual to larger units."],
        ["Allocation: between impact categories; upscaling: over time", false, "Both steps concern how the space for one boundary is shared among actors."],
        ["They are two names for the same step", false, "They are two different steps of the approach."],
      ] },
    ],
    sharing: [
      { q: "What is the (tentative) ethical norm behind grandfathering?", options: [
        ["Inegalitarian: shares proportional to current impact preserve today's inequality", true, "Big emitters remain big emitters, just of a smaller total; Bjørn et al. and the lecture call it inegalitarian."],
        ["Egalitarian", false, "That is equal per capita: the same share for everyone."],
        ["Utilitarian", false, "Utilitarian principles share by economic benefit (EVA, CE, FCE)."],
        ["Prioritarian", false, "Prioritarian principles favour those worse off (capability to reduce, historical debt)."],
      ] },
      { q: "Why is final consumption expenditure (FCE) a problematic sharing principle for food?", options: [
        ["Food is cheap compared with how important it is: a halved space shared by spending (food about 6% in Denmark) cannot provide a healthy diet", true, "Engel's law: richer people spend a smaller share on food. Heide et al.: EAT-Lancet says food needs 9.6% of the climate space."],
        ["Because food prices are not known", false, "Prices are known; the problem is that spending does not reflect importance."],
        ["Because FCE gives food too much space", false, "The opposite: it gives food too little."],
        ["Because food has no climate impact", false, "Food has a large climate impact; that is why its share matters."],
      ] },
      { q: "Global emissions must fall from 50 to 10 Gt per year. Under grandfathering, what may a company that emits 2 Mt per year keep?", options: [
        ["0.4 Mt per year", true, "Everyone reduces by the same factor $50/10 = 5$: $2/5 = 0.4$ Mt. Its share of the total stays 4%."],
        ["2 Mt per year", false, "Grandfathering keeps the share, not the absolute amount."],
        ["1.6 Mt per year", false, "That subtracts 0.4 Mt instead of dividing by 5."],
        ["0.08 Mt per year", false, "That divides twice (by 25); the reduction factor is 5."],
      ] },
      { q: "How does 'capability to reduce' (CR) share the space among countries?", options: [
        ["The share is negatively correlated with GDP per capita: wealthy nations get a smaller space and must reduce more", true, "A prioritarian norm: those best able to reduce carry more of the burden. Applied to sectors: the electricity sector can more easily go carbon neutral than agriculture."],
        ["The share is proportional to GDP per capita", false, "That would reward wealth; CR does the opposite."],
        ["The share is proportional to current emissions", false, "That is grandfathering, an inegalitarian principle."],
        ["Each country gets the same total amount", false, "Neither CR nor EPC does that; EPC gives the same amount per person."],
      ] },
      { q: "Under equal per capita with 851.5 kg per person, how much must the average Dane (footprint 11,312 kg) reduce?", options: [
        ["By a factor 13.3", true, "$11\\,312 / 851.5 = 13.3$: the reduction factor in cell F18 of the exercise."],
        ["By 10,460 kg, i.e. a factor 10.5", false, "10,460 kg is the difference; the factor is the ratio, 13.3."],
        ["By a factor 8.1", false, "8.1 is the global average factor that grandfathering between countries would give every country."],
        ["By a factor 0.075", false, "That is the inverse, $851.5/11\\,312$: the fraction the Dane may keep."],
      ] },
      { q: "What happens to a completely new activity (no footprint today) under grandfathering?", options: [
        ["It gets no share of the safe operating space, since its reference impact is zero", true, "One of the two problems of grandfathering in the lecture, next to rewarding today's big emitters."],
        ["It gets the average share", false, "Grandfathering shares by reference impact only; no reference impact, no share."],
        ["It gets the largest share", false, "Nothing in grandfathering favours newcomers."],
        ["It is allocated by FCE instead", false, "That would be a different principle; grandfathering itself gives zero."],
      ] },
    ],
    laundry: [
      { q: "Which study did lecture 3 use as an example of an AESA?", options: [
        ["Laundry washing in Europe, with Unilever, using a planetary-boundary based LCIA and six eco-design options", true, "Ryberg et al. (2018): scenario #1 is today, #8 combines all six options (greener electricity, palm oil sourcing, dosing, temperature...)."],
        ["Electric versus gasoline cars in Denmark", false, "That is the course's own exercise (topic 13), not the lecture's example."],
        ["The ecological footprint of Denmark", false, "That is an example of another absolute metric (lecture 4)."],
        ["Peanuts and a T-shirt", false, "Those are the case studies of Heide et al. (2023)."],
      ] },
      { q: "In the laundry study, 'status quo' is which sharing principle?", options: [
        ["Grandfathering: laundry keeps its current share of the global impact", true, "The lecture: 'the status quo is the same as grandfathering'."],
        ["Equal per capita", false, "EU per capita is a separate first step in two of the other combinations."],
        ["Final consumption expenditure", false, "FCE appears as 'FCE only' and in 'EU per cap and FCE'."],
        ["Gross value added", false, "GVA appears in 'EU per cap and GVA'."],
      ] },
      { q: "On the log axis of the laundry chart, a point sits at $10^2$. What does it mean?", options: [
        ["The impact is 100 times the assigned share: it must be cut by a factor 100 (99%)", true, "Each decade on a log axis is a factor 10."],
        ["The impact is 2 times the share", false, "$10^2$ is 100, not 2; the exponent is not the ratio."],
        ["The impact must be cut by 100%", false, "A factor 100 is a 99% cut; 100% would be zero impact."],
        ["The activity is 100 times below its share", false, "Above the dashed line at 1 means above the share."],
      ] },
      { q: "What did the climate change result for scenario #8 show?", options: [
        ["All allocations came closer to 1, and under status quo (grandfathering) the ratio dropped below 1, even at the upper uncertainty bound", true, "Combining all six options was enough under one principle only; under the others, more radical options are needed."],
        ["All allocations fell below 1", false, "Only status quo did; the others remained above 1."],
        ["Nothing changed", false, "The options clearly lowered the impact; the ratios moved towards 1."],
        ["The ratio increased because of rebound", false, "No rebound was modelled; the ratio decreased."],
      ] },
      { q: "Why does switching the sharing principle shift scenario #1 and #8 by the same distance on the log axis?", options: [
        ["Because the ratio is impact (depends on the scenario) divided by share (depends on the principle); on a log scale a change of share is the same shift for every scenario", true, "$\\log \\mathrm{ASR} = \\log I_k - \\log S_\\pi$: the principle only changes the second term."],
        ["Because the scenarios have the same impact", false, "#8 has a lower impact than #1; only the shift is equal."],
        ["Because the chart is normalised to scenario #1", false, "The ratio is normalised to the assigned share, not to #1."],
        ["It does not: each principle changes the scenarios differently", false, "With the same functional unit and boundary, the share does not depend on the scenario."],
      ] },
    ],
    needs: [
      { q: "Which distributive justice theory does the 'Fulfilment of Human Needs' principle operationalise?", options: [
        ["Sufficientarianism: making sure everyone gets enough", true, "Heide et al. combine it with egalitarian (EPC) and utilitarian (local FCE) steps, but its core is giving each need the space required to meet it."],
        ["Utilitarianism: maximising total welfare", false, "Utilitarian FCE is what the paper criticises as the dominant approach."],
        ["Grandfathering", false, "Grandfathering (acquired rights) is used only via the status quo step for land, water and nitrogen."],
        ["Libertarianism", false, "Libertarianism plays no role in the paper; it combines egalitarian, sufficientarian and utilitarian steps."],
      ] },
      { q: "In 2020 a person's climate space is 6.68 t CO$_2$-eq per year (Heide et al., Table 5) and food gets 9.6%. What is the daily food space?", options: [
        ["About 1.76 kg CO$_2$-eq per person and day", true, "$6\\,680 \\times 0.096 / 365 = 1.757$ kg per day."],
        ["About 641 kg per person and day", false, "641 kg is the yearly food space; divide by 365."],
        ["About 0.18 kg per person and day", false, "Off by a factor 10: $6\\,680 \\times 0.096 / 365$ is 1.76, not 0.18."],
        ["About 17.6 kg per person and day", false, "Off by a factor 10 the other way: check the division by 365 days."],
      ] },
      { q: "Why do Heide et al. give food 9.6% instead of using Danish spending on food?", options: [
        ["Danes spend only about 6% on food, too little to provide a healthy diet within the space; EAT-Lancet estimates 9.6% is needed", true, "That is the FCE problem: spending does not reflect the importance of a need."],
        ["Because Danes spend 9.6% on food", false, "The paper gives 6% for Denmark."],
        ["Because 9.6% is the average of the 11 most sustainable countries", false, "That average is 22.5%; it was lowered to the EAT-Lancet 9.6%."],
        ["Because food has the largest climate impact", false, "The share is set by need (healthy diet within the boundary), not by impact."],
      ] },
      { q: "The cotton T-shirt has a climate share of 7.5 kg and an impact of 5.43 kg; its ratios for marine eutrophication, water and land use are 41.5, 361.8 and 17.0. Verdict?", options: [
        ["Within its share for climate change (0.72), but far from absolutely sustainable overall", true, "AESA requires every boundary; water use exceeds the share more than 300 times."],
        ["Absolutely sustainable, because climate change is a core boundary", false, "The worst category decides, not the core one."],
        ["Unsustainable for climate change too", false, "For climate change $5.43/7.5 = 0.72 \\lt 1$: within the share."],
        ["Cannot be judged without FCE", false, "The FHN shares are enough to compute the ratios."],
      ] },
      { q: "If the yearly amount of new clothing per person rises from the needed 4 kg to the Danish 10.9 kg, what happens to the T-shirt's sustainability ratios?", options: [
        ["They all rise by a factor 2.7, because each garment gets a smaller part of the clothing share", true, "The share is proportional to $m_{\\text{shirt}}/\\text{total clothing}$; $10.9/4 = 2.7$."],
        ["They fall by a factor 2.7", false, "More garments share the same space, so each gets less and the ratio goes up."],
        ["Nothing changes", false, "The total clothing amount appears in the denominator of Eq. 3."],
        ["They rise by 6.9 kg", false, "Ratios are dimensionless; the change is a factor, not kilograms."],
      ] },
      { q: "What do Heide et al. recommend before calling a product absolutely sustainable?", options: [
        ["The LCA result should be below the share under several sharing principles, and results should be shown as intervals with their assumptions", true, "Because results depend strongly on the sharing principle and assumptions, and LCA results are uncertain."],
        ["Use only the FHN principle", false, "They recommend several principles, not their own alone."],
        ["Use only climate change", false, "They test four boundaries and show that results differ strongly between them."],
        ["Report only the best case", false, "The opposite: report the range."],
      ] },
    ],
    footprint: [
      { q: "What does the ecological footprint of a country add up?", options: [
        ["The land used to meet its consumption, plus the forest area that would be needed to sequester the CO$_2$ emitted because of that consumption", true, "The second part is hypothetical: we do not plant those forests. For Denmark the two parts are about half each."],
        ["Only its territorial CO$_2$ emissions", false, "It covers land use as well, and takes a consumption (life cycle) view, including emissions abroad."],
        ["All nine planetary boundaries", false, "Only land use and CO$_2$; that is its main limitation."],
        ["The country's area", false, "It is the area <em>needed</em> for consumption, compared with the available biocapacity."],
      ] },
      { q: "Earth Overshoot Day 2023 was 2 August (day 214 of the year). How many Earths did humanity use?", options: [
        ["About 1.7", true, "$365/214 = 1.7$: the footprint is 1.7 times the biocapacity."],
        ["About 0.59", false, "That is $214/365$, the fraction of the year covered by one Earth."],
        ["About 2.1", false, "Check the division: $365/214 = 1.71$."],
        ["Exactly 1, since overshoot is measured per year", false, "Overshoot means using more than one year's biocapacity in a year."],
      ] },
      { q: "Denmark's country overshoot day in 2023 was 28 March (day 87). If everyone lived like the Danes, how many planets would we need?", options: [
        ["About 4.2", true, "$365/87 = 4.2$: 'more than four planets', as the lecture says."],
        ["About 0.24", false, "That is $87/365$; invert it."],
        ["About 1.7", false, "1.7 is the world average."],
        ["About 3", false, "Three planets would put the date around 1 May."],
      ] },
      { q: "Why did Earth Overshoot Day jump from 3 August (2019) to 16 August in 2020?", options: [
        ["The COVID crisis: people stopped flying and travelling, so the footprint fell for a year", true, "After 2020 the trend returned (3 August 2021, 1 August 2022)."],
        ["Biocapacity was recalculated", false, "The lecture attributes the jump to COVID; the following years returned to the trend."],
        ["A leap year adds days", false, "A leap year adds one day, not thirteen."],
        ["Massive reforestation", false, "No such event; the drop came from reduced activity."],
      ] },
      { q: "What is the main limitation of the ecological footprint as an absolute sustainability metric?", options: [
        ["It only covers land use and CO$_2$ emissions, not all relevant environmental impacts", true, "Both are central drivers, but chemicals, nutrients, water and others are missing."],
        ["It has no absolute boundary", false, "It has one: the available biocapacity."],
        ["It ignores imports", false, "It takes a consumption-based life cycle view, including impacts abroad."],
        ["It can only be calculated for products", false, "It is mostly used for nations and the planet."],
      ] },
    ],
    sbti: [
      { q: "Which emissions are scope 2 in the Greenhouse Gas Protocol?", options: [
        ["Emissions from purchased electricity, steam, heating and cooling", true, "Scope 2 has its own category because energy is so central for greenhouse gases."],
        ["Direct emissions from the company's own facilities and vehicles", false, "That is scope 1: the emissions at the company's own facilities."],
        ["Emissions in the rest of the value chain, e.g. purchased goods and use of sold products", false, "That is scope 3: the rest of the value chain, upstream and downstream."],
        ["Emissions avoided by the company's products", false, "Avoided emissions are not a scope."],
      ] },
      { q: "SBTi requires at least a 4.2% <em>linear</em> annual contraction. What total reduction does that give after 10 years?", options: [
        ["42% of the base-year emissions", true, "Linear: $E_{10} = E_0 (1 - 0.042 \\times 10) = 0.58\\,E_0$."],
        ["35%", false, "That is compounding: $1 - 0.958^{10} = 0.35$. A linear contraction takes 4.2% of the base year each year."],
        ["50%", false, "The lecture links the target to halving by 2030, but 10 years at 4.2% give 42%."],
        ["4.2%", false, "4.2% is the contraction per year; over ten years it adds up to 42%."],
      ] },
      { q: "A company commits to $-30\\%$ absolute emissions while its sales grow by 50% over the same period. How much must its emissions per product (intensity) fall?", options: [
        ["To $0.7/1.5 = 0.47$ of today: a 53% cut in intensity", true, "$E = i \\cdot Q$, so $i_1/i_0 = (E_1/E_0)/(Q_1/Q_0) = 0.7/1.5$."],
        ["By 30%", false, "With 50% more sales, a 30% intensity cut leaves emissions at $0.7 \\times 1.5 = 1.05$: 5% higher."],
        ["By 80%", false, "That adds the percentages; the factors must be divided."],
        ["By 20%", false, "That subtracts growth from the target; check $E_1/E_0 = (i_1/i_0) \\cdot 1.5$."],
      ] },
      { q: "SBTi's 'absolute contraction approach' corresponds to which sharing principle?", options: [
        ["Grandfathering: all companies reduce by the same percentage from their baseline", true, "That is why the baseline emissions matter so much in SBTi."],
        ["Equal per capita", false, "Companies have no 'capita'; the share is tied to their own base-year emissions."],
        ["Final consumption expenditure", false, "Spending does not enter the absolute contraction."],
        ["Capability to reduce", false, "The sectoral approach is inspired by ability to reduce, but within a sector the contraction is grandfathering."],
      ] },
      { q: "When must a company include scope 3 in its SBTi target, and how much of it?", options: [
        ["If scope 3 is more than 40% of total emissions, at least 67% of scope 3 must be covered", true, "Slide 'Setting targets': 95% of scope 1 and 2, minimum 67% of scope 3 if it exceeds 40% of the total."],
        ["Always, 100%", false, "The rule has a threshold (40%) and a minimum coverage (67%)."],
        ["Never, scope 3 is voluntary", false, "Scope 3 is required when it is significant."],
        ["If scope 3 exceeds 67%, then 40% must be covered", false, "The numbers are swapped: the threshold is 40% of the total, the minimum coverage 67% of scope 3."],
      ] },
      { q: "HeidelbergCement commits to reduce scope 1 emissions 22% per ton of cementitious materials by 2030. What kind of target is that?", options: [
        ["An intensity target: emissions could still rise if production grows", true, "Coca-Cola European Partners, in contrast, set an absolute target (-30% of scope 1, 2 and 3)."],
        ["An absolute target", false, "'Per ton' makes it an intensity target."],
        ["A scope 3 target", false, "It concerns scope 1 (and scope 2, -65% per ton)."],
        ["A net-zero target", false, "Net zero is the long-term goal (90% reduction by 2050 or sooner)."],
      ] },
    ],
    mobility: [
      { q: "In the exercise sheet, cell C6 is $6\\,916\\,000\\,000 \\times 985$ and C7 is $8 \\times 10^9$. What is C8?", options: [
        ["851.5 kg CO$_2$-eq per person and year", true, "C8 = C6/C7: the equal per capita boundary for today's population."],
        ["985 kg per person and year", false, "985 kg applies to 6.916 billion people; with 8 billion the slice is smaller."],
        ["$6.81 \\times 10^{12}$ kg", false, "That is C6, the global boundary."],
        ["1,139 kg per person and year", false, "That is $985 \\times 8/6.916$: the population ratio applied the wrong way round."],
      ] },
      { q: "The gasoline car emits 0.3124 kg per person-km; the Danish footprint is 11,312 kg per person and year; the boundary is 851.5 kg. What is the grandfathering boundary per person-km?", options: [
        ["0.0235 kg", true, "$(0.3124/11\\,312) \\times 851.5 = 0.0235$; equivalently $0.3124/13.3$."],
        ["0.3124 kg", false, "That is the car's impact, not its share."],
        ["0.0066 kg", false, "That is the FCE (economic allocation) boundary."],
        ["4.15 kg", false, "That multiplies by the reduction factor instead of dividing."],
      ] },
      { q: "The EV on wind power emits 0.0677 kg per person-km. What is its ratio under grandfathering (boundary 0.0235)?", options: [
        ["2.9: about 78% better than the gasoline car, but still almost three times over its share", true, "$0.0677/0.0235 = 2.88$, or $(0.0677/0.3124) \\times 13.3$."],
        ["0.35: sustainable", false, "That inverts the ratio; it is impact over boundary, $0.0677/0.0235$."],
        ["13.3", false, "13.3 is the ratio of the gasoline car (the reference)."],
        ["10.3", false, "10.3 is the ratio under FCE (boundary 0.0066)."],
      ] },
      { q: "Which modes are absolutely sustainable under grandfathering in the solution?", options: [
        ["Only the e-bike (0.62) and the bike (0.32)", true, "All car scenarios exceed 1; even the EV on wind is at 2.9, because its manufacturing alone exceeds the boundary."],
        ["All electric cars and the bikes", false, "EVs on EU mix (6.4), PV (3.6) and wind (2.9) are all above 1."],
        ["None", false, "That is the FCE result; under GF the bikes pass."],
        ["Only the bike", false, "The e-bike also passes under GF (0.62); under FCE neither passes."],
      ] },
      { q: "Why is the FCE ('economic allocation') boundary about 3.6 times stricter than the grandfathering boundary in the exercise?", options: [
        ["A person-km by car takes a smaller share of a Dane's spending ($7.8 \\times 10^{-6}$) than of a Dane's carbon footprint ($2.8 \\times 10^{-5}$)", true, "Both boundaries multiply a share by the same 851.5 kg; the car km is more carbon-intensive than average spending, so its spending share is smaller."],
        ["Because FCE uses a lower planetary boundary", false, "Both methods use the same 851.5 kg per person."],
        ["Because the bike is cheaper than the car", false, "The sheet uses the car's cost for the FCE boundary of all modes."],
        ["Because grandfathering ignores Denmark's footprint", false, "Grandfathering is precisely based on Denmark's footprint."],
      ] },
    ],
  };

  /* =====================================================================
     Labs
     ===================================================================== */
  function chart(view, cls) {
    const c = h("canvas", { class: "chart" + (cls ? " " + cls : "") });
    view.append(c);
    return c;
  }
  function verdictBox(view) {
    const v = h("div", { class: "verdict" });
    view.append(v);
    return { el: v, set(tone, html) { v.className = "verdict" + (tone ? " " + tone : ""); v.innerHTML = html; } };
  }

  /* --- 1. IPAT: how much better is enough? (Hauschild 2022, Eqs. 1 to 3) --- */
  function labFactor(el) {
    const { controls, view } = QM.lab(el, {
      title: "How much better is enough? The required technology factor",
      hint: "Set how much the impact must change and how population and affluence grow; the lab solves $I = P \\cdot A \\cdot T$ for the technology factor. The rebound slider is an illustrative extension, not course data: a fraction $R$ of every efficiency gain is taken back by extra consumption.",
    });
    el.classList.add("wide");
    const g1 = QM.group(controls, "Target and drivers");
    const iS = QM.slider(g1, { label: "Impact target $i = I_1/I_0$", min: 0.1, max: 1.5, step: 0.05, value: 0.5, fmt: (v) => fx(v, 2) });
    const pS = QM.slider(g1, { label: "Population growth $p = P_1/P_0$", min: 0.9, max: 1.5, step: 0.01, value: 1.1, fmt: (v) => fx(v, 2) });
    const aS = QM.slider(g1, { label: "Affluence growth $a = A_1/A_0$", min: 0.8, max: 2.5, step: 0.01, value: 1.3, fmt: (v) => fx(v, 2) });
    const nS = QM.slider(g1, { label: "Period (years)", min: 5, max: 40, step: 1, value: 10 });
    const g2 = QM.group(controls, "Rebound (illustrative)");
    const rS = QM.slider(g2, { label: "Rebound $R$", min: 0, max: 0.9, step: 0.05, value: 0, fmt: (v) => QM.pct(v) });
    const btns = QM.btnRow(controls);
    function set(i, p, a, n, r) { iS.set(i); pS.set(p); aS.set(a); nS.set(n); rS.set(r); update(); }
    QM.button(btns, "Climate 2020 to 2030 (Hauschild 2022)", () => set(0.5, 1.1, 1.3, 10, 0));
    QM.button(btns, "Same, with 50% rebound", () => set(0.5, 1.1, 1.3, 10, 0.5));
    QM.button(btns, "Impact constant", () => set(1, 1.1, 1.3, 10, 0));
    QM.button(btns, "-90% by 2050, 8.2 to 10 bn people (growth illustrative)", () => set(0.1, 1.22, 1.8, 30, 0));
    const stats = QM.stats(view, [
      { key: "t", label: "$T_1/T_0$ required" },
      { key: "f", label: "Improvement factor" },
      { key: "y", label: "Cut in $T$ per year" },
      { key: "r", label: "Technical factor with rebound" },
    ]);
    const cv = chart(view);
    const vd = verdictBox(view);
    let cur = null;
    const draw = QM.plot(cv, () => {
      const c = cur || { i: 0.5, p: 1.1, a: 1.3, n: 10, tr: 0.35 };
      const N = 40, P = [], A = [], T = [], I = [];
      for (let k = 0; k <= N; k++) {
        const s = k / N, yr = 2020 + s * c.n;
        P.push([yr, Math.pow(c.p, s)]); A.push([yr, Math.pow(c.a, s)]);
        T.push([yr, Math.pow(c.tr, s)]); I.push([yr, Math.pow(c.i, s)]);
      }
      return {
        x: { min: 2020, max: 2020 + c.n, label: "year", fmt: (v) => String(Math.round(v)) },
        y: { min: 0, label: "index (start = 1)" },
        series: [
          { points: P, color: "tech", label: "P" },
          { points: A, color: "formal", label: "A" },
          { points: T, color: "hi", label: "T needed" },
          { points: I, color: "ink", dash: true, label: "I target" },
        ],
        marks: [{ y: 1, color: "muted" }],
        legend: true,
      };
    });
    function update() {
      const i = iS.value, p = pS.value, a = aS.value, n = nS.value, R = rS.value;
      const tr = i / (p * a), F = 1 / tr;
      const perYear = 1 - Math.pow(tr, 1 / n);
      const Ftech = F > 1 ? Math.pow(F, 1 / (1 - R)) : F;
      cur = { i, p, a, n, tr };
      stats.set("t", fx(tr, 3), tr < 1 ? "bad" : "good");
      stats.set("f", F > 1 ? "factor " + fmt(F, 3) : "none needed", F > 1 ? "warn" : "good");
      stats.set("y", perYear > 0 ? QM.pct(perYear, 1) : "0%");
      stats.set("r", F > 1 ? "factor " + fmt(Ftech, 3) : "none needed", R > 0 && F > 1 ? "bad" : "");
      // Lighting (lecture 1): about 0.1 to about 200 lm/W in roughly two centuries: 2000^(1/20) = 1.46 per decade.
      const perDecade = Math.pow(F, 10 / n);
      let msg;
      if (F <= 1) msg = "<b>No improvement in technology is needed:</b> population and affluence grow less than the impact may grow. That is not the world of the lecture, where impact must fall while both drivers grow.";
      else {
        msg = "<b>The technology factor must fall to " + fx(tr, 2) + " of today's value: a factor " + fmt(F, 3) + " in " + n + " years</b>, about " + QM.pct(perYear, 1) + " per year across the whole economy. ";
        msg += "That is an improvement of " + fmt(perDecade, 3) + " per decade; lighting, one of the fastest technologies in history, managed about 1.46 per decade (a factor 2000 in roughly two centuries). ";
        if (R > 0) msg += "With a rebound of " + QM.pct(R) + ", only part of each gain reduces impact, so the <b>technology itself must improve by a factor " + fmt(Ftech, 3) + "</b>. This is why the lecture says $A$ and $T$ are not independent.";
        else msg += "Add a rebound to see why efficiency alone is a moving target.";
      }
      vd.set(F <= 1 ? "good" : R >= 0.5 || F > 5 ? "bad" : "warn", msg.replace(/\$A\$/g, "A").replace(/\$T\$/g, "T"));
      draw();
    }
    [iS, pS, aS, nS, rS].forEach((s) => (s.onchange = update));
    update();
  }

  /* --- 2. Boundary, zone of uncertainty and threshold (Steffen et al. 2015, Fig. 1 and Table 1) --- */
  const ZONE_PRESETS = {
    co2: { label: "Climate change: CO2 concentration", unit: "ppm", b: 350, u: 450, lo: 250, hi: 600, now: 420, marks: [[280, "pre-industrial"], [396.5, "2013"]] },
    rf: { label: "Climate change: energy imbalance", unit: "W/m²", b: 1.0, u: 1.5, lo: 0, hi: 4, now: 2.3, marks: [] },
    n: { label: "Nitrogen: industrial and biological fixation", unit: "Tg N/yr", b: 62, u: 82, lo: 0, hi: 200, now: 150, marks: [] },
    water: { label: "Freshwater: consumptive blue water use", unit: "km³/yr", b: 4000, u: 6000, lo: 0, hi: 8000, now: 2600, marks: [] },
  };
  function labZones(el) {
    const { controls, view } = QM.lab(el, {
      title: "Boundary, zone of uncertainty and the unknown threshold",
      hint: "Pick a control variable (values from Steffen et al. 2015, Table 1; CO2 today from lecture 2), move the pressure and the hidden threshold. The response curve is illustrative: it only shows the shape of Process X (sharp threshold) and Process Y (gradual, no global threshold).",
    });
    el.classList.add("wide");
    const pre = QM.select(controls, { label: "Control variable", options: Object.keys(ZONE_PRESETS).map((k) => [k, ZONE_PRESETS[k].label]), value: "co2" });
    const P = () => ZONE_PRESETS[pre.value] || ZONE_PRESETS.co2;
    const xS = QM.slider(controls, {
      label: "Pressure (control variable)", min: 0, max: 1000, step: 1, value: 486,
      map: (r) => P().lo + (r / 1000) * (P().hi - P().lo),
      unmap: (v) => Math.round(((v - P().lo) / (P().hi - P().lo)) * 1000),
      fmt: (v) => fmt(v, 3) + " " + P().unit,
    });
    const tS = QM.slider(controls, { label: "Where the threshold really is (unknown in practice)", min: 0, max: 100, step: 5, value: 60, fmt: (v) => v + "% into the zone" });
    const kind = QM.seg(controls, { label: "Type of process", options: [["X", "Process X: global threshold"], ["Y", "Process Y: no global threshold"]], value: "X" });
    const stats = QM.stats(view, [{ key: "zone", label: "Zone" }, { key: "p", label: "Position $p$" }, { key: "thr", label: "Threshold crossed?" }]);
    const cv = chart(view);
    const vd = verdictBox(view);
    const theta = () => P().b + (tS.value / 100) * (P().u - P().b);
    function resp(x) {
      const c = P();
      if (kind.value === "Y") { const s = (x - c.lo) / (c.hi - c.lo); return 1 - 0.8 * s * s; }
      const w = (c.u - c.b) / 12;
      return 1 - 0.8 / (1 + Math.exp(-(x - theta()) / w));
    }
    const draw = QM.plot(cv, () => {
      const c = P(), pts = [];
      for (let k = 0; k <= 160; k++) { const x = c.lo + (k / 160) * (c.hi - c.lo); pts.push([x, resp(x)]); }
      const marks = [{ x: c.b, label: "boundary", color: "ok", dash: false }];
      if (kind.value === "X") marks.push({ x: theta(), label: "threshold", color: "bad" });
      c.marks.forEach(([x, l]) => marks.push({ x, label: l, color: "muted" }));
      return {
        x: { min: c.lo, max: c.hi, label: c.label + " (" + c.unit + ")" },
        y: { min: 0, max: 1.1, label: "Earth system response (illustrative)", ticks: [0, 0.5, 1] },
        series: [{ points: pts, color: "ink", width: 2.4 }],
        bands: [{ x0: c.lo, x1: c.b, color: "ok", alpha: 0.16 }, { x0: c.b, x1: c.u, color: "warn", alpha: 0.2 }, { x0: c.u, x1: c.hi, color: "bad", alpha: 0.16 }],
        marks,
        dots: [{ x: xS.value, y: resp(xS.value), label: "pressure", color: "accent" }],
      };
    });
    function update() {
      const c = P(), x = xS.value, p = (x - c.b) / (c.u - c.b), z = zoneOf(p);
      const crossed = kind.value === "X" ? x > theta() : null;
      stats.set("zone", ZONE_TXT[z], z === "safe" ? "good" : z === "zone" ? "warn" : "bad");
      stats.set("p", fx(p, 2));
      stats.set("thr", crossed == null ? "no global threshold" : crossed ? "yes" : "no", crossed ? "bad" : crossed == null ? "" : "good");
      let msg;
      if (z === "safe") msg = "<b>Inside the safe operating space.</b> Whatever the true threshold position within the zone of uncertainty, the pressure is below it (Result 7.10). Move the threshold slider: nothing changes.";
      else if (z === "zone") msg = "<b>In the zone of uncertainty.</b> " + (kind.value === "X" ? "Whether the threshold has been crossed depends on where it really lies: with the threshold " + tS.value + "% into the zone it is " + (crossed ? "<b>crossed</b>" : "not yet crossed") + ". We cannot know which, so the risk grows the further we go." : "For a Process Y there is no single global threshold; the further into the zone, the more resilience is eroded and the more local thresholds are crossed.");
      else msg = "<b>Beyond the zone of uncertainty: high risk.</b> Any threshold inside the zone has been passed, wherever it lies. Crossing does not mean instant collapse, but a high probability of dramatic, possibly irreversible change.";
      if (pre.value === "rf" && Math.abs(x - 2.3) < 0.06) msg += " The current value 2.3 W/m² (uncertainty 1.1 to 3.3) puts climate change beyond the zone by this control variable.";
      vd.set(z === "safe" ? "good" : z === "zone" ? "warn" : "bad", msg);
      draw();
    }
    pre.onchange = () => { xS.set(P().now); update(); };
    xS.onchange = update; tS.onchange = update; kind.onchange = update;
    xS.set(P().now);
    update();
  }

  /* --- 3. Planetary boundaries status chart (Steffen et al. 2015, Table 1 and Fig. 3) --- */
  function labPbStatus(el) {
    const { controls, view } = QM.lab(el, {
      title: "Where do we stand? The planetary boundaries status chart",
      hint: "Each bar is the normalised position of one control variable: 0 at the boundary, 1 at the far end of the zone of uncertainty (green below 0, amber in the zone, red beyond). Values from Steffen et al. (2015), Table 1. Pick a variable to see it on its own scale.",
    });
    el.classList.add("wide");
    const row = h("div", { class: "as-row" });
    controls.append(row);
    const sel = QM.select(row, { label: "Control variable", options: PB.map((v) => [v.id, v.proc + ": " + v.cv]), value: "co2" });
    const ext = QM.seg(row, { label: "Extinction rate within 100 to 1000 E/MSY", options: [["100", "100"], ["316", "316 (geometric middle)"], ["1000", "1000"]], value: "316" });
    const today = QM.toggle(controls, { label: "Use today's CO2 concentration (above 420 ppm, lecture 2) instead of 396.5 ppm (2013)", value: false });
    const stats = QM.stats(view, [{ key: "proc", label: "Processes beyond the boundary (Fig. 3 variables)" }, { key: "high", label: "Variables beyond the zone" }, { key: "safe", label: "Variables inside" }]);
    const cvBars = chart(view, "tall");
    const detail = h("div", { class: "panel-title as-gap", text: "" });
    view.append(detail);
    const cvOne = chart(view, "short");
    const vd = verdictBox(view);
    const tableBox = h("div", { class: "table-wrap" });
    view.append(tableBox);
    const curOf = (v) => (v.id === "co2" && today.value ? 420 : v.id === "emsy" ? parseFloat(ext.value) : v.cur);
    const drawBars = QM.bars(cvBars, () => ({
      bars: PB.map((v) => { const p = pbPos(v, curOf(v)); return { label: v.short, value: p, color: ZONE_COL[zoneOf(p)] }; }),
      y: { label: "position: 0 = boundary, 1 = end of zone", fmt: (x) => fx(x, 1) },
      marks: [{ y: 0, label: "boundary", color: "ok" }, { y: 1, label: "end of zone", color: "bad" }],
    }));
    const drawOne = QM.plot(cvOne, () => {
      const v = PB.find((q) => q.id === sel.value) || PB[0];
      const t = (x) => (v.log ? Math.log10(x) : x);
      const lo = t(v.lo), hi = t(v.hi), b = t(v.b), u = t(v.u), c = t(curOf(v));
      const bands = v.u > v.b
        ? [{ x0: lo, x1: b, color: "ok", alpha: 0.18 }, { x0: b, x1: u, color: "warn", alpha: 0.22 }, { x0: u, x1: hi, color: "bad", alpha: 0.18 }]
        : [{ x0: lo, x1: u, color: "bad", alpha: 0.18 }, { x0: u, x1: b, color: "warn", alpha: 0.22 }, { x0: b, x1: hi, color: "ok", alpha: 0.18 }];
      const series = v.range ? [{ points: [[t(v.range[0]), 0.5], [t(v.range[1]), 0.5]], color: "ink", width: 4 }] : [];
      return {
        x: { min: lo, max: hi, label: v.cv + " (" + v.unit + (v.log ? ", log scale" : "") + ")", fmt: v.log ? (z) => fmt(Math.pow(10, z), 2) : undefined },
        y: { min: 0, max: 1, ticks: [] },
        bands, series,
        marks: [{ x: b, label: "boundary", color: "ok", dash: false }],
        dots: [{ x: c, y: 0.5, label: "now: " + fmt(curOf(v), 3), color: "accent", r: 6 }],
      };
    });
    function update() {
      const procs = new Set(); let high = 0, safe = 0;
      PB.forEach((v) => {
        const p = pbPos(v, curOf(v));
        if (p > 1) high++; if (p <= 0) safe++;
        if (v.fig3 && p > 0) procs.add(v.proc);
      });
      stats.set("proc", String(procs.size), procs.size >= 4 ? "bad" : "warn");
      stats.set("high", String(high), "bad");
      stats.set("safe", String(safe), "good");
      const v = PB.find((q) => q.id === sel.value) || PB[0];
      const x = curOf(v), p = pbPos(v, x), z = zoneOf(p);
      detail.textContent = v.proc + ": " + v.cv;
      const zoneTxt = v.u > v.b ? fmt(v.b, 3) + " to " + fmt(v.u, 3) : fmt(v.b, 3) + " down to " + fmt(v.u, 3);
      let msg = "<b>" + v.proc + "</b>, " + v.cv + ": boundary " + fmt(v.b, 3) + " " + v.unit + " (zone " + zoneTxt + "), now " + (v.range && v.id !== "emsy" ? fmt(x, 3) + " (" + v.range.join(" to ") + ")" : fmt(x, 3)) + " " + v.unit + ". Position $p$ = " + fx(p, 2) + ": <b>" + ZONE_TXT[z] + "</b>. ";
      const notes = {
        co2: "Fig. 3 uses this variable for climate change, which is why climate change shows as amber there.",
        rf: "By radiative forcing, climate change is far beyond the zone. Steffen et al. call it the more inclusive variable (all greenhouse gases, aerosols); it is not the one drawn in Fig. 3.",
        emsy: "The extinction rate is evaluated on a log scale (the zone spans a factor 10). Even the lower estimate of 100 E/MSY is at the far end of the zone. The aspirational goal is about 1 E/MSY, the background rate.",
        bii: "BII has only been estimated for southern Africa, so Fig. 3 shows this part of biosphere integrity in grey (not quantified globally).",
        arag: "Inside the boundary; it would stay inside if the 350 ppm CO2 boundary were respected.",
        pglob: "The global P flow is in the zone, but the regional boundary for fertiliser use is far exceeded; Fig. 3 shows P in red.",
        preg: "A few agricultural regions with very high P application cause most of the transgression; redistributing P would help.",
        n: "The most transgressed quantified boundary. As for P, a few regions with very high application rates dominate.",
        land: "Weighted average of the biome boundaries (tropical 85%, temperate 50%, boreal 85% of potential forest).",
        water: "Globally inside; the basin-level boundaries (monthly withdrawal limits) are exceeded in many river basins (Fig. 2 of the paper).",
        aod: "Regional only (South Asian monsoon); there is no global aerosol boundary, so Fig. 3 shows aerosols in grey.",
      };
      msg += notes[v.id] || "";
      vd.set(z === "safe" ? "good" : z === "zone" ? "warn" : "bad", msg.replace("$p$", "p"));
      // table
      const t = h("table", { class: "dt" });
      t.innerHTML = "<thead><tr><th>Process</th><th>Control variable</th><th class='num'>Boundary</th><th class='num'>Now</th><th class='num'>p</th><th>Status</th></tr></thead>";
      const tb = h("tbody");
      PB.forEach((q) => {
        const xx = curOf(q), pp = pbPos(q, xx), zz = zoneOf(pp);
        const tr = h("tr", { class: q.id === v.id ? "on" : "" });
        tr.innerHTML = "<td>" + q.proc + "</td><td>" + q.cv + "</td><td class='num'>" + fmt(q.b, 3) + "</td><td class='num'>" + fmt(xx, 3) + "</td><td class='num'>" + fx(pp, 2) + "</td><td>" + pill(ZONE_TXT[zz], zz === "safe" ? "ok" : zz === "zone" ? "maybe" : "err") + "</td>";
        tb.append(tr);
      });
      const oz = h("tr"); oz.innerHTML = "<td>Stratospheric ozone depletion</td><td>O3 concentration (DU)</td><td class='num'>275.5</td><td class='num'>about 200 *</td><td class='num'></td><td>" + pill("safe globally", "ok") + "</td>"; tb.append(oz);
      const ne = h("tr"); ne.innerHTML = "<td>Novel entities</td><td>no control variable yet</td><td class='num'></td><td class='num'></td><td class='num'></td><td>" + pill("not quantified", "mute") + "</td>"; tb.append(ne);
      t.append(tb);
      tableBox.innerHTML = "";
      tableBox.append(t, h("p", { class: "as-note", text: "* Ozone: the boundary (less than 5% below 290 DU) is only transgressed over Antarctica in the austral spring, when the concentration drops to about 200 DU." }));
      drawBars(); drawOne();
    }
    sel.onchange = update; ext.onchange = update; today.onchange = update;
    update();
  }

  /* Per-person climate space options: the exercise's steady-state boundary (sheet "Absolute
     sustainability", C6 to C8) and the SSP1-1.9 pathway of Heide et al. (2023), Table 5. */
  const BUDGETS = [
    ["ex", "Steady state, as in the exercise: 985 kg × 6.916 bn / 8 bn = 851.5 kg"],
    ["2020", "SSP1-1.9 pathway, 2020: 6.68 t (Heide et al.)"],
    ["2030", "SSP1-1.9 pathway, 2030: 3.61 t"],
    ["2040", "SSP1-1.9 pathway, 2040: 1.90 t"],
    ["2050", "SSP1-1.9 pathway, 2050: 0.86 t"],
  ];
  const budgetKg = (k) => (k === "ex" ? SOS_985 / POP_2022 : HEIDE_T5[k].pc * 1000);

  /* --- 4. AESA calculator: a person's transport share of the climate space --- */
  function labAesa(el) {
    const { controls, view } = QM.lab(el, {
      title: "AESA calculator: how much commuting fits in your share?",
      hint: "Step 1: the per-person climate space. Step 2: the share of it given to personal transport (Heide et al., Table 3: 9.5% with the sustainable consumption pattern, 8.1% average spending). Step 3: the LCA impact per person-km (exercise scenario totals) times the distance per year (illustrative). Step 4: the ratio.",
    });
    el.classList.add("wide");
    const g1 = QM.group(controls, "1. Boundary per person");
    const bud = QM.select(g1, { options: BUDGETS, value: "ex" });
    const g2 = QM.group(controls, "2. Share for transport");
    const shS = QM.slider(g2, { label: "Share of the person's space", min: 1, max: 30, step: 0.1, value: 9.5, fmt: (v) => fx(v, 1) + "%" });
    const sb = QM.btnRow(g2);
    QM.button(sb, "9.5% (sustainable consumption)", () => { shS.set(9.5); update(); });
    QM.button(sb, "8.1% (average spending)", () => { shS.set(8.1); update(); });
    const g3 = QM.group(controls, "3. Activity (LCA)");
    const mode = QM.select(g3, { label: "Transport mode", options: MODES.map((m) => [m.id, m.name]), value: "eveu" });
    const kmS = QM.slider(g3, { label: "Distance per year (illustrative)", min: 0, max: 30000, step: 500, value: 10000, fmt: (v) => QM.fixed(v) + " km" });
    const stats = QM.stats(view, [
      { key: "b", label: "Space per person" },
      { key: "s", label: "Share for transport" },
      { key: "i", label: "Impact of the activity" },
      { key: "r", label: "Ratio (ASR)" },
      { key: "k", label: "Km per year within the share" },
    ]);
    const cv = chart(view);
    const vd = verdictBox(view);
    let S = 0, KM = 10000;
    const draw = QM.bars(cv, () => ({
      bars: MODES.map((m) => ({ label: m.short, value: m.total * KM, color: m.id === mode.value ? "accent" : m.car ? "lo" : "ok" })),
      y: { label: "kg CO2-eq per year", min: 0 },
      marks: [{ y: S, label: "transport share " + fmt(S, 3) + " kg", color: "bad" }],
    }));
    function update() {
      const b = budgetKg(bud.value), share = shS.value / 100, m = modeById(mode.value) || MODES[0];
      KM = kmS.value; S = b * share;
      const I = m.total * KM, r = KM > 0 ? I / S : 0, kmMax = S / m.total;
      stats.set("b", fmt(b, 4) + " kg/yr");
      stats.set("s", fmt(S, 3) + " kg/yr");
      stats.set("i", fmt(I, 3) + " kg/yr");
      stats.set("r", KM > 0 ? fmt(r, 3) : "-", KM > 0 ? ratioTone(r) : "");
      stats.set("k", QM.fixed(kmMax) + " km", kmMax >= KM ? "good" : "bad");
      let msg = "<b>" + m.name + ", " + QM.fixed(KM) + " km per year:</b> " + fmt(m.total, 3) + " kg per person-km × " + QM.fixed(KM) + " km = " + fmt(I, 3) + " kg, against a transport share of " + fmt(b, 4) + " kg × " + fx(shS.value, 1) + "% = " + fmt(S, 3) + " kg. ";
      if (KM === 0) msg = "<b>No travel, no impact.</b> Set a distance to compare the impact with the share.";
      else if (r <= 1) msg += "Ratio " + fmt(r, 3) + ": <b>within the share</b>. You could travel up to " + QM.fixed(kmMax) + " km per year this way.";
      else msg += "Ratio " + fmt(r, 3) + ": <b>" + fmt(r, 3) + " times over the share</b>; the impact must fall by " + QM.pct(1 - 1 / r) + ", or the distance to " + QM.fixed(kmMax) + " km per year.";
      if (bud.value !== "ex" && KM > 0) msg += " With the pathway budget, compare 2020 with 2050: the same trip goes from " + fmt(I / (HEIDE_T5[2020].pc * 1000 * share), 2) + " to " + fmt(I / (HEIDE_T5[2050].pc * 1000 * share), 2) + " times the share.";
      vd.set(KM === 0 ? "" : r <= 1 ? "good" : r <= 3 ? "warn" : "bad", msg);
      draw();
    }
    bud.onchange = update; shS.onchange = update; mode.onchange = update; kmS.onchange = update;
    update();
  }

  /* --- 5. Sharing principles between countries ("World carbon footprint" sheet) --- */
  const COMPARE = ["DNK", "USA", "QAT", "CHN", "DEU", "SWE", "BRA", "IND", "NGA"];
  function labCountries(el) {
    const { controls, view } = QM.lab(el, {
      title: "Same planet, different cuts: sharing principles between countries",
      hint: "Country footprints and GDP per person from the exercise's 'World carbon footprint' sheet (118 countries, 7.28 billion people). EPC: everybody gets the same. GF: each country keeps its share of today's emissions. CR: an illustrative version of capability to reduce, with each person's share inversely proportional to the country's GDP per person. All three hand out the same total.",
    });
    el.classList.add("wide");
    const row = h("div", { class: "as-row" });
    controls.append(row);
    const cSel = QM.select(row, { label: "Country", options: CTRY_OPTIONS, value: "DNK" });
    const bud = QM.select(row, { label: "Climate space per person (world average)", options: BUDGETS.filter((b) => b[0] === "ex" || b[0] === "2020" || b[0] === "2050"), value: "ex" });
    const stats = QM.stats(view, [
      { key: "f", label: "Footprint per person" },
      { key: "epc", label: "EPC: reduction factor" },
      { key: "gf", label: "GF: reduction factor" },
      { key: "cr", label: "CR (illustrative): factor" },
    ]);
    const cv = chart(view);
    const vd = verdictBox(view);
    const tableBox = h("div", { class: "table-wrap" });
    view.append(tableBox);
    let bars = [];
    const draw = QM.bars(cv, () => ({ bars, y: { label: "required reduction factor", min: 0 }, marks: [{ y: 1, label: "already within the share", color: "ok" }] }));
    function shares(iso, b) {
      const c = CTRY[iso], F = c.F;
      const epc = b, gf = (F * b) / WORLD.F, cr = (b * (1 / c.gdpUsd)) / WORLD.meanInvGdp;
      return { F, epc, gf, cr, fe: F / epc, fg: F / gf, fc: F / cr };
    }
    function update() {
      const b = budgetKg(bud.value), iso = cSel.value in CTRY ? cSel.value : "DNK", s = shares(iso, b), c = CTRY[iso];
      stats.set("f", fmt(s.F / 1000, 3) + " t");
      stats.set("epc", fmt(s.fe, 3), ratioTone(s.fe));
      stats.set("gf", fmt(s.fg, 3), ratioTone(s.fg));
      stats.set("cr", fmt(s.fc, 3), ratioTone(s.fc));
      bars = [
        { label: "EPC", value: s.fe, color: "tech" },
        { label: "GF", value: s.fg, color: "warn" },
        { label: "CR (illustr.)", value: s.fc, color: "formal" },
      ];
      const order = [["EPC", s.fe], ["GF", s.fg], ["CR", s.fc]].sort((a, z) => a[1] - z[1]);
      let msg = "<b>" + c.name + "</b> (" + fmt(s.F / 1000, 3) + " t per person, GDP " + QM.fixed(c.gdpUsd) + " US$ PPP per person). Allowance per person: EPC " + fmt(s.epc, 3) + " kg, GF " + fmt(s.gf, 3) + " kg, CR " + fmt(s.cr, 3) + " kg. ";
      msg += "The most lenient principle for this country is <b>" + order[0][0] + "</b> (factor " + fmt(order[0][1], 3) + "), the strictest <b>" + order[2][0] + "</b> (factor " + fmt(order[2][1], 3) + "). ";
      msg += "Under GF every country needs the same factor, " + fmt(WORLD.F / b, 3) + " (world mean " + fmt(WORLD.F / 1000, 3) + " t over this budget): Result 7.17.";
      msg += " The CR column uses the simplest reading of 'negatively correlated with GDP per capita' (inversely proportional), a deliberately strong choice: rich countries get very little space under it.";
      vd.set(s.fe <= 1 && s.fg <= 1 ? "good" : "warn", msg);
      const t = h("table", { class: "dt" });
      t.innerHTML = "<thead><tr><th>Country</th><th class='num'>Footprint (t)</th><th class='num'>EPC factor</th><th class='num'>GF factor</th><th class='num'>CR factor (illustr.)</th></tr></thead>";
      const tb = h("tbody");
      const list = COMPARE.indexOf(iso) < 0 ? [iso].concat(COMPARE) : COMPARE;
      list.forEach((k) => {
        const q = shares(k, b);
        const tr = h("tr", { class: k === iso ? "on" : "" });
        tr.innerHTML = "<td>" + CTRY[k].name + "</td><td class='num'>" + fmt(q.F / 1000, 3) + "</td><td class='num'>" + fmt(q.fe, 3) + "</td><td class='num'>" + fmt(q.fg, 3) + "</td><td class='num'>" + fmt(q.fc, 3) + "</td>";
        tb.append(tr);
      });
      t.append(tb);
      tableBox.innerHTML = "";
      tableBox.append(t);
      draw();
    }
    cSel.onchange = update; bud.onchange = update;
    update();
  }

  /* --- 6. The human needs principle: peanuts and a T-shirt (Heide et al. 2023, Eqs. 1 and 3) --- */
  function labNeeds(el) {
    const { controls, view } = QM.lab(el, {
      title: "Sharing by human needs: peanuts and a T-shirt",
      hint: "SoSOS = (space per person in the year) × (sector share) × (the product's part of that sector). Space per person from Heide et al., Table 5; sector shares from Table 3 and the text; the product's part is back-calculated from the paper's 2020 results (peanuts: 23.9% of a day's reference intake; T-shirt: 4.32% of the clothing share at 4 kg of new clothes per year). Actual impacts: 0.23 kg (peanuts) and 5.43 kg (T-shirt).",
    });
    el.classList.add("wide");
    const prod = QM.seg(controls, { label: "Product", options: [["peanuts", "100 g peanuts"], ["tshirt", "Cotton T-shirt"]], value: "peanuts" });
    const year = QM.seg(controls, { label: "Year (SSP1-1.9 space per person)", options: [["2020", "2020"], ["2030", "2030"], ["2040", "2040"], ["2050", "2050"]], value: "2020" });
    const shS = QM.slider(controls, { label: "Sector share of the person's space", min: 0.5, max: 40, step: 0.1, value: 9.6, fmt: (v) => fx(v, 1) + "%" });
    const sb = QM.btnRow(controls);
    const presetBox = h("div");
    sb.append(presetBox);
    const amount = QM.seg(controls, { label: "New clothing per person and year (T-shirt only)", options: [["4", "4 kg (needed, Millward-Hopkins et al.)"], ["10.9", "10.9 kg (Danish level)"]], value: "4" });
    const stats = QM.stats(view, [{ key: "pc", label: "Space per person" }, { key: "sos", label: "SoSOS of the product" }, { key: "act", label: "Actual impact" }, { key: "r", label: "Ratio" }]);
    const cv = chart(view, "short");
    const vd = verdictBox(view);
    const other = h("div", { class: "table-wrap" });
    view.append(other);
    function sosFor(y, shareFrac) {
      const pc = HEIDE_T5[y].pc * 1000;
      if (prod.value === "peanuts") return (pc * shareFrac / 365) * PEANUT_COVER;
      return pc * shareFrac * TSHIRT_FRACTION * (TSHIRT.need / parseFloat(amount.value));
    }
    const actual = () => (prod.value === "peanuts" ? PEANUT.actual : TSHIRT.actual);
    function presets() {
      presetBox.innerHTML = "";
      const list = prod.value === "peanuts"
        ? [[9.6, "9.6% FHN (EAT-Lancet)"], [6, "6% Danish food spending"], [22.5, "22.5% average of 11 countries"], [14, "14% (low end)"], [38, "38% (high end)"]]
        : [[2.6, "2.6% FHN (Table 3)"], [2.2, "2.2% average spending"], [0.6, "0.6% (low end)"], [5, "5% (high end)"]];
      list.forEach(([v, l]) => QM.button(presetBox, l, () => { shS.set(v); update(); }));
    }
    const draw = QM.plot(cv, () => {
      const share = shS.value / 100, pts = ["2020", "2030", "2040", "2050"].map((y) => [Number(y), actual() / sosFor(y, share)]);
      return {
        x: { min: 2018, max: 2052, label: "year", ticks: [2020, 2030, 2040, 2050], fmt: (v) => String(v) },
        y: { min: 0, label: "sustainability ratio" },
        series: [{ points: pts, color: "accent" }],
        dots: pts.map((p) => ({ x: p[0], y: p[1], color: p[1] <= 1 ? "ok" : "bad", r: 5, label: p[0] === Number(year.value) ? fmt(p[1], 2) : "" })),
        marks: [{ y: 1, label: "ratio 1", color: "bad" }],
      };
    });
    function update() {
      const y = year.value in HEIDE_T5 ? year.value : "2020";
      const share = shS.value / 100, S = sosFor(y, share), A = actual(), r = A / S;
      amount.disable(prod.value !== "tshirt");
      stats.set("pc", fmt(HEIDE_T5[y].pc, 3) + " t/yr");
      stats.set("sos", fmt(S, 3) + " kg");
      stats.set("act", fmt(A, 3) + " kg");
      stats.set("r", fmt(r, 3), ratioTone(r));
      let msg;
      if (prod.value === "peanuts") {
        const fce = PEANUT.sosFCE2020 * HEIDE_T5[y].pc / HEIDE_T5[2020].pc;
        msg = "<b>100 g of peanuts, " + y + ":</b> " + fmt(HEIDE_T5[y].pc * 1000, 4) + " kg × " + fx(shS.value, 1) + "% / 365 × 23.9% = " + fmt(S, 3) + " kg. Ratio " + fmt(A, 2) + " / " + fmt(S, 3) + " = <b>" + fmt(r, 3) + "</b>" + (r <= 1 ? ", within the share." : ", over the share.");
        msg += " For comparison, the FCE principle gives the peanuts " + fmt(fce, 2) + " kg (paper: 0.075 kg in 2020), a ratio of " + fmt(A / fce, 3) + ": cheap food looks unsustainable under FCE.";
      } else {
        msg = "<b>Cotton T-shirt, " + y + ", " + amount.value + " kg of new clothes per year:</b> SoSOS " + fmt(S, 3) + " kg against 5.43 kg, ratio <b>" + fmt(r, 3) + "</b>. ";
        msg += amount.value === "4" ? "Switch to the Danish 10.9 kg: every garment gets 2.7 times less space." : "At the Danish consumption level each garment gets 2.7 times less space than at the needed 4 kg.";
        msg += " Even when climate change is within the share, water, land and marine eutrophication are far over it (table).";
      }
      if (y !== "2020") msg += " The per-person space shrinks from 6.68 t (2020) to " + fmt(HEIDE_T5[y].pc, 3) + " t, so the impact must be " + fx(HEIDE_T5[2020].pc / HEIDE_T5[y].pc, 1) + " times smaller to keep the 2020 ratio.";
      vd.set(ratioTone(r), msg);
      const t = h("table", { class: "dt" });
      const rows = prod.value === "peanuts"
        ? [["Climate change (FHN, 2020)", "0.42 kg CO2-eq", "0.23", "0.56"], ["Marine eutrophication", "1.08E-02 kg N-eq", "7.07E-05", "0.0065"], ["Water resource depletion", "3.88E-02 m3 water eq", "1.75E-02", "0.45"], ["Land use", "5.58 kg C deficit", "2.71", "0.49"]]
        : [["Climate change (FHN, 2020)", "7.5 kg CO2-eq", "5.43", "0.7"], ["Marine eutrophication", "1.4E-03 kg N-eq", "0.06", "41.5"], ["Water resource depletion", "6.2E-03 m3 water eq", "2.24", "361.8"], ["Land use", "1.56 kg C deficit", "26.64", "17.0"]];
      t.innerHTML = "<thead><tr><th>Boundary (paper, 2020, 4 kg clothing)</th><th>SoSOS</th><th class='num'>Actual</th><th class='num'>Ratio</th></tr></thead>";
      const tb = h("tbody");
      rows.forEach((rw) => { const tr = h("tr", { class: parseFloat(rw[3]) <= 1 ? "good" : "bad" }); tr.innerHTML = "<td>" + rw[0] + "</td><td>" + rw[1] + "</td><td class='num'>" + rw[2] + "</td><td class='num'>" + rw[3] + "</td>"; tb.append(tr); });
      t.append(tb);
      other.innerHTML = "";
      other.append(h("div", { class: "panel-title as-gap", text: prod.value === "peanuts" ? "Heide et al., Table 6" : "Heide et al., Table 7" }), t);
      draw();
    }
    prod.onchange = () => { shS.set(prod.value === "peanuts" ? 9.6 : 2.6); presets(); update(); };
    year.onchange = update; shS.onchange = update; amount.onchange = update;
    presets();
    update();
  }

  /* --- 7. Ecological footprint: overshoot day and number of Earths (lecture 4, slides 2 and 3) --- */
  function labOvershoot(el) {
    const { controls, view } = QM.lab(el, {
      title: "Overshoot day calculator",
      hint: "Overshoot day = 365 × biocapacity / footprint. Pick a country overshoot day from the 2023 slide, or set the number of Earths yourself. The chart shows Earth Overshoot Day 2015 to 2023 (lecture 4, slide 2).",
    });
    el.classList.add("wide");
    const pre = QM.select(controls, { label: "Country overshoot day 2023", options: COUNTRY_DAYS.map((c, i) => [String(i), c[0] + ": " + c[2] + " " + MONTHS[c[1] - 1]]), value: "0" });
    const eS = QM.slider(controls, { label: "Footprint / biocapacity (number of Earths)", min: 0.5, max: 10, step: 0.001, value: 1.706, fmt: (v) => fx(v, 2) });
    const stats = QM.stats(view, [{ key: "day", label: "Overshoot day" }, { key: "n", label: "Day of the year" }, { key: "e", label: "Earths needed" }, { key: "c", label: "Year covered by one Earth" }]);
    const cv = chart(view);
    const vd = verdictBox(view);
    let mine = 214;
    const draw = QM.plot(cv, () => {
      const pts = EOD.map(([y, d]) => [y, isoDay(d)]);
      return {
        x: { min: 2014.5, max: 2023.5, label: "year", ticks: EOD.map((e) => e[0]), fmt: (v) => String(v) },
        y: { min: 205, max: 235, label: "Earth Overshoot Day", fmt: (v) => dateOfDay(v) },
        series: [{ points: pts, color: "tech" }],
        dots: pts.map((p) => ({ x: p[0], y: p[1], color: p[0] === 2020 ? "hi" : "tech", r: p[0] === 2020 ? 6 : 4, label: p[0] === 2020 ? "2020: COVID" : "" })),
        marks: mine >= 205 && mine <= 235 ? [{ y: mine, label: "your setting: " + dateOfDay(mine), color: "accent" }] : [],
      };
    });
    function update() {
      const E = eS.value, day = 365 / E;
      mine = Math.round(day);
      if (E <= 1) {
        stats.set("day", "none", "good"); stats.set("n", "-");
      } else {
        stats.set("day", dateOfDay(day), E > 3 ? "bad" : "warn"); stats.set("n", String(Math.round(day)));
      }
      stats.set("e", fx(E, 2));
      stats.set("c", E <= 1 ? "all of it" : QM.pct(1 / E));
      let msg = E <= 1
        ? "<b>No overshoot:</b> the footprint fits within the biocapacity; on this metric the lifestyle is absolutely sustainable. (Jamaica, 20 December, is close: 1.03 Earths.) Remember that the metric covers only land and CO2, and says nothing about social sustainability."
        : "<b>" + fx(E, 2) + " Earths:</b> the year's biocapacity is used up after 365 / " + fx(E, 2) + " = " + Math.round(day) + " days, on <b>" + dateOfDay(day) + "</b>. Only " + QM.pct(1 / E) + " of the year is covered; the rest is overshoot. ";
      if (E > 1) msg += E >= 4 ? "That is the Danish level and above: 'if everybody lived as we do in Denmark, we would need more than four planets'." : E >= 1.6 && E <= 1.8 ? "That is the world average in 2023: 'we are living as if we had 1.7 planets'." : "";
      vd.set(E <= 1 ? "good" : E <= 2 ? "warn" : "bad", msg);
      draw();
    }
    pre.onchange = () => { const c = COUNTRY_DAYS[parseInt(pre.value, 10)] || COUNTRY_DAYS[0]; eS.set(365 / dayOfYear(c[1], c[2])); update(); };
    eS.onchange = update;
    eS.set(365 / dayOfYear(8, 2));
    update();
  }

  /* --- 8. SBTi: absolute contraction versus intensity targets (lecture 4, slide 8) --- */
  function labSbti(el) {
    const { controls, view } = QM.lab(el, {
      title: "Absolute or intensity target? A science based target calculator",
      hint: "Base-year emissions are 100. The absolute target contracts linearly by $r$ of the base year each year (SBTi minimum 4.2%). Sales grow by $g$ per year (illustrative). Compare the absolute target with business as usual and with an intensity target of the same percentage. The scope slider checks the coverage rule: 95% of scope 1 and 2, and at least 67% of scope 3 if scope 3 is more than 40% of the total.",
    });
    el.classList.add("wide");
    const g1 = QM.group(controls, "Target");
    const rS = QM.slider(g1, { label: "Linear contraction $r$ per year", min: 0, max: 10, step: 0.1, value: 4.2, fmt: (v) => fx(v, 1) + "%" });
    const nS = QM.slider(g1, { label: "Years to target year", min: 5, max: 15, step: 1, value: 10 });
    const g2 = QM.group(controls, "Company (illustrative)");
    const gS = QM.slider(g2, { label: "Sales growth $g$ per year", min: -5, max: 15, step: 0.5, value: 5, fmt: (v) => fx(v, 1) + "%" });
    const s3 = QM.slider(g2, { label: "Scope 3 share of total emissions", min: 0, max: 100, step: 1, value: 60, fmt: (v) => v + "%" });
    const stats = QM.stats(view, [
      { key: "abs", label: "Absolute target" },
      { key: "int", label: "Intensity cut needed" },
      { key: "same", label: "Emissions with same-% intensity target" },
      { key: "cov", label: "Minimum coverage of total" },
    ]);
    const cv = chart(view);
    const vd = verdictBox(view);
    let st = { r: 0.042, n: 10, g: 0.05 };
    const draw = QM.plot(cv, () => {
      const A = [], B = [], C = [];
      for (let t = 0; t <= st.n; t++) {
        const lin = Math.max(0, 1 - st.r * t), grow = Math.pow(1 + st.g, t);
        A.push([t, 100 * lin]); B.push([t, 100 * grow]); C.push([t, 100 * lin * grow]);
      }
      return {
        x: { min: 0, max: st.n, label: "years after the base year", fmt: (v) => String(Math.round(v)) },
        y: { min: 0, label: "emissions (base year = 100)" },
        series: [
          { points: B, color: "bad", label: "business as usual", dash: true },
          { points: C, color: "warn", label: "intensity target, same %" },
          { points: A, color: "ok", label: "absolute target", width: 3 },
        ],
        marks: [{ y: 100, color: "muted" }],
        legend: true,
      };
    });
    function update() {
      const r = rS.value / 100, n = nS.value, g = gS.value / 100, sh3 = s3.value / 100;
      st = { r, n, g };
      const target = Math.max(0, 1 - r * n), growth = Math.pow(1 + g, n);
      const iNeeded = target / growth, sameInt = target * growth;
      const cov = sh3 > 0.4 ? 0.95 * (1 - sh3) + 0.67 * sh3 : 0.95 * (1 - sh3);
      stats.set("abs", QM.pct(1 - target) + " cut", "good");
      stats.set("int", QM.pct(1 - iNeeded) + " per product", iNeeded < target ? "warn" : "good");
      stats.set("same", fmt(100 * sameInt, 3), sameInt > target + 1e-9 ? "bad" : "good");
      stats.set("cov", QM.pct(cov), sh3 > 0.4 ? "warn" : "");
      let msg = "<b>" + fx(r * 100, 1) + "% of base-year emissions per year for " + n + " years = " + QM.pct(1 - target) + " absolute reduction</b> (linear; compounded it would be only " + QM.pct(1 - Math.pow(1 - r, n)) + "). ";
      if (g > 0) msg += "With sales growing " + fx(g * 100, 1) + "% a year (×" + fx(growth, 2) + "), the emissions per product must fall by " + QM.pct(1 - iNeeded) + ". An intensity target of the same " + QM.pct(1 - target) + " would leave emissions at " + fmt(100 * sameInt, 3) + ": " + (sameInt >= 1 ? "<b>higher than in the base year</b>." : "only " + QM.pct(1 - sameInt) + " lower.") + " Growth does not enlarge the space.";
      else if (g < 0) msg += "With shrinking sales an intensity target of the same percentage would over-deliver; the absolute target is what the climate sees.";
      else msg += "Without growth, absolute and intensity targets coincide.";
      msg += " Coverage: " + (sh3 > 0.4 ? "scope 3 is " + QM.pct(sh3) + " of the total, so at least 67% of it must be in the target: together with 95% of scope 1 and 2 that is " + QM.pct(cov) + " of all emissions." : "scope 3 is at most 40% of the total, so the target must cover 95% of scope 1 and 2 (" + QM.pct(cov) + " of all emissions).");
      vd.set(g > 0 ? "warn" : "good", msg);
      draw();
    }
    [rS, nS, gS, s3].forEach((s) => (s.onchange = update));
    update();
  }

  /* --- 9. The mobility exercise rebuilt (sheet "Absolute sustainability") --- */
  function labMobility(el) {
    const { controls, view } = QM.lab(el, {
      title: "The mobility exercise: grandfathering and FCE boundaries per person-km",
      hint: "Rebuilds the 'Absolute sustainability' sheet: boundary per person (C8), the country's footprint (F14) and GDP per person (I14), the gasoline car as reference (F15, I15), the two boundaries (F17, I17) and the ratios (rows 27 and 28). Bars: each scenario's footprint per person-km by life cycle stage (rows 35 to 38). Occupancy is an illustrative what-if, not part of the exercise.",
    });
    el.classList.add("wide");
    const g1 = QM.group(controls, "Boundary and reference country");
    const bud = QM.select(g1, { options: BUDGETS, value: "ex" });
    const popS = QM.slider(g1, { label: "World population (steady-state boundary only)", min: 6.916, max: 10, step: 0.01, value: 8, fmt: (v) => fx(v, 2) + " bn" });
    const cSel = QM.select(g1, { label: "Reference country (B14)", options: CTRY_OPTIONS, value: "DNK" });
    const g2 = QM.group(controls, "Reference scenario: gasoline car");
    const lccS = QM.slider(g2, { label: "Life cycle cost per FU (I15)", min: 1, max: 8, step: 0.005, value: LCC_REF_DKK, fmt: (v) => fx(v, 3) + " DKK" });
    const occ = QM.seg(g2, { label: "Persons per car (illustrative what-if)", options: [[1, "1 (as in the exercise)"], [2, "2"]], value: 1 });
    const btn = QM.btnRow(controls);
    QM.button(btn, "Reset to the solution", () => { bud.set("ex", true); popS.set(8); cSel.set("DNK", true); lccS.set(LCC_REF_DKK); occ.set(1, true); update(); });
    const stats = QM.stats(view, [
      { key: "b", label: "Boundary per person (C8)" },
      { key: "f", label: "Reduction factor (F18)" },
      { key: "gf", label: "GF boundary (F17)" },
      { key: "ea", label: "FCE boundary (I17)" },
    ]);
    const cv = chart(view, "tall");
    const vd = verdictBox(view);
    const tableBox = h("div", { class: "table-wrap" });
    view.append(tableBox);
    let GF = 0, EA = 0;
    const impact = (m) => m.st.map((v) => (m.car ? v / occ.value : v));
    const draw = QM.bars(cv, () => ({
      bars: MODES.map((m) => ({ label: m.short, parts: impact(m).map((v, k) => ({ value: v, color: STAGES[k][1], label: STAGES[k][0] })) })),
      y: { label: "kg CO2-eq per person-km", min: 0, fmt: (v) => fx(v, 3) },
      marks: [{ y: GF, label: "GF boundary " + fx(GF, 4), color: "warn" }, { y: EA, label: "FCE boundary " + fx(EA, 4), color: "bad" }],
      legend: true,
    }));
    function update() {
      const steady = bud.value === "ex";
      popS.wrap.style.opacity = steady ? "" : "0.55";
      const b = steady ? SOS_985 / (popS.value * 1e9) : budgetKg(bud.value);
      const iso = cSel.value in CTRY ? cSel.value : "DNK";
      const F = footprintKg(iso), Y = gdpDkk(iso);
      const ref = MODES[0], Iref = ref.total; // F15: the reference is fixed to the gasoline car with one person, as in the sheet
      GF = (Iref / F) * b; // F16 * C8
      EA = (lccS.value / Y) * b; // I16 * C8
      stats.set("b", fmt(b, 4) + " kg/yr");
      stats.set("f", fmt(F / b, 3), F / b > 1 ? "bad" : "good");
      stats.set("gf", fx(GF, 4) + " kg");
      stats.set("ea", fx(EA, 4) + " kg");
      const t = h("table", { class: "dt" });
      t.innerHTML = "<thead><tr><th>Scenario</th><th class='num'>Impact (kg/pkm)</th><th class='num'>Ratio GF</th><th class='num'>Ratio FCE</th></tr></thead>";
      const tb = h("tbody");
      const passGF = [], passEA = [];
      MODES.forEach((m) => {
        const I = m.car ? m.total / occ.value : m.total, rg = I / GF, re = I / EA;
        if (rg <= 1) passGF.push(m.name);
        if (re <= 1) passEA.push(m.name);
        const tr = h("tr", { class: rg <= 1 && re <= 1 ? "good" : "" });
        tr.innerHTML = "<td>" + m.name + (m.car && occ.value > 1 ? " (2 persons)" : "") + "</td><td class='num'>" + fx(I, 4) + "</td><td class='num'>" + ratioPill(rg) + "</td><td class='num'>" + ratioPill(re) + "</td>";
        tb.append(tr);
      });
      t.append(tb);
      tableBox.innerHTML = "";
      tableBox.append(t);
      const isSolution = steady && Math.abs(popS.value - 8) < 1e-9 && iso === "DNK" && Math.abs(lccS.value - LCC_REF_DKK) < 0.003 && occ.value === 1;
      let msg = isSolution ? "<b>This is the solution:</b> C8 = 851.5 kg, F17 = 0.0235 kg and I17 = 0.0066 kg per person-km, ratios 13.3 and 47.3 for the gasoline car. " : "";
      msg += "Within the grandfathering boundary: <b>" + (passGF.length ? passGF.join(", ") : "nothing") + "</b>. Within the FCE boundary: <b>" + (passEA.length ? passEA.join(", ") : "nothing") + "</b>. ";
      const mat = MODES[3].st[0] / (MODES[3].car ? occ.value : 1);
      msg += "The EV's materials stage alone (" + fx(mat, 4) + " kg) is " + fmt(mat / GF, 3) + " times the GF boundary: greener electricity cannot close that gap. ";
      if (!steady) msg += "With the SSP1-1.9 pathway budget the boundary per person is " + fmt(b / 1000, 3) + " t instead of 0.85 t: the verdict depends strongly on the budget and the year. ";
      if (iso !== "DNK") msg += CTRY[iso].name + ": footprint " + fmt(F / 1000, 3) + " t, GDP per person converted to " + QM.fixed(Y) + " DKK at Denmark's PPP rate (the sheet itself would mix currencies here). ";
      if (occ.value > 1) msg += "Two persons per car halve the car impacts per person-km (illustrative; extra weight ignored). ";
      vd.set(passGF.length ? "warn" : "bad", msg);
      draw();
    }
    bud.onchange = update; popS.onchange = update; cSel.onchange = update; lccS.onchange = update; occ.onchange = update;
    update();
  }

  QM.boot("absolute-sustainability", {
    factor: labFactor, zones: labZones, pbstatus: labPbStatus, aesa: labAesa, countries: labCountries,
    needs: labNeeds, overshoot: labOvershoot, sbti: labSbti, mobility: labMobility,
  }, QUIZ);
})();
