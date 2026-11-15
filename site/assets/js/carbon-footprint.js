/* Week 4, Environmental indicators and carbon footprint: the quiz bank and the interactive labs of this page.
   The course tool's emission factors come from the licensed ecoinvent database (use within DTU courses only),
   so none of them is reproduced here. The labs use only:
   - numbers shown on the lecture slides (slide N of the W04 deck; "TS slide N" = teaching-session deck),
   - numbers spoken in the videos (video 1 or 2, with the time stamp),
   - results read off the slide charts (slides 36, 37, 31 of the teaching session),
   - IPCC AR6 background values, and clearly labelled illustrative round values. */
(function () {
  "use strict";
  const h = QM.h;
  const fmt = QM.fmt;

  /* =====================================================================
     Data from the course material
     ===================================================================== */
  // GWP100, IPCC AR6 Tables 7.15 and 7.SM.7, as on slide 9.
  // GWP20: IPCC AR6 WG1 Table 7.15 / 7.SM.7, background (not on the slides); SF6 approximate.
  const GASES = [
    { key: "co2", label: "CO<sub>2</sub>", name: "Carbon dioxide", gwp100: 1, gwp20: 1 },
    { key: "ch4b", label: "CH<sub>4</sub> biogenic", name: "Methane, biogenic", gwp100: 27.0, gwp20: 79.7 },
    { key: "ch4f", label: "CH<sub>4</sub> fossil", name: "Methane, fossil", gwp100: 29.8, gwp20: 82.5 },
    { key: "n2o", label: "N<sub>2</sub>O", name: "Nitrous oxide", gwp100: 273, gwp20: 273 },
    { key: "hfc32", label: "HFC-32", name: "Hydrofluorocarbon HFC-32", gwp100: 771, gwp20: 2693 },
    { key: "pfc14", label: "PFC-14", name: "Perfluorocarbon PFC-14", gwp100: 7380, gwp20: 5301 },
    { key: "sf6", label: "SF<sub>6</sub>", name: "Sulphur hexafluoride", gwp100: 24300, gwp20: 18300 },
  ];
  const GAS = {};
  GASES.forEach((g) => (GAS[g.key] = g));
  // Average Danish carbon footprint per capita and year, consumption based (slides 10 to 13).
  const DK = { co2: 8000, ch4b: 46.1, ch4f: 4.7, n2o: 3.2, fgasEq: 80, total: 10340, perDay: 28.3 };

  // Car case (video 2 and slides). Per-vehicle fixed parts are read from the manufacturing bars of slide 36.
  const CAR = {
    gas: {
      life: 150000,          // km, video 2, 23:16
      steelKg: 1040,         // kg steel per Golf, video 2, 3:38
      steelEF: 2.2,          // kg CO2-eq per kg steel, video 2, 14:38 and TS slide 11
      fixedPerPkm: 0.036,    // manufacturing + transport + disposal, read from slide 36 (Gas Vehicle bar)
      fuelPer100: 6.2,       // kg petrol per 100 vehicle-km, video 2, 4:14 and TS slide 11
      fuelEF: 4.45,          // kg CO2-eq per kg petrol, supply chain plus combustion, TS slide 11
      total: 0.312,          // kg CO2-eq per pers-km, video 2, 29:49
    },
    ev: {
      life: 225000,          // km, video 2, 35:47
      batteryKg: 480,        // kg Li-ion battery, video 2, 36:45
      batteryEF: 14.68,      // kg CO2-eq per kg battery, video 2, 19:03
      fixedPerPkm: 0.064,    // base of every EV bar on slide 36
      kWhPerKm: 0.26,        // video 2, 26:22
      total: 0.15,           // video 2, 30:32
    },
  };
  // The video splits the Golf's 0.312 into 68% direct combustion and 20% petrol supply chain (29:20):
  // split the 4.45 accordingly.
  const FUEL_SUPPLY_EF = CAR.gas.fuelEF * 20 / 88;
  const FUEL_COMB_EF = CAR.gas.fuelEF * 68 / 88;
  const GAS_FIXED = CAR.gas.fixedPerPkm * CAR.gas.life;            // about 5,400 kg per car
  const GAS_STEEL = CAR.gas.steelKg * CAR.gas.steelEF;             // 2,288 kg
  const GAS_OTHER = GAS_FIXED - GAS_STEEL;                          // lumped rest, about 3,100 kg
  const EV_FIXED = CAR.ev.fixedPerPkm * CAR.ev.life;               // about 14,400 kg per car
  const EV_BATTERY = CAR.ev.batteryKg * CAR.ev.batteryEF;          // 7,046 kg
  const EV_OTHER = EV_FIXED - EV_BATTERY;                           // lumped rest, about 7,350 kg

  // Electricity intensities, kg CO2-eq per kWh.
  // EU mix 0.33: implied by the EU charging bar of slide 36 (0.085 kg/pkm at 0.26 kWh/km); the video says "about 0.3" (21:26).
  // Hard coal, photovoltaic, wind: approximate back-calculation from the bars of slide 36.
  // Poland, New Zealand, China: video 2, 21:03 to 21:40.
  const GRIDS = [
    ["eu", "EU mix", 0.33],
    ["coal", "Hard coal", 1.1],
    ["pv", "Photovoltaic", 0.08],
    ["wind", "Wind", 0.015],
    ["pl", "Poland", 0.74],
    ["cn", "China", 0.85],
    ["nz", "New Zealand", 0.18],
  ];
  const GRID = {};
  GRIDS.forEach((g) => (GRID[g[0]] = g[2]));
  // Bikes, totals read from slide 36 (kg CO2-eq per pers-km).
  const BIKES = { ebike: 0.015, bike: 0.007 };
  // Lines of slide 37 (earlier data version), read off the figure: start value (kg) and slope (kg per km).
  const SLIDE37 = { gas: { M: 6000, u: 0.232 }, ev: { M: 9600, u: { eu: 0.111, wind: 0.0036, pv: 0.0207, coal: 0.262 } } };

  // Aggregated inventory flows, kg CO2 per unit (slides 31 and 32, an earlier summary table).
  const INVENTORY = [
    ["elEU", "Electricity, Europe", "kWh", 0.39],
    ["elUS", "Electricity, USA", "kWh", 0.71],
    ["elJP", "Electricity, Japan", "kWh", 0.53],
    ["elCH", "Electricity, Switzerland", "kWh", 0.11],
    ["elCN", "Electricity, China", "kWh", 0.98],
    ["gas0", "Gasoline, no combustion", "L", 0.49],
    ["gas1", "Gasoline, with combustion", "L", 2.88],
    ["oil", "Light oil (42.7 MJ final)", "kg", 3.71],
    ["lorry", "Transport, 16 to 32 t lorry", "t·km", 0.19],
    ["train", "Train (Intercity)", "pers·km", 0.06],
    ["plane", "Plane (intercontinental)", "pers·km", 0.19],
    ["car", "Car", "pers·km", 0.17],
    ["concrete", "Concrete", "m³", 257],
    ["water", "Water", "m³", 0.44],
    ["steel", "Steel, low alloy", "kg", 1.63],
    ["copper", "Copper", "kg", 1.86],
    ["alu1", "Aluminium, primary", "kg", 7.21],
    ["alu2", "Aluminium, recycled", "kg", 1.32],
    ["pt", "Platinum", "kg", 70000],
    ["paper", "Paper, newsprint", "kg", 1.22],
    ["glass", "Glass", "kg", 1.06],
    ["hdpe", "Polyethylene HDPE", "kg", 1.56],
    ["film", "Plastic film extrusion", "kg", 0.5],
    ["mould", "Injection moulding", "kg", 1.24],
    ["lfSteel", "Landfilled steel", "kg", 0.00657],
    ["lfAlu", "Landfilled aluminium", "kg", 0.0201],
    ["msw", "Incinerated municipal solid waste", "kg", 0.5],
    ["incPE", "Incinerated polyethylene", "kg", 2.99],
  ];
  const INV = {};
  INVENTORY.forEach((r) => (INV[r[0]] = { label: r[1], unit: r[2], ef: r[3] }));

  // Coffee: activity data from TS slide 26; factors are slide values or labelled illustrative values.
  const COFFEE = {
    beanKg: 0.0115,          // 11.5 g green beans per cup (1 dl), TS slide 26
    roastHeat: 2.31,         // MJ natural gas heat per kg coffee, TS slide 26
    roastEl: 0.11,           // kWh electricity per kg coffee, TS slide 26
    hotWaterPerL: 0.12,      // kWh per litre, TS slide 26
    cupL: 0.1,               // 1 cup = 1 dl
    standby: 0.028,          // kWh per cup, TS slide 26
    truckKm: 3500, shipKm: 4500, // TS slide 26
    machineKg: 3,            // coffee machine of 3 kg, TS slide 30
    cupKg: 0.008,            // paper cup, assumed 8 g (illustrative)
    capsuleKg: 0.002,        // aluminium capsule, assumed 2 g (illustrative)
    // factors, kg CO2-eq per unit
    efBean: { robusta: 6, arabica: 3 },   // illustrative round values, not database values
    efHeat: 0.07,            // per MJ natural gas heat, illustrative (combustion about 0.056 plus supply chain and losses)
    efAlu: 10,               // per kg aluminium, illustrative (slide 32's older table: 7.21)
    efPaper: 0.6,            // per kg paper cup, illustrative
    efMachine: 50,           // per 3 kg coffee machine, illustrative
    efLorry: 0.19,           // per t·km, slide 31
    efShip: 0.01,            // per t·km, illustrative
    efWater: 0.00044,        // per kg tap water, slide 32 (0.44 per m3)
    efIncPlastic: 2.99,      // per kg incinerated polyethylene, slide 32 (coffee machine as plastic)
    efIncPaper: 0.02,        // per kg paper incinerated, illustrative (biogenic carbon not counted)
    efLandfillAlu: 0.0201,   // per kg landfilled aluminium, slide 32
    lhvPaper: 16, lhvPlastic: 42.5, // MJ/kg, illustrative energy contents
    etaEl: 0.25, etaHeat: 0.8,      // conversion efficiencies of the incinerator (illustrative, as in the tool's method)
    efDK: 0.2,               // Danish electricity, illustrative
  };
  const COFFEE_GRIDS = [["dk", "Danish (illustr.)", COFFEE.efDK], ["coal", "Hard coal", GRID.coal], ["eu", "EU mix", GRID.eu], ["pv", "Photovoltaic", GRID.pv], ["wind", "Wind", GRID.wind]];
  // Results read from TS slide 31 (kg CO2-eq per cup): DK, hard coal, EU, PV, wind (robusta), arabica with wind.
  const COFFEE_SLIDE31 = { dk: 0.104, coal: 0.133, eu: 0.108, pv: 0.101, wind: 0.099, arabicaWind: 0.066 };

  /* =====================================================================
     Small helpers
     ===================================================================== */
  const sum = (a) => a.reduce((s, x) => s + x, 0);
  function legendEl(items) {
    const box = h("div", { class: "legend cf-legend" });
    items.forEach(([label, color]) => {
      box.append(h("span", null, [h("i", { style: "background:" + QM.color(color) }), h("span", { html: label })]));
    });
    return box;
  }
  function setLegend(box, items) {
    box.innerHTML = "";
    items.forEach(([label, color]) => box.append(h("span", null, [h("i", { style: "background:" + QM.color(color) }), h("span", { html: label })])));
  }
  function num(s, fallback) {
    const v = parseFloat(String(s).replace(/,/g, "").replace(/\s/g, ""));
    return isFinite(v) ? v : fallback;
  }
  /* A number as TeX: thousands separators protected, small values as a power of ten. */
  function texNum(v) {
    if (v !== 0 && Math.abs(v) < 0.001) { const e = Math.floor(Math.log10(Math.abs(v))); return QM.fixed(v / Math.pow(10, e), 3) + " \\times 10^{" + e + "}"; }
    return fmt(v, 4).replace(/,/g, "{,}");
  }
  function tableEl(head, rows, cls) {
    const t = h("table", { class: "dt " + (cls || "") });
    t.innerHTML = "<thead><tr>" + head.map((x) => "<th" + (x.num ? " class='num'" : "") + ">" + (x.t || x) + "</th>").join("") + "</tr></thead>";
    const tb = h("tbody");
    rows.forEach((r) => {
      const tr = h("tr", r.cls ? { class: r.cls } : null);
      r.cells.forEach((c, i) => tr.append(h("td", { class: head[i] && head[i].num ? "num" : "", html: String(c) })));
      tb.append(tr);
    });
    t.append(tb);
    return h("div", { class: "table-wrap" }, [t]);
  }

  /* =====================================================================
     Quiz bank: one entry per data-quiz block. Every option is [html, correct, why].
     ===================================================================== */
  const QUIZ = {
    "why-indicators": [
      { q: "According to video lecture 1, by about how much had the global temperature risen by 2020, relative to 1850 to 1900?", options: [
        ["About 1.2 &deg;C", true, "The lecture: \"by about 1.5 degree or 1.2 degree at this time in 2020\" (1:42); 1.2 &deg;C is the value for 2020, 1.5 &deg;C the Paris limit."],
        ["About 0.2 &deg;C", false, "Far too small: the observed rise since pre-industrial times is about six times larger."],
        ["About 4 &deg;C", false, "That is what the lecturer expects by 2100 under business as usual, not what has already happened."],
        ["About 8.5 &deg;C", false, "8.5 is the forcing label of the SSP5-8.5 scenario (W/m&sup2;), not a temperature."],
      ] },
      { q: "What do the IPCC simulations on slide 4 show when only <em>natural</em> factors (solar and volcanic activity) are included?", options: [
        ["A nearly flat temperature: the observed warming can only be reproduced with human greenhouse gas emissions", true, "That is the attribution argument of the lecture: with natural variation alone \"we would be relatively stable\", so the warming is clearly due to our emissions, even with the uncertainty."],
        ["The same warming as observed, so the cause is uncertain", false, "No: the natural-only simulations stay nearly flat and miss the observed rise."],
        ["A cooling of about 1 &deg;C that hides human warming", false, "The natural-only band stays close to zero; it does not show a strong cooling."],
        ["Faster warming than observed", false, "It is the human-plus-natural simulation that follows the observations."],
      ] },
      { q: "In the scenario name SSP5-8.5, what does 8.5 stand for?", options: [
        ["The radiative forcing in 2100, 8.5 W/m&sup2;", true, "The second number of an SSP name is the forcing level in 2100. SSP5-8.5 corresponds to roughly 3.3 to 5.7 &deg;C of warming by the end of the century (IPCC AR6)."],
        ["A warming of 8.5 &deg;C by 2100", false, "This is the slip in the transcript (3:03). Warming in that scenario is about 3.3 to 5.7 &deg;C."],
        ["Emissions of 8.5 Gt CO<sub>2</sub> per year", false, "The scenario's emissions are far higher than that; 8.5 is a forcing in W/m&sup2;."],
        ["An 85% probability of exceeding 2 &deg;C", false, "It is not a probability; it names the forcing pathway."],
      ] },
      { q: "On slide 6 (Rupcic, 2023), which regions <em>receive</em> the highest climate-related health damage per capita, although they contribute little to causing it?", options: [
        ["Sub-Saharan Africa and South Asia", true, "They induce very little damage but receive the most years of life lost per capita: \"a very strong unfair disparity\" (6:49)."],
        ["North America", false, "North America induces the highest damage per capita (about twice Europe) but receives relatively little."],
        ["Europe and Central Asia", false, "Europe is second in induced damage, and receives little."],
        ["East Asia and the Pacific", false, "This region has caught up with Europe in induced damage; it is not where received damage is highest."],
      ] },
      { q: "Which statement best describes what this module means by an environmental indicator?", options: [
        ["A measurable quantity, with a unit, placed at a defined point of the chain from human activity to damage, used to compare options", true, "Indicators exist \"at all different levels\" (0:10); the module's question is how to use them consistently, which means knowing where in the cause and effect chain each one sits."],
        ["Any number published by the IPCC", false, "IPCC numbers can be indicators, but the defining feature is the measured quantity and its place in the causal chain, not who publishes it."],
        ["A single score that combines all environmental impacts", false, "A single score is one possible (weighted) indicator, and the lecturer is \"not a fan\" of it."],
        ["The temperature of the planet only", false, "Temperature is one state indicator; drivers, pressures, impacts and responses have indicators too."],
      ] },
    ],

    dpsir: [
      { q: "In the DPSIR framework applied to transport, where do \"GHG emissions [kg CO<sub>2</sub>/d]\" belong?", options: [
        ["Pressures", true, "Emission flows released into the environment are pressures (video 1, 8:25)."],
        ["Drivers", false, "The driver is the human activity, here the km driven."],
        ["State", false, "State indicators describe the condition of the environment (radiative forcing, temperature)."],
        ["Impact", false, "Impacts are the consequences for health or ecosystems (DALY, PDF)."],
      ] },
      { q: "Slide 8 puts the change in radiative forcing [W/m&sup2;] and the temperature increase [&deg;C] in which category?", options: [
        ["State: both describe how the state of the environment changes", true, "\"Both of them here are at the state level because the state of the environment is changing\" (8:56)."],
        ["Pressure, because they are caused by emissions", false, "Being caused by emissions is what makes them downstream of the pressure, not a pressure."],
        ["Impact, because warming is harmful", false, "Impacts are the damages caused by the warming, such as DALY or species loss."],
        ["Response", false, "Responses are society's actions, such as taxes."],
      ] },
      { q: "A tax on diesel [<span class='no-math'>$</span>/L] is a response indicator. On which link does it mainly act, in the lecture's example?", options: [
        ["On the drivers: it makes driving more expensive and so reduces the km driven", true, "Responses \"will modify the driver and potentially reduce these different impacts\" (video 1)."],
        ["Directly on the temperature", false, "A tax cannot change the temperature directly; it works through less activity and fewer emissions."],
        ["On the radiative efficiency of CO<sub>2</sub>", false, "That is a physical property of the gas."],
        ["On the impact category weights", false, "Weights are value choices of the analyst, not affected by a fuel tax."],
      ] },
      { q: "Disability adjusted life years (DALY) and the potentially disappeared fraction of species (PDF) are indicators of which DPSIR category?", options: [
        ["Impact", true, "They measure damage to human health and to biodiversity: the impact level, at the end of the chain."],
        ["State", false, "State is the environmental condition (forcing, temperature), not the damage to people or species."],
        ["Pressure", false, "Pressures are emission flows."],
        ["Driver", false, "Drivers are human activities like km driven."],
      ] },
      { q: "You commute 30 km a day alone in the Golf of the car case (0.312 kg CO<sub>2</sub>-eq per pers-km). What is the pressure of this commute?", options: [
        ["About 9.4 kg CO<sub>2</sub>-eq per day", true, "$30 \\times 0.312 = 9.36$ kg CO<sub>2</sub>-eq/d: one third of the Danish average of 28.3 kg per day."],
        ["About 0.0104 kg CO<sub>2</sub>-eq per day", false, "That divides 0.312 by 30 instead of multiplying."],
        ["About 4.7 kg CO<sub>2</sub>-eq per day", false, "That uses 0.156, the value for two occupants, but you drive alone."],
        ["About 94 kg CO<sub>2</sub>-eq per day", false, "That is ten times too much: $30 \\times 0.312 = 9.36$, check the decimal point."],
      ] },
      { q: "Along a chain $I = i \\cdot s \\cdot e \\cdot D$, a cleaner engine halves the emission factor $e$ while the km driven $D$ stay the same. What happens to the impact $I$, to first order?", options: [
        ["It halves", true, "In a chain of proportional factors every factor scales the end result: halving $e$ halves the pressure, the state change and the impact."],
        ["It stays the same, because the drivers did not change", false, "The driver is the same, but each km now emits half as much."],
        ["It falls by a quarter", false, "Only one factor changes, by a factor of 2; nothing squares it."],
        ["It cannot be known without a damage model", false, "For a proportional chain the relative change is known without the details of $s$ and $i$."],
      ] },
    ],

    "midpoint-endpoint": [
      { q: "At which level of the cause and effect chain is the carbon footprint, according to slide 15?", options: [
        ["It measures a pressure (GHG emissions) using a state indicator (radiative forcing)", true, "The emissions are summed, weighted by how much forcing each causes over 100 years: \"measures a pressure using a state indicator\"."],
        ["It is a driver indicator, like km driven", false, "km driven is the activity; the footprint counts the emissions the activity causes."],
        ["It is a damage indicator in DALY", false, "DALY is further down the chain; the footprint is in kg CO<sub>2</sub>-eq."],
        ["It is a response indicator", false, "It measures an effect of activities, not a policy."],
      ] },
      { q: "Why does the lecture compare greenhouse gases at the radiative forcing level rather than at the damage (DALY) level?", options: [
        ["Downstream, temperature and DALY increase proportionally in the same way for all gases, so the ranking is the same with less uncertainty", true, "If damage = DF &times; CO<sub>2</sub>-eq for every gas, the uncertain damage factor cancels in comparisons (Proposition 4.7)."],
        ["Because DALYs cannot be calculated for climate change", false, "They can (slide 6 shows them); they are just more uncertain."],
        ["Because forcing is easier to measure than emissions", false, "Emissions are easier to quantify; forcing is used as a weighting, not measured for each product."],
        ["Because the IPCC forbids damage indicators", false, "There is no such rule; the reason is uncertainty."],
      ] },
      { q: "Option A has a carbon footprint of 0.30 kg CO<sub>2</sub>-eq/FU, option B 0.15. The damage factor (DALY per kg CO<sub>2</sub>-eq) is uncertain by a factor of 2. What can you say about the ratio of their climate damages?", options: [
        ["A causes exactly twice the climate damage of B, whatever the damage factor", true, "Both damages are DF &times; footprint, so the ratio is $0.30/0.15 = 2$; the uncertainty of DF cancels."],
        ["Between 1 and 4 times, because of the factor-2 uncertainty", false, "The same DF multiplies both options, so it cannot change their ratio."],
        ["Nothing, until the damage factor is known", false, "The absolute damage is uncertain, the comparison is not."],
        ["B causes more damage, because methane is uncertain", false, "Gas differences are already in the CO<sub>2</sub>-eq values."],
      ] },
      { q: "Which of these is a <em>damage</em> (endpoint) indicator for the area of protection human health?", options: [
        ["Disability adjusted life years, DALY", true, "DALY counts years of healthy life lost: the endpoint for human health (UNEP GLAM, slide 16)."],
        ["kg CO<sub>2</sub>-eq", false, "That is the midpoint indicator for climate change."],
        ["W/m&sup2; of radiative forcing", false, "A state (midpoint) quantity."],
        ["PDF&middot;m&sup2;&middot;yr", false, "That is the damage indicator for ecosystem quality, not human health."],
      ] },
      { q: "What is the lecturer's view on aggregating all impact categories into a single score?", options: [
        ["He is not a fan: keep the categories separate, but make them comparable", true, "\"I'm not a fan of arriving to a single score impact... keep this information separate, but we make it comparable\" (16:19)."],
        ["It is the only scientifically valid indicator", false, "Weighting involves value choices, which is why he prefers separate categories."],
        ["It should always replace the carbon footprint", false, "The course focuses on the carbon footprint as one category."],
        ["It is required by the IPCC", false, "The IPCC does not prescribe life cycle single scores."],
      ] },
      { q: "Which of the following is a <em>midpoint</em> indicator?", options: [
        ["Climate change in kg CO<sub>2</sub>-eq", true, "Midpoint categories sit part-way along the chain; climate change in CO<sub>2</sub>-eq is the example of this module."],
        ["Human health in DALY", false, "An endpoint (damage) indicator."],
        ["Ecosystem quality in PDF&middot;m&sup2;&middot;yr", false, "An endpoint (damage) indicator."],
        ["A weighted single score in points", false, "That comes after normalisation and weighting of damages."],
      ] },
    ],

    "radiative-forcing": [
      { q: "Which two properties of a greenhouse gas decide how much warming one kilogram causes over a time horizon?", options: [
        ["Its radiative efficiency (forcing per kg in the air) and its lifetime (how long it stays)", true, "The integrated forcing is efficiency &times; time in the air; that integral is the AGWP (Definition 4.11)."],
        ["Its molar mass and its colour", false, "Molar mass enters only through the per-kg efficiency; gases are colourless in visible light."],
        ["Its price and its source", false, "Economic properties do not change the physics; the source matters only for methane's oxidation CO<sub>2</sub>."],
        ["Only its concentration today", false, "Concentration tells you about the past emissions, not the effect of one more kg."],
      ] },
      { q: "The lecture warns that nitrous oxide is not NO<sub>x</sub>. Why does the difference matter for the carbon footprint?", options: [
        ["N<sub>2</sub>O is a long-lived greenhouse gas with GWP100 = 273; NO<sub>x</sub> (NO and NO<sub>2</sub>) are air pollutants without a GWP in the footprint", true, "\"This is not NOX. It's different\" (12:52). N<sub>2</sub>O, also an anaesthetic gas, traps outgoing radiation; NO<sub>x</sub> matter for particles and ozone (health)."],
        ["They are the same gas written differently", false, "N<sub>2</sub>O and NO<sub>x</sub> are different molecules with different effects."],
        ["NO<sub>x</sub> has a GWP100 of 273", false, "273 is the GWP100 of N<sub>2</sub>O."],
        ["N<sub>2</sub>O only matters for human health, not for climate", false, "It is the third most important long-lived greenhouse gas."],
      ] },
      { q: "With the simplified expression $\\Delta F = 5.35 \\ln(C/C_0)$, what forcing does a doubling of CO<sub>2</sub> from 280 to 560 ppm cause?", options: [
        ["About 3.7 W/m&sup2;", true, "$5.35 \\ln 2 = 5.35 \\times 0.693 = 3.71$ W/m&sup2;."],
        ["About 10.7 W/m&sup2;", false, "That is $5.35 \\times 2$: the formula uses the logarithm of the ratio."],
        ["About 1.5 W/m&sup2;", false, "That would correspond to a ratio of about 1.3, not 2."],
        ["About 5.35 W/m&sup2;", false, "That would need $\\ln(C/C_0) = 1$, a ratio of $e \\approx 2.72$."],
      ] },
      { q: "Methane's atmospheric lifetime is about 12 years. Modelling its decay as $e^{-t/\\tau}$, what fraction of a methane pulse is still in the air after one lifetime?", options: [
        ["About 37%", true, "$e^{-1} = 0.37$. Lifetime is the e-folding time, not the time until the gas is gone."],
        ["0%", false, "Exponential decay never reaches zero; after one lifetime 37% remains."],
        ["50%", false, "That is the half-life, which is $\\tau \\ln 2 \\approx 0.69\\,\\tau$, about 8 years for methane."],
        ["About 12%", false, "12 is the number of years, not a percentage."],
      ] },
      { q: "Why can CO<sub>2</sub> not be given a single lifetime like methane?", options: [
        ["Several removal processes act on very different time scales, and about a fifth of a pulse stays in the air for millennia", true, "The impulse response is a constant plus three exponentials (Joos et al. 2013): oceans and plants absorb part within years to centuries, the rest only over geological times."],
        ["Because CO<sub>2</sub> is not removed at all", false, "Most of a pulse is removed by oceans and the biosphere; only part stays for millennia."],
        ["Because CO<sub>2</sub> is removed within one year", false, "Then CO<sub>2</sub> would hardly accumulate; in fact its concentration rises steadily."],
        ["Because it has no radiative efficiency", false, "CO<sub>2</sub> is the reference gas with a GWP of 1."],
      ] },
    ],

    gwp: [
      { q: "An average Dane emits 46.1 kg of biogenic methane per year (slide 10). With GWP100 = 27.0, what is this in CO<sub>2</sub>-equivalents?", options: [
        ["About 1,245 kg CO<sub>2</sub>-eq (the slide rounds to 1,250)", true, "$46.1 \\times 27.0 = 1{,}244.7$ kg CO<sub>2</sub>-eq per person per year."],
        ["46.1 kg CO<sub>2</sub>-eq", false, "That forgets to weight by the GWP: kilograms of different gases cannot be added directly."],
        ["About 1.71 kg CO<sub>2</sub>-eq", false, "That divides by 27 instead of multiplying."],
        ["About 1,374 kg CO<sub>2</sub>-eq", false, "That uses the fossil value 29.8; the slide's 46.1 kg is biogenic methane."],
      ] },
      { q: "The same Dane emits 3.2 kg of N<sub>2</sub>O per year. How many kg CO<sub>2</sub>-eq is that (GWP100 = 273)?", options: [
        ["About 874 kg CO<sub>2</sub>-eq (slide: 870)", true, "$3.2 \\times 273 = 873.6$."],
        ["About 85 kg CO<sub>2</sub>-eq", false, "That is $3.2 \\times 27$: the methane GWP, not the N<sub>2</sub>O one."],
        ["273 kg CO<sub>2</sub>-eq", false, "That is the GWP of 1 kg; there are 3.2 kg."],
        ["About 0.012 kg CO<sub>2</sub>-eq", false, "That divides instead of multiplying."],
      ] },
      { q: "The Danish total is 10,340 kg CO<sub>2</sub>-eq per person per year. What is it per day?", options: [
        ["28.3 kg CO<sub>2</sub>-eq per person per day", true, "$10{,}340 / 365 = 28.3$, as on slide 13 (\"28 kilo per day\")."],
        ["10.3 kg per day", false, "That is the yearly value in tonnes, not a daily value."],
        ["861 kg per day", false, "That divides by 12 months, not by 365 days."],
        ["2.83 kg per day", false, "Off by a factor of 10: $10{,}340 / 365$ is 28.3, not 2.83."],
      ] },
      { q: "Why is the GWP100 of fossil methane (29.8) higher than that of biogenic methane (27.0)?", options: [
        ["Methane is oxidised to CO<sub>2</sub> in the air; for fossil methane that CO<sub>2</sub> is new to the atmosphere and is added, while biogenic carbon was recently taken from the air by plants", true, "The difference is the CO<sub>2</sub> from the methane's own carbon, counted only when that carbon comes from fossil stocks."],
        ["Fossil methane molecules absorb more infrared radiation", false, "The molecule is identical; its radiative efficiency is the same."],
        ["Fossil methane stays much longer in the atmosphere", false, "Both have the same lifetime of about 12 years."],
        ["Biogenic methane is mostly absorbed by cows", false, "Cows emit methane; they do not absorb it."],
      ] },
      { q: "How does methane's GWP20 compare with its GWP100, and why?", options: [
        ["GWP20 is about three times higher (about 80 against 27 to 30), because methane is short-lived and its effect is concentrated in the first decades", true, "Over 100 years methane's forcing has long stopped while CO<sub>2</sub>'s continues, which dilutes methane's relative weight (Proposition 4.13)."],
        ["GWP20 is lower, because there is less time to act", false, "That holds for very long-lived gases like SF<sub>6</sub>, not for methane."],
        ["They are equal by definition", false, "The GWP depends on the horizon; only N<sub>2</sub>O happens to have nearly equal values."],
        ["GWP20 is 100 times higher", false, "The ratio is about 3, not 100."],
      ] },
      { q: "How many kg of fossil methane have the same GWP100 weight as 1 kg of SF<sub>6</sub>?", options: [
        ["About 815 kg", true, "$24{,}300 / 29.8 = 815$ kg of fossil methane."],
        ["About 24,300 kg", false, "That is the equivalent mass of CO<sub>2</sub>, not of methane."],
        ["About 0.0012 kg", false, "That is the inverse ratio; SF<sub>6</sub> is the more potent gas."],
        ["About 89 kg", false, "That divides by 273, the GWP of N<sub>2</sub>O."],
      ] },
      { q: "A farm emits 100 kg of biogenic methane and 10 kg of N<sub>2</sub>O per year. What is its footprint from these two gases (GWP100)?", options: [
        ["5,430 kg CO<sub>2</sub>-eq", true, "$100 \\times 27 + 10 \\times 273 = 2{,}700 + 2{,}730 = 5{,}430$."],
        ["110 kg CO<sub>2</sub>-eq", false, "That adds the masses without weighting them."],
        ["5,710 kg CO<sub>2</sub>-eq", false, "That uses 29.8 for the methane; methane from a farm is biogenic (27)."],
        ["2,730 kg CO<sub>2</sub>-eq", false, "That counts only the N<sub>2</sub>O."],
      ] },
    ],

    "carbon-footprint": [
      { q: "Which is the course's definition of a carbon footprint (slide 9)?", options: [
        ["The weighted sum of GHG emissions caused by an individual, event, organisation, service or product, expressed as CO<sub>2</sub>-equivalent with GWP100 (IPCC AR6)", true, "That is the slide's wording: a weighted sum, with the GWP100 as weights."],
        ["The CO<sub>2</sub> emitted by burning fuels only", false, "It includes all greenhouse gases and the whole life cycle, not only fuel CO<sub>2</sub>."],
        ["The area of land needed to absorb a person's CO<sub>2</sub>", false, "That is the ecological footprint, a different indicator in hectares."],
        ["The sum of the masses of all greenhouse gases", false, "Masses are weighted by GWP before being added."],
      ] },
      { q: "The Danish footprint on slide 10 is marked \"consumption based\". What does that mean?", options: [
        ["It counts the emissions caused anywhere by what Danes consume, including emissions abroad for imported goods", true, "Consumption based = territorial emissions minus emissions for exports plus emissions embodied in imports."],
        ["It only counts emissions from food and drink", false, "\"Consumption\" means all final consumption, not just food."],
        ["It only counts emissions that occur inside Denmark", false, "That would be a production-based (territorial) inventory."],
        ["It excludes CO<sub>2</sub>", false, "CO<sub>2</sub> is 8,000 of the 10,340 kg."],
      ] },
      { q: "Which life cycle stages does the course tool use to group a product's footprint?", options: [
        ["Manufacturing (materials and processing), transport, use, and disposal", true, "These are the blocks of each system in the \"Carbon &amp; health footprint\" sheet (video 2, 6:28)."],
        ["Drivers, pressures, state, impact", false, "That is the DPSIR framework, not life cycle stages."],
        ["Scope 1, 2 and 3 only", false, "Scopes are a corporate accounting convention, not the tool's grouping."],
        ["Fossil, biogenic and land-use emissions", false, "That is a split by carbon origin, not by stage."],
      ] },
      { q: "Which of the following is <em>not</em> a reason given in the teaching session for performing a carbon footprint?", options: [
        ["It covers all environmental impacts, so no other indicator is needed", true, "Not a reason, and not true: the slides note co-benefits for many impacts \"except water and sometimes land use\", and the course also looks at health and other categories."],
        ["Climate change has among the highest environmental impacts on humans and ecosystems", false, "This is the first reason on the slide."],
        ["It is relatively simple: multiplications and additions", false, "This is on the slide: everybody able to do multiplications and additions can do it."],
        ["Data exist for more than 20,000 processes", false, "This is on the slide: a lot of data is available to quantify GHG emissions."],
      ] },
      { q: "A person emits 2,000 kg CO<sub>2</sub>, 10 kg fossil CH<sub>4</sub> and 1 kg N<sub>2</sub>O in a year. What is the carbon footprint (GWP100)?", options: [
        ["2,571 kg CO<sub>2</sub>-eq", true, "$2{,}000 \\times 1 + 10 \\times 29.8 + 1 \\times 273 = 2{,}000 + 298 + 273 = 2{,}571$."],
        ["2,011 kg CO<sub>2</sub>-eq", false, "That adds the masses without GWP weighting."],
        ["2,543 kg CO<sub>2</sub>-eq", false, "That uses 27 (biogenic) for fossil methane."],
        ["3,098 kg CO<sub>2</sub>-eq", false, "That uses the GWP20 value for methane (about 82.5)."],
      ] },
      { q: "If the Danish methane were weighted with GWP20 (79.7 biogenic, 82.5 fossil) instead of GWP100, about what would the total of 10,340 become?", options: [
        ["About 13,000 kg CO<sub>2</sub>-eq", true, "Methane goes from $1{,}385$ to $46.1 \\times 79.7 + 4.7 \\times 82.5 = 4{,}062$, adding about 2,680 kg."],
        ["About 10,340, the horizon does not matter", false, "The horizon matters a lot for short-lived methane."],
        ["About 31,000 kg CO<sub>2</sub>-eq", false, "That would triple the whole total, but only the methane terms triple."],
        ["About 9,000 kg CO<sub>2</sub>-eq", false, "Methane's weight increases over 20 years; the total cannot fall."],
      ] },
    ],

    "functional-unit": [
      { q: "What does the functional unit \"1 pers-km\" mean?", options: [
        ["One person transported over one kilometre", true, "A person times a kilometre, \"not one person per kilometre\" (video 2, 2:09). It is a service, the product of persons and distance."],
        ["One person per kilometre of road", false, "This is the misreading the lecturer warns against; the FU is not a ratio."],
        ["One kilometre driven by a vehicle, whatever the number of passengers", false, "That is a vehicle-km. A pers-km divides by the occupancy."],
        ["The emission of one person per kilometre", false, "The FU describes the service, not an emission."],
      ] },
      { q: "The Golf contains 1,040 kg of steel and lasts 150,000 km with 1 occupant. What is the quantity of steel per FU?", options: [
        ["0.00693 kg per pers-km", true, "$1{,}040 / (150{,}000 \\times 1) = 6.93 \\times 10^{-3}$ kg/pers-km (0.0069 on teaching session slide 11)."],
        ["1,040 kg per pers-km", false, "That is the amount per vehicle; it has to be spread over the vehicle's life."],
        ["144 kg per pers-km", false, "That divides 150,000 by 1,040, the wrong way round."],
        ["0.0153 kg per pers-km", false, "That is already the carbon footprint of the steel ($0.00693 \\times 2.2$), in kg CO<sub>2</sub>-eq, not the quantity of steel."],
      ] },
      { q: "The Golf burns 6.2 kg of petrol per 100 vehicle-km. With 2 occupants, what is the quantity of petrol per pers-km?", options: [
        ["0.031 kg per pers-km", true, "$0.062 / 2 = 0.031$: use-phase inputs per vehicle-km are divided by the occupancy only."],
        ["0.062 kg per pers-km", false, "That is the value for 1 occupant."],
        ["0.124 kg per pers-km", false, "That multiplies by the occupants instead of dividing."],
        ["$2.07 \\times 10^{-7}$ kg per pers-km", false, "That also divides by the lifetime, which is only for inputs used once per vehicle."],
      ] },
      { q: "The Tesla's battery weighs 480 kg; the car lasts 225,000 km with 1 occupant. Quantity of battery per FU?", options: [
        ["$2.13 \\times 10^{-3}$ kg per pers-km", true, "$480 / 225{,}000 = 0.00213$, as in the video (26:03)."],
        ["$3.2 \\times 10^{-3}$ kg per pers-km", false, "That uses the Golf's 150,000 km; the Tesla is assumed to last 225,000 km."],
        ["469 kg per pers-km", false, "That divides the lifetime by the mass."],
        ["480 kg per pers-km", false, "That is per vehicle, not per FU."],
      ] },
      { q: "Tool instructions example: FU = 720 lumen for 1 hour, which takes 15 candles per hour, each made of 10 g of paraffin. Quantity of paraffin per FU?", options: [
        ["0.15 kg", true, "$15 \\times 10$ g = 150 g = 0.15 kg (tool instructions, section 3.2)."],
        ["0.01 kg", false, "That is one candle; the FU needs 15."],
        ["1.5 kg", false, "Off by a factor 10: 150 g is 0.15 kg."],
        ["10.8 kg", false, "That multiplies by the 720 lumen, which defines the FU but is not a quantity of paraffin."],
      ] },
      { q: "Heating water takes 0.12 kWh per litre and a cup holds 1 dl. How much electricity per cup is needed to heat the water?", options: [
        ["0.012 kWh", true, "$0.12 \\times 0.1 = 0.012$ kWh per cup; the stand-by of 0.028 kWh per cup comes on top."],
        ["0.12 kWh", false, "That is per litre; a cup is 0.1 litre."],
        ["1.2 kWh", false, "That multiplies by 10 instead of dividing."],
        ["0.04 kWh", false, "That adds the stand-by (0.028) to 0.012: correct for the total electricity, but not for heating the water alone."],
      ] },
      { q: "Which functional unit allows a fair comparison of a car, an e-bike and a bus?", options: [
        ["1 pers-km: one person transported over one km", true, "The same service for all modes; each mode's inputs are then divided by its lifetime and its occupancy."],
        ["One vehicle", false, "A bus and a bike deliver very different amounts of service per vehicle."],
        ["kg CO<sub>2</sub> per km", false, "That is a result, and a ratio, not a functional unit."],
        ["One year of ownership", false, "Different modes deliver different distances in a year; the service is not the same."],
      ] },
    ],

    "emission-factors": [
      { q: "Teaching session slide 11: 0.062 kg of petrol per pers-km, emission factor 4.45 kg CO<sub>2</sub>-eq/kg (supply chain plus combustion). Footprint per FU?", options: [
        ["0.276 kg CO<sub>2</sub>-eq per pers-km", true, "$0.062 \\times 4.45 = 0.276$ ($0.275$ on the slide), 88% of the Golf's 0.312."],
        ["0.014 kg CO<sub>2</sub>-eq per pers-km", false, "That divides 0.062 by 4.45 instead of multiplying."],
        ["4.45 kg CO<sub>2</sub>-eq per pers-km", false, "That is the factor per kg of petrol, not per pers-km."],
        ["0.312 kg CO<sub>2</sub>-eq per pers-km", false, "That is the total of all lines, including manufacturing."],
      ] },
      { q: "Which unit check is right for $F = Q \\times E$ in the car case?", options: [
        ["kg<sub>steel</sub>/pers-km &times; kg CO<sub>2</sub>-eq/kg<sub>steel</sub> = kg CO<sub>2</sub>-eq/pers-km", true, "The input's unit cancels; that is why column G must be in the database unit shown in column H."],
        ["kg<sub>steel</sub> &times; kg CO<sub>2</sub>-eq/pers-km = kg CO<sub>2</sub>-eq", false, "The emission factor is per unit of input, not per pers-km."],
        ["pers-km/kg<sub>steel</sub> &times; kg CO<sub>2</sub>-eq = kg CO<sub>2</sub>-eq/pers-km", false, "The quantity per FU is kg per pers-km, not the inverse."],
        ["kWh &times; kg CO<sub>2</sub>-eq/MJ = kg CO<sub>2</sub>-eq", false, "Units do not cancel: 1 kWh = 3.6 MJ must be converted first."],
      ] },
      { q: "In the ecoinvent tab, what do the region codes RER, RoW and GLO mean?", options: [
        ["Europe, rest of the world, and global (a weighted average of the regions)", true, "Slide 28; the video (13:26) explains that the global process is weighted by how much is produced in Europe and in the rest of the world."],
        ["Recycled, raw and glass", false, "They are geographies, not materials."],
        ["Regional, row number, global warming", false, "RoW is \"rest of the world\"."],
        ["Russia, Romania, Global", false, "RER stands for Europe (UCTE is also Europe)."],
      ] },
      { q: "Why does the course recommend \"market\" processes when available?", options: [
        ["A market process represents the average supply to consumers in a region, including the mix of producers and the transport to the market", true, "That matches what you actually buy; a production process is a single production route (slide 28; video 18:36)."],
        ["Market processes have the lowest emission factors", false, "They are chosen for representativeness, not to make the result look good."],
        ["Market processes include the use phase", false, "They cover production and supply, not the use of the product."],
        ["Market processes exclude transport", false, "They include the transport to the market."],
      ] },
      { q: "A 1,500 kg car is shipped 8,000 km. How many tonne-km of sea transport is that per car?", options: [
        ["12,000 t&middot;km", true, "$1{,}500 \\times 8{,}000 / 1{,}000 = 12{,}000$ t&middot;km. Per pers-km you would then divide by lifetime and occupancy."],
        ["12,000,000 t&middot;km", false, "That forgets to convert kg to tonnes (the tool's transformation multiplier of 1,000)."],
        ["9,500 t&middot;km", false, "That adds 1,500 and 8,000 instead of multiplying."],
        ["5.3 t&middot;km", false, "That divides 8,000 by 1,500."],
      ] },
      { q: "0.2 kg of plastic waste per FU (energy content 42.5 MJ/kg) is incinerated with 25% electrical efficiency. How much electricity is avoided per FU?", options: [
        ["About 0.59 kWh, entered as &minus;0.59 kWh in the disposal stage", true, "$0.2 \\times 42.5 \\times 0.25 / 3.6 = 0.59$ kWh; it gets a negative sign because it replaces grid electricity (tool instructions 3.1)."],
        ["About 2.13 MJ", false, "$0.2 \\times 42.5 \\times 0.25 = 2.13$ MJ is right in MJ, but the electricity process is in kWh: divide by 3.6."],
        ["About 7.65 kWh", false, "That multiplies by 3.6 instead of dividing."],
        ["8.5 kWh", false, "That is the energy content $0.2 \\times 42.5$ in MJ, without efficiency and conversion."],
      ] },
      { q: "In the video, why is a <em>low-voltage</em> electricity market chosen for the Tesla?", options: [
        ["Because the car is assumed to be charged at home, from the low-voltage grid", true, "\"We would like to look for a low voltage because we assume this is a charging at home\" (19:33). Low voltage includes transformation and distribution losses."],
        ["Because low voltage has the lowest footprint", false, "It is usually slightly higher, because of the extra losses; the choice follows the use case."],
        ["Because batteries cannot store high-voltage electricity", false, "The choice is about where the electricity is taken from the grid."],
        ["Because the tool only contains low-voltage processes", false, "The database has high-, medium- and low-voltage markets."],
      ] },
    ],

    "car-comparison": [
      { q: "Which line contributes most to the Golf's carbon footprint of 0.312 kg CO<sub>2</sub>-eq per pers-km?", options: [
        ["The direct combustion of petrol, about 68%", true, "Direct combustion 68% plus petrol supply chain 20% (video 2, 29:20): \"it's really the consumption of the car, not so much the manufacturing\"."],
        ["The petrol supply chain, about 20%", false, "Important, but smaller than the direct combustion."],
        ["The steel, about 5%", false, "Steel is the largest <em>material</em>, but spread over 150,000 km it is only about 5%."],
        ["The disposal of the car", false, "Disposal is a small share; the use phase dominates the gasoline car."],
      ] },
      { q: "How does the Tesla with average European electricity compare with the Golf, per pers-km?", options: [
        ["About half: 0.15 against 0.312 kg CO<sub>2</sub>-eq", true, "\"We get 0.15 at the total. And that's about half of 0.31\" (30:32)."],
        ["About the same", false, "Only with coal-heavy electricity are they similar or reversed."],
        ["About ten times lower", false, "That is closer to the e-bike against the Golf."],
        ["Higher, because of the battery", false, "The battery adds about 0.03 per pers-km, far less than the fuel it saves."],
      ] },
      { q: "With the video's numbers (480 kg battery, 14.68 kg CO<sub>2</sub>-eq per kg, 225,000 km, 1 occupant), what is the battery's footprint per pers-km?", options: [
        ["About 0.031 kg CO<sub>2</sub>-eq per pers-km", true, "$480 \\times 14.68 = 7{,}046$ kg per car; $7{,}046 / 225{,}000 = 0.031$, about one fifth of 0.15."],
        ["About 7,046 kg CO<sub>2</sub>-eq per pers-km", false, "7,046 kg is per car, not per pers-km."],
        ["About 0.047 kg CO<sub>2</sub>-eq per pers-km", false, "That divides by the Golf's 150,000 km."],
        ["About 0.0021 kg CO<sub>2</sub>-eq per pers-km", false, "That is the battery mass per pers-km (kg), not its footprint."],
      ] },
      { q: "On slide 36, what happens when the electric car is charged with hard coal electricity?", options: [
        ["It becomes worse than the gasoline car: about 0.35 against 0.31 kg CO<sub>2</sub>-eq per pers-km", true, "Hard coal electricity (roughly 1.1 kg CO<sub>2</sub>-eq/kWh) makes the charging alone about 0.28 per pers-km, on top of the larger manufacturing."],
        ["It is still about half of the gasoline car", false, "Half holds for the European mix, not for coal."],
        ["It is equal to the wind scenario", false, "Wind charging adds almost nothing; coal adds a lot."],
        ["The tool cannot model it", false, "Hard coal is one of the scenarios of the exercise."],
      ] },
      { q: "Take the Tesla's fixed part as 0.064 kg CO<sub>2</sub>-eq per pers-km (slide 36) and charge it with Polish electricity (0.74 kg CO<sub>2</sub>-eq/kWh, video 21:03), 0.26 kWh/km, 1 occupant. Total?", options: [
        ["About 0.26 kg CO<sub>2</sub>-eq per pers-km", true, "$0.064 + 0.26 \\times 0.74 = 0.064 + 0.192 = 0.256$: still below the Golf's 0.312, but much closer."],
        ["About 0.19 kg CO<sub>2</sub>-eq per pers-km", false, "That is the charging only; add the fixed part."],
        ["About 0.15 kg CO<sub>2</sub>-eq per pers-km", false, "That is the European mix."],
        ["About 0.80 kg CO<sub>2</sub>-eq per pers-km", false, "That adds 0.74 and 0.064 without multiplying by the consumption."],
      ] },
      { q: "With two occupants instead of one, what is the Tesla's footprint with the European mix (slide 36)?", options: [
        ["About 0.075 kg CO<sub>2</sub>-eq per pers-km: everything is halved", true, "Both the fixed part and the charging are shared by two persons: $0.15 / 2 = 0.075$."],
        ["About 0.11, because only the electricity is shared", false, "The manufacturing is shared too: each person uses half of the vehicle-km."],
        ["About 0.30, because a heavier load doubles the consumption", false, "The tool keeps the consumption per vehicle-km; a second passenger does not double it."],
        ["0.15, the occupancy does not matter per pers-km", false, "Occupancy is the key parameter of the FU."],
      ] },
      { q: "Once the electric car is charged with wind or solar electricity, what dominates its footprint, and what does the lecturer suggest next?", options: [
        ["Manufacturing (body, metals, battery); produce cars with sustainable energy", true, "\"When we have improved the electricity sources, we should also improve the manufacturing based on sustainable energy\" (38:20)."],
        ["Still the electricity; switch to coal power plants with filters", false, "With wind the charging is almost zero; filters do not remove CO<sub>2</sub>."],
        ["Disposal; landfill instead of incineration", false, "Disposal is small in every scenario."],
        ["Transport of components; stop shipping", false, "Transport of components is small."],
      ] },
    ],

    "break-even": [
      { q: "An electric car has a fixed footprint $M_E$ and a use-phase footprint $u_E$ per km; a gasoline car $M_G < M_E$ and $u_G > u_E$. After how many km are their cumulative footprints equal?", options: [
        ["$d^{*} = (M_E - M_G) / (u_G - u_E)$", true, "Solve $M_E + u_E d = M_G + u_G d$: extra fixed footprint divided by the saving per km."],
        ["$d^{*} = (M_E + M_G) / (u_G + u_E)$", false, "The sums have no meaning here: what matters are the differences."],
        ["$d^{*} = (u_G - u_E) / (M_E - M_G)$", false, "That is the inverse, in 1/km."],
        ["$d^{*} = M_E / u_E$", false, "That ignores the gasoline car entirely."],
      ] },
      { q: "From slide 37: gasoline car starts at about 6,000 kg and adds 0.232 kg per km; electric car (EU mix) starts at about 9,600 kg and adds 0.111 kg per km. Break-even distance?", options: [
        ["About 30,000 km", true, "$(9{,}600 - 6{,}000) / (0.232 - 0.111) = 3{,}600 / 0.121 \\approx 29{,}800$ km: the lecture's \"about 30,000 km\"."],
        ["About 16,000 km", false, "That is the wind scenario, where the electric car adds only about 0.004 kg per km."],
        ["About 41,000 km", false, "That divides 9,600 by 0.232: it ignores the gasoline car's own manufacturing."],
        ["About 3,600 km", false, "That is the difference in kg, not in km."],
      ] },
      { q: "On slide 37, why do the electric car with hard coal electricity and the gasoline car never break even?", options: [
        ["The coal electric car starts higher and also adds more per km (about 0.26 against 0.23)", true, "With $u_E \\geq u_G$ and $M_E > M_G$ the electric car is worse at every distance (Proposition 4.25)."],
        ["Because they have the same slope", false, "Their slopes differ: the coal line is steeper."],
        ["Because coal plants are not in the database", false, "Hard coal electricity is a scenario of the tool."],
        ["They do break even at about 100,000 km", false, "The lines diverge; the gap grows with distance."],
      ] },
      { q: "Using $M_E = 14{,}400$ kg, $u_E = 0.086$, $M_G = 5{,}400$ kg, $u_G = 0.276$ (kg CO<sub>2</sub>-eq), what are the footprints per km if both cars are scrapped after 100,000 km?", options: [
        ["Electric about 0.23, gasoline about 0.33 kg CO<sub>2</sub>-eq per km", true, "$14{,}400/100{,}000 + 0.086 = 0.230$ and $5{,}400/100{,}000 + 0.276 = 0.330$: the electric car is still better, since 100,000 km exceeds the break-even of about 47,000 km."],
        ["Electric about 0.15, gasoline about 0.31", false, "Those are the values at the cars' own lifetimes (225,000 and 150,000 km)."],
        ["Electric about 0.09, gasoline about 0.28", false, "Those are the use-phase parts only, without the fixed footprint."],
        ["Both about 0.28", false, "They are equal only at the break-even distance."],
      ] },
      { q: "With a break-even distance of about 47,000 km and an (illustrative) 15,000 km driven per year, after how long has the electric car paid back its extra fixed footprint?", options: [
        ["About 3 years", true, "$47{,}000 / 15{,}000 = 3.1$ years, well within the car's life."],
        ["About 0.3 years", false, "That divides 15,000 by 47,000."],
        ["About 15 years", false, "That is the lifetime of the car at 15,000 km per year (225,000 km), not the payback."],
        ["Never", false, "With the European mix the lines cross; only coal electricity prevents it."],
      ] },
      { q: "Slide 38 plots the footprint per km against the lifetime, $c(L) = M/L + u$. Why does the electric car's curve fall more steeply for short lifetimes?", options: [
        ["Because its fixed footprint $M$ is larger, and $dc/dL = -M/L^2$", true, "The bigger the fixed debt (the battery), the more a longer life helps per km."],
        ["Because its use-phase footprint $u$ is larger", false, "$u$ shifts the curve up or down; it does not change its slope."],
        ["Because electric cars are driven fewer km per year", false, "The plot is per km of lifetime; annual distance does not enter."],
        ["Because electricity gets cleaner over time", false, "The model assumes a constant mix."],
      ] },
    ],

    interpretation: [
      { q: "Steel is 5% of the Golf's footprint. If the steel emission factor were 20% higher, by how much would the total change?", options: [
        ["About +1%", true, "For a factor multiplying one line, the elasticity equals that line's share: $0.05 \\times 20\\% = 1\\%$ (Proposition 4.29)."],
        ["+20%", false, "That would be the case only if steel were 100% of the total."],
        ["+5%", false, "That is the share of steel, not the change."],
        ["+25%", false, "Shares and changes are multiplied, not added."],
      ] },
      { q: "In the Golf, petrol supply chain and combustion together are 88% of the total. A 10% lower fuel consumption changes the total by?", options: [
        ["About &minus;8.8%", true, "Consumption multiplies both petrol lines: $0.88 \\times (-10\\%) = -8.8\\%$."],
        ["&minus;10%", false, "Manufacturing (12%) does not change with consumption."],
        ["&minus;6.8%", false, "That counts only the direct combustion (68%), but the supply chain also scales with the fuel burnt."],
        ["&minus;88%", false, "That confuses the share with the change."],
      ] },
      { q: "What is a \"hotspot\" in a contribution analysis?", options: [
        ["A process or life cycle stage with a large share of the total footprint, where improvements pay off most", true, "The fraction column (K) and the graph on the right of the tool show them."],
        ["A process with a high emission factor per unit", false, "A high factor matters only if the quantity per FU is not tiny: platinum has a huge factor but a small share."],
        ["The hottest step of a process, such as combustion", false, "The term is about contributions, not temperatures."],
        ["The scenario with the highest total", false, "That is a scenario comparison, not a hotspot within a system."],
      ] },
      { q: "What is the tool's last column, \"Check [gCO<sub>2</sub>e/MJ]\", for?", options: [
        ["A plausibility check: each line's footprint per MJ of non-renewable energy; an unrealistic value probably points to an earlier error", true, "Tool instructions, section 3. Fossil fuels give roughly 50 to 100 g CO<sub>2</sub> per MJ; values far outside need an explanation (non-energy emissions or a unit error)."],
        ["It converts the footprint into energy units for the final result", false, "The final result stays in kg CO<sub>2</sub>-eq per FU; the check is diagnostic."],
        ["It is the emission factor of electricity", false, "Electricity factors are per kWh, in column I."],
        ["It shows the share of renewable energy", false, "It relates carbon to non-renewable energy, not shares."],
      ] },
      { q: "What does a Monte Carlo uncertainty analysis do?", options: [
        ["It draws all uncertain parameters at random many times and reports the spread of the results, e.g. how often option A beats B", true, "It propagates the uncertainty of all inputs at once, instead of one at a time."],
        ["It varies one parameter by &plusmn;10% and keeps the others fixed", false, "That is a one-at-a-time sensitivity analysis."],
        ["It averages the results of different databases", false, "Averaging is not uncertainty propagation."],
        ["It removes uncertainty by using more decimals", false, "Decimals do not reduce uncertainty in the inputs."],
      ] },
      { q: "Slide 35 says: \"If some results are surprising: WHY?\" What does the lecture recommend?", options: [
        ["Find the parameters, components and stages responsible, until you understand it: either you made a mistake or you will learn something", true, "\"Never let it go until you understand the rationale for a difference or a surprising result.\""],
        ["Remove the surprising process from the system", false, "Removing processes changes the system boundaries and hides the problem."],
        ["Replace it with the value from the previous year", false, "That is not interpretation."],
        ["Report it without comment", false, "Interpretation means explaining results."],
      ] },
      { q: "For personal transport, what can individuals do in priority according to the car example and the transport-mode comparison?", options: [
        ["Walk, bike or e-bike and use public transport for what they can, share cars (higher occupancy), and if a car is needed, an electric one on clean electricity", true, "Per pers-km, bikes and trains are far below cars; occupancy divides everything; the electric car halves the footprint with the EU mix."],
        ["Buy a new car every few years to have the latest technology", false, "Short lifetimes raise the manufacturing share per km."],
        ["Prefer a diesel van to a petrol car", false, "Vans are at the top of the per pers-km chart."],
        ["Charge an electric car with coal electricity", false, "That makes it worse than the gasoline car."],
      ] },
    ],

    coffee: [
      { q: "Roasting needs 0.11 kWh of electricity per kg of coffee, and a cup uses 11.5 g of beans. How much roasting electricity per cup?", options: [
        ["About 0.00127 kWh", true, "$0.11 \\times 0.0115 = 1.27 \\times 10^{-3}$ kWh per cup."],
        ["0.11 kWh", false, "That is per kg of coffee, not per cup."],
        ["1.27 kWh", false, "That multiplies by 11.5 (grams) instead of 0.0115 (kg)."],
        ["About 9.6 kWh", false, "That divides 0.11 by 0.0115."],
      ] },
      { q: "The coffee travels 3,500 km by truck. How many tonne-km of truck transport per cup (11.5 g)?", options: [
        ["About 0.040 t&middot;km", true, "$3{,}500 \\times 0.0115 / 1{,}000 = 0.0403$ t&middot;km."],
        ["About 40 t&middot;km", false, "That forgets to convert kg to tonnes."],
        ["3,500 t&middot;km", false, "That ignores the mass carried."],
        ["About 40,250 t&middot;km", false, "That uses grams as if they were kg and forgets the division by 1,000."],
      ] },
      { q: "A household of 2 people drinks 2 cups each a day, and the coffee machine lasts 10 years. How many coffee machines per FU (1 cup)?", options: [
        ["$1/14{,}600 \\approx 6.8 \\times 10^{-5}$", true, "$2 \\times 2 \\times 365 \\times 10 = 14{,}600$ cups per machine, so each cup uses $1/14{,}600$ of a machine."],
        ["1 machine", false, "One machine is shared by all the cups it ever brews."],
        ["$1/3{,}650$", false, "That counts only one cup a day for one person."],
        ["$1/40$", false, "That divides by 2 &times; 2 &times; 10 and forgets the 365 days."],
      ] },
      { q: "According to the class results (teaching session slide 31), which part dominates the footprint of a cup of robusta coffee?", options: [
        ["The roasted coffee itself, i.e. the green bean production (about two thirds)", true, "The light-blue bar is about 0.068 of the 0.10 kg CO<sub>2</sub>-eq per cup; the aluminium capsule comes second."],
        ["The electricity to heat the water", false, "With Danish electricity the use-phase electricity is only a few percent; even with hard coal it is less than the beans."],
        ["The paper cup", false, "The paper cup is a thin grey slice."],
        ["Transport by ship", false, "Sea freight is very efficient per tonne-km; trucks matter more."],
      ] },
      { q: "From slide 31, by about how much does switching the robusta cup from Danish to hard coal electricity change the footprint?", options: [
        ["About +28%, from about 0.10 to 0.13 kg CO<sub>2</sub>-eq per cup", true, "$0.133/0.104 \\approx 1.28$: the electricity mix matters, but less than the beans."],
        ["It doubles", false, "Electricity is a small share with Danish power; even coal does not double the total."],
        ["No change", false, "Hot water, stand-by and roasting all use electricity."],
        ["About &minus;28%", false, "Coal electricity has a much higher footprint than the Danish mix."],
      ] },
      { q: "In the illustration of topic 12 the beans contribute 0.069 of a total of 0.109 kg CO<sub>2</sub>-eq per cup. What is their share, and what is the footprint per kg of green coffee used?", options: [
        ["About 63%, and about 9.5 kg CO<sub>2</sub>-eq per kg of coffee", true, "$0.069/0.109 = 0.63$; $0.109 / 0.0115 = 9.5$ kg CO<sub>2</sub>-eq per kg."],
        ["About 37%, and about 1.3 kg CO<sub>2</sub>-eq per kg", false, "37% is the rest; and the per-kg value divides by 0.0115 kg, not multiplies."],
        ["About 63%, and 0.109 kg CO<sub>2</sub>-eq per kg", false, "0.109 is per cup; a cup uses only 11.5 g of coffee."],
        ["About 6%, and about 6 kg CO<sub>2</sub>-eq per kg", false, "6 is the illustrative bean factor, and 6% would be a tiny share."],
      ] },
      { q: "Which single change gives the largest cut per cup among the scenarios of slide 31?", options: [
        ["Arabica beans with a lower footprint instead of robusta (about 0.10 to 0.07, about a third less)", true, "The bean footprint dominates, so the choice of coffee matters most; electricity from wind instead of the Danish mix saves only about 5%."],
        ["Wind electricity instead of the Danish mix", false, "From about 0.104 to 0.099: a few percent."],
        ["Photovoltaic electricity", false, "About 0.101: a few percent."],
        ["Hard coal electricity", false, "That increases the footprint to about 0.133."],
      ] },
    ],
  };

  /* =====================================================================
     Lab 1: the cause and effect chain (DPSIR) explorer and classifier
     ===================================================================== */
  const CHAIN = [
    { key: "D", cat: "Driver", name: "Vehicles: km driven", unit: "km<sub>driven</sub>/d", rel: 1, cert: 5,
      text: "The human activity. Easy to count (odometers, traffic statistics), but says nothing yet about the environment: a km by e-bike and a km by coal-charged car count the same.",
      ex: "40 km per day of commuting (illustrative)." },
    { key: "P", cat: "Pressure", name: "GHG emissions", unit: "kg CO<sub>2</sub>/d", rel: 2, cert: 5,
      text: "The emission flows released by the activity: CO<sub>2</sub>, some CH<sub>4</sub> and N<sub>2</sub>O. Well quantified, but kilograms of different gases cannot be added directly.",
      ex: "Burning petrol: most of the Golf's footprint (88% is petrol, video 2)." },
    { key: "CF", cat: "Pressure, measured with a state indicator", name: "Carbon footprint", unit: "kg CO<sub>2</sub>-eq/d", rel: 3, cert: 4,
      text: "The emissions weighted by the radiative forcing they cause over 100 years (GWP100). This is where the course measures: downstream steps are proportional for all gases, so comparisons here are as meaningful as at the damage level and less uncertain.",
      ex: "40 km &times; 0.312 kg CO<sub>2</sub>-eq/pers-km = 12.5 kg CO<sub>2</sub>-eq per day, 44% of the Danish average of 28.3." },
    { key: "RF", cat: "State", name: "Change in radiative forcing", unit: "W/m&sup2;", rel: 3, cert: 4,
      text: "Extra heat trapped by the added gases. Requires the gases' lifetimes and radiative efficiencies, which are well known.",
      ex: "CO<sub>2</sub> at about 420 ppm: $5.35 \\ln(420/280) \\approx 2.2$ W/m&sup2; (background)." },
    { key: "T", cat: "State", name: "Temperature increase", unit: "&deg;C", rel: 4, cert: 3,
      text: "The warming caused by the forcing. Adds the uncertainty of the climate sensitivity.",
      ex: "About 1.2 &deg;C in 2020 relative to 1850 to 1900 (video 1, 1:42)." },
    { key: "I", cat: "Impact", name: "DALY lost; potentially disappeared fraction of species", unit: "DALY; PDF", rel: 5, cert: 2,
      text: "Damage to human health and ecosystems. The most relevant for decisions, and the most uncertain: heat waves, crops, diseases, adaptation.",
      ex: "Years of life lost per capita from heat and cold, by region (slide 6, Rupcic 2023)." },
    { key: "R", cat: "Response", name: "Taxes on diesel", unit: "<span class='no-math'>$</span>/L", rel: 0, cert: 0,
      text: "Society's reaction: actions, incentives, regulation, taxes, laws. Acts back on the drivers (less driving) and potentially on pressures, state and impacts.",
      ex: "A fuel tax, an emission standard, a subsidy for bikes." },
  ];
  const CLASSIFY = [
    ["Number of passenger cars per 1,000 inhabitants", "D", "A measure of activity and need (vehicle ownership): a driver."],
    ["Tonnes of CO<sub>2</sub> emitted by road transport per year", "P", "An emission flow released into the environment: a pressure."],
    ["Global mean sea level rise in cm", "S", "A change in the condition of the environment: a state indicator."],
    ["Years of life lost from heat waves in South Asia", "I", "Damage to human health caused by the changed state: an impact."],
    ["A tax on diesel in <span class='no-math'>$</span> per litre", "R", "A policy instrument acting back on the drivers: a response."],
    ["kg of N<sub>2</sub>O emitted per hectare of fertilised field", "P", "An emission flow: a pressure, even though it is expressed per hectare."],
    ["Atmospheric CO<sub>2</sub> concentration in ppm", "S", "The composition of the atmosphere is part of its state."],
    ["Potentially disappeared fraction of species due to warming", "I", "Loss of biodiversity is an impact (ecosystem quality damage)."],
    ["Kilometres driven per person per day", "D", "The human activity behind transport emissions: a driver."],
    ["A subsidy for heat pumps", "R", "An incentive to change behaviour and technology: a response."],
    ["Change in radiative forcing in W/m&sup2;", "S", "Slide 8 places it at the state level."],
    ["Crop yield losses caused by drought", "I", "Economic and food damage caused by the changed climate: an impact."],
    ["Tonnes of meat consumed per year", "D", "A consumption activity that drives emissions (methane, N<sub>2</sub>O): a driver."],
    ["Euro 6 emission standard for new cars", "R", "Regulation that lowers the emission factor: a response."],
  ];
  const DPSIR_NAMES = { D: "Driver", P: "Pressure", S: "State", I: "Impact", R: "Response" };

  function labIndicatorChain(el) {
    const { controls, view } = QM.lab(el, {
      title: "Walk the cause and effect chain, then classify indicators",
      hint: "Click a link of the chain to see its indicator, unit and example for transport. The meters are qualitative, following the lecture's argument: the further down the chain, the more relevant and the more uncertain. Then test yourself on the classifier below.",
    });
    const stage = QM.seg(controls, { label: "Link of the chain (slides 8 and 15)", options: CHAIN.map((c) => [c.key, c.key === "CF" ? "Carbon footprint" : c.key === "RF" ? "Forcing" : c.key === "T" ? "Temperature" : c.cat]), value: "CF" });
    const flow = h("div", { class: "cf-flow", "aria-hidden": "true" });
    const card = h("div", { class: "panel" });
    const meters = h("div", { class: "meter" });
    view.append(flow, card, meters);
    const quizBox = h("div", { class: "panel cf-classify" });
    view.append(quizBox);
    const verdict = h("div", { class: "verdict" });
    view.append(verdict);

    function meterRow(label, val, color) {
      const fill = h("div", { class: "meter-fill", style: "width:" + (val * 20) + "%;background:" + QM.color(color) });
      return h("div", { class: "meter-row" }, [h("span", { class: "m-label", text: label }), h("div", { class: "meter-track" }, [fill]), h("span", { class: "m-val", text: val ? val + " / 5" : "n/a" })]);
    }
    function render() {
      const c = CHAIN.find((x) => x.key === stage.value) || CHAIN[2];
      flow.innerHTML = "";
      CHAIN.forEach((x, i) => {
        const nodeName = x.key === "CF" ? "Carbon footprint" : x.key === "RF" ? "State: forcing" : x.key === "T" ? "State: temperature" : x.cat;
        flow.append(h("span", { class: "cf-node" + (x.key === c.key ? " on" : "") + (x.key === "CF" ? " cf" : ""), html: "<b>" + nodeName + "</b><br>" + x.unit }));
        if (i < CHAIN.length - 2) flow.append(h("span", { class: "cf-arrow", text: "→" }));
        if (i === CHAIN.length - 2) flow.append(h("span", { class: "cf-arrow", text: "↺" }));
      });
      card.innerHTML = "<div class='panel-title'>" + c.cat + "</div><p><b>" + c.name + "</b> [" + c.unit + "]</p><p>" + c.text + "</p><p class='cf-sub'>Example: " + c.ex + "</p>";
      QM.math(card);
      meters.innerHTML = "";
      meters.append(meterRow("Relevance", c.rel, "accent"), meterRow("Certainty", c.cert, "tech"));
    }
    // classifier
    let idx = 0, score = 0, tries = 0;
    const done = {};
    const prompt = h("p", { class: "cf-prompt" });
    const ans = QM.seg(quizBox, { label: "Which DPSIR category?", options: [["D", "Driver"], ["P", "Pressure"], ["S", "State"], ["I", "Impact"], ["R", "Response"]], value: "" });
    const row = QM.btnRow(quizBox);
    QM.button(row, "Next indicator", () => { idx = (idx + 1) % CLASSIFY.length; ans.set("", true); showItem(); });
    QM.button(row, "Reset score", () => { score = 0; tries = 0; Object.keys(done).forEach((k) => delete done[k]); ans.set("", true); showItem(); });
    quizBox.prepend(h("div", { class: "panel-title", text: "Classify the indicator" }), prompt);
    function showItem() {
      const it = CLASSIFY[idx];
      prompt.innerHTML = "<b>" + (idx + 1) + "/" + CLASSIFY.length + ".</b> " + it[0];
      verdict.className = "verdict";
      verdict.innerHTML = "Pick a category. Score: <b>" + score + " / " + tries + "</b> first answers right.";
    }
    ans.onchange = () => {
      const it = CLASSIFY[idx];
      if (!ans.value) return;
      const right = ans.value === it[1];
      if (!done[idx]) { done[idx] = true; tries++; if (right) score++; }
      verdict.className = "verdict " + (right ? "good" : "bad");
      verdict.innerHTML = (right ? "<b>Right: " : "<b>Not quite: it is a " + DPSIR_NAMES[it[1]].toLowerCase() + ". ") + "</b>" + it[2] + " Score: <b>" + score + " / " + tries + "</b> first answers right.";
    };
    stage.onchange = render;
    render();
    showItem();
  }

  /* =====================================================================
     Lab 2: GWP converter, GWP100 against GWP20
     ===================================================================== */
  function labGwpConverter(el) {
    const { controls, view } = QM.lab(el, {
      title: "From kilograms of gas to kg CO<sub>2</sub>-eq",
      hint: "Start from the average Dane of slides 10 to 13, or set your own amounts. Switch the horizon to see how much the result depends on the choice of GWP100 (course) or GWP20 (IPCC AR6, background). The F-gases are given in CO<sub>2</sub>-eq on the slide and are kept as they are.",
    });
    const PRESETS = {
      dk: { label: "Average Dane, one year (slides 10 to 13)", v: { co2: 8000, ch4b: 46.1, ch4f: 4.7, n2o: 3.2, fgas: 80 } },
      one: { label: "One kilogram of each gas", v: { co2: 1, ch4b: 1, ch4f: 1, n2o: 1, fgas: 0 } },
      cow: { label: "A dairy cow, one year (illustrative: about 120 kg methane)", v: { co2: 0, ch4b: 120, ch4f: 0, n2o: 0, fgas: 0 } },
      gasField: { label: "A leaking gas well (illustrative: 20 kg fossil methane)", v: { co2: 0, ch4b: 0, ch4f: 20, n2o: 0, fgas: 0 } },
    };
    const pre = QM.select(controls, { label: "Start from", options: Object.keys(PRESETS).map((k) => [k, PRESETS[k].label]), value: "dk" });
    const hz = QM.seg(controls, { label: "Time horizon", options: [["100", "GWP100 (course)"], ["20", "GWP20 (AR6)"]], value: "100" });
    const g = QM.group(controls, "Emissions (kg per year)");
    const S = {
      co2: QM.slider(g, { label: "CO<sub>2</sub>, fossil", min: 0, max: 12000, step: 10, value: 8000, fmt: (v) => QM.fixed(v) + " kg" }),
      ch4b: QM.slider(g, { label: "CH<sub>4</sub>, biogenic", min: 0, max: 150, step: 0.1, value: 46.1, fmt: (v) => QM.fixed(v, 1) + " kg" }),
      ch4f: QM.slider(g, { label: "CH<sub>4</sub>, fossil", min: 0, max: 30, step: 0.1, value: 4.7, fmt: (v) => QM.fixed(v, 1) + " kg" }),
      n2o: QM.slider(g, { label: "N<sub>2</sub>O", min: 0, max: 12, step: 0.1, value: 3.2, fmt: (v) => QM.fixed(v, 1) + " kg" }),
      fgas: QM.slider(g, { label: "HFCs, PFCs, SF<sub>6</sub> (in CO<sub>2</sub>-eq)", min: 0, max: 400, step: 5, value: 80, fmt: (v) => QM.fixed(v) + " kg CO<sub>2</sub>-eq" }),
    };
    const one = QM.group(controls, "Single gas converter");
    const gasSel = QM.select(one, { label: "Gas", options: GASES.map((x) => [x.key, x.name]), value: "n2o" });
    const amt = QM.textInput(one, { label: "Mass (kg)", value: "2" });
    const oneOut = h("p", { class: "cf-sub" });
    one.append(oneOut);

    const stats = QM.stats(view, [{ key: "tot", label: "Total, kg CO<sub>2</sub>-eq per year" }, { key: "day", label: "Per day" }, { key: "ch4", label: "Methane share" }, { key: "alt", label: "With the other horizon" }]);
    const tableBox = h("div");
    const canvas = h("canvas", { class: "chart short" });
    const leg = legendEl([]);
    const verdict = h("div", { class: "verdict" });
    view.append(tableBox, canvas, leg, verdict);
    const COLORS = { co2: "muted", ch4b: "ok", ch4f: "hi", n2o: "formal", fgas: "lo" };
    function scores(key) {
      const v = {}; Object.keys(S).forEach((k) => (v[k] = S[k].value));
      const gw = (k) => (key === "20" ? GAS[k].gwp20 : GAS[k].gwp100);
      return { co2: v.co2 * gw("co2"), ch4b: v.ch4b * gw("ch4b"), ch4f: v.ch4f * gw("ch4f"), n2o: v.n2o * gw("n2o"), fgas: v.fgas };
    }
    const LABELS = { co2: "CO<sub>2</sub>", ch4b: "CH<sub>4</sub> biogenic", ch4f: "CH<sub>4</sub> fossil", n2o: "N<sub>2</sub>O", fgas: "F-gases" };
    const draw = QM.bars(canvas, () => {
      const a = scores("100"), b = scores("20");
      const parts = (s) => Object.keys(s).map((k) => ({ value: s[k], color: COLORS[k], label: k }));
      return { bars: [{ label: "GWP100", parts: parts(a) }, { label: "GWP20", parts: parts(b) }], y: { label: "kg CO2-eq", min: 0 } };
    });
    function update() {
      const H = hz.value;
      const s = scores(H), alt = scores(H === "100" ? "20" : "100");
      const tot = sum(Object.values(s)), totAlt = sum(Object.values(alt));
      const rows = Object.keys(s).map((k) => {
        const m = S[k].value;
        const gw = k === "fgas" ? "(already CO<sub>2</sub>-eq)" : fmt(H === "20" ? GAS[k].gwp20 : GAS[k].gwp100, 4);
        return { cells: [LABELS[k], k === "fgas" ? "-" : fmt(m, 4), gw, fmt(s[k], 4), tot ? QM.pct(s[k] / tot) : "-"] };
      });
      rows.push({ cls: "on", cells: ["<b>Total</b>", "", "", "<b>" + fmt(tot, 4) + "</b>", "100%"] });
      tableBox.innerHTML = "";
      tableBox.append(tableEl(["Gas", { t: "kg emitted", num: true }, { t: "GWP" + H, num: true }, { t: "kg CO<sub>2</sub>-eq", num: true }, { t: "Share", num: true }], rows));
      stats.set("tot", fmt(tot, 4));
      stats.set("day", fmt(tot / 365, 3));
      stats.set("ch4", tot ? QM.pct((s.ch4b + s.ch4f) / tot) : "-", "hi");
      stats.set("alt", fmt(totAlt, 4) + " (GWP" + (H === "100" ? "20" : "100") + ")");
      setLegend(leg, Object.keys(COLORS).map((k) => [LABELS[k], COLORS[k]]));
      const isDK = Math.abs(S.co2.value - 8000) < 1 && Math.abs(S.ch4b.value - 46.1) < 0.05 && Math.abs(S.ch4f.value - 4.7) < 0.05 && Math.abs(S.n2o.value - 3.2) < 0.05 && Math.abs(S.fgas.value - 80) < 1;
      const ch4Ratio = (s.ch4b + s.ch4f) && (alt.ch4b + alt.ch4f) ? (H === "20" ? (s.ch4b + s.ch4f) / (alt.ch4b + alt.ch4f) : (alt.ch4b + alt.ch4f) / (s.ch4b + s.ch4f)) : 0;
      verdict.className = "verdict " + (isDK && H === "100" ? "good" : "");
      verdict.innerHTML = (isDK && H === "100" ? "<b>Slide 13 reproduced:</b> 8,000 + 1,244.7 + 140.1 + 873.6 + 80 = 10,338, which the slide rounds to 10,340 kg CO<sub>2</sub>-eq per person and year, 28.3 per day. " : "Total <b>" + fmt(tot, 4) + " kg CO<sub>2</sub>-eq</b> with GWP" + H + ". ") +
        (ch4Ratio ? "Methane weighs " + fmt(ch4Ratio, 2) + " times more over 20 years than over 100 years, so the horizon changes the total from " + fmt(Math.min(tot, totAlt), 4) + " to " + fmt(Math.max(tot, totAlt), 4) + ". " : "") +
        "The course uses GWP100: always state the horizon.";
      // single gas
      const m = num(amt.value, NaN);
      amt.bad(!isFinite(m));
      const gg = GAS[gasSel.value];
      oneOut.innerHTML = isFinite(m) ? fmt(m, 4) + " kg " + gg.label + " = <b>" + fmt(m * gg.gwp100, 4) + " kg CO<sub>2</sub>-eq</b> (GWP100), " + fmt(m * gg.gwp20, 4) + " with GWP20 (AR6" + (gg.key === "sf6" ? ", approximate" : "") + "). As much as driving the Golf alone for " + fmt(m * gg.gwp100 / CAR.gas.total, 3) + " km (0.312 kg CO<sub>2</sub>-eq/pers-km)." : "Type a number of kilograms.";
      draw();
    }
    pre.onchange = () => { const v = PRESETS[pre.value].v; Object.keys(v).forEach((k) => S[k].set(v[k])); update(); };
    Object.values(S).forEach((s) => (s.onchange = update));
    hz.onchange = update;
    gasSel.onchange = update;
    amt.onchange = update;
    update();
  }

  /* =====================================================================
     Lab 3: GWP and the time horizon (a simple pulse model)
     ===================================================================== */
  // CO2 impulse response (Joos et al. 2013, as used by IPCC AR5): fraction of a pulse still airborne.
  const IRF = { a0: 0.2173, a: [0.224, 0.2824, 0.2763], tau: [394.4, 36.54, 4.304] };
  const fCO2 = (t) => IRF.a0 + IRF.a.reduce((s, a, k) => s + a * Math.exp(-t / IRF.tau[k]), 0);
  const intCO2 = (H) => IRF.a0 * H + IRF.a.reduce((s, a, k) => s + a * IRF.tau[k] * (1 - Math.exp(-H / IRF.tau[k])), 0);
  const intExp = (H, tau) => tau * (1 - Math.exp(-H / tau));
  // Lifetimes (IPCC AR6, background): CH4 11.8 years, N2O 109 years, SF6 3,200 years.
  const HZ = {
    ch4f: { label: "CH<sub>4</sub> fossil", tau: 11.8, g100: 29.8, g20: 82.5 },
    ch4b: { label: "CH<sub>4</sub> biogenic", tau: 11.8, g100: 27.0, g20: 79.7 },
    n2o: { label: "N<sub>2</sub>O", tau: 109, g100: 273, g20: 273 },
    sf6: { label: "SF<sub>6</sub>", tau: 3200, g100: 24300, g20: 18300 },
  };
  // Calibrate the relative forcing per kg so that the model gives the course's GWP100 exactly.
  function gwpModel(g, H) {
    const R = g.g100 * intCO2(100) / intExp(100, g.tau);
    return R * intExp(H, g.tau) / intCO2(H);
  }

  function labGwpHorizon(el) {
    const { controls, view } = QM.lab(el, {
      title: "Why the GWP depends on the time horizon",
      hint: "A 1 kg pulse of each gas decays in the air; CO<sub>2</sub> follows the IPCC impulse response (a fifth stays for millennia). The gas's warming effect per kg is calibrated so that the model reproduces the course's GWP100; then change the horizon $H$ and watch the ratio of the two integrals change. A simple illustrative model, not the IPCC's.",
    });
    const gas = QM.seg(controls, { label: "Gas", options: Object.keys(HZ).map((k) => [k, HZ[k].label]), value: "ch4f" });
    const H = QM.slider(controls, { label: "Time horizon $H$", min: 5, max: 500, step: 5, value: 100, fmt: (v) => v + " years" });
    const stats = QM.stats(view, [{ key: "gh", label: "GWP at H (model)" }, { key: "g20", label: "GWP20: model / AR6" }, { key: "g100", label: "GWP100 (course)" }, { key: "left", label: "Left in the air at H" }]);
    const c1 = h("canvas", { class: "chart short" });
    const c2 = h("canvas", { class: "chart short" });
    const verdict = h("div", { class: "verdict" });
    view.append(h("div", { class: "panel-title", text: "Fraction of a 1 kg pulse still in the air" }), c1, h("div", { class: "panel-title", text: "GWP of the gas as a function of the horizon" }), c2, verdict);
    const d1 = QM.plot(c1, () => {
      const g = HZ[gas.value], T = Math.max(100, H.value);
      const pts = (f) => { const a = []; for (let i = 0; i <= 120; i++) { const t = (T * i) / 120; a.push([t, f(t)]); } return a; };
      return {
        x: { min: 0, max: T, label: "years after the pulse" }, y: { min: 0, max: 1, label: "fraction" }, legend: true,
        series: [{ points: pts(fCO2), color: "muted", label: "CO2" }, { points: pts((t) => Math.exp(-t / g.tau)), color: "accent", label: g.label.replace(/<[^>]+>/g, "") }],
        marks: [{ x: H.value, label: "H" }],
      };
    });
    const d2 = QM.plot(c2, () => {
      const g = HZ[gas.value];
      const pts = []; for (let x = 5; x <= 500; x += 5) pts.push([x, gwpModel(g, x)]);
      return {
        x: { min: 0, max: 500, label: "horizon H (years)" }, y: { min: 0, label: "kg CO2-eq per kg" },
        series: [{ points: pts, color: "accent" }],
        dots: [{ x: 20, y: g.g20, color: "hi", label: "AR6 GWP20" }, { x: 100, y: g.g100, color: "tech", label: "GWP100" }],
        marks: [{ x: H.value, label: "H" }],
      };
    });
    function update() {
      const g = HZ[gas.value];
      const gh = gwpModel(g, H.value);
      stats.set("gh", fmt(gh, 3));
      stats.set("g20", fmt(gwpModel(g, 20), 3) + " / " + fmt(g.g20, 3));
      stats.set("g100", fmt(g.g100, 3));
      stats.set("left", QM.pct(Math.exp(-H.value / g.tau)) + " vs CO<sub>2</sub> " + QM.pct(fCO2(H.value)));
      const short = g.tau < 50, long = g.tau > 1000;
      verdict.className = "verdict";
      verdict.innerHTML = short
        ? "Methane is mostly gone after a few decades (" + QM.pct(Math.exp(-20 / g.tau)) + " left after 20 years), while CO<sub>2</sub>'s warming keeps adding up. So the longer the horizon, the smaller methane's weight relative to CO<sub>2</sub>: about " + fmt(gwpModel(g, 20), 2) + " at 20 years in this model (AR6: " + g.g20 + "), " + g.g100 + " at 100, " + fmt(gwpModel(g, 500), 2) + " at 500. The course uses 100 years; a 20-year view makes methane cuts look three times more valuable."
        : long
        ? "SF<sub>6</sub> stays for thousands of years, so its integrated forcing grows almost linearly with $H$, faster than CO<sub>2</sub>'s: its GWP <em>rises</em> with the horizon (about " + fmt(gwpModel(g, 20), 3) + " at 20 years, " + fmt(g.g100, 3) + " at 100, " + fmt(gwpModel(g, 500), 3) + " at 500)."
        : "N<sub>2</sub>O's lifetime (about 109 years) is close to the horizon, and its decay is similar to the slow part of CO<sub>2</sub>'s: its GWP barely changes between 20 and 100 years (AR6 gives 273 for both).";
      QM.math(verdict);
      d1(); d2();
    }
    gas.onchange = update;
    H.onchange = update;
    update();
  }

  /* =====================================================================
     Lab 4: Q x E = F with the aggregated factors of slides 31 and 32
     ===================================================================== */
  function labInventory(el) {
    const { controls, view } = QM.lab(el, {
      title: "Quantity times emission factor, line by line",
      hint: "Each line is an input with its amount; the factor comes from the aggregated table on slides 31 and 32 (kg CO<sub>2</sub> per unit, an earlier summary, not the tool's current database). Divide by the number of functional units the amounts deliver to get the footprint per FU.",
    });
    const PRESETS = {
      golf: { label: "Golf's steel over its life (video data, slide 32 factors)", fu: 150000, fuName: "pers-km (150,000 km, 1 occupant)", rows: [["steel", 1040], ["lfSteel", 1040], ["", 0], ["", 0], ["", 0]] },
      year: { label: "A year of travel and home electricity (illustrative amounts)", fu: 1, fuName: "person-year", rows: [["elEU", 1500], ["car", 4000], ["train", 2000], ["plane", 6000], ["water", 40]] },
      kettle: { label: "A small plastic appliance (illustrative amounts)", fu: 1, fuName: "appliance", rows: [["hdpe", 1.2], ["mould", 1.2], ["copper", 0.3], ["elCN", 5], ["incPE", 1.2]] },
    };
    const pre = QM.select(controls, { label: "Example", options: Object.keys(PRESETS).map((k) => [k, PRESETS[k].label]), value: "golf" });
    const rowsBox = QM.group(controls, "Inputs (item and amount)");
    const opts = [["", "(none)"]].concat(INVENTORY.map((r) => [r[0], r[1] + " [" + r[2] + "]"]));
    const ROWS = [];
    for (let i = 0; i < 5; i++) {
      const item = QM.select(rowsBox, { label: "Line " + (i + 1), options: opts, value: "" });
      const amount = QM.textInput(rowsBox, { value: "0", placeholder: "amount" });
      ROWS.push({ item, amount });
    }
    const fuIn = QM.textInput(controls, { label: "Functional units delivered by these amounts", value: "1" });
    const stats = QM.stats(view, [{ key: "tot", label: "Total, kg CO<sub>2</sub>" }, { key: "fu", label: "Per FU" }, { key: "top", label: "Largest line" }]);
    const tableBox = h("div");
    const canvas = h("canvas", { class: "chart short" });
    const verdict = h("div", { class: "verdict" });
    view.append(tableBox, canvas, verdict);
    let lines = [];
    const draw = QM.bars(canvas, () => ({ bars: lines.map((l, i) => ({ label: "Line " + (i + 1), value: l.F, color: QM.palette[i % QM.palette.length] })), y: { label: "kg CO2 (total)", min: 0 } }));
    let fuName = PRESETS.golf.fuName;
    function update() {
      lines = [];
      ROWS.forEach((r) => {
        const it = INV[r.item.value];
        const q = num(r.amount.value, NaN);
        r.amount.bad(!isFinite(q));
        if (it && isFinite(q)) lines.push({ it, q, F: q * it.ef });
      });
      const nFU = num(fuIn.value, NaN);
      fuIn.bad(!(nFU > 0));
      const tot = sum(lines.map((l) => l.F));
      const perFU = nFU > 0 ? tot / nFU : NaN;
      tableBox.innerHTML = "";
      tableBox.append(tableEl(["Input", { t: "Q (total)", num: true }, "Unit", { t: "E (kg CO<sub>2</sub>/unit)", num: true }, { t: "F = Q &times; E", num: true }, { t: "per FU", num: true }, { t: "Share", num: true }],
        lines.map((l) => ({ cells: [l.it.label, fmt(l.q, 4), l.it.unit, fmt(l.it.ef, 3), fmt(l.F, 3), nFU > 0 ? fmt(l.F / nFU, 3) : "-", tot ? QM.pct(l.F / tot) : "-"] }))
          .concat([{ cls: "on", cells: ["<b>Total</b>", "", "", "", "<b>" + fmt(tot, 4) + "</b>", "<b>" + fmt(perFU, 3) + "</b>", tot ? "100%" : "-"] }])));
      stats.set("tot", fmt(tot, 4));
      stats.set("fu", isFinite(perFU) ? fmt(perFU, 3) + " per " + fuName.split(" (")[0] : "-");
      const top = lines.slice().sort((a, b) => b.F - a.F)[0];
      stats.set("top", top ? top.it.label + " (" + QM.pct(top.F / tot) + ")" : "-", "hi");
      verdict.className = "verdict";
      if (!lines.length) verdict.innerHTML = "Choose an item and type an amount on at least one line.";
      else if (pre.value === "golf" && lines.length === 2 && lines[0].it === INV.steel) {
        verdict.innerHTML = "With slide 32's older factor (1.63) the Golf's 1,040 kg of steel gives " + fmt(lines[0].F, 4) + " kg CO<sub>2</sub>, plus " + fmt(lines[1].F, 2) + " kg for landfilling it: " + fmt(perFU, 3) + " kg per pers-km. With the factor the video finds in the current tool (2.2 kg CO<sub>2</sub>-eq/kg, 14:38) the steel alone is $1{,}040 \\times 2.2 / 150{,}000 = 0.0153$ per pers-km. Same method, different database version: one reason results must state their data source.";
      } else {
        verdict.innerHTML = "The largest line is <b>" + top.it.label + "</b> with " + QM.pct(top.F / tot) + " of the total: a hotspot. Each line is simply quantity &times; factor; the per-FU value divides the total by the " + fmt(nFU, 4) + " functional unit(s) (" + fuName + ") that these amounts deliver.";
      }
      QM.math(verdict);
      draw();
    }
    pre.onchange = () => {
      const p = PRESETS[pre.value];
      p.rows.forEach((r, i) => { ROWS[i].item.set(r[0], true); ROWS[i].amount.input.value = String(r[1]); });
      fuIn.input.value = String(p.fu);
      fuName = p.fuName;
      update();
    };
    ROWS.forEach((r) => { r.item.onchange = update; r.amount.onchange = update; });
    fuIn.onchange = update;
    pre.onchange();
  }

  /* =====================================================================
     Lab 5: from vehicle data to quantities per FU
     ===================================================================== */
  const FU_INPUTS = {
    steel: { label: "Steel in the Golf", kind: "veh", q: 1040, unit: "kg", ef: CAR.gas.steelEF, life: CAR.gas.life, src: "1,040 kg per car (video 2, 3:38); 2.2 kg CO<sub>2</sub>-eq/kg (14:38)" },
    battery: { label: "Battery of the Tesla", kind: "veh", q: CAR.ev.batteryKg, unit: "kg", ef: CAR.ev.batteryEF, life: CAR.ev.life, src: "480 kg per car (36:45); 14.68 kg CO<sub>2</sub>-eq/kg (19:03)" },
    petrol: { label: "Petrol of the Golf", kind: "vkm", q: CAR.gas.fuelPer100 / 100, unit: "kg", ef: CAR.gas.fuelEF, life: CAR.gas.life, src: "6.2 kg per 100 vkm; 4.45 kg CO<sub>2</sub>-eq/kg (teaching session slide 11)" },
    elec: { label: "Electricity of the Tesla (EU mix)", kind: "vkm", q: CAR.ev.kWhPerKm, unit: "kWh", ef: GRID.eu, life: CAR.ev.life, src: "0.26 kWh per vkm (26:22); about 0.33 kg CO<sub>2</sub>-eq/kWh (slide 36)" },
  };
  function labFuConverter(el) {
    const { controls, view } = QM.lab(el, {
      title: "Quantity per functional unit, step by step",
      hint: "Pick an input. Inputs used once per vehicle are spread over the lifetime and the occupants; inputs used per vehicle-km only over the occupants. Then multiply by the emission factor.",
    });
    const sel = QM.select(controls, { label: "Input", options: Object.keys(FU_INPUTS).map((k) => [k, FU_INPUTS[k].label]), value: "steel" });
    const life = QM.slider(controls, { label: "Lifetime distance $L$", min: 50000, max: 400000, step: 5000, value: 150000, fmt: (v) => QM.fixed(v) + " km" });
    const occ = QM.seg(controls, { label: "Occupancy $n$ (persons per vehicle)", options: [["1", "1"], ["1.1", "1.1"], ["1.4", "1.4"], ["2", "2"], ["3", "3"], ["4", "4"]], value: "1" });
    const stats = QM.stats(view, [{ key: "q", label: "Quantity per FU" }, { key: "f", label: "kg CO<sub>2</sub>-eq per pers-km" }, { key: "life", label: "kg CO<sub>2</sub>-eq over the car's life" }]);
    const steps = h("div", { class: "mathbox cf-steps" });
    const verdict = h("div", { class: "verdict" });
    view.append(steps, verdict);
    function update() {
      const x = FU_INPUTS[sel.value];
      const L = life.value, n = parseFloat(occ.value) || 1;
      const Q = x.kind === "veh" ? x.q / (L * n) : x.q / n;
      const F = Q * x.ef;
      const perLife = x.kind === "veh" ? x.q * x.ef : x.q * x.ef * L;
      stats.set("q", QM.sci(Q, 3) + " " + x.unit);
      stats.set("f", fmt(F, 3), "hi");
      stats.set("life", fmt(perLife, 3));
      const qTex = x.kind === "veh"
        ? "Q = \\frac{q_{\\text{veh}}}{L \\cdot n} = \\frac{" + texNum(x.q) + "\\ \\mathrm{" + x.unit + "}}{" + texNum(L) + " \\times " + n + "} = " + texNum(Q) + "\\ \\mathrm{" + x.unit + "/pkm}"
        : "Q = \\frac{q_{\\text{vkm}}}{n} = \\frac{" + x.q + "\\ \\mathrm{" + x.unit + "/vkm}}{" + n + "} = " + texNum(Q) + "\\ \\mathrm{" + x.unit + "/pkm}";
      const fTex = "F = Q \\times E = " + texNum(Q) + " \\times " + x.ef + " = " + texNum(F) + "\\ \\mathrm{kg\\ \\COeq/pkm}";
      steps.innerHTML = QM.tex(qTex, true) + QM.tex(fTex, true) + "<p class='cf-sub'>Data: " + x.src + ".</p>";
      verdict.className = "verdict";
      verdict.innerHTML = x.kind === "veh"
        ? "The lifetime matters: " + fmt(x.q, 4) + " " + x.unit + " is spread over $L \\times n = " + QM.fixed(L * n) + "$ person-km. Doubling the lifetime halves this line; a second occupant halves it too." + (sel.value === "steel" && L === 150000 && n === 1 ? " This is the 0.0069 kg/pers-km and 0.015 kg CO<sub>2</sub>-eq/FU of teaching session slide 11." : "")
        : "The lifetime does not matter for a use-phase input: every vehicle-km burns or uses the same amount. Only the occupancy shares it." + (sel.value === "petrol" && n === 1 ? " This is the 0.062 kg/pers-km and 0.275 kg CO<sub>2</sub>-eq/FU of teaching session slide 11." : "");
      QM.math(verdict);
    }
    sel.onchange = () => { life.set(FU_INPUTS[sel.value].life); update(); };
    life.onchange = update;
    occ.onchange = update;
    update();
  }

  /* =====================================================================
     Car model (lecture numbers, see CAR above)
     ===================================================================== */
  function carModel(p) {
    const g = {
      steel: (CAR.gas.steelKg * (p.steelEF != null ? p.steelEF : CAR.gas.steelEF)) / p.lifeG / p.occG,
      other: (p.gasOther != null ? p.gasOther : GAS_OTHER) / p.lifeG / p.occG,
      supply: (p.fuel / 100) * (p.fuelEF != null ? p.fuelEF * 20 / 88 : FUEL_SUPPLY_EF) / p.occG,
      comb: (p.fuel / 100) * (p.fuelEF != null ? p.fuelEF * 68 / 88 : FUEL_COMB_EF) / p.occG,
    };
    const e = {
      battery: (p.batt * p.battEF) / p.lifeE / p.occE,
      other: (p.evOther != null ? p.evOther : EV_OTHER) / p.lifeE / p.occE,
      elec: p.kwh * p.grid / p.occE,
    };
    return { g, e, G: g.steel + g.other + g.supply + g.comb, E: e.battery + e.other + e.elec };
  }
  const CAR_DEFAULT = { lifeG: CAR.gas.life, lifeE: CAR.ev.life, fuel: CAR.gas.fuelPer100, kwh: CAR.ev.kWhPerKm, grid: GRID.eu, batt: CAR.ev.batteryKg, battEF: CAR.ev.batteryEF, occG: 1, occE: 1 };

  /* =====================================================================
     Coffee model (activity data TS slide 26, factors labelled in COFFEE)
     ===================================================================== */
  function coffeeModel(o) {
    const c = COFFEE;
    const b = c.beanKg;
    const el = o.el;
    const cupsLife = o.cupsLife != null ? o.cupsLife : o.cupsPerDay * 365 * o.years;
    const L = [];
    const add = (key, label, cat, qty, unit, ef) => L.push({ key, label, cat, qty, unit, ef, val: qty * ef });
    add("beans", "Green coffee beans (" + (o.beanEF != null ? "custom" : o.bean) + ")", "roast", b, "kg", o.beanEF != null ? o.beanEF : c.efBean[o.bean]);
    add("heat", "Roasting heat, natural gas", "roast", c.roastHeat * b, "MJ", c.efHeat);
    add("roastEl", "Roasting electricity", "roast", c.roastEl * b, "kWh", el);
    add("machine", "Coffee machine (3 kg)", "maker", 1 / cupsLife, "unit", c.efMachine);
    if (o.cup === "paper") add("cup", "Paper cup (8 g)", "cup", c.cupKg, "kg", o.paperEF != null ? o.paperEF : c.efPaper);
    else add("cup", "Reusable mug: washing (0.01 kWh, illustr.)", "cup", 0.01, "kWh", el);
    if (o.capsule) add("capsule", "Aluminium capsule (2 g)", "capsule", c.capsuleKg, "kg", o.aluEF != null ? o.aluEF : c.efAlu);
    add("truck", "Truck, " + QM.fixed(o.truckKm) + " km", "transport", (o.truckKm * b) / 1000, "t·km", c.efLorry);
    add("ship", "Ship, " + QM.fixed(c.shipKm) + " km", "transport", (c.shipKm * b) / 1000, "t·km", c.efShip);
    add("water", "Tap water (0.1 L)", "water", c.cupL, "kg", c.efWater);
    add("hotEl", "Electricity, hot water", "useEl", c.hotWaterPerL * c.cupL, "kWh", el);
    add("standby", "Electricity, stand-by", "useEl", o.standby ? (o.standbyKWh != null ? o.standbyKWh : c.standby) : 0, "kWh", el);
    add("machineInc", "Coffee machine incinerated (as plastic)", "disposal", c.machineKg / cupsLife, "kg", c.efIncPlastic);
    if (o.cup === "paper") add("cupInc", "Paper cup incinerated", "disposal", c.cupKg, "kg", c.efIncPaper);
    if (o.capsule) add("capsLf", "Capsule landfilled", "disposal", c.capsuleKg, "kg", c.efLandfillAlu);
    if (o.recovery) {
      const E = (o.cup === "paper" ? c.cupKg * c.lhvPaper : 0) + (c.machineKg / cupsLife) * c.lhvPlastic; // MJ per cup
      add("recHeat", "Avoided heat (energy recovery)", "recovery", -E * c.etaHeat * (1 - c.etaEl), "MJ", c.efHeat);
      add("recEl", "Avoided electricity (energy recovery)", "recovery", -E * c.etaEl / 3.6, "kWh", el);
    }
    return { lines: L, total: sum(L.map((l) => l.val)), cupsLife };
  }
  const COFFEE_DEFAULT = { bean: "robusta", el: COFFEE.efDK, capsule: true, cup: "paper", standby: true, recovery: true, cupsPerDay: 4, years: 10, truckKm: COFFEE.truckKm };
  const COFFEE_CATS = [
    ["roast", "Roasted coffee", "tech"], ["maker", "Coffee maker", "hi"], ["cup", "Cup", "muted"], ["capsule", "Aluminium capsule", "ok"],
    ["transport", "Transportation", "formal"], ["water", "Use phase water", "lo"], ["useEl", "Use phase electricity", "warn"],
    ["disposal", "Disposal", "bad"], ["recovery", "Energy and heat recovery", "accent"],
  ];

  /* =====================================================================
     Lab 6: gasoline versus electric car
     ===================================================================== */
  function labCar(el) {
    const { controls, view } = QM.lab(el, {
      title: "Golf against Tesla, per pers-km, by life cycle stage",
      hint: "Defaults reproduce the video and slide 36: 0.312 and 0.15 kg CO<sub>2</sub>-eq per pers-km. Steel, battery, fuel and electricity are computed from the lecture's numbers; the rest of manufacturing, transport and disposal is one lumped block per car, read from slide 36's bars. Change one thing at a time.",
    });
    const gG = QM.group(controls, "Gasoline car (Golf)");
    const lifeG = QM.slider(gG, { label: "Lifetime", min: 50000, max: 400000, step: 5000, value: CAR.gas.life, fmt: (v) => QM.fixed(v) + " km" });
    const fuel = QM.slider(gG, { label: "Fuel consumption", min: 3, max: 12, step: 0.1, value: CAR.gas.fuelPer100, fmt: (v) => QM.fixed(v, 1) + " kg/100 km" });
    const occG = QM.slider(gG, { label: "Occupancy", min: 1, max: 4, step: 0.1, value: 1, fmt: (v) => QM.fixed(v, 1) + " pers" });
    const gE = QM.group(controls, "Electric car (Tesla)");
    const lifeE = QM.slider(gE, { label: "Lifetime", min: 50000, max: 400000, step: 5000, value: CAR.ev.life, fmt: (v) => QM.fixed(v) + " km" });
    const kwh = QM.slider(gE, { label: "Consumption", min: 10, max: 35, step: 0.5, value: 26, fmt: (v) => QM.fixed(v, 1) + " kWh/100 km" });
    const batt = QM.slider(gE, { label: "Battery size", min: 0, max: 900, step: 10, value: CAR.ev.batteryKg, fmt: (v) => QM.fixed(v) + " kg" });
    const battEF = QM.slider(gE, { label: "Battery footprint", min: 5, max: 25, step: 0.1, value: CAR.ev.batteryEF, fmt: (v) => QM.fixed(v, 2) + " kg CO<sub>2</sub>-eq/kg" });
    const mix = QM.seg(gE, { label: "Electricity mix", options: GRIDS.map((g) => [g[0], g[1]]), value: "eu" });
    const grid = QM.slider(gE, { label: "Electricity intensity", min: 0, max: 1.2, step: 0.005, value: GRID.eu, fmt: (v) => QM.fixed(v, 3) + " kg/kWh" });
    const occE = QM.slider(gE, { label: "Occupancy", min: 1, max: 4, step: 0.1, value: 1, fmt: (v) => QM.fixed(v, 1) + " pers" });
    const btn = QM.btnRow(controls);
    QM.button(btn, "Reset to the lecture", () => { lifeG.set(CAR.gas.life); fuel.set(CAR.gas.fuelPer100); occG.set(1); lifeE.set(CAR.ev.life); kwh.set(26); batt.set(CAR.ev.batteryKg); battEF.set(CAR.ev.batteryEF); mix.set("eu", true); grid.set(GRID.eu); occE.set(1); update(); });

    const stats = QM.stats(view, [{ key: "g", label: "Golf, kg CO<sub>2</sub>-eq/pers-km" }, { key: "e", label: "Tesla, kg CO<sub>2</sub>-eq/pers-km" }, { key: "r", label: "Tesla / Golf" }, { key: "life", label: "Per car over its life (t)" }]);
    const canvas = h("canvas", { class: "chart tall" });
    const leg = legendEl([["Steel", "formal"], ["Battery", "lo"], ["Other production, transport, disposal", "tech"], ["Petrol supply chain", "warn"], ["Petrol combustion", "hi"], ["Charging electricity", "accent"], ["Bikes: slide 36 totals", "ok"]]);
    const tableBox = h("div");
    const verdict = h("div", { class: "verdict" });
    view.append(canvas, leg, tableBox, verdict);
    let R = null;
    const params = () => ({ lifeG: lifeG.value, lifeE: lifeE.value, fuel: fuel.value, kwh: kwh.value / 100, grid: grid.value, batt: batt.value, battEF: battEF.value, occG: occG.value, occE: occE.value });
    const draw = QM.bars(canvas, () => ({
      bars: [
        { label: "Golf", parts: [{ value: R.g.steel, color: "formal" }, { value: R.g.other, color: "tech" }, { value: R.g.supply, color: "warn" }, { value: R.g.comb, color: "hi" }] },
        { label: "Tesla", parts: [{ value: R.e.battery, color: "lo" }, { value: R.e.other, color: "tech" }, { value: R.e.elec, color: "accent" }] },
        { label: "E-bike", value: BIKES.ebike, color: "ok" },
        { label: "Bike", value: BIKES.bike, color: "ok" },
      ],
      y: { label: "kg CO2-eq per pers-km", min: 0, fmt: (v) => QM.fixed(v, 3) },
    }));
    function update() {
      R = carModel(params());
      stats.set("g", QM.fixed(R.G, 3), R.G < R.E ? "good" : "");
      stats.set("e", QM.fixed(R.E, 3), R.E < R.G ? "good" : "bad");
      stats.set("r", QM.pct(R.E / R.G));
      stats.set("life", fmt(R.G * lifeG.value * occG.value / 1000, 3) + " / " + fmt(R.E * lifeE.value * occE.value / 1000, 3));
      const rows = [
        { cells: ["Golf", "Steel (1,040 kg &times; 2.2)", QM.fixed(R.g.steel, 4), QM.pct(R.g.steel / R.G)] },
        { cells: ["Golf", "Other production, transport, disposal (lumped)", QM.fixed(R.g.other, 4), QM.pct(R.g.other / R.G)] },
        { cells: ["Golf", "Petrol supply chain", QM.fixed(R.g.supply, 4), QM.pct(R.g.supply / R.G)] },
        { cells: ["Golf", "Petrol direct combustion", QM.fixed(R.g.comb, 4), QM.pct(R.g.comb / R.G)] },
        { cls: "on", cells: ["Golf", "<b>Total</b>", "<b>" + QM.fixed(R.G, 3) + "</b>", "100%"] },
        { cells: ["Tesla", "Battery (" + QM.fixed(batt.value) + " kg &times; " + QM.fixed(battEF.value, 2) + ")", QM.fixed(R.e.battery, 4), QM.pct(R.e.battery / R.E)] },
        { cells: ["Tesla", "Other production, transport, disposal (lumped)", QM.fixed(R.e.other, 4), QM.pct(R.e.other / R.E)] },
        { cells: ["Tesla", "Charging electricity (" + QM.fixed(kwh.value / 100, 3) + " kWh &times; " + QM.fixed(grid.value, 3) + ")", QM.fixed(R.e.elec, 4), QM.pct(R.e.elec / R.E)] },
        { cls: "on", cells: ["Tesla", "<b>Total</b>", "<b>" + QM.fixed(R.E, 3) + "</b>", "100%"] },
      ];
      tableBox.innerHTML = "";
      tableBox.append(tableEl(["Car", "Line", { t: "kg CO<sub>2</sub>-eq/pers-km", num: true }, { t: "Share", num: true }], rows));
      const isDefault = lifeG.value === CAR.gas.life && Math.abs(fuel.value - 6.2) < 1e-9 && occG.value === 1 && lifeE.value === CAR.ev.life && kwh.value === 26 && batt.value === 480 && Math.abs(battEF.value - 14.68) < 1e-9 && Math.abs(grid.value - GRID.eu) < 1e-9 && occE.value === 1;
      const better = R.E < R.G;
      verdict.className = "verdict " + (better ? "good" : "bad");
      verdict.innerHTML = (isDefault ? "<b>Lecture values:</b> Golf 0.312 (combustion 68%, supply chain 20%, steel 5%), Tesla 0.150 with the EU mix (use phase 57%, battery about 21%). " : "") +
        (better ? "The Tesla is <b>" + QM.pct(1 - R.E / R.G) + " lower</b> per pers-km. " : "The Tesla is <b>" + QM.pct(R.E / R.G - 1) + " higher</b> per pers-km: with this electricity the charging alone (" + QM.fixed(R.e.elec, 3) + ") rivals the Golf's petrol. ") +
        "Its largest line is " + (R.e.elec >= Math.max(R.e.battery, R.e.other) ? "charging electricity" : R.e.battery >= R.e.other ? "the battery" : "the rest of manufacturing") + " (" + QM.pct(Math.max(R.e.elec, R.e.battery, R.e.other) / R.E) + "); the Golf's is petrol combustion (" + QM.pct(R.g.comb / R.G) + "). " +
        "The e-bike (0.015) and the bike (0.007) of slide 36 stay far below both.";
      draw();
    }
    mix.onchange = () => { grid.set(GRID[mix.value]); update(); };
    grid.onchange = () => { const m = GRIDS.find((g) => Math.abs(g[2] - grid.value) < 1e-9); mix.set(m ? m[0] : "", true); update(); };
    [lifeG, fuel, occG, lifeE, kwh, batt, battEF, occE].forEach((s) => (s.onchange = update));
    update();
  }

  /* =====================================================================
     Lab 7: cumulative footprint and break-even distance
     ===================================================================== */
  function labBreakeven(el) {
    const { controls, view } = QM.lab(el, {
      title: "Cumulative footprint over the car's life, and the break-even distance",
      hint: "\"Slide 36 totals\" uses the fixed parts and energy of the car lab (5,400 and about 14,400 kg per car); \"Slide 37 lines\" uses the start values and slopes read off slide 37, drawn with an earlier version of the data. The annual distance only converts kilometres into years (illustrative).",
    });
    const mode = QM.seg(controls, { label: "Data", options: [["now", "Slide 36 totals"], ["s37", "Slide 37 lines"]], value: "now" });
    const mix = QM.seg(controls, { label: "Electricity for the electric car", options: [["eu", "EU mix"], ["wind", "Wind"], ["pv", "Photovoltaic"], ["coal", "Hard coal"]], value: "eu" });
    const batt = QM.slider(controls, { label: "Battery size (slide 36 mode)", min: 0, max: 900, step: 10, value: CAR.ev.batteryKg, fmt: (v) => QM.fixed(v) + " kg" });
    const perYear = QM.slider(controls, { label: "Distance per year (illustrative)", min: 5000, max: 40000, step: 1000, value: 15000, fmt: (v) => QM.fixed(v) + " km/yr" });
    const stats = QM.stats(view, [{ key: "d", label: "Break-even distance" }, { key: "y", label: "Break-even time" }, { key: "g", label: "Golf at 150,000 km" }, { key: "e", label: "Tesla at 225,000 km" }]);
    const c1 = h("canvas", { class: "chart" });
    const c2 = h("canvas", { class: "chart short" });
    const verdict = h("div", { class: "verdict" });
    view.append(h("div", { class: "panel-title", text: "Cumulative kg CO2-eq against distance (slide 37)" }), c1, h("div", { class: "panel-title", text: "kg CO2-eq per km against lifetime (slide 38)" }), c2, verdict);
    function lines() {
      if (mode.value === "s37") return { MG: SLIDE37.gas.M, uG: SLIDE37.gas.u, ME: SLIDE37.ev.M, uE: SLIDE37.ev.u[mix.value] };
      return { MG: GAS_FIXED, uG: CAR.gas.fuelPer100 / 100 * CAR.gas.fuelEF, ME: EV_OTHER + batt.value * CAR.ev.batteryEF, uE: CAR.ev.kWhPerKm * GRID[mix.value] };
    }
    function breakEven(L) { return L.uG > L.uE && L.ME > L.MG ? (L.ME - L.MG) / (L.uG - L.uE) : L.ME <= L.MG && L.uE <= L.uG ? 0 : Infinity; }
    const draw1 = QM.plot(c1, () => {
      const L = lines(), d = breakEven(L);
      const xs = [0, 350000];
      const dots = isFinite(d) && d > 0 && d <= 350000 ? [{ x: d, y: L.MG + L.uG * d, color: "bad", label: "break-even " + fmt(d, 2) + " km" }] : [];
      return {
        x: { min: 0, max: 350000, label: "distance over the car's life (km)", fmt: (v) => QM.fixed(v / 1000) + "k" }, y: { min: 0, label: "kg CO2-eq" }, legend: true,
        series: [{ points: xs.map((x) => [x, L.MG + L.uG * x]), color: "tech", label: "Gasoline" }, { points: xs.map((x) => [x, L.ME + L.uE * x]), color: "accent", label: "Electric" }],
        dots, marks: [{ x: 150000, label: "Golf life" }, { x: 225000, label: "Tesla life" }],
      };
    });
    const draw2 = QM.plot(c2, () => {
      const L = lines();
      const pts = (M, u) => { const a = []; for (let x = 10000; x <= 350000; x += 5000) a.push([x, M / x + u]); return a; };
      return {
        x: { min: 0, max: 350000, label: "lifetime (km)", fmt: (v) => QM.fixed(v / 1000) + "k" }, y: { min: 0, max: Math.max(1, (L.ME / 10000 + L.uE) * 0.6), label: "kg CO2-eq per km" }, legend: true,
        series: [{ points: pts(L.MG, L.uG), color: "tech", label: "Gasoline" }, { points: pts(L.ME, L.uE), color: "accent", label: "Electric" }],
      };
    });
    function update() {
      const L = lines(), d = breakEven(L);
      batt.input.disabled = mode.value === "s37";
      batt.wrap.style.opacity = mode.value === "s37" ? "0.5" : "";
      stats.set("d", isFinite(d) ? fmt(d, 2) + " km" : "never", isFinite(d) ? "good" : "bad");
      stats.set("y", isFinite(d) ? fmt(d / perYear.value, 2) + " years" : "never");
      stats.set("g", QM.fixed(L.MG / 150000 + L.uG, 3) + " /km");
      stats.set("e", QM.fixed(L.ME / 225000 + L.uE, 3) + " /km");
      const tx = (v, d) => QM.fixed(v, d).replace(/,/g, "{,}");
      const formula = "d^{*} = \\frac{M_E - M_G}{u_G - u_E} = \\frac{" + tx(L.ME) + " - " + tx(L.MG) + "}{" + tx(L.uG, 3) + " - " + tx(L.uE, 3) + "}";
      verdict.className = "verdict " + (isFinite(d) ? "good" : "bad");
      verdict.innerHTML = QM.tex(formula + (isFinite(d) ? " \\approx " + tx(d) + "\\ \\mathrm{km}" : ""), false) + ". " +
        (isFinite(d)
          ? "The electric car's extra fixed footprint of " + fmt(L.ME - L.MG, 3) + " kg is paid back after about " + fmt(d, 2) + " km, " + fmt(d / perYear.value, 2) + " years at " + QM.fixed(perYear.value) + " km per year, far below the 150,000 to 225,000 km lifetimes. " + (mode.value === "s37" ? "These are the lecture's \"about 30,000 km\" (EU mix) and \"15 or 20,000 km\" (wind)." : "With the current totals the break-even is later than on slide 37, but the conclusion is the same.")
          : "With hard coal electricity the electric car adds " + QM.fixed(L.uE, 3) + " kg per km, more than the Golf's " + QM.fixed(L.uG, 3) + ", and it also starts higher: the lines never cross.");
      draw1(); draw2();
    }
    [mode, mix].forEach((s) => (s.onchange = update));
    [batt, perYear].forEach((s) => (s.onchange = update));
    update();
  }

  /* =====================================================================
     Lab 8: contribution, sensitivity (tornado) and Monte Carlo
     ===================================================================== */
  const SENS = {
    gas: {
      label: "Golf (gasoline)", unit: "kg CO2-eq/pers-km",
      params: [
        ["steelEF", "Steel factor (2.2)", 2.2], ["gasOther", "Other production, transport, disposal", GAS_OTHER], ["lifeG", "Lifetime (150,000 km)", CAR.gas.life],
        ["fuel", "Fuel consumption (6.2 kg/100 km)", CAR.gas.fuelPer100], ["fuelEF", "Petrol factor (4.45)", CAR.gas.fuelEF],
      ],
      f: (p) => carModel(Object.assign({}, CAR_DEFAULT, p)).G,
    },
    ev: {
      label: "Tesla (EU mix)", unit: "kg CO2-eq/pers-km",
      params: [
        ["batt", "Battery size (480 kg)", CAR.ev.batteryKg], ["battEF", "Battery factor (14.68)", CAR.ev.batteryEF], ["evOther", "Other production, transport, disposal", EV_OTHER],
        ["lifeE", "Lifetime (225,000 km)", CAR.ev.life], ["kwh", "Consumption (0.26 kWh/km)", CAR.ev.kWhPerKm], ["grid", "Electricity intensity (0.33)", GRID.eu],
      ],
      f: (p) => carModel(Object.assign({}, CAR_DEFAULT, p)).E,
    },
    coffee: {
      label: "Cup of coffee (illustration)", unit: "kg CO2-eq/cup",
      params: [
        ["beanEF", "Bean factor (6, illustr.)", COFFEE.efBean.robusta], ["aluEF", "Aluminium factor (10, illustr.)", COFFEE.efAlu], ["truckKm", "Truck distance (3,500 km)", COFFEE.truckKm],
        ["el", "Electricity intensity (0.2, illustr.)", COFFEE.efDK], ["standbyKWh", "Stand-by (0.028 kWh/cup)", COFFEE.standby], ["cupsLife", "Cups per machine (14,600)", 14600], ["paperEF", "Paper factor (0.6, illustr.)", COFFEE.efPaper],
      ],
      f: (p) => coffeeModel(Object.assign({}, COFFEE_DEFAULT, p)).total,
    },
  };
  function labSensitivity(el) {
    const { controls, view } = QM.lab(el, {
      title: "Which parameter matters? Tornado diagram and Monte Carlo",
      hint: "Each bar varies one parameter by &plusmn; the chosen percentage while the others stay at their lecture values (one-at-a-time sensitivity). The Monte Carlo panel varies all of them at once, uniformly within &plusmn; the same percentage, 2,000 times. For the cars it also counts how often the Tesla beats the Golf.",
    });
    const sys = QM.seg(controls, { label: "System", options: Object.keys(SENS).map((k) => [k, SENS[k].label]), value: "ev" });
    const vary = QM.slider(controls, { label: "Variation of each parameter", min: 5, max: 50, step: 5, value: 20, fmt: (v) => "&plusmn;" + v + "%" });
    const seedBtn = QM.btnRow(controls);
    let seed = 7;
    QM.button(seedBtn, "New random draw", () => { seed++; update(); });
    const stats = QM.stats(view, [{ key: "base", label: "Base result" }, { key: "top", label: "Most sensitive" }, { key: "mc", label: "Monte Carlo 5% to 95%" }, { key: "p", label: "Tesla below Golf" }]);
    const tor = h("canvas", { class: "chart" });
    const tableBox = h("div");
    const hist = h("canvas", { class: "chart short" });
    const verdict = h("div", { class: "verdict" });
    view.append(h("div", { class: "panel-title", text: "Tornado: result when one parameter is low (left) or high (right)" }), tor, tableBox, h("div", { class: "panel-title", text: "Monte Carlo: distribution of the result" }), hist, verdict);
    let T = [], base = 0, bins = [];
    const drawTor = QM.canvas(tor, (ctx, w, hh) => {
      if (!T.length) return;
      const font = QM.css("--font") || "sans-serif";
      ctx.font = "12px " + font;
      const left = Math.min(240, w * 0.42), right = 16, top = 10, rowH = Math.max(18, (hh - top - 26) / T.length);
      const lo = Math.min(...T.map((t) => Math.min(t.lo, t.hi))), hi = Math.max(...T.map((t) => Math.max(t.lo, t.hi)));
      const span = Math.max(hi - lo, Math.abs(base) * 0.02, 1e-9);
      const x0 = lo - span * 0.08, x1 = hi + span * 0.08;
      const sx = (v) => left + ((v - x0) / (x1 - x0)) * (w - left - right);
      T.forEach((t, i) => {
        const y = top + i * rowH;
        ctx.fillStyle = QM.css("--ink-2"); ctx.textAlign = "right"; ctx.textBaseline = "middle";
        let lab = t.label; while (lab.length > 4 && ctx.measureText(lab).width > left - 10) lab = lab.slice(0, -2);
        if (lab !== t.label) lab = lab.slice(0, -1) + "…";
        ctx.fillText(lab, left - 8, y + rowH / 2);
        const a = Math.min(t.lo, t.hi), b = Math.max(t.lo, t.hi);
        ctx.fillStyle = QM.color("tech"); ctx.fillRect(sx(a), y + 3, Math.max(1, sx(base) - sx(a)), rowH - 6);
        ctx.fillStyle = QM.color("hi"); ctx.fillRect(sx(base), y + 3, Math.max(1, sx(b) - sx(base)), rowH - 6);
      });
      ctx.strokeStyle = QM.css("--ink"); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(sx(base), top - 4); ctx.lineTo(sx(base), top + T.length * rowH + 2); ctx.stroke();
      ctx.fillStyle = QM.css("--muted"); ctx.textAlign = "center"; ctx.textBaseline = "top";
      ctx.fillText(QM.fixed(x0, 4), sx(x0), top + T.length * rowH + 6); ctx.fillText(QM.fixed(base, 4), sx(base), top + T.length * rowH + 6); ctx.fillText(QM.fixed(x1, 4), sx(x1), top + T.length * rowH + 6);
    });
    const drawHist = QM.bars(hist, () => ({ bars: bins.map((b) => ({ label: QM.fixed(b.mid, 3), value: b.n, color: "accent" })), y: { label: "runs", min: 0 }, values: false }));
    function sample(model, rand, x) {
      const p = {};
      model.params.forEach(([k, , v]) => (p[k] = v * (1 + x * (2 * rand() - 1))));
      return p;
    }
    function update() {
      const m = SENS[sys.value], x = vary.value / 100;
      const p0 = {}; m.params.forEach(([k, , v]) => (p0[k] = v));
      base = m.f(p0);
      T = m.params.map(([k, label, v]) => {
        const lo = m.f(Object.assign({}, p0, { [k]: v * (1 - x) }));
        const hi = m.f(Object.assign({}, p0, { [k]: v * (1 + x) }));
        return { k, label, lo, hi, S: (hi - lo) / (2 * x * base) };
      }).sort((a, b) => Math.abs(b.hi - b.lo) - Math.abs(a.hi - a.lo));
      tableBox.innerHTML = "";
      tableBox.append(tableEl(["Parameter", { t: "Low", num: true }, { t: "High", num: true }, { t: "Elasticity $S_p$", num: true }], T.map((t) => ({ cells: [t.label, QM.fixed(t.lo, 4), QM.fixed(t.hi, 4), QM.fixed(t.S, 2)] }))));
      QM.math(tableBox);
      // Monte Carlo
      const rand = QM.rng(seed * 1009 + sys.value.length);
      const N = 2000, vals = [];
      let wins = 0;
      for (let i = 0; i < N; i++) {
        vals.push(m.f(sample(m, rand, x)));
        const pg = sample(SENS.gas, rand, x), pe = sample(SENS.ev, rand, x);
        if (SENS.ev.f(pe) < SENS.gas.f(pg)) wins++;
      }
      vals.sort((a, b) => a - b);
      const q = (f) => vals[Math.min(N - 1, Math.max(0, Math.round(f * (N - 1))))];
      const lo = vals[0], hi = vals[N - 1], nb = 16, wdt = (hi - lo) / nb || 1;
      bins = []; for (let b = 0; b < nb; b++) bins.push({ mid: lo + (b + 0.5) * wdt, n: 0 });
      vals.forEach((v) => { const b = Math.min(nb - 1, Math.floor((v - lo) / wdt)); bins[b].n++; });
      stats.set("base", QM.fixed(base, 4) + " " + m.unit.split(" ")[0]);
      stats.set("top", T[0].label.split(" (")[0], "hi");
      stats.set("mc", QM.fixed(q(0.05), 3) + " to " + QM.fixed(q(0.95), 3));
      stats.set("p", QM.pct(wins / N), wins / N > 0.95 ? "good" : wins / N > 0.5 ? "" : "bad");
      const t0 = T[0];
      verdict.className = "verdict";
      verdict.innerHTML = "For the " + m.label.toLowerCase() + ", <b>" + t0.label.split(" (")[0].toLowerCase() + "</b> moves the result most: elasticity " + QM.fixed(t0.S, 2) + ", so &plusmn;" + vary.value + "% changes the total by about &plusmn;" + QM.fixed(Math.abs(t0.S) * vary.value, 1) + "%. A factor that multiplies one line has an elasticity equal to that line's share; a lifetime has minus the share of the fixed part. " +
        "With all parameters uncertain by &plusmn;" + vary.value + "%, the Tesla (EU mix) beats the Golf in " + QM.pct(wins / N) + " of the runs: " + (wins / N > 0.95 ? "a robust conclusion." : "the conclusion depends on the assumptions.");
      drawTor(); drawHist();
    }
    sys.onchange = update;
    vary.onchange = update;
    update();
  }

  /* =====================================================================
     Lab 9: the cup of coffee
     ===================================================================== */
  function labCoffee(el) {
    const { controls, view } = QM.lab(el, {
      title: "Carbon footprint of a morning cup of coffee (illustration)",
      hint: "Activity data from the teaching session (11.5 g of beans, roasting, hot water, stand-by, 3,500 km truck and 4,500 km ship). The emission factors are slide values or <b>illustrative round values, not the course database</b>: use the tool's factors in the exercise. The six bars on the right recompute slide 31's scenarios with your other settings.",
    });
    const bean = QM.seg(controls, { label: "Beans", options: [["robusta", "Robusta (6, illustr.)"], ["arabica", "Arabica (3, illustr.)"]], value: "robusta" });
    const mix = QM.seg(controls, { label: "Electricity", options: COFFEE_GRIDS.map((g) => [g[0], g[1]]), value: "dk" });
    const pack = QM.seg(controls, { label: "Packaging", options: [["capsule", "Aluminium capsule"], ["none", "No capsule"]], value: "capsule" });
    const cup = QM.seg(controls, { label: "Cup", options: [["paper", "Paper cup"], ["mug", "Reusable mug"]], value: "paper" });
    const standby = QM.toggle(controls, { label: "Machine stand-by (0.028 kWh per cup)", value: true });
    const rec = QM.toggle(controls, { label: "Energy recovery when incinerating", value: true });
    const cpd = QM.slider(controls, { label: "Cups per day in the household", min: 1, max: 10, step: 1, value: 4, fmt: (v) => v + " cups" });
    const yrs = QM.slider(controls, { label: "Coffee machine lifetime", min: 1, max: 15, step: 1, value: 10, fmt: (v) => v + " years" });
    const truck = QM.slider(controls, { label: "Truck distance", min: 0, max: 8000, step: 100, value: COFFEE.truckKm, fmt: (v) => QM.fixed(v) + " km" });
    const stats = QM.stats(view, [{ key: "cup", label: "kg CO<sub>2</sub>-eq per cup" }, { key: "kg", label: "per kg of coffee" }, { key: "yr", label: "per year at 2 cups a day" }, { key: "top", label: "Largest line" }]);
    const canvas = h("canvas", { class: "chart tall" });
    const leg = legendEl(COFFEE_CATS.map((c) => [c[1], c[2]]));
    const tableBox = h("div");
    const verdict = h("div", { class: "verdict" });
    view.append(canvas, leg, tableBox, verdict);
    const opts = () => ({ bean: bean.value, el: COFFEE_GRIDS.find((g) => g[0] === mix.value)[2], capsule: pack.value === "capsule", cup: cup.value, standby: standby.value, recovery: rec.value, cupsPerDay: cpd.value, years: yrs.value, truckKm: truck.value });
    let bars = [];
    const draw = QM.bars(canvas, () => ({ bars, y: { label: "kg CO2-eq per cup", fmt: (v) => QM.fixed(v, 3) } }));
    function stack(res, label) {
      return { label, parts: COFFEE_CATS.map((c) => ({ value: sum(res.lines.filter((l) => l.cat === c[0]).map((l) => l.val)), color: c[2] })) };
    }
    function update() {
      const o = opts();
      const res = coffeeModel(o);
      const scen = [["dk", "Robusta DK"], ["coal", "Robusta coal"], ["eu", "Robusta EU"], ["pv", "Robusta PV"], ["wind", "Robusta wind"]].map(([g, lab]) => stack(coffeeModel(Object.assign({}, o, { bean: "robusta", el: COFFEE_GRIDS.find((x) => x[0] === g)[2] })), lab));
      scen.push(stack(coffeeModel(Object.assign({}, o, { bean: "arabica", el: GRID.wind })), "Arabica wind"));
      bars = [stack(res, "Your cup")].concat(scen);
      const top = res.lines.slice().sort((a, b) => b.val - a.val)[0];
      stats.set("cup", QM.fixed(res.total, 3), "hi");
      stats.set("kg", fmt(res.total / COFFEE.beanKg, 3));
      stats.set("yr", fmt(res.total * 730, 3) + " kg");
      stats.set("top", top.label.split(" (")[0] + " (" + QM.pct(top.val / res.total) + ")");
      tableBox.innerHTML = "";
      tableBox.append(tableEl(["Line", { t: "Quantity per cup", num: true }, { t: "Factor", num: true }, { t: "kg CO<sub>2</sub>-eq/cup", num: true }, { t: "Share", num: true }],
        res.lines.filter((l) => l.qty !== 0).map((l) => ({ cells: [l.label, (Math.abs(l.qty) < 0.01 ? QM.sci(l.qty, 3) : QM.fixed(l.qty, 3)) + " " + l.unit, fmt(l.ef, 3), QM.fixed(l.val, 5), QM.pct(l.val / res.total, 1)] }))
          .concat([{ cls: "on", cells: ["<b>Total</b>", "", "", "<b>" + QM.fixed(res.total, 4) + "</b>", "100%"] }])));
      const def = o.bean === "robusta" && o.capsule && o.cup === "paper" && o.standby && o.recovery && o.cupsPerDay === 4 && o.years === 10 && o.truckKm === 3500;
      const slideKey = o.bean === "arabica" ? (mix.value === "wind" ? "arabicaWind" : null) : mix.value;
      const ref = def || (o.bean === "arabica" && o.capsule && o.cup === "paper" && o.standby && o.recovery && o.cupsPerDay === 4 && o.years === 10 && o.truckKm === 3500) ? COFFEE_SLIDE31[slideKey] : null;
      verdict.className = "verdict";
      verdict.innerHTML = "Your cup: <b>" + QM.fixed(res.total, 3) + " kg CO<sub>2</sub>-eq</b>. " + (ref ? "Slide 31 shows about " + ref + " for this scenario, so the illustrative factors land close. " : "") +
        "The largest line is <b>" + top.label.toLowerCase() + "</b> (" + QM.pct(top.val / res.total) + "). " +
        (o.capsule ? "The aluminium capsule alone is " + QM.pct(res.lines.find((l) => l.key === "capsule").val / res.total) + ". " : "Without the capsule, the beans dominate even more. ") +
        "Heating the water and the stand-by together are " + QM.pct(sum(res.lines.filter((l) => l.cat === "useEl").map((l) => l.val)) / res.total) + " with this electricity: the usual first guess, \"boiling the water\", is not the hotspot. The machine is shared by " + QM.fixed(res.cupsLife) + " cups.";
      draw();
    }
    [bean, mix, pack, cup, standby, rec, cpd, yrs, truck].forEach((c) => (c.onchange = update));
    update();
  }

  QM.boot("carbon-footprint", {
    "indicator-chain": labIndicatorChain,
    "gwp-converter": labGwpConverter,
    "gwp-horizon": labGwpHorizon,
    inventory: labInventory,
    "fu-converter": labFuConverter,
    car: labCar,
    breakeven: labBreakeven,
    sensitivity: labSensitivity,
    coffee: labCoffee,
  }, QUIZ);
})();
