/* Week 1, Problems, relevance and obligations: the quiz bank and the interactive labs of this page.
   Data used by the labs comes from the course material (the source is cited next to each constant).
   Week 1 has no exercise spreadsheet; the numbers come from the slides, the Steffen et al. (2018) paper
   and the EU taxonomy web page. Values marked "background" are well-known facts from outside the course. */
(function () {
  "use strict";
  const h = QM.h;
  const fmt = QM.fmt;

  /* =====================================================================
     Data from the course material
     ===================================================================== */

  // SDG progress, video lecture 1, slide 8 (UN SDG Report 2025 figure, embedded as ppt/media/image6.png).
  // Shares of each goal's assessed targets, read off the stacked bars pixel by pixel; every bar resolves
  // into exact fractions k/n, stored here as [on track, moderate, marginal, stagnation, regression] / n.
  // Tile status and trend arrow from the dashboard on the same slide (ppt/media/image4.png).
  // Layer from the "wedding cake" on slide 7: planet, people, prosperity, partnership.
  const SDG = [
    { n: 1, name: "No poverty", layer: "people", status: "significant", trend: "stagnating", k: [0, 1, 4, 0, 1], of: 6 },
    { n: 2, name: "Zero hunger", layer: "people", status: "major", trend: "stagnating", k: [1, 2, 0, 1, 3], of: 7 },
    { n: 3, name: "Good health and well-being", layer: "people", status: "major", trend: "improving", k: [1, 3, 6, 2, 0], of: 12 },
    { n: 4, name: "Quality education", layer: "people", status: "significant", trend: "stagnating", k: [1, 1, 1, 3, 1], of: 7 },
    { n: 5, name: "Gender equality", layer: "people", status: "significant", trend: "improving", k: [0, 2, 3, 0, 0], of: 5 },
    { n: 6, name: "Clean water and sanitation", layer: "planet", status: "significant", trend: "stagnating", k: [0, 1, 3, 3, 1], of: 8 },
    { n: 7, name: "Affordable and clean energy", layer: "people", status: "significant", trend: "improving", k: [2, 2, 1, 0, 0], of: 5 },
    { n: 8, name: "Decent work and economic growth", layer: "prosperity", status: "significant", trend: "stagnating", k: [1, 1, 1, 1, 2], of: 6 },
    { n: 9, name: "Industry, innovation and infrastructure", layer: "prosperity", status: "significant", trend: "improving", k: [2, 3, 0, 1, 1], of: 7 },
    { n: 10, name: "Reduced inequalities", layer: "prosperity", status: "significant", trend: "nodata", k: [1, 1, 3, 2, 3], of: 10 },
    { n: 11, name: "Sustainable cities and communities", layer: "people", status: "major", trend: "stagnating", k: [2, 0, 2, 1, 0], of: 5 },
    { n: 12, name: "Responsible consumption and production", layer: "prosperity", status: "significant", trend: "stagnating", k: [4, 0, 2, 1, 3], of: 10 },
    { n: 13, name: "Climate action", layer: "planet", status: "significant", trend: "stagnating", k: [1, 0, 2, 0, 0], of: 3 },
    { n: 14, name: "Life below water", layer: "planet", status: "major", trend: "stagnating", k: [2, 1, 3, 0, 4], of: 10 },
    { n: 15, name: "Life on land", layer: "planet", status: "major", trend: "stagnating", k: [1, 0, 2, 1, 1], of: 5 },
    { n: 16, name: "Peace, justice and strong institutions", layer: "people", status: "major", trend: "stagnating", k: [0, 1, 3, 2, 1], of: 7 },
    { n: 17, name: "Partnerships for the goals", layer: "partnership", status: "significant", trend: "stagnating", k: [4, 3, 4, 3, 1], of: 15 },
  ];
  const SDG_CATS = [
    { label: "On track", color: "#2e9a47" },
    { label: "Moderate", color: "#fbb613" },
    { label: "Marginal", color: "#f2cf86" },
    { label: "Stagnation", color: "#f5a397" },
    { label: "Regression", color: "#ea1c2c" },
  ];

  // IEA (2019) Figure 11, video lecture 1 slide 14 (ppt/media/image11.png): demand index, 1971 = 100.
  // Values read off the chart by colour at the plotted pixel positions (approximate, +/- 10 index points).
  const IEA_YEARS = [1971, 1975, 1980, 1985, 1990, 1995, 2000, 2005, 2010, 2015, 2017];
  const IEA = {
    plastic: [100, 128, 180, 235, 315, 416, 565, 701, 813, 982, 1068],
    cement: [100, 113, 137, 160, 192, 234, 269, 386, 535, 666, 665],
    aluminium: [100, 123, 149, 150, 184, 190, 235, 309, 405, 564, 580],
    steel: [100, 110, 120, 120, 129, 129, 144, 196, 246, 280, 290],
    gdp: [100, 119, 140, 160, 195, 216, 260, 317, 376, 451, 480],
    population: [100, 105, 115, 125, 140, 152, 162, 172, 183, 194, 199],
  };

  // "How long will it last?" infographic, video lecture 1 slide 15 (ppt/media/image12.jpeg; Reller, Graedel).
  // [name, US consumption per capita 2006 in kg, years left at today's rate, years left at half the US rate,
  //  share of consumption met by recycled material in % (null = not given)]
  const METALS = [
    ["Aluminium", 20.3, 1027, 510, 49],
    ["Antimony", 0.092, 30, 13, null],
    ["Chromium", 1.7, 143, 40, 25],
    ["Copper", 8.1, 61, 38, 31],
    ["Gold", 0.0006, 45, 36, 43],
    ["Indium", 0.00042, 13, 4, 0],
    ["Lead", 5.3, 42, 8, 72],
    ["Nickel", 0.753, 90, 57, 35],
    ["Phosphorus", 107, 345, 142, 0],
    ["Platinum", 0.00058, 360, 42, 0],
    ["Silver", 0.02, 29, 9, 16],
    ["Tantalum", 0.002, 116, 20, 20],
    ["Tin", 0.193, 40, 17, 26],
    ["Uranium", 0.076, 59, 19, 0],
    ["Zinc", 4.5, 46, 34, 26],
  ];
  const WORLD_POP_2007 = 6.58e9; // world population April 2007, printed on the infographic

  // Steffen et al. (2018), Table 1: extra warming by 2100 (degrees C) at about 2 degrees of warming.
  const TABLE1 = [
    { key: "perm", label: "Permafrost thawing", v: 0.09, lo: 0.04, hi: 0.16 },
    { key: "sink", label: "Weakening land and ocean C sinks", v: 0.25, lo: 0.13, hi: 0.37 },
    { key: "bact", label: "Ocean bacterial respiration", v: 0.02, lo: 0.02, hi: 0.02 },
    { key: "amaz", label: "Amazon forest dieback", v: 0.05, lo: 0.03, hi: 0.11 },
    { key: "bore", label: "Boreal forest dieback", v: 0.06, lo: 0.02, hi: 0.10 },
  ];
  const TABLE1_TOTAL = 0.47; // central total, range 0.24 to 0.66
  const TABLE1_BASE = 2.0; // "estimated at 2100 for an ~2 degree warming"

  // Steffen et al. (2018), Fig. 3: tipping elements, threshold cluster and potential interactions.
  // Positions follow the map of Fig. 3 (scaled to a 680 x 440 drawing).
  const TIP = [
    { id: "GIS", name: ["Greenland", "Ice Sheet"], c: 1, x: 268, y: 70 },
    { id: "AWSI", name: ["Arctic winter", "sea ice"], c: 3, x: 418, y: 82 },
    { id: "ASSI", name: ["Arctic summer", "sea ice"], c: 1, x: 348, y: 128 },
    { id: "JET", name: ["Jet stream"], c: 2, x: 210, y: 128 },
    { id: "BOR", name: ["Boreal", "forest"], c: 2, x: 100, y: 132 },
    { id: "PERM", name: ["Permafrost"], c: 3, x: 500, y: 128 },
    { id: "ALP", name: ["Alpine", "glaciers"], c: 1, x: 376, y: 180 },
    { id: "ENSO", name: ["El Niño (ENSO)"], c: 2, x: 88, y: 205 },
    { id: "THC", name: ["Thermohaline", "circulation"], c: 2, x: 245, y: 203 },
    { id: "SAH", name: ["Sahel"], c: 2, x: 343, y: 236 },
    { id: "ISM", name: ["Indian summer", "monsoon"], c: 2, x: 480, y: 220 },
    { id: "AMAZ", name: ["Amazon", "rainforest"], c: 2, x: 229, y: 274 },
    { id: "CORAL", name: ["Coral", "reefs"], c: 1, x: 595, y: 288 },
    { id: "WAIS", name: ["West Antarctic", "Ice Sheet"], c: 1, x: 235, y: 400 },
    { id: "EAIS", name: ["East Antarctic", "Ice Sheet"], c: 3, x: 438, y: 400 },
  ];
  // Arrows of Fig. 3. Two-headed arrows are listed as "both"; ENSO to West Antarctica is one-way.
  const TIP_EDGES = [
    ["GIS", "ASSI", "both"], ["GIS", "THC", "both"], ["GIS", "WAIS", "both"], ["GIS", "EAIS", "both"],
    ["ASSI", "JET", "both"], ["THC", "ENSO", "both"], ["THC", "AMAZ", "both"], ["ENSO", "AMAZ", "both"],
    ["ENSO", "WAIS", "one"], ["THC", "WAIS", "both"], ["THC", "EAIS", "both"], ["WAIS", "EAIS", "both"],
  ];
  const TIP_BANDS = { 1: [1, 2, 3], 2: [3, 4, 5], 3: [5, 6, 7] }; // low end, middle, high end; "> 5" has no upper end, 7 is an assumption

  // European Green Deal, video lecture 2 slide 9: -55% by 2030 against 1990, net zero by 2050.
  // Background (European Commission, Climate Action Progress Report 2024): EU net GHG emissions in 2023
  // about 37% below 1990 (index 63) while GDP grew about 68%.
  const GD = { target2030: 45, netZeroYear: 2050, start: 2023, startIndex: 63, gdpGrowth19902023: 0.68 };

  // EU taxonomy, video lecture 2 slide 10 and the EU taxonomy web page: the six environmental objectives.
  const OBJ = [
    "Climate change mitigation",
    "Climate change adaptation",
    "Water and marine resources",
    "Circular economy",
    "Pollution prevention and control",
    "Biodiversity and ecosystems",
  ];

  /* =====================================================================
     Quiz bank: one entry per data-quiz block. Every option is [html, correct, why].
     ===================================================================== */
  const QUIZ = {
    sustainability: [
      { q: "Which definition of sustainable development comes from the Brundtland report <i>Our Common Future</i> (1987)?", options: [
        ["\"Development that meets the needs of the present without compromising the ability of future generations to meet their own needs.\"", true, "This is the definition quoted in lecture 1 (slide 5), from the World Commission on Environment and Development chaired by Gro Harlem Brundtland."],
        ["\"Development that keeps all nine planetary boundaries within the safe operating space.\"", false, "The planetary boundaries are a later scientific framework (topic 03), not the Brundtland definition, which talks about needs, not boundaries."],
        ["\"Development that maximises GDP growth while minimising pollution per unit of GDP.\"", false, "That describes relative decoupling (topic 12). The Brundtland definition is about meeting human needs now and in the future."],
        ["\"Development that protects nature for its intrinsic value, independent of human needs.\"", false, "The opposite: lecture 1 stresses that the definition is human-centric, focused on the needs of people."],
      ] },
      { q: "In the three-pillar Venn diagram, an activity that is socially acceptable and environmentally sound but <b>not</b> economically feasible lies in which region?", options: [
        ["Bearable", true, "Bearable is the overlap of society and environment, outside the economy circle."],
        ["Equitable", false, "Equitable is society and economy; this activity fails the economic pillar."],
        ["Viable", false, "Viable is economy and environment; this activity fails the economic pillar and fulfils the social one."],
        ["Sustainable", false, "Sustainable is the centre where all three overlap; one pillar is missing here."],
      ] },
      { q: "What does the <b>nested</b> picture (economies inside human societies inside Earth's life support system) express?", options: [
        ["The economy is a social construct embedded in society, and society depends on the environment, which is the outer frame.", true, "That is exactly the lecture's reading: societies depend on the Earth's life support system, and the economy is made by and for societies."],
        ["The three pillars are equally large and can freely compensate each other.", false, "Equal, overlapping circles are the Venn picture; the nested picture says the environment cannot be replaced by the economy."],
        ["The economy is the largest system and contains the environment as one of its sectors.", false, "This reverses the nesting: the economy is the innermost circle."],
        ["Society only matters in so far as it contributes to the economy.", false, "The nesting says the economy exists for society, not the other way round."],
      ] },
      { q: "Lecture 1 calls the Brundtland definition \"human-centric\". What does that mean?", options: [
        ["It is written in terms of the needs of present and future people, not of nature for its own sake.", true, "The definition speaks of 'needs' and 'generations'; nature matters as the support system for those needs."],
        ["It deals only with human health and ignores the environment.", false, "The environment is part of it as Earth's life support system; human-centric refers to the viewpoint, not to the topics."],
        ["It considers only the present generation.", false, "It explicitly includes future generations."],
        ["It was written by the UN Human Rights Council.", false, "It comes from the World Commission on Environment and Development (the Brundtland Commission)."],
      ] },
      { q: "A mining project is highly profitable and offers many local jobs with good working conditions, but destroys a protected wetland habitat. In the lecture's three-pillar view the project is:", options: [
        ["Not sustainable: it is equitable (society and economy) but fails the environmental dimension, and all three are needed.", true, "Lecture 1: 'all three dimensions need to be fulfilled to achieve sustainability'. Society and economy alone give the equitable region."],
        ["Sustainable, because two of the three pillars are fulfilled.", false, "Sustainability is the overlap of all three circles, not a majority vote."],
        ["Viable, because it is profitable.", false, "Viable means economy and environment together; the environment fails here."],
        ["Sustainable, because the profits can pay for nature elsewhere.", false, "In the nested view the environment is the outer frame that cannot simply be bought back; and the lecture's rule needs all three at once."],
      ] },
    ],

    sdgs: [
      { q: "In the SDG \"wedding cake\" of lecture 1, which goals form the base layer (planet, biosphere)?", options: [
        ["6, 13, 14 and 15", true, "Clean water, climate action, life below water and life on land carry the society and economy layers."],
        ["8, 9, 10 and 12", false, "Those form the top layer: prosperity and profit (economy)."],
        ["1, 2, 3 and 4", false, "Those belong to the middle layer: people (society)."],
        ["7, 13 and 17", false, "Goal 7 sits in the people layer and goal 17 on the vertical axis at the top; only 13 is in the base."],
      ] },
      { q: "On the SDG dashboard of slide 8, goal 3 (good health and well-being) has a <b>red</b> tile with a yellow arrow pointing up to the right. What does that mean?", options: [
        ["Major challenges remain, but the trend is moderately improving.", true, "The tile colour is the status (red: major challenges); the arrow is the trend (up-right: moderately improving)."],
        ["The goal is achieved and still improving.", false, "Achieved would be green; red means major challenges."],
        ["The goal is regressing.", false, "A decreasing trend is a red arrow pointing down; this arrow points up."],
        ["No data are available.", false, "Missing data is shown by a grey dot, as for goal 10."],
      ] },
      { q: "How does lecture 1 summarise progress towards the SDG targets?", options: [
        ["About half the targets are progressing too slowly, about one third show progress, and there are still challenges for all SDGs.", true, "That is the lecturer's reading of slide 8. Averaging the bars gives about 35% on track or moderate and 48% marginal or stagnating."],
        ["About half the goals are already achieved.", false, "No goal is achieved: every tile is red or orange."],
        ["The environmental goals progress fastest.", false, "The lecture says almost all environmental objectives are still challenged; 14 and 15 have red tiles."],
        ["All targets are regressing.", false, "Regression is the red part of the bars, roughly one in six targets on average."],
      ] },
      { q: "Goal 14 (life below water) has 20% of its assessed targets on track, 10% moderate, 30% marginal, 0% stagnation and 40% regression. If it has 10 assessed targets, how many are moving <b>too slowly</b> (marginal or stagnation)?", options: [
        ["3", true, "$30\\% + 0\\% = 30\\%$ of 10 targets $= 3$."],
        ["4", false, "4 is the number regressing (40%), which is going backwards, not too slowly."],
        ["7", false, "That adds marginal and regression; regression is a separate category."],
        ["5", false, "Half of 10 would need 50%; marginal plus stagnation is only 30%."],
      ] },
      { q: "Goal A has 3 assessed targets of which 1 is regressing (33%). Goal B has 15, of which 1 is regressing (6.7%). What share of <b>all</b> their targets is regressing?", options: [
        ["$2/18 \\approx 11\\%$", true, "Pool the counts: 2 regressing targets out of 18. This is the target-weighted share (Result 2.3)."],
        ["$(33.3\\% + 6.7\\%)/2 = 20\\%$", false, "The simple average gives goal A, with only 3 targets, the same weight as goal B with 15."],
        ["$40\\%$", false, "Percentages of different groups cannot simply be added."],
        ["$6.7\\%$", false, "That is goal B alone; goal A's regressing target is missing from the count."],
      ] },
    ],

    boundaries: [
      { q: "How many of the nine planetary boundaries are transgressed according to Richardson et al. (2023), the figure in lecture 1?", options: [
        ["Six", true, "Climate change, biosphere integrity, land system change, freshwater change, biogeochemical flows and novel entities."],
        ["Three", false, "Three is the number still inside: ozone, aerosols and ocean acidification."],
        ["Nine", false, "Stratospheric ozone, aerosol loading and ocean acidification were still within the safe operating space."],
        ["Four", false, "Four was the count of the 2015 update (background); the 2023 assessment in the lecture gives six."],
      ] },
      { q: "Which boundary was still <b>within</b> the safe operating space in the 2023 assessment?", options: [
        ["Stratospheric ozone depletion", true, "Its wedge stays inside the green circle, as do aerosol loading and ocean acidification."],
        ["Novel entities", false, "Novel entities (synthetic chemicals, plastics) are transgressed, with a wide red and purple wedge."],
        ["Freshwater change", false, "Both green and blue water are transgressed."],
        ["Biogeochemical flows", false, "Nitrogen and phosphorus flows reach far into the high risk zone."],
      ] },
      { q: "What is the \"safe operating space\" in the lecture?", options: [
        ["The space within the boundaries, within which no irreversible effects should occur.", true, "That is the lecture's definition: the green centre of the figure."],
        ["The set of countries that have achieved all SDGs.", false, "The safe operating space is a global Earth-system concept, not a group of countries."],
        ["The region of the world with the lowest emissions.", false, "Boundaries are planetary, not regional."],
        ["Any state in which economic growth stays positive.", false, "The framework is about Earth-system processes, not GDP."],
      ] },
      { q: "The climate boundary for atmospheric CO<sub>2</sub> is 350 ppm. If the concentration is 420 ppm, what is the transgression ratio?", options: [
        ["$420/350 = 1.2$: 20% beyond the boundary", true, "The ratio of current value to boundary value; above 1 means transgressed."],
        ["$350/420 = 0.83$: 17% inside the boundary", false, "That is the inverse ratio; for CO<sub>2</sub> more is worse, so divide current by boundary."],
        ["$420 - 350 = 70$: 70% beyond", false, "70 is the difference in ppm, not a percentage."],
        ["$1.7$", false, "Arithmetic slip: $420/350 = 1.2$."],
      ] },
      { q: "Which two control variables are shown for climate change in the boundaries figure?", options: [
        ["CO<sub>2</sub> concentration and radiative forcing", true, "The climate change wedge is split into these two."],
        ["Global mean temperature and sea level", false, "Those are consequences, not the control variables in the figure."],
        ["Phosphorus and nitrogen", false, "Those are the two parts of biogeochemical flows."],
        ["Genetic and functional diversity", false, "Those are the two parts of biosphere integrity."],
      ] },
    ],

    climate: [
      { q: "What does the Paris Agreement aim for, as stated in lecture 1?", options: [
        ["Keep warming well below 2 °C and pursue efforts to limit it to 1.5 °C.", true, "That is the temperature goal quoted in the lecture."],
        ["Keep CO<sub>2</sub> below 350 ppm.", false, "350 ppm is the planetary boundary for CO<sub>2</sub> (topic 03), not the Paris goal."],
        ["Cut EU emissions by 55% by 2030.", false, "That is the European Green Deal target (topic 12)."],
        ["Keep warming below 3 °C.", false, "The Paris limits are 2 °C and 1.5 °C."],
      ] },
      { q: "Why does the chart on slide 10 show CO<sub>2</sub> on a <b>logarithmic</b> axis?", options: [
        ["Because CO<sub>2</sub> has a logarithmic effect on temperature: each doubling adds the same warming.", true, "The chart says so directly; with a log axis the CO<sub>2</sub> curve lines up with the temperature curve."],
        ["Because CO<sub>2</sub> concentrations span many orders of magnitude.", false, "From about 280 to 410 ppm is less than a factor 2."],
        ["To make the recent increase look smaller.", false, "The reason is physical, not cosmetic."],
        ["Because temperature is measured on a log scale.", false, "Temperature is on an ordinary linear axis on the left."],
      ] },
      { q: "Why is CO<sub>2</sub> plotted \"from 20 years prior\"?", options: [
        ["Because warming lags: ocean warming and sea ice melt take time to catch up.", true, "The chart's text: showing CO<sub>2</sub> from 20 years earlier better represents CO<sub>2</sub>'s effect."],
        ["Because CO<sub>2</sub> measurements take 20 years to process.", false, "Mauna Loa data are published continuously."],
        ["Because CO<sub>2</sub> stays in the atmosphere for only 20 years.", false, "CO<sub>2</sub> stays for centuries; the lag is in the climate's response."],
        ["Because the Paris Agreement uses a 20-year baseline.", false, "The baseline on the chart is 1850 to 1899; the 20 years are a response lag."],
      ] },
      { q: "With $\\Delta T_{\\mathrm{eq}} = S\\log_2(C/C_0)$, $C_0 = 280$ ppm and $S = 3$ °C, what is the equilibrium warming from CO<sub>2</sub> at 560 ppm?", options: [
        ["3 °C", true, "560 is exactly one doubling of 280, so $\\Delta T = S \\times 1 = 3$ °C."],
        ["6 °C", false, "Two doublings (1120 ppm) would give 6 °C."],
        ["1.5 °C", false, "That would be half a doubling, about 396 ppm."],
        ["0.69 °C", false, "That is $\\ln 2$; the formula multiplies the number of doublings by $S$."],
      ] },
      { q: "Same formula with $S = 3$ °C: which CO<sub>2</sub> concentration gives 1.5 °C at equilibrium?", options: [
        ["About 396 ppm", true, "$1.5/3 = 0.5$ doublings, so $C = 280\\times 2^{0.5} \\approx 396$ ppm."],
        ["420 ppm", false, "$3\\log_2(420/280) = 3\\times 0.585 \\approx 1.75$ °C."],
        ["350 ppm", false, "$3\\log_2(1.25) \\approx 0.97$ °C."],
        ["560 ppm", false, "That is a full doubling: 3 °C."],
      ] },
      { q: "What does the orange area (sulphur pollution) on the slide 10 chart do to temperature?", options: [
        ["Sulphur aerosols dim sunlight and cool the surface, masking part of the CO<sub>2</sub> warming; emissions peaked in 1979 at 134 Mt SO<sub>2</sub> per year.", true, "That is what the chart says; the mask shrinks as the air is cleaned (101 Mt in 2011)."],
        ["Sulphur is a greenhouse gas that adds to the warming.", false, "SO<sub>2</sub> aerosols have a cooling effect."],
        ["It has no effect on temperature, only on health.", false, "The chart explicitly says it cools the surface."],
        ["It caused all the warming before 1950.", false, "It cools, and it only became large after 1950."],
      ] },
    ],

    pollution: [
      { q: "Which properties make a released chemical especially problematic, according to lecture 1?", options: [
        ["It is not degraded in the environment, it accumulates in animals, or it is very toxic.", true, "Persistence, bioaccumulation and toxicity, illustrated by PCBs in Arctic animals."],
        ["It is volatile and short-lived.", false, "Short-lived substances disappear quickly, which limits exposure."],
        ["It is produced only in small quantities.", false, "Small quantities can still matter if a substance is persistent and accumulates."],
        ["It is natural rather than synthetic.", false, "The lecture's criteria are about behaviour and toxicity, not origin."],
      ] },
      { q: "Why do polar bears and Arctic foxes show the highest PCB concentrations on slide 12?", options: [
        ["They are top predators: persistent, fat-soluble PCBs accumulate up the food chain.", true, "Each step up the food chain concentrates the PCBs stored in fat."],
        ["They live closest to PCB factories.", false, "The Arctic is far from the sources; the PCBs travel there and accumulate."],
        ["PCBs are produced naturally in the Arctic.", false, "PCBs are industrial chemicals."],
        ["They were measured in blood instead of fat.", false, "All values on the chart are ng per g fat."],
      ] },
      { q: "If 1% of all species go extinct per century, what is the extinction rate in E/MSY?", options: [
        ["100 E/MSY", true, "$\\text{E/MSY} = \\frac{0.01N}{N\\times 100}\\times 10^6 = 100$. The figure pairs 1% per century with 100 E/MSY."],
        ["1 E/MSY", false, "That forgets the factor $10^6/100 = 10^4$."],
        ["10 000 E/MSY", false, "That forgets to divide by the 100 years of the century."],
        ["0.01 E/MSY", false, "That is just the fraction lost, without converting to species-years."],
      ] },
      { q: "Background extinction is about 0.1 to 1 E/MSY. A study estimates 100 E/MSY for the 21st century. By how many orders of magnitude does it exceed the background?", options: [
        ["2 to 3 orders of magnitude (100 to 1 000 times)", true, "$\\log_{10}(100/1) = 2$ and $\\log_{10}(100/0.1) = 3$."],
        ["100 orders of magnitude", false, "A factor 100 is 2 orders of magnitude, not 100."],
        ["1 order of magnitude", false, "A factor 10 would be one order; here the factor is 100 to 1 000."],
        ["99 to 99.9 orders of magnitude", false, "That uses the difference instead of the ratio."],
      ] },
      { q: "On the PCB slide the human LOAEL for memory is 500 ng/g fat. What is a LOAEL?", options: [
        ["The lowest observed adverse effect level: the lowest concentration at which an adverse effect was seen.", true, "The 'L' is for lowest; compare NOAEL, the highest level with no observed adverse effect."],
        ["The highest concentration at which no adverse effect was seen.", false, "That is the NOAEL (1 000 ng/g fat for brain function on the slide)."],
        ["The concentration that affects 50% of the organisms.", false, "That is an EC<sub>50</sub>, as for the mink on the slide."],
        ["The legal limit for PCBs in food.", false, "LOAEL is a toxicological observation, not a legal limit."],
      ] },
    ],

    resources: [
      { q: "In the IEA figure (index 1971 = 100), which grew <b>least</b> from 1971 to 2017?", options: [
        ["Population (about 200)", true, "Population roughly doubled; every material except steel grew several times faster."],
        ["Steel (about 290)", false, "Steel grew less than the other materials but more than population."],
        ["GDP (about 480)", false, "GDP grew nearly fivefold."],
        ["Plastic (about 1 070)", false, "Plastic grew the most, more than tenfold."],
      ] },
      { q: "Plastic demand grew by a factor of about 10.7 from 1971 to 2017 and population by about 2.0. By what factor did plastic demand <b>per person</b> grow?", options: [
        ["About 5.3", true, "$10.7/2.0 \\approx 5.3$: per-capita growth explains most of the increase."],
        ["About 21", false, "That multiplies the factors; per person means dividing by population."],
        ["About 8.7", false, "Subtracting growth factors is meaningless; growth factors divide."],
        ["About 2.0", false, "That is the population factor itself."],
      ] },
      { q: "Lead has 42 years left at today's rate. If consumption doubled immediately and then stayed constant, how many years would be left?", options: [
        ["21", true, "$T = R/C$: doubling $C$ halves $T$."],
        ["84", false, "More consumption means fewer years, not more."],
        ["40", false, "Doubling consumption divides the years by 2; it does not subtract 2."],
        ["42", false, "The reserve is the same, but it is used twice as fast."],
      ] },
      { q: "On the infographic, zinc has 34 years left if the world (6.58 billion people) consumed at half the US rate of 4.5 kg per person per year. What reserve base does this imply?", options: [
        ["About 500 million tonnes", true, "$R = 34\\times 0.5\\times 4.5\\unit{kg}\\times 6.58\\times10^9 \\approx 5.0\\times 10^{11}\\unit{kg} = 500\\unit{Mt}$."],
        ["About 1 000 million tonnes", false, "That uses the full US rate instead of half of it."],
        ["About 15 million tonnes", false, "That is one year of consumption at half the US rate (14.8 Mt), not the reserve."],
        ["About 500 thousand tonnes", false, "Unit slip: $5\\times10^{11}$ kg is $5\\times10^{8}$ t, i.e. 500 million tonnes."],
      ] },
      { q: "A resource has a static index $R/C = 50$ years, and consumption grows 3% per year. With $T_g = \\ln(1 + gR/C)/\\ln(1+g)$, how long will it last?", options: [
        ["About 31 years", true, "$\\ln(1 + 0.03\\times 50)/\\ln 1.03 = \\ln 2.5/0.0296 = 0.916/0.0296 \\approx 31$."],
        ["50 years", false, "That ignores the growth in demand."],
        ["About 48.5 years", false, "Growth does not just shave 3% off the years; it compounds."],
        ["About 17 years", false, "$50/3$ has no meaning here; use the formula."],
      ] },
      { q: "Why does the lecture call resource availability more than an environmental problem?", options: [
        ["It is also a political and security challenge, as demand for metals for IT and electrification grows.", true, "That is the lecture's point after the 'How long will it last?' slide."],
        ["Because resources are unlimited, only expensive.", false, "The point is that some are limited relative to demand."],
        ["Because most metals are already 100% recycled.", false, "The infographic shows 0% recycled supply for indium, platinum and uranium."],
        ["Because only the US consumes them.", false, "The US rate is only used as a benchmark scenario."],
      ] },
    ],

    anthropocene: [
      { q: "What is the Anthropocene in Steffen et al. (2018)?", options: [
        ["A proposed geological epoch in which human impacts on planetary processes have driven the Earth out of the Holocene.", true, "The paper's first sentence; human activity now rivals geological forces."],
        ["The last ice age.", false, "Ice ages are the glacial part of the limit cycle."],
        ["The Eemian, the warm period before the Holocene.", false, "The Eemian is point B in Fig. 1."],
        ["A future state reached only beyond 5 °C.", false, "It describes the present, human-dominated era."],
      ] },
      { q: "In Fig. 1, what is the glacial-interglacial \"limit cycle\"?", options: [
        ["The roughly 100 000-year oscillation between glacial and interglacial states that bounded the Earth System over the past 1.2 million years.", true, "Drawn in blue in Fig. 1; the Holocene sits at the top of the loop."],
        ["The 11-year cycle of solar activity.", false, "The paper's limit cycle is the ice-age cycle, driven by slow changes in Earth's orbit."],
        ["The seasonal cycle of temperature.", false, "Far too short; the loop takes about 100 000 years."],
        ["The cycle of emissions and removals in a net zero economy.", false, "That is not a concept of the paper."],
      ] },
      { q: "In Fig. 2, \"stability\" is the inverse of the potential energy. Where is the Earth System most stable?", options: [
        ["At the bottom of a deep valley", true, "Low potential energy: much energy is needed to push the system out."],
        ["On top of a hill", false, "A hilltop has high potential energy; a small push sends the system down."],
        ["On a flat plateau", false, "On a plateau the system drifts; there is no restoring force."],
        ["Exactly at the planetary threshold", false, "The threshold is the rim beyond which the system rolls into Hothouse Earth."],
      ] },
      { q: "In the toy double well $V(x) = \\tfrac14x^4 - \\tfrac12x^2 - Fx$, the cooler valley disappears at $F_c = 2/(3\\sqrt3)$. What is $F_c$ to two decimals?", options: [
        ["0.38", true, "$2/(3\\times 1.732) = 2/5.196 = 0.385$, about 0.38."],
        ["0.67", false, "That is $2/3$, forgetting the $\\sqrt3$."],
        ["1.15", false, "That is $2/\\sqrt3$, forgetting the factor 3."],
        ["0.19", false, "That is $1/(3\\sqrt3)$, half the right value."],
      ] },
      { q: "Steffen et al. write that the Earth System \"may already have passed one fork in the road\". Which fork?", options: [
        ["A bifurcation near the Mid-Holocene position (A) that takes the Earth System out of the next glaciation cycle.", true, "Lock-in and inertia commit the climate beyond past interglacial conditions."],
        ["The planetary threshold at about 2 °C into Hothouse Earth.", false, "That threshold lies ahead; the paper argues it can still be avoided."],
        ["The loss of the East Antarctic Ice Sheet.", false, "East Antarctica is in the above-5 °C cluster; it has not tipped."],
        ["The switch from Stabilized Earth to Hothouse Earth.", false, "Stabilized Earth has not been reached; it requires stewardship."],
      ] },
    ],

    feedbacks: [
      { q: "What is a <b>negative</b> feedback in the Earth System?", options: [
        ["A process that dampens a perturbation and helps keep the current state, such as carbon uptake by land and ocean.", true, "Negative feedbacks maintain a state; the paper warns that they are weakening relative to human forcing."],
        ["Any process that is harmful to people.", false, "'Negative' refers to the sign of the response, not to whether it is good or bad."],
        ["A process that amplifies warming.", false, "That is a positive feedback."],
        ["A process that only starts after a tipping point.", false, "Feedbacks can act continuously; tipping is a property of some positive feedbacks."],
      ] },
      { q: "What is the sum of the central values in Table 1 of Steffen et al. (2018)?", options: [
        ["0.47 °C", true, "$0.09 + 0.25 + 0.02 + 0.05 + 0.06 = 0.47$ °C by 2100 at about 2 °C."],
        ["0.25 °C", false, "That is only the largest item, the weakening of land and ocean sinks."],
        ["0.76 °C", false, "That adds the upper bounds; the paper's total range is 0.24 to 0.66."],
        ["2.47 °C", false, "That is the 2 °C warming plus the feedbacks, not the feedbacks alone."],
      ] },
      { q: "Which feedback is the <b>largest</b> in Table 1?", options: [
        ["Relative weakening of land and ocean physiological carbon sinks (0.25 °C)", true, "More than half of the 0.47 °C total."],
        ["Permafrost thawing (0.09 °C)", false, "Second largest by 2100, but it grows over centuries."],
        ["Amazon forest dieback (0.05 °C)", false, "Smaller than both sinks and permafrost by 2100."],
        ["Increased bacterial respiration in the ocean (0.02 °C)", false, "That is the smallest item."],
      ] },
      { q: "Direct warming is $\\Delta T_0 = 2$ °C and the feedback gain is $f = 0.2$. What is the total warming?", options: [
        ["2.5 °C", true, "$\\Delta T = 2/(1 - 0.2) = 2.5$ °C."],
        ["2.4 °C", false, "That counts only the first round, $2 + 0.2\\times2$; the feedback also acts on its own warming."],
        ["1.6 °C", false, "Multiplying by $1-f$ treats a positive feedback as damping."],
        ["10 °C", false, "Dividing by $f$ instead of $1-f$."],
      ] },
      { q: "Which statement on reversibility matches the paper?", options: [
        ["A few changes, like Arctic sea ice extent, are reversible within 50 to 100 years, but most, such as the loss of permafrost carbon, are largely irreversible on timescales that matter to societies.", true, "That is the paper's distinction."],
        ["All feedbacks reverse as soon as emissions stop.", false, "Most changes are largely irreversible on human timescales."],
        ["No change is reversible, not even sea ice.", false, "Arctic sea ice is the paper's example of a reversible change."],
        ["Permafrost carbon loss is reversible within a decade.", false, "It is the paper's example of an irreversible change."],
      ] },
    ],

    cascades: [
      { q: "Which tipping elements are in the <b>lowest</b> cluster (1 to 3 °C) of Fig. 3?", options: [
        ["Greenland Ice Sheet, West Antarctic Ice Sheet, Arctic summer sea ice, Alpine glaciers, coral reefs", true, "The yellow cluster: the first dominoes."],
        ["East Antarctic Ice Sheet, permafrost, Arctic winter sea ice", false, "That is the above-5 °C cluster."],
        ["Amazon rainforest, boreal forest, Sahel", false, "These are in the 3 to 5 °C cluster."],
        ["Thermohaline circulation, El Niño, Indian summer monsoon", false, "These are in the 3 to 5 °C cluster."],
      ] },
      { q: "At roughly what warming do Steffen et al. suggest a planetary threshold could lie?", options: [
        ["About 2 °C above pre-industrial", true, "A risk-averse estimate, 'as low as about 2.0 °C'."],
        ["About 5 °C", false, "5 °C is where the highest cluster begins."],
        ["About 1 °C, already crossed", false, "1 °C is roughly today's warming; the threshold lies ahead."],
        ["About 4 °C", false, "The paper argues it could be much lower, because of cascades."],
      ] },
      { q: "Which cascade does the paper describe as an example?", options: [
        ["Greenland ice loss triggers an AMOC transition; together, through sea-level rise and Southern Ocean heat, they accelerate East Antarctic ice loss over centuries.", true, "This is the example in the 'Tipping Cascades' section."],
        ["Coral reef loss triggers permafrost thaw.", false, "Not in the paper; coral reefs have no arrows in Fig. 3."],
        ["Amazon dieback melts Greenland within a decade.", false, "Not described, and ice sheets react over centuries."],
        ["The Indian monsoon ends the next ice age.", false, "Not a mechanism in the paper."],
      ] },
      { q: "Why is a threshold at about 2 °C worrying for the Paris Agreement?", options: [
        ["It lies within the Paris range of 1.5 to 2 °C, so even meeting Paris cannot exclude a cascade onto Hothouse Earth.", true, "That is the paper's conclusion."],
        ["Because Paris allows up to 4 °C.", false, "Paris aims for well below 2 °C."],
        ["Because the threshold is exactly 1.5 °C.", false, "The suggestion is about 2 °C, and it is uncertain."],
        ["Because the threshold has been measured precisely.", false, "Its position is uncertain; 2 °C is a risk-averse estimate."],
      ] },
      { q: "Toy model: Greenland's threshold is 2 °C, the AMOC's 4 °C, and each tipped neighbour lowers a threshold by $s$. Warming is 2.5 °C and Greenland, the AMOC's only tipped neighbour, has tipped. What is the smallest $s$ that makes the AMOC tip as well?", options: [
        ["1.5 °C", true, "The AMOC tips when $4 - s \\le 2.5$, i.e. $s \\ge 1.5$."],
        ["2.0 °C", false, "That works too, but it is not the smallest value."],
        ["0.5 °C", false, "The effective threshold would be 3.5 °C, above the 2.5 °C of warming."],
        ["4.0 °C", false, "That would tip the AMOC, but it is far more than needed: the condition is only $4 - s \\le 2.5$."],
      ] },
    ],

    stabilized: [
      { q: "What is Stabilized Earth in Steffen et al. (2018)?", options: [
        ["A human-maintained state with at most about 2 °C of warming, kept there by deliberate stewardship.", true, "It is 'not an intrinsic state of the Earth System'."],
        ["A natural stable state the Earth returns to by itself.", false, "Without stewardship this basin is unlikely to exist."],
        ["The glacial state of the limit cycle.", false, "Stabilized Earth is warmer than the Holocene, not glacial."],
        ["The state reached at the end of the Hothouse pathway.", false, "It is the alternative to Hothouse Earth."],
      ] },
      { q: "Which are the paper's three categories of negative-feedback actions?", options: [
        ["Reducing greenhouse gas emissions; enhancing or creating carbon sinks; modifying Earth's energy balance.", true, "Categories (i), (ii) and (iii) in the paper."],
        ["Mitigation, adaptation and compensation payments.", false, "Adaptation is needed too, but it is not one of the three categories."],
        ["Reduce, reuse, recycle.", false, "That is a circular economy slogan."],
        ["Taxes, subsidies and bans.", false, "Those are policy instruments, not the paper's categories."],
      ] },
      { q: "What does the paper say about solar radiation management?", options: [
        ["It modifies Earth's energy balance but entails very large risks of destabilising key Earth System processes.", true, "It is listed in category (iii) with that warning."],
        ["It is the safest and cheapest option.", false, "The paper stresses very large risks."],
        ["It removes CO<sub>2</sub> from the atmosphere.", false, "It reflects sunlight; CO<sub>2</sub> removal is category (ii)."],
        ["It is not mentioned.", false, "It is mentioned twice: for Stabilized Earth and as category (iii)."],
      ] },
      { q: "Which of these is <b>not</b> one of the paper's resilience-building strategies?", options: [
        ["Maximising economic efficiency by removing redundancy.", true, "The paper asks to <i>maintain</i> redundancy, and warns that a focus on economic efficiency will not be adequate."],
        ["Maintaining diversity, modularity and redundancy.", false, "This is strategy (i) in the paper, so it is one of the five."],
        ["Encouraging learning and experimentation.", false, "This is strategy (iv) in the paper, so it is one of the five."],
        ["Broadening participation and building trust for polycentric governance.", false, "This is strategy (v) in the paper, so it is one of the five."],
      ] },
      { q: "Why does the paper say incremental, linear changes to today's socioeconomic system are not enough?", options: [
        ["The system rests on high-carbon growth and exploitative resource use, and attempts to modify it have had little global success; fundamental change in behaviour, technology, governance and values is needed.", true, "'Incremental linear changes ... are not enough to stabilize the Earth System.'"],
        ["Because technology alone will solve the problem.", false, "Technology is one of four areas; the paper does not rely on it alone."],
        ["Because the threshold has already been crossed.", false, "The paper says the door may be closing, not that it is closed."],
        ["Because population growth is accelerating.", false, "The paper notes that population growth is slowing."],
      ] },
    ],

    consensus: [
      { q: "What was the main consensus of the 1972 Stockholm Declaration, according to lecture 2?", options: [
        ["Our activities, particularly industrialisation, impact the global environment, so we need to assess and manage their impacts.", true, "This is Consensus I on slide 5: impacts are global, not only local."],
        ["Sustainable development meets the needs of the present without compromising future generations.", false, "That is the Brundtland report of 1987."],
        ["Emissions must fall 55% by 2030.", false, "That is the European Green Deal."],
        ["All human beings are born free and equal in dignity and rights.", false, "That is Article 1 of the 1948 UDHR."],
      ] },
      { q: "What did the 1992 Rio Declaration reconcile?", options: [
        ["The Stockholm Declaration with economic development and the Universal Declaration of Human Rights.", true, "Consensus II on slide 7: needed for global security and for universal human rights."],
        ["The SDGs with the Paris Agreement.", false, "Both are from 2015, 23 years after Rio."],
        ["The EU taxonomy with the Green Deal.", false, "Those are EU instruments from 2019 and 2020."],
        ["Climate science with geology.", false, "Rio is a political declaration on environment and development."],
      ] },
      { q: "\"Human beings are at the centre of concerns for sustainable development\" is a quote from:", options: [
        ["The Rio Declaration (1992)", true, "Slide 4 of lecture 2 (Principle 1)."],
        ["The Stockholm Declaration (1972)", false, "The quote is on the Rio slide."],
        ["The European Green Deal", false, "The Green Deal's aims are on slide 9; this quote is not among them."],
        ["Steffen et al. (2018)", false, "The paper discusses humans as part of the Earth System, but this is the Rio Declaration."],
      ] },
      { q: "Lecture 2's side note: how many years passed from the UDHR to Stockholm, and from Stockholm to Rio?", options: [
        ["24 and 20 years", true, "$1972 - 1948 = 24$ and $1992 - 1972 = 20$."],
        ["20 and 24 years", false, "The order is swapped: the longer gap (24 years) comes first."],
        ["15 and 20 years", false, "The UDHR is from 1948, 24 years before Stockholm."],
        ["24 and 39 years", false, "Rio is 20 years after Stockholm."],
      ] },
      { q: "Why, according to lecture 2, did a global consensus on sustainability take so long?", options: [
        ["Terms like \"preserving the environment as an asset for future people\" are loaded and mean different things to different people, and environmental limits had to be reconciled with fair development opportunities between nations.", true, "That is the lecturer's 'air quotes' point and the conundrum leading to Rio."],
        ["Scientists knew nothing about the environment before 1990.", false, "Stockholm already recognised global impacts in 1972."],
        ["The UN did not exist before 1992.", false, "The UDHR of 1948 was a UN declaration."],
        ["Rich countries refused to discuss economic development.", false, "The challenge was reconciling development with limits, not a refusal."],
      ] },
    ],

    "green-deal": [
      { q: "What is the EU's 2030 greenhouse gas target in the European Green Deal?", options: [
        ["At least 55% reduction compared to 1990", true, "Slide 9: 'reduced by at least 55% by 2030 (compared to 1990 levels)'."],
        ["55% reduction compared to 2020", false, "The reference year is 1990."],
        ["Net zero by 2030", false, "Net zero is the 2050 aim."],
        ["Keep warming below 1.5 °C", false, "That is the Paris aspiration, not the EU's emissions target."],
      ] },
      { q: "Suppose a country's 1990 emissions were 4 700 Mt CO<sub>2</sub>-eq. What is the most it may emit in 2030 under a &minus;55% target?", options: [
        ["2 115 Mt", true, "$0.45\\times 4\\,700 = 2\\,115$ Mt."],
        ["2 585 Mt", false, "That is 55% of 1990; a 55% cut leaves 45%."],
        ["4 645 Mt", false, "That subtracts 55 Mt instead of 55%."],
        ["0 Mt", false, "Zero (net) is the 2050 aim."],
      ] },
      { q: "What is absolute decoupling?", options: [
        ["GDP grows while emissions fall in absolute terms.", true, "This is what the Green Deal's 'decoupled from GHG emissions' requires."],
        ["Emissions grow more slowly than GDP.", false, "That is relative decoupling: intensity falls but emissions still rise."],
        ["GDP and emissions both fall.", false, "That is a recession, not decoupling."],
        ["Emissions are moved to other countries.", false, "That is carbon leakage, a burden shift."],
      ] },
      { q: "An emissions index of 63 (1990 = 100) in 2023 must reach 45 in 2030. What constant percentage cut per year is needed?", options: [
        ["About 4.7% per year", true, "$r = 1 - (45/63)^{1/7} = 1 - 0.953 \\approx 4.7\\%$."],
        ["About 2.6% per year", false, "2.6 is the linear cut in index points per year, $(63-45)/7$, not a percentage."],
        ["About 28.6% per year", false, "$1 - 45/63 = 28.6\\%$ is the total cut over seven years."],
        ["About 7.9% per year", false, "Dividing 55% by 7 has no meaning; the 55% is relative to 1990, not to 2023."],
      ] },
      { q: "Which of these is <b>not</b> one of the six aims of the European Green Deal on slide 9?", options: [
        ["Doubling the EU's GDP by 2050", true, "Growth is to be decoupled from emissions, but doubling GDP is not an aim."],
        ["No net emissions of greenhouse gases by 2050", false, "This is the second aim on slide 9 (net zero by 2050)."],
        ["The EU's natural capital is protected, conserved and enhanced", false, "This is the fourth aim on slide 9."],
        ["No person and no place is left behind", false, "This is the sixth aim on slide 9: the social side of the transition."],
      ] },
    ],

    taxonomy: [
      { q: "Which is the correct set of four conditions for a taxonomy-aligned activity?", options: [
        ["Substantial contribution to at least one objective, do no significant harm to the other five, minimum safeguards, technical screening criteria.", true, "The four overarching conditions of the Taxonomy Regulation (slide 11)."],
        ["Substantial contribution to all six objectives, profitability, ISO 14001, a life cycle assessment.", false, "One substantial contribution is enough; profitability and certification are not conditions."],
        ["Do no significant harm to all six, net zero emissions, a minimum wage, location in the EU.", false, "Not the taxonomy's conditions."],
        ["Eligibility, substantial contribution, DNSH and a positive net present value.", false, "Eligibility is a precondition, and the four conditions include minimum safeguards and screening criteria, not NPV."],
      ] },
      { q: "Which is <b>not</b> one of the six environmental objectives of the EU taxonomy?", options: [
        ["Economic growth and job creation", true, "The six are mitigation, adaptation, water and marine resources, circular economy, pollution, biodiversity."],
        ["Climate change adaptation", false, "This is objective 2 of the six, so it is one of them."],
        ["Transition to a circular economy", false, "This is objective 4 of the six, so it is one of them."],
        ["Sustainable use and protection of water and marine resources", false, "This is objective 3 of the six, so it is one of them."],
      ] },
      { q: "A solar panel factory contributes substantially to climate change mitigation and meets the screening criteria and minimum safeguards, but discharges untreated wastewater into a river. Is it taxonomy-aligned?", options: [
        ["No: it does significant harm to pollution prevention and control, so it is eligible but not aligned.", true, "DNSH must hold for all five other objectives; one harm is enough to fail."],
        ["Yes: one substantial contribution is enough.", false, "Substantial contribution is only one of four conditions."],
        ["Yes, if the company is profitable.", false, "Profitability is not a condition."],
        ["No, because solar panel manufacturing is never eligible.", false, "Manufacturing renewable energy technology is described in the delegated acts; the problem is the harm."],
      ] },
      { q: "A company's turnover is 300 M€. Aligned activities make 145 M€ and eligible activities 285 M€. What is its taxonomy-aligned share of turnover?", options: [
        ["48.3%", true, "$145/300 = 48.3\\%$: aligned turnover divided by total turnover."],
        ["95%", false, "That is the eligible share, $285/300$."],
        ["50.9%", false, "That is aligned over eligible, $145/285$; the KPI divides by total turnover."],
        ["46.7%", false, "That is the eligible but not aligned share, $140/300$."],
      ] },
      { q: "When did the Taxonomy Regulation (EU) 2020/852 enter into force?", options: [
        ["12 July 2020", true, "It was published in the Official Journal on 22 June 2020 and entered into force on 12 July 2020."],
        ["22 June 2020", false, "That is the publication date."],
        ["8 March 2018", false, "That is the action plan on financing sustainable growth."],
        ["1 January 2022", false, "That is when the first Climate Delegated Act started to apply."],
      ] },
      { q: "How are the technical screening criteria for each objective set?", options: [
        ["By the Commission, in delegated (and implementing) acts under the Taxonomy Regulation.", true, "For example the Climate Delegated Act (2021) and the Environmental Delegated Act (2023)."],
        ["By each company for its own activities.", false, "That would bring back the greenwashing the taxonomy prevents; the criteria are common to all."],
        ["In the Paris Agreement.", false, "The Paris Agreement sets temperature goals, not activity criteria."],
        ["By each national parliament separately.", false, "The taxonomy is a single EU-wide classification."],
      ] },
    ],

    engineers: [
      { q: "Which phrase from the teaching session answers \"Why QUANTITATIVE methods?\"", options: [
        ["\"You cannot manage what you cannot measure.\"", true, "Slide 29 of the teaching session."],
        ["\"Providing a sustainability foundation for all engineers.\"", false, "That answers 'Why this course CONTENT?'."],
        ["\"Insight into different sustainability perspectives and expertise at DTU.\"", false, "That answers 'Why DIFFERENT TEACHERS in each module?'."],
        ["\"Engineers have a special role to play in sustainability practices.\"", false, "That answers 'Why for ALL ENGINEERS?'."],
      ] },
      { q: "Which three reasons for <b>companies</b> to take sustainability seriously does lecture 3 give?", options: [
        ["Regulations and global conventions, reputational risks, and competitiveness along the value chain.", true, "Elena Corella Puertas's three corporate reasons."],
        ["Lower taxes, cheaper energy and faster production.", false, "None of these is among the lecture's three reasons."],
        ["Informed decisions, career options and communication with specialists.", false, "Those are the benefits for you as a student."],
        ["People, planet and profit.", false, "Those are the three pillars, not the corporate reasons."],
      ] },
      { q: "Asbestos was valued for insulation and fire resistance but turned out to be toxic and carcinogenic. What lesson does lecture 3 draw?", options: [
        ["Engineering brings benefits but can have negative, often unintended, consequences, so impacts must be assessed broadly.", true, "That is why engineers carry responsibility to keep sustainability in mind."],
        ["New materials should never be used.", false, "The lecture stresses the benefits of engineering too."],
        ["Health effects are outside an engineer's responsibility.", false, "The lecture says the opposite."],
        ["Only economic performance matters for material choice.", false, "The example shows why it does not."],
      ] },
      { q: "In lecture 3, data centres for internet and AI services are an example of:", options: [
        ["Energy-intensive services that also need a lot of cooling water, which can harm communities where water is scarce.", true, "The lecture's third example of unintended consequences."],
        ["A technology without environmental impact because it is digital.", false, "The point is that digital services have physical impacts."],
        ["An activity outside all regulation.", false, "The lecture does not say this; its point is the hidden energy and water use."],
        ["The main source of rare earth mining.", false, "Rare earths are the separate example of computers and tablets."],
      ] },
    ],
  };

  /* =====================================================================
     Labs
     ===================================================================== */
  let uid = 0;
  const pct = (x, d) => QM.fixed(100 * x, d == null ? 0 : d) + "%";

  /* ---------- Lab 1: three pillars (lecture 1, slide 6; lecture 2, slide 8) ---------- */
  function labPillars(el) {
    const { controls, view } = QM.lab(el, {
      title: "Where does an activity sit among the three pillars?",
      hint: "Pick an example or switch the three dimensions yourself. The highlighted region is where the activity lands in the lecture's Venn diagram.",
    });
    // Illustrative cases made for this page; the classification rule (all three needed) is the lecture's.
    const CASES = [
      { name: "Coal power plant: good jobs, cheap power", v: [true, true, false], text: "Secure local jobs and affordable electricity, but high CO<sub>2</sub> and air pollution." },
      { name: "Community solar cooperative that runs at a loss", v: [true, false, true], text: "Clean power owned by the community, but it only survives on subsidies that are ending." },
      { name: "Profitable wind farm forced on a village", v: [false, true, true], text: "Clean and profitable, but built without the consent of the local community." },
      { name: "Wind farm co-owned by the village", v: [true, true, true], text: "Clean, profitable and accepted: the community shares the income." },
      { name: "Fast-fashion factory", v: [false, true, false], text: "Profitable, but with poor working conditions and polluting dyes." },
    ];
    const id = ++uid;
    const sel = QM.select(controls, { label: "Example activity", options: CASES.map((c, i) => [String(i), c.name]).concat([["own", "Your own combination"]]), value: "0" });
    const tS = QM.toggle(controls, { label: "Socially acceptable (society)", value: CASES[0].v[0] });
    const tEc = QM.toggle(controls, { label: "Economically feasible (economy)", value: CASES[0].v[1] });
    const tEn = QM.toggle(controls, { label: "Environmentally sound (environment)", value: CASES[0].v[2] });
    const note = h("p", { class: "lab-hint" });
    controls.append(note);

    const stage = h("div", { class: "stage" });
    const stats = QM.stats(view, [{ key: "n", label: "Pillars fulfilled" }, { key: "region", label: "Region" }]);
    view.append(stage);
    const verdict = h("div", { class: "verdict" });
    view.append(verdict);

    const CIRC = { S: [200, 112, "Society"], Ec: [145, 207, "Economy"], En: [255, 207, "Environment"] };
    const R = 92;
    function svg(inS, inEc, inEn) {
      const inc = [], exc = [];
      [["S", inS], ["Ec", inEc], ["En", inEn]].forEach(([k, on]) => (on ? inc : exc).push(k));
      let defs = "";
      inc.forEach((k) => { defs += `<clipPath id="vc${id}${k}"><circle cx="${CIRC[k][0]}" cy="${CIRC[k][1]}" r="${R}"/></clipPath>`; });
      let shape = `<rect x="0" y="0" width="400" height="310" fill="white"/>`;
      inc.forEach((k) => { shape = `<g clip-path="url(#vc${id}${k})">${shape}</g>`; });
      exc.forEach((k) => { shape += `<circle cx="${CIRC[k][0]}" cy="${CIRC[k][1]}" r="${R}" fill="black"/>`; });
      defs += `<mask id="vm${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="310">${shape}</mask>`;
      const rings = Object.keys(CIRC).map((k) => `<circle class="soft-${k.toLowerCase()}" cx="${CIRC[k][0]}" cy="${CIRC[k][1]}" r="${R}"/><circle class="ring" cx="${CIRC[k][0]}" cy="${CIRC[k][1]}" r="${R}"/>`).join("");
      const labels =
        `<text class="bold" x="200" y="62" text-anchor="middle">Society</text>` +
        `<text class="bold" x="102" y="250" text-anchor="middle">Economy</text>` +
        `<text class="bold" x="300" y="250" text-anchor="middle">Environment</text>` +
        `<text x="157" y="158" text-anchor="middle" font-style="italic">equitable</text>` +
        `<text x="243" y="158" text-anchor="middle" font-style="italic">bearable</text>` +
        `<text x="200" y="258" text-anchor="middle" font-style="italic">viable</text>` +
        `<text x="200" y="192" text-anchor="middle" font-style="italic" class="bold">sustainable</text>`;
      return `<svg class="sc-svg" viewBox="0 0 400 310" role="img" aria-label="Venn diagram of society, economy and environment with the activity's region highlighted"><defs>${defs}</defs>${rings}<rect class="hl" x="0" y="0" width="400" height="310" mask="url(#vm${id})"/>${labels}</svg>`;
    }

    function region(s, ec, en) {
      if (s && ec && en) return "sustainable";
      if (s && ec) return "equitable";
      if (s && en) return "bearable";
      if (ec && en) return "viable";
      if (s) return "social only";
      if (ec) return "economic only";
      if (en) return "environmental only";
      return "outside all three";
    }
    const MISSING = { equitable: "environmental", bearable: "economic", viable: "social" };

    function update() {
      const s = tS.value, ec = tEc.value, en = tEn.value;
      const c = CASES.find((x) => x.v[0] === s && x.v[1] === ec && x.v[2] === en);
      const idx = sel.value === "own" ? -1 : Number(sel.value);
      const matches = idx >= 0 && CASES[idx].v[0] === s && CASES[idx].v[1] === ec && CASES[idx].v[2] === en;
      if (!matches) sel.set("own", true);
      note.innerHTML = matches ? CASES[idx].text : (c ? "Same pattern as: " + c.name + "." : "Your own combination of the three dimensions.");
      stage.innerHTML = svg(s, ec, en);
      const n = [s, ec, en].filter(Boolean).length;
      const r = region(s, ec, en);
      stats.set("n", n + " of 3", n === 3 ? "good" : n === 2 ? "warn" : "bad");
      stats.set("region", r);
      if (n === 3) {
        verdict.className = "verdict good";
        verdict.innerHTML = "<b>Sustainable.</b> The activity sits in the centre, where society, economy and environment overlap. Lecture 1: \"all three dimensions need to be fulfilled to achieve sustainability\".";
      } else if (n === 2) {
        verdict.className = "verdict warn";
        verdict.innerHTML = "<b>" + r.charAt(0).toUpperCase() + r.slice(1) + "</b>, but not sustainable: the " + MISSING[r] + " dimension is missing. Two out of three is not a pass, because sustainability is the overlap of all three circles." +
          (MISSING[r] === "environmental" ? " In the nested view this is the worst gap to have: the environment is the frame that the economy and society depend on." : "");
      } else {
        verdict.className = "verdict bad";
        verdict.innerHTML = "<b>" + r.charAt(0).toUpperCase() + r.slice(1) + ".</b> At most one dimension is fulfilled, so the activity is far from the sustainable centre.";
      }
    }
    sel.onchange = () => {
      if (sel.value !== "own") { const v = CASES[Number(sel.value)].v; tS.set(v[0], true); tEc.set(v[1], true); tEn.set(v[2], true); }
      update();
    };
    tS.onchange = tEc.onchange = tEn.onchange = update;
    update();
  }

  /* ---------- Lab 2: SDG progress explorer (lecture 1, slides 7 and 8) ---------- */
  function labSdg(el) {
    const { controls, view } = QM.lab(el, {
      title: "SDG progress explorer",
      hint: "Choose a goal to see its status, trend and target progress, and filter the chart by layer of the wedding cake. The averages treat every goal equally.",
    });
    const goal = QM.select(controls, { label: "Goal", options: SDG.map((g) => [String(g.n), g.n + ". " + g.name]), value: "13" });
    const layer = QM.seg(controls, { label: "Show layer", options: [["all", "All"], ["planet", "Planet"], ["people", "People"], ["prosperity", "Prosperity"]], value: "all" });
    const sort = QM.seg(controls, { label: "Order bars by", options: [["n", "Goal no."], ["good", "On track"], ["bad", "Regression"]], value: "n" });

    const card = h("div", { class: "panel" });
    view.append(card);
    const canvas = h("canvas", { class: "chart" });
    view.append(canvas);
    const keyrow = h("div", { class: "keyrow", html: SDG_CATS.map((c) => `<span><i style="background:${c.color}"></i>${c.label}</span>`).join("") });
    view.append(keyrow);
    const stats = QM.stats(view, [
      { key: "prog", label: "On track or moderate" },
      { key: "slow", label: "Too slow (marginal, stagnation)" },
      { key: "back", label: "Regression" },
    ]);
    const verdict = h("div", { class: "verdict" });
    view.append(verdict);

    const shares = (g) => g.k.map((k) => k / g.of);
    const LAYER = { planet: "Planet (biosphere) base layer", people: "People (society) layer", prosperity: "Prosperity and profit (economy) layer", partnership: "Partnerships: the axis on top" };
    const TREND = { stagnating: "stagnating", improving: "moderately improving", nodata: "no trend data" };
    function chosen() {
      let list = SDG.filter((g) => layer.value === "all" || g.layer === layer.value);
      if (sort.value === "good") list = list.slice().sort((a, b) => (shares(b)[0] + shares(b)[1]) - (shares(a)[0] + shares(a)[1]));
      if (sort.value === "bad") list = list.slice().sort((a, b) => shares(b)[4] - shares(a)[4]);
      return list;
    }
    const draw = QM.bars(canvas, () => ({
      bars: chosen().map((g) => ({ label: String(g.n), parts: shares(g).map((s, i) => ({ value: 100 * s, color: SDG_CATS[i].color, label: SDG_CATS[i].label })) })),
      y: { min: 0, max: 100, label: "% of assessed targets", fmt: (v) => QM.fixed(v) },
      values: false,
    }));

    function update() {
      const g = SDG.find((x) => String(x.n) === goal.value) || SDG[0];
      const s = shares(g);
      card.innerHTML =
        `<div class="sdg-head"><span class="sdg-num ${g.status}">${g.n}</span><div><div class="sdg-name">${g.name}</div>` +
        `<div class="sdg-sub">${LAYER[g.layer]} &middot; ${g.status === "major" ? "major challenges (red tile)" : "significant challenges (orange tile)"} &middot; trend: ${TREND[g.trend]}</div></div></div>` +
        `<div class="stackbar" style="margin-top:10px">${s.map((x, i) => `<span style="width:${(100 * x).toFixed(2)}%;background:${SDG_CATS[i].color}" title="${SDG_CATS[i].label} ${pct(x)}"></span>`).join("")}</div>` +
        `<div class="sdg-sub" style="margin-top:6px">${s.map((x, i) => SDG_CATS[i].label + " " + pct(x)).join(" &middot; ")}</div>`;
      const list = chosen();
      const avg = (f) => list.reduce((a, x) => a + f(shares(x)), 0) / list.length;
      const prog = avg((q) => q[0] + q[1]), slow = avg((q) => q[2] + q[3]), back = avg((q) => q[4]);
      stats.set("prog", pct(prog), prog >= 0.5 ? "good" : "warn");
      stats.set("slow", pct(slow), "warn");
      stats.set("back", pct(back), "bad");
      const sg = s[0] + s[1];
      verdict.className = "verdict " + (g.status === "major" ? "bad" : "warn");
      verdict.innerHTML = `<b>Goal ${g.n}</b>: ${pct(sg)} of its assessed targets are on track or making moderate progress, ${pct(s[2] + s[3])} are too slow and ${pct(s[4])} are going backwards. ` +
        (g.trend === "improving" && g.status === "major" ? "Notice the mix: a red tile (major challenges) with an improving trend. Status and trend are different things. " : "") +
        `Across the ${list.length} goal${list.length === 1 ? "" : "s"} shown, the equal-weight average is ${pct(prog)} progressing, ${pct(slow)} too slow and ${pct(back)} regressing` +
        (layer.value === "all" ? ": the lecture's \"about one third\" and \"about half\"." : ".");
      draw();
    }
    goal.onchange = layer.onchange = sort.onchange = update;
    update();
  }

  /* ---------- Lab 3: CO2 and equilibrium warming (lecture 1, slide 10; background formulas) ---------- */
  function labCo2(el) {
    const { controls, view } = QM.lab(el, {
      title: "Logarithmic warming: CO<sub>2</sub> concentration and equilibrium temperature",
      hint: "Move the concentration and the climate sensitivity. Watch how each doubling adds the same warming, and which concentration reaches 1.5 °C and 2 °C.",
    });
    const C0 = 280; // pre-industrial ppm (background; the slide 10 chart starts near 285 ppm in 1850)
    const conc = QM.slider(controls, { label: "CO<sub>2</sub> concentration (ppm)", min: 280, max: 1120, step: 5, value: 410, fmt: (v) => v + " ppm" });
    const sens = QM.slider(controls, { label: "Climate sensitivity $S$ (°C per doubling)", min: 1.5, max: 4.5, step: 0.1, value: 3, fmt: (v) => v.toFixed(1) + " °C" });
    const preset = QM.btnRow(controls);
    [["280", 280], ["350 (boundary)", 350], ["410 (2019)", 410], ["560 (2&times;)", 560]].forEach(([lab, v]) => QM.button(preset, lab, () => { conc.set(v); update(); }, "sm"));

    const stats = QM.stats(view, [
      { key: "dbl", label: "Doublings" },
      { key: "dF", label: "Forcing &Delta;F" },
      { key: "dT", label: "Equilibrium &Delta;T" },
      { key: "c15", label: "CO<sub>2</sub> for 1.5 °C" },
      { key: "c20", label: "CO<sub>2</sub> for 2 °C" },
    ]);
    const canvas = h("canvas", { class: "chart" });
    view.append(canvas);
    const verdict = h("div", { class: "verdict" });
    view.append(verdict);

    const dT = (c, S) => S * Math.log(c / C0) / Math.LN2;
    const draw = QM.plot(canvas, () => {
      const S = sens.value, pts = [];
      for (let c = 280; c <= 1120; c += 10) pts.push([c, dT(c, S)]);
      return {
        x: { min: 280, max: 1120, label: "CO2 concentration (ppm)" },
        y: { min: 0, max: Math.max(6, 2 * S + 0.5), label: "Equilibrium warming (°C)" },
        series: [{ points: pts, color: "accent", label: "S log2(C/280)" }],
        marks: [{ y: 1.5, label: "1.5 °C", color: "warn" }, { y: 2, label: "2 °C", color: "bad" }, { x: 560, label: "1 doubling", color: "muted" }],
        dots: [{ x: conc.value, y: dT(conc.value, S), label: QM.fixed(dT(conc.value, S), 2) + " °C", color: "hi" }],
      };
    });

    function update() {
      const C = conc.value, S = sens.value;
      const n = Math.log(C / C0) / Math.LN2;
      const F = 5.35 * Math.log(C / C0);
      const T = S * n;
      const c15 = C0 * Math.pow(2, 1.5 / S), c20 = C0 * Math.pow(2, 2 / S);
      stats.set("dbl", QM.fixed(n, 2));
      stats.set("dF", QM.fixed(F, 2) + " W/m&sup2;");
      stats.set("dT", QM.fixed(T, 2) + " °C", T >= 2 ? "bad" : T >= 1.5 ? "warn" : "good");
      stats.set("c15", fmt(c15, 3) + " ppm");
      stats.set("c20", fmt(c20, 3) + " ppm");
      verdict.className = "verdict " + (T >= 2 ? "bad" : T >= 1.5 ? "warn" : "good");
      verdict.innerHTML = `At <b>${C} ppm</b>, CO<sub>2</sub> has gone through <b>${QM.fixed(n, 2)}</b> doublings since pre-industrial, a forcing of ${QM.fixed(F, 2)} W/m&sup2;. With $S$ = ${S.toFixed(1)} °C the long-run warming from CO<sub>2</sub> alone is <b>${QM.fixed(T, 2)} °C</b>. ` +
        (C === 410 ? "The chart on slide 10 shows only about 1.1 °C for 2019: the oceans are still catching up (the 20-year lag) and sulphur aerosols mask part of the warming. " : "") +
        `Each doubling adds the same ${S.toFixed(1)} °C: 280 to 560 ppm adds as much as 560 to 1&nbsp;120 ppm. (Formulas: background, see Definitions 4.1 and 4.2.)`;
      QM.math(verdict);
      draw();
    }
    conc.onchange = sens.onchange = update;
    update();
  }

  /* ---------- Lab 4: material demand vs population and GDP (lecture 1, slide 14, IEA 2019) ---------- */
  function labMaterials(el) {
    const { controls, view } = QM.lab(el, {
      title: "Why demand outgrows population: splitting growth into P &times; A &times; T",
      hint: "Pick a material and a year. The growth since 1971 splits into population, affluence (GDP per person) and intensity (material per unit of GDP).",
    });
    const NAMES = { plastic: "Plastic", cement: "Cement", aluminium: "Aluminium", steel: "Steel" };
    const mat = QM.seg(controls, { label: "Material", options: Object.keys(NAMES).map((k) => [k, NAMES[k]]), value: "plastic" });
    const yr = QM.slider(controls, { label: "Year", min: 0, max: IEA_YEARS.length - 1, step: 1, value: IEA_YEARS.length - 1, fmt: (i) => String(IEA_YEARS[i]) });

    const stats = QM.stats(view, [
      { key: "m", label: "Demand index" },
      { key: "pc", label: "Per person &times;" },
      { key: "cagr", label: "Growth per year" },
      { key: "pop", label: "Population per year" },
    ]);
    const split = h("div", { class: "split" });
    const c1 = h("canvas", { class: "chart" }), c2 = h("canvas", { class: "chart" });
    split.append(c1, c2);
    view.append(split);
    const verdict = h("div", { class: "verdict" });
    view.append(verdict);

    const drawLines = QM.plot(c1, () => {
      const m = mat.value, i = yr.value;
      return {
        x: { min: 1971, max: 2017, label: "Year" },
        y: { min: 0, label: "Index (1971 = 100)" },
        series: [
          { points: IEA_YEARS.map((y, k) => [y, IEA[m][k]]), color: "hi", label: NAMES[m] },
          { points: IEA_YEARS.map((y, k) => [y, IEA.gdp[k]]), color: "tech", dash: true, label: "GDP" },
          { points: IEA_YEARS.map((y, k) => [y, IEA.population[k]]), color: "muted", dash: true, label: "Population" },
        ],
        marks: [{ x: IEA_YEARS[i], color: "muted" }],
        dots: [{ x: IEA_YEARS[i], y: IEA[m][i], color: "hi" }],
        legend: true,
      };
    });
    function factors() {
      const m = mat.value, i = yr.value;
      const M = IEA[m][i] / 100, P = IEA.population[i] / 100, G = IEA.gdp[i] / 100;
      return { M, P, A: G / P, T: M / G, G };
    }
    const drawBars = QM.bars(c2, () => {
      const f = factors();
      return {
        bars: [
          { label: "Population P", value: f.P, color: "muted" },
          { label: "Affluence A", value: f.A, color: "tech" },
          { label: "Intensity T", value: f.T, color: f.T >= 1 ? "bad" : "ok" },
          { label: "Demand P·A·T", value: f.M, color: "hi" },
        ],
        y: { min: 0, label: "Factor since 1971", fmt: (v) => QM.fixed(v, 1) },
        marks: [{ y: 1, label: "no change", color: "muted" }],
      };
    });

    function update() {
      const m = mat.value, i = yr.value, years = IEA_YEARS[i] - 1971;
      const f = factors();
      stats.set("m", fmt(IEA[m][i], 3));
      stats.set("pc", QM.fixed(f.M / f.P, 2));
      stats.set("cagr", years ? QM.fixed(100 * (Math.pow(f.M, 1 / years) - 1), 1) + "%" : "-");
      stats.set("pop", years ? QM.fixed(100 * (Math.pow(f.P, 1 / years) - 1), 1) + "%" : "-");
      if (!years) {
        verdict.className = "verdict";
        verdict.innerHTML = "1971 is the base year: every index is 100 and every factor is 1. Move the year slider.";
      } else {
        const dec = f.T < 1;
        verdict.className = "verdict " + (dec ? "warn" : "bad");
        verdict.innerHTML = `From 1971 to ${IEA_YEARS[i]}, ${NAMES[m].toLowerCase()} demand grew <b>${QM.fixed(f.M, 2)}&times;</b> = population ${QM.fixed(f.P, 2)} &times; affluence ${QM.fixed(f.A, 2)} &times; intensity ${QM.fixed(f.T, 2)}. ` +
          `Per person, demand grew ${QM.fixed(f.M / f.P, 1)}&times;, so population growth explains only a small part. ` +
          (dec ? `Intensity fell: ${NAMES[m].toLowerCase()} grew more slowly than GDP (relative decoupling), yet total demand still rose because people and incomes grew.`
               : `Intensity rose: ${NAMES[m].toLowerCase()} grew even faster than GDP, so there is no decoupling at all.`) +
          " (Index values read off the IEA chart, approximate.)";
      }
      drawLines();
      drawBars();
    }
    mat.onchange = yr.onchange = update;
    update();
  }

  /* ---------- Lab 5: how long will it last? (lecture 1, slide 15) ---------- */
  function labYears(el) {
    const { controls, view } = QM.lab(el, {
      title: "How long will it last? Years left = reserve / (people &times; use per person)",
      hint: "Pick a material, then change the population, the use per person and the growth of demand. The two numbers on the infographic are reproduced exactly by the first two presets.",
    });
    const mat = QM.select(controls, { label: "Material", options: METALS.map((m, i) => [String(i), m[0]]), value: "6" });
    const level = QM.seg(controls, { label: "Use per person", options: [["world", "Today's world"], ["half", "Half US"], ["us", "Full US"], ["custom", "Custom"]], value: "world" });
    const share = QM.slider(controls, { label: "Use per person, % of the 2006 US level", min: 0.5, max: 120, step: 0.5, value: 9.5, fmt: (v) => QM.fixed(v, 1) + "%" });
    const pop = QM.slider(controls, { label: "World population (billion)", min: 5, max: 11, step: 0.02, value: 6.58, fmt: (v) => QM.fixed(v, 2) });
    const grow = QM.slider(controls, { label: "Demand growth per year", min: 0, max: 5, step: 0.25, value: 0, fmt: (v) => QM.fixed(v, 2) + "%" });

    const stats = QM.stats(view, [
      { key: "R", label: "Reserve base (implied)" },
      { key: "C", label: "World use today" },
      { key: "cw", label: "Today's world use per person" },
      { key: "T", label: "Years left (static)" },
      { key: "Tg", label: "Years left (with growth)" },
    ]);
    const canvas = h("canvas", { class: "chart" });
    view.append(canvas);
    const verdict = h("div", { class: "verdict" });
    view.append(verdict);

    function model() {
      const [name, cUS, yToday, yHalf, rec] = METALS[Number(mat.value)];
      const R = yHalf * 0.5 * cUS * WORLD_POP_2007; // kg, implied by the half-US scenario
      const Ctoday = R / yToday; // kg per year, today's world consumption (= production)
      const sWorld = 0.5 * yHalf / yToday; // today's world use per person as a fraction of the US level
      const s = level.value === "world" ? sWorld : level.value === "half" ? 0.5 : level.value === "us" ? 1 : share.value / 100;
      const C = pop.value * 1e9 * s * cUS;
      const T = R / C;
      const g = grow.value / 100;
      const Tg = g > 0 ? Math.log(1 + g * T) / Math.log(1 + g) : T;
      return { name, cUS, yToday, yHalf, rec, R, Ctoday, sWorld, s, C, T, Tg, g };
    }
    const tonnes = (kg) => {
      const t = kg / 1000;
      return t >= 1e6 ? fmt(t / 1e6, 3) + " Mt" : t >= 1e3 ? fmt(t / 1e3, 3) + " kt" : fmt(t, 3) + " t";
    };
    const perPerson = (kg) => (kg >= 1 ? fmt(kg, 3) + " kg" : fmt(kg * 1000, 3) + " g");
    const draw = QM.bars(canvas, () => {
      const r = model();
      return {
        bars: [
          { label: "Today's rate", value: r.yToday, color: "muted" },
          { label: "Half US rate", value: r.yHalf, color: "muted" },
          { label: "Your scenario", value: r.T, color: "tech" },
          { label: "With growth", value: r.Tg, color: "hi" },
        ],
        y: { min: 0, label: "Years left", fmt: (v) => fmt(v, 3) },
        marks: [{ y: 50, label: "50 years", color: "warn" }],
      };
    });

    function syncSlider() {
      const r = model();
      if (level.value !== "custom") share.set(Math.round(r.s * 200) / 2);
    }
    function update() {
      const r = model();
      stats.set("R", tonnes(r.R));
      stats.set("C", tonnes(r.Ctoday) + "/yr");
      stats.set("cw", perPerson(r.sWorld * r.cUS) + " (" + QM.fixed(100 * r.sWorld, 1) + "% of US)");
      stats.set("T", fmt(r.T, 3), r.T < 50 ? "bad" : r.T < 100 ? "warn" : "good");
      stats.set("Tg", fmt(r.Tg, 3), r.Tg < 50 ? "bad" : r.Tg < 100 ? "warn" : "good");
      const lev = level.value === "world" ? "today's world average" : level.value === "half" ? "half the 2006 US level" : level.value === "us" ? "the full 2006 US level" : QM.fixed(100 * r.s, 1) + "% of the US level";
      verdict.className = "verdict " + (r.Tg < 50 ? "bad" : r.Tg < 100 ? "warn" : "good");
      verdict.innerHTML = `<b>${r.name}</b>: the graphic gives ${r.yToday} years at today's rate and ${r.yHalf} at half the US rate of ${perPerson(r.cUS)} per person. ` +
        `That implies a reserve base of about ${tonnes(r.R)} and a world use of ${tonnes(r.Ctoday)} per year. ` +
        `With ${QM.fixed(pop.value, 2)} billion people at ${lev}, the reserve lasts <b>${fmt(r.T, 3)} years</b>` +
        (r.g > 0 ? `, or <b>${fmt(r.Tg, 3)} years</b> if demand grows ${QM.fixed(100 * r.g, 2)}% per year` : "") + ". " +
        (r.rec == null ? "" : `Recycled material already meets ${r.rec}% of consumption. `) +
        "A static index ignores new discoveries, prices, substitution and recycling: read it as a warning sign, not a countdown.";
      draw();
    }
    mat.onchange = () => { syncSlider(); update(); };
    level.onchange = () => { syncSlider(); update(); };
    share.onchange = () => { level.set("custom", true); update(); };
    pop.onchange = grow.onchange = update;
    syncSlider();
    update();
  }

  /* ---------- Lab 6: stability landscape (toy model behind Steffen et al. 2018, Fig. 2) ---------- */
  function labLandscape(el) {
    const { controls, view } = QM.lab(el, {
      title: "A marble in the stability landscape: thresholds and hysteresis",
      hint: "Push the forcing up until the cool valley disappears, then bring it back down. Then add stewardship and try again. A toy model of the mechanism, not a climate model.",
    });
    // V(x) = x^4/4 - x^2/2 - F x + (k/2)(x - XS)^2 ; XS = -1 is the cool (Holocene-like) valley that stewardship holds on to.
    const XS = -1;
    const force = QM.slider(controls, { label: "Forcing $F$ (human push)", min: -0.6, max: 0.9, step: 0.01, value: 0, fmt: (v) => QM.fixed(v, 2) });
    const stew = QM.slider(controls, { label: "Stewardship $k$ (human negative feedback)", min: 0, max: 1.2, step: 0.05, value: 0, fmt: (v) => QM.fixed(v, 2) });
    const row = QM.btnRow(controls);
    let x = -1;
    QM.button(row, "Reset to the cool valley", () => { x = -1; force.set(0); stew.set(stew.value); relax(); update(); }, "sm");
    QM.button(row, "Jump to the hot valley", () => { x = 1.3; relax(); update(); }, "sm");

    const stats = QM.stats(view, [
      { key: "state", label: "Marble is in" },
      { key: "fc", label: "Tipping at F" },
      { key: "fb", label: "Return at F" },
    ]);
    const canvas = h("canvas", { class: "chart" });
    view.append(canvas);
    const verdict = h("div", { class: "verdict" });
    view.append(verdict);

    const V = (z, F, k) => z * z * z * z / 4 - z * z / 2 - F * z + (k / 2) * (z - XS) * (z - XS);
    const dV = (z, F, k) => z * z * z - z - F + k * (z - XS);
    function relax() {
      const F = force.value, k = stew.value;
      for (let i = 0; i < 40000; i++) {
        const g = dV(x, F, k);
        if (Math.abs(g) < 1e-7) break;
        x -= 0.01 * g;
        x = QM.clamp(x, -3, 3);
      }
    }
    // Fold points: g(z) = z^3 + (k-1) z - k XS has local extremes at z = -/+ sqrt((1-k)/3) when k < 1.
    function folds(k) {
      if (k >= 1) return null;
      const zm = Math.sqrt((1 - k) / 3);
      const g = (z) => z * z * z + (k - 1) * z - k * XS;
      return { up: g(-zm), down: g(zm) }; // cool valley exists for F < up; hot valley exists for F > down
    }
    const draw = QM.plot(canvas, () => {
      const F = force.value, k = stew.value, pts = [];
      for (let z = -2; z <= 2.0001; z += 0.025) pts.push([z, V(z, F, k)]);
      return {
        x: { min: -2, max: 2, label: "State of the Earth System (cooler to hotter)", fmt: () => "" },
        y: { label: "Potential V (low = stable)", fmt: (v) => QM.fixed(v, 1) },
        series: [{ points: pts, color: "tech" }],
        dots: [{ x, y: V(x, F, k), color: "hi", r: 8 }],
        bands: [{ x0: -2, x1: 0, color: "lo", alpha: 0.06 }, { x0: 0, x1: 2, color: "hi", alpha: 0.06 }],
      };
    });

    function update() {
      const F = force.value, k = stew.value;
      const f = folds(k);
      const hot = x > 0;
      stats.set("state", hot ? "hot valley" : "cool valley", hot ? "bad" : "good");
      stats.set("fc", f ? QM.fixed(f.up, 3) : "none");
      stats.set("fb", f ? QM.fixed(f.down, 3) : "none");
      let msg;
      if (!f) {
        msg = `With stewardship $k$ = ${QM.fixed(k, 2)} &ge; 1 there is only one valley: the landscape has no fork any more, and the state moves smoothly with the forcing. That is the idea of Stabilized Earth: a basin that exists because humans keep creating it.`;
      } else if (hot && F < f.up) {
        msg = `<b>Hysteresis.</b> The marble sits in the hot valley although the forcing (${QM.fixed(F, 2)}) is below the tipping value ${QM.fixed(f.up, 3)}. Removing the push does not bring it back; the forcing has to fall below ${QM.fixed(f.down, 3)} before the hot valley disappears.`;
      } else if (hot) {
        msg = `The forcing ${QM.fixed(F, 2)} is beyond the tipping value ${QM.fixed(f.up, 3)}: the cool valley no longer exists and intrinsic dynamics carried the marble into the hot valley, like the Hothouse Earth pathway beyond the planetary threshold.`;
      } else if (F > f.up - 0.08) {
        msg = `Close to the edge: the cool valley has almost merged with the hill at forcing ${QM.fixed(f.up, 3)}. A little more push and the marble rolls over.`;
      } else {
        msg = `The marble rests in the cool valley. It tips at forcing ${QM.fixed(f.up, 3)}` + (k > 0 ? ` (without stewardship: 0.385; stewardship $k$ = ${QM.fixed(k, 2)} moves the threshold out).` : " = $2/(3\\sqrt3)$, Result 7.3.");
      }
      verdict.className = "verdict " + (hot ? "bad" : f && F > f.up - 0.08 ? "warn" : "good");
      verdict.innerHTML = msg;
      QM.math(verdict);
      draw();
    }
    force.onchange = stew.onchange = () => { relax(); update(); };
    relax();
    update();
  }

  /* ---------- Lab 7: feedback gain and Table 1 (Steffen et al. 2018) ---------- */
  function labFeedback(el) {
    const { controls, view } = QM.lab(el, {
      title: "Feedback amplification: &Delta;T = &Delta;T<sub>0</sub> / (1 &minus; f)",
      hint: "Switch the Table 1 feedbacks on and off and add gain from other feedbacks. Each feedback's gain is calibrated so that the five together turn 2 °C into the paper's 2.47 °C.",
    });
    const t0 = QM.slider(controls, { label: "Direct warming &Delta;T<sub>0</sub>", min: 0.5, max: 4, step: 0.1, value: 2, fmt: (v) => QM.fixed(v, 1) + " °C" });
    const g = QM.group(controls, "Table 1 feedbacks");
    const tog = {};
    TABLE1.forEach((t) => { tog[t.key] = QM.toggle(g, { label: t.label + " (" + t.v + " °C)", value: true }); });
    const extra = QM.slider(controls, { label: "Extra gain from other feedbacks (illustrative)", min: 0, max: 0.8, step: 0.01, value: 0, fmt: (v) => QM.fixed(v, 2) });

    const stats = QM.stats(view, [
      { key: "f", label: "Total gain f" },
      { key: "amp", label: "Amplification 1/(1 &minus; f)" },
      { key: "T", label: "Total warming" },
      { key: "fb", label: "Of which feedbacks" },
    ]);
    const canvas = h("canvas", { class: "chart" });
    view.append(canvas);
    const table = h("div", { class: "table-wrap" });
    view.append(table);
    const verdict = h("div", { class: "verdict" });
    view.append(verdict);

    // Calibration: with all five on and dT0 = 2, total = 2.47, so f_i = v_i / (2 + 0.47).
    const gainOf = (t) => t.v / (TABLE1_BASE + TABLE1_TOTAL);
    const gain = () => TABLE1.reduce((a, t) => a + (tog[t.key].value ? gainOf(t) : 0), 0) + extra.value;
    const draw = QM.plot(canvas, () => {
      const T0 = t0.value, f = gain(), pts = [];
      for (let ff = 0; ff <= 0.9001; ff += 0.01) pts.push([ff, T0 / (1 - ff)]);
      const cur = f < 1 ? T0 / (1 - f) : null;
      return {
        x: { min: 0, max: 0.9, label: "Feedback gain f" },
        y: { min: 0, max: Math.max(8, T0 * 2.5), label: "Total warming (°C)" },
        series: [{ points: pts, color: "accent" }],
        marks: [{ y: 2, label: "about 2 °C threshold", color: "bad" }],
        dots: cur != null && f <= 0.9 ? [{ x: f, y: Math.min(cur, 40), label: QM.fixed(cur, 2) + " °C", color: "hi" }] : [],
      };
    });

    function update() {
      const T0 = t0.value, f = gain();
      const on = TABLE1.filter((t) => tog[t.key].value);
      stats.set("f", QM.fixed(f, 3));
      if (f >= 1) {
        stats.set("amp", "&infin;", "bad");
        stats.set("T", "runaway", "bad");
        stats.set("fb", "-");
      } else {
        const T = T0 / (1 - f);
        stats.set("amp", QM.fixed(1 / (1 - f), 3));
        stats.set("T", QM.fixed(T, 2) + " °C", T >= 2 ? "bad" : T >= 1.5 ? "warn" : "good");
        stats.set("fb", "+" + QM.fixed(T - T0, 2) + " °C");
      }
      let rows = "<table class=\"dt\"><tr><th>Round</th><th class=\"mono\">Added this round</th><th class=\"mono\">Running total</th></tr>";
      let add = T0, tot = 0;
      for (let r = 0; r <= 5; r++) {
        tot += add;
        rows += `<tr><td>${r === 0 ? "Direct" : "Feedback round " + r}</td><td class="num">${QM.fixed(add, 3)} °C</td><td class="num">${QM.fixed(tot, 3)} °C</td></tr>`;
        add *= f;
      }
      rows += `<tr class="on"><td>Limit (all rounds)</td><td class="num"></td><td class="num">${f < 1 ? QM.fixed(T0 / (1 - f), 3) + " °C" : "no limit"}</td></tr></table>`;
      table.innerHTML = rows;
      const sumOn = on.reduce((a, t) => a + t.v, 0);
      let msg;
      if (f >= 1) msg = "<b>Runaway.</b> With a gain of 1 or more the series 1 + f + f&sup2; + ... never converges: each round adds at least as much as the last. That is the mathematical picture of a self-perpetuating process.";
      else if (on.length === TABLE1.length && extra.value === 0 && Math.abs(T0 - 2) < 1e-9) msg = "<b>Table 1 reproduced.</b> All five carbon-cycle feedbacks give a gain of 0.47 / 2.47 = 0.19, turning 2 °C of direct warming into 2.47 °C: the paper's +0.47 °C by 2100. Now add extra gain to see how a modest amplification near 2 °C becomes a large one as f grows.";
      else msg = `Active Table 1 feedbacks add up to ${QM.fixed(sumOn, 2)} °C at 2 °C (gain ${QM.fixed(f - extra.value, 3)}). With ${extra.value > 0 ? "an extra gain of " + QM.fixed(extra.value, 2) + " " : ""}total gain ${QM.fixed(f, 3)}, ${QM.fixed(T0, 1)} °C of direct warming becomes <b>${QM.fixed(T0 / (1 - f), 2)} °C</b>. The curve is flat for small f and explodes as f approaches 1: amplification is nonlinear.`;
      verdict.className = "verdict " + (f >= 1 ? "bad" : f > 0.5 ? "warn" : "good");
      verdict.innerHTML = msg;
      draw();
    }
    t0.onchange = extra.onchange = update;
    TABLE1.forEach((t) => { tog[t.key].onchange = update; });
    update();
  }

  /* ---------- Lab 8: tipping cascade toy model (Steffen et al. 2018, Fig. 3 and Table 1) ---------- */
  function labCascade(el) {
    const { controls, view } = QM.lab(el, {
      title: "Dominoes of different heights: a tipping cascade toy model",
      hint: "Raise the warming and watch which tipping elements fall. Then let tipped elements weaken their neighbours (the arrows of Fig. 3) or add warming of their own. Elements and arrows are the paper's; thresholds within each band, interaction and extra warming are knobs you choose.",
    });
    const warm = QM.slider(controls, { label: "Human-caused warming", min: 0.5, max: 6, step: 0.1, value: 1.5, fmt: (v) => QM.fixed(v, 1) + " °C" });
    const where = QM.seg(controls, { label: "Thresholds within each band", options: [["0", "Low end"], ["1", "Middle"], ["2", "High end"]], value: "1" });
    const inter = QM.slider(controls, { label: "Interaction $s$: threshold drop per tipped neighbour", min: 0, max: 2, step: 0.1, value: 0.5, fmt: (v) => QM.fixed(v, 1) + " °C" });
    const perEl = QM.slider(controls, { label: "Extra warming $w$ per tipped element (illustrative)", min: 0, max: 0.3, step: 0.01, value: 0, fmt: (v) => QM.fixed(v, 2) + " °C" });
    const fb = QM.toggle(controls, { label: "Add Table 1 carbon feedbacks (+0.47 °C per 2 °C)", value: false });

    const stats = QM.stats(view, [
      { key: "teff", label: "Effective warming" },
      { key: "first", label: "Tipped directly" },
      { key: "casc", label: "Tipped by cascade" },
      { key: "start", label: "Cascade starts at" },
    ]);
    const stage = h("div", { class: "stage" });
    view.append(stage);
    const keyrow = h("div", { class: "keyrow", html:
      '<span><i style="border:2px solid #d4a017"></i>band 1 to 3 °C</span><span><i style="border:2px solid #c76a2a"></i>3 to 5 °C</span><span><i style="border:2px solid #a31f2a"></i>above 5 °C</span>' +
      '<span><i style="background:var(--warn-soft)"></i>within 0.5 °C of tipping</span><span><i style="background:var(--bad-soft)"></i>tipped directly</span><span><i style="background:var(--bad)"></i>tipped by cascade</span>' });
    view.append(keyrow);
    const verdict = h("div", { class: "verdict" });
    view.append(verdict);

    const idx = {};
    TIP.forEach((t, i) => { idx[t.id] = i; });
    const nbrs = TIP.map(() => []); // nbrs[i] = elements whose tipping lowers i's threshold
    TIP_EDGES.forEach(([a, b, kind]) => { nbrs[idx[b]].push(idx[a]); if (kind === "both") nbrs[idx[a]].push(idx[b]); });

    function simulate(T, pos, s, w, useFb) {
      const base = TIP.map((t) => TIP_BANDS[t.c][pos]);
      const round = TIP.map(() => 0);
      const fbFactor = useFb ? 1 + TABLE1_TOTAL / TABLE1_BASE : 1;
      let r = 0, teff = T * fbFactor, changed = true;
      while (changed && r < 40) {
        r++;
        changed = false;
        const n = round.filter((x) => x > 0).length;
        teff = T * fbFactor + w * n;
        const newly = [];
        TIP.forEach((t, i) => {
          if (round[i]) return;
          const k = nbrs[i].filter((j) => round[j] > 0).length;
          if (teff >= base[i] - s * k - 1e-9) newly.push(i);
        });
        newly.forEach((i) => { round[i] = r; });
        if (newly.length) changed = true;
      }
      const n = round.filter((x) => x > 0).length;
      teff = T * fbFactor + w * n;
      const eff = TIP.map((t, i) => base[i] - s * nbrs[i].filter((j) => round[j] > 0).length);
      return { round, teff, eff, base };
    }
    function cascadeStart(pos, s, w, useFb) {
      for (let i = 0; i <= 150; i++) {
        const T = Math.round(50 + 5 * i) / 100;
        const r = simulate(T, pos, s, w, useFb);
        if (r.round.some((x) => x > 1)) return T;
      }
      return null;
    }

    function draw(res) {
      let edges = "";
      TIP_EDGES.forEach(([a, b]) => {
        const A = TIP[idx[a]], B = TIP[idx[b]];
        const hot = res.round[idx[a]] > 0 && res.round[idx[b]] > 0;
        edges += `<line class="edge${hot ? " hot" : ""}" x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}"/>`;
      });
      let nodes = "";
      TIP.forEach((t, i) => {
        const r = res.round[i];
        let cls = "node c" + t.c + " ";
        if (r === 1) cls += "tipped";
        else if (r > 1) cls += "tipped cascade";
        else if (res.eff[i] - res.teff <= 0.5) cls += "near";
        else cls += "safe";
        const dark = r > 1;
        const lines = t.name.map((ln, k) => `<text x="${t.x}" y="${t.y + (k - (t.name.length - 1) / 2) * 12}"${dark ? ' class="on-dark"' : ""}>${ln}</text>`).join("");
        nodes += `<ellipse class="${cls}" cx="${t.x}" cy="${t.y}" rx="52" ry="${t.name.length > 1 ? 21 : 15}"/>${lines}`;
      });
      stage.innerHTML = `<svg class="casc" viewBox="20 40 640 390" role="img" aria-label="Network of tipping elements laid out as on the map of Fig. 3, coloured by state">${edges}${nodes}</svg>`;
    }

    function update() {
      const pos = Number(where.value), s = inter.value, w = perEl.value, useFb = fb.value;
      const res = simulate(warm.value, pos, s, w, useFb);
      const first = res.round.filter((x) => x === 1).length;
      const casc = res.round.filter((x) => x > 1).length;
      const start = cascadeStart(pos, s, w, useFb);
      stats.set("teff", QM.fixed(res.teff, 2) + " °C", res.teff >= 2 ? "bad" : res.teff >= 1.5 ? "warn" : "good");
      stats.set("first", String(first), first ? "warn" : "good");
      stats.set("casc", String(casc), casc ? "bad" : "good");
      stats.set("start", start == null ? "not below 8 °C" : QM.fixed(start, 2) + " °C");
      draw(res);
      const names = (pred) => TIP.filter((t, i) => pred(res.round[i])).map((t) => t.name.join(" ")).join(", ");
      let msg = "";
      if (!first) msg = `At ${QM.fixed(res.teff, 2)} °C of effective warming no element has reached its threshold (with these settings the lowest thresholds sit at ${TIP_BANDS[1][pos]} °C).`;
      else {
        msg = `<b>Tipped directly:</b> ${names((x) => x === 1)}.`;
        if (casc) msg += ` <b>Tipped through the cascade:</b> ${names((x) => x > 1)}. These would have stayed up at this warming without the interactions or the extra warming from tipped elements.`;
        else msg += " No cascade: the interactions are not strong enough to topple a neighbour at this warming.";
      }
      if (start != null) msg += ` With these settings the first cascade appears at <b>${QM.fixed(start, 2)} °C</b> of human-caused warming${start <= 2.05 ? ", within the Paris range: the logic behind the paper's risk-averse threshold of about 2 °C." : "."}`;
      verdict.className = "verdict " + (casc ? "bad" : first ? "warn" : "good");
      verdict.innerHTML = msg;
    }
    warm.onchange = where.onchange = inter.onchange = perEl.onchange = fb.onchange = update;
    update();
  }

  /* ---------- Lab 9: Green Deal pathway (lecture 2, slide 9) ---------- */
  function labGreenDeal(el) {
    const { controls, view } = QM.lab(el, {
      title: "From today to &minus;55% by 2030 and net zero by 2050",
      hint: "Emissions as an index, 1990 = 100. Choose today's level, the shape of the path to 2030 and the year cuts begin. Compare the required yearly cut and the cumulative emissions, which drive warming.",
    });
    const now = QM.slider(controls, { label: "Emissions in " + GD.start + " (1990 = 100)", min: 40, max: 110, step: 1, value: GD.startIndex, fmt: (v) => String(v) });
    const shape = QM.seg(controls, { label: "Path to 2030", options: [["lin", "Linear"], ["exp", "Constant %"]], value: "exp" });
    const delay = QM.slider(controls, { label: "Cuts start in", min: GD.start, max: 2029, step: 1, value: GD.start, fmt: (v) => String(v) });
    const gdp = QM.slider(controls, { label: "GDP growth per year", min: 0, max: 4, step: 0.1, value: 1.5, fmt: (v) => QM.fixed(v, 1) + "%" });

    const stats = QM.stats(view, [
      { key: "r", label: "Yearly cut to 2030" },
      { key: "lin", label: "Linear cut" },
      { key: "int", label: "Intensity cut / yr" },
      { key: "cum", label: GD.start + " to 2050 total" },
      { key: "extra", label: "Extra from delay" },
    ]);
    const canvas = h("canvas", { class: "chart tall" });
    view.append(canvas);
    const verdict = h("div", { class: "verdict" });
    view.append(verdict);

    function path(E0, d, kind) {
      const tgt = Math.min(GD.target2030, E0);
      const pts = [];
      for (let y = GD.start; y <= GD.netZeroYear; y++) {
        let e;
        if (y <= d) e = E0;
        else if (y <= 2030) {
          const u = (y - d) / (2030 - d);
          e = kind === "lin" ? E0 + (tgt - E0) * u : E0 * Math.pow(tgt / E0, u);
        } else e = tgt * (GD.netZeroYear - y) / (GD.netZeroYear - 2030);
        pts.push([y, e]);
      }
      return pts;
    }
    const cum = (pts) => pts.reduce((a, p) => a + p[1], 0) / 100; // in years of 1990 emissions
    const draw = QM.plot(canvas, () => {
      const E0 = now.value, d = delay.value, kind = shape.value;
      const series = [{ points: path(E0, d, kind), color: "accent", label: "Your path", width: 2.6 }];
      if (d > GD.start) series.push({ points: path(E0, GD.start, kind), color: "muted", dash: true, label: "Start now" });
      return {
        x: { min: GD.start, max: GD.netZeroYear, label: "Year", fmt: (v) => String(Math.round(v)) },
        y: { min: 0, max: Math.max(110, E0 + 5), label: "Emissions (1990 = 100)" },
        series,
        marks: [{ y: 100, label: "1990 level", color: "muted" }, { x: 2030, label: "2030", color: "muted" }],
        dots: [{ x: 2030, y: GD.target2030, label: "-55%", color: "bad" }, { x: GD.netZeroYear, y: 0, label: "net zero", color: "ok" }],
        legend: true,
      };
    });

    function update() {
      const E0 = now.value, d = delay.value, kind = shape.value, g = gdp.value / 100;
      const n = 2030 - d;
      const tgt = Math.min(GD.target2030, E0);
      const r = n > 0 ? 1 - Math.pow(tgt / E0, 1 / n) : 0;
      const linCut = n > 0 ? (E0 - tgt) / n : 0;
      const nAll = 2030 - GD.start;
      const intensityRatio = (tgt / E0) / Math.pow(1 + g, nAll);
      const intCut = 1 - Math.pow(intensityRatio, 1 / nAll);
      const mine = cum(path(E0, d, kind)), base = cum(path(E0, GD.start, kind));
      stats.set("r", QM.fixed(100 * r, 1) + "%", r > 0.06 ? "bad" : r > 0.035 ? "warn" : "good");
      stats.set("lin", QM.fixed(linCut, 1) + " pts/yr");
      stats.set("int", QM.fixed(100 * intCut, 1) + "%");
      stats.set("cum", QM.fixed(mine, 1) + " &times; 1990");
      stats.set("extra", d > GD.start ? "+" + QM.fixed(mine - base, 1) + " &times; 1990" : "0", d > GD.start ? "bad" : "good");
      const hist = 1 - Math.pow((GD.startIndex / 100) / (1 + GD.gdpGrowth19902023), 1 / (GD.start - 1990));
      let msg;
      if (E0 <= GD.target2030) msg = `At ${E0} the 2030 target of 45 is already met; the remaining task is the straight line to net zero in 2050. Cumulative emissions ${GD.start} to 2050: ${QM.fixed(mine, 1)} times the 1990 annual emissions.`;
      else {
        msg = `From ${E0} in ${GD.start} to 45 in 2030 ` + (d > GD.start ? `with cuts starting only in ${d}, ` : "") +
          `you need <b>${QM.fixed(100 * r, 1)}% less every year</b> (or ${QM.fixed(linCut, 1)} index points per year on a straight line). ` +
          `With GDP growing ${QM.fixed(100 * g, 1)}% a year, emissions per unit of GDP must fall ${QM.fixed(100 * intCut, 1)}% a year: absolute decoupling. ` +
          `For comparison, 1990 to 2023 the EU's intensity fell about ${QM.fixed(100 * hist, 1)}% a year (background numbers). `;
        if (d > GD.start) msg += `Waiting until ${d} adds <b>${QM.fixed(mine - base, 1)} years' worth of 1990 emissions</b> to the cumulative total, and because warming follows cumulative emissions, delay costs warming even if the 2030 point is still hit.`;
        else msg += `Cumulative ${GD.start} to 2050: ${QM.fixed(mine, 1)} times the 1990 annual emissions. Try delaying the start.`;
      }
      verdict.className = "verdict " + (r > 0.06 || d > GD.start ? "bad" : r > 0.035 ? "warn" : "good");
      verdict.innerHTML = msg;
      draw();
    }
    now.onchange = shape.onchange = delay.onchange = gdp.onchange = update;
    update();
  }

  /* ---------- Lab 10: EU taxonomy four-condition check and KPI (lecture 2, slides 10 and 11; EU web page) ---------- */
  function labTaxonomy(el) {
    const { controls, view } = QM.lab(el, {
      title: "Is it taxonomy-aligned? Four conditions and the turnover KPI",
      hint: "An invented company with five activities. Select an activity and change its facts; the table and the company's aligned share of turnover update. Minimum safeguards are checked for the company as a whole.",
    });
    // Invented company for illustration (turnover in million euro). The rules are the Taxonomy Regulation's.
    const CASE = [
      { name: "Onshore wind farm", turnover: 120, eligible: true, sc: 0, tsc: true, harm: [], note: "Electricity from wind; a bird and bat study was done and the site avoids protected habitats." },
      { name: "Gas-fired peak power plant", turnover: 60, eligible: true, sc: 0, tsc: false, harm: [], note: "Listed since the Complementary Climate Delegated Act (2022), but its emissions exceed the screening threshold." },
      { name: "Solar panel factory", turnover: 80, eligible: true, sc: 0, tsc: true, harm: [4], note: "Makes renewable energy technology, but discharges untreated process wastewater into a river." },
      { name: "Battery recycling plant", turnover: 25, eligible: true, sc: 3, tsc: true, harm: [], note: "Recovers metals from used batteries and meets the circular economy criteria." },
      { name: "IT consulting", turnover: 15, eligible: false, sc: -1, tsc: false, harm: [], note: "Not described in the delegated acts, so it cannot be assessed." },
    ];
    const clone = () => CASE.map((a) => Object.assign({}, a, { harm: a.harm.slice() }));
    let acts = clone();
    let ms = true;

    const pick = QM.select(controls, { label: "Activity", options: CASE.map((a, i) => [String(i), a.name + " (" + a.turnover + " M€)"]), value: "2" });
    const note = h("p", { class: "lab-hint" });
    controls.append(note);
    const tElig = QM.toggle(controls, { label: "Described in the delegated acts (eligible)", value: true });
    const sc = QM.select(controls, { label: "1. Substantial contribution to", options: [["-1", "None"]].concat(OBJ.map((o, i) => [String(i), (i + 1) + ". " + o])), value: "0" });
    const g = QM.group(controls, "2. Significant harm to");
    const harm = OBJ.map((o, i) => QM.toggle(g, { label: (i + 1) + ". " + o, value: false }));
    const tTsc = QM.toggle(controls, { label: "4. Meets the technical screening criteria", value: true });
    const tMs = QM.toggle(controls, { label: "3. Company meets minimum safeguards", value: true });
    const row = QM.btnRow(controls);
    QM.button(row, "Reset to the case facts", () => { acts = clone(); ms = true; load(); update(); }, "sm");

    const stats = QM.stats(view, [
      { key: "tot", label: "Turnover" },
      { key: "elig", label: "Eligible share" },
      { key: "al", label: "Aligned share (KPI)" },
      { key: "ena", label: "Eligible, not aligned" },
    ]);
    const table = h("div", { class: "table-wrap" });
    view.append(table);
    const canvas = h("canvas", { class: "chart short" });
    view.append(canvas);
    const verdict = h("div", { class: "verdict" });
    view.append(verdict);

    function status(a) {
      if (!a.eligible) return { s: "Not eligible", ok: false, why: ["not described in the delegated acts"] };
      const why = [];
      if (a.sc < 0) why.push("no substantial contribution to any objective");
      const other = a.harm.filter((k) => k !== a.sc);
      if (other.length) why.push("significant harm to " + other.map((k) => (k + 1) + " (" + OBJ[k].toLowerCase() + ")").join(", "));
      if (!ms) why.push("the company fails the minimum safeguards");
      if (!a.tsc) why.push("technical screening criteria not met");
      return why.length ? { s: "Eligible, not aligned", ok: false, why } : { s: "Aligned", ok: true, why: [] };
    }
    const draw = QM.bars(canvas, () => {
      const t = totals();
      return {
        bars: [
          { label: "Aligned", value: t.al, color: "ok" },
          { label: "Eligible, not aligned", value: t.elig - t.al, color: "warn" },
          { label: "Not eligible", value: t.tot - t.elig, color: "muted" },
        ],
        y: { min: 0, label: "Turnover (M€)", fmt: (v) => QM.fixed(v) },
      };
    });
    function totals() {
      let tot = 0, elig = 0, al = 0;
      acts.forEach((a) => { tot += a.turnover; if (a.eligible) elig += a.turnover; if (status(a).ok) al += a.turnover; });
      return { tot, elig, al };
    }
    function load() {
      const a = acts[Number(pick.value)];
      note.innerHTML = CASE[Number(pick.value)].note;
      tElig.set(a.eligible, true);
      sc.set(String(a.sc), true);
      harm.forEach((t, k) => { t.set(a.harm.indexOf(k) !== -1, true); t.input.disabled = k === a.sc; });
      tTsc.set(a.tsc, true);
      tMs.set(ms, true);
    }
    function save() {
      const a = acts[Number(pick.value)];
      a.eligible = tElig.value;
      a.sc = Number(sc.value);
      a.harm = harm.map((t, k) => (t.value ? k : -1)).filter((k) => k >= 0);
      a.tsc = tTsc.value;
      ms = tMs.value;
      harm.forEach((t, k) => { t.input.disabled = k === a.sc; });
    }
    function update() {
      const t = totals();
      stats.set("tot", QM.fixed(t.tot) + " M€");
      stats.set("elig", pct(t.elig / t.tot, 1));
      stats.set("al", pct(t.al / t.tot, 1), t.al / t.tot >= 0.5 ? "good" : "warn");
      stats.set("ena", pct((t.elig - t.al) / t.tot, 1), "warn");
      const yes = (b) => (b ? '<span class="tx-yes">yes</span>' : '<span class="tx-no">no</span>');
      let rows = '<table class="dt"><tr><th>Activity</th><th class="mono">M€</th><th>Eligible</th><th>SC</th><th>DNSH</th><th>TSC</th><th>Status</th></tr>';
      acts.forEach((a, i) => {
        const st = status(a);
        const dnsh = a.harm.filter((k) => k !== a.sc).length === 0;
        const cls = st.ok ? "good" : a.eligible ? "" : "";
        rows += `<tr class="${i === Number(pick.value) ? "on" : cls}"><td>${a.name}</td><td class="num">${a.turnover}</td><td>${yes(a.eligible)}</td>` +
          `<td>${a.eligible ? (a.sc >= 0 ? "obj. " + (a.sc + 1) : '<span class="tx-no">none</span>') : '<span class="tx-na">-</span>'}</td>` +
          `<td>${a.eligible ? yes(dnsh) : '<span class="tx-na">-</span>'}</td><td>${a.eligible ? yes(a.tsc) : '<span class="tx-na">-</span>'}</td>` +
          `<td><b>${st.s}</b></td></tr>`;
      });
      rows += `<tr><td colspan="7">Minimum safeguards (company level): ${yes(ms)}</td></tr></table>`;
      table.innerHTML = rows;
      const a = acts[Number(pick.value)];
      const st = status(a);
      verdict.className = "verdict " + (st.ok ? "good" : a.eligible ? "warn" : "bad");
      verdict.innerHTML = `<b>${a.name}: ${st.s}.</b> ` + (st.ok ? `It contributes substantially to objective ${a.sc + 1} (${OBJ[a.sc].toLowerCase()}), does no significant harm to the other five, meets the screening criteria, and the company meets the minimum safeguards.` : "Fails because: " + st.why.join("; ") + ".") +
        ` Company KPI: aligned turnover ${QM.fixed(t.al)} of ${QM.fixed(t.tot)} M€ = <b>${pct(t.al / t.tot, 1)}</b>; eligible ${pct(t.elig / t.tot, 1)}.`;
      draw();
    }
    pick.onchange = () => { load(); update(); };
    [tElig, sc, tTsc, tMs].concat(harm).forEach((c) => { c.onchange = () => { save(); update(); }; });
    load();
    update();
  }

  QM.boot("sustainability-challenges", {
    "pillars-venn": labPillars,
    "sdg-explorer": labSdg,
    "co2-warming": labCo2,
    "material-demand": labMaterials,
    "years-left": labYears,
    "stability-landscape": labLandscape,
    "feedback-gain": labFeedback,
    "tipping-cascade": labCascade,
    "green-deal-pathway": labGreenDeal,
    "taxonomy-check": labTaxonomy,
  }, QUIZ);
})();
