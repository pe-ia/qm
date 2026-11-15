/* Week 2, Assessment framework and functional unit: the quiz bank and the interactive labs of this page.
   Course data used by the labs (each constant cites its source):
     - IPAT slides (Video 1, slide 7): P·A grows by a factor 4 to 5 in 50 years; T must fall by a factor 4 to 20.
     - Framework slides (Video 3, slide 6): the example inventory (g emitted to air, decimal commas on the slide).
     - Teaching session slide 11: reference flows of paint A (0.67 L) and paint B (0.15 L); slide 23: EV process flowchart.
     - Teaching session slides 13 to 20 and the exercise solution: functional units of the car and the coffee.
     - Self-assessment questions 1 to 8 (with the course's feedback for Q5 and Q7).
     - McAloone and Bey (2009), steps 1 to 3: MECO categories and examples.
   GWP100 values are the IPCC AR6 values that the Week 4 lecture uses. Every other number is marked
   "illustrative" in the lab that uses it. No database (ecoinvent) values are used on this page. */
(function () {
  "use strict";
  const h = QM.h;
  const fmt = QM.fmt;
  const esc = QM.esc;

  /* Percent with a fixed number of decimals, from a fraction. */
  const pc = (x, d) => QM.fixed(100 * x, d == null ? 1 : d) + "%";
  /* The same inside KaTeX, where % starts a comment and must be escaped. */
  const pcm = (x, d) => QM.fixed(100 * x, d == null ? 1 : d) + "\\%";
  /* Factor such as "×4.00". */
  const fx = (x, d) => "×" + QM.fixed(x, d == null ? 2 : d);

  /* =====================================================================
     Data from the course material
     ===================================================================== */
  // IPAT slides, slide 7: "P · A = the total human demand/consumption will grow by at least a factor of 4-5 in 50 years";
  // "T (I/GDP) should be reduced by a factor 4 to 20".
  const COURSE = { demandGrowthLo: 4, demandGrowthHi: 5, years: 50, factorLo: 4, factorHi: 20 };

  // Framework slides, slide 6 (inventory table, "Emission to air", g): greenhouse gases and some other substances.
  const INVENTORY = {
    co2: 260,      // Carbondioxide 124-38-9: 2,6E+02 g
    ch4: 0.005,    // Methane 74-82-8: 5,0E-03 g
    n2o: 0.017,    // Nitrous oxide (N2O) 10024-97-2: 1,7E-02 g
    others: [      // not greenhouse gases in the course's GWP list: they count in other impact categories
      ["Sulphur dioxide (SO₂)", "1.3 g", "acidification"],
      ["Nitrogen oxides (NOx)", "1.1 g", "acidification, photochemical ozone formation, eutrophication"],
      ["Carbon monoxide (CO)", "0.19 g", "photochemical ozone formation"],
      ["Benzene", "0.050 g", "human toxicity, photochemical ozone formation"],
      ["Lead (Pb)", "8.5 × 10⁻⁶ g", "human and ecological toxicity"],
      ["Mercury (Hg)", "2.7 × 10⁻⁶ g", "human and ecological toxicity"],
    ],
  };
  // Week 4 lecture slides: GWP100 from IPCC AR6, Tables 7.15 and 7.SM.7 (kg CO2-eq per kg).
  // AR5 values (without climate-carbon feedback) are added for comparison only.
  const GWP = {
    ar6f: { label: "IPCC AR6, fossil methane (course, Week 4)", co2: 1, ch4: 29.8, n2o: 273 },
    ar6b: { label: "IPCC AR6, biogenic methane (course, Week 4)", co2: 1, ch4: 27.0, n2o: 273 },
    ar5: { label: "IPCC AR5 (older, for comparison)", co2: 1, ch4: 28, n2o: 265 },
  };

  // Teaching session slide 11: reference flows for the paint functional unit
  // ("Complete coverage of 1 m2 primed outdoor wall for 10 years in Germany in a uniform color at 99.9% opacity").
  const PAINT = {
    years: 10,
    A: { litres: 0.67, coats: 2, jobLife: 2.5 },  // "needs two applications and a re-paint every 2½ years"
    B: { litres: 0.15, coats: 1, jobLife: 5 },    // "only needs one application and lasts 5 years until re-paint"
  };
  // Implied litres per m2 per coat (derived from the slide's totals: 10/2.5 = 4 jobs x 2 coats = 8 coats; 10/5 = 2 coats).
  PAINT.A.perCoat = PAINT.A.litres / ((PAINT.years / PAINT.A.jobLife) * PAINT.A.coats); // 0.08375
  PAINT.B.perCoat = PAINT.B.litres / ((PAINT.years / PAINT.B.jobLife) * PAINT.B.coats); // 0.075

  // Framework slides, slide 8: "a glass bottle can be reused 30 times" (x 30 cartons for the same function).
  const MILK_USES = 30;

  /* =====================================================================
     Quiz bank: one entry per data-quiz block. Every option is [html, correct, why].
     The eight self-assessment questions of the module are included (marked "Self-assessment").
     ===================================================================== */
  const QUIZ = {
    ipat: [
      { q: "Self-assessment Q1. What does the $I = PAT$ equation represent?", options: [
        ["That the overall environmental impact (I) is a function of how many people we are (P), how wealthy we are (A), and the environmental efficiency of our technologies (T).", true, "This is the course's answer. $P$ is the population, $A$ the affluence ($GDP$ per person, the material standard of living) and $T$ the technology factor ($I/GDP$, impact per created value)."],
        ["That the environmental impact (I) is a function of the power consumption (P), the area used for producing the power (A) and the efficiency of the technology used to produce it (T).", false, "$P$ is population, not power, and $A$ is affluence, not area. IPAT describes the drivers of society's total impact, not an energy system."],
        ["That the environmental impact (I) is a function of how much we produce (P), the age of our production equipment (A), and the amount of time we use our products (T).", false, "None of the letters mean that. $P$ = population, $A = GDP/person$, $T = I/GDP$."],
      ] },
      { q: "In $I = Pop \\cdot \\frac{GDP}{person} \\cdot \\frac{I}{GDP}$, what is the technology factor $T$, and what is its unit?", options: [
        ["The impact per created value, for example kg $\\COeq$ per €", true, "$T = I/GDP$: how much impact each unit of economic value costs. A cleaner technology, or a less material-intensive economy, has a smaller $T$."],
        ["GDP per person, in € per person", false, "That is $A$, the affluence."],
        ["The impact per person, in kg $\\COeq$ per person", false, "That is $I/P = A \\cdot T$, the per-capita impact. $T$ alone is per unit of GDP."],
        ["The number of technologies in use", false, "$T$ is a ratio, impact divided by GDP, not a count."],
      ] },
      { q: "The population grows by 25% and GDP per person doubles, while $T$ stays the same. How does $I$ change?", options: [
        ["It is multiplied by 2.5 (+150%)", true, "Change factors multiply: $1.25 \\times 2 \\times 1 = 2.5$."],
        ["It grows by 125%", false, "Adding the percentages ($25\\% + 100\\%$) ignores that the factors multiply. $1.25 \\times 2 = 2.5$, which is $+150\\%$."],
        ["It is multiplied by 2", false, "That forgets the population growth."],
        ["It is multiplied by 3.25", false, "That adds the factors, $1.25 + 2$, instead of multiplying them."],
      ] },
      { q: "Population grows by 0.5% a year and affluence by 2.5% a year; $T$ is unchanged. Roughly how fast does the impact grow?", options: [
        ["About 3% a year", true, "For small rates the growth rates add: $0.5\\% + 2.5\\% = 3\\%$. Exactly: $1.005 \\times 1.025 = 1.0301$, i.e. $3.01\\%$."],
        ["About 1.25% a year", false, "That multiplies the rates ($0.5 \\times 2.5$) instead of the factors."],
        ["About 1.5% a year", false, "That is the average of the two rates; both drivers act at the same time, so they add."],
        ["About 2.5% a year", false, "Population growth counts too."],
      ] },
      { q: "Why does the lecturer say that IPAT \"should not necessarily be seen as mathematically correct\"?", options: [
        ["It is a conceptual causal relationship: the factors are not independent (a cheaper technology can raise consumption), so it shows the drivers rather than predicting the impact", true, "As an identity it is trivially true; what is not exact is reading it causally, as if one factor could change without affecting the others (topic 03, rebound)."],
        ["Because its units do not cancel", false, "They do: $P \\times \\frac{GDP}{P} \\times \\frac{I}{GDP} = I$. That is exactly why it is an identity."],
        ["Because the planetary boundaries have disproved it", false, "The planetary boundaries say that $I$ must come down; they do not contradict the equation."],
        ["Because it leaves out population", false, "Population is $P$, one of its three factors."],
      ] },
      { q: "What does the lecture say about the development of $P$ and $A$?", options: [
        ["Both are expected to increase: population towards about 10.5 billion, and the economy in all regions, fastest in the BRIC countries", true, "Video 1: the population has almost doubled in 50 years and is projected to level off at around 10.5 billion; the EEA projects growth everywhere, especially in China and India."],
        ["Population will decline soon, so only $A$ matters", false, "The UN projects population growth for decades before it levels off."],
        ["Affluence will fall because growth is no longer a policy goal", false, "Economic growth is a key goal of national and international policy, and the economic system depends on it."],
        ["Both will stay constant once $T$ improves", false, "$P$ and $A$ are not held in check by a better $T$; if anything, cheaper technology raises consumption."],
      ] },
    ],
    "factor-x": [
      { q: "Self-assessment Q2. How much should the factor T decrease, in order to compensate for increasing P and A and an already large I?", options: [
        ["It should decrease by a factor 2.", false, "Too little: $P \\cdot A$ alone grows by a factor 4 to 5 in 50 years, so halving $T$ would still let $I$ double or more."],
        ["It should decrease by a factor 4-20.", true, "The course's answer (IPAT slide 7): a factor 4 just keeps pace with the growth of $P \\cdot A$, and up to 20 also brings the already too large impact down."],
        ["It should decrease by a factor of at least 10.", false, "Numbers from 4 to 20 have been discussed in the literature; the course gives the range 4 to 20, not a minimum of 10."],
      ] },
      { q: "Demand $P \\cdot A$ grows by a factor 5, and the total impact should be halved. By what factor $X$ must $T$ improve?", options: [
        ["10", true, "$X = G/R = 5/0.5 = 10$: $T$ must end at a tenth of today's value."],
        ["2.5", false, "That is $G \\times R = 5 \\times 0.5$. The target ratio goes in the denominator: the smaller the impact you may keep, the larger the factor."],
        ["5.5", false, "Factors do not add: $5 + 0.5$ has no meaning here. The required factor is the growth divided by the target ratio, $5/0.5 = 10$."],
        ["2", false, "That only halves the impact if demand does not grow at all."],
      ] },
      { q: "$T$ must improve by a factor 4 over 50 years. What steady annual reduction does that take?", options: [
        ["About 2.7% per year", true, "$r = 1 - 4^{-1/50} = 1 - 0.973 = 2.7\\%$. Check: $0.973^{50} = 0.25$."],
        ["8% per year", false, "$4/50 = 0.08$ treats the factor as if it were reached linearly. Reductions compound: $0.92^{50} = 0.015$, a factor of about 65."],
        ["75% per year", false, "75% is the total reduction over the 50 years ($T$ ends at 25%)."],
        ["1.5% per year", false, "Too slow: $0.985^{50} = 0.47$, only about a factor 2."],
      ] },
      { q: "Six of the nine planetary boundaries are transgressed (Richardson et al., 2023). What does that imply in IPAT terms?", options: [
        ["The impact $I$ must be reduced, not just kept constant, so $T$ must fall faster than $P \\cdot A$ grows", true, "That is why the slide circles $I$ next to the boundaries figure: \"the environmental impacts should be reduced\", which pushes the factor from 4 towards 20."],
        ["Only the population has to be reduced", false, "The lecture's message is about $T$ and about consumption; it does not single out population."],
        ["$T$ can stay constant as long as GDP grows", false, "With constant $T$, growing GDP means growing impact."],
        ["Nothing, the two frameworks are unrelated", false, "The boundaries tell how large $I$ may be; IPAT tells what drives $I$. The lecture combines them."],
      ] },
      { q: "A country's impact grows by 1% a year while its GDP grows by 3% a year. This is:", options: [
        ["Relative decoupling", true, "Impact per € ($T$) falls, by about 2% a year, but the impact itself still grows."],
        ["Absolute decoupling", false, "That would require the impact to fall while GDP grows."],
        ["A rebound effect", false, "Rebound is the loss of an expected saving because behaviour changes; it is a different idea."],
        ["No decoupling at all", false, "The impact grows more slowly than GDP, so there is (relative) decoupling."],
      ] },
      { q: "Population grows $\\times 1.25$ and affluence $\\times 3.2$ in 50 years. Which change in $T$ keeps today's impact?", options: [
        ["$T$ must fall to 25% of today (factor 4)", true, "$G = 1.25 \\times 3.2 = 4$, and with $R = 1$, $X = G/R = 4$: $T_1 = T_0/4$."],
        ["$T$ must fall by 4.45%", false, "That adds the factors and then confuses a factor with a percentage."],
        ["$T$ must fall to $1/3.2$ of today", false, "That compensates the affluence but not the population growth."],
        ["$T$ must fall to 80% of today", false, "$1/1.25 = 0.8$ only compensates the population growth."],
      ] },
    ],
    rebound: [
      { q: "Self-assessment Q3. \"The Rebound effect may counterbalance the technological improvements causing consumers to buy even more products.\"", options: [
        ["True", true, "The course's answer. As technology gets more efficient it often gets cheaper; the money saved buys more of the same (more light everywhere with LEDs) or other products, which also have impacts."],
        ["False", false, "The lecture says the opposite: consumption $A$ is not independent of the technology $T$, and the rebound can eat part of the gain."],
        ["False: the rebound effect only concerns energy prices on the stock market", false, "Rebound is about consumers' and producers' behaviour after an efficiency gain, not about stock markets."],
      ] },
      { q: "An efficiency measure should save 100 kWh a year, but because of changed behaviour only 70 kWh are saved. What is the rebound?", options: [
        ["30%", true, "$R = (ES - AS)/ES = (100 - 70)/100 = 30\\%$."],
        ["70%", false, "70% is the share of the saving that does materialise."],
        ["43%", false, "$30/70$ divides by the actual saving; the rebound is measured against the expected saving."],
        ["$-30\\%$", false, "A rebound that eats part of the saving is a positive number in this definition."],
      ] },
      { q: "LEDs need 80% less electricity for the same light ($e = 0.8$). People then use 50% more light ($u = 0.5$). What is the direct rebound?", options: [
        ["12.5%", true, "$R_d = u(1-e)/e = 0.5 \\times 0.2/0.8 = 0.125$. Check: use goes from 100 to $100 \\times 0.2 \\times 1.5 = 30$, saving 70 instead of 80; $10/80 = 12.5\\%$."],
        ["50%", false, "50% is the increase in use, not the share of the expected saving that is lost."],
        ["40%", false, "$u \\times e$ uses the wrong factor: the extra use happens at the new, low consumption $(1-e)$."],
        ["62.5%", false, "That is the total rebound of the page's worked example, which also includes indirect rebound and twice as much light."],
      ] },
      { q: "Which of these is an <em>indirect</em> rebound effect?", options: [
        ["The money saved on electricity thanks to LEDs is spent on a weekend flight", true, "The saving is re-spent on other goods, which have impacts of their own: the lecture's \"the money could also be spent buying other stuff\"."],
        ["Using more lights because LEDs are cheap to run", false, "More of the same service is the direct rebound (\"we still use much more light everywhere\")."],
        ["The LED factory emits CO<sub>2</sub>", false, "That is a life cycle impact of the LED, not a behavioural response."],
        ["Replacing an incandescent bulb before it breaks", false, "That is a replacement decision; whether it pays off is a life cycle question, not rebound."],
      ] },
      { q: "What does the lecture conclude from the rebound effect and increasing human demand?", options: [
        ["Improving the technology factor alone is not sufficient; consumption and demand also have to be addressed by themselves", true, "Slide 8 and the take-aways: technology should become 4 to 20 times more efficient, \"but we also need to address the human consumption by itself\"."],
        ["Technology should not be improved, since improvements backfire", false, "Improvements are still needed (factor 4 to 20); they are just not enough on their own."],
        ["The rebound always exceeds 100%", false, "Rebound is often partial; backfire (above 100%) is possible but not the rule."],
        ["Only population policy can help", false, "The lecture points to consumption and demand, not population policy."],
      ] },
    ],
    "life-cycle": [
      { q: "A smartphone lies on a table. Where do its environmental impacts arise?", options: [
        ["Throughout its life cycle: extraction and production of raw materials, production and assembly of components, transport, the power to use it and to produce it, and its end of life", true, "Video 3: on the table it has no impact; the impacts arise along the whole life cycle."],
        ["Only while it is being used", false, "Use is one stage; raw materials, manufacturing, transport and end of life also cause impacts."],
        ["Nowhere: electronics have no emissions", false, "Mining, refining, chip production and electricity all cause emissions."],
        ["Only in the factory where it is assembled", false, "Assembly is one process among many in a global value chain."],
      ] },
      { q: "Where do the impacts we assess occur, and what causes them?", options: [
        ["In the ecosphere, caused by emissions from activities in the technosphere and by the extraction of resources for them", true, "The activities happen in the technosphere (the production system); the impacts happen in nature, through resources and emissions."],
        ["In the technosphere, caused by the ecosphere", false, "It is the other way round."],
        ["In the technosphere, caused by product flows between factories", false, "Product flows stay inside the technosphere; only elementary flows (resources, emissions) cross into nature."],
        ["In the ecosphere, caused by the product lying in nature", false, "The product itself is not the cause; its life cycle activities are."],
      ] },
      { q: "In the EV process flowchart of the teaching session, which stage does \"grid electricity consumption\" belong to?", options: [
        ["The use stage", true, "The electricity is consumed because the car is driven, so it belongs to use, together with consumables and maintenance."],
        ["Raw materials extraction", false, "That stage holds the mining and refining of lithium, cobalt, nickel, steel, aluminium and so on."],
        ["Manufacturing processes", false, "Only electricity used in the factories belongs there; the slide's box is the electricity for driving."],
        ["End of life", false, "End of life is decommissioning, second life, recycling and disposal."],
      ] },
      { q: "Does LCA treat circular systems differently from linear ones?", options: [
        ["No. LCA does not distinguish between circular and linear systems: loops are simply more processes and flows in the same model", true, "Video 3: LCA \"is not dedicated to circular systems\"; it can be used for both."],
        ["Yes, LCA can only assess circular systems", false, "It assesses linear systems just as well."],
        ["Yes, circular systems automatically get zero impact", false, "Recycling processes have inputs and outputs too, and they are inventoried."],
        ["LCA cannot model recycling", false, "Recycling is a process like any other, as the EV flowchart's dashed loop shows."],
      ] },
      { q: "What are the inputs and outputs of a process, the fundamental element of the product system (slide 6)?", options: [
        ["Inputs: raw materials, chemicals, energy. Outputs: the product, emissions, waste", true, "The inputs and outputs of all processes are inventoried into one list of elementary flows."],
        ["Inputs: impacts. Outputs: resources", false, "Impacts are not inputs; they are what the inventory is translated into."],
        ["Inputs: money. Outputs: GDP", false, "That would be an economic view (LCC), not the physical process model."],
        ["Only the product", false, "Then there would be nothing to assess: the emissions and resources are what cause impacts."],
      ] },
    ],
    "lca-phases": [
      { q: "What is the first phase of an LCA?", options: [
        ["Goal definition: what is the question the assessment should answer?", true, "Everything else (scope, data, methods, interpretation) depends on the question."],
        ["Collecting emission data", false, "That is the inventory, which comes after goal and scope."],
        ["Choosing characterisation factors", false, "Choosing methods is part of scoping, and applying them is the impact assessment."],
        ["Interpretation", false, "Interpretation is the last phase: it answers the question from the goal definition."],
      ] },
      { q: "Why must system boundaries be drawn in the scope?", options: [
        ["In principle the system is almost endless and entails most of the technosphere, so it must be scoped", true, "The lecture's reason. Scoping also decides which methods and which impacts are included."],
        ["Because ISO forbids including transport", false, "Transport is normally included."],
        ["To exclude the use stage", false, "The use stage is often the most important one (the Grundfos pump); boundaries are not drawn to drop it."],
        ["Because impacts abroad do not count", false, "Life cycles are global; impacts abroad count just as much."],
      ] },
      { q: "An inventory lists 200 g CO<sub>2</sub>, 1 g fossil methane ($\\GWP_{100} = 29.8$) and 0.1 g N<sub>2</sub>O ($\\GWP_{100} = 273$). What is the climate change score?", options: [
        ["About 257 g $\\COeq$", true, "$200 \\times 1 + 1 \\times 29.8 + 0.1 \\times 273 = 200 + 29.8 + 27.3 = 257.1$."],
        ["201.1 g $\\COeq$", false, "That adds the masses without characterisation factors."],
        ["502.8 g $\\COeq$", false, "That uses 1 g of N<sub>2</sub>O instead of 0.1 g."],
        ["229.8 g $\\COeq$", false, "That forgets the nitrous oxide."],
      ] },
      { q: "Which phase translates the inventory of emissions and resource use into environmental impacts?", options: [
        ["Life cycle impact assessment (LCIA)", true, "It multiplies each flow by its characterisation factors and sums per impact category."],
        ["Life cycle inventory analysis (LCI)", false, "The inventory collects the flows; it does not translate them."],
        ["Interpretation", false, "Interpretation answers the question using the impact results."],
        ["Goal and scope definition", false, "The scope chooses the impact categories and methods; it does not compute them."],
      ] },
      { q: "In the slide's inventory, 1.3 g of sulphur dioxide is emitted to air. What does it add to the climate change score?", options: [
        ["Nothing: it has no $\\GWP_{100}$ in the course's list; it counts in other categories such as acidification", true, "Characterisation is per category. Each substance contributes only to the categories it has a factor for."],
        ["1.3 g $\\COeq$", false, "A substance only gets a CO<sub>2</sub>-equivalent if it has a GWP characterisation factor."],
        ["It is the largest contributor", false, "CO<sub>2</sub> (260 g) dominates the climate score of this inventory."],
        ["$1.3 \\times 273 = 355$ g $\\COeq$", false, "273 is the factor of N<sub>2</sub>O, not of SO<sub>2</sub>."],
      ] },
    ],
    "lca-features": [
      { q: "Comparing a reusable glass milk bottle with cartons, what should be compared?", options: [
        ["The function: packaging the same amount of milk. One bottle used 30 times plus washing and transport, against 30 cartons", true, "Video 3: \"we will not just compare the two packages, but the functions they provide\", and quantify them."],
        ["One bottle against one carton", false, "They do not deliver the same function: the bottle serves 30 times."],
        ["The weight of the two packages", false, "Weight says nothing about how much milk each delivers over its life."],
        ["Only the disposal stage", false, "LCA covers the full life cycle, including production, washing and transport."],
      ] },
      { q: "\"Transporting one person one km in a small car is better than in a Hummer.\" What kind of statement is this?", options: [
        ["A relative (comparative) statement, which is what LCA delivers", true, "LCA is for comparisons. Whether the small car is sustainable in absolute terms is a different question."],
        ["An absolute statement that the small car is sustainable", false, "\"But is it OK for the environment?\" is exactly the question the comparison does not answer."],
        ["A statement about the planetary boundaries", false, "Nothing is compared with a boundary here."],
        ["A functional unit", false, "\"One person one km\" is the functional unit; the statement is a result."],
      ] },
      { q: "Replacing single-use plastic cups by a metal cup may cut impacts from plastic disposal but add impacts from steel production. This is:", options: [
        ["Problem shifting between life cycle stages", true, "The lecture's own example: from the disposal stage to raw materials and manufacturing."],
        ["Problem shifting between impact categories", false, "That is the wind energy example: from climate change towards mineral resources."],
        ["A rebound effect", false, "Rebound is a behavioural response to an efficiency gain."],
        ["Decoupling", false, "Decoupling is about impact versus GDP."],
      ] },
      { q: "Wind power replaces fossil fuels but needs significant amounts of minerals and metals. Which problem shifting can LCA reveal here?", options: [
        ["Between impact categories: from climate change towards resource use", true, "Because LCA considers all relevant impacts, including resource consumption, it shows such trade-offs."],
        ["Between life cycle stages only", false, "The point of this example is the shift between types of impact."],
        ["Between countries' GDP", false, "LCA does not measure GDP."],
        ["None, renewable energy has no impacts", false, "Every technology has a life cycle with resource use and emissions."],
      ] },
      { q: "Which of these is <em>not</em> a feature of LCA according to the lecture?", options: [
        ["It tells whether a product is within the planetary boundaries", true, "Correct, this is not a feature: LCA is comparative, and the absolute perspective \"is generally not evaluated\". It comes later in the course."],
        ["It focuses on the service delivered (the functional unit)", false, "This is a fundamental feature of LCA."],
        ["It covers the full life cycle from cradle to grave", false, "This is one of its features: the holistic perspective."],
        ["It considers all relevant impacts, including resource consumption", false, "This is a feature, and it is what helps avoid problem shifting."],
      ] },
    ],
    lcsa: [
      { q: "Self-assessment Q7. Which methods represent the three aspects of life cycle sustainability assessment?", options: [
        ["Environmental: LCA (life cycle assessment); economic: LCC (life cycle costing); social: SLCA (social life cycle assessment)", true, "The course's feedback, word for word. Together: LCSA = LCA + LCC + SLCA."],
        ["Environmental: LCC; economic: SLCA; social: LCA", false, "LCC is costing (economic), SLCA is social, LCA is environmental."],
        ["Environmental: SLCA; economic: LCA; social: LCC", false, "All three are swapped: SLCA is the social method, LCA the environmental one and LCC the economic one."],
        ["Environmental: LCA; economic: GDP; social: the SDGs", false, "GDP and the SDGs are not life cycle methods."],
      ] },
      { q: "Why are external costs (the monetised cost of environmental damage) left out of the LCC here?", options: [
        ["They are already covered by the environmental impacts in the LCA; including them would count the damage twice", true, "That is why slide 12 crosses out \"External costs\"."],
        ["They are too small to matter", false, "They can be large; the reason is double counting."],
        ["LCC only covers the manufacturer's costs", false, "LCC covers manufacturer and user costs in manufacturing, operation and end of life."],
        ["External costs belong to SLCA", false, "They are environmental damages expressed in money, already in the LCA."],
      ] },
      { q: "How many stakeholder categories does the UNEP (2020) guideline for social LCA consider?", options: [
        ["Six: workers, local community, value chain actors, consumers, society, children", true, "With about 40 subcategories between them."],
        ["Three: environment, economy, society", false, "Those are the three pillars of LCSA."],
        ["Seventeen, one per SDG", false, "The SDGs motivate SLCA but are not its stakeholder categories."],
        ["Forty", false, "About 40 is the number of subcategories."],
      ] },
      { q: "A device costs €300 to buy, €20 a year for energy and €10 a year for maintenance over 6 years, and €15 to dispose of. What is its undiscounted life cycle cost?", options: [
        ["€495", true, "$300 + 6 \\times (20 + 10) + 15 = 300 + 180 + 15 = 495$."],
        ["€345", false, "That counts the yearly costs once instead of six times."],
        ["€480", false, "That forgets the end-of-life cost."],
        ["€315", false, "That counts only purchase and disposal; the operation stage is usually a large part of LCC."],
      ] },
      { q: "Which of these is a subcategory for <em>workers</em> in the UNEP social LCA list?", options: [
        ["Child labour", true, "Worker subcategories include freedom of association, child labour, fair salary, working hours, forced labour, health and safety."],
        ["Global warming potential", false, "That is an LCA (environmental) characterisation factor."],
        ["Depreciation", false, "That is a cost item in LCC."],
        ["Landfill fees", false, "That is an end-of-life cost in LCC."],
      ] },
      { q: "What does the course expect from you regarding LCSA?", options: [
        ["Not a full-fledged LCSA, but addressing the three pillars in a simplified, quantitative and semi-quantitative way in a life cycle perspective", true, "Video 3 and its summary: \"in this course we do not apply LCSA, but aim to cover all aspects in a life cycle perspective through a simplified approach\"."],
        ["A complete LCSA with all 40 SLCA subcategories", false, "The list is too comprehensive for the course."],
        ["Only the environmental pillar", false, "Costs and social/health aspects are part of the course framework."],
        ["Only a cost assessment", false, "Costs are one pillar of three."],
      ] },
    ],
    tiers: [
      { q: "Self-assessment Q5. Order the social indicators of Neugebauer et al.'s stepwise LCSA by tier, starting with the lowest: fair wages, human rights, health.", options: [
        ["Fair wages (tier 1), health (tier 2), human rights (tier 3)", true, "Course feedback: fair wage is one of the most applicable SLCA indicators and describes a necessity for basic needs (tier 1); health is broadly addressed in SLCA and LCA literature and by WHO and OECD (tier 2); human rights are expressed by many subtopics such as child labour, forced labour, discrimination and equity, and are more complex (tier 3)."],
        ["Human rights (1), health (2), fair wages (3)", false, "Reversed. The tiers go from easy and globally applicable to complex."],
        ["Health (1), fair wages (2), human rights (3)", false, "Fair wage is the tier 1 social indicator, together with climate change and production cost."],
        ["Fair wages (1), human rights (2), health (3)", false, "Human rights are the most complex of the three and come last."],
      ] },
      { q: "Which three indicators make up tier 1, the \"sustainability footprint\"?", options: [
        ["Climate change, production cost, fair wages", true, "One per pillar, chosen for global relevance and data availability (video 3, 10:34)."],
        ["Acidification, profit, human rights", false, "Human rights are tier 3; the lecture names climate change, production cost and fair wages."],
        ["The nine planetary boundaries", false, "Tier 1 is a low-entry level; nine environmental indicators would not be."],
        ["Carbon, water and land footprints", false, "All three are environmental; tier 1 covers all three pillars."],
      ] },
      { q: "What principle orders the tiers?", options: [
        ["Effort and data requirements increase from tier 1 to tier 3; tier 1 indicators are chosen for global relevance and data availability", true, "\"You expand your efforts and data requirements through three tiers.\""],
        ["Importance: tier 1 holds the most important issues", false, "Human rights are not less important than fair wages; they are harder to assess."],
        ["Life cycle stage: tier 1 is extraction, tier 3 is disposal", false, "Tiers are about the breadth of indicators, not life cycle stages."],
        ["The order in which the pillars were invented", false, "The order is about practicality, not history."],
      ] },
      { q: "Which characteristic belongs to tier 2, \"best practice\"?", options: [
        ["Addressing the complete supply chain", true, "Tier 2: best-practice indicators, aiming at a more complete level, addressing the complete supply chain."],
        ["Practicality through a low-entry level", false, "That is tier 1, the sustainability footprint: easy to start with."],
        ["Reflecting new aspects in LCSA", false, "That is tier 3, the comprehensive assessment."],
        ["Straightforward data collection", false, "That is tier 1, where indicators are chosen for data availability."],
      ] },
      { q: "Why is \"human rights\" placed in tier 3?", options: [
        ["It is expressed by many subtopics (child labour, forced labour, discrimination and equity), so it is complex to assess", true, "The course's feedback to self-assessment question 5."],
        ["It is less important than fair wages", false, "The tiers do not rank importance."],
        ["No data exist on human rights", false, "Data exist but are complex to collect and combine."],
        ["It is an environmental indicator", false, "It is a social indicator."],
      ] },
    ],
    framework: [
      { q: "Self-assessment Q6. How will environmental sustainability be addressed in this course?", options: [
        ["You will assess impact on climate change through a carbon footprint and relate this result to the absolute boundaries (earth's carrying capacity) for climate change.", true, "The course's answer: carbon footprint (Week 4), put into an absolute perspective, e.g. against the 1.5 °C target (Week 7)."],
        ["You will assess the impact on the nine boundaries of the planetary boundaries framework.", false, "The course uses the climate change boundary, not all nine."],
        ["You will apply a life cycle impact assessment including several different environmental impact categories and relate them to their absolute boundaries.", false, "A multi-category LCIA is beyond the course's simplified approach."],
      ] },
      { q: "In the MECO framework, which impacts does the \"Energy\" row drive?", options: [
        ["Climate change, acidification, photochemical ozone formation, etc.", true, "Slide 16: energy use is the main driver of combustion-related impacts."],
        ["Depletion of natural resources", false, "That is the Materials row."],
        ["Human and ecological toxicity, ozone depletion", false, "That is the Chemicals row."],
        ["Land use, water use, social impacts", false, "That is the Others row, for impacts the other three causes do not represent."],
      ] },
      { q: "What do the letters of MECO stand for?", options: [
        ["Materials, Energy, Chemicals, Others", true, "The four causes of environmental impact in the matrix."],
        ["Manufacturing, Energy, Costs, Outcomes", false, "The columns are life cycle stages; costs belong to LCC."],
        ["Mining, Emissions, Consumption, Output", false, "Not the course's categories."],
        ["Materials, Emissions, Circularity, Operations", false, "Not the course's categories."],
      ] },
      { q: "In the course's quantitative sustainability framework, what measures the \"Economic\" row?", options: [
        ["Costs", true, "Slide 17: Economic is measured by costs (life cycle costing, Week 6)."],
        ["Carbon footprint", false, "That is the Environment row."],
        ["Circular economy indicators", false, "That is the Resources row."],
        ["Health impacts", false, "That is the Social/Health row."],
      ] },
      { q: "What are the columns of the course framework matrix?", options: [
        ["Life cycle stages: extraction of raw materials, manufacturing, use, disposal", true, "Rows are impact areas, columns are stages: for each pillar you ask where in the life cycle it matters."],
        ["The three pillars of sustainability", false, "The pillars (and resources, transition) are the rows."],
        ["The years of the assessment", false, "Time is not a dimension of the matrix."],
        ["The five functional unit questions", false, "Those define the object of assessment, not the matrix."],
      ] },
    ],
    "use-context": [
      { q: "Which of these is <em>not</em> one of the use context questions?", options: [
        ["How much does the product cost to manufacture?", true, "Correct, this is not one: the use context is about what the product does for the user, not its production cost."],
        ["What should the product be used for?", false, "This is the first use context question."],
        ["For whom?", false, "This is a use context question: the main user or user groups."],
        ["Where in the world?", false, "This is a use context question: where it operates and is disposed of."],
      ] },
      { q: "For a window, \"it should allow daylight to enter the building through a physical barrier\" is:", options: [
        ["An obligatory property", true, "The lecture's example: without it, it would not be perceived as a window."],
        ["A positioning property", false, "Positioning properties for a window are e.g. colour, design, thermal or noise insulation."],
        ["A reference flow", false, "A reference flow is an amount of product, e.g. m² of window."],
        ["An impact category", false, "Impact categories are e.g. climate change; this is a property of the product."],
      ] },
      { q: "Which of these is a <em>positioning</em> property of a car in the course's solution?", options: [
        ["Motor size and acceleration", true, "Positioning: seats and size, motor size and acceleration, design, luxury features."],
        ["Must be able to transport passengers and cargo", false, "Obligatory: it is what makes it a car."],
        ["Be safe, e.g. airbags, crash safety", false, "Obligatory in the solution."],
        ["Fulfil all legislative requirements", false, "Obligatory: legal requirements."],
      ] },
      { q: "The CE label on an electrical product is an example of:", options: [
        ["A legal requirement, part of the obligatory properties", true, "Video 2: obligatory properties include legal requirements such as the CE label."],
        ["A positioning property chosen for its design", false, "It is required by law, not chosen to attract customers."],
        ["A functional unit", false, "The functional unit is the quantified service."],
        ["A sub-function", false, "Sub-functions are things the product does, like turning electrical energy into rotary motion."],
      ] },
      { q: "Why does the functional unit take its point of origin in the key obligatory property?", options: [
        ["It is what every alternative must deliver for the user; positioning properties differ between the alternatives being compared", true, "The function is shared by all alternatives, which is what makes them comparable."],
        ["Because positioning properties are illegal", false, "They are perfectly legal; they are just not shared by all alternatives."],
        ["Because obligatory properties are easiest to express in money", false, "Money has nothing to do with it."],
        ["Because the functional unit should describe one specific product", false, "The opposite: it describes a service that different products can deliver."],
      ] },
    ],
    "functional-unit": [
      { q: "Self-assessment Q4. \"The object of assessment in sustainability assessment focus on the service that the product, system or technology provides?\"", options: [
        ["True", true, "The course's answer: the object of assessment is the functional unit, which is defined by the function or service delivered."],
        ["False", false, "LCA's fundamental feature is the focus on service: milk packaging, not packages."],
        ["False, it focuses on the company that makes the product", false, "Neither the company nor the physical product is the object; the service is."],
      ] },
      { q: "Self-assessment Q8. \"The functional unit quantifies the product/system/technology e.g. in terms of it's efficiency, for example as kg CO2 emitted/km driven for a car?\"", options: [
        ["False", true, "The functional unit quantifies the service (e.g. 1 pers-km), not the efficiency. kg CO<sub>2</sub> per km is a <em>result</em> expressed per functional unit, and it is what differs between the alternatives."],
        ["True", false, "Efficiency is a property of one alternative; the poll in the teaching session also excludes km per litre from the car's functional unit."],
        ["True, but only for cars", false, "It is false for cars as for any product."],
      ] },
      { q: "In \"Complete coverage of 1 m² primed outdoor wall for 10 years in Germany in a uniform colour at 99.9% opacity\", which part answers \"how well?\"", options: [
        ["In a uniform colour at 99.9% opacity", true, "The quality of the service."],
        ["For 10 years", false, "That answers \"for how long\", the duration of the service."],
        ["1 m²", false, "That answers \"how much\", the quantity of service."],
        ["In Germany", false, "That answers \"where\", the geography of use and disposal."],
      ] },
      { q: "Does the functional unit of a car include its efficiency (km per litre of petrol)?", options: [
        ["No: the efficiency is a property of an alternative that determines its result per functional unit. The functional unit includes the km driven and the number of passengers", true, "The teaching session poll: size no, efficiency no, km driven yes, number of passengers yes."],
        ["Yes, otherwise cars cannot be compared", false, "Cars are compared by computing their impacts for the same service; their efficiency enters the calculation, not the definition of the service."],
        ["Yes, together with the size of the car", false, "Size is a positioning property and is not included either."],
        ["Only for petrol cars", false, "The functional unit must be the same for petrol and electric cars, which is why it cannot be in km per litre."],
      ] },
      { q: "Which is a proper functional unit for comparing kettles?", options: [
        ["Heat 1 litre of water to the boiling point three times a day for a year in Denmark", true, "The course's example: what, how much, how well, how many times, how long and where."],
        ["One 2,200 W kettle", false, "That is a product, not a service, and kettles differ in power."],
        ["kWh per litre boiled", false, "That is an efficiency, a result per functional unit."],
        ["A kettle that lasts 5 years", false, "Lifetime is a property of one kettle; it enters the reference flow."],
      ] },
      { q: "In the water boiler's functional unit, how much water is brought to the boil in total?", options: [
        ["1,095 L", true, "$1\\unit{L} \\times 3$ a day $\\times 365$ days $= 1\\,095\\unit{L}$."],
        ["3 L", false, "That is one day (three times 1 L); the functional unit runs for a year."],
        ["365 L", false, "That is once a day; the functional unit says three times a day."],
        ["1 L", false, "That is one heating, not the whole functional unit."],
      ] },
    ],
    "reference-flow": [
      { q: "What is the reference flow (ISO 14044, as quoted in the teaching session)?", options: [
        ["The measure of the outputs from processes in a given product system required to fulfil the function expressed by the functional unit", true, "For the paint: 0.67 L of paint A or 0.15 L of paint B."],
        ["The quantified service of the product system", false, "That is the functional unit."],
        ["The flow of emissions to the ecosphere", false, "Those are elementary flows in the inventory."],
        ["The money flow in the LCC", false, "Costs are an economic result, not a reference flow."],
      ] },
      { q: "Paint A needs 0.67 L and paint B 0.15 L for the same functional unit. How many times as much paint does A need?", options: [
        ["About 4.5 times", true, "$0.67/0.15 = 4.47$. Almost all of it comes from the number of coats: 8 for A against 2 for B."],
        ["0.52 times", false, "0.52 L is the difference, not the ratio."],
        ["0.22 times", false, "$0.15/0.67 = 0.22$ is paint B relative to paint A, the inverse of what was asked."],
        ["2 times", false, "That is only the ratio of coats per job (2 against 1)."],
      ] },
      { q: "Paint jobs last 2.5 years and each needs 2 coats. The functional unit lasts 10 years. How many coats does it take?", options: [
        ["8", true, "$10/2.5 = 4$ jobs $\\times 2$ coats $= 8$ coats; with the course's 0.67 L that is about 0.084 L per m² per coat."],
        ["4", false, "That is the number of paint jobs; each has 2 coats."],
        ["5", false, "A job every 2.5 years starting at year 0 gives jobs at 0, 2.5, 5 and 7.5: four jobs."],
        ["2", false, "That is one paint job only."],
      ] },
      { q: "What is the reference flow of the car's functional unit in the course's solution?", options: [
        ["1 pers-km", true, "\"The reference flow would be 1 pers-km.\" For goods it would be kg km."],
        ["1 car", false, "A car is a product; its share per pers-km depends on its lifetime and occupancy."],
        ["1 litre of petrol", false, "That is an input of one alternative."],
        ["1 vehicle-km", false, "Only equal to 1 pers-km if one person is in the car."],
      ] },
      { q: "A car carries on average 1.6 persons. How many vehicle-km are needed per pers-km?", options: [
        ["0.625 vehicle-km", true, "$1/1.6 = 0.625$: the 1.6 persons share each vehicle-km."],
        ["1.6 vehicle-km", false, "That multiplies instead of dividing: more passengers means fewer vehicle-km per person."],
        ["1 vehicle-km", false, "That ignores the other passengers."],
        ["0.16 vehicle-km", false, "A slip of the decimal point."],
      ] },
      { q: "To deliver 30 L of milk in 1 L units with a glass bottle that is used 30 times, what are the reference flows?", options: [
        ["1 glass bottle (plus washing and return transport for its reuses) against 30 cartons", true, "Slide 8: \"x 30\" cartons for the same function, \"+ washing & transport\" for the bottle."],
        ["30 glass bottles against 30 cartons", false, "The bottle is reused; one bottle delivers all 30 litres."],
        ["1 glass bottle against 1 carton", false, "One carton delivers only one litre."],
        ["1/30 of a carton", false, "Each litre needs a whole carton."],
      ] },
    ],
    mcaloone: [
      { q: "What are steps 1 to 3 of McAloone and Bey's guide?", options: [
        ["Use context, overview of the environmental impacts, environmental profile (MECO)", true, "Steps 1 to 3, the module's reading (pages 10 to 23)."],
        ["Quantification, conceptualisation, eco-strategy", false, "Those are steps 5 to 7, which build on the first three."],
        ["Stakeholder network, MECO, LCA", false, "The stakeholder network is step 4, and the guide does not require a full LCA."],
        ["Goal, scope, inventory", false, "Those are ISO LCA phases."],
      ] },
      { q: "According to the guide, how much of a product's environmental profile is fixed during concept creation?", options: [
        ["About 80%", true, "Hence environmental thinking must start early in product development."],
        ["About 20%", false, "The guide says the opposite: most of it is fixed early."],
        ["About 50%", false, "The guide gives about 80%."],
        ["About 90%", false, "90% is the guide's figure for the share of waste created before the end user gets the product."],
      ] },
      { q: "In which MECO field do paper filters for a coffee maker belong?", options: [
        ["Materials × Use", true, "The guide names them as ancillary materials used in the use phase."],
        ["Energy × Use", false, "Energy × Use would be the electricity to heat the water."],
        ["Chemicals × Manufacture", false, "Paper filters are a material consumed in use."],
        ["Other × Disposal", false, "Their disposal may matter, but the guide uses them as an example of materials in use."],
      ] },
      { q: "Which five life stages does step 2 use?", options: [
        ["Raw materials, manufacture, transport, use, disposal", true, "Five boxes on a poster: the product life résumé."],
        ["Extraction, manufacturing, use, disposal", false, "Those are the four stages of the course's framework matrix."],
        ["Design, production, sale, use, recycling", false, "Not the guide's stages: design is not a life stage, and transport and disposal are missing."],
        ["Goal, scope, inventory, impact, interpretation", false, "Those are the phases of an LCA, not life stages of a product."],
      ] },
      { q: "At Fritz Hansen, the use stage of a lounge chair was by far the longest. What did the team conclude?", options: [
        ["The use stage contained no environmentally critical aspects, so they focused on the other stages, especially materials", true, "A long stage is not automatically an important one."],
        ["The use stage must dominate because it is the longest", false, "That is the mistake the case warns against."],
        ["The chair should be designed to last shorter", false, "Nothing in the case suggests that."],
        ["The chair needs a lot of energy in use", false, "A chair uses no energy; that is the Grundfos pump's situation."],
      ] },
      { q: "What does the guide say about filling the MECO matrix?", options: [
        ["Copy a note into each field it fits, do not try to fill every field, then agree on the top five focus areas", true, "Step 3's instructions; experience shows a tendency to fill all fields even when they are not relevant."],
        ["Every one of the 20 fields must be filled", false, "The guide warns against forcing notes into every field."],
        ["Only quantitative data (kg, MJ) are allowed", false, "It can be qualitative, quantitative or mixed."],
        ["It replaces steps 1 and 2", false, "Skipping steps 1 and 2 leads to confusion about where the impacts are."],
      ] },
    ],
  };

  /* =====================================================================
     Lab 1. IPAT over time
     ===================================================================== */
  function labIpat(el) {
    const { controls, view } = QM.lab(el, {
      title: "IPAT over time: which factor wins?",
      hint: "Set yearly growth rates for population, affluence and the technology factor (negative means cleaner). The chart shows each factor as a percentage of today and the impact as their product. The first preset reproduces the lecture's statement that $P \\cdot A$ grows by a factor of about 4 in 50 years while $T$ stays unchanged.",
    });
    const pre = QM.seg(controls, { label: "Preset", options: [["lecture", "T unchanged"], ["keep", "I constant"], ["f20", "Factor 20"], ["custom", "Custom"]], value: "lecture" });
    const g1 = QM.group(controls, "Yearly change");
    const pS = QM.slider(g1, { label: "Population $P$", min: -1, max: 2, step: 0.01, value: 0.45, fmt: (v) => (v > 0 ? "+" : "") + QM.fixed(v, 2) + "%" });
    const aS = QM.slider(g1, { label: "Affluence $A$ (GDP per person)", min: 0, max: 5, step: 0.01, value: 2.35, fmt: (v) => "+" + QM.fixed(v, 2) + "%" });
    const tS = QM.slider(g1, { label: "Technology factor $T = I/GDP$", min: -8, max: 2, step: 0.01, value: 0, fmt: (v) => (v > 0 ? "+" : "") + QM.fixed(v, 2) + "%" });
    const nS = QM.slider(controls, { label: "Horizon (years)", min: 10, max: 100, step: 5, value: 50 });
    const stats = QM.stats(view, [
      { key: "p", label: "Population" }, { key: "a", label: "Affluence" }, { key: "pa", label: "Demand $P \\cdot A$" },
      { key: "t", label: "Technology $T$" }, { key: "i", label: "Impact $I$" },
    ]);
    const canvas = h("canvas", { class: "chart tall" });
    const verdict = h("div", { class: "verdict" });
    view.append(canvas, verdict);
    const rate = (s) => 1 + s.value / 100;
    const draw = QM.plot(canvas, () => {
      const n = nS.value, P = [], A = [], T = [], I = [];
      for (let t = 0; t <= n; t++) {
        const p = Math.pow(rate(pS), t), a = Math.pow(rate(aS), t), tt = Math.pow(rate(tS), t);
        P.push([t, 100 * p]); A.push([t, 100 * a]); T.push([t, 100 * tt]); I.push([t, 100 * p * a * tt]);
      }
      return {
        x: { min: 0, max: n, label: "years from now" },
        y: { min: 0, label: "% of today" },
        series: [
          { points: P, color: "tech", label: "P", dash: true },
          { points: A, color: "hi", label: "A", dash: true },
          { points: T, color: "ok", label: "T", dash: true },
          { points: I, color: "bad", label: "I = P·A·T", width: 3 },
        ],
        marks: [{ y: 100, label: "today", color: "muted" }],
        legend: true,
      };
    });
    function update() {
      const n = nS.value;
      const P = Math.pow(rate(pS), n), A = Math.pow(rate(aS), n), T = Math.pow(rate(tS), n);
      const G = P * A, I = G * T;
      stats.set("p", fx(P));
      stats.set("a", fx(A));
      stats.set("pa", fx(G), G > 1 ? "warn" : "");
      stats.set("t", fx(T), T < 1 ? "good" : T > 1 ? "bad" : "");
      stats.set("i", fx(I), I > 1.0005 ? "bad" : "good");
      const gI = rate(pS) * rate(aS) * rate(tS) - 1;
      const keep = 1 - 1 / Math.pow(rate(pS) * rate(aS), 1);
      let msg = "<b>In " + n + " years the impact is " + fx(I) + " today's</b> (" + (I >= 1 ? "+" : "") + QM.fixed(100 * (I - 1), 0) + "%). ";
      msg += "Demand $P \\cdot A$ grows " + fx(G) + "; the technology factor ends at " + QM.fixed(100 * T, 0) + "% of today. ";
      msg += "Per year the impact changes by about $" + QM.fixed(pS.value, 2) + " + " + QM.fixed(aS.value, 2) + (tS.value < 0 ? " - " + QM.fixed(-tS.value, 2) : " + " + QM.fixed(tS.value, 2)) + " = " + QM.fixed(pS.value + aS.value + tS.value, 2) + "\\%$ (exactly " + QM.fixed(100 * gI, 2) + "%). ";
      if (Math.abs(tS.value) < 1e-9) msg += "This is the lecture's warning: with an unchanged $T$ the impact grows exactly as fast as demand. ";
      if (G > 1) msg += "To keep the impact constant, $T$ would have to fall by " + QM.fixed(100 * keep, 2) + "% every year, to " + QM.fixed(100 / G, 0) + "% of today after " + n + " years (factor " + QM.fixed(G, 1) + ").";
      verdict.className = "verdict " + (I > 1.0005 ? "bad" : "good");
      verdict.innerHTML = msg;
      QM.math(verdict);
      draw();
    }
    let silent = false;
    function setAll(p, a, t, n) { silent = true; pS.set(p); aS.set(a); tS.set(t); nS.set(n); silent = false; update(); }
    pre.onchange = () => {
      const pa = (1.0045) * (1.0235);
      if (pre.value === "lecture") setAll(0.45, 2.35, 0, 50);
      else if (pre.value === "keep") setAll(0.45, 2.35, Math.round(10000 * (1 / pa - 1)) / 100, 50);
      else if (pre.value === "f20") setAll(0.45, 2.35, Math.round(10000 * (Math.pow(20, -1 / 50) - 1)) / 100, 50);
      else update();
    };
    const manual = () => { if (silent) return; pre.set("custom", true); update(); };
    pS.onchange = manual; aS.onchange = manual; tS.onchange = manual; nS.onchange = () => { if (!silent) update(); };
    update();
  }

  /* =====================================================================
     Lab 2. Factor X calculator
     ===================================================================== */
  function labFactorX(el) {
    const { controls, view } = QM.lab(el, {
      title: "How big must factor X be?",
      hint: "Choose how much population and affluence grow over the horizon and where the total impact should end up. The lab computes the improvement factor $X = G/R$ for the technology factor and the yearly reduction it takes. The lecture: demand grows by a factor 4 to 5 in 50 years, and $T$ must fall by a factor 4 to 20.",
    });
    const g1 = QM.group(controls, "Growth over the horizon");
    const pS = QM.slider(g1, { label: "Population factor", min: 0.8, max: 1.6, step: 0.01, value: 1.25, fmt: (v) => fx(v) });
    const aS = QM.slider(g1, { label: "Affluence factor", min: 1, max: 6, step: 0.05, value: 3.2, fmt: (v) => fx(v) });
    const g2 = QM.group(controls, "Target");
    const rS = QM.slider(g2, { label: "Impact at the end, % of today ($R$)", min: 5, max: 150, step: 5, value: 100, fmt: (v) => v + "%" });
    const nS = QM.slider(g2, { label: "Horizon (years)", min: 10, max: 100, step: 5, value: 50 });
    const stats = QM.stats(view, [
      { key: "g", label: "Demand growth $G$" }, { key: "x", label: "Factor $X = G/R$" },
      { key: "tend", label: "$T$ at the end" }, { key: "r", label: "$T$ falls per year" },
    ]);
    const canvas = h("canvas", { class: "chart" });
    const tableBox = h("div");
    const verdict = h("div", { class: "verdict" });
    view.append(canvas, tableBox, verdict);
    const draw = QM.plot(canvas, () => {
      const n = nS.value, G = pS.value * aS.value, R = rS.value / 100, X = G / R;
      const keepT = [], better = [], tPath = [];
      for (let t = 0; t <= n; t++) {
        const f = t / n;
        keepT.push([t, 100 * Math.pow(G, f)]);
        better.push([t, 100 * Math.pow(R, f)]);
        tPath.push([t, 100 * Math.pow(1 / X, f)]);
      }
      return {
        x: { min: 0, max: n, label: "years from now" },
        y: { min: 0, label: "% of today" },
        series: [
          { points: keepT, color: "bad", label: "I with T unchanged" },
          { points: better, color: "ok", label: "I with factor X", width: 3 },
          { points: tPath, color: "tech", label: "T needed", dash: true },
        ],
        marks: [{ y: 100, label: "today", color: "muted" }],
        legend: true,
      };
    });
    function update() {
      const n = nS.value, G = pS.value * aS.value, R = rS.value / 100, X = G / R;
      const r = 1 - Math.pow(X, -1 / n);
      stats.set("g", fx(G));
      stats.set("x", QM.fixed(X, 1), X >= COURSE.factorLo && X <= COURSE.factorHi ? "good" : X > COURSE.factorHi ? "bad" : "warn");
      stats.set("tend", QM.fixed(100 / X, 1) + "%");
      stats.set("r", X >= 1 ? pc(r, 2) : "+" + pc(-r, 2), X >= 1 ? "" : "warn");
      // Grid of the lecture's range: demand growth 4 to 5, targets from "no increase" to "minus 75%".
      const Gs = [4, 4.5, 5], Rs = [1, 0.75, 0.5, 0.25];
      const t = h("table", { class: "dt af-grid" });
      t.innerHTML = "<thead><tr><th>$X$ for demand growth $G$ →<br>and target $R$ ↓</th>" + Gs.map((g) => "<th class='num'>$G = " + g + "$</th>").join("") + "</tr></thead>";
      const tb = h("tbody");
      Rs.forEach((rr) => {
        const tr = h("tr");
        tr.append(h("td", { html: "$R = " + Math.round(100 * rr) + "\\%$" + (rr === 1 ? " (keep)" : " (" + Math.round(100 * (1 - rr)) + "% less)") }));
        Gs.forEach((g) => {
          const on = Math.abs(g - G) < 0.051 && Math.abs(rr - R) < 1e-9;
          tr.append(h("td", { class: "num" + (on ? " af-on" : ""), text: QM.fixed(g / rr, 1) }));
        });
        tb.append(tr);
      });
      t.append(tb);
      tableBox.innerHTML = "";
      tableBox.append(h("div", { class: "panel-title", text: "The lecture's range: demand ×4 to ×5 in 50 years" }), h("div", { class: "table-wrap" }, [t]));
      let msg = "<b>$X = G/R = " + QM.fixed(G, 2) + "/" + QM.fixed(R, 2) + " = " + QM.fixed(X, 1) + "$.</b> ";
      if (X >= 1) msg += "$T$ must end at " + QM.fixed(100 / X, 1) + "% of today, which takes a reduction of " + pc(r, 2) + " every year for " + n + " years. ";
      else msg += "$T$ may even get dirtier, because demand grows less than the impact is allowed to grow. ";
      if (X < COURSE.factorLo) msg += "That is below the course's factor 4: either demand grows less than in the lecture, or the impact is allowed to grow.";
      else if (X <= COURSE.factorHi) msg += "That lies inside the course's factor 4 to 20.";
      else msg += "That is beyond the course's factor 20: a very steep improvement, which is why consumption itself must also be addressed (topic 03).";
      verdict.className = "verdict " + (X >= COURSE.factorLo && X <= COURSE.factorHi ? "good" : X > COURSE.factorHi ? "bad" : "warn");
      verdict.innerHTML = msg;
      QM.math(verdict);
      QM.math(tableBox);
      draw();
    }
    [pS, aS, rS, nS].forEach((s) => (s.onchange = update));
    update();
  }

  /* =====================================================================
     Lab 3. Rebound calculator (illustrative numbers)
     ===================================================================== */
  function labRebound(el) {
    const { controls, view } = QM.lab(el, {
      title: "Rebound: how much of the promised saving survives?",
      hint: "An efficiency measure cuts the energy per unit of service by $e$. People then use the service more ($u$, direct rebound) and re-spend a share $s$ of the money saved on goods whose impact per € is $q$ times that of the energy (indirect rebound). Impacts are counted in kWh-equivalents. All numbers are illustrative; the lecture gives the mechanism (LED lighting), not data.",
    });
    const pre = QM.seg(controls, { label: "Preset", options: [["page", "Page example"], ["none", "No rebound"], ["back", "Backfire"]], value: "page" });
    const e0S = QM.slider(controls, { label: "Energy before, kWh per year (illustrative)", min: 50, max: 1000, step: 10, value: 100 });
    const eS = QM.slider(controls, { label: "Efficiency gain $e$", min: 5, max: 95, step: 1, value: 80, fmt: (v) => v + "%" });
    const uS = QM.slider(controls, { label: "More use of the service $u$", min: 0, max: 600, step: 5, value: 100, fmt: (v) => "+" + v + "%" });
    const sS = QM.slider(controls, { label: "Share of savings re-spent $s$", min: 0, max: 100, step: 5, value: 100, fmt: (v) => v + "%" });
    const qS = QM.slider(controls, { label: "Impact per € re-spent, relative to energy $q$", min: 0, max: 150, step: 5, value: 50, fmt: (v) => v + "%" });
    const stats = QM.stats(view, [
      { key: "es", label: "Expected saving" }, { key: "as", label: "Actual saving" },
      { key: "rd", label: "Direct rebound $R_d$" }, { key: "r", label: "Total rebound $R$" },
    ]);
    const canvas = h("canvas", { class: "chart" });
    const verdict = h("div", { class: "verdict" });
    view.append(canvas, verdict);
    let cur = null;
    function compute() {
      const E0 = e0S.value, e = eS.value / 100, u = uS.value / 100, s = sS.value / 100, q = qS.value / 100;
      const ES = e * E0;
      const E1 = (1 - e) * (1 + u) * E0;          // after the direct rebound
      const indirect = s * q * (E0 - E1);         // impact of re-spending the money saved (negative if more is spent on the service)
      const AS = E0 - E1 - indirect;
      const Rd = (ES - (E0 - E1)) / ES;           // = u(1-e)/e
      const R = (ES - AS) / ES;                   // = 1 - (1-Rd)(1-sq)
      return { E0, e, u, s, q, ES, E1, indirect, AS, Rd, R };
    }
    const draw = QM.bars(canvas, () => {
      const c = cur || compute();
      return {
        bars: [
          { label: "Before", value: c.E0, color: "muted" },
          { label: "Expected after", value: c.E0 - c.ES, color: "ok" },
          { label: "After direct rebound", value: c.E1, color: "warn" },
          { label: "After direct + indirect", parts: [{ value: c.E1, color: "warn", label: "the service itself" }, { value: c.indirect, color: "bad", label: "re-spending" }] },
        ],
        y: { min: 0, label: "kWh-eq per year" },
        marks: [{ y: c.E0, label: "before", color: "muted" }],
      };
    });
    function update() {
      cur = compute();
      const c = cur;
      stats.set("es", fmt(c.ES) + " kWh");
      stats.set("as", fmt(c.AS) + " kWh", c.AS < 0 ? "bad" : c.AS < c.ES * 0.5 ? "warn" : "good");
      stats.set("rd", pc(c.Rd, 1), c.Rd > 1 ? "bad" : c.Rd > 0 ? "warn" : "good");
      stats.set("r", pc(c.R, 1), c.R > 1 ? "bad" : c.R > 0 ? "warn" : "good");
      const back = c.e / (1 - c.e);
      let msg;
      if (c.R > 1) msg = "<b>Backfire: total rebound " + pc(c.R, 1) + ".</b> The measure ends up <em>increasing</em> the impact by " + fmt(-c.AS) + " kWh-eq a year. ";
      else if (c.R > 0) msg = "<b>Rebound " + pc(c.R, 1) + ":</b> of the " + fmt(c.ES) + " kWh-eq promised, only " + fmt(c.AS) + " are saved. The impact still falls, just less than the engineers expected. ";
      else msg = "<b>No rebound:</b> the whole expected saving of " + fmt(c.ES) + " kWh-eq materialises. ";
      msg += "Direct rebound $R_d = u(1-e)/e = " + QM.fixed(c.u, 2) + " \\times " + QM.fixed(1 - c.e, 2) + "/" + QM.fixed(c.e, 2) + " = " + pcm(c.Rd, 1) + "$; with re-spending $R = 1 - (1 - R_d)(1 - sq) = " + pcm(c.R, 1) + "$. ";
      msg += "With $e = " + pcm(c.e, 0) + "$ the direct effect alone backfires once use grows by more than " + pc(back, 0) + ".";
      verdict.className = "verdict " + (c.R > 1 ? "bad" : c.R > 0.3 ? "warn" : "good");
      verdict.innerHTML = msg;
      QM.math(verdict);
      draw();
    }
    let silent = false;
    function setAll(v) { silent = true; e0S.set(v[0]); eS.set(v[1]); uS.set(v[2]); sS.set(v[3]); qS.set(v[4]); silent = false; update(); }
    pre.onchange = () => {
      if (pre.value === "page") setAll([100, 80, 100, 100, 50]);
      else if (pre.value === "none") setAll([100, 80, 0, 0, 0]);
      else setAll([100, 80, 450, 100, 50]);
    };
    [e0S, eS, uS, sS, qS].forEach((s) => (s.onchange = () => { if (!silent) update(); }));
    update();
  }

  /* =====================================================================
     Lab 4. From inventory to impact (climate change)
     ===================================================================== */
  function labLcia(el) {
    const { controls, view } = QM.lab(el, {
      title: "From inventory to impact: characterising climate change",
      hint: "The three greenhouse gases of the inventory on framework slide 6 (emissions to air, in g), multiplied by their global warming potentials and summed: $IS = \\sum_i CF_i \\cdot m_i$. Change the amounts or the set of factors and see what drives the score.",
    });
    const set = QM.select(controls, { label: "Characterisation factors ($\\GWP_{100}$)", options: Object.keys(GWP).map((k) => [k, GWP[k].label]), value: "ar6f" });
    const g = QM.group(controls, "Inventory (g to air)");
    const co2 = QM.slider(g, { label: "Carbon dioxide", min: 0, max: 500, step: 5, value: INVENTORY.co2, fmt: (v) => fmt(v) + " g" });
    const ch4 = QM.slider(g, { label: "Methane", min: 0, max: 10, step: 0.005, value: INVENTORY.ch4, fmt: (v) => QM.fixed(v, 3) + " g" });
    const n2o = QM.slider(g, { label: "Nitrous oxide", min: 0, max: 2, step: 0.001, value: INVENTORY.n2o, fmt: (v) => QM.fixed(v, 3) + " g" });
    const btns = QM.btnRow(controls);
    QM.button(btns, "Slide values", () => { co2.set(INVENTORY.co2); ch4.set(INVENTORY.ch4); n2o.set(INVENTORY.n2o); update(); });
    QM.button(btns, "1 g of each", () => { co2.set(1); ch4.set(1); n2o.set(1); update(); });
    const stats = QM.stats(view, [
      { key: "tot", label: "Climate change score" }, { key: "co2", label: "Share CO₂" }, { key: "ch4", label: "Share CH₄" }, { key: "n2o", label: "Share N₂O" },
    ]);
    const canvas = h("canvas", { class: "chart short" });
    const calc = h("div", { class: "mathbox af-calc" });
    const others = h("div");
    const verdict = h("div", { class: "verdict" });
    view.append(canvas, calc, verdict, others);
    // The other substances on the slide, and where they count instead.
    const ot = h("table", { class: "dt" });
    ot.innerHTML = "<thead><tr><th>Also on the slide (to air)</th><th>Amount</th><th>Counts in (not climate change)</th></tr></thead>";
    const otb = h("tbody");
    INVENTORY.others.forEach((r) => otb.append(h("tr", null, [h("td", { text: r[0] }), h("td", { class: "num", text: r[1] }), h("td", { text: r[2] })])));
    ot.append(otb);
    others.append(h("div", { class: "panel-title", text: "Classification: other impact categories need other factors" }), h("div", { class: "table-wrap" }, [ot]));
    let res = null;
    const draw = QM.bars(canvas, () => ({
      bars: res ? [
        { label: "CO₂", value: res.c, color: "tech" },
        { label: "CH₄", value: res.m, color: "hi" },
        { label: "N₂O", value: res.n, color: "formal" },
      ] : [],
      y: { min: 0, label: "g CO2-eq" },
    }));
    function update() {
      const f = GWP[set.value] || GWP.ar6f;
      const c = co2.value * f.co2, m = ch4.value * f.ch4, n = n2o.value * f.n2o, tot = c + m + n;
      res = { c, m, n, tot };
      stats.set("tot", fmt(tot, 4) + " g CO₂-eq");
      stats.set("co2", tot ? pc(c / tot, 1) : "-");
      stats.set("ch4", tot ? pc(m / tot, 1) : "-");
      stats.set("n2o", tot ? pc(n / tot, 1) : "-");
      calc.innerHTML = "$$IS = 1 \\times " + QM.fixed(co2.value, 0) + " + " + QM.fixed(f.ch4, 1) + " \\times " + QM.fixed(ch4.value, 3) + " + " + f.n2o + " \\times " + QM.fixed(n2o.value, 3) + " = " + tot.toFixed(2) + "\\unit{g}\\ \\COeq$$";
      const eqCh4 = f.ch4 ? c / f.ch4 : 0;
      const atSlide = Math.abs(co2.value - INVENTORY.co2) < 1e-9 && Math.abs(ch4.value - INVENTORY.ch4) < 1e-9 && Math.abs(n2o.value - INVENTORY.n2o) < 1e-9;
      let msg = atSlide ? "<b>The slide's inventory:</b> CO₂ gives " + pc(c / tot, 1) + " of the score; the tiny methane and nitrous oxide emissions add only " + QM.fixed(m + n, 2) + " g. " : "<b>Score " + QM.fixed(tot, 1) + " g CO₂-eq.</b> ";
      msg += "A gram of N₂O counts as much as " + f.n2o + " g of CO₂, a gram of methane as " + QM.fixed(f.ch4, 1) + " g; so " + fmt(eqCh4) + " g of methane would weigh as much as the CO₂ here. ";
      msg += "Switching factor sets changes the score a little: choosing the method is part of the scope.";
      verdict.className = "verdict";
      verdict.innerHTML = msg;
      QM.math(calc);
      draw();
    }
    set.onchange = update;
    [co2, ch4, n2o].forEach((s) => (s.onchange = update));
    update();
  }

  /* =====================================================================
     A generic sorter: every item gets one choice per dimension; Check marks the rows and explains.
     ===================================================================== */
  const stripTags = (s) => String(s).replace(/<[^>]+>/g, "");
  function makeSorter(set, onChange) {
    const wrap = h("div", { class: "af-sorter" });
    if (set.intro) wrap.append(h("p", { class: "af-intro", html: set.intro }));
    const t = h("table", { class: "dt af-sort" });
    t.innerHTML = "<thead><tr><th>" + (set.itemLabel || "Item") + "</th>" + set.dims.map((d) => "<th>" + d.label + "</th>").join("") + "<th>Feedback</th></tr></thead>";
    const tb = h("tbody");
    let checked = false;
    const rows = set.items.map((it) => {
      const tr = h("tr");
      tr.append(h("td", { html: it.text }));
      const sels = {};
      set.dims.forEach((d) => {
        const s = h("select", { class: "text-in af-sel", "aria-label": d.label + ": " + stripTags(it.text) });
        s.append(h("option", { value: "", text: "choose..." }));
        d.options.forEach(([v, l]) => s.append(h("option", { value: v, text: l })));
        s.addEventListener("change", () => { checked = false; tr.className = ""; fb.innerHTML = ""; onChange(); });
        sels[d.key] = s;
        tr.append(h("td", null, [s]));
      });
      const fb = h("td", { class: "af-fb" });
      tr.append(fb);
      tb.append(tr);
      return { tr, sels, fb, it };
    });
    t.append(tb);
    wrap.append(h("div", { class: "table-wrap" }, [t]));
    const okDim = (it, d, v) => { const a = it.ans[d.key]; return Array.isArray(a) ? a.indexOf(v) !== -1 : a === v; };
    const rowOk = (r) => set.dims.every((d) => okDim(r.it, d, r.sels[d.key].value));
    const label = (d, v) => (d.options.find((o) => o[0] === v) || [v, v])[1];
    const ansText = (it) => set.dims.map((d) => { const a = it.ans[d.key]; return (Array.isArray(a) ? a : [a]).map((v) => label(d, v)).join(" or "); }).join(" × ");
    const api = {
      el: wrap, set, n: rows.length,
      get checked() { return checked; },
      choice(i, key) { return rows[i].sels[key].value; },
      isOk(i) { return rowOk(rows[i]); },
      answered() { return rows.filter((r) => set.dims.every((d) => r.sels[d.key].value)).length; },
      correct() { return rows.filter(rowOk).length; },
      check() {
        checked = true;
        rows.forEach((r) => {
          const ok = rowOk(r);
          r.tr.className = ok ? "good" : "bad";
          r.fb.innerHTML = (ok ? "<b>✓</b> " : "<b>✗</b> Answer: " + esc(ansText(r.it)) + ". ") + r.it.why;
        });
        onChange();
        QM.math(wrap);
      },
      reveal() {
        rows.forEach((r) => set.dims.forEach((d) => { const a = r.it.ans[d.key]; r.sels[d.key].value = Array.isArray(a) ? a[0] : a; }));
        api.check();
      },
      reset() {
        checked = false;
        rows.forEach((r) => { set.dims.forEach((d) => (r.sels[d.key].value = "")); r.tr.className = ""; r.fb.innerHTML = ""; });
        onChange();
      },
    };
    return api;
  }

  function sortLab(el, cfg) {
    const { controls, view } = QM.lab(el, { title: cfg.title, hint: cfg.hint });
    el.classList.add("wide");
    const top = h("div", { class: "af-ctl" });
    controls.append(top);
    const pick = cfg.sets.length > 1 ? QM.seg(top, { label: cfg.pickLabel || "Exercise", options: cfg.sets.map((s) => [s.key, s.label]), value: cfg.sets[0].key }) : null;
    const btns = QM.btnRow(top);
    QM.button(btns, "Check", () => cur().check(), "primary");
    QM.button(btns, "Show answers", () => cur().reveal());
    QM.button(btns, "Reset", () => cur().reset());
    const stats = QM.stats(view, [{ key: "done", label: "Answered" }, { key: "ok", label: "Correct" }]);
    const holder = h("div");
    const extra = h("div");
    const verdict = h("div", { class: "verdict" });
    view.append(holder, extra, verdict);
    const sorters = {};
    cfg.sets.forEach((s) => { sorters[s.key] = makeSorter(s, update); holder.append(sorters[s.key].el); });
    const cur = () => sorters[pick ? pick.value : cfg.sets[0].key];
    function update() {
      const s = cur();
      Object.keys(sorters).forEach((k) => (sorters[k].el.style.display = sorters[k] === s ? "" : "none"));
      stats.set("done", s.answered() + " / " + s.n);
      stats.set("ok", s.checked ? s.correct() + " / " + s.n : "-", s.checked ? (s.correct() === s.n ? "good" : "warn") : "");
      extra.innerHTML = "";
      if (cfg.after) cfg.after(extra, s);
      if (!s.checked) {
        verdict.className = "verdict";
        verdict.innerHTML = s.set.todo || "Choose an answer in every row, then press <b>Check</b>.";
      } else if (s.correct() === s.n) {
        verdict.className = "verdict good";
        verdict.innerHTML = "<b>All " + s.n + " correct.</b> " + (s.set.done || "");
      } else {
        verdict.className = "verdict warn";
        verdict.innerHTML = "<b>" + s.correct() + " of " + s.n + " correct.</b> The feedback column explains every row; change your answers and check again.";
      }
      QM.math(verdict);
    }
    if (pick) pick.onchange = update;
    update();
  }

  /* =====================================================================
     Lab 5. Process flow diagram builder
     ===================================================================== */
  const LC_STAGES = [["raw", "Raw materials"], ["man", "Manufacturing"], ["tra", "Transport and distribution"], ["use", "Use"], ["eol", "End of life"]];
  const LC_DIM = [{ key: "stage", label: "Life cycle stage", options: LC_STAGES }];
  const LC_SETS = [
    {
      key: "ev", label: "Electric vehicle (teaching session)", loop: true,
      intro: "The processes of the EV flowchart on teaching session slide 23. Put each one in its life cycle stage; the diagram below draws your flowchart as you go.",
      dims: LC_DIM,
      done: "This is the flowchart of slide 23. The dashed arrow is its recycling loop: material recovered by hydrometallurgy goes back to refining and processing.",
      items: [
        { text: "Lithium, cobalt, nickel, manganese mining", ans: { stage: "raw" }, why: "Extraction of the battery metals: the cradle." },
        { text: "Steel, aluminium, plastics, glass production", ans: { stage: "raw" }, why: "The bulk materials of the body, on the slide inside \"1. Raw materials extraction\"." },
        { text: "Refining and processing", ans: { stage: "raw" }, why: "Turning ores into battery-grade materials; on the slide still in the raw materials box." },
        { text: "Vehicle body and chassis assembly", ans: { stage: "man" }, why: "One of the three part-manufacturing processes." },
        { text: "Electric motor production", ans: { stage: "man" }, why: "Component manufacturing." },
        { text: "Battery pack assembly", ans: { stage: "man" }, why: "Component manufacturing, often the largest manufacturing burden of an EV." },
        { text: "Final EV assembly", ans: { stage: "man" }, why: "Where the components come together: the end of the manufacturing stage." },
        { text: "Global and local logistics", ans: { stage: "tra" }, why: "\"3. Transportation and distribution\"." },
        { text: "Dealerships and delivery", ans: { stage: "tra" }, why: "Distribution to the user." },
        { text: "Consumables replacement: tyres, wipers, fluids", ans: { stage: "use" }, why: "Needed because the car is used: ancillary products of the use stage." },
        { text: "Routine maintenance and software updates", ans: { stage: "use" }, why: "Maintenance belongs to the use stage." },
        { text: "Grid electricity consumption", ans: { stage: "use" }, why: "The electricity for driving: consumed because of use, although it is produced in a power plant." },
        { text: "Decommissioning and dismantling", ans: { stage: "eol" }, why: "The start of the end-of-life stage." },
        { text: "Battery second life: grid storage", ans: { stage: "eol" }, why: "An end-of-life route: the battery leaves the car's system and serves another one." },
        { text: "Material recycling: hydrometallurgy", ans: { stage: "eol" }, why: "End-of-life treatment; its output loops back to refining (the dashed arrow)." },
        { text: "Disposal and landfill: minimal residual waste", ans: { stage: "eol" }, why: "The grave: what cannot be recovered." },
      ],
    },
    {
      key: "coffee", label: "Coffee (your turn)", loop: false,
      intro: "In the teaching session you draw the coffee's process tree yourself. Here is a suggested list of processes (our suggestion, not a course answer). Some have more than one defensible stage; the feedback says so.",
      dims: LC_DIM,
      done: "A complete cradle-to-grave tree for 1 dl of coffee. Compare it with the EV: here the raw materials stage is agriculture, and the use stage contains the energy for brewing.",
      items: [
        { text: "Coffee cultivation (fertiliser, water, land)", ans: { stage: "raw" }, why: "Agriculture is where the raw material, the coffee cherry, is produced." },
        { text: "Fertiliser production", ans: { stage: "raw" }, why: "An input to cultivation, upstream in the raw materials stage." },
        { text: "Processing cherries into green beans", ans: { stage: ["raw", "man"] }, why: "Done at or near the farm, so usually counted with raw materials; manufacturing is also defensible." },
        { text: "Roasting", ans: { stage: "man" }, why: "The main manufacturing step: green beans become coffee." },
        { text: "Grinding", ans: { stage: ["man", "use"] }, why: "Manufacturing for ground coffee; use stage if you grind the beans at home." },
        { text: "Packaging the coffee", ans: { stage: "man" }, why: "Part of manufacturing (production of the packaged product)." },
        { text: "Shipping green beans overseas", ans: { stage: "tra" }, why: "Transport from the producing country to the roaster." },
        { text: "Distribution to shops", ans: { stage: "tra" }, why: "Transport and distribution to the user." },
        { text: "Brewing: electricity and water", ans: { stage: "use" }, why: "Energy and water consumed when the coffee is made: the use stage." },
        { text: "Paper filter (ancillary material)", ans: { stage: "use" }, why: "McAloone and Bey's own example of an ancillary product in the use stage." },
        { text: "Washing the cup", ans: { stage: "use" }, why: "Serving in a drinking device is an obligatory property; cleaning it belongs to use." },
        { text: "Composting or incinerating the coffee grounds", ans: { stage: "eol" }, why: "End-of-life treatment of the residue." },
        { text: "Collecting and treating packaging waste", ans: { stage: "eol" }, why: "End of life of the packaging." },
      ],
    },
  ];
  function wrapText(s, n) {
    const words = s.split(" "), lines = [];
    let line = "";
    words.forEach((w) => {
      if ((line + " " + w).trim().length > n && line) { lines.push(line); line = w; }
      else line = (line + " " + w).trim();
    });
    if (line) lines.push(line);
    return lines;
  }
  function drawFlow(box, s) {
    const W = 1000, gap = 18, cw = (W - gap * 4) / 5, top = 46, loop = s.set.loop;
    const cols = LC_STAGES.map(() => []);
    s.set.items.forEach((it, i) => { const k = LC_STAGES.findIndex((st) => st[0] === s.choice(i, "stage")); if (k >= 0) cols[k].push(i); });
    const boxes = [];
    let maxY = top + 50;
    cols.forEach((c, k) => {
      let y = top;
      c.forEach((i) => {
        const lines = wrapText(stripTags(s.set.items[i].text), 25);
        const hh = 12 + lines.length * 15;
        boxes.push({ k, y, hh, lines, i });
        y += hh + 9;
      });
      maxY = Math.max(maxY, y);
    });
    const colH = maxY + 4, H = colH + (loop ? 44 : 6);
    const x0 = (k) => k * (cw + gap);
    let svg = "<svg viewBox='0 0 " + W + " " + H + "' class='af-flow' role='img' aria-label='Process flow diagram drawn from your choices'>";
    svg += "<defs><marker id='af-arr' viewBox='0 0 10 10' refX='9' refY='5' markerWidth='7' markerHeight='7' orient='auto-start-reverse'><path d='M0 0L10 5L0 10z' class='af-ah'/></marker></defs>";
    LC_STAGES.forEach((st, k) => {
      svg += "<rect class='af-col' x='" + x0(k) + "' y='0' width='" + cw + "' height='" + colH + "' rx='10'/>";
      svg += "<text class='af-coltitle' x='" + (x0(k) + cw / 2) + "' y='26' text-anchor='middle'>" + (k + 1) + ". " + esc(st[1]) + "</text>";
      if (k < 4) svg += "<line class='af-link' x1='" + (x0(k) + cw + 2) + "' y1='" + (top + 18) + "' x2='" + (x0(k + 1) - 2) + "' y2='" + (top + 18) + "' marker-end='url(#af-arr)'/>";
    });
    boxes.forEach((b) => {
      const cls = s.checked ? (s.isOk(b.i) ? " ok" : " bad") : "";
      svg += "<rect class='af-box" + cls + "' x='" + (x0(b.k) + 8) + "' y='" + b.y + "' width='" + (cw - 16) + "' height='" + b.hh + "' rx='6'/>";
      b.lines.forEach((ln, j) => { svg += "<text class='af-boxtext' x='" + (x0(b.k) + cw / 2) + "' y='" + (b.y + 19 + j * 15) + "' text-anchor='middle'>" + esc(ln) + "</text>"; });
    });
    if (loop) {
      const y = colH + 6, yb = H - 8;
      svg += "<path class='af-loop' d='M" + (x0(4) + cw / 2) + " " + y + " C " + (x0(4) + cw / 2) + " " + yb + ", " + (x0(0) + cw / 2) + " " + yb + ", " + (x0(0) + cw / 2) + " " + (y + 2) + "' marker-end='url(#af-arr)'/>";
      svg += "<text class='af-small' x='" + W / 2 + "' y='" + (yb - 6) + "' text-anchor='middle'>recycling loop: recovered material back to refining</text>";
    }
    svg += "</svg>";
    const placed = boxes.length;
    box.append(h("div", { class: "panel-title", text: "Your process flow diagram (" + placed + " of " + s.n + " processes placed)" }), h("div", { class: "stage af-flowbox", html: svg }));
  }
  function labLifecycle(el) {
    sortLab(el, {
      title: "Build a process flow diagram",
      hint: "Assign every process to a life cycle stage. The diagram follows your choices; <b>Check</b> colours the boxes and explains each one.",
      pickLabel: "Product",
      sets: LC_SETS,
      after: drawFlow,
    });
  }

  /* =====================================================================
     Lab 6. LCSA: pillars and Neugebauer's tiers
     ===================================================================== */
  const TIER = [["1", "Tier 1"], ["2", "Tier 2"], ["3", "Tier 3"]];
  const PILLAR = [["lca", "LCA (environmental)"], ["lcc", "LCC (economic)"], ["slca", "SLCA (social)"], ["out", "left out"]];
  const PILLAR3 = PILLAR.slice(0, 3);
  function labTiers(el) {
    sortLab(el, {
      title: "Life cycle sustainability assessment: pillars and tiers",
      hint: "Four short sorting exercises on video 3 and the self-assessment: the tier of the social indicators (self-assessment question 5), the characteristics of each tier (slide 15), the tier 1 indicators, and which pillar each issue belongs to.",
      sets: [
        {
          key: "social", label: "Social indicators (Q5)", itemLabel: "Social indicator",
          intro: "Self-assessment question 5: put the three social indicators of Neugebauer et al. in their tiers.",
          dims: [{ key: "tier", label: "Tier", options: TIER }],
          done: "Lowest first: fair wages, health, human rights. The tiers follow applicability and complexity, not importance.",
          items: [
            { text: "Fair wages", ans: { tier: "1" }, why: "Course feedback: one of the most applicable indicators in SLCA, and it describes a necessity to fulfil basic needs." },
            { text: "Human rights", ans: { tier: "3" }, why: "Course feedback: expressed by many subtopics (child labour, forced labour, discrimination and equity), so more complex." },
            { text: "Health", ans: { tier: "2" }, why: "Course feedback: broadly addressed in SLCA and LCA literature and by institutions such as WHO and OECD." },
          ],
        },
        {
          key: "chars", label: "Tier characteristics", itemLabel: "Characteristic (slide 15)",
          intro: "Each tier is described by three characteristics on slide 15. Which tier does each belong to?",
          dims: [{ key: "tier", label: "Tier", options: TIER }],
          done: "Tier 1, Sustainability Footprint; tier 2, Best practice; tier 3, Comprehensive assessment.",
          items: [
            { text: "Practicality through a low-entry level", ans: { tier: "1" }, why: "The point of tier 1: anyone can start." },
            { text: "Inclusion of a broad range of indicators", ans: { tier: "3" }, why: "Tier 3, comprehensive assessment." },
            { text: "Best-practice indicators", ans: { tier: "2" }, why: "Tier 2 is called \"best practice\"." },
            { text: "Straightforward data collection", ans: { tier: "1" }, why: "Tier 1 indicators are chosen for data availability." },
            { text: "Targeting a complete picture of LCSA", ans: { tier: "3" }, why: "Only the comprehensive tier aims at the complete picture." },
            { text: "Addressing the complete supply chain", ans: { tier: "2" }, why: "Tier 2 extends the assessment along the whole supply chain." },
            { text: "Global relevance of indicators", ans: { tier: "1" }, why: "Tier 1 indicators are prioritised by global relevance." },
            { text: "Reflecting new aspects in LCSA", ans: { tier: "3" }, why: "Tier 3 includes new, still developing aspects." },
            { text: "Aiming at a more complete level", ans: { tier: "2" }, why: "Tier 2 is more complete than tier 1, less than tier 3." },
          ],
        },
        {
          key: "t1", label: "Indicators by pillar and tier", itemLabel: "Indicator",
          intro: "The lecture names the three tier 1 indicators; the self-assessment adds two social indicators of higher tiers. Give each its pillar and its tier.",
          dims: [{ key: "pillar", label: "Pillar", options: PILLAR3 }, { key: "tier", label: "Tier", options: TIER }],
          done: "Tier 1, the sustainability footprint, has one indicator per pillar: climate change, production cost, fair wages.",
          items: [
            { text: "Climate change", ans: { pillar: "lca", tier: "1" }, why: "The environmental tier 1 indicator: globally relevant and data are available." },
            { text: "Production cost", ans: { pillar: "lcc", tier: "1" }, why: "The economic tier 1 indicator." },
            { text: "Fair wages", ans: { pillar: "slca", tier: "1" }, why: "The social tier 1 indicator." },
            { text: "Health", ans: { pillar: "slca", tier: "2" }, why: "A social indicator of tier 2 (self-assessment question 5)." },
            { text: "Human rights", ans: { pillar: "slca", tier: "3" }, why: "A social indicator of tier 3 (self-assessment question 5)." },
          ],
        },
        {
          key: "pillar", label: "Which pillar?", itemLabel: "Issue",
          intro: "LCSA = LCA + LCC + SLCA. Which assessment covers each issue? One of them should be left out of the LCSA (slide 12).",
          dims: [{ key: "pillar", label: "Covered by", options: PILLAR }],
          done: "Environmental issues and resources in LCA, internal costs in LCC, stakeholder issues in SLCA, and no monetised environmental damage anywhere, since LCA already counts it.",
          items: [
            { text: "Climate change (carbon footprint)", ans: { pillar: "lca" }, why: "An environmental impact category." },
            { text: "Cost of materials for the manufacturer", ans: { pillar: "lcc" }, why: "A manufacturing cost (slide 12)." },
            { text: "Child labour", ans: { pillar: "slca" }, why: "A worker subcategory in the UNEP SLCA guidelines." },
            { text: "Landfill fees paid by the user", ans: { pillar: "lcc" }, why: "An end-of-life cost borne by the user." },
            { text: "Monetised cost of the environmental damage (externality)", ans: { pillar: "out" }, why: "Crossed out on slide 12: it is already covered by the environmental impacts in the LCA, so including it would double count." },
            { text: "Fair salary", ans: { pillar: "slca" }, why: "A worker subcategory." },
            { text: "Ozone depletion", ans: { pillar: "lca" }, why: "An environmental impact category." },
            { text: "Depreciation and capital costs", ans: { pillar: "lcc" }, why: "Operation-stage costs of the user." },
            { text: "Consumer privacy", ans: { pillar: "slca" }, why: "A consumer subcategory." },
            { text: "Consumption of mineral and fossil resources", ans: { pillar: "lca" }, why: "LCA covers resource consumption, biotic and abiotic (slide 10)." },
            { text: "Local employment", ans: { pillar: "slca" }, why: "A local community subcategory." },
          ],
        },
      ],
    });
  }

  /* =====================================================================
     Lab 7. MECO matrix and the course framework
     ===================================================================== */
  const CAUSE = [["m", "Materials"], ["e", "Energy"], ["c", "Chemicals"], ["o", "Other"]];
  const MB_STAGE = [["raw", "Raw materials"], ["man", "Manufacture"], ["tra", "Transport"], ["use", "Use"], ["dis", "Disposal"]];
  const AREA = [["res", "Resources"], ["env", "Environment"], ["eco", "Economic"], ["soc", "Social/Health"], ["tra", "Transition"]];
  function mecoMatrix(box, s) {
    if (s.set.key !== "postits") return;
    // Draw the 4 x 5 MECO matrix with the post-its as the student placed them.
    const grid = {};
    s.set.items.forEach((it, i) => {
      const c = s.choice(i, "cause"), st = s.choice(i, "stage");
      if (!c || !st) return;
      const k = c + "|" + st;
      (grid[k] = grid[k] || []).push(i);
    });
    const t = h("table", { class: "af-meco" });
    let head = "<thead><tr><th></th>" + MB_STAGE.map((x) => "<th>" + x[1] + "</th>").join("") + "</tr></thead>";
    t.innerHTML = head;
    const tb = h("tbody");
    CAUSE.forEach((c) => {
      const tr = h("tr");
      tr.append(h("th", { text: c[1] }));
      MB_STAGE.forEach((st) => {
        const td = h("td");
        (grid[c[0] + "|" + st[0]] || []).forEach((i) => {
          const cls = s.checked ? (s.isOk(i) ? " ok" : " bad") : "";
          td.append(h("span", { class: "af-postit" + cls, text: stripTags(s.set.items[i].short || s.set.items[i].text) }));
        });
        tr.append(td);
      });
      tb.append(tr);
    });
    t.append(tb);
    box.append(h("div", { class: "panel-title", text: "Your MECO matrix (the poster of step 3)" }), h("div", { class: "table-wrap" }, [t]));
  }
  function labMeco(el) {
    sortLab(el, {
      title: "MECO: sort the post-it notes",
      hint: "Step 3 of McAloone and Bey: every impact noted in step 2 goes into the MECO matrix by its cause and its life stage. Most items below come from the guide's text and its pump workshop example; the last two exercises check the MECO and course framework slides of video 3.",
      sets: [
        {
          key: "postits", label: "Post-its into the MECO matrix",
          intro: "Give each post-it a cause (Materials, Energy, Chemicals, Other) and a life stage (the guide's five).",
          dims: [{ key: "cause", label: "Cause", options: CAUSE }, { key: "stage", label: "Life stage", options: MB_STAGE }],
          done: "Now the guide's last part of step 3: discuss the matrix and mark your top five focus areas with a '*'.",
          items: [
            { text: "Paper filters used by a coffee maker", short: "Paper filters", ans: { cause: "m", stage: "use" }, why: "The guide's own example of an ancillary material consumed in the use phase." },
            { text: "Electricity for a circulation pump that runs around the clock for many years", short: "Pump electricity", ans: { cause: "e", stage: "use" }, why: "Grundfos case: the use stage is energy-consuming and long, so a small efficiency gain gives great benefits." },
            { text: "Toxic chemicals used in manufacturing", short: "Toxic chemicals in production", ans: { cause: "c", stage: "man" }, why: "Chemicals: \"toxic chemicals used in manufacture\"." },
            { text: "Whether the housing can be easily recycled or must be landfilled", short: "Recyclable or landfilled?", ans: { cause: "m", stage: "dis" }, why: "Materials: \"whether it can be easily recycled, or whether it must be landfilled\"." },
            { text: "Energy to process new rather than recycled raw materials", short: "Energy for virgin material", ans: { cause: "e", stage: "raw" }, why: "Energy: large differences in processing energy for new versus recycled raw materials." },
            { text: "Fuel for trucks transporting heavy goods to customers", short: "Truck fuel", ans: { cause: "e", stage: "tra" }, why: "Transport-related energy consumption is recorded under Energy." },
            { text: "Health and safety in a supplier's factory", short: "Supplier health and safety", ans: { cause: "o", stage: "man" }, why: "Other: \"health and safety in own (or suppliers') manufacturing plants\"." },
            { text: "A material based on a scarce resource", short: "Scarce material", ans: { cause: "m", stage: "raw" }, why: "Materials: \"whether a material is based on a scarce resource\"." },
            { text: "Lead or mercury in the materials", short: "Lead, mercury", ans: { cause: "c", stage: ["raw", "man"] }, why: "Chemicals include toxic chemicals \"in the materials\"; the pump workshop noted toxic materials such as lead and mercury. Raw materials or manufacture are both defensible." },
            { text: "Too much weight: a heavy cast iron housing", short: "Heavy cast iron", ans: { cause: "m", stage: "raw" }, why: "A materials issue at the raw materials stage, noted in the pump workshop's matrix." },
            { text: "Energy for the casting process in production", short: "Casting energy", ans: { cause: "e", stage: "man" }, why: "Energy in the manufacturing stage, from the pump workshop." },
            { text: "Teaching customers environmentally sound use", short: "Customer education", ans: { cause: "o", stage: "use" }, why: "Other: an aspect beyond materials, energy and chemicals, related to how the product is used." },
          ],
        },
        {
          key: "drivers", label: "What each cause drives", itemLabel: "Impact",
          intro: "Slide 16: each MECO row is a driver of certain impacts. Which cause drives each impact?",
          dims: [{ key: "cause", label: "Driven by", options: CAUSE }],
          done: "Materials drive resource depletion; energy drives combustion-related impacts; chemicals drive toxicity and ozone depletion; others cover the rest.",
          items: [
            { text: "Depletion of natural resources", ans: { cause: "m" }, why: "Materials row." },
            { text: "Climate change", ans: { cause: "e" }, why: "Energy row: burning fuels." },
            { text: "Acidification", ans: { cause: "e" }, why: "Energy row: SO₂ and NOx from combustion." },
            { text: "Photochemical ozone formation", ans: { cause: "e" }, why: "Energy row." },
            { text: "Human and ecological toxicity", ans: { cause: "c" }, why: "Chemicals row." },
            { text: "Ozone depletion", ans: { cause: "c" }, why: "Chemicals row: ozone-depleting substances." },
            { text: "Land use", ans: { cause: "o" }, why: "Others row." },
            { text: "Water use", ans: { cause: "o" }, why: "Others row." },
            { text: "Social impacts", ans: { cause: "o" }, why: "Others row." },
          ],
        },
        {
          key: "framework", label: "Course framework rows", itemLabel: "Measured by",
          intro: "Slide 17: the course's quantitative sustainability framework. Which impact area row does each method or indicator measure?",
          dims: [{ key: "area", label: "Impact area", options: AREA }],
          done: "Resources: Week 8; environment: Weeks 4 and 7; economic: Week 6; social/health: Week 5; transition: interpretation and decision support.",
          items: [
            { text: "Use of biotic and abiotic resources", ans: { area: "res" }, why: "Resources row." },
            { text: "Circular economy indicators", ans: { area: "res" }, why: "Resources row." },
            { text: "Climate change: carbon footprint", ans: { area: "env" }, why: "Environment row (Week 4)." },
            { text: "Absolute boundaries", ans: { area: "env" }, why: "Environment row (Week 7)." },
            { text: "Costs", ans: { area: "eco" }, why: "Economic row (Week 6)." },
            { text: "Socioeconomic impacts", ans: { area: "soc" }, why: "Social/Health row." },
            { text: "Health impacts", ans: { area: "soc" }, why: "Social/Health row (Week 5)." },
            { text: "Qualitative or semi-quantitative assessment", ans: { area: "tra" }, why: "Transition row." },
          ],
        },
      ],
      after: mecoMatrix,
    });
  }

  /* =====================================================================
     Lab 8. Functional unit builder
     Course answers: paint (video 2 slide 8), water boiler (video 2 slide 10), car and coffee
     (teaching session slides 16 and 20, exercise solution). Distractors are the typical mistakes.
     ===================================================================== */
  const Q_LABEL = { what: "What?", much: "How much?", long: "For how long / how many times?", where: "Where?", well: "How well?" };
  const FU_PRODUCTS = {
    paint: {
      label: "Outdoor paint", src: "the course's example (video 2, slide 8)",
      answer: "Complete coverage of 1 m² primed outdoor wall for 10 years in Germany in a uniform colour at 99.9% opacity",
      parts: [{ s: "what" }, " ", { s: "much" }, " ", { s: "long" }, " ", { s: "where" }, " ", { s: "well" }],
      ref: "Reference flows (teaching session, slide 11): 0.67 L of paint A or 0.15 L of paint B.",
      slots: {
        what: [["1 L of water-based paint", false, "That is an amount of product (a reference flow), not the service the paint delivers."], ["Complete coverage of a primed outdoor wall", true, "The function: what the paint does for the user."], ["A paint with a low solvent content", false, "A property of one alternative; it decides the result, it is not the service."]],
        much: [["of the whole house", false, "Not quantified: how many m²? A functional unit must be a precise amount."], ["with 0.67 L of paint", false, "That is paint A's reference flow; paint B delivers the same service with 0.15 L."], ["of 1 m²", true, "The amount of service: one square metre."]],
        long: [["for 10 years", true, "The duration of the service."], ["for one application", false, "Paints differ in how many applications they need (1 versus 2 to 3 for ten years); the user needs a duration."], ["until it peels off", false, "Not quantified, and lifetime differs between paints: exactly what the comparison must capture."]],
        where: [["at the paint factory", false, "Where the paint is made is part of the product system, not the context of the service."], ["in Germany", true, "Relevant for transport, final disposal and the climate the wall is exposed to."], ["anywhere", false, "Where matters: transport, disposal, weathering and (for energy-using systems) the energy supply."]],
        well: [["in the colour of the buyer's choice with a glossy finish", false, "Colour choice and gloss are positioning properties."], ["as cheaply as possible", false, "Cost is a result (an LCC), not a quality of the service."], ["in a uniform colour at 99.9% opacity", true, "The quality the service must have."]],
      },
    },
    boiler: {
      label: "Water boiler", src: "the course's answer (video 2, slide 10)",
      answer: "Heat 1 litre of water to the boiling point three times a day for a year in Denmark",
      parts: [{ s: "what" }, " ", { s: "much" }, " ", { s: "well" }, " ", { s: "long" }, " ", { s: "where" }],
      ref: "The course gives no reference flow here. The service is 1 × 3 × 365 = 1,095 L brought to the boil, which needs at least 114 kWh (from 10 °C, no losses; topic 11).",
      slots: {
        what: [["One electric kettle", false, "A product, not a service: a stove-top kettle or a hot water tap could deliver the same function."], ["Save electricity", false, "A goal of the improvement, not the function."], ["Heat", true, "The function: heating water."]],
        much: [["1 litre of water", true, "The amount per use."], ["1.7 litres, the kettle's capacity", false, "Capacity is a property of one kettle; the user needs 1 litre."], ["2,200 W", false, "Power is a property of a product."]],
        well: [["in under 3 minutes", false, "Speed is a positioning property."], ["to the boiling point", true, "The quality of the service."], ["with a blue LED light", false, "Design: a positioning property."]],
        long: [["until the kettle breaks", false, "Not quantified; the kettle's lifetime goes into the reference flow."], ["for as long as the warranty lasts", false, "A property of the product and the seller, not of the user's need."], ["three times a day for a year", true, "How many times and how long."]],
        where: [["in Denmark", true, "Fixes the electricity mix and the water."], ["in China, where it is made", false, "Where it is made is part of the system, not the use context."], ["in the kitchen", false, "Too vague to fix the electricity supply; the country matters."]],
      },
    },
    car: {
      label: "Car", src: "the exercise solution (teaching session, slide 16)",
      answer: "Transporting 1 passenger safely/comfortably over 1 km commuting in Europe",
      parts: [{ s: "what" }, " ", { s: "much" }, " ", { s: "well" }, " ", { s: "long" }, " ", { s: "where" }],
      ref: "Reference flow: 1 pers-km (for goods: kg km).",
      slots: {
        what: [["Owning", false, "Ownership is not the service; the service is transport."], ["Transporting", true, "The key obligatory property: transporting passengers (and cargo)."], ["Manufacturing", false, "Manufacturing is a stage of the life cycle, not the function."]],
        much: [["1 car", false, "That is the product; cars differ in how many people they carry and how long they last."], ["1 passenger", true, "In the poll: the number of passengers is part of the functional unit."], ["5 seats", false, "The number of seats is a positioning property."]],
        well: [["at 20 km per litre", false, "Efficiency is a property of the alternative; in the poll it is not part of the functional unit."], ["with 0 to 100 km/h in 7 seconds", false, "Acceleration is a positioning property."], ["safely/comfortably", true, "Safety is obligatory; comfort sets the quality level."]],
        long: [["over 1 km commuting", true, "In the poll: the amount of km driven is part of the functional unit; commuting fixes the use pattern."], ["for the car's lifetime", false, "Lifetimes differ between cars; they go into the reference flow."], ["every year", false, "Not quantified: how many km?"]],
        where: [["worldwide", false, "Too broad: electricity mixes, roads and rules differ."], ["in the factory", false, "Not the use context."], ["in Europe", true, "The solution's geography."]],
      },
    },
    coffee: {
      label: "Coffee", src: "the exercise solution (teaching session, slide 20)",
      answer: "Serving 1 dl of hot coffee once in Denmark",
      parts: ["Serving ", { s: "much" }, " of ", { s: "well" }, " ", { s: "what" }, " ", { s: "long" }, " ", { s: "where" }],
      ref: "Reference flow: 1 dl of coffee.",
      slots: {
        what: [["coffee", true, "The product of the service: coffee, which needs aroma and flavour to be recognised as coffee."], ["coffee from a capsule machine", false, "The brewing method is a positioning property; it is what you compare (the poll: not included)."], ["7 g of ground coffee", false, "An input of one alternative, not the service."]],
        much: [["one cup", false, "Cups differ in size; quantify in dl."], ["1 dl", true, "In the poll: the amount of coffee served is included."], ["0.05 kWh", false, "Electricity for brewing is inventory data of an alternative (the poll: not included)."]],
        well: [["dark-roasted", false, "The roasting profile is a positioning property."], ["hot", true, "Obligatory: it must have been heated."], ["with 80 mg of caffeine", false, "Caffeine content is a positioning property."]],
        long: [["once", true, "In the poll: how many times the coffee is served is included."], ["every day", false, "How many days? Not quantified."], ["as long as the machine lasts", false, "The machine's lifetime belongs in the reference flow."]],
        where: [["in Ethiopia, where the beans grow", false, "Where the beans grow is part of the product system; the functional unit's where is the place of use."], ["in Denmark", true, "The solution's geography (energy, water and waste systems)."], ["in a café", false, "A setting, not a geography; the country fixes electricity, water and waste systems."]],
      },
    },
  };
  function labFu(el) {
    const { controls, view } = QM.lab(el, {
      title: "Functional unit builder",
      hint: "Build the functional unit of each product by answering the five questions. Each answer is checked at once against the course's solution, and every option explains itself. Wrong options are the typical mistakes: the product instead of the service, a positioning property, an efficiency, or no quantity.",
    });
    el.classList.add("wide");
    const top = h("div", { class: "af-ctl" });
    controls.append(top);
    const pick = QM.seg(top, { label: "Product", options: Object.keys(FU_PRODUCTS).map((k) => [k, FU_PRODUCTS[k].label]), value: "car" });
    const btns = QM.btnRow(top);
    QM.button(btns, "Show the course's answer", () => setAll(true), "primary");
    QM.button(btns, "Clear", () => setAll(false));
    // One block of five selects per product, all built now; only the current one is shown.
    const blocks = {};
    Object.keys(FU_PRODUCTS).forEach((k) => {
      const p = FU_PRODUCTS[k];
      const box = h("div", { class: "af-fuslots" });
      const sels = {};
      Object.keys(Q_LABEL).forEach((slot) => {
        sels[slot] = QM.select(box, { label: Q_LABEL[slot], options: [["", "choose..."]].concat(p.slots[slot].map((o, i) => [String(i), o[0]])), value: "" });
        sels[slot].onchange = update;
      });
      controls.append(box);
      blocks[k] = { box, sels };
    });
    const stats = QM.stats(view, [{ key: "filled", label: "Questions answered" }, { key: "right", label: "Matching the course" }]);
    const sentence = h("p", { class: "af-sentence" });
    const tableBox = h("div");
    const verdict = h("div", { class: "verdict" });
    view.append(sentence, tableBox, verdict);
    function setAll(right) {
      const k = pick.value, p = FU_PRODUCTS[k], b = blocks[k];
      Object.keys(Q_LABEL).forEach((slot) => b.sels[slot].set(right ? String(p.slots[slot].findIndex((o) => o[1])) : "", true));
      update();
    }
    function update() {
      const k = pick.value, p = FU_PRODUCTS[k], b = blocks[k];
      Object.keys(blocks).forEach((kk) => (blocks[kk].box.style.display = kk === k ? "" : "none"));
      const chosen = {};
      let filled = 0, right = 0;
      Object.keys(Q_LABEL).forEach((slot) => {
        const v = b.sels[slot].value;
        chosen[slot] = v === "" ? null : p.slots[slot][+v];
        if (chosen[slot]) { filled++; if (chosen[slot][1]) right++; }
      });
      sentence.innerHTML = "<span class='af-fulabel'>Functional unit:</span> &laquo; " + p.parts.map((part) => {
        if (typeof part === "string") return esc(part);
        const c = chosen[part.s];
        return "<span class='af-chip " + (c ? (c[1] ? "ok" : "bad") : "empty") + "' title='" + Q_LABEL[part.s] + "'>" + esc(c ? c[0] : Q_LABEL[part.s]) + "</span>";
      }).join("") + " &raquo;";
      const t = h("table", { class: "dt" });
      t.innerHTML = "<thead><tr><th>Question</th><th>Your answer</th><th>Feedback</th></tr></thead>";
      const tb = h("tbody");
      Object.keys(Q_LABEL).forEach((slot) => {
        const c = chosen[slot];
        tb.append(h("tr", { class: c ? (c[1] ? "good" : "bad") : "" }, [
          h("td", { text: Q_LABEL[slot] }),
          h("td", { text: c ? c[0] : "(not answered)" }),
          h("td", { html: c ? (c[1] ? "<b>✓</b> " : "<b>✗</b> ") + c[2] : "" }),
        ]));
      });
      t.append(tb);
      tableBox.innerHTML = "";
      tableBox.append(h("div", { class: "table-wrap" }, [t]));
      stats.set("filled", filled + " / 5");
      stats.set("right", right + " / 5", filled === 0 ? "" : right === 5 ? "good" : right === filled ? "" : "warn");
      if (right === 5) {
        verdict.className = "verdict good";
        verdict.innerHTML = "<b>This is " + esc(p.src) + ":</b> &laquo; " + esc(p.answer) + " &raquo;. " + esc(p.ref);
      } else if (filled < 5) {
        verdict.className = "verdict";
        verdict.innerHTML = "Answer all five questions. Ask yourself each time: is this the <em>service</em> the user needs, quantified, or is it a property of one particular product?";
      } else {
        verdict.className = "verdict warn";
        verdict.innerHTML = "<b>" + right + " of 5 match the course.</b> The red parts describe a product, a positioning property, an efficiency or something not quantified; see the feedback.";
      }
    }
    pick.onchange = update;
    update();
  }

  /* =====================================================================
     Lab 9. Reference flow calculator
     Paint and milk use the course's numbers; car uses the course's functional unit with
     illustrative occupancy and lifetime; light bulbs and cups are illustrative throughout.
     ===================================================================== */
  function labRefflow(el) {
    const { controls, view } = QM.lab(el, {
      title: "Reference flow calculator: how much product per functional unit?",
      hint: "Lifetime, capacity and quality turn one functional unit into an amount of product. Paint and milk start from the course's numbers; the car case uses the course's functional unit (1 pers-km) with illustrative occupancy and lifetime; light bulbs and cups are illustrative examples.",
    });
    const pick = QM.seg(controls, { label: "Case", options: [["paint", "Paint"], ["milk", "Milk"], ["car", "Car"], ["light", "Light bulbs"], ["cups", "Cups"]], value: "paint" });
    const groups = {};
    const grp = (k, title) => (groups[k] = QM.group(controls, title));
    const f3 = (v) => QM.fixed(v, 3);
    // Paint: teaching session slide 11. Per-coat amounts are implied by the slide's totals (see the data block above).
    const gp = grp("paint", "Paint (course: teaching session slide 11)");
    const pYears = QM.slider(gp, { label: "Years the wall stays covered", min: 1, max: 30, step: 1, value: PAINT.years });
    const pArea = QM.slider(gp, { label: "Wall area (m²)", min: 1, max: 100, step: 1, value: 1 });
    const aLife = QM.slider(gp, { label: "Paint A: years per paint job", min: 0.5, max: 10, step: 0.5, value: PAINT.A.jobLife });
    const aCoats = QM.slider(gp, { label: "Paint A: coats per job", min: 1, max: 4, step: 1, value: PAINT.A.coats });
    const aV = QM.slider(gp, { label: "Paint A: litres per m² per coat", min: 0.03, max: 0.2, step: 0.00025, value: PAINT.A.perCoat, fmt: f3 });
    const bLife = QM.slider(gp, { label: "Paint B: years per paint job", min: 0.5, max: 10, step: 0.5, value: PAINT.B.jobLife });
    const bCoats = QM.slider(gp, { label: "Paint B: coats per job", min: 1, max: 4, step: 1, value: PAINT.B.coats });
    const bV = QM.slider(gp, { label: "Paint B: litres per m² per coat", min: 0.03, max: 0.2, step: 0.00025, value: PAINT.B.perCoat, fmt: f3 });
    const pRound = QM.seg(gp, { label: "Count paint jobs", options: [["whole", "whole jobs"], ["avg", "average (fractional)"]], value: "whole" });
    // Milk: framework slide 8 (a glass bottle reused 30 times versus 30 cartons).
    const gm = grp("milk", "Milk packaging (course: framework slide 8)");
    const mN = QM.slider(gm, { label: "Litres of milk delivered (1 L units)", min: 1, max: 300, step: 1, value: MILK_USES });
    const mUses = QM.slider(gm, { label: "Uses per glass bottle", min: 1, max: 60, step: 1, value: MILK_USES });
    // Car: functional unit and reference flow from the exercise solution; occupancy, lifetime and distance illustrative.
    const gc = grp("car", "Car: 1 pers-km (course FU; numbers illustrative)");
    const cOcc = QM.slider(gc, { label: "Average occupancy (persons per car)", min: 1, max: 5, step: 0.05, value: 1.25, fmt: (v) => QM.fixed(v, 2) });
    const cLife = QM.slider(gc, { label: "Car lifetime (km)", min: 50000, max: 400000, step: 10000, value: 200000, fmt: (v) => QM.fixed(v) });
    const cYear = QM.slider(gc, { label: "Commuting per person per year (pers-km)", min: 1000, max: 30000, step: 500, value: 10000, fmt: (v) => QM.fixed(v) });
    // Light bulbs: illustrative values for two lamps with the same light output.
    const gl = grp("light", "Light bulbs (illustrative values)");
    const lHours = QM.slider(gl, { label: "Hours of light per day", min: 0.5, max: 16, step: 0.5, value: 3 });
    const lYears = QM.slider(gl, { label: "Years", min: 1, max: 25, step: 1, value: 10 });
    const lIncLife = QM.slider(gl, { label: "Incandescent: lifetime (h)", min: 500, max: 2000, step: 100, value: 1000, fmt: (v) => QM.fixed(v) });
    const lIncW = QM.slider(gl, { label: "Incandescent: power (W)", min: 25, max: 100, step: 5, value: 60 });
    const lLedLife = QM.slider(gl, { label: "LED: lifetime (h)", min: 5000, max: 50000, step: 1000, value: 15000, fmt: (v) => QM.fixed(v) });
    const lLedW = QM.slider(gl, { label: "LED: power (W)", min: 3, max: 20, step: 1, value: 8 });
    // Cups: the lecture's problem-shifting example; numbers illustrative.
    const gu = grp("cups", "Cups (illustrative values)");
    const uN = QM.slider(gu, { label: "Drinks served (0.25 L each)", min: 10, max: 5000, step: 10, value: 1000, fmt: (v) => QM.fixed(v) });
    const uLife = QM.slider(gu, { label: "Uses per metal cup before replacement", min: 50, max: 5000, step: 50, value: 500, fmt: (v) => QM.fixed(v) });

    const fuLine = h("p", { class: "af-fuline" });
    const stats = QM.stats(view, [{ key: "a", label: "Alternative 1" }, { key: "b", label: "Alternative 2" }, { key: "ratio", label: "Ratio 1 : 2" }]);
    const canvas = h("canvas", { class: "chart short" });
    const tableBox = h("div");
    const verdict = h("div", { class: "verdict" });
    view.insertBefore(fuLine, view.firstChild);
    view.append(canvas, tableBox, verdict);
    let cur = { bars: [], unit: "" };
    const draw = QM.bars(canvas, () => ({ bars: cur.bars, y: { min: 0, label: cur.unit } }));
    const table = (head, rows) => {
      const t = h("table", { class: "dt" });
      t.innerHTML = "<thead><tr>" + head.map((x, i) => "<th" + (i ? " class='num'" : "") + ">" + x + "</th>").join("") + "</tr></thead>";
      const tb = h("tbody");
      rows.forEach((r) => tb.append(h("tr", null, r.map((c, i) => h("td", { class: i ? "num" : "", html: String(c) })))));
      t.append(tb);
      return h("div", { class: "table-wrap" }, [t]);
    };
    function compute(k) {
      if (k === "paint") {
        const jobs = (L) => (pRound.value === "whole" ? Math.ceil(pYears.value / L - 1e-9) : pYears.value / L);
        const jA = jobs(aLife.value), jB = jobs(bLife.value);
        const cA = jA * aCoats.value, cB = jB * bCoats.value;
        const VA = pArea.value * cA * aV.value, VB = pArea.value * cB * bV.value;
        const atSlide = pYears.value === 10 && pArea.value === 1 && aLife.value === 2.5 && aCoats.value === 2 && bLife.value === 5 && bCoats.value === 1 && Math.abs(aV.value - PAINT.A.perCoat) < 1e-9 && Math.abs(bV.value - PAINT.B.perCoat) < 1e-9;
        return {
          fu: "Complete coverage of " + pArea.value + " m² primed outdoor wall for " + pYears.value + " years in Germany in a uniform colour at 99.9% opacity.",
          a: QM.fixed(VA, 2) + " L of A", b: QM.fixed(VB, 2) + " L of B", ratio: VB ? QM.fixed(VA / VB, 2) : "-",
          bars: [{ label: "Paint A", value: VA, color: "hi" }, { label: "Paint B", value: VB, color: "tech" }], unit: "litres per FU",
          table: table(["", "Paint jobs", "Coats", "L per m² per coat", "Reference flow"], [
            ["Paint A", QM.fixed(jA, 2), QM.fixed(cA, 2), f3(aV.value), "<b>" + QM.fixed(VA, 2) + " L</b>"],
            ["Paint B", QM.fixed(jB, 2), QM.fixed(cB, 2), f3(bV.value), "<b>" + QM.fixed(VB, 2) + " L</b>"],
          ]),
          verdict: (atSlide ? "<b>These are the slide's reference flows: 0.67 L of paint A and 0.15 L of paint B.</b> " : "<b>Paint A needs " + QM.fixed(VA, 2) + " L, paint B " + QM.fixed(VB, 2) + " L.</b> ") +
            "Paint A: " + QM.fixed(jA, 2) + " jobs × " + aCoats.value + " coats = " + QM.fixed(cA, 2) + " coats; paint B: " + QM.fixed(jB, 2) + " × " + bCoats.value + " = " + QM.fixed(cB, 2) + ". The litres per coat are almost the same, so the number of coats drives the difference: the paint that lasts longer and covers in one coat needs " + (VA > VB ? QM.fixed(VA / VB, 1) + " times less" : "more") + " paint for the same functional unit." +
            (pRound.value === "whole" ? " Paint jobs are counted whole: a job that starts before the end of the period is done in full." : " Averaged: a fraction of a job is counted, as when modelling many walls at different points of their cycle."),
          tone: "good",
        };
      }
      if (k === "milk") {
        const N = mN.value, u = mUses.value, bottles = N / u, reuses = N - bottles;
        return {
          fu: "Packaging and delivering " + N + " L of milk in 1 L units.",
          a: QM.fixed(bottles, 2) + " bottles", b: N + " cartons", ratio: "1 : " + QM.fixed(N / bottles, 0),
          bars: [{ label: "Glass bottles", value: bottles, color: "tech" }, { label: "Cartons", value: N, color: "hi" }], unit: "packages produced",
          table: table(["", "Packages produced", "Washings", "Return transports", "Per litre"], [
            ["Glass bottle", QM.fixed(bottles, 2) + " (" + Math.ceil(bottles - 1e-9) + " whole)", QM.fixed(reuses, 1), QM.fixed(reuses, 1), "1/" + u + " bottle + washing and return"],
            ["Carton", N, "0", "0", "1 carton"],
          ]),
          verdict: "<b>" + QM.fixed(bottles, 2) + " glass bottle" + (bottles === 1 ? "" : "s") + " against " + N + " cartons.</b> With " + u + " uses per bottle, each litre carries $1/" + u + "$ of a bottle's production, plus one washing and one return transport for every reuse. The comparison per functional unit is $I_\\text{bottle}/" + u + " + I_\\text{wash} + I_\\text{return}$ against $I_\\text{carton}$ per litre. Set the uses to 1 and the bottle loses its advantage: it is then a heavy single-use package.",
          tone: u >= 2 ? "good" : "warn",
        };
      }
      if (k === "car") {
        const o = cOcc.value, L = cLife.value, D = cYear.value;
        const vkm = 1 / o, share = 1 / (o * L);
        return {
          fu: "Transporting 1 passenger safely/comfortably over 1 km commuting in Europe (reference flow: 1 pers-km).",
          a: QM.fixed(vkm, 3) + " vkm", b: "1.000 vkm", ratio: QM.fixed(vkm, 2),
          bars: [{ label: "Occupancy " + QM.fixed(o, 2), value: 1000 * vkm, color: "ok" }, { label: "Solo driver", value: 1000, color: "bad" }], unit: "vehicle-km per 1,000 pers-km",
          table: table(["", "Per pers-km", "Per year of commuting (" + QM.fixed(D) + " pers-km)"], [
            ["Vehicle-km driven", QM.fixed(vkm, 3), QM.fixed(D * vkm, 0)],
            ["Share of a car (manufacture)", QM.sci(share, 3), QM.fixed(D * share, 4) + " cars"],
            ["Solo driver: vehicle-km", "1.000", QM.fixed(D, 0)],
          ]),
          verdict: "<b>With " + QM.fixed(o, 2) + " persons per car, 1 pers-km needs $1/" + QM.fixed(o, 2) + " = " + QM.fixed(vkm, 3) + "$ vehicle-km</b> and $1/(" + QM.fixed(o, 2) + " \\times " + String(L) + ")$ = " + QM.sci(share, 3) + " of a car. Everything that happens per vehicle-km (fuel or electricity, tyres, maintenance) is divided by the occupancy, which is why the functional unit counts passengers and not cars.",
          tone: "good",
        };
      }
      if (k === "light") {
        const hours = lHours.value * 365 * lYears.value;
        const nInc = Math.ceil(hours / lIncLife.value - 1e-9), nLed = Math.ceil(hours / lLedLife.value - 1e-9);
        const eInc = hours * lIncW.value / 1000, eLed = hours * lLedW.value / 1000;
        return {
          fu: "Lighting with one lamp's light output for " + lHours.value + " h a day for " + lYears.value + " years (" + QM.fixed(hours) + " h).",
          a: nInc + " bulbs, " + QM.fixed(eInc) + " kWh", b: nLed + " LED" + (nLed === 1 ? "" : "s") + ", " + QM.fixed(eLed) + " kWh", ratio: QM.fixed(eInc / eLed, 1) + " (energy)",
          bars: [{ label: "Incandescent", value: eInc, color: "hi" }, { label: "LED", value: eLed, color: "ok" }], unit: "kWh per FU",
          table: table(["", "Lamps needed", "Electricity (kWh)"], [
            ["Incandescent (" + lIncW.value + " W, " + QM.fixed(lIncLife.value) + " h)", nInc + " (" + QM.fixed(hours / lIncLife.value, 2) + ")", QM.fixed(eInc, 0)],
            ["LED (" + lLedW.value + " W, " + QM.fixed(lLedLife.value) + " h)", nLed + " (" + QM.fixed(hours / lLedLife.value, 2) + ")", QM.fixed(eLed, 0)],
          ]),
          verdict: "<b>" + nInc + " incandescent bulbs or " + nLed + " LED" + (nLed === 1 ? "" : "s") + " for the same service</b>, and " + QM.fixed(eInc, 0) + " against " + QM.fixed(eLed, 0) + " kWh in the use stage. Lifetime sets the product reference flow, power sets the use-stage flow. (Illustrative values; and remember the rebound of topic 03: cheap light invites more light.)",
          tone: "good",
        };
      }
      // cups
      const N = uN.value, life = uLife.value, nMetal = Math.ceil(N / life - 1e-9);
      return {
        fu: "Serving a 0.25 L drink " + QM.fixed(N) + " times.",
        a: QM.fixed(N) + " plastic cups", b: nMetal + " metal cup" + (nMetal === 1 ? "" : "s") + " + " + QM.fixed(N) + " washings", ratio: QM.fixed(N / nMetal, 0) + " : 1 (cups)",
        bars: [{ label: "Single-use plastic", value: N, color: "hi" }, { label: "Metal", value: nMetal, color: "tech" }], unit: "cups produced per FU",
        table: table(["", "Cups produced", "Washings", "Disposed of"], [
          ["Single-use plastic cup", QM.fixed(N), "0", QM.fixed(N)],
          ["Metal cup", nMetal, QM.fixed(N), nMetal],
        ]),
        verdict: "<b>" + QM.fixed(N) + " plastic cups against " + nMetal + " metal cup" + (nMetal === 1 ? "" : "s") + " and " + QM.fixed(N) + " washings.</b> This is the lecture's problem-shifting example: fewer cups to dispose of, but a much heavier cup made of steel, plus washing in the use stage. Only a comparison per functional unit, over all stages, shows which is better. (Illustrative values.)",
        tone: "good",
      };
    }
    function update() {
      const k = pick.value;
      Object.keys(groups).forEach((g) => (groups[g].style.display = g === k ? "" : "none"));
      const r = compute(k);
      fuLine.innerHTML = "<b>Functional unit:</b> " + esc(r.fu);
      stats.set("a", r.a);
      stats.set("b", r.b);
      stats.set("ratio", r.ratio);
      tableBox.innerHTML = "";
      tableBox.append(r.table);
      verdict.className = "verdict " + r.tone;
      verdict.innerHTML = r.verdict;
      QM.math(verdict);
      cur = { bars: r.bars, unit: r.unit };
      draw();
    }
    pick.onchange = update;
    pRound.onchange = update;
    [pYears, pArea, aLife, aCoats, aV, bLife, bCoats, bV, mN, mUses, cOcc, cLife, cYear, lHours, lYears, lIncLife, lIncW, lLedLife, lLedW, uN, uLife].forEach((s) => (s.onchange = update));
    update();
  }

  QM.boot("assessment-framework", {
    ipat: labIpat, factorx: labFactorX, rebound: labRebound, lcia: labLcia, lifecycle: labLifecycle,
    tiers: labTiers, meco: labMeco, fu: labFu, refflow: labRefflow,
  }, QUIZ);
})();
