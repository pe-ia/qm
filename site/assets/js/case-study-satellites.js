/* Case study: Satellites (week 3 onwards). The quiz bank, the labs and the task checklist of this page.
   Every number in the labs comes from the case material: the data sheet ("Case Study Data: Satellite Carbon
   Footprinting & Space Sustainability"), the life cycle costing template (sheets Instructions, Inputs, LCC_Model)
   and the reading Singh, Newland, Young and Braun (2025). No values from the course's ecoinvent data are used:
   the carbon labs work with reference flows (launches, kilograms) and an emission factor the student types in.
   Illustrative values are labelled as such. */
(function () {
  "use strict";
  const h = QM.h;
  const fmt = QM.fmt;

  /* =====================================================================
     Data from the course material
     ===================================================================== */
  /* Data sheet, page 1 (satellite numbers, masses, dimensions, satellites per launch) and page 3 (cost table);
     identical to the LCC template, sheet Inputs B15:C18 and sheet Instructions B21:B30. */
  const DS = {
    cube: { name: "CubeSat", N: 10000, mass: 4, perLaunch: 100, life: 5, man: 34000, op: 10000, eol: 5000, launchMin: 4250, launchMax: 12750, launchMid: 8500 },
    geo: { name: "GEO", N: 30, mass: 6600, perLaunch: 1, life: 15, man: 213000000, op: 4250000, eol: 4250000, launch: 25500 },
    evaporated: 0.8, // data sheet page 4: "only 80% of the original spacecraft is evaporated during its re-entry"
  };

  /* Data sheet, version 2 (corrected by the course), page 2: mass distribution of the components and their
     material composition. Version 1 had far too much gold, gallium and germanium (9.55%, 9.15%, 9.15%). */
  const COMP = [
    { name: "Structure", w: 0.20, mats: { Al: 0.70, Ti: 0.30 } },
    { name: "Thermal", w: 0.08, mats: { PF: 0.50, Al: 0.30, Ti: 0.10, Ag: 0.0995, Au: 0.0005 } },
    { name: "C&DH", w: 0.05, mats: { EC: 0.85, Al: 0.10, Cu: 0.049, Au: 0.001 } },
    { name: "Power", w: 0.18, mats: { Al: 0.49, Ge: 0.25, Cu: 0.20, Ga: 0.05, Ag: 0.01 } },
    { name: "Payload", w: 0.25, mats: { Al: 0.45, EC: 0.3898, Cu: 0.15, Ag: 0.01, Au: 0.0002 } },
    { name: "ADCS", w: 0.06, mats: { Al: 1.0 } },
    { name: "Propulsion", w: 0.15, mats: { Al: 0.10, Xe: 0.90 } },
    { name: "Margin", w: 0.03, mats: { M: 1.0 } },
  ];
  const MAT = [
    { key: "Al", name: "Aluminium", color: "tech" },
    { key: "Ti", name: "Titanium", color: "formal" },
    { key: "Au", name: "Gold", color: "hi" },
    { key: "Ag", name: "Silver", color: "muted" },
    { key: "Cu", name: "Copper", color: "warn" },
    { key: "Ga", name: "Gallium", color: "accent" },
    { key: "Ge", name: "Germanium", color: "ok" },
    { key: "EC", name: "Electronic components", color: "bad" },
    { key: "PF", name: "Plastic films (MLI)", color: "ink-2" },
    { key: "Xe", name: "Xenon", color: "lo" },
    { key: "M", name: "Margin", color: "line-2" },
  ];
  const SHARE = {};
  COMP.forEach((c) => { for (const k in c.mats) SHARE[k] = (SHARE[k] || 0) + c.w * c.mats[k]; });
  // SHARE: Al 0.4447, EC 0.13995, Xe 0.135, Cu 0.07595, Ti 0.068, Ge 0.045, PF 0.04, Ag 0.01226, Ga 0.009, Au 0.00014, M 0.03 (sum 1)

  /* Singh et al. (2025), section 3.4: baseline LEO calculation. */
  const PAPER = { Nact: 4500, Ninact: 5000, Ndeb: 30000, A: 1.8, T: 1.797, O: 1.856, SF: 21309.34, growth: 0.08, LN10: Math.log(10) };

  const R_EARTH = 6371; // km
  const MU = 398600.4418; // km^3/s^2
  const C_LIGHT = 299792.458; // km/s

  /* ---------- Small helpers ---------- */
  function eur(x) {
    if (x == null || !isFinite(x)) return "-";
    const a = Math.abs(x);
    if (a >= 1e9) return "€" + QM.fixed(x / 1e9, a >= 1e11 ? 0 : 2) + " bn";
    if (a >= 1e6) return "€" + QM.fixed(x / 1e6, a >= 1e8 ? 0 : 1) + " m";
    return "€" + QM.fixed(x, 0);
  }
  function kg(x) {
    if (!isFinite(x)) return "-";
    if (Math.abs(x) >= 1e6) return fmt(x / 1000, 3) + " t";
    if (Math.abs(x) >= 10) return QM.fixed(x, 0) + " kg";
    if (x !== 0 && Math.abs(x) < 0.01) return fmt(x * 1000, 3) + " g";
    return fmt(x, 3) + " kg";
  }
  const pill = (text, cls) => '<span class="pill ' + (cls || "") + '">' + QM.esc(text) + "</span>";
  function num(input, fallback) {
    const v = parseFloat(String(input.value).replace(/[, _€]/g, ""));
    const ok = isFinite(v) && v >= 0;
    input.bad(!ok);
    return ok ? v : fallback;
  }
  function show(ctl, on) { ctl.wrap.style.display = on ? "" : "none"; }
  function table(cls, head, rows) {
    const t = h("table", { class: "dt " + (cls || "") });
    let html = "<thead><tr>" + head.map((c) => "<th" + (c.num ? ' class="num"' : "") + ">" + c.t + "</th>").join("") + "</tr></thead><tbody>";
    rows.forEach((r) => {
      html += "<tr" + (r.cls ? ' class="' + r.cls + '"' : "") + ">" + r.cells.map((c, i) => "<td" + (head[i] && head[i].num ? ' class="num"' : "") + (r.span ? ' colspan="' + r.span + '"' : "") + ">" + c + "</td>").join("") + "</tr>";
    });
    t.innerHTML = html + "</tbody>";
    return h("div", { class: "table-wrap" }, [t]);
  }

  /* The LCC template's logic (LCC_Model rows 12 to 20, see the page, Definition CS.21). */
  function lccModel(s, D, frac) {
    const G = frac ? D / s.life : Math.ceil(D / s.life - 1e-9);
    const built = s.N * G;
    const launchPerSat = s.mass * s.price;
    const man = built * s.man, launch = built * launchPerSat, op = s.N * s.op * D, eol = built * s.eol;
    const total = man + launch + op + eol;
    return { G, built, launchPerSat, man, launch, op, eol, total, perSatYear: total / (s.N * D) };
  }
  /* Cash flows by year for discounting. Convention (stated in the lab): manufacturing and launch of a generation at
     the start of its lifetime (year g L), operations at the end of each project year, end of life when the
     generation retires or when the project ends, whichever comes first. A pro rata last generation is scaled. */
  function cashFlows(s, D, frac) {
    const flows = new Array(D + 1).fill(0);
    const G = frac ? D / s.life : Math.ceil(D / s.life - 1e-9);
    const full = Math.floor(G + 1e-9);
    const gens = [];
    for (let g = 0; g < full; g++) gens.push({ t: g * s.life, f: 1 });
    if (G - full > 1e-9) gens.push({ t: full * s.life, f: G - full });
    gens.forEach((g) => {
      const t0 = Math.min(D, Math.round(g.t));
      flows[t0] += g.f * s.N * (s.man + s.mass * s.price);
      flows[Math.min(D, Math.round(g.t + s.life))] += g.f * s.N * s.eol;
    });
    for (let t = 1; t <= D; t++) flows[t] += s.N * s.op;
    return flows;
  }
  function presentValue(flows, d) {
    let pv = 0;
    const cum = [];
    flows.forEach((c, t) => { pv += c / Math.pow(1 + d, t); cum.push([t, pv]); });
    return { pv, cum };
  }

  /* Space footprint (data sheet page 4 and 5; Singh et al. 2025, Eqs. 9 to 11). */
  function sfParts(p) {
    const N = p.Nact + p.Ninact + p.Ndeb;
    let A = p.A;
    if (p.amode === "leo") A = 1 / (1 + p.D);
    else if (p.amode === "geo") A = 1 + p.G + p.S;
    let T, O;
    if (p.formula === "paper") { // the paper's worked example: natural log with factor 9 (Eqs. 15 and 17)
      T = Math.log(1 + 9 * p.alpha * p.sigma * p.mu);
      O = Math.log(1 + 9 * p.beta * p.gamma * p.delta);
    } else { // the data sheet (Eqs. 10 and 11 of the paper)
      T = Math.log10(1 + p.alpha * p.sigma * p.mu);
      O = 1 + p.beta * p.gamma * p.delta;
    }
    const SF = T > 0 && O > 0 ? (N * A) / (T * O) : Infinity;
    return { N, A, T, O, SF };
  }

  /* =====================================================================
     Quiz bank: one entry per data-quiz block. Every option is [html, correct, why].
     ===================================================================== */
  const QUIZ = {
    case: [
      { q: "What does the Satellites case compare?", options: [
        ["Two ways of delivering the same service: a few large, long-lived satellites in GEO versus a constellation of many small, short-lived satellites in LEO", true, "That is the case: traditional satellites (inspired by Eutelsat) against CubeSat or small-satellite constellations (inspired by Starlink), compared across the three pillars and in space."],
        ["Two LEO constellations, Starlink and Project Kuiper", false, "Both are LEO mega-constellations; the paper mentions them as context, but the case compares LEO constellations with traditional GEO satellites."],
        ["Satellite internet against ground-based fibre networks", false, "Ground networks are not part of the case; both systems in the case are satellite systems."],
        ["European rockets against American rockets", false, "Launches matter for the footprint and the cost, but the comparison is between satellite architectures, not launch providers."],
      ] },
      { q: "Under which pillar does the case list \"public versus private control of critical infrastructure\"?", options: [
        ["Social", true, "The social pillar covers access to services, global coverage, and public versus private control of critical infrastructure; the case also asks about inclusivity and private actors versus government facilities."],
        ["Economic", false, "The economic pillar lists production, launch and operational costs and replacement cycles."],
        ["Environmental", false, "The environmental pillar lists carbon footprint, material and resource use, space debris, atmospheric impacts of launches and the space footprint."],
        ["None: governance is outside the case", false, "The video explicitly invites you to look at governance questions and the interests of governmental bodies and private companies."],
      ] },
      { q: "The data sheet sizes the two systems for full coverage: about 10,000 CubeSats and 30 GEO satellites. How many CubeSats per GEO satellite is that?", options: [
        ["About 333", true, "$10{,}000 / 30 \\approx 333$. It says nothing yet about which system is better: it is a ratio of satellite counts, not of service or impact."],
        ["About 1,650", false, "That is the mass ratio of one GEO satellite to one CubeSat, $6{,}600 / 4 = 1{,}650$, not the ratio of satellite numbers."],
        ["30", false, "30 is the number of GEO satellites, not the ratio."],
        ["About 0.003", false, "That is the inverse ratio, GEO satellites per CubeSat."],
      ] },
      { q: "Using the data sheet's numbers, how much mass does one generation of each constellation put into orbit?", options: [
        ["CubeSats $40{,}000\\unit{kg}$, GEO $198{,}000\\unit{kg}$", true, "$10{,}000 \\times 4 = 40{,}000\\unit{kg}$ and $30 \\times 6{,}600 = 198{,}000\\unit{kg}$. Per satellite the CubeSat is tiny; for the whole constellation the GEO fleet is about five times heavier per generation (but lasts three times longer)."],
        ["CubeSats $4\\unit{kg}$, GEO $6{,}600\\unit{kg}$", false, "Those are the masses of one satellite, not of a constellation."],
        ["CubeSats $400\\unit{kg}$, GEO $6{,}600\\unit{kg}$", false, "Those are the masses per launch (100 CubeSats, or one GEO satellite)."],
        ["CubeSats $40{,}000\\unit{kg}$, GEO $6{,}600\\unit{kg}$", false, "The CubeSat figure is right, but the GEO constellation has 30 satellites, not one."],
      ] },
      { q: "How many tracked objects (larger than about 10 cm) were in orbit in March 2025, according to the space footprint paper?", options: [
        ["Over 30,000", true, "Singh et al. (2025): over 30,000 tracked objects, including active satellites, defunct spacecraft and debris fragments larger than about 10 cm."],
        ["About 3,000", false, "Far too few: there are several thousand active Starlink satellites alone."],
        ["Over 100,000", false, "That is the projection for satellites in LEO by 2030, not today's tracked objects."],
        ["About one million", false, "Smaller fragments are far more numerous, but they cannot be tracked; the paper's count is of tracked objects."],
      ] },
    ],
    system: [
      { q: "Which statement about geostationary orbit (GEO) matches the slides?", options: [
        ["About 36,000 km up, more expensive to reach, always looks at the same part of Earth, covers a large area per satellite", true, "That is slide 8. The exact altitude is 35,786 km, where one orbit takes one sidereal day."],
        ["About 500 to 2,000 km up, cheaper to reach, moves around Earth fast", false, "That describes LEO (slide 8), the orbit of the CubeSat constellation."],
        ["Satellites there fall back to Earth by drag within 5 to 7 years", false, "That is LEO. There is no drag at GEO; satellites go to graveyard orbits."],
        ["It covers the polar regions best", false, "GEO satellites sit above the equator; they cannot see beyond about 81 degrees of latitude even at the horizon."],
      ] },
      { q: "The fraction of Earth's surface visible from altitude $h$ (down to the horizon) is $f = h / (2(R+h))$ with $R = 6{,}371\\unit{km}$. What is it for GEO, $h = 35{,}786\\unit{km}$?", options: [
        ["About 0.42", true, "$35{,}786 / (2 \\times 42{,}157) \\approx 0.42$: the video's \"almost half the Earth\" (which it calls a bit exaggerated)."],
        ["About 0.85", false, "That forgets the factor 2 in the denominator: $h/(R+h) = 0.85$."],
        ["About 0.04", false, "That is the value for LEO at 550 km."],
        ["About 5.6", false, "That is $h/R$, the GEO altitude in Earth radii (\"about 6 times Earth radius\" on the slide), not a fraction of the surface."],
      ] },
      { q: "Geometry says a handful of GEO satellites, or a few hundred LEO satellites, could see the whole Earth. Why does the data sheet use 30 and 10,000?", options: [
        ["Coverage is not capacity: the numbers also reflect how many users and how much bandwidth must be served, overlap and service quality", true, "Exactly the \"performance assumptions\" Task 1 asks you to state when you size your constellations."],
        ["Because GEO satellites see less of Earth than LEO satellites", false, "The opposite: a GEO satellite sees about ten times more of Earth than one at 550 km."],
        ["Because CubeSats have no payload", false, "CubeSats have a payload (25% of their mass in the data sheet)."],
        ["Because Earth's rotation hides half of the satellites", false, "Rotation does not reduce the number of satellites needed for a given coverage; LEO constellations are designed around it."],
      ] },
      { q: "Which subsystem \"makes sure that the satellite doesn't freeze or overheat\"?", options: [
        ["Thermal control", true, "8% of the mass in the data sheet: half of it plastic films (multi-layer insulation), plus aluminium, titanium, silver and a trace of gold."],
        ["Attitude control (ADCS)", false, "ADCS points the satellite: sensors, reaction wheels, thrusters."],
        ["Command and data handling (C&amp;DH)", false, "C&amp;DH is the on-board processing."],
        ["Payload", false, "The payload delivers the service (for telecommunications, the antenna)."],
      ] },
      { q: "By Kepler's law $T = 2\\pi\\sqrt{r^3/\\mu}$, what happens to the orbital period if the orbit radius $r$ quadruples?", options: [
        ["It becomes 8 times longer", true, "$T \\propto r^{3/2}$ and $4^{3/2} = 8$. That is why GEO, at about 6.6 Earth radii from the centre, takes a day while LEO takes about an hour and a half."],
        ["It becomes 4 times longer", false, "The period grows faster than the radius: with the power 3/2."],
        ["It becomes 2 times longer", false, "That would be the square root, $T \\propto r^{1/2}$."],
        ["It becomes 16 times longer", false, "That would be $T \\propto r^2$; Kepler's law has the power 3/2."],
      ] },
    ],
    "life-cycle": [
      { q: "Which four phases does slide 5 say every satellite system goes through (and Task 1 must account for)?", options: [
        ["Manufacturing; transportation and launch; operation; end-of-life", true, "\"For Task 1, you must account for all four phases.\""],
        ["Extraction, refining, recycling, landfill", false, "Recycling and landfill are not satellite phases; the slide says no materials can be recycled."],
        ["Design, launch, use, recycling", false, "Recycling is precisely what does not happen; and manufacturing and end of life are missing."],
        ["Launch, operation, refuelling, return to Earth", false, "Satellites in the case are not refuelled or returned."],
      ] },
      { q: "In the data sheet's model, what share of a re-entering LEO satellite evaporates and counts as an emission source?", options: [
        ["80%", true, "\"Typically only 80% of the original spacecraft is evaporated during its re-entry into the atmosphere, which is the only part creating emissions for our purposes.\""],
        ["100%", false, "The data sheet explicitly says only 80% evaporates."],
        ["20%", false, "20% is the part that does not evaporate in the model."],
        ["0%, because it burns up", false, "Burning up is what creates the emissions in the model."],
      ] },
      { q: "Why do GEO satellites go to a graveyard orbit at the end of their life?", options: [
        ["At GEO there is no atmospheric drag, so they cannot easily be de-orbited safely; they are moved away from active satellites and stay there", true, "Data sheet and video: graveyard orbits, \"where they remain forever in a deactivated state\"."],
        ["Because graveyard orbits are where satellites are recycled", false, "Nothing is recycled in space; the slide says no materials can be recycled."],
        ["Because the graveyard orbit is in LEO, where they burn up", false, "Graveyard orbits are near GEO; that is why the objects remain."],
        ["Because GEO satellites are too light to re-enter", false, "Mass is not the reason; distance and the absence of drag are."],
      ] },
      { q: "A service runs for $D = 12$ years with satellites of lifetime $L = 5$ years, replaced when their lifetime expires. How many generations does the LCC template's logic need?", options: [
        ["3", true, "$\\lceil 12/5 \\rceil = \\lceil 2.4 \\rceil = 3$: generations start at years 0, 5 and 10, and the third is only partly used within the project."],
        ["2.4", false, "That is the pro rata (fractional) count, a different convention from replacing whole generations."],
        ["2", false, "Two generations only last 10 years; the slots must be filled again for years 10 to 12."],
        ["12", false, "That would be a new constellation every year."],
      ] },
      { q: "Slide 9 states a fact \"common to any space mission\". Which one?", options: [
        ["No materials can be recycled: any component produced is lost", true, "This matters for the resource pillar and is the starting tension for the circular economy question in Task 3."],
        ["All satellites are actively deorbited", false, "GEO satellites are parked in graveyard orbits."],
        ["All satellites re-enter the atmosphere", false, "Only LEO satellites re-enter in the case's model."],
        ["Satellites are refuelled in orbit", false, "Not in the case: satellites are replaced at the end of their lifetime, which is why replacement cycles matter."],
      ] },
    ],
    "functional-unit": [
      { q: "According to slide 13, what must the functional unit integrate?", options: [
        ["Service quantity or performance, geographical coverage and service duration", true, "And it must be the same for the traditional system and the CubeSat constellation."],
        ["The number of satellites, their mass and their cost", false, "Those are properties of the systems (and reference flows), not of the service."],
        ["The launch site and the rocket type", false, "Those are part of the system description, not the function."],
        ["The carbon footprint and the life cycle cost", false, "Those are the results you express per FU, not the FU itself."],
      ] },
      { q: "Why is \"one satellite\" not a usable functional unit for this case?", options: [
        ["It describes a product, not the service: a CubeSat and a GEO satellite deliver very different amounts of service", true, "Comparing per satellite compares a scooter with a ferry. The FU must describe the service both systems deliver."],
        ["Because a functional unit must be expressed in kilograms", false, "An FU is expressed in units of service; mass is a reference flow."],
        ["Because the data sheet gives no data per satellite", false, "The data sheet gives almost everything per satellite; that is why you have to scale it."],
        ["Because satellites cannot be counted", false, "They can; counting them just does not describe the service."],
      ] },
      { q: "What is a reference flow (ISO 14044, week 2)?", options: [
        ["The measure of the outputs from processes in a product system required to fulfil the function expressed by the functional unit", true, "For satellites: satellites built, launches, kilograms launched, years of operation and so on, per FU."],
        ["The emission factor of a process", false, "Emission factors multiply the reference flows; they are not reference flows."],
        ["The system boundary", false, "The boundary says which processes are included; reference flows say how much of each is needed."],
        ["The total impact of the system", false, "The total impact is the result of reference flows times factors."],
      ] },
      { q: "Illustrative example from the page: system X has 2 satellites with 10 capacity units each and causes 100 impact units per satellite; system Y has 40 satellites with 0.6 units each and causes 4 per satellite; both run 10 years. What is Y's impact per capacity-year?", options: [
        ["About 0.67", true, "Y causes $40 \\times 4 = 160$ for $40 \\times 0.6 \\times 10 = 240$ capacity-years: $160/240 \\approx 0.67$. X has $200/200 = 1.0$. Per satellite, Y looked 25 times better; per capacity-year, only 1.5 times."],
        ["4", false, "That is Y's impact per satellite."],
        ["1.0", false, "That is X's impact per capacity-year."],
        ["0.1", false, "Check the arithmetic: $160 / 240$, not $4/40$."],
      ] },
      { q: "How should you treat the LCC template's \"cost per active satellite-year\"?", options: [
        ["As an intermediate result: it only compares the two systems once it is translated into your common functional unit", true, "A CubeSat-year and a GEO-satellite-year are not the same service; the template itself asks you to define your FU."],
        ["As the functional unit Task 1 asks for", false, "Task 1's FU must integrate service, performance, coverage and duration; a satellite-year integrates none of the first three."],
        ["As meaningless, to be ignored", false, "It is a useful building block (cost per satellite per year of operation); it just is not the comparison basis."],
        ["As the discount rate", false, "Discounting is a different concept (week 6)."],
      ] },
      { q: "Week 2's template defines an FU through five questions. Which of these is NOT one of them?", options: [
        ["Who manufactures it?", true, "The five are what, how much, for how long (or how many times), where, and how well. The manufacturer does not define the service."],
        ["How much?", false, "Quantity is one of the five."],
        ["Where?", false, "Geography is one of the five; for satellites, the coverage."],
        ["How well?", false, "Quality or performance level is one of the five."],
      ] },
    ],
    scope: [
      { q: "Which choice creates an inconsistent comparison?", options: [
        ["Including user terminals and ground stations for the CubeSat system but not for the GEO system", true, "Boundaries must be the same for both systems; \"Are the system boundaries justified and consistent?\" is a peer feedback question."],
        ["Including all four life cycle phases for both systems", false, "That is what slide 5 asks for."],
        ["Using the same service period for both systems", false, "That is required for consistency."],
        ["Stating the assumptions behind the constellation sizes", false, "That is required by Task 1."],
      ] },
      { q: "What are the rows and columns of week 2's life cycle (framework) matrix?", options: [
        ["Rows: impact areas (resources, environment, economic, social/health, transition); columns: life cycle stages (extraction, manufacturing, use, disposal) plus \"measured by\"", true, "Task 2 item 1 asks you to fill it out for a satellite constellation."],
        ["Rows: satellites; columns: years of operation", false, "That would be a deployment schedule, not the framework matrix."],
        ["Rows: greenhouse gases; columns: their GWP", false, "That is a characterisation table from week 4."],
        ["Rows: tasks; columns: deadlines", false, "That is a project plan, not the week 2 framework matrix."],
      ] },
      { q: "Which is an example of burden shifting from Earth to orbit?", options: [
        ["Keeping satellites up longer to cut launches and production, while leaving more permanent objects in graveyard orbits", true, "The burden on Earth (production, launches) shrinks, but the strain on orbital space grows. That is why the case adds the space footprint."],
        ["Using the same functional unit for both systems", false, "That is good practice, not a burden shift."],
        ["Discounting future costs", false, "Discounting changes how costs are weighted over time; it does not move impacts."],
        ["Counting each process only once", false, "That avoids double counting."],
      ] },
      { q: "In the case description's terms, which pair is right?", options: [
        ["Satellite material composition: foreground data; electricity production: background data", true, "Foreground data describe your system (from the case); background processes come from the generic databases introduced in the course."],
        ["Satellite material composition: background; electricity: foreground", false, "The other way round: the satellite data come from the case (foreground), electricity from the generic databases (background)."],
        ["Both are foreground data", false, "Electricity, raw material extraction, transport and waste treatment are named as background processes."],
        ["Both are background data", false, "The satellite data are explicitly called foreground data."],
      ] },
    ],
    "data-sheet": [
      { q: "From the data sheet's mass distribution, what share of a satellite's mass is aluminium?", options: [
        ["44.47%", true, "$0.20 \\times 0.70 + 0.08 \\times 0.30 + 0.05 \\times 0.10 + 0.18 \\times 0.49 + 0.25 \\times 0.45 + 0.06 \\times 1 + 0.15 \\times 0.10 = 0.4447$."],
        ["70%", false, "70% is aluminium's share within the structure only, which is 20% of the satellite."],
        ["14%", false, "That is only the structure's aluminium ($0.20 \\times 0.70$)."],
        ["100%", false, "Only the ADCS is 100% aluminium."],
      ] },
      { q: "Gold makes up 0.014% of the mass in the corrected data sheet. How much gold is in a 6,600 kg GEO satellite?", options: [
        ["About 0.92 kg", true, "$6{,}600 \\times 0.00014 = 0.924\\unit{kg}$: gold is used as thin coatings and contacts, not by the tonne."],
        ["About 9.2 kg", false, "A factor of ten too large: $0.014\\% = 0.00014$, not $0.0014$."],
        ["About 630 kg", false, "That is the 9.55% of the first version of the data sheet, which contained a mistake and was replaced by the course."],
        ["About 92 kg", false, "That would be 1.4% of the satellite, a hundred times the data sheet's share."],
      ] },
      { q: "How much gallium is in the power subsystem of a 4 kg CubeSat?", options: [
        ["0.036 kg", true, "Power is 18% of 4 kg, so 0.72 kg, of which 5% is gallium: $0.72 \\times 0.05 = 0.036\\unit{kg}$. It is also all the gallium in the satellite, since only the solar cells contain it."],
        ["0.72 kg", false, "That is the whole power subsystem."],
        ["0.18 kg", false, "That is the germanium in the power subsystem (25% of 0.72 kg)."],
        ["0.2 kg", false, "That is 5% of the whole satellite, not of the power subsystem."],
      ] },
      { q: "What does the data sheet say to do when a specific metal is not available among the database processes?", options: [
        ["Use the \"metal working general\" process instead", true, "From the notes on manufacturing and processing."],
        ["Leave that metal out", false, "Leaving it out would underestimate the footprint; the data sheet gives a substitute."],
        ["Use aluminium for every missing metal", false, "Not what the data sheet says."],
        ["Use the metal's market price as a proxy", false, "Prices belong to the cost analysis, not the carbon footprint."],
      ] },
      { q: "Which of these is a real feature of the data sheet worth noting in your assumptions?", options: [
        ["Germanium is modelled with the indium process, and the 3% margin is a free parameter", true, "The first is a stated proxy, the second is yours to decide; both belong in your list of assumptions."],
        ["The component shares add up to 110%", false, "They add up to exactly 100%, including the 3% margin."],
        ["Xenon is used for the structure", false, "Xenon is the propellant (90% of the propulsion subsystem)."],
        ["The CubeSat's launch mass is 40 kg", false, "It is 4 kg; 40 kg would make the constellation ten times heavier."],
      ] },
    ],
    carbon: [
      { q: "Which stages must Task 2's carbon footprint of both constellations include?", options: [
        ["Materials and manufacturing; launches and orbit insertion; operations and replacement cycles; deorbiting and re-entry", true, "Task 2, item 2, with the Excel's processes as a minimum."],
        ["Only the launches, since they dominate", false, "Whether launches dominate is a result to find, not an assumption; all four stages are required."],
        ["Only manufacturing and launch", false, "Operations, replacements and end of life are explicitly required."],
        ["Only the electricity of the ground stations", false, "That is one part of operations."],
      ] },
      { q: "With 10,000 CubeSats and 100 CubeSats per rocket, how many launches does one generation of the constellation need?", options: [
        ["100", true, "$\\lceil 10{,}000 / 100 \\rceil = 100$ launches per generation."],
        ["10,000", false, "That would be one launch per CubeSat."],
        ["1", false, "One rocket carries about 100 CubeSats, not 10,000."],
        ["30", false, "30 is the number of launches for the GEO fleet (one per satellite)."],
      ] },
      { q: "Over a 10-year service, with a 5-year CubeSat lifetime and whole generations, how many CubeSat launches are needed (10,000 satellites, 100 per launch)?", options: [
        ["200", true, "$G = \\lceil 10/5 \\rceil = 2$ generations of 100 launches each."],
        ["100", false, "That forgets the replacement generation."],
        ["1,000", false, "That would be one generation per year."],
        ["20,000", false, "That is the number of CubeSats built, not launches."],
      ] },
      { q: "Ten identical satellites fill a rocket. How much of the launch's emissions does each carry, by number and by mass?", options: [
        ["One tenth either way", true, "For identical satellites filling the rocket, $1/k$ and $m/m_{\\text{pay}}$ coincide. The bases differ when payloads are mixed, or when you compare per launch with per kilogram across different rockets and orbits."],
        ["All of it, each", false, "That would count the launch ten times."],
        ["One tenth by number, but all of it by mass", false, "By mass each satellite is $m / (10m) = 1/10$ as well."],
        ["Nothing: launches are not part of the satellite's footprint", false, "Launch and orbit insertion are a required stage in Task 2."],
      ] },
      { q: "Why does a GWP-based carbon footprint not capture all atmospheric impacts of launches and re-entries?", options: [
        ["Rockets and re-entries release soot, water vapour, alumina and other particles high in the atmosphere, where their effects differ from ground-level emissions and are not represented by GWP100 factors", true, "That is why the case lists \"atmospheric impacts of launches\" separately; discuss it qualitatively unless you find a justified method."],
        ["Because rockets emit no $\\CO$", false, "Kerosene-fuelled rockets do emit $\\CO$."],
        ["Because launches are always outside the system boundary", false, "Launches are a required life cycle stage."],
        ["Because GWP only applies to methane", false, "GWP weights all greenhouse gases relative to $\\CO$."],
      ] },
    ],
    "sf-model": [
      { q: "What is the space footprint formula used in the case?", options: [
        ["$\\mathit{SF} = \\dfrac{N \\times A}{T \\times O}$", true, "Strain (population and environmental influence) divided by mitigation (technology and operations); Eq. (9) of the paper and the data sheet."],
        ["$\\mathit{SF} = \\dfrac{N + A}{T + O}$", false, "The parameters are multiplied, not added."],
        ["$\\mathit{SF} = \\dfrac{N \\times T}{A \\times O}$", false, "T is a mitigation factor: it belongs in the denominator, and A in the numerator."],
        ["$\\mathit{SF} = \\dfrac{N}{A \\times T \\times O}$", false, "A (environmental influence) multiplies N; it is not a mitigation factor."],
      ] },
      { q: "With the data sheet's $T = \\log_{10}(1 + \\alpha\\sigma\\mu)$ and $\\alpha = 0.7$, $\\sigma = 0.9$, $\\mu = 1$, what is $T$?", options: [
        ["About 0.21", true, "$\\log_{10}(1 + 0.63) = \\log_{10} 1.63 \\approx 0.212$."],
        ["0.63", false, "That is the product $\\alpha\\sigma\\mu$ before the logarithm."],
        ["About 1.80", false, "That is the paper's printed value, from a different scaling."],
        ["About 0.49", false, "That is the natural logarithm, $\\ln 1.63$."],
      ] },
      { q: "With the data sheet's $O = 1 + \\beta\\gamma\\delta$ and $\\beta = 0.9$, $\\gamma = 0.7$, $\\delta = 0.95$, what is $O$?", options: [
        ["About 1.60", true, "$1 + 0.9 \\times 0.7 \\times 0.95 = 1 + 0.5985 = 1.5985$. O always lies between 1 and 2."],
        ["About 0.60", false, "That forgets the 1 in $O = 1 + \\beta\\gamma\\delta$."],
        ["2.55", false, "That adds the three factors instead of multiplying them."],
        ["1.0", false, "That would mean no operational measures at all ($\\beta\\gamma\\delta = 0$)."],
      ] },
      { q: "Why is atmospheric drag in LEO counted as good for space sustainability?", options: [
        ["It speeds up orbital decay, so inactive satellites and debris are removed naturally", true, "In the paper, A is a net mitigating factor in LEO; in GEO, with no drag, objects persist."],
        ["Because it keeps satellites from colliding", false, "Drag does not steer satellites; it removes objects over time."],
        ["Because A is the number of active satellites", false, "A is the environmental influence; N counts objects."],
        ["Because drag lowers the launch cost", false, "Drag has nothing to do with launch prices."],
      ] },
      { q: "In $\\mathit{SF} = NA/(TO)$, the number of objects doubles and at the same time the technology factor doubles. What happens to SF?", options: [
        ["It stays the same", true, "$(2N)A/((2T)O) = NA/(TO)$."],
        ["It quadruples", false, "N and T act in opposite directions."],
        ["It doubles", false, "Doubling T halves SF, which cancels doubling N."],
        ["It halves", false, "Check which parameter is in the numerator."],
      ] },
      { q: "Which statement about the paper's worked LEO example is correct?", options: [
        ["It uses $A = 1 + 0.8 = 1.8$, although Eq. (10) gives $A = 1/(1+D) \\leq 1$ in LEO", true, "One of several inconsistencies; the example also uses natural logarithms ($\\ln(1 + 9x)$) instead of Eqs. (10) and (11). Use the data sheet's formulas and state your values."],
        ["It uses the data sheet's $A = 0.5$", false, "The example uses $A = 1.8$, from $1 + 0.8$ (Eq. 13)."],
        ["It computes $T$ with $\\log_{10}$", false, "Its cap of 2.303 is $\\ln 10$: it uses the natural logarithm."],
        ["It finds $\\mathit{SF} \\approx 58{,}000$", false, "It finds about 21,309; around 58,000 is what the data sheet's formulas give for similar inputs."],
      ] },
    ],
    "sf-scenarios": [
      { q: "What does the paper's first breaking point (ideal T and O) show?", options: [
        ["Even with perfect technology and operations, a large N keeps SF large, because legacy debris and defunct spacecraft cannot be controlled", true, "With T and O capped at about 2.303, SF only falls to about 13,400; log scaling keeps the indicator from suggesting no risk."],
        ["That SF becomes zero when technology is perfect", false, "The log scaling caps T and O, so SF cannot reach zero."],
        ["That the formula breaks for small N", false, "That is the second test, and the formula passes it (SF about 2.69 for N = 5)."],
        ["That A must be zero in GEO", false, "A = 0 is the third test, and it is physically meaningless."],
      ] },
      { q: "In the large-constellation scenario, T and O are both halved. The baseline SF is 21,309. Where does the insufficient-mitigation curve start?", options: [
        ["About 85,200", true, "Halving both factors in the denominator multiplies SF by 4: $4 \\times 21{,}309 \\approx 85{,}237$, the start of Fig. 3's red curve."],
        ["About 42,600", false, "That would be halving only one of the two factors."],
        ["About 10,700", false, "Halving mitigation increases SF; it does not reduce it."],
        ["About 5,300", false, "That divides by 4 instead of multiplying."],
      ] },
      { q: "N grows by 8% per year, compounded annually, from 39,500 in 2025. What is N in 2045?", options: [
        ["About 184,000", true, "$39{,}500 \\times 1.08^{20} \\approx 184{,}100$, the text's \"over 184,000\". Continuous growth, $39{,}500\\, e^{1.6}$, gives about 195,600, which is what Fig. 3's numbers follow."],
        ["About 102,700", false, "That is simple (non-compounded) growth, $39{,}500 \\times (1 + 20 \\times 0.08)$."],
        ["About 63,200", false, "That is $39{,}500 \\times 1.6$, not compounding at all."],
        ["About 4.6 million", false, "Far too large; check the exponent."],
      ] },
      { q: "In the paper's enhanced mitigation scenario (Fig. 4), which strategy slows SF growth the most?", options: [
        ["Combined improvements in technology and operations", true, "\"The most favorable outcome appears in the combined scenario\"; technology alone comes second, operations alone has a more modest effect."],
        ["Improving operational efficiency alone", false, "That has the more modest effect."],
        ["Improving technology alone", false, "It slows growth significantly, but less than the combination."],
        ["No improvement", false, "That is the reference curve with the fastest growth."],
      ] },
      { q: "What does Task 2 item 3 ask for about the space footprint?", options: [
        ["The SF of both constellations, the impact on the usage of space, and how SF changes under two alternative assumptions or parameter values", true, "With the provided data and tools; the data sheet points to the paper's scenarios for examples."],
        ["Only the SF of the GEO constellation", false, "The task asks for both constellations, so the two architectures can be compared."],
        ["The SF of one single satellite", false, "SF is a regime-level indicator; the task asks for the constellations."],
        ["One scenario only, without alternatives", false, "Two alternative assumptions or parameter values are required."],
      ] },
    ],
    lcc: [
      { q: "A 4 kg CubeSat launched at the template's midpoint price for LEO. What is its launch cost?", options: [
        ["€34,000", true, "The midpoint of 4,250 to 12,750 is 8,500 euro per kg, and $4 \\times 8{,}500 = 34{,}000$: as much as building it."],
        ["€8,500", false, "That is the price per kilogram, not per satellite."],
        ["€17,000", false, "That uses the lowest price, 4,250 euro per kg."],
        ["€36,000", false, "That uses the video's 9,000 euro per kg, not the template's midpoint."],
      ] },
      { q: "What does it cost to launch one 6,600 kg GEO satellite at €25,500 per kg?", options: [
        ["€168.3 million", true, "$6{,}600 \\times 25{,}500 = 168{,}300{,}000$, close to its manufacturing cost of 213 million."],
        ["€25,500", false, "That is the price per kilogram."],
        ["€213 million", false, "That is the manufacturing cost."],
        ["€1.68 billion", false, "A factor of ten too large."],
      ] },
      { q: "Project duration 20 years, GEO lifetime 15 years, 30 active satellites, whole generations. How many satellites are built?", options: [
        ["60", true, "$G = \\lceil 20/15 \\rceil = 2$, so $30 \\times 2 = 60$; the second generation is only one third used within the project, which raises the cost per satellite-year."],
        ["40", false, "That is the pro rata count, $30 \\times 20/15$."],
        ["30", false, "That forgets the replacement after 15 years."],
        ["45", false, "No convention gives 45 here."],
      ] },
      { q: "1,000 active satellites, €10,000 annual operating cost each, over 10 years. What is the total operating cost in the template's logic?", options: [
        ["€100 million", true, "$N \\times c_{\\text{op}} \\times D = 1{,}000 \\times 10{,}000 \\times 10$: the active constellation is operated every year, regardless of generations."],
        ["€10 million", false, "That is one year of operations; the template multiplies by the project duration."],
        ["€50 million", false, "That multiplies by the 5-year lifetime instead of the 10-year project."],
        ["€200 million", false, "Operating cost depends on active satellites and years, not on how many generations were built."],
      ] },
      { q: "According to the week 6 reading, which options does a high discount rate tend to favour?", options: [
        ["Options with low capital cost, short life and high recurring cost", true, "Future costs shrink when discounted, so paying later is favoured; a low discount rate has the opposite effect. Relevant here, since the two architectures differ exactly in this way."],
        ["Options with high capital cost and long life", false, "That is what a low discount rate favours."],
        ["Neither: the discount rate never changes a ranking", false, "It can, when cost profiles over time differ."],
        ["Always the GEO system", false, "The direction depends on the cost profiles, not on the label."],
      ] },
      { q: "What do the student template's LCC_Model rows 12 to 20 (generations, satellites built, totals, cost per active satellite-year) contain?", options: [
        ["Labels only: the formulas are for you to build, following the row labels and the instructions", true, "Also the input cells (duration, satellites, masses, launch prices) are empty, even though the instructions mention a pre-filled midpoint."],
        ["Complete formulas that only need inputs", false, "In the student version the model cells are empty."],
        ["Macros that run a simulation", false, "There are no macros; the workbook only has three sheets with cells and comments."],
        ["Ecoinvent emission factors", false, "The LCC template contains only cost data."],
      ] },
    ],
    "aesa-social": [
      { q: "In the course's absolute sustainability check, what does an exceedance of at most 1 mean?", options: [
        ["The footprint per FU is within the share of the planetary boundary allocated to it: absolutely sustainable under that allocation", true, "Exceedance is footprint per FU divided by the boundary per FU."],
        ["The system is better than the other system", false, "That is a relative statement; exceedance is absolute."],
        ["The footprint is below 1 kg $\\COeq$", false, "Exceedance is a ratio, not a footprint."],
        ["The system is cheaper than average", false, "Cost enters economic allocation, but exceedance compares emissions with the boundary."],
      ] },
      { q: "Economic allocation: an FU costs €30, GDP per capita is €60,000, and the budget per person is $600\\unit{kg}\\ \\COeq$ per year (illustrative). What is the boundary per FU?", options: [
        ["$0.3\\unit{kg}\\ \\COeq$", true, "$(30 / 60{,}000) \\times 600 = 0.0005 \\times 600 = 0.3$."],
        ["$300\\unit{kg}\\ \\COeq$", false, "That forgets to divide by GDP per capita properly: the FU is only 0.05% of a person's spending."],
        ["$0.05\\unit{kg}\\ \\COeq$", false, "0.05% is the spending share, not the boundary."],
        ["$1{,}200\\unit{kg}\\ \\COeq$", false, "That multiplies instead of dividing."],
      ] },
      { q: "Grandfathering: today's footprint is $6{,}000\\unit{kg}$ per person and year and the budget is $600\\unit{kg}$ (illustrative). The reference scenario emits $4\\unit{kg}$ per FU. What is the boundary per FU?", options: [
        ["$0.4\\unit{kg}\\ \\COeq$", true, "Reduction factor $R = 6{,}000/600 = 10$, and the boundary is $4 / 10 = 0.4$."],
        ["$40\\unit{kg}\\ \\COeq$", false, "That multiplies by the reduction factor instead of dividing."],
        ["$2.4\\unit{kg}\\ \\COeq$", false, "No step of the method gives this."],
        ["$0.1\\unit{kg}\\ \\COeq$", false, "That is $600/6{,}000$, the inverse reduction factor, not the boundary."],
      ] },
      { q: "Which of these belongs to the social pillar in the Satellites case?", options: [
        ["Access to services, global coverage, and public versus private control of the infrastructure", true, "Plus inclusivity and equity, and governance questions (video)."],
        ["The launch price per kilogram", false, "That is an economic input (the launch cost in the LCC)."],
        ["The drag coefficient $D$", false, "That is part of the space footprint."],
        ["The xenon share of the propulsion system", false, "That is a material input for the environmental assessment."],
      ] },
      { q: "What is a known weakness of economic allocation?", options: [
        ["More expensive services are allocated a larger share of the budget", true, "The budget follows spending: double the cost per FU, double the boundary. State your allocation principle and why."],
        ["It ignores cost altogether", false, "Cost is exactly what it is based on."],
        ["It always favours the GEO system", false, "It favours whatever is more expensive per FU, which depends on your FU and results."],
        ["It needs a reference scenario", false, "Needing a reference scenario is a feature of grandfathering, not of economic allocation."],
      ] },
    ],
    task1: [
      { q: "What is the maximum length of Task 1 in the Satellites case?", options: [
        ["4,800 characters", true, "The case description sets it; it overrides the course default."],
        ["7,200 characters", false, "That is the course-wide default for Task 1, which applies only \"unless anything else is described in the case study description\"."],
        ["9,600 characters", false, "That is the course default for Tasks 2 and 3."],
        ["There is no limit", false, "There is: 4,800 characters, excluding bibliography and tables."],
      ] },
      { q: "What is the focus of Task 1?", options: [
        ["Problem framing and systems thinking, not calculations", true, "Domain, FU, constellation sizes, metrics, life cycle sketch, challenges and trade-offs. The numbers come in Task 2."],
        ["A complete carbon footprint of both systems", false, "That is Task 2, item 2; Task 1 only names the metrics."],
        ["The life cycle cost of both constellations", false, "That is Task 2, item 4; Task 1 defines the scope it will use."],
        ["Recommendations for the future of space systems", false, "That is Task 3, item 6, built on the Task 2 results."],
      ] },
      { q: "How is peer feedback given on Tasks 1 and 2?", options: [
        ["Individually, on two submissions from other groups in the same case study, addressing every criterion, without AI", true, "From the week 1 formalities. It is complete or incomplete, and it is an exam prerequisite."],
        ["As a group, on one submission", false, "Each student gives feedback individually, on two submissions."],
        ["Individually, with AI tools allowed if declared", false, "Use of AI in peer feedback is not allowed."],
        ["Only on Task 3", false, "There is no peer feedback on Task 3."],
      ] },
      { q: "Which are the exam prerequisites from the case work?", options: [
        ["Submitting Tasks 1 and 2 and giving peer feedback on both", true, "Tasks 1 and 2 and the peer feedback are graded complete or not complete; Task 3 counts 40% of the grade."],
        ["Passing Task 3", false, "Task 3 is graded, not a prerequisite."],
        ["Submitting Task 3 before the exam", false, "Not a listed prerequisite."],
        ["Attending every teaching session", false, "Not a listed prerequisite."],
      ] },
      { q: "Which is one of the three focus questions for the Task 1 peer feedback (slide 15)?", options: [
        ["Can the FU be used to compare both constellations?", true, "The others: are the system boundaries justified and consistent, and have they identified key assumptions?"],
        ["Is the carbon footprint correct to three digits?", false, "Task 1 has no calculations."],
        ["Did they use a launch price of 9,000 euro per kg?", false, "The launch price is a Task 2 input, and any justified value in the range is allowed."],
        ["Is the report formatted in a specific template?", false, "No specific format is required."],
      ] },
    ],
    task2: [
      { q: "What does the Task 2 sheet say is the purpose of the assessment?", options: [
        ["To develop and justify a consistent assessment based on appropriate assumptions and data, not to obtain one unique numerical answer", true, "That is why consistency (same FU, period, sizes, boundaries) and justification matter more than matching another group's numbers."],
        ["To reproduce the teachers' reference numbers exactly", false, "There is no unique answer to reproduce."],
        ["To prove that CubeSats are more sustainable", false, "The task is an open comparison; the conclusion is yours to reach and justify."],
        ["To use only the data sheet's values, with no alternatives", false, "\"You are also welcome to consider different values if you prefer.\""],
      ] },
      { q: "Which of these is NOT one of the five items of Task 2?", options: [
        ["Three circular economy principles for satellites", true, "That is Task 3, item 3, which interprets the results instead of quantifying."],
        ["Filling out the life cycle matrix from week 2", false, "That is Task 2, item 1: the qualitative overview before the calculations."],
        ["The space footprint under two alternative assumptions", false, "That is Task 2, item 3, part of the space footprint calculation."],
        ["Absolute sustainability with economic allocation or grandfathering", false, "That is Task 2, item 5, which uses the carbon footprint and LCC results."],
      ] },
      { q: "What must the Task 2 submission include besides the analysis?", options: [
        ["A Table of Contributions and an annex with Task 1 (revised after peer feedback)", true, "The annex lets peers understand Task 2; the final Task 1 is the one revised after its peer feedback."],
        ["An annex with Task 3", false, "Task 3 comes later; it is Task 3 that carries Tasks 1 and 2 as annexes."],
        ["Nothing else", false, "Both the Table of Contributions and the Task 1 annex are required."],
        ["A copy of the data sheet", false, "Not required; cite the values you use."],
      ] },
      { q: "In the week 9 teaching session, which methods are introduced first (10 to 15 minutes) for Task 2?", options: [
        ["The life cycle matrix, life cycle cost analysis and the space footprint calculations", true, "Carbon footprint and absolute sustainability follow later in the session (15 to 20 minutes)."],
        ["AHP and the consistency ratio", false, "Not part of the week 9 session plan."],
        ["DALYs and health impacts", false, "Not part of the week 9 session plan."],
        ["Circular economy principles", false, "Circular economy principles belong to Task 3, item 3."],
      ] },
    ],
    task3: [
      { q: "How much does Task 3 count?", options: [
        ["40% of the grade", true, "The multiple-choice exam on the general modules counts 60%, and needs at least 50% correct to pass."],
        ["It is graded complete or not complete", false, "That applies to Tasks 1 and 2."],
        ["60% of the grade", false, "60% is the multiple-choice exam on the general modules."],
        ["Nothing: it is optional", false, "It is the graded case study submission."],
      ] },
      { q: "What should Task 3 do with the results of Task 2?", options: [
        ["Build on them: interpret, prioritise, discuss trade-offs and recommend, rather than repeat the quantitative analysis", true, "From the task sheet; Task 2 goes into the annex for the teachers."],
        ["Repeat them with more decimals", false, "The task explicitly says not to repeat the analysis."],
        ["Ignore them and start a new assessment", false, "Task 3 must build on Task 2."],
        ["Replace them with literature values", false, "Literature can support interpretation, but the results are your own."],
      ] },
      { q: "Two options cost $y_A = 50 + 8x$ and $y_B = 90 + 3x$ (illustrative). At which value of the uncertain input $x$ does the ranking switch?", options: [
        ["$x = 8$", true, "$50 + 8x = 90 + 3x$ gives $5x = 40$. Below 8, A is cheaper; above it, B. If plausible values of $x$ straddle 8, $x$ is an assumption that can change the conclusion."],
        ["$x = 18$", false, "That divides 90 by 5 instead of solving the equation."],
        ["$x = 5$", false, "5 is the difference of the slopes, not the switching value."],
        ["There is none", false, "Two straight lines with different slopes always cross once."],
      ] },
      { q: "Which formal requirements apply to Task 3?", options: [
        ["At most 7,200 characters, a Table of Contributions, an annex with Tasks 1 and 2, submitted by one student; no peer feedback", true, "The case's limit (7,200) overrides the course default of 9,600."],
        ["At most 9,600 characters and individual peer feedback on two submissions", false, "The case sets 7,200 characters, and there is no peer feedback on Task 3."],
        ["Every group member submits separately", false, "One student submits for the group."],
        ["No annex: Task 3 must stand alone", false, "Tasks 1 and 2 go in the annex."],
      ] },
    ],
  };

  /* =====================================================================
     LABS
     ===================================================================== */

  /* --- 1. Orbit geometry (topic 02). Standard orbital mechanics (background), with the
         altitudes of slide 8 and the constellation sizes of the data sheet. --- */
  function labOrbit(el) {
    const { controls, view } = QM.lab(el, {
      title: "Orbit geometry: how much of Earth one satellite sees",
      hint: "Pick an orbit or drag the altitude, and set the minimum elevation angle users need. Compare the number of footprints that would tile the globe with the data sheet's 10,000 CubeSats and 30 GEO satellites.",
    });
    const H_MIN = 200, H_MAX = 40000;
    const toH = (v) => H_MIN * Math.pow(H_MAX / H_MIN, v / 1000);
    const fromH = (x) => (1000 * Math.log(x / H_MIN)) / Math.log(H_MAX / H_MIN);
    const nice = (x) => {
      if (Math.abs(x - 35786) / 35786 < 0.012) return 35786;
      const step = x < 1000 ? 10 : x < 10000 ? 50 : 100;
      return Math.round(x / step) * step;
    };
    const preset = QM.seg(controls, { label: "Orbit", value: "leo550", options: [["leo550", "LEO 550 km"], ["leo1200", "LEO 1,200 km"], ["meo", "MEO 10,000 km"], ["geo", "GEO 35,786 km"]] });
    const alt = QM.slider(controls, { label: "Altitude", min: 0, max: 1000, step: 0.01, value: fromH(550), map: (v) => nice(toH(v)), unmap: fromH, fmt: (v) => QM.fixed(v) + " km" });
    const elev = QM.slider(controls, { label: "Minimum elevation angle", min: 0, max: 40, step: 1, value: 0, fmt: (v) => v + "°" });
    const stats = QM.stats(view, [
      { key: "T", label: "Orbital period" }, { key: "v", label: "Speed" },
      { key: "f", label: "Share of Earth seen" }, { key: "n", label: "Footprints to tile Earth" }, { key: "lat", label: "One-way delay via satellite" },
    ]);
    const canvas = h("canvas", { class: "chart" });
    const verdict = h("div", { class: "verdict" });
    view.append(canvas, verdict);
    const P = { leo550: 550, leo1200: 1200, meo: 10000, geo: 35786 };
    function geom(hk, epsDeg) {
      const r = R_EARTH + hk;
      const e = (epsDeg * Math.PI) / 180;
      const lam = Math.max(0, Math.acos((R_EARTH * Math.cos(e)) / r) - e);
      return { r, lam, f: (1 - Math.cos(lam)) / 2, T: 2 * Math.PI * Math.sqrt((r * r * r) / MU), v: Math.sqrt(MU / r) };
    }
    const ticks = [200, 500, 1000, 2000, 5000, 10000, 20000, 40000].map((x) => Math.log10(x));
    const draw = QM.plot(canvas, () => {
      const pts0 = [], pts = [];
      for (let i = 0; i <= 120; i++) {
        const x = Math.log10(H_MIN) + (i / 120) * (Math.log10(H_MAX) - Math.log10(H_MIN));
        const hk = Math.pow(10, x);
        pts0.push([x, 100 * geom(hk, 0).f]);
        pts.push([x, 100 * geom(hk, elev.value).f]);
      }
      const cur = geom(alt.value, elev.value);
      return {
        x: { min: Math.log10(H_MIN), max: Math.log10(H_MAX), ticks, fmt: (v) => QM.fixed(Math.pow(10, v)), label: "Altitude (km, log scale)" },
        y: { min: 0, max: 50, label: "% of Earth's surface" },
        series: [
          { points: pts0, color: "muted", dash: true, label: "to the horizon" },
          { points: pts, color: "accent", label: "at " + elev.value + "° elevation" },
        ],
        bands: [{ x0: Math.log10(500), x1: Math.log10(2000), color: "tech", alpha: 0.12 }],
        marks: [{ x: Math.log10(35786), label: "GEO", color: "hi" }, { x: Math.log10(1250), label: "LEO band", color: "tech", dash: false }],
        dots: [{ x: Math.log10(alt.value), y: 100 * cur.f, color: "accent" }],
        legend: true,
      };
    });
    function update() {
      const hk = alt.value, g = geom(hk, elev.value);
      const n = g.f > 0 ? 1 / g.f : Infinity;
      const delay = (2 * hk) / C_LIGHT; // user to satellite to ground station, both directly below: lower bound
      stats.set("T", g.T < 7200 ? fmt(g.T / 60, 3) + " min" : fmt(g.T / 3600, 3) + " h");
      stats.set("v", fmt(g.v, 3) + " km/s");
      stats.set("f", fmt(100 * g.f, 3) + "%");
      stats.set("n", isFinite(n) ? fmt(n, 3) : "-");
      stats.set("lat", delay < 0.1 ? fmt(delay * 1000, 2) + " ms" : fmt(delay, 2) + " s");
      let txt = "At " + QM.fixed(hk) + " km a satellite covers <b>" + fmt(100 * g.f, 3) + "%</b> of Earth" + (elev.value ? " for users who need it at least " + elev.value + "° above the horizon" : " down to the horizon") + ", so about <b>" + fmt(n, 3) + "</b> non-overlapping footprints would tile the globe. ";
      if (hk <= 2000) {
        txt += "The data sheet's 10,000 CubeSats are about " + fmt(10000 / n, 2) + " times that: the rest reflects capacity (users and bandwidth per footprint), overlap and service quality, the performance assumptions Task 1 asks you to state.";
        verdict.className = "verdict";
      } else if (Math.abs(hk - 35786) < 500) {
        const maxLat = (g.lam * 180) / Math.PI;
        txt += "The data sheet's 30 GEO satellites are about " + fmt(30 / n, 2) + " times that, and all of them sit above the equator: they cannot serve latitudes beyond about <b>" + fmt(maxLat, 3) + "°</b> at this elevation angle, whatever their number.";
        verdict.className = "verdict warn";
      } else {
        txt += "Between LEO and GEO (MEO, used by navigation systems) a satellite sees a lot more than in LEO but the signal travels farther than in LEO.";
        verdict.className = "verdict";
      }
      verdict.innerHTML = txt + " <span class='cs-small'>Background orbital mechanics, not course data.</span>";
      draw();
    }
    preset.onchange = () => { alt.set(P[preset.value]); update(); };
    alt.onchange = update;
    elev.onchange = update;
    update();
  }

  /* --- 2. Bill of materials (topic 06): the data sheet's mass distribution times the satellite mass. --- */
  function labBom(el) {
    const { controls, view } = QM.lab(el, {
      title: "Bill of materials: the data sheet's recipe for any satellite mass",
      hint: "Choose a satellite or a mass. The material shares are the same for both types (data sheet: the materials scale with the satellite dimensions).",
    });
    const pre = QM.seg(controls, { label: "Satellite", value: "cube", options: [["cube", "CubeSat, 4 kg"], ["geo", "GEO, 6,600 kg"], ["custom", "Other mass"]] });
    const LO = 1, HI = 10000;
    const toM = (v) => LO * Math.pow(HI / LO, v / 1000);
    const fromM = (m) => (1000 * Math.log(m / LO)) / Math.log(HI / LO);
    const roundM = (m) => (m < 10 ? Math.round(m * 10) / 10 : m < 1000 ? Math.round(m) : Math.round(m / 10) * 10);
    const mass = QM.slider(controls, { label: "Launch mass", min: 0, max: 1000, step: 0.01, value: fromM(4), map: (v) => roundM(toM(v)), unmap: fromM, fmt: (v) => QM.fixed(v, v < 10 ? 1 : 0) + " kg" });
    const viewSel = QM.seg(controls, { label: "Show", value: "mat", options: [["mat", "By material"], ["comp", "By component"]] });
    const xe = QM.toggle(controls, { label: "Xenon used up before end of life", value: false });
    const stats = QM.stats(view, [{ key: "rare", label: "Au, Ag, Ga, Ge" }, { key: "al", label: "Aluminium" }, { key: "xe", label: "Xenon" }, { key: "evap", label: "Evaporates if it re-enters" }]);
    const canvas = h("canvas", { class: "chart" });
    const tbl = h("div");
    const verdict = h("div", { class: "verdict" });
    view.append(canvas, tbl, verdict);
    const draw = QM.bars(canvas, () => {
      const M = mass.value;
      if (viewSel.value === "mat") {
        return { bars: MAT.map((m) => ({ label: m.key === "M" ? "Margin" : m.key, value: M * SHARE[m.key], color: m.color })), y: { min: 0, label: "kg per satellite", fmt: (v) => fmt(v, 3, { plain: true }) } };
      }
      return {
        bars: COMP.map((c) => ({ label: c.name, parts: MAT.filter((m) => c.mats[m.key]).map((m) => ({ value: M * c.w * c.mats[m.key], color: m.color, label: m.name })) })),
        y: { min: 0, label: "kg per satellite", fmt: (v) => fmt(v, 3, { plain: true }) }, legend: false,
      };
    });
    function update() {
      const M = mass.value;
      const rare = SHARE.Au + SHARE.Ag + SHARE.Ga + SHARE.Ge;
      const reMass = xe.value ? M * (1 - SHARE.Xe) : M;
      stats.set("rare", kg(M * rare) + " (" + QM.pct(rare, 2) + ")");
      stats.set("al", kg(M * SHARE.Al));
      stats.set("xe", kg(M * SHARE.Xe));
      stats.set("evap", kg(DS.evaporated * reMass));
      tbl.innerHTML = "";
      if (viewSel.value === "mat") {
        tbl.append(table("cs-lab-table", [{ t: "Material" }, { t: "Share", num: true }, { t: "Mass", num: true }],
          MAT.map((m) => ({ cells: [m.name, QM.pct(SHARE[m.key], 2), kg(M * SHARE[m.key])] })).concat([{ cls: "total", cells: ["Total", "100%", kg(M)] }])));
      } else {
        tbl.append(table("cs-lab-table", [{ t: "Component" }, { t: "Share", num: true }, { t: "Mass", num: true }, { t: "Of which" }],
          COMP.map((c) => ({ cells: [c.name, QM.pct(c.w, 0), kg(M * c.w), Object.keys(c.mats).map((k) => (k === "M" ? "free parameter" : MAT.find((m) => m.key === k).name.toLowerCase() + " " + kg(M * c.w * c.mats[k]))).join(", ")] }))));
      }
      verdict.className = "verdict";
      verdict.innerHTML = "A " + kg(M) + " satellite contains <b>" + kg(M * SHARE.Au) + " of gold</b>, " + kg(M * SHARE.Ga) + " of gallium, " + kg(M * SHARE.Ge) + " of germanium and " + kg(M * SHARE.Xe) + " of xenon propellant. " +
        (pre.value === "geo" ? "In the model a GEO satellite goes to a graveyard orbit and does not re-enter, so none of it evaporates; it stays in orbit as an inactive object. " : "If it re-enters, the data sheet counts 80% of its re-entry mass, " + kg(DS.evaporated * reMass) + (xe.value ? " (launch mass minus the xenon used for station keeping)" : " (assuming it re-enters with its launch mass)") + ", as evaporated and emitting. ") +
        "Multiply by the satellites built over your service period, replacements included, to get the constellation's material inventory.";
      draw();
    }
    pre.onchange = () => { if (pre.value === "cube") mass.set(4); else if (pre.value === "geo") mass.set(6600); update(); };
    mass.onchange = () => { pre.set(mass.value === 4 ? "cube" : mass.value === 6600 ? "geo" : "custom", true); update(); };
    viewSel.onchange = update;
    xe.onchange = update;
    update();
  }

  /* --- 3. Functional unit comparison (topic 04). Costs and masses from the data sheet; the GEO capacity
         is the student's assumption (default: implied by the data sheet's equal-coverage sizes, 10,000 / 30). --- */
  function labFu(el) {
    const { controls, view } = QM.lab(el, {
      title: "Which system looks better depends on what you divide by",
      hint: "The two constellations as sized in the data sheet (10,000 CubeSats, 30 GEO satellites), with whole generations of replacements and the midpoint LEO launch price. The capacity of one GEO satellite, in CubeSat-equivalents, is your assumption.",
    });
    const metric = QM.seg(controls, { label: "Quantity compared", value: "cost", options: [["cost", "Life cycle cost"], ["mass", "Mass launched"], ["launches", "Launches"]] });
    const dur = QM.slider(controls, { label: "Service period", min: 5, max: 30, step: 1, value: 15, fmt: (v) => v + " years" });
    const cap = QM.slider(controls, { label: "Capacity of one GEO satellite (CubeSat-equivalents)", min: 10, max: 1000, step: 1, value: 333, fmt: (v) => QM.fixed(v) });
    const life = QM.slider(controls, { label: "CubeSat lifetime", min: 2, max: 10, step: 1, value: 5, fmt: (v) => v + " years" });
    const canvas = h("canvas", { class: "chart short" });
    const tbl = h("div");
    const verdict = h("div", { class: "verdict" });
    view.append(tbl, canvas, verdict);
    let rows = [];
    function sys(base, D, L) {
      const s = Object.assign({}, base, { life: L || base.life, price: base.launch || DS.cube.launchMid });
      const r = lccModel(s, D, false);
      const launches = r.G * Math.ceil(s.N / s.perLaunch);
      const q = metric.value === "cost" ? r.total : metric.value === "mass" ? r.built * s.mass : launches;
      return { s, r, q };
    }
    const draw = QM.bars(canvas, () => ({
      bars: rows.map((x) => ({ label: x.short, value: Math.log10(x.g / x.c), color: x.g > x.c ? "hi" : "tech" })),
      y: { label: "GEO ÷ CubeSat (log)", fmt: (v) => fmt(Math.pow(10, v), 2, { plain: true }) + "×" },
      marks: [{ y: 0, label: "equal", color: "muted" }],
    }));
    function update() {
      const D = dur.value;
      const C = sys(DS.cube, D, life.value), G = sys(DS.geo, D);
      const capC = DS.cube.N * 1, capG = DS.geo.N * cap.value;
      const unit = metric.value === "cost" ? eur : metric.value === "mass" ? kg : (x) => fmt(x, 3);
      rows = [
        { name: "One satellite built", short: "per satellite", c: C.q / C.r.built, g: G.q / G.r.built },
        { name: "One active satellite-year", short: "per sat-year", c: C.q / (DS.cube.N * D), g: G.q / (DS.geo.N * D) },
        { name: "One year of the constellation (full coverage, as sized in the data sheet)", short: "per constellation-year", c: C.q / D, g: G.q / D },
        { name: "One capacity-year (your capacity assumption)", short: "per capacity-year", c: C.q / (capC * D), g: G.q / (capG * D) },
      ];
      tbl.innerHTML = "";
      tbl.append(table("cs-lab-table", [{ t: "Divided by" }, { t: "CubeSat", num: true }, { t: "GEO", num: true }, { t: "GEO ÷ CubeSat", num: true }, { t: "Lower" }],
        rows.map((x) => ({ cells: [x.name, unit(x.c), unit(x.g), fmt(x.g / x.c, 3) + "×", x.g < x.c ? pill("GEO", "info") : x.g > x.c ? pill("CubeSat", "info") : pill("equal", "mute")] }))));
      const sw = (G.q * capC) / (C.q * DS.geo.N); // GEO capacity at which the per-capacity-year values are equal
      const flips = rows.some((x) => x.g < x.c) && rows.some((x) => x.g > x.c);
      verdict.className = "verdict " + (flips ? "warn" : "");
      verdict.innerHTML = (flips ? "<b>The ranking flips</b> between the rows: " : "<b>Same ranking in every row here</b>, but the size of the gap changes: ") +
        "per satellite the ratio is " + fmt(rows[0].g / rows[0].c, 3) + "×, per constellation-year " + fmt(rows[2].g / rows[2].c, 3) + "×. Per capacity-year the two are equal when one GEO satellite delivers <b>" + fmt(sw, 3) + "</b> CubeSat-equivalents of service (you assumed " + QM.fixed(cap.value) + "). " +
        "Only the rows that describe the service (the last two) are candidates for a functional unit, and the last one depends on a performance assumption you must justify.";
      draw();
    }
    metric.onchange = update; dur.onchange = update; cap.onchange = update; life.onchange = update;
    update();
  }

  /* --- 4. Launches and re-entry (topic 07): reference flows from the data sheet; no database emission factors.
         An emission factor can be typed in by the student (from their own process data). --- */
  function labLaunch(el) {
    const { controls, view } = QM.lab(el, {
      title: "Launches, mass to orbit and re-entry over the service period",
      hint: "Reference flows only: launches, kilograms launched, mass that re-enters or goes to the graveyard orbit. To see emissions, type in a factor from the process you selected in the course's Excel (per launch or per kg launched).",
    });
    const g0 = QM.group(controls, "Service and allocation");
    const dur = QM.slider(g0, { label: "Service period", min: 1, max: 30, step: 1, value: 15, fmt: (v) => v + " years" });
    const basis = QM.seg(g0, { label: "Launch emissions scale with", value: "launch", options: [["launch", "Number of launches"], ["kg", "Kilograms launched"]] });
    const ef = QM.textInput(g0, { label: "Your emission factor (kg CO2-eq per launch, or per kg launched)", placeholder: "from your process data" });
    const xe = QM.toggle(g0, { label: "Xenon used up before re-entry", value: false });
    const g1 = QM.group(controls, "CubeSat constellation (LEO)");
    const cN = QM.slider(g1, { label: "Active satellites", min: 500, max: 20000, step: 500, value: DS.cube.N, fmt: (v) => QM.fixed(v) });
    const cK = QM.slider(g1, { label: "Satellites per launch", min: 10, max: 200, step: 10, value: DS.cube.perLaunch, fmt: (v) => v });
    const cL = QM.slider(g1, { label: "Lifetime", min: 1, max: 10, step: 1, value: DS.cube.life, fmt: (v) => v + " years" });
    const g2 = QM.group(controls, "GEO constellation (one satellite per launch)");
    const gN = QM.slider(g2, { label: "Active satellites", min: 3, max: 60, step: 1, value: DS.geo.N, fmt: (v) => v });
    const gL = QM.slider(g2, { label: "Lifetime", min: 5, max: 25, step: 1, value: DS.geo.life, fmt: (v) => v + " years" });
    const stats = QM.stats(view, [{ key: "lc", label: "CubeSat launches" }, { key: "lg", label: "GEO launches" }, { key: "mc", label: "CubeSat mass launched" }, { key: "mg", label: "GEO mass launched" }]);
    const canvas = h("canvas", { class: "chart short" });
    const tbl = h("div");
    const verdict = h("div", { class: "verdict" });
    view.append(canvas, tbl, verdict);
    function flows(N, k, L, m, D) {
      const G = Math.ceil(D / L - 1e-9);
      const perGen = Math.ceil(N / k);
      const steps = [];
      for (let g = 0; g < G; g++) steps.push(g * L);
      const retired = N * Math.floor(D / L + 1e-9); // satellites whose lifetime ends within the period
      return { G, perGen, launches: G * perGen, built: N * G, massLaunched: N * G * m, retired, flying: N, steps };
    }
    let fc = flows(cN.value, cK.value, cL.value, DS.cube.mass, dur.value);
    let fg = flows(gN.value, 1, gL.value, DS.geo.mass, dur.value);
    const draw = QM.plot(canvas, () => {
      const D = dur.value;
      const cum = (f) => { const pts = [[0, 0]]; let n = 0; f.steps.forEach((t) => { n += f.perGen; pts.push([t, n]); }); pts.push([D, n]); return pts; };
      return {
        x: { min: 0, max: D, label: "Year of service" },
        y: { min: 0, label: "Cumulative launches" },
        series: [{ points: cum(fc), color: "tech", label: "CubeSat", step: true }, { points: cum(fg), color: "hi", label: "GEO", step: true }],
        legend: true,
      };
    });
    function update() {
      const D = dur.value;
      fc = flows(cN.value, cK.value, cL.value, DS.cube.mass, D);
      fg = flows(gN.value, 1, gL.value, DS.geo.mass, D);
      const reMassC = DS.cube.mass * (xe.value ? 1 - SHARE.Xe : 1);
      stats.set("lc", QM.fixed(fc.launches));
      stats.set("lg", QM.fixed(fg.launches));
      stats.set("mc", kg(fc.massLaunched));
      stats.set("mg", kg(fg.massLaunched));
      const raw = String(ef.value).trim();
      const e = raw === "" ? null : parseFloat(raw.replace(/[, _]/g, ""));
      const eOk = e == null || (isFinite(e) && e >= 0);
      ef.bad(!eOk);
      const qC = basis.value === "launch" ? fc.launches : fc.massLaunched;
      const qG = basis.value === "launch" ? fg.launches : fg.massLaunched;
      const em = (q) => (e != null && eOk ? kg(q * e) + " CO2-eq" : "enter a factor");
      tbl.innerHTML = "";
      tbl.append(table("cs-lab-table", [{ t: "Over " + D + " years" }, { t: "CubeSat", num: true }, { t: "GEO", num: true }], [
        { cells: ["Generations launched", QM.fixed(fc.G), QM.fixed(fg.G)] },
        { cells: ["Satellites built and launched", QM.fixed(fc.built), QM.fixed(fg.built)] },
        { cells: ["Launches", QM.fixed(fc.launches), QM.fixed(fg.launches)] },
        { cells: ["Mass launched", kg(fc.massLaunched), kg(fg.massLaunched)] },
        { cells: ["Satellites retired within the period", QM.fixed(fc.retired), QM.fixed(fg.retired)] },
        { cells: ["Mass evaporated at re-entry (80%)", kg(DS.evaporated * reMassC * fc.retired), "0 kg (no re-entry)"] },
        { cells: ["Mass left in the graveyard orbit", "0 kg", kg(DS.geo.mass * fg.retired) + " (minus propellant used)"] },
        { cls: "total", cells: ["Launch stage with your factor (" + (basis.value === "launch" ? "per launch" : "per kg") + ")", em(qC), em(qG)] },
      ]));
      const rL = fc.launches / fg.launches, rM = fc.massLaunched / fg.massLaunched;
      verdict.className = "verdict " + ((rL - 1) * (rM - 1) < 0 ? "warn" : "");
      verdict.innerHTML = "The CubeSat system needs <b>" + fmt(rL, 3) + "×</b> as many launches as the GEO system, but launches <b>" + fmt(rM, 3) + "×</b> the mass. " +
        ((rL - 1) * (rM - 1) < 0 ? "The two bases rank the systems in opposite directions, so the allocation basis (and the fact that a kilogram to GEO needs a bigger rocket than a kilogram to LEO) must be justified. " : "Both bases rank the systems the same way here; the size of the gap still depends on the basis. ") +
        "Remember the replacement cycle: the launch steps in the chart repeat every lifetime." + (e != null && !eOk ? " <b>The factor must be a non-negative number.</b>" : "");
      draw();
    }
    [dur, cN, cK, cL, gN, gL].forEach((c) => (c.onchange = update));
    basis.onchange = update; ef.onchange = update; xe.onchange = update;
    update();
  }

  /* --- 5. Space footprint calculator (topic 08): data sheet formulas, or the paper's worked-example scaling. --- */
  function labSf(el) {
    const { controls, view } = QM.lab(el, {
      title: "Space footprint calculator: SF = N × A / (T × O)",
      hint: "Start from a preset, then move one parameter at a time. N is for the whole orbital regime; to see what a constellation adds, raise the active satellites by its size and compare. The paper gives no object counts for GEO: choose and source your own.",
    });
    el.classList.add("wide");
    const top = h("div", { class: "cs-grid2" });
    controls.append(top);
    const left = h("div"), right = h("div");
    top.append(left, right);
    const preset = QM.seg(left, { label: "Preset", value: "dsleo", options: [["dsleo", "Data sheet, LEO"], ["dsgeo", "Data sheet, GEO"], ["paper", "Paper's LEO example"]] });
    const formula = QM.seg(left, { label: "Formulas for T and O", value: "ds", options: [["ds", "Data sheet: log<sub>10</sub>(1+ασμ), 1+βγδ"], ["paper", "Paper's example: ln(1+9x)"]] });
    const gN = QM.group(left, "Population N");
    const nA = QM.slider(gN, { label: "Active satellites", min: 0, max: 50000, step: 500, value: PAPER.Nact, fmt: (v) => QM.fixed(v) });
    const nI = QM.slider(gN, { label: "Inactive spacecraft", min: 0, max: 50000, step: 500, value: PAPER.Ninact, fmt: (v) => QM.fixed(v) });
    const nD = QM.slider(gN, { label: "Debris ≥ 10 cm", min: 0, max: 200000, step: 1000, value: PAPER.Ndeb, fmt: (v) => QM.fixed(v) });
    const gA = QM.group(left, "Environmental influence A");
    const amode = QM.seg(gA, { value: "leo", options: [["leo", "LEO: 1/(1+D)"], ["geo", "GEO: 1+G+S"], ["direct", "Set A"]] });
    const sD = QM.slider(gA, { label: "Drag coefficient D (normalised)", min: 0, max: 1, step: 0.05, value: 1, fmt: (v) => QM.fixed(v, 2) });
    const sG = QM.slider(gA, { label: "Gravitational perturbations G", min: 0, max: 1, step: 0.05, value: 0.5, fmt: (v) => QM.fixed(v, 2) });
    const sS = QM.slider(gA, { label: "Solar radiation pressure S", min: 0, max: 1, step: 0.05, value: 0.5, fmt: (v) => QM.fixed(v, 2) });
    const sA = QM.slider(gA, { label: "A", min: 0, max: 3, step: 0.1, value: 1.8, fmt: (v) => QM.fixed(v, 1) });
    const gT = QM.group(right, "Technology factor T");
    const al = QM.slider(gT, { label: "α, adoption rate of mitigation", min: 0, max: 1, step: 0.05, value: 0.7, fmt: (v) => QM.fixed(v, 2) });
    const si = QM.slider(gT, { label: "σ, success rate", min: 0, max: 1, step: 0.05, value: 0.9, fmt: (v) => QM.fixed(v, 2) });
    const mu = QM.slider(gT, { label: "μ, effectiveness of debris removal", min: 0, max: 10, step: 0.5, value: 1, fmt: (v) => QM.fixed(v, 1) });
    const gO = QM.group(right, "Operational efficiency O");
    const be = QM.slider(gO, { label: "β, implementation rate", min: 0, max: 1, step: 0.05, value: 0.9, fmt: (v) => QM.fixed(v, 2) });
    const ga = QM.slider(gO, { label: "γ, operational effectiveness", min: 0, max: 1, step: 0.05, value: 0.7, fmt: (v) => QM.fixed(v, 2) });
    const de = QM.slider(gO, { label: "δ, tracking data reliability", min: 0, max: 1, step: 0.05, value: 0.95, fmt: (v) => QM.fixed(v, 2) });
    const stats = QM.stats(view, [{ key: "N", label: "N" }, { key: "A", label: "A" }, { key: "T", label: "T" }, { key: "O", label: "O" }, { key: "SF", label: "Space footprint" }]);
    const canvas = h("canvas", { class: "chart short" });
    const cap = h("p", { class: "cs-small", text: "Change in SF when each input is raised by 10% (the others fixed)." });
    const verdict = h("div", { class: "verdict" });
    view.append(cap, canvas, verdict);
    const params = () => ({ Nact: nA.value, Ninact: nI.value, Ndeb: nD.value, amode: amode.value, D: sD.value, G: sG.value, S: sS.value, A: sA.value, alpha: al.value, sigma: si.value, mu: mu.value, beta: be.value, gamma: ga.value, delta: de.value, formula: formula.value });
    let sens = [];
    const draw = QM.bars(canvas, () => ({
      bars: sens.map((s) => ({ label: s.label, value: s.pct, color: s.pct > 0 ? "bad" : "ok" })),
      y: { label: "% change in SF", fmt: (v) => (v > 0 ? "+" : "") + fmt(v, 2, { plain: true }) + "%" },
    }));
    function update() {
      show(sD, amode.value === "leo"); show(sG, amode.value === "geo"); show(sS, amode.value === "geo"); show(sA, amode.value === "direct");
      const p = params(), r = sfParts(p);
      stats.set("N", QM.fixed(r.N));
      stats.set("A", fmt(r.A, 3));
      stats.set("T", fmt(r.T, 3));
      stats.set("O", fmt(r.O, 3));
      stats.set("SF", isFinite(r.SF) ? QM.fixed(r.SF) : "∞", isFinite(r.SF) ? "" : "bad");
      const bump = (mod) => { const q = Object.assign({}, p); mod(q); const s = sfParts(q).SF; return isFinite(s) && isFinite(r.SF) && r.SF > 0 ? 100 * (s / r.SF - 1) : 0; };
      sens = [
        { label: "N", pct: bump((q) => { q.Nact *= 1.1; q.Ninact *= 1.1; q.Ndeb *= 1.1; }) },
        { label: "A", pct: bump((q) => { q.amode = "direct"; q.A = r.A * 1.1; }) },
        { label: "α", pct: bump((q) => { q.alpha *= 1.1; }) },
        { label: "σ", pct: bump((q) => { q.sigma *= 1.1; }) },
        { label: "μ", pct: bump((q) => { q.mu *= 1.1; }) },
        { label: "β", pct: bump((q) => { q.beta *= 1.1; }) },
        { label: "γ", pct: bump((q) => { q.gamma *= 1.1; }) },
        { label: "δ", pct: bump((q) => { q.delta *= 1.1; }) },
      ];
      let txt;
      if (!isFinite(r.SF)) {
        verdict.className = "verdict bad";
        txt = "<b>SF is infinite</b>: with " + (r.T <= 0 ? "T = 0 (no debris mitigation at all)" : "O = 0") + " the formula divides by zero. The paper says T = 0 \"indicates the absence of any mitigation, contributing to a higher SF\"; mathematically it makes SF unbounded, so keep α, σ and μ above zero and say why.";
      } else {
        verdict.className = "verdict " + (r.T < 0.05 ? "warn" : "");
        txt = "SF = " + QM.fixed(r.N) + " × " + fmt(r.A, 3) + " / (" + fmt(r.T, 3) + " × " + fmt(r.O, 3) + ") ≈ <b>" + QM.fixed(r.SF) + "</b>. ";
        if (formula.value === "ds") txt += "With the data sheet's forms O lies between 1 and 2, so operations can at most halve SF, while T runs from 0 to about 1.04" + (r.T < 0.05 ? ": <b>T is close to zero here, and SF explodes</b>." : ": the technology factor moves SF far more.");
        else {
          const tRaw = p.alpha * p.sigma * p.mu;
          txt += "Paper's scaling: T = ln(1 + 9 × " + fmt(tRaw, 3) + ") = " + fmt(r.T, 4) + ". " + (Math.abs(tRaw - 0.63) < 1e-9 ? "The paper prints T = 1.797 for these inputs and SF ≈ 21,309; the formula gives 1.898. " : "") + "Both T and O saturate at ln 10 ≈ 2.303.";
        }
      }
      verdict.innerHTML = txt + " Compare SF values only within one formula version and one choice of N.";
      draw();
    }
    function applyPreset() {
      const v = preset.value;
      if (v === "paper") {
        formula.set("paper", true); amode.set("direct", true); sA.set(PAPER.A);
        nA.set(PAPER.Nact); nI.set(PAPER.Ninact); nD.set(PAPER.Ndeb);
        al.set(0.7); si.set(0.9); mu.set(1); be.set(0.6); ga.set(1); de.set(1);
      } else {
        formula.set("ds", true);
        al.set(0.7); si.set(0.9); mu.set(1); be.set(0.9); ga.set(0.7); de.set(0.95);
        if (v === "dsleo") { amode.set("leo", true); sD.set(1); nA.set(PAPER.Nact); nI.set(PAPER.Ninact); nD.set(PAPER.Ndeb); }
        else { amode.set("geo", true); sG.set(0.5); sS.set(0.5); }
      }
      update();
    }
    preset.onchange = applyPreset;
    [formula, amode, nA, nI, nD, sD, sG, sS, sA, al, si, mu, be, ga, de].forEach((c) => (c.onchange = update));
    update();
  }

  /* --- 6. Space footprint over time (topic 09): the paper's large-constellation scenario (Fig. 3). --- */
  function labSfTime(el) {
    const { controls, view } = QM.lab(el, {
      title: "Large-constellation scenario: SF from 2025 to 2045",
      hint: "The paper's Fig. 3: N grows from 39,500 in 2025, A is constant, and T and O either stay at the baseline (1.797, 1.856), fall to a fraction of it, or improve linearly to a target by 2045. The defaults reproduce the figure.",
    });
    const rate = QM.slider(controls, { label: "Growth of N", min: 0, max: 15, step: 0.5, value: 8, fmt: (v) => v + "% per year" });
    const model = QM.seg(controls, { label: "Growth model", value: "cont", options: [["cont", "Continuous (as Fig. 3)"], ["annual", "Annual compounding (as the text)"]] });
    const A = QM.slider(controls, { label: "Environmental influence A", min: 0.5, max: 3, step: 0.1, value: PAPER.A, fmt: (v) => QM.fixed(v, 1) });
    const fail = QM.slider(controls, { label: "Insufficient mitigation: T and O times", min: 0.25, max: 1, step: 0.05, value: 0.5, fmt: (v) => QM.fixed(v, 2) });
    const target = QM.slider(controls, { label: "Enhanced mitigation: T and O in 2045", min: 1.9, max: 3, step: 0.001, value: 2.303, fmt: (v) => QM.fixed(v, 3) });
    const stats = QM.stats(view, [{ key: "N", label: "N in 2045" }, { key: "fail", label: "SF 2045, insufficient" }, { key: "base", label: "SF 2045, baseline T, O" }, { key: "enh", label: "SF 2045, enhanced" }]);
    const canvas = h("canvas", { class: "chart tall" });
    const verdict = h("div", { class: "verdict" });
    view.append(canvas, verdict);
    const N0 = PAPER.Nact + PAPER.Ninact + PAPER.Ndeb; // 39,500 (paper, Eq. 12)
    const Nof = (t) => N0 * (model.value === "cont" ? Math.exp((rate.value / 100) * t) : Math.pow(1 + rate.value / 100, t));
    const sf = (t, kind) => {
      let T = PAPER.T, O = PAPER.O;
      if (kind === "fail") { T *= fail.value; O *= fail.value; }
      if (kind === "enh") { T += ((target.value - PAPER.T) * t) / 20; O += ((target.value - PAPER.O) * t) / 20; }
      return (Nof(t) * A.value) / (T * O);
    };
    const series = (kind) => { const pts = []; for (let t = 0; t <= 20; t++) pts.push([2025 + t, sf(t, kind)]); return pts; };
    const draw = QM.plot(canvas, () => ({
      x: { min: 2025, max: 2045, label: "Year", fmt: (v) => String(Math.round(v)) },
      y: { min: 0, label: "Space footprint", fmt: (v) => fmt(v, 3, { plain: true }) },
      series: [
        { points: series("fail"), color: "bad", label: "Insufficient mitigation" },
        { points: series("base"), color: "muted", dash: true, label: "Baseline T, O" },
        { points: series("enh"), color: "ok", label: "Enhanced mitigation" },
      ],
      dots: [{ x: 2045, y: sf(20, "fail"), color: "bad" }, { x: 2045, y: sf(20, "enh"), color: "ok" }],
      legend: true,
    }));
    function update() {
      stats.set("N", QM.fixed(Nof(20)));
      stats.set("fail", QM.fixed(sf(20, "fail")), "bad");
      stats.set("base", QM.fixed(sf(20, "base")));
      stats.set("enh", QM.fixed(sf(20, "enh")), "good");
      const isDefault = rate.value === 8 && model.value === "cont" && Math.abs(A.value - 1.8) < 1e-9 && fail.value === 0.5 && Math.abs(target.value - 2.303) < 0.002;
      verdict.className = "verdict " + (isDefault ? "good" : "");
      verdict.innerHTML = "Insufficient mitigation: " + QM.fixed(sf(0, "fail")) + " in 2025 to <b>" + QM.fixed(sf(20, "fail")) + "</b> in 2045 (" + fmt(sf(20, "fail") / sf(0, "fail"), 3) + "×). Enhanced mitigation: " + QM.fixed(sf(0, "enh")) + " to <b>" + QM.fixed(sf(20, "enh")) + "</b> (" + QM.fixed(sf(15, "enh")) + " in 2040). " +
        (isDefault ? "These are Fig. 3's curves (85,237 to 422,183 and 21,309 to 66,421; the small differences come from the paper's unrounded T and O). The text's \"roughly 49,500 by 2045\" is the figure's 2040 value. " : "") +
        "Halving T and O quadruples SF at every point; exponential growth of N then multiplies whatever gap mitigation leaves.";
      draw();
    }
    [rate, model, A, fail, target].forEach((c) => (c.onchange = update));
    update();
  }

  /* --- 7. The LCC template's model (topic 10). Defaults: the template's provided costs (Inputs B15:C18), the data
         sheet's masses, satellite numbers and GEO launch price, the LEO midpoint (Instructions A7). The project
         duration is empty in the template (Inputs B6); 15 years is an illustrative default. --- */
  function labLcc(el) {
    const { controls, view } = QM.lab(el, {
      title: "The LCC template's model, with discounting",
      hint: "Inputs as on the template's Inputs sheet; the table follows LCC_Model. Discounting is not in the template: with a rate above zero, costs are timed as described below the chart. The duration has no default in the template; 15 years is illustrative.",
    });
    el.classList.add("wide");
    const top = h("div", { class: "cs-grid2" });
    controls.append(top);
    const left = h("div"), right = h("div");
    top.append(left, right);
    const gP = QM.group(left, "Project (Inputs B6)");
    const dur = QM.slider(gP, { label: "Project duration", min: 1, max: 40, step: 1, value: 15, fmt: (v) => v + " years" });
    const disc = QM.slider(gP, { label: "Discount rate (week 6, not in the template)", min: 0, max: 10, step: 0.5, value: 0, fmt: (v) => QM.fixed(v, 1) + "%" });
    const gen = QM.seg(gP, { label: "Generations", value: "ceil", options: [["ceil", "Whole generations (round up)"], ["frac", "Pro rata"]] });
    const gC = QM.group(left, "CubeSat constellation (column B)");
    const cN = QM.slider(gC, { label: "Active satellites (B9)", min: 100, max: 20000, step: 100, value: DS.cube.N, fmt: (v) => QM.fixed(v) });
    const cM = QM.slider(gC, { label: "Mass per satellite (B10)", min: 1, max: 12, step: 0.5, value: DS.cube.mass, fmt: (v) => QM.fixed(v, 1) + " kg" });
    const cP = QM.slider(gC, { label: "Launch cost per kg (B11, 4,250 to 12,750)", min: DS.cube.launchMin, max: DS.cube.launchMax, step: 250, value: DS.cube.launchMid, fmt: (v) => "€" + QM.fixed(v) });
    const cL = QM.slider(gC, { label: "Operational lifetime (B17)", min: 1, max: 10, step: 1, value: DS.cube.life, fmt: (v) => v + " years" });
    const cBox = h("div", { class: "cs-inputs" });
    gC.append(cBox);
    const cMan = QM.textInput(cBox, { label: "Manufacturing € (B15)", value: String(DS.cube.man) });
    const cOp = QM.textInput(cBox, { label: "Operations € per year (B16)", value: String(DS.cube.op) });
    const cEol = QM.textInput(cBox, { label: "End of life € (B18)", value: String(DS.cube.eol) });
    const gG = QM.group(right, "GEO telecom constellation (column C)");
    const gN = QM.slider(gG, { label: "Active satellites (C9)", min: 1, max: 100, step: 1, value: DS.geo.N, fmt: (v) => v });
    const gM = QM.slider(gG, { label: "Mass per satellite (C10)", min: 1000, max: 10000, step: 100, value: DS.geo.mass, fmt: (v) => QM.fixed(v) + " kg" });
    const gL = QM.slider(gG, { label: "Operational lifetime (C17)", min: 5, max: 25, step: 1, value: DS.geo.life, fmt: (v) => v + " years" });
    const gBox = h("div", { class: "cs-inputs" });
    gG.append(gBox);
    const gP2 = QM.textInput(gBox, { label: "Launch cost € per kg (C11)", value: String(DS.geo.launch) });
    const gMan = QM.textInput(gBox, { label: "Manufacturing € (C15)", value: String(DS.geo.man) });
    const gOp = QM.textInput(gBox, { label: "Operations € per year (C16)", value: String(DS.geo.op) });
    const gEol = QM.textInput(gBox, { label: "End of life € (C18)", value: String(DS.geo.eol) });
    const tbl = h("div");
    const split = h("div", { class: "split" });
    const c1 = h("canvas", { class: "chart" }), c2 = h("canvas", { class: "chart" });
    split.append(h("div", null, [h("div", { class: "panel-title", text: "Undiscounted LCC by category" }), c1]), h("div", null, [h("div", { class: "panel-title", text: "Cumulative (discounted) cost" }), c2]));
    const note = h("p", { class: "cs-small", text: "Timing used for the chart and the present value: manufacturing and launch of each generation at the start of its lifetime, operations at the end of every project year, end of life when the generation retires or at the end of the project, whichever is first. With a 0% rate the totals equal the template's." });
    const verdict = h("div", { class: "verdict" });
    view.append(tbl, split, note, verdict);
    let C, G, fc, fg, pc, pg;
    const CAT = [["man", "Manufacturing", "tech"], ["launch", "Launch", "hi"], ["op", "Operations", "formal"], ["eol", "End of life", "muted"]];
    const d1 = QM.bars(c1, () => ({
      bars: [["CubeSat", C], ["GEO", G]].map(([lab, r]) => ({ label: lab, parts: CAT.map(([k, name, col]) => ({ value: r[k] / 1e9, color: col, label: name })) })),
      y: { min: 0, label: "€ billion", fmt: (v) => fmt(v, 3, { plain: true }) }, legend: true,
    }));
    const d2 = QM.plot(c2, () => ({
      x: { min: 0, max: dur.value, label: "Year" },
      y: { min: 0, label: "€ billion", fmt: (v) => fmt(v, 3, { plain: true }) },
      series: [{ points: pc.cum.map(([t, v]) => [t, v / 1e9]), color: "tech", label: "CubeSat", step: true }, { points: pg.cum.map(([t, v]) => [t, v / 1e9]), color: "hi", label: "GEO", step: true }],
      legend: true,
    }));
    function update() {
      const D = dur.value, frac = gen.value === "frac", d = disc.value / 100;
      const sc = { N: cN.value, mass: cM.value, price: cP.value, life: cL.value, man: num(cMan, DS.cube.man), op: num(cOp, DS.cube.op), eol: num(cEol, DS.cube.eol) };
      const sg = { N: gN.value, mass: gM.value, price: num(gP2, DS.geo.launch), life: gL.value, man: num(gMan, DS.geo.man), op: num(gOp, DS.geo.op), eol: num(gEol, DS.geo.eol) };
      C = lccModel(sc, D, frac); G = lccModel(sg, D, frac);
      fc = cashFlows(sc, D, frac); fg = cashFlows(sg, D, frac);
      pc = presentValue(fc, d); pg = presentValue(fg, d);
      const g2 = (x) => QM.fixed(x, Number.isInteger(x) ? 0 : 2);
      const rows = [
        { cls: "sep", cells: ["Inputs (rows 4 to 11)", "", ""] },
        { cells: ["Project duration (years)", D, D] },
        { cells: ["Active satellites in constellation", QM.fixed(sc.N), QM.fixed(sg.N)] },
        { cells: ["Mass per satellite (kg)", QM.fixed(sc.mass, 1), QM.fixed(sg.mass)] },
        { cells: ["Launch cost (€/kg)", eur(sc.price), eur(sg.price)] },
        { cells: ["Manufacturing cost per satellite", eur(sc.man), eur(sg.man)] },
        { cells: ["Annual operating cost per satellite", eur(sc.op), eur(sg.op)] },
        { cells: ["Operational lifetime (years)", sc.life, sg.life] },
        { cells: ["End-of-life cost per satellite", eur(sc.eol), eur(sg.eol)] },
        { cls: "sep", cells: ["Model (rows 12 to 20)", "", ""] },
        { cells: ["Number of generations", g2(C.G), g2(G.G)] },
        { cells: ["Total satellites built", QM.fixed(C.built, frac ? 1 : 0), QM.fixed(G.built, frac ? 1 : 0)] },
        { cells: ["Launch cost per satellite", eur(C.launchPerSat), eur(G.launchPerSat)] },
        { cells: ["Total manufacturing cost", eur(C.man), eur(G.man)] },
        { cells: ["Total launch cost", eur(C.launch), eur(G.launch)] },
        { cells: ["Total operating cost", eur(C.op), eur(G.op)] },
        { cells: ["Total end-of-life cost", eur(C.eol), eur(G.eol)] },
        { cls: "total", cells: ["TOTAL LIFE CYCLE COST", eur(C.total), eur(G.total)] },
        { cells: ["Cost per active satellite-year", eur(C.perSatYear), eur(G.perSatYear)] },
      ];
      if (d > 0) {
        rows.push({ cls: "total", cells: ["Present value at " + QM.fixed(disc.value, 1) + "% (not in the template)", eur(pc.pv), eur(pg.pv)] });
        rows.push({ cells: ["Present value per active satellite-year", eur(pc.pv / (sc.N * D)), eur(pg.pv / (sg.N * D))] });
      }
      tbl.innerHTML = "";
      tbl.append(table("cs-lab-table", [{ t: "LCC_Model" }, { t: "CubeSat", num: true }, { t: "GEO telecom", num: true }], rows));
      const share = (r, k) => QM.pct(r[k] / r.total, 0);
      const partUsed = !frac && ((D / sc.life) % 1 > 1e-9 || (D / sg.life) % 1 > 1e-9);
      verdict.className = "verdict " + (partUsed ? "warn" : "");
      verdict.innerHTML = "Cost structure: CubeSat " + share(C, "man") + " manufacturing, " + share(C, "launch") + " launch, " + share(C, "op") + " operations, " + share(C, "eol") + " end of life; GEO " + share(G, "man") + ", " + share(G, "launch") + ", " + share(G, "op") + ", " + share(G, "eol") + ". " +
        (partUsed ? "<b>The duration is not a whole number of lifetimes</b>, so rounding up buys a generation that is only partly used within the project and raises the cost per satellite-year; compare with the pro rata convention. " : "The duration is a whole number of lifetimes (or pro rata is on), so the cost per active satellite-year equals one satellite's life cycle cost divided by its lifetime (Result CS.22). ") +
        (d > 0 ? "Discounting at " + QM.fixed(disc.value, 1) + "% lowers the CubeSat total to " + QM.pct(pc.pv / C.total, 0) + " and the GEO total to " + QM.pct(pg.pv / G.total, 0) + " of their undiscounted values: costs paid later count less. " : "") +
        "Remember: totals are for the constellations as you sized them, and the per-satellite-year metric is not yet your functional unit.";
      d1(); d2();
    }
    [dur, disc, gen, cN, cM, cP, cL, gN, gM, gL, cMan, cOp, cEol, gP2, gMan, gOp, gEol].forEach((c) => (c.onchange = update));
    update();
  }

  /* --- 8. Absolute sustainability check (topic 11). All defaults are illustrative round numbers, not course data;
         the course tool (week 7) supplies the real planetary boundary, population and GDP values. --- */
  function labAesa(el) {
    const { controls, view } = QM.lab(el, {
      title: "Economic allocation or grandfathering: is it good enough?",
      hint: "Every default here is an illustrative round number. Replace them with the boundary, GDP and footprint values of the course tool and with your own results per FU.",
    });
    const g0 = QM.group(controls, "Budget (illustrative)");
    const pb = QM.slider(g0, { label: "Budget per person, kg CO2-eq per year", min: 100, max: 3000, step: 50, value: 600, fmt: (v) => QM.fixed(v) });
    const gdp = QM.slider(g0, { label: "GDP per capita, € per year", min: 5000, max: 100000, step: 1000, value: 50000, fmt: (v) => "€" + QM.fixed(v) });
    const cap = QM.slider(g0, { label: "Today's footprint per person, kg CO2-eq per year", min: 1000, max: 20000, step: 500, value: 8000, fmt: (v) => QM.fixed(v) });
    const ref = QM.slider(g0, { label: "Reference scenario, kg CO2-eq per FU (grandfathering)", min: 0.5, max: 50, step: 0.5, value: 10, fmt: (v) => QM.fixed(v, 1) });
    const g1 = QM.group(controls, "System A (illustrative)");
    const aCF = QM.slider(g1, { label: "Carbon footprint, kg CO2-eq per FU", min: 0, max: 50, step: 0.5, value: 5, fmt: (v) => QM.fixed(v, 1) });
    const aL = QM.slider(g1, { label: "Life cycle cost, € per FU", min: 1, max: 200, step: 1, value: 20, fmt: (v) => "€" + v });
    const g2 = QM.group(controls, "System B (illustrative)");
    const bCF = QM.slider(g2, { label: "Carbon footprint, kg CO2-eq per FU", min: 0, max: 50, step: 0.5, value: 12, fmt: (v) => QM.fixed(v, 1) });
    const bL = QM.slider(g2, { label: "Life cycle cost, € per FU", min: 1, max: 200, step: 1, value: 30, fmt: (v) => "€" + v });
    const stats = QM.stats(view, [{ key: "R", label: "Reduction factor R" }, { key: "gf", label: "Boundary per FU, GF" }, { key: "ea", label: "Boundary per FU, EA (A / B)" }]);
    const canvas = h("canvas", { class: "chart short" });
    const tbl = h("div");
    const verdict = h("div", { class: "verdict" });
    view.append(canvas, tbl, verdict);
    let res = [];
    const draw = QM.bars(canvas, () => ({
      bars: res.map((r) => ({ label: r.label, value: r.x, color: r.x <= 1 ? "ok" : "bad" })),
      y: { min: 0, label: "Exceedance", fmt: (v) => fmt(v, 3, { plain: true }) },
      marks: [{ y: 1, label: "boundary", color: "ink" }],
    }));
    function update() {
      const R = cap.value / pb.value;
      const bGF = ref.value / R;
      const bEA = (l) => (l / gdp.value) * pb.value;
      res = [
        { label: "A, EA", x: aCF.value / bEA(aL.value) },
        { label: "A, GF", x: aCF.value / bGF },
        { label: "B, EA", x: bCF.value / bEA(bL.value) },
        { label: "B, GF", x: bCF.value / bGF },
      ];
      stats.set("R", fmt(R, 3));
      stats.set("gf", fmt(bGF, 3) + " kg");
      stats.set("ea", fmt(bEA(aL.value), 3) + " / " + fmt(bEA(bL.value), 3) + " kg");
      tbl.innerHTML = "";
      tbl.append(table("cs-lab-table", [{ t: "" }, { t: "System A", num: true }, { t: "System B", num: true }], [
        { cells: ["Carbon footprint per FU", fmt(aCF.value, 3) + " kg", fmt(bCF.value, 3) + " kg"] },
        { cells: ["Share of a person's spending per FU", QM.pct(aL.value / gdp.value, 3), QM.pct(bL.value / gdp.value, 3)] },
        { cells: ["Boundary per FU, economic allocation", fmt(bEA(aL.value), 3) + " kg", fmt(bEA(bL.value), 3) + " kg"] },
        { cells: ["Boundary per FU, grandfathering", fmt(bGF, 3) + " kg", fmt(bGF, 3) + " kg"] },
        { cls: "total", cells: ["Exceedance EA / GF", fmt(res[0].x, 3) + " / " + fmt(res[1].x, 3), fmt(res[2].x, 3) + " / " + fmt(res[3].x, 3)] },
      ]));
      const ok = res.filter((r) => r.x <= 1).map((r) => r.label);
      const better = aCF.value < bCF.value ? "A" : aCF.value > bCF.value ? "B" : null;
      verdict.className = "verdict " + (ok.length ? "good" : "bad");
      verdict.innerHTML = (ok.length ? "Within the boundary: <b>" + ok.join(", ") + "</b>. " : "<b>Neither system is absolutely sustainable</b> under either allocation with these values. ") +
        (better ? "System " + better + " has the lower footprint (the relative answer), " : "") + "while the absolute answer depends on the allocation principle: grandfathering gives both systems the same boundary, economic allocation gives the more expensive system a larger one. An exceedance of " + fmt(Math.max(...res.map((r) => r.x)), 3) + " means the footprint would have to shrink by that factor.";
      draw();
    }
    [pb, gdp, cap, ref, aCF, aL, bCF, bL].forEach((c) => (c.onchange = update));
    update();
  }

  /* =====================================================================
     Task checklist (review section): ticks are a per-browser convenience.
     ===================================================================== */
  function initChecklist() {
    const KEY = "qm-cs-satellites-checklist";
    const boxes = Array.from(document.querySelectorAll("[data-checklist] input[type=checkbox]"));
    if (!boxes.length) return;
    const state = QM.store.get(KEY, {});
    boxes.forEach((b) => {
      b.checked = !!state[b.id];
      b.addEventListener("change", () => { state[b.id] = b.checked; QM.store.set(KEY, state); });
    });
    document.querySelectorAll("[data-checklist-reset]").forEach((btn) => btn.addEventListener("click", () => {
      boxes.forEach((b) => { b.checked = false; state[b.id] = false; });
      QM.store.set(KEY, state);
    }));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initChecklist);
  else initChecklist();

  QM.boot("case-study-satellites", {
    orbit: labOrbit, bom: labBom, fu: labFu, launch: labLaunch,
    sf: labSf, "sf-time": labSfTime, lcc: labLcc, aesa: labAesa,
  }, QUIZ);
})();
