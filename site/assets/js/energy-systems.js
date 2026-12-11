/* Week 10, Energy systems and transition / decarbonisation: the course data (the UN life-cycle table as it sits in
   the teacher's exercise workbook, the UN emission pathways, the wind turbine examples of Lecture 2), small models
   (weighted emission factor of a mix, scaling a country to the planet, capital recovery factor), the quiz bank
   and the twelve labs of this page. */
(function () {
  "use strict";
  const h = QM.h;
  const fmt = QM.fmt;

  /* =====================================================================
     Data from the course material
     ===================================================================== */

  /* The 22 technologies of the exercise workbook
     W10_TeachingSession_PlanetaryCO2Boundary_ElectricityTechnologyMix_v3_Abrahamsen.xlsx,
     sheet "Table 14 UN LCA World BAU", rows 3 to 24: A (technology), B (type), and per kWh
       ef  = H  climate change total [kg CO2-eq]        p  = K  freshwater eutrophication [kg P-eq]
       u   = O  ionising radiation [kg U235-eq]          wat = T  dissipated water [m3]
       land = V land use [points]                        sb  = W  minerals and metals [kg Sb-eq]
     (the workbook copies Table 14 of UNECE 2022, region EUR, year 2020).
     lo / hi = the regional range in g CO2-eq per kWh printed in Figure 1 of the UN report (Lecture 1, slide 13). */
  const TECH = [
    { key: "coal", group: "Hard coal", name: "Hard coal, PC, without CCS", short: "Coal", ef: 1.02, lo: 912, hi: 1095, p: 4.89e-4, u: 8.74e-3, wat: 0.123, land: 2.43, sb: 5.25e-7 },
    { key: "coalIgcc", group: "Hard coal", name: "Hard coal, IGCC, without CCS", short: "Coal IGCC", ef: 0.849, lo: 753, hi: 912, p: 4.24e-4, u: 7.47e-3, wat: 7.23e-2, land: 2.06, sb: 5.89e-7 },
    { key: "coalSc", group: "Hard coal", name: "Hard coal, SC, without CCS", short: "Coal SC", ef: 0.953, lo: 850, hi: 1021, p: 4.58e-4, u: 8.19e-3, wat: 0.112, land: 2.28, sb: 5.0e-7 },
    { key: "gas", group: "Natural gas", name: "Natural gas, NGCC, without CCS", short: "Gas", ef: 0.434, lo: 403, hi: 513, p: 1.97e-5, u: 9.24e-3, wat: 5.02e-2, land: 0.195, sb: 2.43e-7 },
    { key: "coalCcs", group: "Hard coal", name: "Hard coal, PC, with CCS", short: "Coal + CCS", ef: 0.369, lo: 213, hi: 470, p: 6.9e-4, u: 1.32e-2, wat: 0.218, land: 3.45, sb: 7.83e-7 },
    { key: "coalIgccCcs", group: "Hard coal", name: "Hard coal, IGCC, with CCS", short: "IGCC + CCS", ef: 0.279, lo: 149, hi: 364, p: 5.71e-4, u: 1.01e-2, wat: 0.116, land: 2.77, sb: 6.85e-7 },
    { key: "coalScCcs", group: "Hard coal", name: "Hard coal, SC, with CCS", short: "SC + CCS", ef: 0.333, lo: 190, hi: 427, p: 6.37e-4, u: 1.23e-2, wat: 0.198, land: 3.18, sb: 7.43e-7 },
    { key: "gasCcs", group: "Natural gas", name: "Natural gas, NGCC, with CCS", short: "Gas + CCS", ef: 0.128, lo: 92, hi: 221, p: 2.4e-5, u: 1.11e-2, wat: 8.59e-2, land: 0.24, sb: 3.14e-7 },
    { key: "hydro660", group: "Hydro", name: "Hydro, 660 MW", short: "Hydro 660 MW", ef: 0.147, lo: 85, hi: 147, p: 1.26e-5, u: 1.16e-2, wat: 1.58e-2, land: 2.45, sb: 6.06e-7 },
    { key: "hydro", group: "Hydro", name: "Hydro, 360 MW", short: "Hydro", ef: 1.07e-2, lo: 6.1, hi: 11, p: 1.33e-6, u: 8.4e-4, wat: 1.66e-3, land: 0.211, sb: 6.06e-8 },
    { key: "nuclear", group: "Nuclear", name: "Nuclear, average", short: "Nuclear", ef: 5.29e-3, lo: 5.1, hi: 6.4, p: 6.45e-6, u: 1.43e-2, wat: 0.131, land: 6.25e-2, sb: 3.33e-7 },
    { key: "csp", group: "CSP", name: "Concentrated solar power, tower", short: "CSP tower", ef: 2.17e-2, lo: 14, hi: 87, p: 1.11e-5, u: 4.46e-3, wat: 7.6e-3, land: 3.62, sb: 3.36e-7 },
    { key: "cspTrough", group: "CSP", name: "Concentrated solar power, trough", short: "CSP trough", ef: 4.2e-2, lo: 27, hi: 122, p: 1.38e-5, u: 6.12e-3, wat: 1.47e-2, land: 3.54, sb: 6.45e-7 },
    { key: "pv", group: "PV", name: "PV, poly-Si, ground-mounted", short: "Solar PV", ef: 3.67e-2, lo: 23, hi: 82, p: 2.84e-5, u: 9.14e-3, wat: 2.49e-2, land: 1.87, sb: 4.45e-6 },
    { key: "pvRoof", group: "PV", name: "PV, poly-Si, roof-mounted", short: "PV roof", ef: 3.72e-2, lo: 23, hi: 83, p: 3.93e-5, u: 9.76e-3, wat: 2.72e-2, land: 0.443, sb: 7.21e-6 },
    { key: "cdte", group: "PV", name: "PV, CdTe, ground-mounted", short: "CdTe", ef: 1.19e-2, lo: 8, hi: 28, p: 8.75e-6, u: 1.86e-3, wat: 5.63e-3, land: 1.39, sb: 1.53e-6 },
    { key: "cdteRoof", group: "PV", name: "PV, CdTe, roof-mounted", short: "CdTe roof", ef: 1.46e-2, lo: 10, hi: 35, p: 1.42e-5, u: 1.89e-3, wat: 7.05e-3, land: 0.148, sb: 2.64e-6 },
    { key: "cigs", group: "PV", name: "PV, CIGS, ground-mounted", short: "CIGS", ef: 1.14e-2, lo: 7.4, hi: 27, p: 8.76e-6, u: 1.75e-3, wat: 5.64e-3, land: 1.35, sb: 1.66e-6 },
    { key: "cigsRoof", group: "PV", name: "PV, CIGS, roof-mounted", short: "CIGS roof", ef: 1.41e-2, lo: 9.2, hi: 34, p: 1.42e-5, u: 1.79e-3, wat: 7.08e-3, land: 0.147, sb: 2.81e-6 },
    { key: "onshore", group: "Wind", name: "Wind, onshore", short: "Onshore wind", ef: 1.24e-2, lo: 7.8, hi: 16, p: 6.67e-6, u: 1.03e-3, wat: 7.52e-3, land: 0.108, sb: 6.75e-7 },
    { key: "offConcrete", group: "Wind", name: "Wind, offshore, concrete foundation", short: "Offshore (concrete)", ef: 1.42e-2, lo: 13, hi: 23, p: 6.98e-6, u: 1.19e-3, wat: 6.74e-3, land: 0.111, sb: 9.77e-7 },
    { key: "offshore", group: "Wind", name: "Wind, offshore, steel foundation", short: "Offshore wind", ef: 1.33e-2, lo: 12, hi: 21, p: 6.84e-6, u: 1.19e-3, wat: 6.67e-3, land: 9.94e-2, sb: 9.93e-7 },
  ];
  const T = {};
  TECH.forEach((t) => (T[t.key] = t));

  /* Electricity mixes in per cent, columns C (start) and D (end) of the three "Table 14 UN LCA ..." sheets of the
     v3 workbook. GREENDK is the "green Denmark" example of Lecture 3, slide 19 (bars read off the chart; it gives
     28.1 g/kWh, the slide says "~ 28"). */
  const MIX = {
    bau: { coal: 39, gas: 23, hydro: 15, nuclear: 9, csp: 1, pv: 5, onshore: 7, offshore: 1 },
    green: { coal: 10, gas: 23, hydro: 15, nuclear: 9, csp: 1, pv: 5, onshore: 36, offshore: 1 },
    dk: { coal: 30, gas: 4, hydro660: 8, nuclear: 2, pv: 6, onshore: 27.5, offshore: 22.5 },
    greenDk: { hydro660: 8, nuclear: 2, pv: 20, onshore: 42.5, offshore: 27.5 },
  };
  /* Rows 27 to 31 of the same sheets: years, production [kWh/year], population. */
  const WORLD = { y0: 2023, y1: 2050, kwh: 2.25e13, pop: 8e9 };
  const DK = { kwh: 3.55e10, pop: 5.9e6 };

  /* Sheet "UN GHG scenarios", A5:C12 [Gt CO2e per year].
     v3 (2024, the version on the lecture slides): read off Figure 4.3 of the UNEP Emissions Gap Report 2022.
     v3b (dated November 2026, the teaching-session version): B7:C12 replaced by rounded values with the source
     note "UN Emission Gap Report 2026, Table 4.2 + Figure 4.1"; D14 holds the grandfathering fraction H5/B6. */
  const YEARS = [2015, 2020, 2025, 2030, 2035, 2040, 2045, 2050];
  const PATH = {
    v3: {
      name: "v3 tool (Emissions Gap Report 2022)",
      p15: [54.357541899441344, 54.74860335195531, 42.234636871508386, 32.849162011173185, 24.63687150837989, 17.988826815642458, 13.296089385474861, 8.6033519553072626],
      p20: [54.357541899441344, 55.530726256983243, 48.100558659217882, 40.67039106145252, 35.58659217877095, 30.11173184357542, 24.63687150837989, 20.33519553072626],
    },
    v3b: {
      name: "v3b tool (2026 update)",
      p15: [54.357541899441344, 54.74860335195531, 58, 49, 33, 20, 10, 6],
      p20: [54.357541899441344, 55.530726256983243, 58, 52, 45, 37, 28, 22],
    },
  };

  /* Lecture 1, slide 22: "LCA impact summary based on main technologies" (values of Figures 4, 9, 35, 25 and 12 of
     the UN report). Columns: climate [g CO2e], freshwater eutrophication [mg P-eq], carcinogenic effects [mCTUh],
     ionising radiation [g U235-eq], land use [points], dissipated water [litre], minerals and metals [mg Sb-eq].
     The two CCS rows are Table 13 of the UN report (Lecture 1, slide 24), which is rounded to two figures and
     gives carcinogenic effects in micro-CTUh (so 10 micro-CTUh = 1.0e-5 mCTUh) and minerals in micro-g Sb-eq. */
  const IND = [
    { key: "cc", name: "Climate change", unit: "g CO2e/kWh" },
    { key: "eut", name: "Freshwater eutrophication", unit: "mg P-eq/kWh" },
    { key: "carc", name: "Carcinogenic effects", unit: "mCTUh/kWh" },
    { key: "rad", name: "Ionising radiation", unit: "g U235-eq/kWh" },
    { key: "land", name: "Land use", unit: "points/kWh" },
    { key: "water", name: "Dissipated water", unit: "litre/kWh" },
    { key: "sb", name: "Minerals and metals", unit: "mg Sb-eq/kWh" },
  ];
  const MAIN = [
    { name: "Coal", src: "Fig. 4", cc: 1023, eut: 489, carc: 7.34e-6, rad: 9.07, land: 2.43, water: 2.86, sb: 0.525 },
    { name: "Natural gas", src: "Fig. 9", cc: 434, eut: 19.7, carc: 1.33e-6, rad: 9.24, land: 0.195, water: 1.17, sb: 0.243 },
    { name: "Nuclear", src: "Fig. 35", cc: 5.13, eut: 5.84, carc: 5.12e-7, rad: 14.3, land: 0.0577, water: 2.42, sb: 0.331 },
    { name: "Solar PV", src: "Fig. 25", cc: 36.7, eut: 28.4, carc: 4.12e-6, rad: 9.14, land: 1.87, water: 0.579, sb: 4.45 },
    { name: "Onshore wind", src: "Fig. 12", cc: 12.4, eut: 6.62, carc: 6.55e-6, rad: 1.03, land: 0.107, water: 0.175, sb: 0.658 },
  ];
  const CCS = [
    { name: "Coal + CCS", src: "Table 13", cc: 370, eut: 690, carc: 1.0e-5, rad: 13, land: 3.4, water: 5.1, sb: 0.78 },
    { name: "Gas + CCS", src: "Table 13", cc: 130, eut: 24, carc: 1.7e-6, rad: 11, land: 0.24, water: 2.0, sb: 0.31 },
  ];

  /* Lecture 1, slides 26 and 28: world electricity in 2019 (TWh), total 16951 + 2789 + 7168 = 26908 TWh. */
  const W2019 = { coal: 9500, gas: 6500, nuclear: 2800, hydro: 4000, total: 26908 };

  /* Lecture 2. Slides 6 and 7: iron from ore 1.9 t CO2e and 6.8 MWh per tonne; the offshore farm of 80 turbines of
     3.6 MW with 50,000 t of steel installed and 37,500 t taken back at decommissioning (read off the bar chart).
     Lecture 1, slide 10: remelting recycled steel 0.7 t CO2e per tonne. */
  const STEEL = { ef: 1.9, efRecycled: 0.7, mwh: 6.8 };
  const FARM = { n: 80, mw: 3.6, steel: 50000, back: 37500, years: 25, cf: 0.4, slideCO2: 90000 };
  /* Slides 10 to 12: Vestas V162-6.2 MW, simple model. Masses [t] and factors [g CO2e per g] as in the table of
     slide 12 (slides 10 and 11 print 59.0 t and 11.40 for the glass fibre composite). */
  const V162 = { mw: 6.2, aep: 21.6, lt: 20, concrete: 2453.6, steel: 819.2, gfc: 59.2, other: 85.8, efConcrete: 0.17, efSteel: 3.62, efGfc: 11.41 };
  /* Slides 14 and 15: cost data of onshore wind (Danish Energy Agency technology catalogue). */
  const COST = { capex: 1.4, opexFixed: 12600, opexVar: 1.35, w: 0.05 };
  /* Slide 16: LCOE in the EU27 in 2018, euro (2018) per MWh (European Commission 2020, Figure 0-2). */
  const LCOE_EU = [["Wind onshore", 59], ["Hydro", 69], ["Wind offshore", 84], ["PV utility", 87], ["Coal", 90], ["Gas CCGT", 95]];
  /* UN report, Table 7: capacity factors assumed for onshore wind (per cent). */
  const CF_REGION = [["India", 17.8], ["China", 22.7], ["EU", 22.8], ["USA", 33.4], ["Latin America", 36.1]];

  /* =====================================================================
     Models
     ===================================================================== */

  /* Weighted emission factor of a mix (workbook row 33: sum of share times factor, divided by 100). */
  function norm(mix) {
    let s = 0;
    for (const k in mix) s += mix[k];
    const out = {};
    for (const k in mix) out[k] = s > 0 ? (100 * mix[k]) / s : 0;
    return { shares: out, sum: s };
  }
  function weighted(mix, field) {
    let v = 0;
    for (const k in mix) v += (mix[k] / 100) * T[k][field || "ef"];
    return v;
  }
  /* Emission in Gt CO2e for a production in kWh and a factor in kg per kWh (1 Gt = 1e12 kg). */
  const gtOf = (kwh, ef) => (kwh * ef) / 1e12;

  function interp(arr, year) {
    if (year <= YEARS[0]) return arr[0];
    for (let i = 1; i < YEARS.length; i++) {
      if (year <= YEARS[i]) return arr[i - 1] + ((arr[i] - arr[i - 1]) * (year - YEARS[i - 1])) / (YEARS[i] - YEARS[i - 1]);
    }
    return arr[arr.length - 1];
  }
  /* First year (from 2020 on) in which a falling pathway drops to a constant emission level.
     Returns { year } or { never: true } (still above the level in 2050) or { always: true } (level never below). */
  function crossYear(arr, level) {
    let above = false;
    for (let i = 1; i < YEARS.length - 1; i++) {
      const a = arr[i], b = arr[i + 1];
      if (a > level) above = true;
      if (a > level && b <= level) return { year: YEARS[i] + ((a - level) / (a - b)) * (YEARS[i + 1] - YEARS[i]) };
    }
    return above ? { never: true } : { always: true };
  }
  const crf = (w, n) => (w > 0 ? w / (1 - Math.pow(1 + w, -n)) : 1 / n);

  /* Small view helpers */
  const g1 = (kgPerKwh) => fmt(1000 * kgPerKwh, 3) + " g/kWh";
  const gt = (x) => fmt(x, 3) + " Gt";
  const pct = (x, d) => QM.fixed(100 * x, d == null ? 0 : d) + "%";
  function canvas(cls) { return h("canvas", { class: "chart" + (cls ? " " + cls : "") }); }
  function verdictBox(parent) { const v = h("div", { class: "verdict" }); parent.append(v); return v; }
  function setVerdict(v, tone, html) { v.className = "verdict" + (tone ? " " + tone : ""); v.innerHTML = html; QM.math && QM.math(v); }
  function table(head, rows, cls) {
    const t = h("table", { class: "dt" + (cls ? " " + cls : "") });
    let html = "<thead><tr>" + head.map((c) => "<th" + (c.num ? ' class="num"' : "") + ">" + c.t + "</th>").join("") + "</tr></thead><tbody>";
    rows.forEach((r) => {
      html += "<tr" + (r.cls ? ' class="' + r.cls + '"' : "") + ">" + r.cells.map((c, i) => "<td" + (head[i].num ? ' class="num"' : "") + ">" + c + "</td>").join("") + "</tr>";
    });
    t.innerHTML = html + "</tbody>";
    return h("div", { class: "table-wrap" }, [t]);
  }
  /* A set of share sliders for the technologies in `keys`; returns get() -> raw shares in per cent. */
  function mixSliders(parent, keys, start, onchange) {
    const s = {};
    keys.forEach((k) => {
      s[k] = QM.slider(parent, { label: T[k].short, min: 0, max: 100, step: 0.5, value: start[k] || 0, fmt: (v) => QM.fixed(v, 1) + "%" });
      s[k].onchange = onchange;
    });
    return {
      get() { const m = {}; keys.forEach((k) => (m[k] = s[k].value)); return m; },
      set(mix) { keys.forEach((k) => s[k].set(mix[k] || 0)); },
    };
  }
  const COLORS = { coal: "#5b4636", coalCcs: "#8d6e63", gas: "#c98a2b", gasCcs: "#e0b45c", hydro: "#3d8fd6", hydro660: "#1f5f99", nuclear: "#d4a017", csp: "#e67e22", pv: "#f2c230", onshore: "#16a085", offshore: "#7cb342" };

  /* =====================================================================
     Quiz bank: one entry per data-quiz block. Every option is [html, correct, why].
     The ten questions of the module's self-assessment quiz are included (marked "Self-assessment").
     ===================================================================== */
  const QUIZ = {
    electricity: [
      { q: "According to the IEA figure on Lecture 1, slide 5, about what share of the world's total final energy consumption is electricity today (2022)?", options: [
        ["About 20%", true, "The World Energy Outlook 2023 puts the share at about 20% today, rising to 41% in the Announced Pledges Scenario and to over 50% in the Net Zero Scenario by 2050. Most energy is still used as fuel, not as electricity."],
        ["About 50%", false, "That is roughly where the Net Zero Emissions scenario ends up in 2050, not where the world is today."],
        ["About 80%", false, "80% is the share of fossil fuels in total energy demand for decades, a different number. Electricity is about a fifth of final consumption."],
        ["About 5%", false, "Too low. Electricity is already about a fifth of final energy consumption."],
      ] },
      { q: "Why does the module look only at the electricity part of the energy system?", options: [
        ["Because heating, transport and industry are expected to be electrified, so electricity grows and its emissions decide much of the outcome", true, "The lecture: there is a trend towards electrification, so the focus is on electricity and especially the renewable technologies. The exercise assumes that electricity demand doubles by 2050 for exactly this reason."],
        ["Because electricity is already most of the world's energy use", false, "It is only about 20% of final consumption today. The point is that the share is rising."],
        ["Because electricity production causes no emissions other than CO<sub>2</sub>", false, "The UN report lists many other impacts per kWh (eutrophication, radiation, land, water, minerals). The module concentrates on the Global Warming Potential but shows the others."],
        ["Because the UN report covers every energy use, and electricity is just its first chapter", false, "The UN report is only about electricity sources, with the delivery of 1 kWh to a grid as its functional unit."],
      ] },
      { q: "World coal power produced about 9,500 TWh in 2019. How many kWh is that?", options: [
        ["$9.5 \\times 10^{12}$ kWh", true, "1 TWh $= 10^{9}$ kWh, so $9\\,500 \\times 10^{9} = 9.5 \\times 10^{12}$ kWh. The slide writes it as $9500 \\cdot 10^{9}$ kWh."],
        ["$9.5 \\times 10^{9}$ kWh", false, "That would be 9.5 TWh. A terawatt-hour is a billion kWh, and there are 9,500 of them."],
        ["$9.5 \\times 10^{15}$ kWh", false, "That is the number of Wh ($9\\,500 \\times 10^{12}$ Wh), a thousand times too many kWh. The self-assessment solution slips in the same way in an intermediate line."],
        ["$9.5 \\times 10^{6}$ kWh", false, "That would be 9.5 GWh: the yearly production of half a modern wind turbine, not of the world's coal plants."],
      ] },
      { q: "A calculation ends with $4.3 \\times 10^{10}$ kg CO<sub>2</sub>e. What is that in gigatonnes (Gt)?", options: [
        ["0.043 Gt", true, "1 Gt $= 10^{9}$ tonnes $= 10^{12}$ kg, so $4.3 \\times 10^{10} / 10^{12} = 0.043$ Gt. This is the hydropower line of the lecture's world example (printed as 0.04 Gt)."],
        ["43 Gt", false, "That divides by $10^{9}$, the number of tonnes in a Gt, but the amount is in kg. 1 Gt is $10^{12}$ kg."],
        ["4.3 Gt", false, "Off by a factor of 100. $10^{10}$ kg is one hundredth of a gigatonne."],
        ["0.43 Gt", false, "Off by a factor of 10: $4.3 \\times 10^{11}$ kg would be 0.43 Gt."],
      ] },
      { q: "In the IEA figure (share of electricity in final consumption on the x-axis, share of low-emissions sources in electricity generation on the y-axis), what does the caption say about the two pillars?", options: [
        ["Power sector decarbonisation advances more rapidly than end-use electrification, but both are key", true, "That is the figure's own caption. The bubbles climb steeply: low-emissions generation goes from under 40% towards 100%, while the electricity share creeps from 20% towards 30% to 50%."],
        ["Electrification advances faster than the decarbonisation of power", false, "The reverse. The bubbles move up (cleaner generation) much faster than they move right (more electricity in final use)."],
        ["Only the decarbonisation of power matters, electrification is a side effect", false, "The caption calls both key pillars of the transition: clean electricity helps little if cars and boilers still burn fuel."],
        ["Electricity demand falls in every scenario", false, "Bubble size is electricity demand and the bubbles grow in every scenario."],
      ] },
    ],

    technologies: [
      { q: "In the Rankine cycle of the lecture's fuel based power plant, in which order does the water pass the four components?", options: [
        ["Pump, boiler, turbine, condenser", true, "The slide numbers them 1 to 4: the pump pressurises the water, the boiler turns it into steam, the steam drives the turbine (and the generator), and the condenser turns it back into water, giving off heat to district heating or a cooling tower."],
        ["Boiler, pump, condenser, turbine", false, "Steam must reach the turbine straight from the boiler. The condenser comes after the turbine."],
        ["Turbine, boiler, pump, condenser", false, "The turbine needs steam, which is made in the boiler first."],
        ["Pump, turbine, boiler, condenser", false, "Liquid water from the pump carries no useful energy for the turbine yet. It has to be boiled first."],
      ] },
      { q: "Which grouping matches the lecture's list of technologies?", options: [
        ["Fuel based: coal, gas, biomass, nuclear. Renewables: wind, solar, hydro, tidal, geothermal", true, "That is slide 6. Nuclear is on the fuel based list because it uses a fuel (uranium) to make steam, even though the fuel is not burned and emits no CO<sub>2</sub> in the reactor."],
        ["Fuel based: coal, gas. Renewables: biomass, nuclear, wind, solar, hydro", false, "On the slide biomass and nuclear are fuel based: both feed a steam cycle with a fuel."],
        ["Fuel based: coal, gas, hydro. Renewables: wind, solar, nuclear", false, "Hydro has no fuel: flowing water turns the turbine directly. Nuclear does have a fuel."],
        ["Fuel based: everything with a turbine. Renewables: solar PV only", false, "Wind and hydro have turbines too, driven by the flow itself. The split is about whether a fuel is consumed."],
      ] },
      { q: "The Vestas V162 has a rated power of 6.2 MW and an annual energy production of 21.6 GWh. What is its capacity factor?", options: [
        ["About 40%", true, "$\\mathit{CF} = 21\\,600 \\text{ MWh} / (6.2 \\text{ MW} \\times 8\\,760 \\text{ h}) = 21\\,600 / 54\\,312 = 39.8\\%$. The turbine delivers as much as if it ran at full power 40% of the time."],
        ["About 29%", false, "That divides 6.2 by 21.6. The capacity factor compares the energy produced with the energy at full power all year."],
        ["About 100%", false, "A capacity factor of 100% would need the rated wind speed every hour of the year, which would give 54.3 GWh."],
        ["About 4%", false, "A factor of ten too low. Check the units: 21.6 GWh is 21,600 MWh."],
      ] },
      { q: "How much electricity does one 3.6 MW offshore turbine produce in a year at a capacity factor of 0.4?", options: [
        ["About 12.6 GWh", true, "$3.6 \\text{ MW} \\times 8\\,760 \\text{ h} \\times 0.4 = 12\\,614$ MWh. Eighty of them over 25 years give the 25.2 TWh of Lecture 2."],
        ["About 31.5 GWh", false, "That is the production at full power all year ($3.6 \\times 8\\,760$). The fluctuating wind gives only 40% of it."],
        ["About 1.44 GWh", false, "That multiplies 3.6 MW by 0.4 and by 1,000 hours. A year has 8,760 hours."],
        ["About 12.6 TWh", false, "A thousand times too much: the result is 12,614 MWh, which is 12.6 GWh."],
      ] },
      { q: "How does a solar PV cell differ from every other technology on the lecture's slides?", options: [
        ["It has no turbine and no generator: photons free electrons and holes in the silicon, which gives a current directly", true, "Slide 9: sunlight is photons, each can lift an electron (leaving a hole), and the built-in field of the cell separates them into a current. Fuel plants, wind, hydro and concentrated solar all turn a shaft."],
        ["It burns silicon as a fuel", false, "Nothing is burned. The silicon is the material in which light frees charge carriers, and it is not consumed."],
        ["It heats water to steam with sunlight", false, "That is concentrated solar power, which the Rankine slide lists as a heat source for the boiler."],
        ["It is the only technology that needs no materials", false, "PV needs a lot of material: making silicon is the main source of its life-cycle emissions."],
      ] },
    ],

    "co2-sources": [
      { q: "Self-assessment: what is the main process contributing to the CO<sub>2</sub> emissions from a coal-fired power plant?", options: [
        ["Burning carbon in air", true, "Figure 4 of the UN report: electricity generation is responsible for about 85% of the CO<sub>2</sub>e, and that is the combustion $\\mathrm{C + O_2 \\rightarrow CO_2}$. (Most of the rest is coal extraction, where methane leaks.)"],
        ["The making of the steel of the power plant", false, "The plant itself (steel, concrete) is a sliver of the climate bar in Figure 4. A coal plant burns millions of tonnes of fuel over its life."],
        ["The making of the concrete of the power plant", false, "Infrastructure is almost invisible in the climate change bar of a coal plant."],
        ["The energy of running the cooling water of the power plant", false, "Pumping is a small internal electricity use, already inside the plant's net efficiency."],
        ["The making of spare parts for the power plant", false, "Maintenance materials are negligible next to the fuel."],
      ] },
      { q: "A power plant burns 1 tonne of pure carbon completely ($\\mathrm{C + O_2 \\rightarrow CO_2}$, molar masses 12 and 44 g/mol). How much $\\CO$ leaves the chimney?", options: [
        ["About 3.7 tonnes", true, "Each carbon atom (12) takes two oxygen atoms from the air and leaves as $\\CO$ (44), so the mass grows by $44/12 = 3.67$. That is why burning a fuel emits more than its own weight."],
        ["1 tonne", false, "Mass is conserved, but the oxygen from the air is added: 1 t of carbon plus 2.67 t of oxygen."],
        ["About 0.27 tonnes", false, "That is $12/44$, the carbon content of 1 tonne of $\\CO$, the calculation upside down."],
        ["About 2.7 tonnes", false, "2.67 t is the oxygen that is taken up. The $\\CO$ is carbon plus oxygen, 3.67 t. (2.74 t is the value for 1 t of methane.)"],
      ] },
      { q: "On the slide \"Burning fuels causes CO<sub>2</sub> emissions\", which fuels give no $\\CO$ when burned?", options: [
        ["Hydrogen and ammonia", true, "$\\mathrm{H_2}$ burns to water and $\\mathrm{NH_3}$ to water (and nitrogen oxides): neither molecule contains carbon. Fission and fusion release heat without combustion at all."],
        ["Wood and plastic, because they are not fossil", false, "Wood ($\\mathrm{C_6H_{12}O_6}$) and PET ($\\mathrm{C_{10}H_8O_4}$) contain carbon, so the slide shows $\\CO$ for both. Whether the carbon is counted as climate-neutral is a separate question (the UN report leaves biomass out)."],
        ["Methane, because it burns to water", false, "$\\mathrm{CH_4}$ gives both water and $\\CO$: 2.74 kg $\\CO$ per kg of methane."],
        ["Only coal emits $\\CO$", false, "Every fuel with carbon in its formula does: coal, methane, oil, wood, plastic."],
      ] },
      { q: "A wind farm needs 500 tonnes of steel. Using the slide's numbers, how much CO<sub>2</sub>e does the steel cause if it is made from iron ore, and if it is remelted recycled steel?", options: [
        ["950 t and 350 t", true, "$500 \\times 1.9 = 950$ t for ore-based iron and $500 \\times 0.7 = 350$ t for remelted steel (the slide's NLMK DanSteel value). Recycling saves 63%."],
        ["1.9 t and 0.7 t", false, "Those are the factors per tonne of iron. Multiply by the 500 tonnes."],
        ["263 t and 714 t", false, "That divides the mass by the factors. An emission factor is multiplied with the amount."],
        ["950 t and 950 t, since steel is steel", false, "Remelting scrap skips the blast furnace, where carbon monoxide strips the oxygen from the ore and leaves as $\\CO$."],
      ] },
      { q: "Why does making cement emit $\\CO$ even if the kiln were heated with green electricity?", options: [
        ["Because limestone itself releases $\\CO$ when it is turned into lime: $\\mathrm{CaCO_3 \\rightarrow CaO + CO_2}$", true, "This is a chemical (process) emission, on the slide next to concrete. Per tonne of CaO it is $44/56 = 0.79$ t $\\CO$ whatever the heat source. The same holds for iron: the $\\CO$ of the blast furnace is the oxygen of the ore leaving with carbon."],
        ["Because concrete is cast with diesel machines", false, "Machinery emissions exist but are small. The slide's reaction shows the carbon comes out of the stone."],
        ["Because cement contains carbon that burns", false, "Nothing burns: the carbonate decomposes. Heat is needed, but the $\\CO$ in the reaction is from the limestone."],
        ["It would not: all cement emissions are energy emissions", false, "The lecture separates energy emissions from direct chemical emissions, and cement has both."],
      ] },
      { q: "The slide's row \"Making sand into silicon for PV wafers\" gives the impact as \"5-16 ton CO<sub>2</sub>e / ton<sub>Copper</sub>\". What should you make of it?", options: [
        ["The subscript is a slip: the row is about silicon, so read it as 5 to 16 t CO<sub>2</sub>e per tonne of silicon", true, "The copper row below reads 3 to 4 t CO<sub>2</sub>e per tonne of copper, where the same subscript fits. Per tonne, silicon is the most emission-intensive material on the slide."],
        ["Making silicon emits copper", false, "The reaction is $\\mathrm{SiO_2 + 2C \\rightarrow Si + 2CO}$: no copper in it."],
        ["Silicon and copper have the same footprint per tonne", false, "The slide gives two different ranges: 5 to 16 for the silicon row and 3 to 4 for copper."],
        ["It is the emission per tonne of copper wire in a solar panel", false, "The row describes turning sand into silicon. Copper for wires is the next row."],
      ] },
    ],

    "life-cycle": [
      { q: "A wind turbine's materials cause 4,000 t CO<sub>2</sub>e. It burns no fuel, nothing is credited for recycling, and it produces 400 GWh over its life. What is its emission factor?", options: [
        ["10 g CO<sub>2</sub>e/kWh", true, "$\\mathit{EF} = 4\\,000 \\times 10^{6} \\text{ g} / (400 \\times 10^{6} \\text{ kWh}) = 10$ g/kWh. Tonnes per GWh and grams per kWh are the same number."],
        ["0.1 g CO<sub>2</sub>e/kWh", false, "That divides the energy by the emissions (400/4,000). Emissions go on top."],
        ["10 kg CO<sub>2</sub>e/kWh", false, "A thousand times too high: 1 t/GWh is 1 g/kWh, not 1 kg/kWh."],
        ["1,600 g CO<sub>2</sub>e/kWh", false, "That multiplies 4,000 by 400 and shifts the decimals. Normalising means dividing by the lifetime energy."],
      ] },
      { q: "In the lecture's formula $\\mathit{EF}_j = (\\sum m_i \\varepsilon_{i,j} + m_f \\varepsilon_{f,j} + \\sum m_{r,i} \\varepsilon_{r,i,j}) / E$, what does the third term do?", options: [
        ["It lowers the result: recovered materials replace raw materials, so their emissions are subtracted (the factors $\\varepsilon_{r}$ are credits, negative numbers)", true, "The slide says in words that the recycled masses \"can replace raw materials for the production of new energy plants. This means that emissions can be subtracted\", although the formula is printed with a plus sign. Lecture 2 writes the same balance with \"- Recycled material (?)\"."],
        ["It adds the emissions of the fuel a second time", false, "Fuel is the second term, $m_f \\varepsilon_f$. The third term is about materials recovered at decommissioning."],
        ["It adds the materials for building the plant", false, "That is the first term, the bill of materials times the material factors."],
        ["It converts the result to grams per kWh", false, "The division by the lifetime energy $E$ does the normalisation. The third term is a mass times a factor like the others."],
      ] },
      { q: "A wind turbine's emissions are all embodied in its materials. If it runs 30 years instead of the planned 20 with the same yearly production (and no extra parts), its emission factor per kWh:", options: [
        ["falls by a third", true, "The numerator stays, the lifetime energy grows by 30/20, so $\\mathit{EF}$ is multiplied by $20/30 = 2/3$. The UN report: load factor and lifetime are highly influential when impacts are embodied in capital."],
        ["stays the same", false, "It would for a fuel plant, where emissions grow with every kWh. Embodied emissions are spread over more kWh."],
        ["falls by half", false, "Half would need twice the lifetime energy, 40 years."],
        ["rises by half", false, "The turbine produces more with the same materials, so the footprint per kWh falls."],
      ] },
      { q: "Self-assessment: what is the main process contributing to the CO<sub>2</sub> emissions from renewable technologies such as wind and solar PV?", options: [
        ["The making of the materials of the wind or solar farm", true, "Figure 12 of the UN report: for onshore wind the tower (steel) is the largest contribution, with foundation and generator. Figure 25: for PV it is the production of the silicon. Operation adds only a few per cent."],
        ["Installing the wind or solar farms", false, "Installation matters for offshore wind (ships are about 20% there) but it is not the main contribution in general."],
        ["Operating and maintaining the wind or solar farm", false, "No fuel is burned in operation. The UN figures show operation and maintenance as a few per cent."],
        ["Decommissioning the wind or solar farm", false, "Decommissioning is a thin slice at the end of the bars."],
        ["Recycling the materials of the wind or solar farm", false, "Recycling would lower the footprint, and the UN report leaves it out altogether."],
      ] },
      { q: "The lecture stresses that \"Recycling of materials in UN report is absent!\" What follows for the UN emission factors?", options: [
        ["They are conservative for material-heavy technologies: with a recycling credit, wind and solar would score lower", true, "Table 1 of the report lists \"potential recycling of dismantled equipment\" as excluded for every technology. For a coal plant that hardly matters (the fuel dominates), for a wind farm it is a large part of the footprint. Lecture 2 shows Vestas' own numbers with 35 to 40% savings from recycling."],
        ["They are too low for wind and solar", false, "Leaving a credit out makes the result higher, not lower."],
        ["Nothing: recycling never changes a footprint", false, "Remelted steel causes 0.7 instead of 1.9 t CO<sub>2</sub>e per tonne on the lecture's slide."],
        ["The report cannot be used", false, "The course uses it as the baseline reference. You only need to know what is inside the system boundary."],
      ] },
    ],

    "un-lca": [
      { q: "Self-assessment: what are the CO<sub>2</sub> emissions per produced kWh of electricity of a coal-fired power plant?", options: [
        ["800-1000 g CO<sub>2</sub>e/kWh", true, "This is the quiz's answer. Its solution reads 912 to 1,095 g/kWh off Figure 1 of the UN report, a range that sticks out above the option, and the European value the lecture uses is 1,023 g/kWh. Remember \"about 1,000 g, or 1 kg, per kWh\"."],
        ["0-200 g CO<sub>2</sub>e/kWh", false, "That is where renewables, nuclear and gas with CCS sit."],
        ["200-400 g CO<sub>2</sub>e/kWh", false, "Coal with carbon capture reaches this range (about 370 g/kWh in Europe), unabated coal does not."],
        ["400-600 g CO<sub>2</sub>e/kWh", false, "That is natural gas (403 to 513 g/kWh)."],
        ["600-800 g CO<sub>2</sub>e/kWh", false, "Only the most efficient coal design (IGCC) in the best region touches 750 g/kWh. Typical coal is around 1,000."],
      ] },
      { q: "Self-assessment: what are the CO<sub>2</sub> emissions per produced kWh of electricity of a natural gas-fired power plant?", options: [
        ["400-600 g CO<sub>2</sub>e/kWh", true, "Figure 1: a natural gas combined cycle plant emits 403 to 513 g CO<sub>2</sub>e/kWh over its life cycle (434 in Europe), less than half of coal."],
        ["0-200 g CO<sub>2</sub>e/kWh", false, "Only with carbon capture (92 to 221 g/kWh) does gas get this low."],
        ["200-400 g CO<sub>2</sub>e/kWh", false, "Close, but the lowest regional value is 403."],
        ["600-800 g CO<sub>2</sub>e/kWh", false, "Too high for a combined cycle plant with about 50% efficiency."],
        ["800-1000 g CO<sub>2</sub>e/kWh", false, "That is the band of a coal plant, which emits more than twice as much per kWh as gas."],
      ] },
      { q: "Self-assessment: what are the CO<sub>2</sub> emissions per produced kWh of electricity of the low-emission renewable technologies like wind and solar PV?", options: [
        ["0-100 g CO<sub>2</sub>e/kWh", true, "Figure 1: onshore wind 7.8 to 16, offshore wind 12 to 23, solar PV 8 to 83 g CO<sub>2</sub>e/kWh. All inside the lowest band."],
        ["100-200 g CO<sub>2</sub>e/kWh", false, "Only the large hydropower example (up to 147) and gas with CCS reach this band."],
        ["200-300 g CO<sub>2</sub>e/kWh", false, "This is coal with CCS territory."],
        ["300-400 g CO<sub>2</sub>e/kWh", false, "Far too high: this is close to natural gas."],
        ["400-500 g CO<sub>2</sub>e/kWh", false, "That is natural gas without capture."],
      ] },
      { q: "What is the functional unit of the UN report's life cycle assessment?", options: [
        ["The delivery of 1 kWh of electricity to a grid, for the year 2020", true, "Section 2.2. Everything is expressed per kWh delivered, which is why the study excludes storage and extra grid connections needed to balance fluctuating sources."],
        ["1 MW of installed capacity", false, "Capacity says nothing about how much a plant produces. A MW of wind and a MW of nuclear deliver very different amounts of kWh."],
        ["One power plant over its lifetime", false, "Plants differ in size by orders of magnitude. Dividing by the lifetime kWh makes them comparable."],
        ["1 kg of fuel", false, "Wind, solar and hydro use no fuel, so that unit could not compare them."],
      ] },
      { q: "Which technology shows the smallest regional spread in Figure 1 of the UN report, and why?", options: [
        ["Nuclear (5.1 to 6.4 g CO<sub>2</sub>e/kWh), because its model is hardly regionalised: the fuel cycle uses global data", true, "The executive summary says so: nuclear power shows less variability because of the limited regionalisation of the model. It is a property of the study, not proof that reactors are the same everywhere."],
        ["Hydropower, because water is the same everywhere", false, "Hydropower shows the most variability of the renewables: 6 to 147 g/kWh, highly site-specific."],
        ["Solar PV, because panels are mass-produced", false, "PV ranges from 8 to 83 g/kWh: the sunshine (load factor) and the panel type differ a lot."],
        ["Coal, because combustion chemistry is fixed", false, "Coal ranges from about 750 to 1,095 g/kWh with plant design, efficiency and the methane leaking from the mines."],
      ] },
      { q: "The UN report notes that up to 99% of the greenhouse gas emissions of photovoltaics are \"embodied in infrastructure\". Which conclusion does it draw?", options: [
        ["The result depends strongly on where the materials come from, the energy mix used in production, the load factor and the lifetime", true, "Embodied impacts are fixed when the panel is made, then spread over the kWh it produces: more sun or a longer life lowers the score, a coal-heavy factory grid raises it."],
        ["PV emissions cannot be reduced", false, "The opposite: cleaner material production and longer lifetimes reduce them, and all technologies' scores fall as the grid decarbonises."],
        ["PV causes most of its emissions while operating", false, "\"Embodied in infrastructure\" means the emissions happen before operation, in making the plant."],
        ["PV should be compared per MW instead of per kWh", false, "The functional unit stays 1 kWh. The remark explains the spread of the per-kWh results."],
      ] },
    ],

    impacts: [
      { q: "Using the lecture's summary table (coal 1,023 and nuclear 5.13 g CO<sub>2</sub>e/kWh), by what factor do the climate impacts of the five main technologies differ at most?", options: [
        ["About 200", true, "$1\\,023 / 5.13 = 199$. The slide: the largest difference between technologies is seen for climate change, a factor of about 200."],
        ["About 14", false, "That is the spread of ionising radiation (14.3 for nuclear against 1.03 for onshore wind)."],
        ["About 2", false, "That is roughly coal against gas (1,023 / 434 = 2.4), not the extremes."],
        ["About 1,000", false, "Coal is about 1,000 g per kWh in absolute terms, but nuclear is not 1 g: the ratio is 199."],
      ] },
      { q: "Which of the five main technologies scores highest on \"minerals and metals\" in the summary table?", options: [
        ["Solar PV (4.45 mg Sb-eq/kWh)", true, "PV is 7 to 18 times higher than the others (coal 0.525, gas 0.243, nuclear 0.331, wind 0.658). Low-carbon does not mean low on every indicator."],
        ["Coal", false, "Coal is worst on climate, eutrophication, land use and water, but its minerals score is 0.525."],
        ["Onshore wind", false, "Wind is second (0.658, mostly the copper of the generator) but far below PV."],
        ["Nuclear", false, "Nuclear scores 0.331. Its highest column is ionising radiation."],
      ] },
      { q: "According to the UN report, what happens when carbon capture and storage (CCS) is added to a pulverised coal plant in Europe?", options: [
        ["Life-cycle greenhouse gas emissions fall by about 64% (1,020 to about 370 g/kWh), while the other impacts rise by 41% to 78%", true, "The capture process costs energy (the \"energy penalty\": net efficiency drops from 36.8% to 26.2%), so more coal is mined and burned per kWh, and chemicals are added. Climate improves, eutrophication, water use and the rest get worse."],
        ["All impacts fall by 90%", false, "90% is the capture efficiency at the chimney. Upstream emissions remain and more coal is needed, so the life-cycle cut is 64% and other impacts grow."],
        ["Emissions fall to the level of wind power", false, "Coal with CCS is still about 370 g/kWh, thirty times onshore wind."],
        ["Nothing changes over the life cycle", false, "Direct emissions drop a lot. The point is that other burdens move the other way."],
      ] },
      { q: "The UN report warns against \"impact leakage\". What is it?", options: [
        ["Increasing non-climate environmental pressures while reducing greenhouse gas emissions", true, "First paragraph of the executive summary. It is the reason the report looks at many indicators and the whole life cycle: to spot problem-shifting between impact types and between life-cycle stages."],
        ["CO<sub>2</sub> leaking out of a storage site", false, "Storage leakage is discussed in the report (and excluded from its CCS inventories), but it is not what the term means."],
        ["Methane leaking from gas pipelines", false, "That is methane leakage, which the coal and gas models do include."],
        ["Emissions moving to another country", false, "That is usually called carbon leakage. Impact leakage is about shifting between kinds of impact."],
      ] },
      { q: "In the summary table, which statement about ionising radiation is right?", options: [
        ["Nuclear is highest (14.3), but coal and gas are close behind (about 9), mainly through radon from mining", true, "The spread is only a factor of 14 between the extremes. The report: radiation comes mainly from radon-222 in tailings of uranium mining and milling, and of coal extraction, and coal combustion can release radionuclides too."],
        ["Only nuclear power causes any", false, "Coal (9.07), gas (9.24) and PV (9.14) all show sizeable values in the table."],
        ["Wind is highest because of rare earth magnets", false, "Onshore wind is lowest (1.03), and the turbines modelled contain no rare earths."],
        ["It is 200 times higher for nuclear than for the rest", false, "200 is the spread for climate change. For radiation the extremes differ by about 14."],
      ] },
      { q: "Table 14 of the UN report gives the dissipated water of the coal plant as 0.123 m<sup>3</sup> (123 litres) per kWh, but Figure 4 and Table 13 show 2.86 litres. Why?", options: [
        ["Table 14 still contains the method's characterisation factor of 42.95 m<sup>3</sup>/m<sup>3</sup>, the figures show plain litres: $123 / 42.95 = 2.86$", true, "Table 3 of the report says all water flows have an identical factor of 42.95 in the Swiss method and that the authors choose to show them uncharacterised. The full table kept the factor. Use the litres of the summary table for a physical picture."],
        ["One is for coal with CCS", false, "With CCS the values are 218 litres (characterised) and 5.1 litres. Both numbers in the question are for the plant without CCS."],
        ["One of them is a typing error", false, "The ratio is exactly the characterisation factor for every technology, so it is a difference of method, not a typo."],
        ["One is per kWh and one per MWh", false, "Both are per kWh. Per MWh the gap would be a factor of 1,000, not 43."],
      ] },
    ],

    mix: [
      { q: "An electricity mix is 50% coal (1,020 g CO<sub>2</sub>e/kWh) and 50% onshore wind (12.4 g CO<sub>2</sub>e/kWh). What is its average emission factor?", options: [
        ["About 516 g CO<sub>2</sub>e/kWh", true, "$\\mathit{EF}_{average} = 0.5 \\times 1\\,020 + 0.5 \\times 12.4 = 516.2$. The coal half decides the result: the wind half adds 6 g."],
        ["About 1,032 g CO<sub>2</sub>e/kWh", false, "That adds the two factors without weighting them by their shares."],
        ["About 112 g CO<sub>2</sub>e/kWh", false, "That is the geometric mean. The mix is a weighted arithmetic mean, because each kWh comes from one source or the other."],
        ["About 25 g CO<sub>2</sub>e/kWh", false, "That is close to the harmonic mean. Weight the factors by the shares of kWh and add."],
      ] },
      { q: "The exercise tool finds $\\mathit{EF}_{average} = 0.503$ kg CO<sub>2</sub>e/kWh for the world mix and uses a world production of $2.25 \\times 10^{13}$ kWh per year. What is the world's emission from electricity?", options: [
        ["About 11.3 Gt CO<sub>2</sub>e per year", true, "$E_m = 0.503 \\times 2.25 \\times 10^{13} = 1.13 \\times 10^{13}$ kg $= 11.3$ Gt. This is cell H40 of the business-as-usual sheet."],
        ["About 113 Gt CO<sub>2</sub>e per year", false, "Ten times too much: that would be twice all greenhouse gas emissions of the world."],
        ["About 1.13 Gt CO<sub>2</sub>e per year", false, "Ten times too little. $10^{13}$ kg is 10 Gt."],
        ["About 44.7 Gt CO<sub>2</sub>e per year", false, "That divides the production by the factor. Emission is factor times energy."],
      ] },
      { q: "Self-assessment: if the world consumption of coal-fired electricity was 9,500 TWh/year in 2019, what were the equivalent CO<sub>2</sub>e emissions?", options: [
        ["0-15 Gt CO<sub>2</sub>e/year", true, "With about 1 kg CO<sub>2</sub>e/kWh: $1 \\times 9.5 \\times 10^{12}$ kWh $= 9.5 \\times 10^{12}$ kg $= 9.5$ Gt (Lecture 1 uses 1.02 and gets 9.7 Gt). The quiz's solution writes $9.5 \\cdot 10^{15}$ kg and $9.5 \\cdot 10^{12}$ ton on the way, a thousand times too much, before landing on the right 9.5 Gt."],
        ["15-30 Gt CO<sub>2</sub>e/year", false, "That would need about 2 to 3 kg CO<sub>2</sub>e per kWh. Coal is about 1."],
        ["30-45 Gt CO<sub>2</sub>e/year", false, "This is the size of the whole 1.5 degree pathway around 2025 to 2030, not of coal power alone."],
        ["45-60 Gt CO<sub>2</sub>e/year", false, "That is the total of all greenhouse gas emissions of the world."],
        ["60-75 Gt CO<sub>2</sub>e/year", false, "More than the whole world emits."],
      ] },
      { q: "World gas power produced about 6,500 TWh in 2019 at 0.434 kg CO<sub>2</sub>e/kWh. Together with coal's 9.7 Gt, what do coal and gas electricity emit?", options: [
        ["About 12.5 Gt CO<sub>2</sub>e", true, "$0.434 \\times 6.5 \\times 10^{12} = 2.8 \\times 10^{12}$ kg $= 2.8$ Gt, and $9.7 + 2.8 = 12.5$ Gt. The lecture: comparable to the total emissions of China."],
        ["About 9.7 Gt CO<sub>2</sub>e", false, "That is coal alone. Gas adds 2.8 Gt."],
        ["About 37.9 Gt CO<sub>2</sub>e", false, "That takes gas as 28 Gt, a slip of a factor ten in the conversion."],
        ["About 16.7 Gt CO<sub>2</sub>e", false, "That would be the case if gas emitted as much per kWh as coal. Its factor is less than half."],
      ] },
      { q: "In the same example, nuclear (2,800 TWh at 5.29 g/kWh) and hydro (4,000 TWh at 10.7 g/kWh) together emit how much compared with coal's 9.7 Gt?", options: [
        ["About 0.6%", true, "Nuclear: $0.00529 \\times 2.8 \\times 10^{12}$ kg $= 0.015$ Gt. Hydro: $0.0107 \\times 4 \\times 10^{12}$ kg $= 0.043$ Gt. Together 0.058 Gt, and $0.058 / 9.7 = 0.6\\%$, although they produce 72% as much electricity as coal."],
        ["About 6%", false, "Ten times too much. Check the conversion: $10^{10}$ kg is 0.01 Gt."],
        ["About 72%", false, "That is the ratio of the electricity produced (6,800 against 9,500 TWh), not of the emissions."],
        ["About 0.006%", false, "A hundred times too little: the ratio 0.058 / 9.7 is 0.006, which is 0.6%."],
      ] },
      { q: "In the tool's world mix, hard coal is 39% of the electricity. What share of the mix's CO<sub>2</sub>e does it cause ($\\mathit{EF}_{average} = 503$ g/kWh, coal 1,020 g/kWh)?", options: [
        ["About 79%", true, "Coal contributes $0.39 \\times 1\\,020 = 398$ g to the 503 g of the average kWh: $398 / 503 = 79\\%$. Gas adds another 20%, all other technologies together about 1%."],
        ["39%", false, "That is its share of the kWh. Its share of the emissions is larger because its factor is twice the average."],
        ["About 51%", false, "That is 1,020 against 2 times 1,020 or so, no weighting by share. Use share times factor, divided by the average."],
        ["100%", false, "Gas (23% at 434 g) contributes 100 g of the 503."],
      ] },
    ],
    boundary: [
      { q: "Self-assessment: what were the equivalent CO<sub>2</sub>e emissions of the planet in 2020 according to the UN Emissions Gap Report of 2022?", options: [
        ["45-60 Gt CO<sub>2</sub>e/year", true, "Reading Figure 4.3 at 2020 gives about 54 to 56 Gt (the tool uses 54.7). The lecture rounds today's level to 53 Gt, the report's 52.8 Gt for 2021 without land use."],
        ["0-15 Gt CO<sub>2</sub>e/year", false, "That is where the 1.5 degree pathway must be in 2050, and also the size of coal and gas electricity alone."],
        ["15-30 Gt CO<sub>2</sub>e/year", false, "Too low by half. The 2 degree pathway reaches about 20 Gt only in 2050."],
        ["30-45 Gt CO<sub>2</sub>e/year", false, "33 Gt is the 1.5 degree level for 2030 and 41 Gt the 2 degree level, targets and not today's emissions. (CO<sub>2</sub> from fossil fuels alone is in this band, but the question asks for all greenhouse gases.)"],
        ["60-75 Gt CO<sub>2</sub>e/year", false, "Even the 2010-policies scenario only reaches 66 Gt in 2030."],
      ] },
      { q: "Self-assessment: what are the target emissions of the planet in 2050 for a global warming target of 1.5 degrees Celsius (Paris Agreement), as described in the UN Emissions Gap Report?", options: [
        ["0-15 Gt CO<sub>2</sub>e/year", true, "The quiz's solution reads about 9 Gt off Figure 4.3 of the 2022 report. The tool's v3 sheet has 8.6 Gt and Table ES.2 of the report gives 8 Gt (range 5 to 13). The question text says \"report of 2023\" while its solution uses the 2022 report."],
        ["15-30 Gt CO<sub>2</sub>e/year", false, "About 20 Gt in 2050 is the 2 degree pathway, not the 1.5 degree one."],
        ["30-45 Gt CO<sub>2</sub>e/year", false, "33 Gt is the 1.5 degree level for 2030. By 2050 the pathway is far lower."],
        ["45-60 Gt CO<sub>2</sub>e/year", false, "That is today's level. Staying there leads to about 2.8 degrees."],
        ["60-75 Gt CO<sub>2</sub>e/year", false, "Higher than emissions have ever been."],
      ] },
      { q: "Self-assessment: in what year will the 2019 CO<sub>2</sub>e emission of coal-fired electricity (about 10 Gt per year, kept constant) equal the planetary boundary of the 1.5 degree scenario?", options: [
        ["2045-2050", true, "The quiz's solution reads about 2047 off Figure 4.3. Interpolating the tool's v3 pathway (13.3 Gt in 2045, 8.6 Gt in 2050) gives 2048.5 for 10 Gt and 2048.8 for 9.7 Gt. From then on coal power alone would fill the whole budget."],
        ["2020-2030", false, "In 2030 the pathway still allows about 33 Gt, three times the coal emission."],
        ["2030-2035", false, "In 2035 the pathway is at about 25 Gt."],
        ["2035-2040", false, "In 2040 it is at about 18 Gt, still well above 10."],
        ["2040-2045", false, "In 2045 the pathway allows about 13 Gt, still above 10. (Coal plus gas, 12.5 Gt, crosses at the end of 2045, the lecture's \"around 2045\".)"],
      ] },
      { q: "Coal-fired electricity emitted 9.7 Gt CO<sub>2</sub>e in 2019 and the world about 53 Gt in total. What fraction is that?", options: [
        ["18%", true, "$9.7 / 53 = 0.183$. One technology in one sector causes almost a fifth of all greenhouse gas emissions. With gas: $12.5 / 53 = 24\\%$."],
        ["24%", false, "That is coal and gas electricity together (12.5 Gt)."],
        ["38%", false, "That is coal and gas compared with the 2030 level of the 1.5 degree pathway, 33 Gt."],
        ["5.5%", false, "That is 53 divided by 9.7, read as a percentage: the fraction upside down."],
      ] },
      { q: "If coal and gas electricity stay at 12.5 Gt CO<sub>2</sub>e, what share of the 1.5 degree level for 2030 (33 Gt) would they take?", options: [
        ["38%", true, "$12.5 / 33 = 0.38$. The emission does not change, but the allowed total shrinks, so the share grows from 24% today to 38% in 2030 and passes 100% around 2045."],
        ["24%", false, "That is the share of today's 53 Gt."],
        ["18%", false, "That is coal alone as a share of today's 53 Gt."],
        ["264%", false, "That is 33 / 12.5: the fraction upside down."],
      ] },
      { q: "The Emissions Gap Report 2022 defines the emissions gap for 2030. How large is it for the 1.5 degree pathway if the unconditional NDCs are fully implemented?", options: [
        ["23 Gt CO<sub>2</sub>e (55 Gt under the NDCs against 33 Gt needed)", true, "Table ES.1: unconditional NDCs lead to 55 Gt in 2030, the 1.5 degree pathway needs 33 Gt, gap 23 Gt (computed from unrounded numbers, range 19 to 25). With the conditional NDCs too it is 20 Gt, and for 2 degrees 15 Gt."],
        ["0.5 Gt CO<sub>2</sub>e", false, "That is all the new pledges since COP 26 took off the projection, the report's measure of \"very limited progress\"."],
        ["3 Gt CO<sub>2</sub>e", false, "That is the implementation gap: the difference between current policies (58 Gt) and the unconditional NDCs."],
        ["53 Gt CO<sub>2</sub>e", false, "That is the level of today's emissions, not a gap."],
      ] },
      { q: "The exercise asks for the boundary of electricity production \"using the principle of grandfathering\". Electricity emits 11.3 Gt out of 54.7 Gt today, and the tool's v3 pathway allows 8.6 Gt in 2050. What is electricity's grandfathered boundary in 2050?", options: [
        ["About 1.8 Gt CO<sub>2</sub>e", true, "Grandfathering keeps today's share: $11.3 / 54.7 = 20.7\\%$, and $0.207 \\times 8.6 = 1.8$ Gt. The 2026 tool (v3b) computes exactly this fraction (0.2066) and, with its updated pathway of 6 Gt in 2050, gets 1.24 Gt."],
        ["8.6 Gt CO<sub>2</sub>e", false, "That is the boundary for all sectors together. Electricity cannot take all of it unless every other emission stops."],
        ["About 11.3 Gt CO<sub>2</sub>e", false, "That is what electricity emits today. Grandfathering fixes the share, not the amount."],
        ["About 41.5 Gt CO<sub>2</sub>e", false, "That divides 8.6 by the share. The sector's boundary is the share times the total."],
      ] },
    ],

    strategies: [
      { q: "Self-assessment: if the coal-fired electricity consumption of 9,500 TWh/year in 2019 is replaced by wind energy, what are the resulting CO<sub>2</sub>e emissions?", options: [
        ["0.0-0.2 Gt CO<sub>2</sub>e/year", true, "With about 10 g CO<sub>2</sub>e/kWh for onshore wind: $10 \\text{ g} \\times 9.5 \\times 10^{12}$ kWh $= 9.5 \\times 10^{13}$ g $= 0.1$ Gt (0.12 Gt with the UN value of 12.4). That is about 1% of the 9 Gt allowed in 2050: \"we do have the technologies needed for the green transition\"."],
        ["0.2-0.4 Gt CO<sub>2</sub>e/year", false, "That would need 20 to 40 g/kWh, more like solar PV (36.7 g/kWh gives 0.35 Gt)."],
        ["0.4-0.6 Gt CO<sub>2</sub>e/year", false, "Too high for wind by a factor of about five."],
        ["0.6-0.8 Gt CO<sub>2</sub>e/year", false, "Too high: this would correspond to about 70 g/kWh."],
        ["0.8-1.0 Gt CO<sub>2</sub>e/year", false, "A factor of ten too high: 0.95 Gt is what 100 g/kWh would give."],
      ] },
      { q: "In Table ES.3 of the Emissions Gap Report (electricity supply), which action is listed for national governments?", options: [
        ["Remove fossil fuel subsidies in a socially acceptable manner", true, "The national list: remove fossil fuel subsidies, remove barriers to expansion of renewables, stop expansion of fossil fuel infrastructure, plan for a just fossil fuel phase-out, adapt market rules of the electricity system for high shares of renewables."],
        ["Purchase 100 per cent renewable electricity", false, "That is the action listed for citizens."],
        ["Do not invest in or insure new fossil fuel infrastructure", false, "That is for investors, private and development banks, together with engaging with or divesting from fossil fuel utilities."],
        ["Cooperate on a just coal phase-out", false, "That is listed under international cooperation, with support for emissions-free electricity, power system flexibility and interconnection."],
      ] },
      { q: "According to the Emissions Gap Report 2022, where do policies currently in place lead?", options: [
        ["To about 58 Gt CO<sub>2</sub>e in 2030 and about 2.8 degrees of warming over the century", true, "Unconditional NDCs would give 2.6 and conditional NDCs 2.4 degrees. To get on a 1.5 degree track, emissions must be cut by 45% relative to current policies within eight years (30% for 2 degrees)."],
        ["To 33 Gt in 2030 and 1.5 degrees", false, "33 Gt is what 1.5 degrees requires, not what current policies deliver."],
        ["To 1.8 degrees", false, "1.8 degrees appears only if all net-zero pledges are fully implemented, which the report calls highly uncertain."],
        ["To about 4 degrees", false, "The report's estimate for current policies is 2.8 degrees (range 1.9 to 3.3) with a 66% chance."],
      ] },
      { q: "The tool's \"world green\" scenario cuts coal from 39% to 10% and raises onshore wind to 36%, but keeps 23% natural gas while production doubles to 45,000 TWh. How much does the gas alone emit in 2050 (434 g CO<sub>2</sub>e/kWh)?", options: [
        ["About 4.5 Gt CO<sub>2</sub>e, more than half of the 8.6 Gt boundary", true, "$0.23 \\times 45 \\times 10^{12}$ kWh $\\times 0.434$ kg $= 4.5$ Gt. With the remaining coal (4.6 Gt) the scenario lands at 9.5 Gt, 110% of the boundary. A share that is kept constant doubles in tonnes when demand doubles."],
        ["About 2.2 Gt CO<sub>2</sub>e", false, "That uses today's production (22,500 TWh). The scenario doubles it."],
        ["About 19.5 Gt CO<sub>2</sub>e", false, "That counts all 45,000 TWh as gas. Only 23% of it is."],
        ["About 0.45 Gt CO<sub>2</sub>e", false, "A factor of ten too low: $10.35 \\times 10^{12}$ kWh times 0.434 kg is $4.5 \\times 10^{12}$ kg."],
      ] },
      { q: "The self-assessment's last solution says replacing coal by wind shows \"that we do have the technologies needed\". Which caveat does it add, in line with the UN report?", options: [
        ["Running a system fully on wind is hard: a combination of many low-emission technologies with energy storage is the most likely solution", true, "The UN report excludes storage and grid reinforcement from its per-kWh numbers and warns that their additional impact may be non-negligible. One of the module's learning objectives is to discuss which additional technologies the electricity system might need."],
        ["Wind turbines emit as much as coal once the steel is counted", false, "Counting the steel is exactly what the life-cycle numbers do: 8 to 23 g/kWh against about 1,000."],
        ["Nuclear power must be excluded", false, "Nothing in the material excludes it. It has the lowest life-cycle emissions in the UN table."],
        ["Electricity demand has to be halved", false, "The exercise assumes the opposite: demand doubles because heating and transport are electrified."],
      ] },
    ],

    "wind-steel": [
      { q: "The steel balance of the offshore wind farm gives 90,000 tonnes of CO<sub>2</sub> and a lifetime production of 25.2 TWh. What is the normalised emission?", options: [
        ["About 4 g CO<sub>2</sub>/kWh", true, "$90 \\times 10^{9}$ g $/ (25.2 \\times 10^{9}$ kWh$) = 3.6$, which the slide rounds to about 4 g/kWh. Steel alone, without recycling, already gives a third to a half of the UN value for offshore wind."],
        ["About 0.28 g CO<sub>2</sub>/kWh", false, "That is energy divided by emissions (25.2 / 90). The emission goes on top."],
        ["About 3,600 g CO<sub>2</sub>/kWh", false, "A thousand times too high: 25.2 TWh is $25.2 \\times 10^{9}$ kWh, not $25.2 \\times 10^{6}$."],
        ["About 90 g CO<sub>2</sub>/kWh", false, "90 is the number of kilotonnes. It still has to be divided by the lifetime energy."],
      ] },
      { q: "How is the farm's lifetime production of 25.2 TWh obtained?", options: [
        ["80 turbines × 3.6 MW × 8,760 h per year × 25 years × capacity factor 0.4", true, "$80 \\times 3.6 = 288$ MW; times 8,760 h gives 2,523 GWh a year at full power; times 0.4 gives 1,009 GWh a year; times 25 years gives 25,229 GWh, or 25.2 TWh."],
        ["80 turbines × 3.6 MW × 8,760 h per year × 25 years", false, "That is 63 TWh: full power every hour for 25 years. The fluctuating wind delivers 40% of it."],
        ["80 turbines × 3.6 MW × 25 years × 0.4", false, "That misses the hours: MW times years is not an energy until you count 8,760 hours per year."],
        ["50,000 t of steel × 6.8 MWh per tonne", false, "That is the energy used to make the steel (340 GWh), not the energy the farm produces."],
      ] },
      { q: "The farm uses 50,000 tonnes of steel made from iron ore at 1.9 t CO<sub>2</sub>e per tonne. What does that give, and how does it compare with the slide?", options: [
        ["95,000 t CO<sub>2</sub>e; the slide's $90 \\cdot 10^{3}$ t is this value rounded down", true, "$50\\,000 \\times 1.9 = 95\\,000$ t, which is 3.8 g/kWh over 25.2 TWh. The slide prints 90,000 t and 3.6, \"about 4\" either way."],
        ["26,300 t CO<sub>2</sub>e", false, "That divides the mass by the factor."],
        ["9,500 t CO<sub>2</sub>e", false, "A factor of ten too low. $5 \\times 10^{4} \\times 1.9 = 9.5 \\times 10^{4}$."],
        ["340,000 t CO<sub>2</sub>e", false, "340,000 is the energy for the steel in MWh ($50\\,000 \\times 6.8$), not its CO<sub>2</sub>."],
      ] },
      { q: "Making the farm's 50,000 t of steel takes 6.8 MWh per tonne. How long must the farm run to produce that much energy?", options: [
        ["About 4 months", true, "$50\\,000 \\times 6.8 = 340\\,000$ MWh $= 340$ GWh. The farm makes 1,009 GWh a year, so $340 / 1\\,009 = 0.34$ years. (An estimate from the slide's numbers for the steel only.)"],
        ["About 4 years", false, "Ten times too long: the farm produces about 1,000 GWh every year."],
        ["About 25 years, its whole life", false, "Then the farm would deliver no net energy. The steel's energy is 1.3% of the lifetime production."],
        ["About 3 days", false, "Three days of production is about 8 GWh, far less than 340 GWh."],
      ] },
      { q: "On the slide with Vestas' own life cycle studies, where do the carbon emissions of an onshore turbine arise?", options: [
        ["84 to 90% in material extraction, 7 to 9% in manufacture, 1 to 2% in plant set-up and 2 to 3% in operation", true, "The clouds on the right of the slide. Recycling at disposal is shown as a saving of 35 to 40%. This is why the lecture's simple model only needs a bill of materials."],
        ["Mostly in operation, from service vessels and spare parts", false, "Operation is only 2 to 3% on the slide. No fuel is burned while the turbine runs."],
        ["Half in transport of the blades", false, "Transport and plant set-up together are a few per cent."],
        ["Equally in all life-cycle stages", false, "Material extraction dominates with 84 to 90%."],
      ] },
      { q: "What does Lecture 2 say about the CO<sub>2</sub> intensity of Danish electricity?", options: [
        ["It was about 100 g CO<sub>2</sub>/kWh in 2020 and is expected to reach about 10 to 15 g CO<sub>2</sub>e/kWh with only wind turbines, unless the materials are made differently", true, "Slide 3 marks about 100 g/kWh on Energinet's curve (wind covered 45% of consumption in 2020). The conclusion: a floor of 10 to 15 g/kWh remains because of the materials of the turbines."],
        ["It is zero, because wind is by definition green", false, "That is the 2010 claim the lecture sets out to test: materials, installation and maintenance still emit."],
        ["It is about 1,000 g/kWh, like coal", false, "That was closer to the 1990 level on the Energinet chart (dotted curve)."],
        ["It cannot fall below 100 g/kWh", false, "Energinet's forecast on the same slide falls well below that by 2030."],
      ] },
    ],

    v162: [
      { q: "The V162 turbine contains 819.2 tonnes of steel and the simple model uses 3.62 g CO<sub>2</sub>e per g of steel. How much does the steel contribute?", options: [
        ["About 2,966 t CO<sub>2</sub>e", true, "$819.2 \\times 3.62 = 2\\,965.5$ t (a factor in g per g is the same number in t per t). That is 73% of the turbine's 4,058 t."],
        ["About 226 t CO<sub>2</sub>e", false, "That divides the mass by the factor."],
        ["About 1,557 t CO<sub>2</sub>e", false, "That uses 1.9 t per tonne, the blast furnace number for iron. The wind sector factor of the simple model, 3.62, covers the finished steel parts with manufacturing, installation and operation of the farm."],
        ["About 3.62 t CO<sub>2</sub>e", false, "That is the factor for one tonne. There are 819.2 tonnes."],
      ] },
      { q: "The model's total is 4,058 t CO<sub>2</sub>e. The turbine produces 21.6 GWh a year for 20 years. What is the Global Warming Potential per kWh?", options: [
        ["9.4 g CO<sub>2</sub>e/kWh", true, "$4\\,058 \\text{ t} / (21.6 \\times 20 \\text{ GWh}) = 4\\,058 / 432 = 9.4$ t/GWh $=$ g/kWh. Inside the UN range for onshore wind (7.8 to 16)."],
        ["188 g CO<sub>2</sub>e/kWh", false, "That divides by one year's production only. The materials serve the whole 20 years."],
        ["0.106 g CO<sub>2</sub>e/kWh", false, "That is 432 / 4,058: energy over emissions."],
        ["94 g CO<sub>2</sub>e/kWh", false, "A factor of ten too high: the lifetime production is 432 GWh, not 43.2."],
      ] },
      { q: "Concrete is 72% of the V162's mass but only 10% of its CO<sub>2</sub>e in the simple model. Why?", options: [
        ["Its emission factor is low: 0.17 g CO<sub>2</sub>e per g, against 3.62 for steel and 11.41 for glass fibre composite", true, "$2\\,453.6 \\times 0.17 = 417$ t for concrete, $819.2 \\times 3.62 = 2\\,966$ t for steel, $59.2 \\times 11.41 = 675$ t for the blades' composite. Mass shares and emission shares are different things."],
        ["Concrete is not included in the model", false, "It is. The row that is not included (factor 0) is \"Other\": copper, aluminium, plastics, 85.8 t."],
        ["Concrete absorbs CO<sub>2</sub> from the air", false, "The model has no such credit. The reason is the small factor per tonne."],
        ["Because the foundation is recycled", false, "The simple model includes no recycling at all."],
      ] },
      { q: "The glass fibre composite of the blades is 59.2 t at 11.41 g CO<sub>2</sub>e per g. What share of the turbine's 4,058 t CO<sub>2</sub>e is that, and what share of its 3,418 t mass?", options: [
        ["17% of the emissions from 2% of the mass", true, "$59.2 \\times 11.41 = 675$ t, and $675 / 4\\,058 = 16.6\\%$; $59.2 / 3\\,418 = 1.7\\%$. Per tonne the composite is the most emission-intensive material in the model."],
        ["2% of the emissions from 17% of the mass", false, "The other way round: little mass, a large emission."],
        ["73% of the emissions from 24% of the mass", false, "Those are the numbers for steel."],
        ["10% of the emissions from 72% of the mass", false, "Those are the numbers for concrete."],
      ] },
      { q: "Why is the simple model's 9.4 g CO<sub>2</sub>e/kWh \"considerably higher\" than Vestas' reported values on the earlier slide?", options: [
        ["Because the recycled fraction of the bill of materials at the end of life has not been subtracted", true, "The slide says so. The simple model covers manufacturing, installing and operating an onshore wind farm in Europe, \"but no recycling\"."],
        ["Because the V162 stands at a poor wind site", false, "Its capacity factor is 39.8% at 7.4 m/s, a good site."],
        ["Because the model includes the turbine's fuel", false, "A wind turbine has no fuel term."],
        ["Because the simple model uses a 100-year lifetime", false, "It uses the design lifetime of 20 years. A longer life would lower the result."],
      ] },
      { q: "The same V162 is placed on a site where it produces only 10.8 GWh a year (half the slide's value). What happens to its Global Warming Potential per kWh?", options: [
        ["It doubles to about 18.8 g CO<sub>2</sub>e/kWh", true, "Same materials, half the kWh: $4\\,058 / (10.8 \\times 20) = 18.8$. The site is part of the footprint, which is why the UN report gives ranges per region."],
        ["It stays 9.4 g CO<sub>2</sub>e/kWh", false, "The emissions are fixed when the turbine is built. Fewer kWh carry them, so each carries more."],
        ["It halves to 4.7 g CO<sub>2</sub>e/kWh", false, "Halving the production halves the denominator, which doubles the result."],
        ["It rises to 4,058 g CO<sub>2</sub>e/kWh", false, "4,058 is the total in tonnes. Divide by 216 GWh."],
      ] },
    ],

    lcoe: [
      { q: "What is the capital recovery factor for a discount rate of 5% per year and a lifetime of 20 years?", options: [
        ["0.080 per year", true, "$\\mathit{CRF} = w / (1 - (1+w)^{-LT}) = 0.05 / (1 - 1.05^{-20}) = 0.05 / 0.6231 = 0.0802$. Each year 8.0% of the investment must be recovered to pay it back with interest in 20 years."],
        ["0.050 per year", false, "That is 1/20: paying the investment back in 20 equal parts without any interest (the value for $w = 0$)."],
        ["0.377 per year", false, "That is $1.05^{-20}$, the present value of one euro received in year 20."],
        ["12.5 per year", false, "That is $1/\\mathit{CRF}$, the sum of the 20 discount factors."],
      ] },
      { q: "The V162 costs $1.4 \\text{ M€/MW} \\times 6.2 \\text{ MW} = 8.68$ M€ and produces 21,600 MWh a year. With $\\mathit{CRF} = 0.0802$, what is the capital part of its levelised cost?", options: [
        ["About 32.2 €/MWh", true, "$8.68 \\times 10^{6} \\times 0.0802 = 696\\,500$ € per year, divided by 21,600 MWh gives 32.2 €/MWh. (The slide rounds the investment to 8.6 M€ but its 32.2 follows from 8.68.)"],
        ["About 20.1 €/MWh", false, "That spreads the investment over 20 years without interest ($\\mathit{CRF} = 0.05$)."],
        ["About 402 €/MWh", false, "That divides the whole investment by one year's production, as if it had to be repaid in a year."],
        ["About 3.6 €/MWh", false, "That is the fixed operating cost per MWh."],
      ] },
      { q: "The fixed operating cost is 12,600 € per MW per year. What does it add per MWh for the 6.2 MW turbine with 21,600 MWh a year?", options: [
        ["About 3.6 €/MWh", true, "$12\\,600 \\times 6.2 = 78\\,120$ € per year, and $78\\,120 / 21\\,600 = 3.62$ €/MWh."],
        ["About 0.58 €/MWh", false, "That forgets the 6.2 MW: 12,600 / 21,600."],
        ["About 12,600 €/MWh", false, "That is the cost per MW of capacity per year, not per MWh produced."],
        ["About 1.35 €/MWh", false, "That is the variable operating cost, which is given per MWh already."],
      ] },
      { q: "Adding the three parts (capital 32.2, fixed operation 3.6, variable operation 1.35 €/MWh), what is the levelised cost of the V162's electricity, and how does it compare with the slide's EU figure for onshore wind in 2018?", options: [
        ["About 37 €/MWh, below the EU27 value of 59 €/MWh", true, "$32.2 + 3.6 + 1.35 = 37.2$ €/MWh. The lecture draws its 37 €/MWh line into the European Commission's chart, left of every technology's 2018 bar (onshore wind was the cheapest at 59)."],
        ["About 37 €/kWh", false, "The unit is €/MWh. Per kWh it is 0.037 €, under 4 euro cents."],
        ["About 59 €/MWh, the same as the EU value", false, "59 is the EU27 average for 2018 in the chart. The lecture's estimate for the V162 is 37."],
        ["About 133 €/MWh", false, "That is rooftop solar PV in the EU chart."],
      ] },
      { q: "The Danish Energy Agency gives a discount rate of 4 to 6% per year. What happens to the V162's levelised cost if the rate is 6% instead of 5%?", options: [
        ["It rises to about 40 €/MWh, because the capital recovery factor rises to 0.0872", true, "$8.68 \\text{ M€} \\times 0.0872 / 21\\,600 = 35.0$, plus 3.6 and 1.35 gives 40.0 €/MWh (34.5 at 4%). Wind is almost all investment, so its cost is sensitive to the cost of capital."],
        ["Nothing: the discount rate only matters for fuel plants", false, "The reverse. A technology with high investment and no fuel is the most sensitive to the discount rate."],
        ["It falls, because future costs are discounted more", false, "The costs come first (the investment in year 0) and the energy later, so discounting more raises the cost per MWh."],
        ["It rises by exactly 1 €/MWh", false, "The capital part rises from 32.2 to 35.0, almost 3 €/MWh."],
      ] },
    ],

    circularity: [
      { q: "Which three materials go into a wind turbine blade on the lecture's circularity slide?", options: [
        ["Glass fibre fabric, balsa wood or foam, and resin", true, "The fibres carry the load, the balsa or foam core keeps the shell stiff, the resin (epoxy) glues it all into one composite. That bond is what makes blades hard to recycle."],
        ["Steel, concrete and copper", false, "Those are in the tower, foundation and generator, which are readily recyclable."],
        ["Aluminium, glass and silicon", false, "That is closer to a solar panel."],
        ["Carbon steel plates welded together", false, "That describes a tower or monopile."],
      ] },
      { q: "What was the \"great news on turbine blade recycling in 2023\"?", options: [
        ["Glass fibres recovered from old blades (cut, shredded, ground, pyrolysed to remove the epoxy, milled) were remelted at 1 to 5% into new glass fibre, with mechanical properties as good as normal fibres", true, "DecomBlades and 3B-Fibreglass made 72 tonnes this way, and DTU Wind and Energy Systems tested the fibres. It can enable blade-to-blade circularity of the glass fibres."],
        ["Blades are now made of steel", false, "No such change is described. The news is about recycling the glass fibre."],
        ["Old blades can be landfilled without a permit", false, "Landfill is the route the slide wants to avoid."],
        ["Whole blades are reused in cement production", false, "Shredded blades going into cement production or noise screens is an older route on the previous slide. It is not a circular material flow: the fibre is lost."],
      ] },
      { q: "Which of these is NOT among the \"new solutions\" in the conclusion of Lecture 2?", options: [
        ["Shortening the design lifetime of the turbines", true, "A shorter life would spread the same materials over fewer kWh and raise the footprint. The slide's list: designs with less material (especially concrete in onshore foundations), green steel and green cement, remelted steel in towers and monopiles, hydrogen-based iron making, and other materials such as wood in towers."],
        ["Refining iron ore with hydrogen, with water instead of CO<sub>2</sub> as the chemical emission", false, "This is on the list: $\\mathrm{Fe_2O_3 + 3H_2 \\rightarrow 2Fe + 3H_2O}$."],
        ["Low-footprint steel in tower and monopile by using remelted steel", false, "This is on the list (0.7 instead of 1.9 t CO<sub>2</sub>e per tonne on the materials slide)."],
        ["Turbines based on completely different materials, such as wood in towers", false, "This is on the list, with a question mark."],
      ] },
      { q: "Why can a turbine manufacturer not simply halve the amount of steel and concrete?", options: [
        ["Design standards (IEC 61400-1 and 61400-3) dictate the material usage, because manufacturers must guarantee a small chance of major failure during the design lifetime", true, "The last point of the conclusion. Material use follows from safety margins over 20 to 25 years of loads, so reductions have to come from better designs and lower-carbon materials."],
        ["Because steel and concrete are free", false, "They are a large part of the 1.4 M€/MW investment."],
        ["Because the UN forbids it", false, "The limit comes from engineering standards for turbine design."],
        ["Because lighter turbines produce less electricity", false, "Production depends on rotor area and wind. The material is needed for strength."],
      ] },
    ],

    scaling: [
      { q: "In the exercise's version of $I = P \\times A \\times T$ for a country, what are $A$ and $T$?", options: [
        ["$A$: electricity consumption per citizen per year (kWh/person/year). $T$: emission of the technology mix (g CO<sub>2</sub>e/kWh)", true, "Persons × kWh per person per year × g per kWh gives g CO<sub>2</sub>e per year, which the tool reports in Gt. $T$ is the mix's weighted emission factor."],
        ["$A$: the area of the country. $T$: the time span", false, "$A$ is affluence and $T$ technology in the IPAT equation."],
        ["$A$: income per person. $T$: the number of power plants", false, "Affluence is measured here directly as electricity use per person, and technology as emission per kWh."],
        ["$A$: the average emission factor. $T$: the total production", false, "Swapped, and production is $P \\times A$ together."],
      ] },
      { q: "The tool uses 35.5 TWh a year for Denmark with 5.9 million people, and 22,500 TWh for the world with 8 billion. How does electricity per person compare?", options: [
        ["Denmark about 6,000 kWh, the world about 2,800 kWh: a Dane uses about 2.1 times the world average", true, "$35.5 \\times 10^{9} / 5.9 \\times 10^{6} = 6\\,017$ kWh and $22.5 \\times 10^{12} / 8 \\times 10^{9} = 2\\,813$ kWh per person per year."],
        ["Denmark about 600 kWh, the world about 2,800 kWh", false, "A factor of ten off for Denmark: $35.5 \\times 10^{9} / 5.9 \\times 10^{6}$ is about 6,000."],
        ["They are the same, about 2,800 kWh", false, "Then scaling Denmark to the planet would give the world's own production. It gives more than twice as much."],
        ["Denmark about 166 kWh", false, "That is population divided by production in GWh: the ratio upside down."],
      ] },
      { q: "What is the \"equivalent world production\" when Denmark's electricity use is scaled to the planet?", options: [
        ["$35.5 \\text{ TWh} \\times 8 \\times 10^{9} / 5.9 \\times 10^{6} = 48\\,100$ TWh per year", true, "Multiply the country's production by the ratio of world to country population (cell C31: $4.81 \\times 10^{13}$ kWh). Doubled for 2050 it is 96,300 TWh."],
        ["35.5 TWh", false, "That is Denmark's own production, which emits only 0.012 Gt."],
        ["22,500 TWh", false, "That is the actual world production in the tool, not Denmark scaled up."],
        ["$35.5 \\text{ TWh} \\times 5.9 \\times 10^{6} / 8 \\times 10^{9} = 0.026$ TWh", false, "The population ratio is upside down: scaling up multiplies by world over country."],
      ] },
      { q: "In the business-as-usual scenario the mix stays at 503 g CO<sub>2</sub>e/kWh while production doubles to 45,000 TWh in 2050. The tool's v3 boundary for 2050 is 8.6 Gt. How large is the emission relative to the boundary?", options: [
        ["263%", true, "$0.503 \\times 45 \\times 10^{12}$ kg $= 22.6$ Gt, and $22.6 / 8.6 = 2.63$. Electricity alone would emit more than two and a half times what all sectors together may emit."],
        ["27%", false, "That is the tool's value for the start year: 11.3 Gt divided by 42.2 Gt (the pathway's 2025 value)."],
        ["131%", false, "That keeps today's production. The scenario doubles it."],
        ["38%", false, "That is 8.6 / 22.6: the fraction upside down."],
      ] },
      { q: "Denmark's mix in the tool (344 g CO<sub>2</sub>e/kWh) is cleaner than the world's (503 g). Why does \"the world living like the Danes\" still violate the 2050 boundary by more (385% against 263%)?", options: [
        ["Because a Dane uses about 2.1 times as much electricity as the world average, which outweighs the cleaner mix", true, "$I = P \\times A \\times T$: $T$ is 0.68 of the world's, but $A$ is 2.14 times. $0.68 \\times 2.14 = 1.46$, and $263\\% \\times 1.46 = 385\\%$ (33.1 Gt against 8.6)."],
        ["Because Denmark has more coal than the world", false, "The tool has 30% in the hard coal row for Denmark against 39% for the world."],
        ["Because Denmark's population grows faster", false, "Both populations are held constant in the tool."],
        ["Because wind turbines emit more than coal per kWh", false, "12.4 against 1,020 g/kWh."],
      ] },
      { q: "The lecture's \"green Denmark\" for 2050 (only hydro, nuclear, solar PV and wind) has about 28 g CO<sub>2</sub>e/kWh. Scaled to the planet with doubled production (96,300 TWh), does it comply with the 8.6 Gt boundary?", options: [
        ["Yes: about 2.7 Gt, roughly 31% of the boundary", true, "$0.028 \\times 96.3 \\times 10^{12}$ kg $= 2.7$ Gt. The lecture adds the catch: renewables level out at about 5 to 20 g/kWh because of their materials, so low-carbon material manufacturing is needed after 2050."],
        ["No: about 27 Gt", false, "A factor of ten too high. 28 g is 0.028 kg."],
        ["Yes: exactly 0 Gt, renewables emit nothing", false, "28 g/kWh is small but not zero, and at 96,300 TWh it is still 2.7 Gt."],
        ["No: about 33 Gt, the same as before", false, "33 Gt belongs to the unchanged Danish mix of the tool (344 g/kWh)."],
      ] },
      { q: "Energinet's chart for 2022 shows 10% coal, 17% biofuel, 2% garbage and 1% oil in Danish electricity. The tool's Danish mix has 30% \"hard coal\". What should you conclude?", options: [
        ["The tool's 30% equals the sum of those four shares ($10 + 17 + 2 + 1$): the UN table has no biomass, waste or oil rows, and the hard coal factor is applied to all of them", true, "The UN report leaves biopower out on purpose. Counting biofuel as coal makes the tool's Danish factor 344 g/kWh, far above the roughly 100 g/kWh that Lecture 2 quotes from Energinet. Treat the Danish result as a deliberately conservative example."],
        ["Denmark burned three times more coal than Energinet reports", false, "The chart in the lecture says 10% coal."],
        ["The tool is correct and Energinet is wrong", false, "Nothing in the material says so. The two differ because the tool has only the UN table's technologies."],
        ["Biofuel is the same thing as hard coal", false, "They are different fuels. They share a row in the tool because the UN table offers no other."],
      ] },
    ],
  };


  /* =====================================================================
     Labs
     ===================================================================== */

  /* --- 1. From installed power to energy (Lecture 2, slides 7 and 10; UN report Table 7) --- */
  function labCapacity(el) {
    const { controls, view } = QM.lab(el, {
      title: "From megawatts to kilowatt-hours",
      hint: "A plant is sold by its power (MW) but judged by its energy (kWh). Set the number of units, their rated power and the capacity factor, or load one of the course's examples.",
    });
    const n = QM.slider(controls, { label: "Number of units", min: 1, max: 200, step: 1, value: 80, fmt: (v) => QM.fixed(v) });
    const mw = QM.slider(controls, { label: "Rated power per unit", min: 0.5, max: 15, step: 0.1, value: 3.6, fmt: (v) => QM.fixed(v, 1) + " MW" });
    const cf = QM.slider(controls, { label: "Capacity factor", min: 0.1, max: 1, step: 0.002, value: 0.4, fmt: (v) => QM.fixed(100 * v, 1) + "%" });
    const lt = QM.slider(controls, { label: "Lifetime", min: 10, max: 40, step: 1, value: 25, fmt: (v) => QM.fixed(v) + " years" });
    const btns = QM.btnRow(controls);
    function preset(a, b, c, d) { n.set(a); mw.set(b); cf.set(c); lt.set(d); }
    QM.button(btns, "Offshore farm (L2)", () => preset(FARM.n, FARM.mw, FARM.cf, FARM.years));
    QM.button(btns, "One V162", () => preset(1, V162.mw, 0.398, V162.lt));
    QM.button(btns, "UN onshore, EU", () => preset(1, 2.5, 0.228, 20));
    const stats = QM.stats(view, [
      { key: "p", label: "Installed power" }, { key: "h", label: "Full-load hours per year" },
      { key: "y", label: "Energy per year" }, { key: "l", label: "Energy over the lifetime" },
    ]);
    const c1 = canvas("short");
    view.append(c1);
    const verdict = verdictBox(view);
    let s1 = {};
    const d1 = QM.bars(c1, () => s1);
    function update() {
      const P = n.value * mw.value;                 // MW
      const full = P * 8760 / 1000;                 // GWh per year at full power
      const year = full * cf.value;                 // GWh per year
      const life = year * lt.value / 1000;          // TWh
      stats.set("p", fmt(P, 3) + " MW");
      stats.set("h", QM.fixed(8760 * cf.value) + " h");
      stats.set("y", fmt(year, 4) + " GWh", "hi");
      stats.set("l", fmt(life, 3) + " TWh");
      s1 = { bars: [{ label: "Full power all year", value: full, color: "muted" }, { label: "Actually produced", value: year, color: "accent" }], y: { min: 0, label: "GWh per year" } };
      setVerdict(verdict, "", "$E = " + fmt(P, 3) + "\\text{ MW} \\times 8\\,760\\text{ h} \\times " + QM.fixed(cf.value, 3) + " = " + fmt(year * 1000, 4) + "$ MWh a year, and <b>" + fmt(life, 3) + " TWh</b> in " + lt.value + " years. This lifetime energy is the denominator of every emission factor on this page. For scale: the world produced about 26,900 TWh in 2019.");
      d1();
    }
    [n, mw, cf, lt].forEach((s) => (s.onchange = update));
    update();
  }

  /* --- 2. CO2 from burning fuels and from making materials (Lecture 1, slides 8 and 10) --- */
  function labMaterials(el) {
    const { controls, view } = QM.lab(el, {
      title: "Where the CO₂ comes from: fuels and materials",
      hint: "Left: the CO₂ per kg of fuel, counted from the formulas on the slide (each carbon atom leaves as one CO₂). Right: a bill of materials times the slide's material factors. The default masses are the V162 turbine of Lecture 2.",
    });
    /* Formulas from Lecture 1, slide 8. c = carbon atoms per molecule, M = molar mass [g/mol] (C 12.011, H 1.008, O 15.999, N 14.007). */
    const FUELS = [
      { name: "Coal (C)", c: 1, M: 12.011 }, { name: "Methane", c: 1, M: 16.043 }, { name: "PET plastic", c: 10, M: 192.17 },
      { name: "Wood", c: 6, M: 180.16 }, { name: "Hydrogen", c: 0, M: 2.016 }, { name: "Ammonia", c: 0, M: 17.031 },
    ];
    const steel = QM.slider(controls, { label: "Steel", min: 0, max: 3000, step: 10, value: 820, fmt: (v) => QM.fixed(v) + " t" });
    const rec = QM.slider(controls, { label: "of which remelted recycled steel", min: 0, max: 100, step: 5, value: 0, fmt: (v) => QM.fixed(v) + "%" });
    const conc = QM.slider(controls, { label: "Concrete", min: 0, max: 5000, step: 10, value: 2450, fmt: (v) => QM.fixed(v) + " t" });
    const si = QM.slider(controls, { label: "Silicon", min: 0, max: 100, step: 1, value: 0, fmt: (v) => QM.fixed(v) + " t" });
    const cu = QM.slider(controls, { label: "Copper", min: 0, max: 100, step: 1, value: 0, fmt: (v) => QM.fixed(v) + " t" });
    const stats = QM.stats(view, [{ key: "lo", label: "Low estimate" }, { key: "hi", label: "High estimate" }, { key: "top", label: "Largest item" }]);
    const split = h("div", { class: "split" });
    const c1 = canvas(), c2 = canvas();
    split.append(h("div", null, [h("div", { class: "panel-title", text: "kg CO₂ per kg of fuel burned" }), c1]), h("div", null, [h("div", { class: "panel-title", text: "t CO₂e from the materials (low, and extra up to high)" }), c2]));
    view.append(split);
    const verdict = verdictBox(view);
    let s2 = {};
    QM.bars(c1, { bars: FUELS.map((f) => ({ label: f.name, value: (f.c * 44.009) / f.M, color: f.c ? "hi" : "ok" })), y: { min: 0, fmt: (v) => QM.fixed(v, 2) } })();
    const d2 = QM.bars(c2, () => s2);
    function update() {
      const fs = STEEL.ef * (1 - rec.value / 100) + STEEL.efRecycled * (rec.value / 100);
      // slide 10: concrete 0.1 to 0.2, silicon 5 to 16, copper 3 to 4 t CO2e per tonne
      const items = [
        { label: "Steel", lo: steel.value * fs, hi: steel.value * fs },
        { label: "Concrete", lo: conc.value * 0.1, hi: conc.value * 0.2 },
        { label: "Silicon", lo: si.value * 5, hi: si.value * 16 },
        { label: "Copper", lo: cu.value * 3, hi: cu.value * 4 },
      ];
      const lo = items.reduce((a, b) => a + b.lo, 0), hi = items.reduce((a, b) => a + b.hi, 0);
      const top = items.slice().sort((a, b) => b.hi - a.hi)[0];
      stats.set("lo", fmt(lo, 3) + " t");
      stats.set("hi", fmt(hi, 3) + " t", "hi");
      stats.set("top", hi > 0 ? top.label : "none");
      s2 = { bars: items.map((it) => ({ label: it.label, parts: [{ value: it.lo, color: "accent", label: "low" }, { value: it.hi - it.lo, color: "warn", label: "up to high" }] })), y: { min: 0, label: "t CO2e" }, legend: true };
      setVerdict(verdict, "", "Steel at " + QM.fixed(fs, 2) + " t CO₂e per tonne (1.9 from ore, 0.7 remelted) gives <b>" + fmt(steel.value * fs, 3) + " t</b>. In total the materials cause " + fmt(lo, 3) + " to " + fmt(hi, 3) + " t CO₂e. These are the raw material factors of Lecture 1. The wind sector factors of Lecture 2 (3.62 for steel, 0.17 for concrete) are for finished, installed and operated components, so they give more: 4,058 t for the same turbine.");
      d2();
    }
    [steel, rec, conc, si, cu].forEach((s) => (s.onchange = update));
    update();
  }

  /* --- 3. Normalising embodied emissions by the lifetime energy (Lecture 1, slide 12; V162 of Lecture 2, slide 12) --- */
  function labNormalise(el) {
    const { controls, view } = QM.lab(el, {
      title: "One turbine, many emission factors",
      hint: "The V162's materials cause 4,058 t CO₂e wherever it stands. The kWh it delivers depend on the site and on how long it runs. Move the capacity factor, the lifetime and a recycling credit and watch g CO₂e per kWh.",
    });
    const emb = V162.concrete * V162.efConcrete + V162.steel * V162.efSteel + V162.gfc * V162.efGfc; // 4058.1 t
    const cf = QM.slider(controls, { label: "Capacity factor", min: 0.1, max: 0.6, step: 0.002, value: 0.398, fmt: (v) => QM.fixed(100 * v, 1) + "%" });
    const lt = QM.slider(controls, { label: "Lifetime", min: 10, max: 40, step: 1, value: 20, fmt: (v) => QM.fixed(v) + " years" });
    const credit = QM.slider(controls, { label: "Recycling credit (share of embodied emissions)", min: 0, max: 50, step: 1, value: 0, fmt: (v) => QM.fixed(v) + "%" });
    const stats = QM.stats(view, [{ key: "e", label: "Lifetime energy" }, { key: "m", label: "Net emissions" }, { key: "ef", label: "Emission factor" }, { key: "coal", label: "Coal emits" }]);
    const c1 = canvas();
    view.append(c1);
    const verdict = verdictBox(view);
    let s1 = {};
    const d1 = QM.plot(c1, () => s1);
    const efAt = (c, years, cr) => (emb * (1 - cr / 100) * 1e6) / (V162.mw * 1000 * 8760 * c * years); // g per kWh
    function update() {
      const e = V162.mw * 8760 * cf.value * lt.value / 1000; // GWh
      const net = emb * (1 - credit.value / 100);
      const ef = efAt(cf.value, lt.value, credit.value);
      stats.set("e", fmt(e, 3) + " GWh");
      stats.set("m", fmt(net, 4) + " t");
      stats.set("ef", QM.fixed(ef, 1) + " g/kWh", ef <= 16 ? "good" : "warn");
      stats.set("coal", QM.fixed(1023 / ef) + " times more");
      const pts = [];
      for (let c = 0.1; c <= 0.6001; c += 0.01) pts.push([100 * c, efAt(c, lt.value, credit.value)]);
      s1 = {
        x: { min: 10, max: 60, label: "capacity factor (%)" }, y: { min: 0, max: 45, label: "g CO2e per kWh" },
        series: [{ points: pts, color: "accent" }],
        bands: [{ y0: 7.8, y1: 16, color: "ok" }],
        marks: [{ y: 16, label: "UN range for onshore wind, 7.8 to 16", color: "ok" }],
        dots: CF_REGION.map(([name, c]) => ({ x: c, y: efAt(c / 100, lt.value, credit.value), label: name, color: "muted", r: 4 })).concat([{ x: 100 * cf.value, y: ef, label: QM.fixed(ef, 1) + " g", color: "hi" }]),
      };
      setVerdict(verdict, ef <= 16 ? "good" : "warn", "$\\mathit{EF} = " + fmt(net, 4) + "\\text{ t} / " + fmt(e, 3) + "\\text{ GWh} = " + QM.fixed(ef, 1) + "$ g CO₂e/kWh. The grey dots put the same turbine at the capacity factors the UN report assumes for onshore wind in five regions (Table 7): the footprint of identical hardware differs by a factor of two between India and Latin America.");
      d1();
    }
    [cf, lt, credit].forEach((s) => (s.onchange = update));
    update();
  }

  /* --- 4. The UN ranges per technology (Figure 1 of the UN report; Lecture 1, slide 13) --- */
  function labRanges(el) {
    const { controls, view } = QM.lab(el, {
      title: "Life-cycle greenhouse gas emissions of 22 technologies",
      hint: "Pick a family. Each bar runs from the lowest regional value (bottom segment) over the European value used in the exercise tool to the highest regional value. Mind the scale: it changes by a factor of 50 between families.",
    });
    const GROUPS = { main: ["coal", "gas", "hydro", "nuclear", "pv", "onshore"], fossil: ["coal", "coalIgcc", "coalSc", "gas", "coalCcs", "coalIgccCcs", "coalScCcs", "gasCcs"], low: ["hydro660", "hydro", "nuclear", "csp", "cspTrough"], pv: ["pv", "pvRoof", "cdte", "cdteRoof", "cigs", "cigsRoof"], wind: ["onshore", "offConcrete", "offshore"] };
    const grp = QM.seg(controls, { label: "Technologies", options: [["main", "Main six"], ["fossil", "Coal and gas"], ["low", "Hydro, nuclear, CSP"], ["pv", "Solar PV"], ["wind", "Wind"]], value: "main" });
    const stats = QM.stats(view, [{ key: "lo", label: "Lowest in view" }, { key: "hi", label: "Highest in view" }, { key: "f", label: "Factor between them" }]);
    const c1 = canvas();
    view.append(c1);
    const tbl = h("div");
    view.append(tbl);
    const verdict = verdictBox(view);
    let s1 = {};
    const d1 = QM.bars(c1, () => s1);
    function update() {
      const list = GROUPS[grp.value].map((k) => T[k]);
      const lo = list.slice().sort((a, b) => a.lo - b.lo)[0], hi = list.slice().sort((a, b) => b.hi - a.hi)[0];
      stats.set("lo", lo.short + ", " + fmt(lo.lo, 3) + " g", "good");
      stats.set("hi", hi.short + ", " + fmt(hi.hi, 4) + " g", "bad");
      stats.set("f", QM.fixed(hi.hi / lo.lo) + " times");
      s1 = {
        bars: list.map((t) => { const e = Math.min(Math.max(1000 * t.ef, t.lo), t.hi); return { label: t.short, parts: [{ value: t.lo, color: "line-2", label: "up to the minimum" }, { value: e - t.lo, color: "accent", label: "minimum to EU value" }, { value: t.hi - e, color: "warn", label: "EU value to maximum" }] }; }),
        y: { min: 0, label: "g CO2e per kWh" }, legend: true,
      };
      tbl.innerHTML = "";
      tbl.append(table([{ t: "Technology" }, { t: "Minimum", num: 1 }, { t: "EU value (tool)", num: 1 }, { t: "Maximum", num: 1 }], list.map((t) => ({ cells: [t.name, fmt(t.lo, 3), fmt(1000 * t.ef, 3), fmt(t.hi, 4)] }))));
      setVerdict(verdict, "", "Values in g CO₂e per kWh. The spread inside a family comes from the region (methane leaking from mines, sunshine, wind, plant efficiency), the spread between families from whether a fuel is burned: <b>" + hi.short + "</b> at its worst is " + QM.fixed(hi.hi / lo.lo) + " times <b>" + lo.short + "</b> at its best.");
      d1();
    }
    grp.onchange = update;
    update();
  }

  /* --- 5. The other impact categories (Lecture 1, slides 22 and 24) --- */
  function labIndicators(el) {
    const { controls, view } = QM.lab(el, {
      title: "Seven indicators, five technologies: who is worst at what?",
      hint: "Choose an indicator of the lecture's summary table. Coal loses on four of the seven, but not on all, and carbon capture buys its climate gain with every other column.",
    });
    const ind = QM.select(controls, { label: "Indicator", options: IND.map((i) => [i.key, i.name]), value: "cc" });
    const ccs = QM.toggle(controls, { label: "Add coal and gas with CCS (Table 13)", value: false });
    const stats = QM.stats(view, [{ key: "hi", label: "Highest" }, { key: "lo", label: "Lowest" }, { key: "f", label: "Spread" }]);
    const c1 = canvas();
    view.append(c1);
    const verdict = verdictBox(view);
    let s1 = {};
    const d1 = QM.bars(c1, () => s1);
    function update() {
      const I = IND.find((i) => i.key === ind.value);
      const rows = ccs.value ? MAIN.concat(CCS) : MAIN;
      const sorted = rows.slice().sort((a, b) => b[I.key] - a[I.key]);
      const hi = sorted[0], lo = sorted[sorted.length - 1];
      stats.set("hi", hi.name + ": " + fmt(hi[I.key], 4), "bad");
      stats.set("lo", lo.name + ": " + fmt(lo[I.key], 3), "good");
      stats.set("f", "factor " + fmt(hi[I.key] / lo[I.key], 3));
      s1 = { bars: rows.map((r) => ({ label: r.name, value: r[I.key], color: r === hi ? "bad" : r === lo ? "ok" : "accent" })), y: { min: 0, label: I.unit, fmt: (v) => fmt(v, 3) } };
      setVerdict(verdict, "", "<b>" + I.name + "</b> (" + I.unit + "): " + hi.name + " is highest and " + lo.name + " lowest, a factor of " + fmt(hi[I.key] / lo[I.key], 3) + ". The lecture's remark: the largest difference is seen for climate change (about 200), with only about 14 for ionising radiation and 16 for dissipated water.");
      d1();
    }
    ind.onchange = update; ccs.onchange = update;
    update();
  }

  /* --- 6. The emission factor of a mix (Lecture 3, slide 3; tool rows 3 to 24, 33 and 40) --- */
  function labMix(el) {
    const { controls, view } = QM.lab(el, {
      title: "Build an electricity mix",
      hint: "Set the shares of eight technologies. The lab rescales them to 100%, weights the UN emission factors and multiplies by the yearly production, exactly as the exercise tool does.",
    });
    const keys = ["coal", "gas", "hydro", "nuclear", "csp", "pv", "onshore", "offshore"];
    const sl = mixSliders(controls, keys, MIX.bau, () => update());
    const prod = QM.slider(controls, { label: "Production per year", min: 5000, max: 60000, step: 500, value: 22500, fmt: (v) => QM.fixed(v) + " TWh" });
    const btns = QM.btnRow(controls);
    QM.button(btns, "World today (tool)", () => { sl.set(MIX.bau); prod.set(22500); });
    QM.button(btns, "Green 2050 (tool)", () => { sl.set(MIX.green); prod.set(45000); });
    QM.button(btns, "No coal, no gas", () => { sl.set({ hydro: 15, nuclear: 9, csp: 1, pv: 25, onshore: 40, offshore: 10 }); });
    const stats = QM.stats(view, [{ key: "sum", label: "Shares entered" }, { key: "ef", label: "Average emission factor" }, { key: "em", label: "Emission per year" }, { key: "fos", label: "Coal and gas cause" }]);
    const c1 = canvas();
    view.append(c1);
    const verdict = verdictBox(view);
    let s1 = {};
    const d1 = QM.bars(c1, () => s1);
    function update() {
      const { shares, sum } = norm(sl.get());
      const ef = weighted(shares);
      const em = gtOf(prod.value * 1e9, ef);
      const fos = ef > 0 ? ((shares.coal / 100) * T.coal.ef + (shares.gas / 100) * T.gas.ef) / ef : 0;
      stats.set("sum", QM.fixed(sum, 1) + "%", Math.abs(sum - 100) < 0.01 ? "good" : "warn");
      stats.set("ef", g1(ef), "hi");
      stats.set("em", gt(em));
      stats.set("fos", pct(fos));
      s1 = { bars: keys.map((k) => ({ label: T[k].short, value: 10 * shares[k] * T[k].ef, color: COLORS[k] })), y: { min: 0, label: "g CO2e in the average kWh", fmt: (v) => fmt(v, 3) } };
      const b = PATH.v3.p15[7];
      setVerdict(verdict, sum === 0 ? "warn" : em <= b ? "good" : "bad", sum === 0 ? "Enter at least one share." :
        "$\\mathit{EF}_{average} = " + fmt(1000 * ef, 4) + "$ g CO₂e/kWh and $E_m = " + fmt(ef, 3) + " \\times " + fmt(prod.value, 3) + " \\times 10^{9}\\text{ kWh} = " + fmt(em, 3) + "$ Gt CO₂e a year. " +
        (Math.abs(sum - 100) < 0.01 ? "" : "Your shares add up to " + QM.fixed(sum, 1) + "%, so they were rescaled to 100%. ") +
        "That is <b>" + pct(em / b) + "</b> of the 8.6 Gt the 1.5 degree pathway leaves for everything in 2050.");
      d1();
    }
    prod.onchange = update;
    update();
  }

  /* --- 7. A constant emission against a falling boundary (Lecture 1, slides 29 to 31; tool sheet "UN GHG scenarios") --- */
  function labPathway(el) {
    const { controls, view } = QM.lab(el, {
      title: "When does an unchanged emission hit the boundary?",
      hint: "The curve is what all of humanity may emit. The flat line is one source that does not change. Load coal power, or coal and gas, and read off the year in which that source alone fills the whole budget.",
    });
    const lev = QM.slider(controls, { label: "Constant emission", min: 0, max: 30, step: 0.1, value: 9.7, fmt: (v) => QM.fixed(v, 1) + " Gt" });
    const tgt = QM.seg(controls, { label: "Pathway", options: [["p15", "1.5 °C"], ["p20", "2.0 °C"]], value: "p15" });
    const ver = QM.seg(controls, { label: "Data", options: [["v3", "2022 report (lecture)"], ["v3b", "2026 tool"]], value: "v3" });
    const btns = QM.btnRow(controls);
    QM.button(btns, "Coal, 9.7 Gt", () => lev.set(9.7));
    QM.button(btns, "Coal + gas, 12.5 Gt", () => lev.set(12.5));
    QM.button(btns, "Tool's world mix, 11.3 Gt", () => lev.set(11.3));
    QM.button(btns, "Coal replaced by wind, 0.1 Gt", () => lev.set(0.1));
    const stats = QM.stats(view, [{ key: "now", label: "Share of today's 53 Gt" }, { key: "s30", label: "Share of the 2030 level" }, { key: "s50", label: "Share of the 2050 level" }, { key: "x", label: "Fills the budget in" }]);
    const c1 = canvas("tall");
    view.append(c1);
    const verdict = verdictBox(view);
    let s1 = {};
    const d1 = QM.plot(c1, () => s1);
    function update() {
      const P = PATH[ver.value], arr = P[tgt.value], other = P[tgt.value === "p15" ? "p20" : "p15"], L = lev.value;
      const cr = crossYear(arr, L);
      stats.set("now", pct(L / 53));
      stats.set("s30", pct(L / arr[3]));
      stats.set("s50", pct(L / arr[7]), L > arr[7] ? "bad" : "good");
      stats.set("x", cr.year ? QM.fixed(cr.year, 1) : cr.never ? "not before 2050" : "from the start", cr.year ? "bad" : cr.never ? "good" : "bad");
      s1 = {
        x: { min: 2015, max: 2050, label: "year", fmt: (v) => String(v) }, y: { min: 0, max: 62, label: "Gt CO2e per year" },
        series: [
          { points: YEARS.map((y, i) => [y, arr[i]]), color: "accent", fill: true, label: tgt.value === "p15" ? "1.5 °C pathway" : "2.0 °C pathway" },
          { points: YEARS.map((y, i) => [y, other[i]]), color: "muted", dash: true, label: tgt.value === "p15" ? "2.0 °C pathway" : "1.5 °C pathway" },
          { points: [[2015, L], [2050, L]], color: "bad", label: "constant emission" },
        ],
        dots: cr.year ? [{ x: cr.year, y: L, label: QM.fixed(cr.year, 1), color: "bad" }] : [],
        legend: true,
      };
      setVerdict(verdict, cr.year ? "bad" : cr.never ? "good" : "bad",
        cr.year ? "<b>" + fmt(L, 3) + " Gt</b> is " + pct(L / 53) + " of today's emissions, " + pct(L / arr[3]) + " of the " + QM.fixed(arr[3]) + " Gt allowed in 2030, and from <b>" + QM.fixed(cr.year, 1) + "</b> on it is more than the whole pathway allows for all sectors together. (" + P.name + ", straight lines between the five-year points.)"
          : cr.never ? "<b>" + fmt(L, 3) + " Gt</b> stays below the pathway all the way to 2050, where it takes " + pct(L / arr[7], 1) + " of the " + fmt(arr[7], 2) + " Gt allowed."
            : "This level is above the pathway already.");
      d1();
    }
    lev.onchange = update; tgt.onchange = update; ver.onchange = update;
    update();
  }

  /* --- 8. Replacing coal's kWh by something else (Lecture 1, slide 28; self-assessment question 10) --- */
  function labSwap(el) {
    const { controls, view } = QM.lab(el, {
      title: "Replace the world's coal power",
      hint: "Coal delivered about 9,500 TWh in 2019. Replace a share of those kWh by another technology of the UN table and see what is left of the 9.7 Gt.",
    });
    const tech = QM.select(controls, { label: "Replace by", options: ["onshore", "offshore", "pv", "nuclear", "hydro", "csp", "gas", "gasCcs", "coalCcs"].map((k) => [k, T[k].name + " (" + fmt(1000 * T[k].ef, 3) + " g/kWh)"]), value: "onshore" });
    const share = QM.slider(controls, { label: "Share of coal's 9,500 TWh replaced", min: 0, max: 100, step: 5, value: 100, fmt: (v) => QM.fixed(v) + "%" });
    const stats = QM.stats(view, [{ key: "b", label: "Before" }, { key: "a", label: "After" }, { key: "s", label: "Avoided" }, { key: "p", label: "After, share of 2050 level" }]);
    const c1 = canvas("short");
    view.append(c1);
    const verdict = verdictBox(view);
    let s1 = {};
    const d1 = QM.bars(c1, () => s1);
    function update() {
      const kwh = W2019.coal * 1e9, f = share.value / 100, t = T[tech.value];
      const before = gtOf(kwh, T.coal.ef);
      const coalLeft = gtOf(kwh * (1 - f), T.coal.ef), repl = gtOf(kwh * f, t.ef);
      const after = coalLeft + repl, b = PATH.v3.p15[7];
      stats.set("b", gt(before));
      stats.set("a", gt(after), after < before ? "good" : "");
      stats.set("s", gt(before - after));
      stats.set("p", pct(after / b, after / b < 0.1 ? 1 : 0), after > b ? "bad" : "good");
      s1 = {
        bars: [{ label: "Coal, 2019", parts: [{ value: before, color: COLORS.coal, label: "coal" }] }, { label: "After the swap", parts: [{ value: coalLeft, color: COLORS.coal, label: "coal" }, { value: repl, color: "accent", label: "replacement" }] }],
        y: { min: 0, max: 11, label: "Gt CO2e per year" }, marks: [{ y: b, label: "all sectors, 1.5 °C, 2050: 8.6 Gt", color: "bad" }], legend: true,
      };
      setVerdict(verdict, after > b ? "bad" : "good", "The replaced " + fmt(W2019.coal * f, 3) + " TWh now emit $" + fmt(1000 * t.ef, 3) + "\\text{ g} \\times " + fmt(W2019.coal * f, 3) + " \\times 10^{9}\\text{ kWh} = " + fmt(repl, 2) + "$ Gt instead of " + fmt(before * f, 3) + " Gt. In total <b>" + fmt(after, 3) + " Gt</b> remain, " + pct(after / b, after / b < 0.1 ? 1 : 0) + " of the 8.6 Gt allowed for everything in 2050. The UN factors contain no storage or extra grid, which a system with much wind and solar needs.");
      d1();
    }
    tech.onchange = update; share.onchange = update;
    update();
  }

  /* --- 9. The steel balance of an offshore wind farm (Lecture 2, slides 5 to 7) --- */
  function labSteel(el) {
    const { controls, view } = QM.lab(el, {
      title: "Steel balance of an offshore wind farm",
      hint: "The lecture's farm: 80 turbines of 3.6 MW, 50,000 t of steel, 25 years at a capacity factor of 0.4. Change the steel source and decide whether the steel taken back at decommissioning earns a credit.",
    });
    const n = QM.slider(controls, { label: "Turbines (3.6 MW, 625 t of steel each)", min: 20, max: 200, step: 5, value: 80, fmt: (v) => QM.fixed(v) });
    const cf = QM.slider(controls, { label: "Capacity factor", min: 0.2, max: 0.6, step: 0.01, value: 0.4, fmt: (v) => QM.fixed(v, 2) });
    const lt = QM.slider(controls, { label: "Lifetime", min: 15, max: 40, step: 1, value: 25, fmt: (v) => QM.fixed(v) + " years" });
    const rec = QM.slider(controls, { label: "Remelted steel in the new farm", min: 0, max: 100, step: 5, value: 0, fmt: (v) => QM.fixed(v) + "%" });
    const credit = QM.toggle(controls, { label: "Credit the 75% of the steel taken back at decommissioning", value: false });
    const stats = QM.stats(view, [{ key: "st", label: "Steel installed" }, { key: "co", label: "CO₂e of the steel" }, { key: "e", label: "Lifetime production" }, { key: "ef", label: "Steel per kWh" }, { key: "pb", label: "Energy payback of the steel" }]);
    const c1 = canvas("short");
    view.append(c1);
    const verdict = verdictBox(view);
    let s1 = {};
    const d1 = QM.bars(c1, () => s1);
    function update() {
      const steel = n.value * FARM.steel / FARM.n;                       // t (625 t per turbine)
      const f = STEEL.ef * (1 - rec.value / 100) + STEEL.efRecycled * rec.value / 100;
      const gross = steel * f;                                           // t CO2e
      // what-if credit: recovered steel (37,500 of 50,000 t) replaces ore-based steel and costs a remelting
      const cr = credit.value ? steel * (FARM.back / FARM.steel) * (STEEL.ef - STEEL.efRecycled) : 0;
      const net = gross - cr;
      const year = n.value * FARM.mw * 8760 * cf.value;                  // MWh per year
      const life = year * lt.value;                                      // MWh
      const ef = (net * 1e6) / (life * 1e3);                             // g per kWh
      const pb = (steel * STEEL.mwh) / year * 12;                        // months
      stats.set("st", fmt(steel, 3) + " t");
      stats.set("co", fmt(net, 3) + " t");
      stats.set("e", fmt(life / 1e6, 3) + " TWh");
      stats.set("ef", QM.fixed(ef, 1) + " g/kWh", "hi");
      stats.set("pb", QM.fixed(pb, 1) + " months");
      s1 = { bars: [{ label: "Steel made", value: gross / 1000, color: "hi" }, { label: "Credit", value: -cr / 1000, color: "ok" }, { label: "Net", value: net / 1000, color: "accent" }], y: { label: "kt CO2e", fmt: (v) => fmt(v, 3) } };
      setVerdict(verdict, "", "$" + fmt(steel, 3) + "\\text{ t} \\times " + QM.fixed(f, 2) + " = " + fmt(gross, 3) + "$ t CO₂e" + (credit.value ? ", minus a credit of " + fmt(cr, 3) + " t" : "") + ", spread over " + fmt(life / 1e6, 3) + " TWh: <b>" + QM.fixed(ef, 1) + " g CO₂e/kWh</b> from the steel alone. " +
        (rec.value === 0 && !credit.value && n.value === 80 && lt.value === 25 && Math.abs(cf.value - 0.4) < 1e-9 ? "The slide rounds the emission to 90,000 t and the result to about 4 g/kWh. " : "") +
        "The credit is a what-if (the slide writes \"Recycled material (?)\"): the UN report gives none.");
      d1();
    }
    [n, cf, lt, rec].forEach((s) => (s.onchange = update));
    credit.onchange = update;
    update();
  }

  /* --- 10. The simple GWP model of the V162 (Lecture 2, slides 10 to 12) --- */
  function labV162(el) {
    const { controls, view } = QM.lab(el, {
      title: "Simple Global Warming Potential model of a V162-6.2 MW",
      hint: "Bill of materials times emission factors, divided by the lifetime production. The defaults reproduce the slide's 9.4 g CO₂e/kWh. Try greener steel, a poorer site or a longer life.",
    });
    const es = QM.slider(controls, { label: "Steel factor (819.2 t)", min: 0.5, max: 4, step: 0.01, value: V162.efSteel, fmt: (v) => QM.fixed(v, 2) + " g/g" });
    const ec = QM.slider(controls, { label: "Concrete factor (2,453.6 t)", min: 0.05, max: 0.3, step: 0.01, value: V162.efConcrete, fmt: (v) => QM.fixed(v, 2) + " g/g" });
    const eg = QM.slider(controls, { label: "Glass fibre composite factor (59.2 t)", min: 2, max: 14, step: 0.01, value: V162.efGfc, fmt: (v) => QM.fixed(v, 2) + " g/g" });
    const aep = QM.slider(controls, { label: "Annual energy production", min: 8, max: 30, step: 0.1, value: V162.aep, fmt: (v) => QM.fixed(v, 1) + " GWh" });
    const lt = QM.slider(controls, { label: "Lifetime", min: 15, max: 35, step: 1, value: V162.lt, fmt: (v) => QM.fixed(v) + " years" });
    const btns = QM.btnRow(controls);
    QM.button(btns, "Slide values", () => { es.set(V162.efSteel); ec.set(V162.efConcrete); eg.set(V162.efGfc); aep.set(V162.aep); lt.set(V162.lt); });
    QM.button(btns, "EU average site (CF 22.8%)", () => aep.set(12.4));
    const stats = QM.stats(view, [{ key: "m", label: "Emissions of the materials" }, { key: "e", label: "Lifetime production" }, { key: "cf", label: "Capacity factor" }, { key: "gwp", label: "GWP" }]);
    const c1 = canvas("short");
    view.append(c1);
    const tbl = h("div");
    view.append(tbl);
    const verdict = verdictBox(view);
    let s1 = {};
    const d1 = QM.bars(c1, () => s1);
    function update() {
      const rows = [["Concrete", V162.concrete, ec.value], ["Steel", V162.steel, es.value], ["Glass fibre composite", V162.gfc, eg.value], ["Other (not included)", V162.other, 0]];
      const tot = rows.reduce((a, r) => a + r[1] * r[2], 0);
      const mass = rows.reduce((a, r) => a + r[1], 0);
      const e = aep.value * lt.value;                    // GWh
      const gwp = tot / e;                               // t/GWh = g/kWh
      const cfv = (aep.value * 1000) / (V162.mw * 8760);
      stats.set("m", fmt(tot, 4) + " t");
      stats.set("e", fmt(e, 3) + " GWh");
      stats.set("cf", pct(cfv, 1));
      stats.set("gwp", QM.fixed(gwp, 1) + " g/kWh", gwp <= 16 ? "good" : "warn");
      const g = (i) => (rows[i][1] * rows[i][2]) / e;
      s1 = { bars: [{ label: "V162, this model", parts: [{ value: g(0), color: "muted", label: "concrete" }, { value: g(1), color: "accent", label: "steel" }, { value: g(2), color: "hi", label: "glass fibre composite" }] }], y: { min: 0, label: "g CO2e per kWh" }, marks: [{ y: 7.8, label: "UN onshore minimum 7.8", color: "ok" }, { y: 16, label: "UN onshore maximum 16", color: "warn" }], legend: true };
      tbl.innerHTML = "";
      tbl.append(table([{ t: "Material" }, { t: "Mass [t]", num: 1 }, { t: "Mass share", num: 1 }, { t: "Factor [g/g]", num: 1 }, { t: "Emission [t CO₂e]", num: 1 }, { t: "Share", num: 1 }],
        rows.map((r) => ({ cells: [r[0], QM.fixed(r[1], 1), pct(r[1] / mass, 1), QM.fixed(r[2], 2), QM.fixed(r[1] * r[2], 1), tot > 0 ? pct((r[1] * r[2]) / tot, 1) : "0%"] })).concat([{ cls: "on", cells: ["<b>Total</b>", QM.fixed(mass, 1), "100%", "", "<b>" + QM.fixed(tot, 1) + "</b>", "100%"] }])));
      setVerdict(verdict, gwp <= 16 ? "good" : "warn", "$\\GWP = " + QM.fixed(tot, 1) + "\\text{ t} / (" + QM.fixed(aep.value, 1) + "\\text{ GWh} \\times " + lt.value + ") = " + QM.fixed(gwp, 2) + "$ g CO₂e/kWh, " + (gwp < 7.8 ? "below" : gwp <= 16 ? "inside" : "above") + " the UN range for onshore wind (7.8 to 16). Steel is " + (tot > 0 ? pct((rows[1][1] * rows[1][2]) / tot) : "0%") + " of it.");
      d1();
    }
    [es, ec, eg, aep, lt].forEach((s) => (s.onchange = update));
    update();
  }

  /* --- 11. Levelised cost of energy (Lecture 2, slides 13 to 16) --- */
  function labLcoe(el) {
    const { controls, view } = QM.lab(el, {
      title: "Levelised cost of the V162's electricity",
      hint: "The yearly cost is the investment times the capital recovery factor plus the operating costs. Dividing by the yearly production gives euro per MWh. Defaults are the slide's, with a 5% discount rate.",
    });
    const capex = QM.slider(controls, { label: "Investment (CAPEX)", min: 0.8, max: 3, step: 0.05, value: COST.capex, fmt: (v) => QM.fixed(v, 2) + " M€/MW" });
    const of = QM.slider(controls, { label: "Fixed operating cost", min: 0, max: 40000, step: 200, value: COST.opexFixed, fmt: (v) => QM.fixed(v) + " €/MW/yr" });
    const ov = QM.slider(controls, { label: "Variable operating cost", min: 0, max: 5, step: 0.05, value: COST.opexVar, fmt: (v) => QM.fixed(v, 2) + " €/MWh" });
    const w = QM.slider(controls, { label: "Discount rate", min: 0, max: 0.1, step: 0.005, value: COST.w, fmt: (v) => QM.fixed(100 * v, 1) + "%" });
    const lt = QM.slider(controls, { label: "Lifetime", min: 10, max: 35, step: 1, value: 20, fmt: (v) => QM.fixed(v) + " years" });
    const aep = QM.slider(controls, { label: "Annual energy production", min: 8, max: 30, step: 0.1, value: V162.aep, fmt: (v) => QM.fixed(v, 1) + " GWh" });
    const stats = QM.stats(view, [{ key: "crf", label: "Capital recovery factor" }, { key: "cap", label: "Capital" }, { key: "op", label: "Operation" }, { key: "l", label: "LCOE" }]);
    const c1 = canvas();
    view.append(c1);
    const verdict = verdictBox(view);
    let s1 = {};
    const d1 = QM.bars(c1, () => s1);
    function update() {
      const c = crf(w.value, lt.value), mwh = aep.value * 1000;
      const cap = (capex.value * 1e6 * V162.mw * c) / mwh;
      const fix = (of.value * V162.mw) / mwh;
      const l = cap + fix + ov.value;
      stats.set("crf", QM.fixed(c, 4));
      stats.set("cap", QM.fixed(cap, 1) + " €/MWh");
      stats.set("op", QM.fixed(fix + ov.value, 1) + " €/MWh");
      stats.set("l", QM.fixed(l, 1) + " €/MWh", "hi");
      s1 = {
        bars: [{ label: "V162, this model", parts: [{ value: cap, color: "accent", label: "capital" }, { value: fix, color: "tech", label: "fixed operation" }, { value: ov.value, color: "hi", label: "variable operation" }] }]
          .concat(LCOE_EU.map(([name, v]) => ({ label: name, parts: [{ value: v, color: "muted", label: "EU27, 2018" }] }))),
        y: { min: 0, label: "€ per MWh" }, legend: true,
      };
      setVerdict(verdict, "", "$\\mathit{CRF} = " + QM.fixed(c, 4) + "$, so the " + QM.fixed(capex.value * V162.mw, 2) + " M€ investment costs " + QM.fixed(capex.value * 1e6 * V162.mw * c) + " € a year. $\\mathit{LCoE} = " + QM.fixed(cap, 1) + " + " + QM.fixed(fix, 1) + " + " + QM.fixed(ov.value, 2) + " = " + QM.fixed(l, 1) + "$ €/MWh, of which " + pct(cap / l) + " is capital. The grey bars are the EU27 averages of 2018 from the lecture's chart.");
      d1();
    }
    [capex, of, ov, w, lt, aep].forEach((s) => (s.onchange = update));
    update();
  }

  /* --- 12. The exercise tool (Lecture 3; workbook sheets "Table 14 UN LCA World BAU / World Green / Denmark") --- */
  function labTool(el) {
    const { controls, view } = QM.lab(el, {
      title: "The exercise tool: scenarios against the planetary boundary",
      hint: "Load one of the lecture's four scenarios, then edit the 2050 mix. For Denmark the production is scaled to the planet by population. The start year keeps today's mix, as in the workbook.",
    });
    const SCEN = {
      bau: { name: "World, business as usual", start: MIX.bau, end: MIX.bau, dk: false },
      green: { name: "World, green", start: MIX.bau, end: MIX.green, dk: false },
      dk: { name: "Denmark scaled, unchanged", start: MIX.dk, end: MIX.dk, dk: true },
      greenDk: { name: "Denmark scaled, green", start: MIX.dk, end: MIX.greenDk, dk: true },
    };
    const keys = ["coal", "gas", "hydro", "hydro660", "nuclear", "csp", "pv", "onshore", "offshore"];
    const scen = QM.seg(controls, { label: "Scenario", options: [["bau", "World BAU"], ["green", "World green"], ["dk", "Denmark"], ["greenDk", "Green Denmark"]], value: "bau" });
    const growth = QM.slider(controls, { label: "Production in 2050 relative to 2023", min: 1, max: 3, step: 0.1, value: 2, fmt: (v) => QM.fixed(v, 1) + " times" });
    const ver = QM.seg(controls, { label: "Boundary data", options: [["v3", "2022 report (lecture)"], ["v3b", "2026 tool"]], value: "v3" });
    const gf = QM.toggle(controls, { label: "Show electricity's grandfathered share of the boundary", value: false });
    const sl = mixSliders(controls, keys, MIX.bau, () => update());
    const stats = QM.stats(view, [{ key: "ef0", label: "Mix 2023" }, { key: "ef1", label: "Mix 2050" }, { key: "e1", label: "Production 2050" }, { key: "em1", label: "Emission 2050" }, { key: "p", label: "Share of the 2050 boundary" }, { key: "g", label: "Share of electricity's part" }]);
    const c1 = canvas("tall");
    view.append(c1);
    const verdict = verdictBox(view);
    let s1 = {};
    const d1 = QM.plot(c1, () => s1);
    /* Grandfathering fraction as in the v3b workbook, cell D14 = H5/B6: electricity today over all emissions in 2020. */
    const GF = gtOf(WORLD.kwh, weighted(MIX.bau)) / PATH.v3.p15[1];
    function update() {
      const S = SCEN[scen.value], P = PATH[ver.value];
      const kwh0 = S.dk ? (DK.kwh * WORLD.pop) / DK.pop : WORLD.kwh;   // cell C31 for Denmark, C28 for the world
      const kwh1 = kwh0 * growth.value;                                // cell D28 / D31
      const { shares, sum } = norm(sl.get());
      const ef0 = weighted(S.start), ef1 = weighted(shares);
      const em0 = gtOf(kwh0, ef0), em1 = gtOf(kwh1, ef1);
      const b = P.p15[7], lim = GF * b;
      stats.set("ef0", g1(ef0));
      stats.set("ef1", g1(ef1), "hi");
      stats.set("e1", fmt(kwh1 / 1e9, 3) + " TWh");
      stats.set("em1", gt(em1));
      stats.set("p", pct(em1 / b), em1 > b ? "bad" : "good");
      stats.set("g", pct(em1 / lim), em1 > lim ? "bad" : "good");
      const series = [
        { points: YEARS.map((y, i) => [y, P.p15[i]]), color: "accent", fill: true, label: "1.5 °C" },
        { points: YEARS.map((y, i) => [y, P.p20[i]]), color: "muted", dash: true, label: "2.0 °C" },
        { points: [[WORLD.y0, em0], [WORLD.y1, em1]], color: "bad", label: "electricity" },
      ];
      if (gf.value) series.push({ points: YEARS.slice(1).map((y, i) => [y, GF * P.p15[i + 1]]), color: "warn", dash: true, label: "electricity's share of 1.5 °C" });
      s1 = { x: { min: 2015, max: 2050, label: "year", fmt: (v) => String(v) }, y: { min: 0, max: 62, label: "Gt CO2e per year" }, series, dots: [{ x: WORLD.y1, y: em1, label: fmt(em1, 3) + " Gt", color: "bad" }], legend: true };
      setVerdict(verdict, sum === 0 ? "warn" : em1 > b ? "bad" : em1 > lim ? "warn" : "good", sum === 0 ? "Enter at least one share for 2050." :
        "<b>" + S.name + ".</b> " + (S.dk ? "Denmark's " + fmt(DK.kwh / 1e9, 3) + " TWh become " + fmt(kwh0 / 1e9, 3) + " TWh when 8 billion people use what 5.9 million Danes use. " : "") +
        "In 2050: $" + fmt(1000 * ef1, 3) + "\\text{ g/kWh} \\times " + fmt(kwh1 / 1e9, 3) + "\\text{ TWh} = " + fmt(em1, 3) + "$ Gt, which is <b>" + pct(em1 / b) + "</b> of the " + fmt(b, 2) + " Gt boundary for all sectors" +
        (em1 > b ? ": the boundary is violated by electricity alone." : em1 > lim ? ". It fits under the total, but it is " + pct(em1 / lim) + " of the " + fmt(lim, 3) + " Gt that grandfathering (" + pct(GF, 1) + " of the total) leaves for electricity." : ", and inside the " + fmt(lim, 3) + " Gt that grandfathering leaves for electricity.") +
        (Math.abs(sum - 100) < 0.01 ? "" : " (Shares rescaled from " + QM.fixed(sum, 1) + "% to 100%.)"));
      d1();
    }
    scen.onchange = () => sl.set(SCEN[scen.value].end);
    growth.onchange = update; ver.onchange = update; gf.onchange = update;
    update();
  }

  QM.boot("energy-systems", {
    capacity: labCapacity, materials: labMaterials, normalise: labNormalise, ranges: labRanges, indicators: labIndicators, mix: labMix,
    pathway: labPathway, swap: labSwap, steel: labSteel, v162: labV162, lcoe: labLcoe, tool: labTool,
  }, QUIZ);
})();
