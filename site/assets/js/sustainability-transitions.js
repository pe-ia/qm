/* Week 12, Sustainability transitions: the quiz bank and the interactive labs of this page.
   Data used by the labs comes from the course material (the source is cited next to each constant). */
(function () {
  "use strict";
  const h = QM.h;
  const fmt = QM.fmt;

  /* =====================================================================
     Data from the course material
     ===================================================================== */

  /* FISHERY-MODEL-BEGIN (this block has no DOM code; dev/tmp/sustainability-transitions/test-fishery.mjs
     loads it and compares every scenario with section 9 of the exercise guide) */

  // Coastal fishery social-ecological system model.
  // Source: W12_TeachingSession_Fishery_SES_Model_sustainability_transition.InsightMaker (every equation below is
  // the Equation / FlowRate attribute of the primitive of the same name) and the exercise guide, section 5.
  // Settings in the file: TimeStart 0, TimeLength 100, TimeStep 0.25, SolutionAlgorithm RK4, all stocks NonNegative.
  // One difference between file and guide: Tourism Potential is 1000 in the file and 3000 in the guide (section 5.3).
  // The guide's reference results (section 9) are reproduced with 3000, not with 1000, so 3000 is the default here.
  const FISH_DEF = {
    recovery: 0.1,        // Recovery Rate *
    damage: 0.0005,       // Damage per Tonne *
    pristine: 1000,       // Pristine Capacity
    growth: 0.4,          // Growth Rate *
    catchability: 0.01,   // Catchability
    protectedFrac: 0,     // Protected Fraction *
    evasion: 0.6,         // Evasion Propensity *
    enforcement: 0.3,     // Enforcement *
    basePrice: 100,       // Base Price
    refStock: 800,        // Reference Stock
    elasticity: 0.5,      // Price Elasticity *
    shock: 0,             // Price Shock: 1 means Step(20, 100)
    costPerBoat: 400,     // Cost per Boat
    reinvest: 0.5,        // Reinvestment Fraction *
    boatPrice: 1000,      // Boat Price
    boatLife: 15,         // Boat Lifetime
    buyback: 0,           // Buyback: 1 means Pulse(30, 5, 1)
    innovation: 0.03,     // Innovation Rate *
    policyOn: 0,          // Policy On *
    delay: 3,             // Perception Delay *
    target: 500,          // Target Stock
    sensitivity: 2,       // Policy Sensitivity *
    threshold: 40,        // Political Threshold *
    tourism: 3000,        // Tourism Potential * (guide value; the file ships with 1000)
    consWeight: 0.5,      // Conservation Weight *
  };
  const FISH_INIT = [1, 800, 10, 1]; // Habitat Quality, Fish, Boats, Technology (guide section 5.1)
  const FISH_DT = 0.25, FISH_STEPS = 400;

  // All converters ("variables") at one moment. s = [habitat, fish, boats, technology, perceived stock].
  function fishAux(p, s, t) {
    const hab = s[0], fish = s[1], boats = s[2], tech = s[3], perceived = s[4];
    const capacity = p.pristine * hab;
    const potential = boats * p.catchability * tech * fish * (1 - p.protectedFrac);
    const shock = p.shock && t >= 20 ? 100 : 0;                        // Step(20, 100)
    const price = p.basePrice * Math.pow(p.refStock / Math.max(fish, 50), p.elasticity) + shock;
    const pressure = Math.max(0, (p.target - perceived) / p.target);
    const lobbying = Math.min(0.9, (boats / p.threshold) * 0.5);
    const tourismRev = p.tourism * hab * hab;
    const tourismShare = tourismRev / (tourismRev + price * potential + 1);
    const restriction = p.policyOn * Math.min(0.9, (pressure * p.sensitivity + tourismShare * p.consWeight) * (1 - lobbying));
    const legal = potential * (1 - restriction);
    const illegal = potential * restriction * p.evasion * (1 - p.enforcement);
    const harvest = Math.max(0, legal + illegal);
    const profit = (price * harvest) / Math.max(boats, 0.1) - p.costPerBoat;
    // Pulse(30, 5, 1): 5 boats a year during year 30. The end point is included (30 <= t <= 31): with the end
    // excluded the buyback run ends at 154.8 t and 23.2 boats, with it included at the guide's 154.9 t and 23.1.
    const buyback = p.buyback && t >= 30 && t <= 31 ? 5 : 0;
    return { capacity, potential, price, pressure, lobbying, tourismRev, tourismShare, restriction, legal, illegal, harvest, profit, buyback };
  }

  // Net flows. Smooth([Fish], delay) is first-order exponential smoothing: d(perceived)/dt = (fish - perceived) / delay,
  // starting at the initial fish stock.
  function fishDeriv(p, s, t) {
    const a = fishAux(p, s, t);
    const hab = s[0], fish = s[1], boats = s[2], tech = s[3], perceived = s[4];
    return [
      Math.max(0, p.recovery * (1 - hab)) - Math.max(0, a.harvest * p.damage * hab),
      p.growth * fish * (1 - fish / a.capacity) - a.harvest,
      Math.max(0, (Math.max(0, a.profit) * boats * p.reinvest) / p.boatPrice) - Math.max(0, boats / p.boatLife + a.buyback),
      Math.max(0, p.innovation * tech * Math.min(1, Math.max(0, a.profit) / p.costPerBoat)),
      (fish - perceived) / p.delay,
    ];
  }

  // Fourth-order Runge-Kutta with a 0.25 year step over 100 years. Returns the 401 saved rows and the summary
  // numbers of the guide's table. Cumulative catch is the sum of Harvest over all 401 saved rows times 0.25:
  // that is the convention that reproduces the guide's column (a trapezoid integral gives about 0.2% less).
  function fishRun(over) {
    const p = Object.assign({}, FISH_DEF, over || {});
    let s = FISH_INIT.concat([FISH_INIT[1]]);
    const rows = [];
    let cum = 0, cumIllegal = 0, minFish = Infinity;
    const add = (x, k, f) => x.map((v, j) => v + k[j] * f);
    for (let i = 0; i <= FISH_STEPS; i++) {
      const t = i * FISH_DT;
      const a = fishAux(p, s, t);
      rows.push(Object.assign({ t, hab: s[0], fish: s[1], boats: s[2], tech: s[3], perceived: s[4] }, a));
      minFish = Math.min(minFish, s[1]);
      cum += a.harvest * FISH_DT;
      cumIllegal += a.illegal * FISH_DT;
      if (i === FISH_STEPS) break;
      const k1 = fishDeriv(p, s, t);
      const k2 = fishDeriv(p, add(s, k1, FISH_DT / 2), t + FISH_DT / 2);
      const k3 = fishDeriv(p, add(s, k2, FISH_DT / 2), t + FISH_DT / 2);
      const k4 = fishDeriv(p, add(s, k3, FISH_DT), t + FISH_DT);
      s = s.map((v, j) => {
        const nv = v + (FISH_DT / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]);
        return j < 4 ? Math.max(0, nv) : nv; // the four stocks are NonNegative in the file
      });
    }
    const last = rows[FISH_STEPS];
    return { p, rows, fish100: last.fish, minFish, boats100: last.boats, cum, illegalShare: cum > 0 ? cumIllegal / cum : 0 };
  }

  // The scenarios of the guide (sections 6 to 8) and its reference results (section 9):
  // ref = [fish at year 100 (t), minimum fish (t), boats at year 100, cumulative catch (t), illegal share (%)].
  const FISH_SCEN = [
    { id: "S1", name: "Open-access baseline", set: {}, ref: [36.3, 34.9, 12.2, 4525, 0] },
    { id: "S2", name: "Reactive quotas", set: { policyOn: 1 }, ref: [155.6, 155.6, 22.6, 7201, 41] },
    { id: "S3a", name: "Quotas, 1-year delay", set: { policyOn: 1, delay: 1 }, ref: [166.4, 166.4, 23.1, 7262, 43] },
    { id: "S3b", name: "Quotas, 8-year delay", set: { policyOn: 1, delay: 8 }, ref: [96.3, 63.5, 17.0, 6707, 34] },
    { id: "S4a", name: "MPA 25%, open access", set: { protectedFrac: 0.25 }, ref: [68.6, 68.6, 17.3, 5759, 0] },
    { id: "S4b", name: "MPA 25% + quotas", set: { protectedFrac: 0.25, policyOn: 1 }, ref: [226.9, 226.9, 22.9, 7261, 27] },
    { id: "S5", name: "Buyback in year 30", set: { policyOn: 1, buyback: 1 }, ref: [154.9, 154.9, 23.1, 7146, 42] },
    { id: "S6a", name: "No technology growth", set: { innovation: 0 }, ref: [355.5, 317.2, 20.6, 7666, 0] },
    { id: "S6b", name: "Fast technology growth", set: { innovation: 0.06 }, ref: [0.9, 0.6, 5.4, 2673, 0] },
    { id: "S7", name: "Tourism diversification", set: { policyOn: 1, tourism: 10000 }, ref: [150.6, 150.6, 23.1, 7259, 44] },
    { id: "S8", name: "Combined package", set: { policyOn: 1, protectedFrac: 0.25, enforcement: 0.7, innovation: 0 }, ref: [920.6, 708.6, 1.6, 2816, 4] },
    { id: "S9", name: "Quotas, strong lobbying", set: { policyOn: 1, threshold: 20 }, ref: [18.0, 7.8, 15.9, 5924, 20] },
    { id: "S10", name: "Price shock in year 20", set: { shock: 1 }, ref: [27.4, 25.8, 12.0, 3654, 0] },
    { id: "S11a", name: "No scarcity pricing", set: { elasticity: 0 }, ref: [189.0, 189.0, 11.2, 7402, 0] },
    { id: "S11b", name: "Strong scarcity pricing", set: { elasticity: 1 }, ref: [0.0, 0.0, 19.7, 1814, 0] },
    { id: "S12a", name: "Strict quotas, weak enforcement", set: { policyOn: 1, sensitivity: 4, enforcement: 0.2 }, ref: [130.6, 130.6, 22.0, 7255, 59] },
    { id: "S12b", name: "Moderate quotas, strong enforcement", set: { policyOn: 1, sensitivity: 1, enforcement: 0.8 }, ref: [121.4, 121.4, 23.7, 6854, 6] },
    { id: "core", name: "Core model only (new loops off)", set: { elasticity: 0, innovation: 0, enforcement: 1, tourism: 0 }, ref: [533.3, 469.1, 11.9, 6696, 0] },
  ];
  /* FISHERY-MODEL-END */

  // The nine feedback loops of the guide (section 4, table under Figure 1). Each link is [from, to, sign].
  const LOOPS = [
    { id: "B1", name: "Depletion", kind: "B", links: [["Catch", "Fish stock", -1], ["Fish stock", "Catch", 1]], means: "Fishing draws down the stock, lowering catch per boat." },
    { id: "B2", name: "Habitat damage", kind: "B", links: [["Catch", "Habitat", -1], ["Habitat", "Fish stock", 1], ["Fish stock", "Catch", 1]], means: "Fishing gear degrades habitat, lowering carrying capacity." },
    { id: "B3", name: "Quota response", kind: "B", links: [["Fish stock", "Quotas", -1], ["Quotas", "Catch", -1], ["Catch", "Fish stock", -1]], means: "Managers tighten quotas as the stock falls." },
    { id: "R1", name: "Fleet growth", kind: "R", links: [["Catch", "Profits", 1], ["Profits", "Fleet", 1], ["Fleet", "Catch", 1]], means: "Profits are reinvested in boats, raising catch." },
    { id: "R2", name: "Political capture", kind: "R", links: [["Fleet", "Lobbying", 1], ["Lobbying", "Quotas", -1], ["Quotas", "Catch", -1], ["Catch", "Profits", 1], ["Profits", "Fleet", 1]], means: "A larger fleet lobbies successfully against regulation." },
    { id: "R3", name: "Scarcity price trap", kind: "R", links: [["Fish stock", "Price", -1], ["Price", "Profits", 1], ["Profits", "Fleet", 1], ["Fleet", "Catch", 1], ["Catch", "Fish stock", -1]], means: "Scarcity raises prices, keeping fishing profitable as the stock declines." },
    { id: "R4", name: "Technology race", kind: "R", links: [["Profits", "Technology", 1], ["Technology", "Catch", 1], ["Catch", "Profits", 1]], means: "Better gear keeps catch high and masks depletion." },
    { id: "R5", name: "Evasion", kind: "R", links: [["Fish stock", "Quotas", -1], ["Quotas", "Illegal fishing", 1], ["Illegal fishing", "Catch", 1], ["Catch", "Fish stock", -1]], means: "Restrictions without enforcement push effort into illegal fishing." },
    { id: "R6", name: "Conservation economy", kind: "R", links: [["Habitat", "Tourism", 1], ["Tourism", "Quotas", 1], ["Quotas", "Catch", -1], ["Catch", "Habitat", -1]], means: "Healthy habitat grows tourism, which builds support for protection." },
  ];

  // Coffee model documentation, Table 27 (middle warming, 2041 to 2050 average): environmental, economic and social
  // index of the five strategies, and the documentation's overall index (the geometric mean of the three).
  const COFFEE = [
    { name: "1 Business as usual", short: "BAU", env: 0.49, eco: 0.43, soc: 0.72, overall: 0.53, cup: 0.279 },
    { name: "2 Regenerative agroforestry", short: "Regen.", env: 0.73, eco: 0.57, soc: 0.77, overall: 0.68, cup: 0.249 },
    { name: "3 Fair and direct trade", short: "Fair", env: 0.53, eco: 0.82, soc: 0.84, overall: 0.72, cup: 0.266 },
    { name: "4 Low-carbon home brewing", short: "Home", env: 0.61, eco: 0.40, soc: 0.72, overall: 0.56, cup: 0.108 },
    { name: "5 Whole-chain transformation", short: "Whole", env: 0.87, eco: 0.82, soc: 0.86, overall: 0.85, cup: 0.082 },
  ];

  // LCSA wheel as printed on slide 14 of the lecture deck (slide 13 of the interpretation deck): the single
  // criteria results in percent, null = N.D. (no data, neglected in the calculation).
  const WHEEL = {
    env: { label: "LCA (environmental)", printed: 20, vals: [-6, -24, -35, 83, 100] },
    soc: { label: "SLCA (social)", printed: -14, vals: [-37, 49, -97, -81, 96] },
    eco: { label: "LCC (economic)", printed: -4, vals: [-64, null, 63, -41, 25] },
  };

  /* =====================================================================
     Quiz bank: one entry per data-quiz block. Every option is [html, correct, why].
     ===================================================================== */
  const QUIZ = {
    "interpretation": [
      { q: "According to the lecture, which three things must you evaluate before you draw conclusions from a sustainability assessment?", options: [
        ["Your assumptions, the main uncertainties and the completeness of the study", true, "These are the three bullet points of the slide \"How to interpret the results\" and the first take-away of both decks: evaluate assumptions, uncertainty and completeness."],
        ["The price, the brand and the ecolabel of the product", false, "Those are things a consumer looks at. Interpretation is about how far the results of your own study can be trusted."],
        ["The number of indicators, the number of alternatives and the software used", false, "None of these says whether the result is robust. The slide asks about assumptions, uncertain data and omissions."],
        ["Only the total score, because the detailed results were already checked when they were calculated", false, "A total hides the assumptions and gaps behind it. Interpretation is a separate step that looks back at the whole study."],
      ] },
      { q: "In the interpretation flowchart (Hauschild et al. 2018) a data point is <b>influential</b>, its uncertainty is <b>high</b>, and its accuracy or representativeness <b>can</b> be improved. What does the chart tell you to do?", options: [
        ["Collect or refine the data further, then run the inventory and impact assessment again", true, "The \"Yes\" branch of \"Can accuracy or representativeness be improved?\" leads to \"Collect/refine data further\", which feeds back into the study."],
        ["Give it no extra focus", false, "\"No extra focus\" is the exit for data that is not influential or not very uncertain. This data point is both."],
        ["Revise the goal of the study", false, "The goal is revised only when the data cannot be improved and the precision does not meet the requirements."],
        ["Formulate the limitation in the conclusions and stop", false, "That is the end point once the precision meets the requirements. Here the data can still be improved, so you improve it first."],
      ] },
      { q: "You have two uncertain inputs. Input A contributes 2% of the total result and is uncertain by $\\pm 50\\%$. Input B contributes 40% of the result and is uncertain by $\\pm 30\\%$. Roughly how much can each move the total, and which deserves your attention?", options: [
        ["A about $\\pm 1\\%$, B about $\\pm 12\\%$: work on B", true, "$0.02 \\times 50\\% = 1\\%$ and $0.40 \\times 30\\% = 12\\%$. The flowchart asks first whether the data is influential and then whether it is uncertain: B is both."],
        ["A about $\\pm 50\\%$, B about $\\pm 30\\%$: work on A", false, "Those are the uncertainties of the inputs themselves. Their effect on the total is scaled by how much each input contributes."],
        ["A about $\\pm 25\\%$, B about $\\pm 0.75\\%$: work on A", false, "That divides instead of multiplying. Contribution times relative uncertainty gives 1% for A and 12% for B."],
        ["Both about the same, so it does not matter", false, "1% against 12% is a factor of twelve. Influence matters as much as uncertainty."],
      ] },
      { q: "In the course's Quantitative Sustainability framework matrix, which impact area holds \"Interpretation\" and \"System dynamics\"?", options: [
        ["Transition", true, "The last row of the matrix is \"Transition\", measured by interpretation and system dynamics. It sits across all life cycle stages, after the resource, environment, economic and social rows."],
        ["Environment", false, "The environment row holds climate change and carbon footprint, and absolute boundaries."],
        ["Economic", false, "The economic row holds life cycle costs."],
        ["Resources", false, "The resources row holds the use of biotic and abiotic resources and circular economy indicators."],
      ] },
      { q: "Your study left out the disposal stage. What does the \"completeness\" check ask of you?", options: [
        ["State which part was left out, judge its potential influence on the result, and argue reasonably for the omission", true, "The slide asks: which parts of the life cycle did you not include, with what potential influence, and can you reasonably argue for the omissions?"],
        ["Nothing, as long as the same stage is left out for every alternative", false, "Even then the omission can change the ranking if the alternatives differ at disposal. It must be named and argued."],
        ["Delete the other stages too, so that the system boundary is consistent", false, "Completeness asks you to cover more or to justify gaps, not to remove what you have."],
        ["Multiply the result by 4/3 to make up for the missing stage", false, "There is no basis for assuming the missing stage equals the average of the others."],
      ] },
    ],

    "mcda": [
      { q: "The lecture's table calls SAW, AHP, TOPSIS and weighting methods \"compensatory (weak sustainability)\". What does compensatory mean?", options: [
        ["A poor score on one criterion can be made up for by a good score on another", true, "In a weighted sum a low social score can be offset by a high economic score. That is the weak sustainability view: the dimensions are substitutable."],
        ["Every criterion must pass a minimum before an alternative can be ranked", false, "That is a non-compensatory rule, which the table calls potentially strong sustainability."],
        ["The decision maker is paid for the time spent on the analysis", false, "Compensation here is between criteria, not money for people."],
        ["The method needs no weights", false, "Compensatory methods usually need weights. The weights set the exchange rate between criteria."],
      ] },
      { q: "Alternative A scores (environment, economy, social) $= (0.9,\\ 0.2,\\ 0.7)$ and alternative B scores $(0.6,\\ 0.6,\\ 0.6)$, on scales where 1 is best. With weights $0.5,\\ 0.3,\\ 0.2$, what are the weighted sums, and which alternative wins under a rule that looks at the <b>worst</b> dimension instead?", options: [
        ["A $= 0.65$, B $= 0.60$, so A wins the weighted sum; under the worst-dimension rule B wins ($0.6$ against $0.2$)", true, "$0.5 \\times 0.9 + 0.3 \\times 0.2 + 0.2 \\times 0.7 = 0.65$ and B $= 0.60$. The weighted sum lets A's strong environment score pay for its weak economy; the minimum rule does not."],
        ["A $= 0.60$, B $= 0.60$: a tie under both rules", false, "A's unweighted mean is 0.60, but the question gives weights. With them A reaches 0.65."],
        ["A $= 1.8$, B $= 1.8$: a tie", false, "That adds the scores without weights. Weights that sum to one give 0.65 and 0.60."],
        ["A $= 0.65$, B $= 0.60$, and A also wins under the worst-dimension rule", false, "A's worst dimension is 0.2 and B's is 0.6, so B wins when no compensation is allowed."],
      ] },
      { q: "In the lecture's pie chart of MCDA methods used in sustainability studies, AHP has 44% and TOPSIS 13%. Out of 250 studies, about how many used one of these two?", options: [
        ["About 143", true, "$44\\% + 13\\% = 57\\%$, and $0.57 \\times 250 = 142.5$. AHP alone accounts for 110 of them."],
        ["About 110", false, "That is AHP alone ($0.44 \\times 250$). TOPSIS adds another 13%."],
        ["About 57", false, "57 is the percentage, not the number of studies out of 250."],
        ["About 14", false, "That would be $0.44 \\times 0.13 \\times 250$, the product of the shares. Shares of different methods add."],
      ] },
      { q: "The coffee model of the teaching session scores business as usual $0.49$ (environment), $0.43$ (economy) and $0.72$ (social) and combines them with a <b>geometric mean</b>. What is the overall index?", options: [
        ["$0.53$", true, "$(0.49 \\times 0.43 \\times 0.72)^{1/3} = 0.1517^{1/3} = 0.533$. The documentation reports 0.53."],
        ["$0.55$", false, "That is the arithmetic mean, $(0.49 + 0.43 + 0.72)/3 = 0.547$. The geometric mean is lower because it punishes the weak pillar."],
        ["$0.15$", false, "That is the product of the three scores. The geometric mean takes the cube root of it."],
        ["$0.43$", false, "That is the minimum, the fully non-compensatory rule. The geometric mean is only partly compensatory."],
      ] },
      { q: "Which pair of statements matches the lecture's take-aways about decision support?", options: [
        ["MCDA methods have strengths in guidance; visualisations have strengths in providing overview", true, "Both decks end with exactly this pair, and the interpretation deck adds that trade-offs are inherent."],
        ["MCDA methods give overview; visualisations give the final decision", false, "It is the other way round: a visualisation shows everything at once, an MCDA method leads to a ranking."],
        ["MCDA removes the trade-offs, so no value judgement is needed", false, "The weights are value judgements. The deck says trade-offs are inherent."],
        ["Visualisations and MCDA are alternatives, and a study must pick one", false, "They do different jobs and can be combined. The choice depends on the data and on the goal and scope."],
      ] },
    ],

    "visualisations": [
      { q: "Which visualisation does the interpretation deck single out as fulfilling <b>all</b> the comparison criteria?", options: [
        ["The LCSA wheel", true, "Slide 13 of the interpretation deck is titled \"LCSA wheel fulfils all comparison criteria\"."],
        ["The three-sided triangle", false, "The deck says the triangle still requires aggregation within each dimension, so the single indicators are not visible."],
        ["The Nordic Swan ecolabel", false, "An ecolabel is visual decision support for consumers. It shows a pass, not the indicators."],
        ["The pie chart of MCDA methods", false, "That chart shows how often each method is used, not the results of an assessment."],
      ] },
      { q: "LCSA wheel, single criteria result. A criterion where <b>higher is better</b> (say, jobs created) has the value 120 for your alternative. The reference value (the mean over all alternatives) is 100. What is the single criteria result?", options: [
        ["$+20\\%$", true, "$(120 - 100)/100 = +0.20$. Positive means better than the reference value."],
        ["$-20\\%$", false, "That would be the result for a criterion where lower is better (such as emissions). The $\\pm$ in the formula is set by the direction of the criterion."],
        ["$+17\\%$", false, "That divides by the criterion value, $20/120$. The formula divides by the reference value."],
        ["$+120\\%$", false, "That is the value itself read as a percentage. The result is the relative difference from the reference."],
      ] },
      { q: "The economic part of the slide's LCSA wheel shows the single results $-64\\%$, N.D., $+63\\%$, $-41\\%$ and $+25\\%$. What is the LCC dimension result?", options: [
        ["About $-4\\%$", true, "N.D. criteria are neglected: $(-64 + 63 - 41 + 25)/4 = -17/4 = -4.25\\%$, printed as $-4\\%$."],
        ["About $-3\\%$", false, "That divides by five, counting the N.D. criterion as zero. The wheel leaves criteria without data out of the calculation."],
        ["$-17\\%$", false, "That is the sum of the four available results. The dimension result is their mean."],
        ["$+48\\%$", false, "That averages the absolute values. Signs matter: two criteria are well below the reference."],
      ] },
      { q: "With the dimension results printed on the slide, $+20\\%$ (LCA), $-14\\%$ (SLCA) and $-4\\%$ (LCC), what is the overall LCSA result?", options: [
        ["About $+1\\%$", true, "$(20 - 14 - 4)/3 = 0.67\\%$, printed as $+1\\%$. Each dimension counts equally, however many criteria it has."],
        ["$+2\\%$", false, "That is the sum of the three. The LCSA result divides by the number of dimensions."],
        ["$+20\\%$", false, "That takes the best dimension only. The wheel averages the three."],
        ["$-14\\%$", false, "That takes the worst dimension only, a non-compensatory rule. The wheel's formula is a plain mean."],
      ] },
      { q: "What does the deck say is the limitation of the three-sided triangle?", options: [
        ["It still requires aggregation within each dimension", true, "Each corner is one number per dimension, so the environmental, economic and social indicators must each be combined first."],
        ["It cannot show more than one alternative", false, "The slide's triangle draws several alternatives as nested triangles."],
        ["It has no scale", false, "The slide's axes run from 0 at the centre to 4 at the corners."],
        ["It can only be used for economic indicators", false, "It has one axis for each of the three dimensions."],
      ] },
      { q: "An ecolabel and an environmental product declaration (EPD) both support decisions. How does the deck distinguish them?", options: [
        ["Ecolabels provide visual decision support; EPDs provide more in-depth information", true, "That is the slide title. The label is a quick signal; the EPD is a table of impact results per life cycle stage."],
        ["Ecolabels are quantitative tables; EPDs are logos", false, "It is the reverse: the Nordic Swan and EU Ecolabel are logos, the EPD on the slide is a table of results."],
        ["Ecolabels cover the economy; EPDs cover social impacts", false, "Both on the slide concern environmental performance."],
        ["They are the same thing under two names", false, "A label condenses to pass or fail; a declaration reports the numbers behind it."],
      ] },
    ],

    "transition": [
      { q: "How does the lecture define a sustainability transition?", options: [
        ["Systemic interventions to sustain acceptable outcomes on the three dimensions of sustainability, or to change a system that is currently in an unacceptable state", true, "This is the slide \"What does sustainability transition mean?\", shown in both the lecture deck and the teaching session."],
        ["Replacing every fossil technology with a renewable one", false, "That is one possible intervention in one kind of system. The definition is about the state of the whole system."],
        ["A change of one indicator from red to green", false, "A transition is systemic: it concerns the system's state, not a single indicator."],
        ["A period in which sustainability is not measured", false, "The module is about quantifying and steering the transition."],
      ] },
      { q: "To which scales does the lecture say the idea applies?", options: [
        ["Manufacturing systems, resource exploitation systems and socioecological systems", true, "The slide lists exactly these three under \"Applies to all scales\"."],
        ["Only global systems such as the climate", false, "The slide starts at the scale of a manufacturing system."],
        ["Only ecosystems, because companies are not systems", false, "The deck's first system picture is a supply chain with suppliers, production, distribution and recycling."],
        ["Only products, through their life cycle", false, "Life cycles describe products. The transition idea is applied to systems at every scale."],
      ] },
      { q: "In the Discovery Bay (Jamaica) figure, what moved the reef from the coral-dominated to the algae-dominated state?", options: [
        ["Overfishing and disease reduced the herbivores; when a hurricane killed much of the coral, algae took over and now prevent coral recovery", true, "The figure's caption says this. The pressures listed at the tipping point are overfishing, nutrient runoff, sedimentation, disease outbreak and hurricanes."],
        ["A single oil spill", false, "The figure lists several slow and fast pressures, and no oil spill."],
        ["Too many herbivorous fish ate the coral", false, "Herbivores graze the algae and keep space clear for coral. Losing them was the problem."],
        ["Tourists removed the coral", false, "Tourism is not among the pressures on that figure."],
      ] },
      { q: "Which four components make up the wildlife tourism socioecological system drawn in the lecture (Mancini and Lusseau 2020)?", options: [
        ["Tourists, tour operators, wildlife and governance", true, "The four hexagons, linked by bookings and profits, satisfaction, disturbance, monitoring, enforcement and protection."],
        ["Suppliers, production, distribution and customers", false, "That is the manufacturing system picture (Pahlevan et al. 2021) on the slide before."],
        ["Fish, boats, technology and habitat", false, "Those are the four stocks of the coastal fishery model in the teaching session."],
        ["Environment, economy, society and culture", false, "Those are dimensions of sustainability, not the components of the diagram."],
      ] },
      { q: "The lecture's summary says systemic changes to improve sustainability are \"possible but contextual\". What does contextual mean here?", options: [
        ["The same change will not necessarily give the same systemic outcome in another system", true, "The summary slide says so in brackets, and the discontinuity slide makes the same point: even two coral reefs need not respond alike."],
        ["The change only works if it is explained in context to the public", false, "Communication matters, but the slide's point is about system structure and parameter values."],
        ["The change must be decided by the local context, not by science", false, "The point is that the science must be applied to each system, not that it does not apply."],
        ["Systemic change is impossible in most contexts", false, "The slide says it is possible."],
      ] },
    ],

    "hysteresis": [
      { q: "What is hysteresis?", options: [
        ["The dependence of a system's state on its history", true, "The slide's definition. Between the two tipping points the same conditions support two states, and the system is in the one it came from."],
        ["A very fast change of state", false, "Speed is not the point. A system can shift fast with or without hysteresis."],
        ["Random fluctuation around an equilibrium", false, "That is noise. Hysteresis is deterministic: it follows from the folded shape of the equilibrium curve."],
        ["The time lag between a policy decision and its effect", false, "A delay is a different thing. With hysteresis, waiting does not bring the old state back."],
      ] },
      { q: "In the textbook harvesting model of the lab ($K = 10$), the stock collapses when the harvest pressure $c$ rises above about $2.60$ and recovers only when $c$ falls below about $1.79$. The pressure is now $2.70$ and the stock has collapsed. By how much must $c$ be cut to bring the stock back?", options: [
        ["By more than $0.91$, to below $1.79$ (a cut of about a third)", true, "$2.70 - 1.79 = 0.91$, which is 34% of 2.70. Returning to 2.60, where the collapse happened, is not enough: that is the hysteresis."],
        ["By $0.10$, back to $2.60$", false, "At 2.60 the collapsed state is still stable. The way back is not the way there."],
        ["By $0.81$, the distance between the two tipping points", false, "0.81 is the width of the hysteresis zone ($2.60 - 1.79$). Starting from 2.70 you must go 0.91 down."],
        ["It can never come back", false, "In this model it does, once the pressure is below the backward tipping point. Some real systems may not."],
      ] },
      { q: "The S-shaped curve of Scheffer et al. (2001) has a dashed middle section. What is it?", options: [
        ["The unstable equilibrium: the border between the two basins of attraction", true, "A system exactly on it stays, but the smallest push sends it to the upper or the lower branch. A perturbation that carries the state across it causes a shift."],
        ["A second stable state that is rarely seen", false, "It is never seen for long, because it is unstable."],
        ["Missing data", false, "It is part of the mathematical curve of equilibria, drawn dashed because it is unstable."],
        ["The path the system follows when it recovers", false, "Recovery jumps from the lower branch to the upper one at the fold. The system does not travel along the dashed line."],
      ] },
      { q: "For $dx/dt = x(1 - x/K) - c\\,x^2/(x^2 + 1)$ the non-zero equilibria satisfy $c = (1 - x/K)(x^2 + 1)/x$. With $K = 10$, which harvest pressure holds the stock at $x = 5$?", options: [
        ["$c = 2.6$", true, "$(1 - 5/10)(25 + 1)/5 = 0.5 \\times 26/5 = 2.6$. This is close to the forward tipping point, which lies at $x \\approx 4.78$, $c \\approx 2.604$."],
        ["$c = 5.2$", false, "That forgets the factor $(1 - x/K) = 0.5$."],
        ["$c = 0.5$", false, "That is only the logistic factor $1 - x/K$."],
        ["$c = 13$", false, "That multiplies by $x$ instead of dividing: $0.5 \\times 26 = 13$."],
      ] },
      { q: "The discontinuity slide shows three response curves (smooth, steep, folded) and says the shape \"depends on system structure and parameter values\". What follows for management?", options: [
        ["Even the same kind of system, for example two coral reefs, need not show the same regime shift, so each must be assessed on its own", true, "The slide says we cannot expect the same transient dynamics and regime shift dynamics in different locations."],
        ["All ecosystems have hysteresis, so every pressure must be removed entirely", false, "Only the folded curve has hysteresis. Some systems respond smoothly and reversibly."],
        ["Regime shifts are random, so models are useless", false, "The shifts follow from structure and parameters, which is exactly what models can explore."],
        ["A system that responded smoothly once will always respond smoothly", false, "A change of parameters can fold the curve. In the lab, raising $K$ above about 5.2 creates the fold."],
      ] },
    ],

    "early-warning": [
      { q: "What is \"critical slowing down\"?", options: [
        ["Close to a tipping point the system recovers more and more slowly from small perturbations", true, "The basin of attraction becomes shallow, so the recovery rate falls towards zero. The slides show it as the ball in a flat valley."],
        ["The driver changes more slowly close to the tipping point", false, "The driver can change at any speed. It is the system's own recovery that slows."],
        ["Managers react more slowly when a crisis approaches", false, "That is a governance delay (it appears in the fishery model), not the dynamical property."],
        ["The system stops fluctuating before it tips", false, "The opposite: fluctuations grow and become more persistent."],
      ] },
      { q: "On the slide from Scheffer et al. (2009), the high-resilience system has s.d. 0.016 and lag-1 correlation 0.76; the low-resilience system has s.d. 0.091 and correlation 0.90. Which signals mark the approach to a transition?", options: [
        ["Rising variance and rising autocorrelation", true, "Both go up as resilience is lost: the state wanders further (s.d. 0.016 to 0.091) and each value resembles the one before more closely (0.76 to 0.90)."],
        ["Falling variance and falling autocorrelation", false, "The slide shows both rising. A system far from the tipping point is pulled back quickly and so varies little."],
        ["Rising variance but falling autocorrelation", false, "Slow recovery makes successive values more alike, so the autocorrelation rises too."],
        ["A sudden change of the mean", false, "That is the transition itself, not a warning before it."],
      ] },
      { q: "If the lag-1 autocorrelation over one time step is $\\rho_1 = e^{-\\lambda}$, what recovery rates $\\lambda$ correspond to the slide's correlations 0.76 and 0.90?", options: [
        ["About $0.27$ and $0.11$ per step: recovery is about 2.6 times slower", true, "$-\\ln 0.76 = 0.274$ and $-\\ln 0.90 = 0.105$. The return time $1/\\lambda$ grows from about 3.6 to about 9.5 steps."],
        ["$0.76$ and $0.90$ per step: recovery is faster in the second case", false, "Those are the correlations themselves. A higher correlation means a lower recovery rate."],
        ["$0.24$ and $0.10$ per step", false, "$1 - \\rho_1$ is only a rough approximation of $-\\ln \\rho_1$. The exact values are 0.274 and 0.105."],
        ["$1.32$ and $1.11$ per step", false, "Those are $1/\\rho_1$. The rate is the negative logarithm."],
      ] },
      { q: "For a system that is pushed by noise of strength $\\sigma$ and pulled back at rate $\\lambda$, the variance of the state is $\\sigma^2/(2\\lambda)$. The recovery rate halves. What happens to the standard deviation?", options: [
        ["It grows by a factor of $\\sqrt{2} \\approx 1.41$", true, "The variance doubles, and the standard deviation is its square root."],
        ["It doubles", false, "The variance doubles. The standard deviation grows by $\\sqrt 2$."],
        ["It halves", false, "A weaker pull back lets the state wander further, not less."],
        ["It stays the same, because the noise did not change", false, "The same noise produces larger excursions when the restoring force is weaker."],
      ] },
      { q: "A monitoring series shows no rise in variance or autocorrelation. Can a regime shift be ruled out?", options: [
        ["No. The signals indicate a gradual loss of resilience; a large perturbation can still push the system into the other state without warning", true, "The slides tie the signals to resilience falling as the system approaches a critical transition. They say nothing about a big shock, and they do not give a date."],
        ["Yes, the signals are a necessary condition for any shift", false, "They accompany one route to a shift (slowly approaching a fold), not every route."],
        ["Yes, because variance is all that matters", false, "Variance is one indicator among several, and it needs enough data to be estimated."],
        ["No, because early warning signals have never been observed", false, "The slides show them in model simulations from van Nes, Dakos and Scheffer."],
      ] },
    ],

    "interventions": [
      { q: "A product sells for 2.00 € and each unit causes 0.50 € of damage to other people and to nature that the buyer does not pay for. Which intervention \"internalises\" that cost, and what price results (if the tax is passed on in full)?", options: [
        ["A tax of 0.50 € per unit, giving a price of 2.50 €", true, "Internalising means putting the socioecological cost into the price of the good, as the slide \"The carrot and the stick\" says. $2.00 + 0.50 = 2.50$."],
        ["A subsidy of 0.50 € per unit, giving a price of 1.50 €", false, "A subsidy on the damaging product makes it cheaper and increases the damage. Subsidies are the carrot for the cleaner alternative."],
        ["A tax of 2.00 €, doubling the price", false, "That is four times the external cost. To internalise is to charge the damage, 0.50 €."],
        ["An information campaign, leaving the price at 2.00 €", false, "That is a behavioural intervention. The cost is still not in the price."],
      ] },
      { q: "According to the lecture (Hoppe et al. 2023), which climate policy has been \"relatively most impactful to date\"?", options: [
        ["Policy support for renewable energy development and uptake", true, "The slide says so, and its figure labels global renewable support in 2021 with 1.3 to 2.5 Gt, against 0.2 Gt for global carbon pricing up to 2018."],
        ["Global carbon pricing", false, "The figure gives carbon pricing up to 2018 only 0.2 Gt, far less than renewable support."],
        ["Nudging consumers", false, "Nudges appear in the policy typology, but the slide's conclusion is about support for renewables."],
        ["India's efficiency standards", false, "They are on the figure with 0.17 Gt in 2020, a small circle."],
      ] },
      { q: "On that figure, global support for renewables in 2021 is labelled 1.3 Gt (lower estimate) to 2.5 Gt (upper estimate) and global carbon pricing up to 2018 is labelled 0.2 Gt. How many times larger is the renewable effect?", options: [
        ["Between 6.5 and 12.5 times", true, "$1.3/0.2 = 6.5$ and $2.5/0.2 = 12.5$. Quoting the range keeps the uncertainty of the estimate visible."],
        ["Between 1.1 and 2.3 times", false, "That subtracts 0.2 instead of dividing by it."],
        ["Exactly 12.5 times", false, "That uses only the upper estimate. The lower estimate gives 6.5."],
        ["Between 0.08 and 0.15 times", false, "That is carbon pricing as a fraction of renewable support, the inverse of the question."],
      ] },
      { q: "The meta-analysis on the slide (Bergquist et al. 2022) compares drivers of public acceptance of climate taxes. Which driver has the largest effect size?", options: [
        ["Perceived fairness, in particular distributional fairness", true, "The fairness group stands highest on the slide's figure, with distributional fairness at an effect size of roughly 0.65. Knowledge is the weakest group."],
        ["Objective knowledge about climate change", false, "The knowledge group has the smallest effect sizes on the figure (below about 0.2)."],
        ["Trust in political institutions", false, "Trust matters, but on the figure it sits below fairness and below perceived effectiveness."],
        ["Personal cost alone", false, "Personal fairness is on the figure with a small effect size. Whether the burden is shared fairly matters more."],
      ] },
      { q: "Why does the \"Value creation\" slide call data on the sustainability of goods and services valuable?", options: [
        ["There is public demand for more sustainable goods and services, so being able to show their sustainable value creates market opportunities", true, "The slide: demand exists, the market creates opportunities, and therefore data showing the sustainable value is itself valuable. This is where the course's assessment methods meet the market."],
        ["Because data can be taxed", false, "The slide is about markets rewarding demonstrated sustainability, not about taxing data."],
        ["Because regulation forbids selling products without a life cycle assessment", false, "The slide makes a market argument, not a legal one."],
        ["Because sustainable products are always cheaper", false, "They are often not. The point is that buyers want them, if the claim can be shown."],
      ] },
    ],

    "nudging": [
      { q: "Scotland introduced a 5 pence levy on single-use carrier bags in 2015, and the lecture reports about an 80% reduction in bags used. If 800 million bags were used in the year before (an illustrative number), how many were used after?", options: [
        ["About 160 million", true, "An 80% reduction leaves 20%: $0.20 \\times 800 = 160$ million."],
        ["About 640 million", false, "640 million is the reduction, not what remains."],
        ["About 720 million", false, "That would be a 10% reduction."],
        ["About 80 million", false, "That would be a 90% reduction."],
      ] },
      { q: "Why was the levy raised to 10p in 2021, according to the slide?", options: [
        ["Partly to \"re-shock\" the system, because the effect dampens over time", true, "The slide says there is a dampening of the effect over time, and the higher levy was partly meant to renew the shock."],
        ["Because the 5p levy had no effect", false, "It cut bag use by about 80%, a result replicated in England, Wales and Northern Ireland."],
        ["To raise money for the tour operators", false, "Tour operators belong to another example of the lecture."],
        ["Because bags had become twice as expensive to produce", false, "The levy is a policy signal, not a production cost."],
      ] },
      { q: "Model the dampening as $e(t) = e_\\infty + (e_0 - e_\\infty)\\,e^{-d\\,t}$ with an initial reduction $e_0 = 80\\%$, a long-run reduction $e_\\infty = 60\\%$ and $d = 0.3$ per year (illustrative values). What is the reduction after 3 years?", options: [
        ["About 68%", true, "$60 + 20 \\times e^{-0.9} = 60 + 20 \\times 0.407 = 68.1\\%$. The effect has lost 12 of the 20 points it can lose."],
        ["About 60%", false, "That is the long-run level, reached only as $t$ grows large."],
        ["About 33%", false, "That multiplies the whole 80% by $e^{-0.9}$. Only the part above the long-run level decays."],
        ["About 80%", false, "That is the effect at $t = 0$, before any dampening."],
      ] },
      { q: "The lecture shows a PNAS letter (Maier et al. 2022) next to a meta-analysis of nudge effect sizes. What is the letter's message?", options: [
        ["After adjusting for publication bias, there is no evidence that nudging works on average", true, "The title on the slide reads \"No evidence for nudging after adjusting for publication bias\". Studies that find effects are more likely to be published, which inflates the average."],
        ["Nudges are the most effective policy tool known", false, "The letter argues the opposite once publication bias is corrected for."],
        ["Nudges only work for plastic bags", false, "The letter is about the average effect across the published literature, not about bags."],
        ["Publication bias makes nudges look weaker than they are", false, "It makes them look stronger, because null results stay unpublished."],
      ] },
      { q: "What does the boxplot \"Realised effect size of nudging\" (Hummel and Maedche 2019) show?", options: [
        ["Effect sizes differ between domains and vary widely within them, with most medians well below 0.5", true, "The boxes for energy, environment, finances, health, policy making and privacy have medians of roughly 0.1 to 0.4, long whiskers and outliers above 1."],
        ["Every nudge has an effect size above 1", false, "Only a few outliers are that high. The medians are far lower."],
        ["Nudging works only in the environmental domain", false, "All six domains show positive realised effects, of different sizes."],
        ["The effect of nudges grows over time", false, "The plot has no time axis, and the bag example shows the opposite: a dampening."],
      ] },
    ],

    "methods": [
      { q: "How does the \"Methods - summary\" slide sort the tools of system dynamics?", options: [
        ["Deterministic: coupled ODEs (and PDEs), with causal loop analysis and Bayesian belief networks as the qualitative approach. Stochastic: simulations with agent-based or multi-agent models", true, "This is the slide's own structure. The fishery model of the exercise is the first kind, the wildlife tourism model the second."],
        ["Deterministic: agent-based models. Stochastic: coupled ODEs", false, "It is the reverse. Agent-based models draw random numbers; an ODE model gives the same run every time."],
        ["Qualitative: coupled ODEs. Quantitative: causal loop diagrams", false, "A causal loop diagram has signs but no numbers; the ODEs are the quantitative version."],
        ["All of them are statistical regression methods", false, "They are mechanistic models of how the parts of a system act on each other."],
      ] },
      { q: "Why does the lecture turn to agent-based models for socioecological systems?", options: [
        ["Many interacting components and several possible states make the dynamics and emergent properties near impossible to estimate deterministically or statistically, and stochasticity plays a non-trivial role", true, "These are the slide's reasons. Sustainability is often an emergent property, so the model of interacting parts is simulated many times."],
        ["Because they need no assumptions", false, "Every agent rule is an assumption. The advantage is that the rules sit at the level where we can observe behaviour."],
        ["Because they always give one exact answer", false, "They give a distribution of outcomes, since each run differs."],
        ["Because differential equations cannot be solved by computers", false, "They can, as the fishery model shows. The problem is tractability when agents differ and interact."],
      ] },
      { q: "The teaching session shows a triangle with realism, generality and precision. What is its message for modelling?", options: [
        ["A model cannot maximise all three at once, so you choose the trade-off that fits your question", true, "A simple model of a typical fishery is general but not precise for any real one; a digital twin is realistic and precise for one system only."],
        ["A good model must be perfectly realistic, general and precise", false, "The overlapping picture shows that the three pull against each other."],
        ["Precision is the only quality that matters", false, "The exercise guide says its parameters are illustrative, and that results should be read as relative comparisons."],
        ["Models should be avoided because they are never realistic", false, "The same slide says even qualitative system models can be insightful."],
      ] },
      { q: "The fishery model runs from year 0 for 100 years with a time step of 0.25 years. How many integration steps are taken, and how many rows are saved?", options: [
        ["400 steps and 401 rows", true, "$100/0.25 = 400$ steps. Year 0 is saved as well, so the output has 401 rows."],
        ["100 steps and 100 rows", false, "That would be a time step of one year."],
        ["25 steps and 26 rows", false, "That multiplies by 0.25 instead of dividing."],
        ["400 steps and 400 rows", false, "The starting state at year 0 is also a row, which makes 401."],
      ] },
      { q: "The session says \"we no longer have the time for the approach we have used so far\". Which approach is meant, and what replaces it?", options: [
        ["Detect a problem, model it, collect observations, gain insight, then try an intervention and measure its effect; simulation lets us explore interventions before trying them", true, "The slide \"What we would like\" lists the slow empirical cycle; the next one answers with simulations, digital twinning and scenario building."],
        ["Using computers; we should return to field experiments", false, "The session argues for more simulation, not less."],
        ["Life cycle assessment; it is replaced by nudging", false, "Neither is said. The contrast is between waiting for field evidence and simulating."],
        ["Asking a language model; it is replaced by thinking", false, "The warning about language models comes later and is about who does the thinking, not about this slide."],
      ] },
    ],

    "causal-loops": [
      { q: "The guide's rule for loop polarity: count the minus links. Loop B3 is \"Fish stock → Quotas ($-$) → Catch ($-$) → Fish stock ($-$)\". What kind of loop is it?", options: [
        ["Balancing: three minus links, an odd number", true, "A fall in the stock tightens quotas, which lowers catch, which lets the stock rise again. The loop counteracts the change it started with."],
        ["Reinforcing: three minus links make it strongly negative", false, "The number of minus links decides the type, not the strength. Odd is balancing."],
        ["Reinforcing: every loop with quotas is reinforcing", false, "The type follows from the signs. R5 also involves quotas and is reinforcing, B3 is balancing."],
        ["Neither: a loop needs at least one plus link", false, "A loop can consist of minus links only. Three of them make a balancing loop."],
      ] },
      { q: "Loop R2: \"Fleet → Lobbying ($+$) → Quotas ($-$) → Catch ($-$) → Profits ($+$) → Fleet ($+$)\". How many minus links does it have, and what does that make it?", options: [
        ["Two: reinforcing", true, "Two minus links cancel. A bigger fleet lobbies quotas down, catch and profits rise, and the fleet grows further."],
        ["Two: balancing", false, "An even number of minus links gives a reinforcing loop."],
        ["Three: balancing", false, "Count again: only Lobbying to Quotas and Quotas to Catch are negative."],
        ["Five: balancing", false, "The loop has five links, of which two are negative."],
      ] },
      { q: "What does a link marked $-$ between Fish stock and Market price mean?", options: [
        ["The two move in opposite directions: when the stock falls, the price rises, all else equal", true, "The guide: arrows marked minus mean the two variables move in opposite directions. In the model, price is proportional to $(800/\\text{Fish})^{0.5}$."],
        ["A high price reduces the fish stock", false, "The arrow runs from stock to price. The effect of price on the stock goes the long way round through profits, fleet and catch."],
        ["The stock and the price both fall together", false, "That would be a plus link (same direction)."],
        ["The link is weak or unimportant", false, "The sign is a direction, not a strength. This link drives the scarcity price trap."],
      ] },
      { q: "Which loops are switched off by setting <b>Policy On</b> $= 0$ in the fishery model?", options: [
        ["B3, R2, R5 and R6: all the loops that pass through quotas", true, "The guide lists them. Effective Restriction is multiplied by Policy On, so with 0 there are no quotas for lobbying, evasion or tourism interests to act on."],
        ["R1, R3 and R4: fleet growth, scarcity price and technology", false, "Those keep running under open access. They are what drives the baseline collapse."],
        ["B1 and B2 only", false, "Depletion and habitat damage are ecological loops and cannot be switched off by policy."],
        ["All nine loops", false, "Only the four governance loops depend on Policy On."],
      ] },
      { q: "\"Reinforcing\" sounds positive. Is loop R3, the scarcity price trap, good news for the fish?", options: [
        ["No. A reinforcing loop amplifies whatever change is under way: here scarcity raises the price, which keeps fishing profitable as the stock declines", true, "Reinforcing describes the mathematics (change feeds itself), not whether the outcome is desirable. R3 removes the economic brake on overfishing."],
        ["Yes, reinforcing loops always stabilise a system", false, "Balancing loops stabilise. Reinforcing loops produce growth or collapse."],
        ["Yes, because higher prices reduce demand", false, "The model has no demand response. Higher prices raise profits and investment in boats."],
        ["It has no effect, because prices are outside the system", false, "Price is a variable inside the model and depends on the fish stock."],
      ] },
      { q: "What does the guide call the central tension of the fishery system?", options: [
        ["The fast reinforcing engine of fleet growth (R1, amplified by R3 and R4) against the slower, delayed balancing response of governance (B3), which is weakened by R2 and R5", true, "This sentence closes section 4 of the guide and explains most scenario results: quotas react late and are undermined by lobbying and illegal fishing."],
        ["Tourism against fishing", false, "That tension appears in the combined package, but the guide's central tension is fleet growth against governance."],
        ["Habitat recovery against fish growth", false, "Both are ecological processes on the same side."],
        ["Technology against enforcement", false, "Both matter in single scenarios; the guide frames the core as R1 against B3."],
      ] },
    ],

    "abm": [
      { q: "In the wildlife tourism model, a tour operator caught defecting loses 1000 money units, and a ticket costs about 30 units. How many tickets is the fine worth?", options: [
        ["About 33", true, "$1000/30 = 33.3$. The fine is large compared with the income from one customer."],
        ["About 3", false, "That would be a fine of about 100 units."],
        ["About 970", false, "That subtracts the ticket price from the fine. The question asks for a ratio."],
        ["30,000", false, "That multiplies. The fine divided by the ticket price gives 33."],
      ] },
      { q: "Suppose staying too long with the animals earns an operator 50 extra units a tour (an illustrative number). With a fine of 1000, at what probability of detection per tour does defecting stop paying on average?", options: [
        ["5%", true, "The expected fine $p \\times 1000$ equals the gain 50 at $p = 0.05$. Above that, complying is better on average."],
        ["50%", false, "At 50% the expected fine is 500 units, ten times the gain."],
        ["20%", false, "That is $1000/50$ read as a percentage. The break-even is gain divided by fine."],
        ["0.5%", false, "At 0.5% the expected fine is only 5 units, so defecting would still pay."],
      ] },
      { q: "Low-income tourists' willingness to pay is drawn from $N(30,\\ 1.5)$. Reading 1.5 as the standard deviation, what share of them would pay 33 units or more?", options: [
        ["About 2.3%", true, "$z = (33 - 30)/1.5 = 2$, and the upper tail of the normal distribution beyond 2 standard deviations is about 2.3%. A small price rise shuts almost all of this group out."],
        ["About 16%", false, "That is the tail beyond one standard deviation ($z = 1$), a price of 31.5."],
        ["About 50%", false, "Half of the group would pay 30 or more, the mean. 33 is two standard deviations above it."],
        ["About 97.7%", false, "That is the share that would <i>not</i> pay 33."],
      ] },
      { q: "Which governance structure gave the widest \"sustainable space\" in the simulations?", options: [
        ["Community-led public-private partnerships", true, "The outcomes slide: they offer the wider sustainable space, over management error and defection rate."],
        ["A free market without rules", false, "The monopolisation slide shows what unregulated competition tends to produce: few operators taking most of the income."],
        ["A code of conduct alone", false, "The code of conduct panels show the largest operators and wildlife effects on the monopolisation slide."],
        ["Banning wildlife tourism", false, "That was not one of the governance models compared."],
      ] },
      { q: "The leakage table says 1 € spent by inbound tourists generates 0.97 € of value added in Spain and 0.67 € in the UK. For 2 million € of inbound tourist spending, how much value added does each country get?", options: [
        ["Spain 1.94 million €, UK 1.34 million €", true, "$2 \\times 0.97 = 1.94$ and $2 \\times 0.67 = 1.34$. The rest leaks out through foreign investment, foreign workers, imported goods, and tax and pricing transfers."],
        ["Spain 2.06 million €, UK 2.99 million €", false, "That divides by the multiplier. Value added is spending times the multiplier."],
        ["Both 2 million €", false, "That assumes every euro stays in the local economy, which is the assumption the slide questions."],
        ["Spain 0.97 million €, UK 0.67 million €", false, "Those are the values for 1 million €."],
      ] },
      { q: "The Red List table on the slide counts 8,836 species threatened by tourism and recreation (habitat modification, disturbance or both) out of 147,517 assessed. What proportion is that?", options: [
        ["About 6%", true, "$8\\,836/147\\,517 = 0.0599$. For marine species the slide gives $1\\,757/17\\,081$, about 10%."],
        ["About 10%", false, "That is the marine proportion."],
        ["About 60%", false, "A factor of ten too large."],
        ["About 0.6%", false, "A factor of ten too small."],
      ] },
    ],

    "fishery-model": [
      { q: "At year 0 the fishery model has 10 boats, catchability 0.01, technology 1, 800 t of fish and no protected area or quotas. What is the harvest?", options: [
        ["80 t per year", true, "Potential Catch $= 10 \\times 0.01 \\times 1 \\times 800 \\times (1 - 0) = 80$, and without restriction all of it is legal catch."],
        ["8 t per year", false, "That is one boat's catch ($0.01 \\times 800$). The fleet has 10 boats."],
        ["800 t per year", false, "That would be the whole stock in one year."],
        ["64 t per year", false, "64 t per year is the regeneration at year 0, not the harvest."],
      ] },
      { q: "With that harvest of 80 t per year, regeneration is $0.4 \\times 800 \\times (1 - 800/1000)$. Is the stock growing or shrinking at year 0, and how fast?", options: [
        ["Shrinking by 16 t per year", true, "Regeneration is $0.4 \\times 800 \\times 0.2 = 64$ t per year, harvest is 80, so the net flow is $-16$ t per year."],
        ["Growing by 64 t per year", false, "That ignores the harvest."],
        ["Growing by 240 t per year", false, "That uses $0.4 \\times 800 = 320$ without the logistic factor $(1 - 0.8)$, minus 80."],
        ["In balance", false, "64 does not equal 80. The model does not start in equilibrium."],
      ] },
      { q: "Profit per boat at year 0: price 100 per tonne, harvest 80 t per year, 10 boats, cost 400 per boat. With a reinvestment fraction of 0.5, a boat price of 1000 and a boat lifetime of 15 years, how fast does the fleet change?", options: [
        ["Profit 400 per boat; investment 2 boats a year, decommissioning 0.67: the fleet grows by about 1.33 boats a year", true, "$100 \\times 80/10 - 400 = 400$. Investment $= 400 \\times 10 \\times 0.5/1000 = 2$. Decommissioning $= 10/15 = 0.67$. Net $+1.33$."],
        ["Profit 800 per boat; the fleet grows by 4 boats a year", false, "800 is the revenue per boat. Profit subtracts the cost of 400."],
        ["Profit 400 per boat; the fleet grows by 2 boats a year", false, "That forgets decommissioning: a fifteenth of the fleet retires every year."],
        ["Profit 400 per boat; the fleet shrinks, because decommissioning exceeds investment", false, "Investment (2) is three times decommissioning (0.67) at the start."],
      ] },
      { q: "The price equation is $100 \\times (800/\\max(\\text{Fish}, 50))^{0.5}$. What is the price when the stock has fallen to 200 t?", options: [
        ["200 per tonne", true, "$(800/200)^{0.5} = \\sqrt 4 = 2$, so the price doubles. This is the scarcity price trap: a quarter of the stock, twice the price."],
        ["400 per tonne", false, "That uses an elasticity of 1. With 0.5 the ratio is square-rooted."],
        ["100 per tonne", false, "That is the base price, which applies at the reference stock of 800 t."],
        ["50 per tonne", false, "The price rises when fish become scarce. It does not fall."],
      ] },
      { q: "Quotas are active. Potential catch is 100 t per year, effective restriction is at its cap of 0.9, evasion propensity is 0.6 and enforcement 0.3. What are legal catch, illegal catch and the illegal share of the harvest?", options: [
        ["Legal 10 t, illegal 37.8 t, illegal share about 79%", true, "Legal $= 100 \\times (1 - 0.9) = 10$. Illegal $= 100 \\times 0.9 \\times 0.6 \\times (1 - 0.3) = 37.8$. Share $= 37.8/47.8 = 79\\%$."],
        ["Legal 10 t, illegal 16.2 t, illegal share about 62%", false, "That multiplies by the enforcement 0.3. Illegal catch is what enforcement does <i>not</i> stop, the factor $1 - 0.3$."],
        ["Legal 90 t, illegal 10 t, illegal share 10%", false, "A restriction of 0.9 removes 90% of the potential catch from the legal side."],
        ["Legal 10 t, illegal 90 t, illegal share 90%", false, "Only 60% of the restricted catch is attempted illegally, and 30% of those attempts are stopped."],
      ] },
      { q: "In the core model (no scarcity pricing, no technology growth) the fleet stops changing when investment equals decommissioning, which needs a profit of $1000/(0.5 \\times 15) = 133.3$ per boat. Revenue per boat is $100 \\times 0.01 \\times \\text{Fish}$. At what stock does the system settle?", options: [
        ["533.3 t", true, "$1 \\times \\text{Fish} - 400 = 133.3$ gives $\\text{Fish} = 533.3$ t, exactly the guide's result for the core model."],
        ["400 t", false, "At 400 t profit is zero, so nobody invests and the fleet shrinks. The fleet is steady only when profit covers replacement."],
        ["500 t", false, "500 t is the managers' target stock. The open-access equilibrium is set by profit, not by the target."],
        ["1000 t", false, "That is the pristine carrying capacity, reached only without fishing."],
      ] },
    ],

    "fishery-scenarios": [
      { q: "Open access (S1) yields a cumulative catch of 4,525 t over 100 years; reactive quotas (S2) yield 7,201 t. By how much do quotas raise the total catch?", options: [
        ["By about 59%", true, "$7\\,201/4\\,525 = 1.59$. Restricting the catch produces more catch in the long run, because the stock stays about four times larger (155.6 t against 36.3 t)."],
        ["By about 37%", false, "That divides the difference by 7,201. The increase is measured against the baseline, 4,525."],
        ["By about 159%", false, "The ratio is 1.59, which is an increase of 59%."],
        ["Quotas lower the total catch", false, "They lower the catch in the early years and raise the total."],
      ] },
      { q: "The buyback (S5) retires 5 extra boats in year 30, yet fish at year 100 is 154.9 t against 155.6 t without it. What does the guide call this?", options: [
        ["Policy resistance: with fewer boats, profit per boat rises and reinvestment (R1) rebuilds the fleet", true, "The guide: almost no lasting effect, a classic example of a policy undone by a reinforcing loop. The fleet regrows within a few years."],
        ["Hysteresis", false, "Hysteresis is about two stable states. Here the system returns to the same path."],
        ["Conservation lock-in", false, "That is the guide's name for the combined package, where tourism interests squeeze fishing out."],
        ["An integration error", false, "The result is real model behaviour and is in the guide's reference table."],
      ] },
      { q: "In the technology race scenario the guide warns of \"masked depletion\". What is masked, and by what?", options: [
        ["The fall of the stock, because better gear keeps the catch per boat high, so the warning signal arrives late", true, "In the baseline run technology rises from 1 to about 2.8, so each boat catches a growing fraction of a shrinking stock. Catch per boat stops being a reliable index of abundance."],
        ["The illegal catch, because it is not reported", false, "That is a different problem (R5). The technology scenarios are run under open access with no illegal catch."],
        ["The habitat damage, because tourism hides it", false, "Tourism does not hide anything in the model."],
        ["The fleet size, because boats are smaller", false, "Boat size is not in the model. Technology multiplies catchability."],
      ] },
      { q: "The combined package (S8) restores the stock to 920.6 t, yet the guide treats the result as a problem. Why?", options: [
        ["Fishing is squeezed out: the fleet shrinks to 1.6 boats and cumulative catch is only 2,816 t, because tourism's rising share keeps pushing restrictions up (R6)", true, "The guide calls it conservation lock-in. With Conservation Weight 0 the same package gives a stable fishery: about 630 t of fish and 52 t of catch a year."],
        ["The stock exceeds the carrying capacity", false, "920.6 t is below the pristine capacity of 1000 t."],
        ["Illegal fishing takes 59% of the catch", false, "The illegal share in S8 is 4%. The 59% belongs to strict quotas with weak enforcement."],
        ["Technology collapses", false, "Innovation is set to 0 in the package, so technology stays at 1."],
      ] },
      { q: "Scenario 12 compares strict quotas with weak enforcement (S12a) against moderate quotas with strong enforcement (S12b). What is the lesson?", options: [
        ["The ecological outcome is similar (130.6 t against 121.4 t), but the illegal share is 59% against 6%: moderate rules that are followed do the same job with far less illegality", true, "The guide's words. Tough rules without enforcement mostly move catch from the legal to the illegal column."],
        ["Strict quotas give a far larger stock", false, "130.6 t against 121.4 t is a small difference."],
        ["Enforcement makes no difference", false, "It cuts the illegal share from 59% to 6%."],
        ["Both scenarios eliminate illegal fishing", false, "Neither does. S12a has the highest illegal share in the whole table."],
      ] },
      { q: "A 25% marine protected area under open access (S4a) leaves 68.6 t of fish instead of 36.3 t. Cumulative catch is 5,759 t instead of 4,525 t. What do these numbers show?", options: [
        ["Protecting part of the stock raises the long-run catch as well, here by about 27%", true, "$5\\,759/4\\,525 = 1.27$. The stock nearly doubles and the fishers land more in total, though the fishery is still badly depleted."],
        ["The protected area cuts the catch by 25%", false, "Only in the first moment. Over 100 years the catch is 27% higher."],
        ["The protected area solves overfishing on its own", false, "68.6 t is still far below the target of 500 t. Combined with quotas it reaches 226.9 t."],
        ["Protected areas only help the fish, never the fishers", false, "The cumulative catch rises, which is the point of the scenario."],
      ] },
    ],

    "coffee-llm": [
      { q: "What is the teaching session's warning about using a language model to build a system model?", options: [
        ["LLMs are tools, not collaborators: you are the one doing the hard job, the thinking", true, "The slide prints both sentences in capitals. The model's structure, parameters and interpretation remain your responsibility."],
        ["LLMs must not be used in the course", false, "The session asks you to use Copilot or another LLM to help build an Insight Maker model of your own system."],
        ["LLMs produce models that need no checking", false, "The coffee documentation itself says its sources were compiled without a literature database and must be checked."],
        ["LLMs can replace the simulation engine", false, "The LLM writes the model file. Insight Maker runs it."],
      ] },
      { q: "In the coffee model, the footprint of one cup is 0.279 kg CO$_2$e under business as usual and 0.082 kg CO$_2$e under whole-chain transformation (2041 to 2050 average). How large is the reduction?", options: [
        ["About 71%", true, "$1 - 0.082/0.279 = 0.706$. The documentation rounds this to about 70% below business as usual."],
        ["About 29%", false, "0.082 is 29% of 0.279. The reduction is the rest."],
        ["About 20%", false, "That is the difference in kg, 0.197, misread as a percentage."],
        ["About 340%", false, "0.279 is 3.4 times 0.082, but a reduction cannot exceed 100%."],
      ] },
      { q: "Why does the coffee model combine its three pillar indices with a geometric mean instead of an arithmetic mean?", options: [
        ["So that weakness in one pillar cannot be fully offset by strength in another", true, "The documentation gives this reason. A product is dragged down by its smallest factor, so the index is only partly compensatory."],
        ["Because a geometric mean is always larger", false, "It is never larger than the arithmetic mean, and smaller whenever the values differ."],
        ["Because the pillars have different units", false, "All three are indices between 0 and 1."],
        ["Because Insight Maker has no function for a sum", false, "The pillar indices themselves are arithmetic means of their component scores."],
      ] },
      { q: "The fair and direct trade strategy raises \"my cost per cup\" from 0.375 to 0.391 USD and the living income ratio of the farm household from 0.41 to 0.88. What does the premium cost the drinker?", options: [
        ["About 1.6 US cents a cup, roughly 4%", true, "$0.391 - 0.375 = 0.016$ USD, and $0.016/0.375 = 4.3\\%$. The documentation calls it the strongest single lever for the farmer, and cheap for the consumer."],
        ["About 16 cents a cup, roughly 40%", false, "A factor of ten too high: the difference is 0.016 USD."],
        ["About 47 cents a cup", false, "That is the change in the living income ratio (0.88 minus 0.41), which is not a price."],
        ["Nothing", false, "The cost rises a little. The premium of 0.9 USD per kg of green coffee is spread over many cups."],
      ] },
      { q: "Low-carbon home brewing cuts the cup's footprint from 0.279 to 0.108 kg CO$_2$e. What does the documentation say it does for the farm?", options: [
        ["Nothing: yield, rust and the living income ratio stay at their business-as-usual values, and the economic index even dips slightly", true, "Kitchen choices act on milk, brewing energy and waste, not on the farm. The lesson is that each actor reaches only part of the system, and acting along the whole chain is synergistic."],
        ["It doubles the farmer's income", false, "The living income ratio stays at 0.41, as in business as usual."],
        ["It removes leaf rust", false, "Rust severity stays at 0.24. Rust responds to renovation and farm finance."],
        ["It raises the farmer's share of the cup price", false, "The share falls from 0.20 to 0.16, because less coffee is wasted and so less is bought per cup."],
      ] },
    ],
  };

  /* =====================================================================
     Labs
     ===================================================================== */
  function canvas(cls) { return h("canvas", { class: "chart" + (cls ? " " + cls : "") }); }
  function verdictBox(parent) { const v = h("div", { class: "verdict" }); parent.append(v); return v; }
  function setVerdict(v, tone, html) { v.className = "verdict" + (tone ? " " + tone : ""); v.innerHTML = html; QM.math && QM.math(v); }
  function panel(title, node) { return h("div", null, [h("div", { class: "panel-title", html: title }), node]); }
  const pct0 = (x) => QM.fixed(100 * x, 0) + "%";

  /* --- 1. MCDA: compensatory against non-compensatory aggregation (slide 8; data: coffee documentation, Table 27) --- */
  function labMcda(el) {
    const { controls, view } = QM.lab(el, {
      title: "Three ways to add up three pillars",
      hint: "The five alternatives are the strategies of the session's coffee model with their environmental, economic and social index (documentation, Table 27). Change the weights and the aggregation rule and watch the ranking.",
    });
    const g = QM.group(controls, "Weights");
    const wE = QM.slider(g, { label: "Environment", min: 0, max: 10, step: 1, value: 5 });
    const wC = QM.slider(g, { label: "Economy", min: 0, max: 10, step: 1, value: 5 });
    const wS = QM.slider(g, { label: "Social", min: 0, max: 10, step: 1, value: 5 });
    const rule = QM.seg(controls, { label: "Aggregation rule", value: "sum", options: [["sum", "Weighted sum"], ["geo", "Geometric mean"], ["min", "Worst pillar"]] });
    const c = canvas();
    view.append(c);
    const tbl = h("div", { class: "table-wrap" });
    view.append(tbl);
    const verdict = verdictBox(view);
    let spec = { bars: [] };
    const draw = QM.bars(c, () => spec);
    function score(a, w, r) {
      const xs = [a.env, a.eco, a.soc];
      if (r === "sum") return xs.reduce((s, x, i) => s + w[i] * x, 0);
      if (r === "geo") return xs.reduce((s, x, i) => s * Math.pow(x, w[i]), 1);
      return Math.min.apply(null, xs.filter((x, i) => w[i] > 0));
    }
    function rank(w, r) {
      return COFFEE.map((a) => ({ a, s: score(a, w, r) })).sort((x, y) => y.s - x.s);
    }
    function update() {
      let raw = [wE.value, wC.value, wS.value];
      if (raw[0] + raw[1] + raw[2] === 0) raw = [1, 1, 1];
      const tot = raw[0] + raw[1] + raw[2];
      const w = raw.map((x) => x / tot);
      const r = rule.value;
      const ranked = rank(w, r);
      const bySum = rank(w, "sum");
      const pos = new Map(ranked.map((x, i) => [x.a.short, i + 1]));
      spec = {
        bars: COFFEE.map((a) => ({ label: a.short, value: score(a, w, r), color: pos.get(a.short) === 1 ? "ok" : "tech" })),
        y: { min: 0, max: 1, label: "aggregated score", fmt: (v) => QM.fixed(v, 2) },
      };
      draw();
      tbl.innerHTML = "<table class='dt'><thead><tr><th>Strategy</th><th class='num'>Env.</th><th class='num'>Econ.</th><th class='num'>Social</th><th class='num'>Score</th><th class='num'>Rank</th></tr></thead><tbody>" +
        COFFEE.map((a) => "<tr" + (pos.get(a.short) === 1 ? " class='good'" : "") + "><td>" + a.name + "</td><td class='num'>" + QM.fixed(a.env, 2) + "</td><td class='num'>" + QM.fixed(a.eco, 2) + "</td><td class='num'>" + QM.fixed(a.soc, 2) + "</td><td class='num'>" + QM.fixed(score(a, w, r), 3) + "</td><td class='num'>" + pos.get(a.short) + "</td></tr>").join("") + "</tbody></table>";
      const order = ranked.map((x) => x.a.short).join(", ");
      const same = ranked.every((x, i) => x.a.short === bySum[i].a.short);
      const names = { sum: "weighted sum (fully compensatory, the weak sustainability view)", geo: "weighted geometric mean (partly compensatory; with equal weights it is the coffee model's own overall index)", min: "worst pillar (non-compensatory, the strong sustainability view; the weights only decide which pillars count)" };
      let txt = "Weights " + w.map((x) => QM.fixed(x, 2)).join(" / ") + " with the <b>" + names[r] + "</b>. Ranking: <b>" + order + "</b>. ";
      if (r !== "sum") txt += same ? "The order is the same as under the weighted sum with these weights." : "The order differs from the weighted sum (" + bySum.map((x) => x.a.short).join(", ") + "): the rule, not the data, changed the ranking.";
      else txt += "Try \"Worst pillar\" with equal weights: fair trade (worst pillar 0.53) falls behind regenerative farming (0.57), although its weighted sum is higher.";
      setVerdict(verdict, same || r === "sum" ? "" : "warn", txt);
    }
    wE.onchange = wC.onchange = wS.onchange = rule.onchange = update;
    update();
  }

  /* --- 2. LCSA wheel: single criteria results to dimension results to the overall result (slide 14) --- */
  function labWheel(el) {
    const { controls, view } = QM.lab(el, {
      title: "The LCSA wheel's arithmetic",
      hint: "The sliders hold the single criteria results printed on the slide's wheel, in percent of the reference value. The dimension result is their mean, the LCSA result the mean of the three dimensions. A criterion without data (N.D.) is left out.",
    });
    const keys = ["env", "soc", "eco"], prefix = { env: "E", soc: "S", eco: "C" };
    const sl = {};
    keys.forEach((k) => {
      const g = QM.group(controls, WHEEL[k].label);
      sl[k] = WHEEL[k].vals.map((v, i) => QM.slider(g, { label: prefix[k] + (i + 1), min: -100, max: 100, step: 1, value: v == null ? 0 : v, fmt: (x) => (x > 0 ? "+" : "") + x + "%" }));
    });
    const nd = QM.toggle(controls, { label: "C2 has no data (N.D.), as on the slide", value: true });
    const btns = QM.btnRow(controls);
    QM.button(btns, "Slide's values", () => { keys.forEach((k) => WHEEL[k].vals.forEach((v, i) => sl[k][i].set(v == null ? 0 : v))); nd.set(true, true); update(); });
    const stats = QM.stats(view, [{ key: "env", label: "LCA dimension" }, { key: "soc", label: "SLCA dimension" }, { key: "eco", label: "LCC dimension" }, { key: "all", label: "LCSA result" }]);
    const c = canvas("short");
    view.append(c);
    const verdict = verdictBox(view);
    let spec = { bars: [] };
    const draw = QM.bars(c, () => spec);
    const sign = (x, d) => (x > 0 ? "+" : "") + QM.fixed(x, d == null ? 1 : d) + "%";
    function update() {
      const res = {};
      keys.forEach((k) => {
        let vals = sl[k].map((s) => s.value);
        if (k === "eco" && nd.value) vals = vals.filter((v, i) => i !== 1);
        res[k] = vals.reduce((a, b) => a + b, 0) / vals.length;
        stats.set(k, sign(res[k]), res[k] >= 0 ? "good" : "bad");
      });
      sl.eco[1].input.disabled = nd.value;
      const all = (res.env + res.soc + res.eco) / 3;
      stats.set("all", sign(all), all >= 0 ? "good" : "bad");
      spec = {
        bars: [{ label: "LCA", value: res.env, color: res.env >= 0 ? "ok" : "bad" }, { label: "SLCA", value: res.soc, color: res.soc >= 0 ? "ok" : "bad" }, { label: "LCC", value: res.eco, color: res.eco >= 0 ? "ok" : "bad" }, { label: "LCSA", value: all, color: "accent" }],
        y: { min: -100, max: 100, label: "% against the reference", fmt: (v) => QM.fixed(v, 0) },
      };
      draw();
      const isSlide = nd.value && keys.every((k) => WHEEL[k].vals.every((v, i) => v == null || sl[k][i].value === v));
      let txt = "LCSA result $= (" + QM.fixed(res.env, 1) + " + (" + QM.fixed(res.soc, 1) + ") + (" + QM.fixed(res.eco, 1) + "))/3 = " + QM.fixed(all, 1) + "\\%$. ";
      if (isSlide) txt += "With the slide's values the social and economic means match the wheel ($-14\\%$ and $-4\\%$). The environmental mean of the printed criteria is $+23.6\\%$, while the wheel prints $+20\\%$: the figure is a template with placeholder numbers, so trust the formula. With the printed $+20\\%$ the overall result is $(20 - 14 - 4)/3 = +0.7\\%$, shown as $+1\\%$.";
      else txt += "An overall result near zero can hide a strong dimension paying for a weak one: the wheel's mean is compensatory, which is why it also shows every criterion and every dimension.";
      setVerdict(verdict, "", txt);
    }
    keys.forEach((k) => sl[k].forEach((s) => (s.onchange = update)));
    nd.onchange = update;
    update();
  }

  /* --- Textbook bistable model used by labs 3 and 4 (not from the course files): a logistic resource with a
         saturating loss, dx/dt = x(1 - x/K) - c x^2/(x^2 + 1) (the overgrazing model of Noy-Meir and May). --- */
  const tipF = (x, c, K) => x * (1 - x / K) - (c * x * x) / (x * x + 1);
  const tipDf = (x, c, K) => 1 - (2 * x) / K - (2 * c * x) / Math.pow(x * x + 1, 2);
  // Non-zero equilibria: roots of g(x) = (1 - x/K) - c x/(x^2 + 1) on (0, K), found by a scan plus bisection.
  function tipRoots(c, K) {
    const g = (x) => 1 - x / K - (c * x) / (x * x + 1);
    const out = [];
    const n = 500;
    let x0 = 0.005, g0 = g(x0);
    for (let i = 1; i <= n; i++) {
      const x1 = 0.005 + ((K - 0.005) * i) / n, g1 = g(x1);
      if (g0 === 0) out.push(x0);
      else if (g0 * g1 < 0) {
        let a = x0, b = x1, ga = g0;
        for (let k = 0; k < 40; k++) { const m = (a + b) / 2, gm = g(m); if (ga * gm <= 0) b = m; else { a = m; ga = gm; } }
        out.push((a + b) / 2);
      }
      x0 = x1; g0 = g1;
    }
    return out;
  }

  /* --- 3. Hysteresis: forward and backward sweep of the driver (slides 22 to 24) --- */
  function labHysteresis(el) {
    const { controls, view } = QM.lab(el, {
      title: "Two states, two tipping points",
      hint: "A textbook model, not from the course files: a resource that grows logistically and is harvested with pressure $c$, $\\dot x = x(1 - x/K) - c\\,x^2/(x^2 + 1)$. Raise the pressure slowly (forward sweep), then lower it again (backward sweep).",
    });
    const kS = QM.slider(controls, { label: "Carrying capacity <i>K</i>", min: 4, max: 12, step: 0.1, value: 10, fmt: (v) => QM.fixed(v, 1) });
    const cS = QM.slider(controls, { label: "Harvest pressure <i>c</i> now", min: 1, max: 3.5, step: 0.01, value: 2.2, fmt: (v) => QM.fixed(v, 2) });
    const hist = QM.seg(controls, { label: "History", value: "up", options: [["up", "Pressure was low"], ["down", "Pressure was high"]] });
    const stats = QM.stats(view, [{ key: "f1", label: "Collapse at $c$ (forward)" }, { key: "f2", label: "Recovery at $c$ (backward)" }, { key: "w", label: "Hysteresis width" }, { key: "x", label: "State now" }]);
    const c1 = canvas("tall");
    view.append(c1);
    const verdict = verdictBox(view);
    let spec = { series: [] }, cache = null;
    const draw = QM.plot(c1, () => spec);
    function sweep(K) {
      const up = [], down = [], mid = [];
      let f1 = null, f2 = null, prev = 1;
      for (let i = 0; i <= 500; i++) {
        const c = 1 + (2.5 * i) / 500;
        const r = tipRoots(c, K);
        if (!r.length) continue;
        up.push([c, r[r.length - 1]]);
        down.push([c, r[0]]);
        if (r.length >= 3) mid.push([c, r[1]]);
        if (prev < 3 && r.length >= 3 && f2 == null) f2 = c;
        if (prev >= 3 && r.length < 3) f1 = c;
        prev = r.length;
      }
      // refine both folds by bisection on the number of equilibria (the scan above has a step of 0.005)
      const refine = (c, wantBelow) => {
        let lo = c - 0.005, hi = c;
        for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2; if ((tipRoots(m, K).length >= 3) === wantBelow) lo = m; else hi = m; }
        return (lo + hi) / 2;
      };
      if (f1 != null) f1 = refine(f1, true);
      if (f2 != null) f2 = refine(f2, false);
      return { up, down, mid, f1, f2 };
    }
    function update() {
      const K = kS.value, c = cS.value;
      if (!cache || cache.K !== K) { cache = sweep(K); cache.K = K; }
      const r = tipRoots(c, K);
      const x = r.length ? (hist.value === "up" ? r[r.length - 1] : r[0]) : 0;
      const fold = cache.f1 != null && cache.f2 != null;
      spec = {
        x: { min: 1, max: 3.5, label: "harvest pressure c (the conditions)" }, y: { min: 0, max: K, label: "resource x (the state)" }, legend: true,
        series: [
          { points: cache.up, color: "accent", label: "forward sweep" },
          { points: cache.down, color: "hi", dash: true, label: "backward sweep" },
          { points: cache.mid, color: "muted", width: 1.4, label: "unstable" },
        ],
        marks: fold ? [{ x: cache.f1, label: "F1 collapse", color: "bad" }, { x: cache.f2, label: "F2 recovery", color: "ok" }] : [],
        bands: fold ? [{ x0: cache.f2, x1: cache.f1, color: "warn", alpha: 0.1 }] : [],
        dots: [{ x: c, y: x, label: "now", color: "ink" }],
      };
      draw();
      stats.set("f1", fold ? QM.fixed(cache.f1, 2) : "none", fold ? "bad" : "");
      stats.set("f2", fold ? QM.fixed(cache.f2, 2) : "none", fold ? "good" : "");
      stats.set("w", fold ? QM.fixed(cache.f1 - cache.f2, 2) : "0");
      stats.set("x", QM.fixed(x, 2));
      if (!fold) { setVerdict(verdict, "good", "With $K = " + QM.fixed(K, 1) + "$ the curve of equilibria is not folded: every pressure has exactly one state, the forward and backward sweeps coincide, and the history does not matter. This is panel a or b of the lecture's figure. The fold appears above $K \\approx 5.2$: the same equations, other parameter values, a different kind of response."); return; }
      const between = c > cache.f2 && c < cache.f1;
      if (between) setVerdict(verdict, "warn", "At $c = " + QM.fixed(c, 2) + "$ there are <b>two stable states</b>, " + QM.fixed(r[r.length - 1], 2) + " and " + QM.fixed(r[0], 2) + ", separated by the unstable one at " + QM.fixed(r[1], 2) + ". The system is at <b>" + QM.fixed(x, 2) + "</b> only because of where it came from: that is hysteresis. A perturbation that carries the state across " + QM.fixed(r[1], 2) + " would also switch it.");
      else if (c >= cache.f1) setVerdict(verdict, "bad", "Above $c = " + QM.fixed(cache.f1, 2) + "$ (F1) only the depleted state exists: the resource has collapsed to " + QM.fixed(x, 2) + ". To get it back, the pressure must fall below $" + QM.fixed(cache.f2, 2) + "$ (F2), a cut of " + QM.fixed(c - cache.f2, 2) + " from here, not just back to " + QM.fixed(cache.f1, 2) + ".");
      else setVerdict(verdict, "good", "Below $c = " + QM.fixed(cache.f2, 2) + "$ (F2) only the healthy state exists (" + QM.fixed(x, 2) + "), whatever the history. Between " + QM.fixed(cache.f2, 2) + " and " + QM.fixed(cache.f1, 2) + " lies the zone where the past decides.");
    }
    kS.onchange = cS.onchange = hist.onchange = update;
    update();
  }

  /* --- 4. Early warning signals: variance and lag-1 autocorrelation before the collapse (slides 26 and 27) --- */
  function labEws(el) {
    const { controls, view } = QM.lab(el, {
      title: "Hearing the system wobble",
      hint: "The same textbook model with $K = 10$, now with noise, while the harvest pressure rises slowly from 1.0 as on the slide's figure. The standard deviation and the lag-1 autocorrelation are computed in a moving window on the detrended series.",
    });
    const sig = QM.slider(controls, { label: "Noise strength &sigma;", min: 0.02, max: 0.2, step: 0.01, value: 0.08, fmt: (v) => QM.fixed(v, 2) });
    const cEnd = QM.slider(controls, { label: "Pressure at the end of the run", min: 2, max: 3, step: 0.05, value: 2.7, fmt: (v) => QM.fixed(v, 2) });
    const win = QM.seg(controls, { label: "Window (time steps)", value: 250, options: [[100, "100"], [250, "250"], [400, "400"]] });
    let seed = 12;
    const btns = QM.btnRow(controls);
    QM.button(btns, "New noise", () => { seed += 1; update(); });
    const stats = QM.stats(view, [{ key: "sd", label: "s.d.: first window, last window" }, { key: "ar", label: "AR(1): first window, last window" }, { key: "tc", label: "Collapse at pressure" }]);
    const c1 = canvas("short"), c2 = canvas("short"), c3 = canvas("short");
    view.append(panel("State", c1), panel("Standard deviation in the window", c2), panel("Lag-1 autocorrelation in the window", c3));
    const verdict = verdictBox(view);
    let s1 = { series: [] }, s2 = { series: [] }, s3 = { series: [] };
    const d1 = QM.plot(c1, () => s1), d2 = QM.plot(c2, () => s2), d3 = QM.plot(c3, () => s3);
    const K = 10, N = 2000, SUB = 10, DT = 0.1;
    function update() {
      const rand = QM.rng(seed * 7919 + 1), sigma = sig.value, c0 = 1, c1v = cEnd.value, W = win.value;
      const xs = [], cs = [];
      let x = tipRoots(c0, K).pop();
      for (let i = 0; i < N; i++) {
        const c = c0 + ((c1v - c0) * i) / (N - 1);
        xs.push(x); cs.push(c);
        for (let k = 0; k < SUB; k++) x = Math.max(0.01, x + tipF(x, c, K) * DT + sigma * Math.sqrt(DT) * QM.gauss(rand));
      }
      let coll = xs.findIndex((v) => v < 2);
      const end = coll === -1 ? N : coll;
      // detrend with a centred moving average of 51 points
      const res = [];
      for (let i = 0; i < end; i++) {
        let s = 0, n = 0;
        for (let j = Math.max(0, i - 25); j <= Math.min(end - 1, i + 25); j++) { s += xs[j]; n++; }
        res.push(xs[i] - s / n);
      }
      const sdPts = [], arPts = [], sdTh = [], arTh = [];
      for (let i = W; i <= end; i += 5) {
        let m = 0;
        for (let j = i - W; j < i; j++) m += res[j];
        m /= W;
        let v = 0, cov = 0;
        for (let j = i - W; j < i; j++) { v += (res[j] - m) * (res[j] - m); if (j > i - W) cov += (res[j] - m) * (res[j - 1] - m); }
        sdPts.push([cs[i - 1], Math.sqrt(v / W)]);
        arPts.push([cs[i - 1], v > 0 ? cov / v : 0]);
      }
      for (let i = 0; i <= 200; i++) {
        const c = c0 + ((Math.min(c1v, 2.6) - c0) * i) / 200;
        const xe = tipRoots(c, K).pop();
        const lam = -tipDf(xe, c, K);
        if (lam > 0.01) { sdTh.push([c, sigma / Math.sqrt(2 * lam)]); arTh.push([c, Math.exp(-lam)]); }
      }
      const collC = coll === -1 ? null : cs[coll];
      const marks = collC == null ? [] : [{ x: collC, label: "collapse", color: "bad" }];
      const xAxis = { min: c0, max: c1v, label: "harvest pressure c (rising over time)" };
      s1 = { x: xAxis, y: { min: 0, max: 10, label: "state x" }, series: [{ points: xs.map((v, i) => [cs[i], v]), color: "accent", width: 1.2 }], marks };
      s2 = { x: xAxis, y: { min: 0, label: "s.d." }, legend: true, series: [{ points: sdPts, color: "tech", label: "measured" }, { points: sdTh, color: "muted", dash: true, label: "theory" }], marks };
      s3 = { x: xAxis, y: { min: 0, max: 1, label: "AR(1)" }, legend: true, series: [{ points: arPts, color: "hi", label: "measured" }, { points: arTh, color: "muted", dash: true, label: "theory" }], marks };
      d1(); d2(); d3();
      if (!sdPts.length) {
        stats.set("sd", "-"); stats.set("ar", "-"); stats.set("tc", collC == null ? "none" : QM.fixed(collC, 2), "bad");
        setVerdict(verdict, "warn", "The system collapsed before one full window of data was available, so no indicator could be computed. This is the practical weakness of early warning signals: they need a long, dense time series before the shift."); return;
      }
      const a = sdPts[0][1], b = sdPts[sdPts.length - 1][1], p = arPts[0][1], q = arPts[arPts.length - 1][1];
      stats.set("sd", QM.fixed(a, 3) + ", " + QM.fixed(b, 3), b > a ? "warn" : "");
      stats.set("ar", QM.fixed(p, 2) + ", " + QM.fixed(q, 2), q > p ? "warn" : "");
      stats.set("tc", collC == null ? "no collapse" : QM.fixed(collC, 2), collC == null ? "good" : "bad");
      let txt = "From the first to the last window the standard deviation goes from " + QM.fixed(a, 3) + " to " + QM.fixed(b, 3) + " (a factor of " + QM.fixed(b / a, 1) + ") and the lag-1 autocorrelation from " + QM.fixed(p, 2) + " to " + QM.fixed(q, 2) + ". ";
      txt += b > a && q > p ? "Both rise as the pressure approaches the fold at $c \\approx 2.60$: the system is pulled back more weakly, so it wanders further and remembers longer. " : "The rise is not clear in this run: with a short window or little data the estimates are too rough. ";
      txt += collC == null ? "The run ends before a collapse, yet the trend already shows the loss of resilience." : "The collapse comes at $c = " + QM.fixed(collC, 2) + "$" + (collC < 2.55 ? ", before the deterministic tipping point: noise can push the state across the unstable border early." : ", close to the deterministic tipping point.");
      txt += " The dashed lines are the theory for small noise, $\\sigma/\\sqrt{2\\lambda}$ and $e^{-\\lambda}$ with $\\lambda = -f'(x^*)$.";
      setVerdict(verdict, collC == null ? "" : "warn", txt);
    }
    sig.onchange = cEnd.onchange = win.onchange = update;
    update();
  }

  /* --- 5. A levy with dampening and a re-shock (slide 35). Only the 80% reduction, 2015 and 2021 come from the
         slide; the long-run level, the dampening rate and the re-shock strength are illustrative. --- */
  function labLevy(el) {
    const { controls, view } = QM.lab(el, {
      title: "The bag levy: a shock that fades",
      hint: "From the slide: a 5p levy in 2015, about 80% fewer bags, a rise to 10p in 2021 \"partly to re-shock the system\". The dampening curve is an illustration, $e(t) = e_\\infty + (e_0 - e_\\infty)e^{-d\\,t}$, with values you choose.",
    });
    const e0S = QM.slider(controls, { label: "Initial reduction $e_0$", min: 20, max: 95, step: 1, value: 80, fmt: (v) => v + "%" });
    const eInfS = QM.slider(controls, { label: "Long-run reduction $e_\\infty$ (illustrative)", min: 0, max: 95, step: 1, value: 60, fmt: (v) => v + "%" });
    const dS = QM.slider(controls, { label: "Dampening rate $d$ per year (illustrative)", min: 0, max: 1, step: 0.05, value: 0.25, fmt: (v) => QM.fixed(v, 2) });
    const reS = QM.slider(controls, { label: "Re-shock in 2021: share of the lost effect restored", min: 0, max: 100, step: 5, value: 100, fmt: (v) => v + "%" });
    const stats = QM.stats(view, [{ key: "b20", label: "Reduction just before the 2021 rise" }, { key: "b21", label: "Reduction just after it" }, { key: "b30", label: "Reduction in 2030" }, { key: "cum", label: "Extra bag-years avoided by the re-shock, 2021 to 2030" }]);
    const c = canvas();
    view.append(c);
    const verdict = verdictBox(view);
    let spec = { series: [] };
    const draw = QM.plot(c, () => spec);
    function update() {
      const e0 = e0S.value / 100, eInf = Math.min(eInfS.value, e0S.value) / 100, d = dS.value, re = reS.value / 100;
      const base = (t) => (t < 2015 ? 0 : eInf + (e0 - eInf) * Math.exp(-d * (t - 2015)));
      const before = base(2021), after = before + re * (e0 - before);
      const shocked = (t) => (t < 2021 ? base(t) : eInf + (after - eInf) * Math.exp(-d * (t - 2021)));
      const p1 = [], p2 = [];
      let extra = 0;
      for (let i = 0; i <= 170; i++) {
        const t = 2013 + i * 0.1;
        p1.push([t, 100 * (1 - base(t))]); p2.push([t, 100 * (1 - shocked(t))]);
        if (t >= 2021 && t < 2030) extra += (shocked(t) - base(t)) * 0.1;
      }
      spec = {
        x: { min: 2013, max: 2030, label: "year", fmt: (v) => String(Math.round(v)) }, y: { min: 0, max: 105, label: "bags used (before the levy = 100)" }, legend: true,
        series: [{ points: p1, color: "muted", dash: true, label: "5p only" }, { points: p2, color: "accent", label: "with the 10p re-shock" }],
        marks: [{ x: 2015, label: "5p levy", color: "tech" }, { x: 2021, label: "10p", color: "hi" }],
      };
      draw();
      stats.set("b20", pct0(before)); stats.set("b21", pct0(after), "good"); stats.set("b30", pct0(shocked(2030))); stats.set("cum", QM.fixed(extra, 2));
      setVerdict(verdict, "", "The first shock cuts bag use by " + pct0(e0) + ". By 2021 the reduction has faded to " + pct0(before) + (eInfS.value > e0S.value ? " (the long-run level cannot exceed the initial effect, so it was capped)" : "") + ". The rise to 10p lifts it to " + pct0(after) + ", and the same dampening starts again, towards " + pct0(eInf) + ". Over 2021 to 2030 the re-shock avoids " + QM.fixed(extra, 2) + " times one pre-levy year of bags. " + (d === 0 ? "With no dampening there is nothing to restore, and a re-shock would be pointless." : "A single intervention is an event; keeping the effect needs either a lasting change of habit (a high $e_\\infty$) or repeated shocks."));
    }
    e0S.onchange = eInfS.onchange = dS.onchange = reS.onchange = update;
    update();
  }

  /* --- 6. Loop polarity: count the minus links (exercise guide, section 4) --- */
  function labLoops(el) {
    const { controls, view } = QM.lab(el, {
      title: "Reinforcing or balancing? Count the minus links",
      hint: "Pick one of the nine loops of the coastal fishery diagram. The signs are the guide's. Flip a sign to see how one link changes the character of the whole loop.",
    });
    const sel = QM.select(controls, { label: "Loop", options: LOOPS.map((l) => [l.id, l.id + " " + l.name]), value: "B3" });
    const btns = QM.btnRow(controls);
    let signs = [];
    QM.button(btns, "Reset to the guide's signs", () => { load(); });
    const note = h("p", { class: "lab-hint" });
    controls.append(note);
    const stats = QM.stats(view, [{ key: "n", label: "Links in the loop" }, { key: "m", label: "Minus links" }, { key: "k", label: "Loop type" }]);
    const list = h("div", { class: "st-links" });
    view.append(list);
    const verdict = verdictBox(view);
    function loop() { return LOOPS.find((l) => l.id === sel.value) || LOOPS[0]; }
    function load() { signs = loop().links.map((l) => l[2]); render(); }
    function render() {
      const L = loop();
      list.innerHTML = "";
      L.links.forEach((lk, i) => {
        const b = h("button", { type: "button", class: "btn sm st-sign " + (signs[i] > 0 ? "plus" : "minus"), text: signs[i] > 0 ? "+" : "-", "aria-label": "Flip the sign of the link from " + lk[0] + " to " + lk[1], onclick: () => { signs[i] = -signs[i]; render(); } });
        list.append(h("div", { class: "st-link" }, [h("span", { class: "st-node", text: lk[0] }), h("span", { class: "st-arrow", text: "→" }), b, h("span", { class: "st-arrow", text: "→" }), h("span", { class: "st-node", text: lk[1] }),
          h("span", { class: "st-say", text: signs[i] > 0 ? "same direction" : "opposite direction" })]));
      });
      const minus = signs.filter((s) => s < 0).length;
      const kind = minus % 2 === 0 ? "R" : "B";
      const changed = signs.some((s, i) => s !== L.links[i][2]);
      stats.set("n", String(L.links.length));
      stats.set("m", String(minus), minus % 2 ? "lo" : "hi");
      stats.set("k", kind === "R" ? "Reinforcing" : "Balancing", kind === "R" ? "warn" : "good");
      note.textContent = L.id + " " + L.name + ": " + L.means;
      let txt = "<b>" + minus + "</b> minus link" + (minus === 1 ? "" : "s") + ": " + (minus % 2 === 0 ? "an even number, so a change comes back in the <b>same</b> direction and feeds itself. The loop is <b>reinforcing</b>." : "an odd number, so a change comes back in the <b>opposite</b> direction and is counteracted. The loop is <b>balancing</b>.");
      txt += changed ? " You flipped " + signs.filter((s, i) => s !== L.links[i][2]).length + " sign(s); the guide labels this loop " + L.id + (kind === L.kind ? ", and the type is unchanged because you flipped an even number." : ", so with your signs it has changed type.") : " This matches the guide's label " + L.id + ".";
      setVerdict(verdict, kind === "R" ? "warn" : "good", txt);
    }
    sel.onchange = load;
    load();
  }

  /* --- 7. Defect or comply: the 1000 unit fine against a ticket of about 30 (slide 49). The gain per tour, the
         detection probability and the number of tours are illustrative; this is not the published model. --- */
  function labDefect(el) {
    const { controls, view } = QM.lab(el, {
      title: "Does it pay to overstay with the animals?",
      hint: "From the slide: a detected defector loses 1000 units; a ticket is about 30 units. Everything else here is an illustration: each tour a defecting operator gains some extra income and is detected with some probability. 400 operator-years are simulated.",
    });
    const gS = QM.slider(controls, { label: "Extra income per tour from defecting", min: 0, max: 150, step: 5, value: 50, fmt: (v) => v + " units (" + QM.fixed(v / 30, 1) + " tickets)" });
    const pS = QM.slider(controls, { label: "Probability of detection per tour", min: 0, max: 30, step: 0.5, value: 3, fmt: (v) => QM.fixed(v, 1) + "%" });
    const fS = QM.slider(controls, { label: "Fine when detected", min: 0, max: 2000, step: 50, value: 1000, fmt: (v) => QM.fixed(v) + " units" });
    const nS = QM.slider(controls, { label: "Tours per year", min: 50, max: 365, step: 5, value: 200 });
    let seed = 3;
    QM.button(QM.btnRow(controls), "New random seasons", () => { seed += 1; update(); });
    const stats = QM.stats(view, [{ key: "ev", label: "Expected net gain per tour" }, { key: "be", label: "Break-even detection probability" }, { key: "mean", label: "Mean net gain per year (simulated)" }, { key: "loss", label: "Operator-years that end worse than complying" }]);
    const c = canvas();
    view.append(c);
    const verdict = verdictBox(view);
    let spec = { bars: [] };
    const draw = QM.bars(c, () => spec);
    function update() {
      const g = gS.value, p = pS.value / 100, F = fS.value, n = nS.value;
      const rand = QM.rng(seed * 104729 + 5);
      const nets = [];
      for (let o = 0; o < 400; o++) {
        let k = 0;
        for (let i = 0; i < n; i++) if (rand() < p) k++;
        nets.push(n * g - k * F);
      }
      const lo = Math.min.apply(null, nets), hi = Math.max.apply(null, nets);
      const bins = 11, wdt = (hi - lo) / bins || 1;
      const counts = new Array(bins).fill(0);
      nets.forEach((v) => counts[Math.min(bins - 1, Math.floor((v - lo) / wdt))]++);
      spec = {
        bars: counts.map((cnt, i) => { const mid = lo + (i + 0.5) * wdt; return { label: QM.fmt(mid, 2, { plain: true }), value: cnt, color: mid < 0 ? "bad" : "ok" }; }),
        y: { min: 0, label: "operator-years (of 400)" }, values: false,
      };
      draw();
      const ev = g - p * F, mean = nets.reduce((a, b) => a + b, 0) / nets.length, loss = nets.filter((v) => v < 0).length / nets.length;
      stats.set("ev", (ev >= 0 ? "+" : "") + QM.fixed(ev, 1) + " units", ev > 0 ? "bad" : "good");
      stats.set("be", F > 0 ? QM.fixed((100 * g) / F, 1) + "%" : "none");
      stats.set("mean", QM.fixed(mean, 0) + " units");
      stats.set("loss", pct0(loss));
      setVerdict(verdict, ev > 0 ? "bad" : "good", "Expected net gain per tour $= g - pF = " + g + " - " + QM.fixed(p, 3) + " \\times " + F + " = " + QM.fixed(ev, 1) + "$ units. " + (ev > 0 ? "Defecting pays on average, so a rational operator overstays and the wildlife carries the cost. " : "Defecting loses on average, so the rule holds for operators who know the odds. ") + "The histogram shows why averages are not enough: " + pct0(loss) + " of the simulated defector-years end below zero and the rest above, purely by luck in being caught" + (ev > 0 && loss > 0.05 ? ", so a cautious (pessimist) operator may still comply" : ev <= 0 && loss < 0.95 ? ", so an optimist may still gamble" : "") + ". That spread, and operators who judge the odds differently, is what the agent-based model simulates and what a single equation would miss.");
    }
    gS.onchange = pS.onchange = fS.onchange = nS.onchange = update;
    update();
  }

  /* --- 8. The coastal fishery social-ecological system (exercise guide sections 5 to 8; the Insight Maker file) --- */
  // Sliders: the starred variables of the guide, with the slider ranges stored in the Insight Maker file.
  const FISH_SLIDERS = [
    { group: "Governance", key: "delay", label: "Perception Delay (years)", min: 0.5, max: 10, step: 0.5, dec: 1 },
    { group: "Governance", key: "sensitivity", label: "Policy Sensitivity", min: 0, max: 5, step: 0.25, dec: 2 },
    { group: "Governance", key: "threshold", label: "Political Threshold (boats)", min: 10, max: 100, step: 5, dec: 0 },
    { group: "Governance", key: "enforcement", label: "Enforcement", min: 0, max: 1, step: 0.05, dec: 2 },
    { group: "Governance", key: "evasion", label: "Evasion Propensity", min: 0, max: 1, step: 0.05, dec: 2 },
    { group: "Governance", key: "protectedFrac", label: "Protected Fraction", min: 0, max: 0.5, step: 0.05, dec: 2 },
    { group: "Tourism", key: "tourism", label: "Tourism Potential", min: 0, max: 15000, step: 500, dec: 0 },
    { group: "Tourism", key: "consWeight", label: "Conservation Weight", min: 0, max: 1, step: 0.05, dec: 2 },
    { group: "Markets, fleet and technology", key: "elasticity", label: "Price Elasticity", min: 0, max: 1.5, step: 0.1, dec: 1 },
    { group: "Markets, fleet and technology", key: "reinvest", label: "Reinvestment Fraction", min: 0, max: 1, step: 0.05, dec: 2 },
    { group: "Markets, fleet and technology", key: "innovation", label: "Innovation Rate", min: 0, max: 0.08, step: 0.005, dec: 3 },
    { group: "Ecology", key: "growth", label: "Growth Rate", min: 0.1, max: 1, step: 0.05, dec: 2 },
    { group: "Ecology", key: "recovery", label: "Recovery Rate", min: 0, max: 0.5, step: 0.01, dec: 2 },
    { group: "Ecology", key: "damage", label: "Damage per Tonne", min: 0, max: 0.002, step: 0.0001, dec: 4 },
  ];
  const FISH_NAMES = { policyOn: "Policy On", shock: "Price Shock = Step(20, 100)", buyback: "Buyback = Pulse(30, 5, 1)" };
  FISH_SLIDERS.forEach((s) => { FISH_NAMES[s.key] = s.label.replace(/ \(.*\)$/, ""); });
  function fishSettings(set) {
    const ks = Object.keys(set);
    if (!ks.length) return "all defaults";
    return ks.map((k) => (k === "shock" || k === "buyback" ? FISH_NAMES[k] : FISH_NAMES[k] + " = " + set[k])).join("; ");
  }
  function fishRound(r) { return [QM.fixed(r.fish100, 1), QM.fixed(r.minFish, 1), QM.fixed(r.boats100, 1), QM.fixed(r.cum, 0), QM.fixed(100 * r.illegalShare, 0) + "%"]; }
  function fishRef(ref) { return [QM.fixed(ref[0], 1), QM.fixed(ref[1], 1), QM.fixed(ref[2], 1), QM.fixed(ref[3], 0), ref[4] + "%"]; }

  function labFishery(el) {
    const { controls, view } = QM.lab(el, {
      title: "The coastal fishery model, running in your browser",
      hint: "The exact model of the Insight Maker file: 4 stocks, 7 flows, RK4 with a step of 0.25 years over 100 years. Pick a scenario of the guide or move the starred variables yourself. Tourism Potential starts at the guide's 3000 (the file itself ships with 1000).",
    });
    const sel = QM.select(controls, { label: "Scenario of the guide", options: FISH_SCEN.map((s) => [s.id, s.id + ": " + s.name]).concat([["custom", "Custom settings"]]), value: "S1" });
    const policy = QM.toggle(controls, { label: "Policy On (adaptive quota management)", value: false });
    const shock = QM.toggle(controls, { label: "Price Shock: Step(20, 100)", value: false });
    const buyback = QM.toggle(controls, { label: "Buyback: Pulse(30, 5, 1)", value: false });
    const sl = {};
    let grp = null, grpName = "";
    FISH_SLIDERS.forEach((d) => {
      if (d.group !== grpName) { grp = QM.group(controls, d.group); grpName = d.group; }
      sl[d.key] = QM.slider(grp, { label: d.label, min: d.min, max: d.max, step: d.step, value: FISH_DEF[d.key], fmt: (v) => QM.fixed(v, d.dec) });
    });
    const stats = QM.stats(view, [
      { key: "f", label: "Fish at year 100" }, { key: "m", label: "Minimum fish" }, { key: "b", label: "Boats at year 100" },
      { key: "c", label: "Cumulative catch" }, { key: "i", label: "Illegal share of catch" },
    ]);
    const refLine = h("p", { class: "st-ref" });
    view.append(refLine);
    const cs = [canvas("short"), canvas("short"), canvas("short"), canvas("short"), canvas("short"), canvas("short")];
    const grid = h("div", { class: "split" }, [
      panel("Fish stock (t)", cs[0]), panel("Harvest (t per year)", cs[1]), panel("Boats", cs[2]),
      panel("Technology (catchability multiplier)", cs[3]), panel("Habitat, tourism share, restriction (0 to 1)", cs[4]), panel("Profit per boat", cs[5]),
    ]);
    view.append(grid);
    const verdict = verdictBox(view);
    const specs = cs.map(() => ({ series: [] }));
    const draws = cs.map((c, i) => QM.plot(c, () => specs[i]));
    function params() {
      const p = { policyOn: policy.value ? 1 : 0, shock: shock.value ? 1 : 0, buyback: buyback.value ? 1 : 0 };
      FISH_SLIDERS.forEach((d) => { p[d.key] = sl[d.key].value; });
      return p;
    }
    function applyScenario() {
      const s = FISH_SCEN.find((x) => x.id === sel.value);
      if (!s) return;
      const p = Object.assign({}, FISH_DEF, s.set);
      policy.set(!!p.policyOn, true); shock.set(!!p.shock, true); buyback.set(!!p.buyback, true);
      FISH_SLIDERS.forEach((d) => sl[d.key].set(p[d.key]));
    }
    function matching(p) {
      return FISH_SCEN.find((s) => { const q = Object.assign({}, FISH_DEF, s.set); return Object.keys(p).every((k) => Math.abs(p[k] - q[k]) < 1e-9); });
    }
    function update() {
      const p = params();
      const r = fishRun(p);
      const rows = r.rows, xa = { min: 0, max: 100, label: "year" };
      const col = (f) => rows.filter((x, i) => i % 2 === 0).map((x) => [x.t, f(x)]);
      specs[0] = { x: xa, y: { min: 0, max: 1000 }, legend: true, series: [{ points: col((x) => x.fish), color: "accent", label: "fish" }, { points: col((x) => x.capacity), color: "muted", width: 1.3, label: "carrying capacity" }].concat(p.policyOn ? [{ points: col((x) => x.perceived), color: "hi", dash: true, label: "perceived" }] : []), marks: [{ y: 500, label: "target 500", color: "muted" }] };
      specs[1] = { x: xa, y: { min: 0 }, legend: true, series: [{ points: col((x) => x.harvest), color: "tech", label: "total" }, { points: col((x) => x.illegal), color: "bad", label: "illegal" }] };
      specs[2] = { x: xa, y: { min: 0 }, series: [{ points: col((x) => x.boats), color: "formal" }] };
      specs[3] = { x: xa, y: { min: 0 }, series: [{ points: col((x) => x.tech), color: "warn" }] };
      specs[4] = { x: xa, y: { min: 0, max: 1 }, legend: true, series: [{ points: col((x) => x.hab), color: "ok", label: "habitat" }, { points: col((x) => x.tourismShare), color: "hi", label: "tourism share" }, { points: col((x) => x.restriction), color: "bad", dash: true, label: "restriction" }] };
      specs[5] = { x: xa, series: [{ points: col((x) => x.profit), color: "accent" }], marks: [{ y: 0, color: "muted" }] };
      draws.forEach((d) => d());
      const last = rows[rows.length - 1], y90 = rows[360];
      const out = fishRound(r);
      stats.set("f", out[0] + " t", r.fish100 < 100 ? "bad" : r.fish100 >= 400 ? "good" : "warn");
      stats.set("m", out[1] + " t");
      stats.set("b", out[2], r.boats100 < 3 ? "bad" : "");
      stats.set("c", out[3] + " t");
      stats.set("i", out[4], r.illegalShare > 0.3 ? "bad" : "");
      const m = matching(p);
      if (m) {
        if (sel.value !== m.id) sel.set(m.id, true);
        const ref = fishRef(m.ref), same = ref.every((v, i) => v === out[i]);
        refLine.innerHTML = "Guide, section 9, " + m.id + ": " + ref[0] + " t, " + ref[1] + " t, " + ref[2] + " boats, " + ref[3] + " t, " + ref[4] + ". " + (same ? "<b>This run matches all five.</b>" : "<b>This run differs.</b>");
      } else {
        if (sel.value !== "custom") sel.set("custom", true);
        refLine.textContent = "Custom settings: no reference result in the guide." + (p.tourism === 1000 ? " (Tourism Potential 1000 is the value stored in the Insight Maker file.)" : "");
      }
      const trend = last.fish - y90.fish;
      let tone = "warn", txt;
      if (r.fish100 < 1) { tone = "bad"; txt = "<b>Fished to extinction.</b> The stock ends at " + out[0] + " t. Nothing stopped the fleet while fishing was still profitable."; }
      else if (r.fish100 < 100) { tone = "bad"; txt = "<b>Collapse.</b> The stock ends at " + out[0] + " t, far below the managers' target of 500 t, and the fleet lands only " + QM.fixed(last.harvest, 1) + " t a year at the end (it started at 80)."; }
      else if (r.boats100 < 3 && r.fish100 > 700) { tone = "warn"; txt = "<b>Conservation lock-in.</b> The stock is almost pristine (" + out[0] + " t), but only " + out[2] + " boats are left landing " + QM.fixed(last.harvest, 1) + " t a year. Ecologically a success, socially and economically the fishery is gone."; }
      else if (r.fish100 >= 400 && last.harvest > 30) { tone = "good"; txt = "<b>A lasting fishery.</b> The stock ends at " + out[0] + " t, near or above the target, with " + out[2] + " boats landing " + QM.fixed(last.harvest, 1) + " t a year."; }
      else { txt = "<b>Depleted but persisting.</b> The stock ends at " + out[0] + " t, below the target of 500 t, with " + out[2] + " boats landing " + QM.fixed(last.harvest, 1) + " t a year."; }
      txt += " Cumulative catch over the century: " + out[3] + " t" + (r.illegalShare > 0.005 ? ", of which " + out[4] + " illegal" : "") + ".";
      if (Math.abs(trend) > 1) txt += " The stock is still " + (trend < 0 ? "falling" : "rising") + " at year 100 (" + QM.fixed(trend, 1) + " t over the last ten years), so year 100 is not an equilibrium.";
      txt += " Technology ends at " + QM.fixed(last.tech, 2) + " times the starting catchability and habitat quality at " + QM.fixed(last.hab, 2) + ".";
      if (r.illegalShare > 0.3) txt += " With " + out[4] + " of the catch illegal, the quotas are stricter on paper than at sea: raise Enforcement and compare.";
      setVerdict(verdict, tone, txt);
    }
    sel.onchange = () => { applyScenario(); update(); };
    policy.onchange = shock.onchange = buyback.onchange = update;
    FISH_SLIDERS.forEach((d) => { sl[d.key].onchange = update; });
    applyScenario();
    update();
  }

  /* --- 9. All scenarios side by side, checked against the guide's table (section 9) --- */
  function labScenarios(el) {
    const { controls, view } = QM.lab(el, {
      title: "The guide's results table, recomputed",
      hint: "All 18 runs of the guide's summary table are simulated here and compared with the printed values. Choose the outcome to chart, and try the Tourism Potential stored in the model file instead of the guide's.",
    });
    const metric = QM.select(controls, { label: "Chart", value: "0", options: [["0", "Fish at year 100 (t)"], ["1", "Minimum fish (t)"], ["2", "Boats at year 100"], ["3", "Cumulative catch (t)"], ["4", "Illegal share (%)"]] });
    const tour = QM.seg(controls, { label: "Default Tourism Potential", value: 3000, options: [[3000, "3000 (guide)"], [1000, "1000 (file)"]] });
    const c = canvas("tall");
    view.append(c);
    const tbl = h("div", { class: "table-wrap" });
    view.append(tbl);
    const verdict = verdictBox(view);
    let spec = { bars: [] };
    const draw = QM.bars(c, () => spec);
    const cache = {};
    function runs(t) {
      if (!cache[t]) cache[t] = FISH_SCEN.map((s) => fishRun(Object.assign({ tourism: t }, s.set)));
      return cache[t];
    }
    function update() {
      const rs = runs(tour.value), k = Number(metric.value);
      const val = (r) => [r.fish100, r.minFish, r.boats100, r.cum, 100 * r.illegalShare][k];
      spec = { bars: FISH_SCEN.map((s, i) => ({ label: s.id, value: val(rs[i]), color: s.set.policyOn ? "tech" : "hi" })), y: { min: 0, label: ["tonnes", "tonnes", "boats", "tonnes", "% of catch"][k] }, values: false };
      draw();
      let ok = 0, rowsHtml = "";
      FISH_SCEN.forEach((s, i) => {
        const mine = fishRound(rs[i]), ref = fishRef(s.ref);
        const cells = mine.map((v, j) => { const good = v === ref[j]; if (good) ok++; return "<td class='num" + (good ? "" : " st-diff") + "'>" + v + (good ? "" : "<br><span class='st-was'>guide " + ref[j] + "</span>") + "</td>"; }).join("");
        rowsHtml += "<tr><td class='mono'>" + s.id + "</td><td>" + s.name + "<br><span class='st-was'>" + fishSettings(s.set) + "</span></td>" + cells + "</tr>";
      });
      tbl.innerHTML = "<table class='dt'><thead><tr><th>ID</th><th>Scenario and settings</th><th class='num'>Fish yr 100 (t)</th><th class='num'>Min fish (t)</th><th class='num'>Boats yr 100</th><th class='num'>Cum. catch (t)</th><th class='num'>Illegal</th></tr></thead><tbody>" + rowsHtml + "</tbody></table>";
      const total = FISH_SCEN.length * 5;
      if (tour.value === 3000) setVerdict(verdict, ok === total ? "good" : "warn", "<b>" + ok + " of " + total + "</b> values equal the guide's table to its printed precision. Orange bars are open-access runs, blue bars have quotas switched on. Notice that the highest stock (S8) comes with one of the lowest catches, and that the highest cumulative catch (S6a, no technology growth) is an open-access run: which run is \"most sustainable\" depends on what you decide to track.");
      else setVerdict(verdict, "warn", "With Tourism Potential 1000, the value stored in the model file, <b>" + ok + " of " + total + "</b> values equal the guide's table. The open-access runs are unchanged (tourism only acts through quotas), but every run with Policy On differs, most of all the combined package S8. So if your Insight Maker results do not match the guide, set the Tourism Potential slider to 3000 first.");
    }
    metric.onchange = tour.onchange = update;
    update();
  }

  QM.boot("sustainability-transitions", {
    "mcda": labMcda,
    "lcsa-wheel": labWheel,
    "hysteresis": labHysteresis,
    "early-warning": labEws,
    "levy": labLevy,
    "loop-polarity": labLoops,
    "defect": labDefect,
    "fishery": labFishery,
    "scenario-table": labScenarios,
  }, QUIZ);
})();
