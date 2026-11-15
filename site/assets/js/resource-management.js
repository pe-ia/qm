/* Week 8, Resource management: the course data (exercise workbooks, slide constants, values read off
   Graedel et al. 2015), small models (logistic growth, the Schaefer yield-effort curve, economic yield,
   a commons game), the quiz bank and the ten labs of this page. */
(function () {
  "use strict";
  const h = QM.h;
  const fmt = QM.fmt;
  const esc = QM.esc;

  /* =====================================================================
     Data from the course material
     ===================================================================== */

  /* Exercise workbooks of the teaching session, sheet "... mesh - yield", columns A:C (year, catch in kg,
     effort in hauls). Small mesh: W08_TeachingSession_small_F2026.xlsx, rows 2 to 59 (58 years).
     Large mesh: W08_TeachingSession_large_F2026.xlsx, rows 2 to 61 (60 years). */
  const SMALL = [[1961, 26977, 118], [1962, 179136, 1059], [1963, 180829, 1383], [1964, 95114, 379], [1965, 184447, 1275], [1966, 129723, 592], [1967, 185198, 1162], [1969, 167395, 892], [1970, 156193, 728], [1971, 174458, 1013], [1973, 178669, 1363], [1974, 108775, 458], [1975, 164543, 791], [1976, 63607, 241], [1977, 180763, 1335], [1978, 30218, 114], [1979, 180516, 1109], [1980, 175410, 948], [1981, 177171, 1212], [1982, 156148, 786], [1983, 178973, 1204], [1984, 181825, 1283], [1985, 110302, 461], [1986, 177950, 1101], [1987, 148252, 675], [1988, 176886, 1126], [1989, 176458, 1079], [1990, 77660, 273], [1991, 146526, 671], [1992, 33770, 110], [1993, 152449, 730], [1994, 149418, 750], [1995, 159592, 830], [1996, 179220, 1379], [1997, 179848, 1029], [1998, 106739, 424], [1999, 156231, 779], [2000, 58878, 217], [2001, 161783, 827], [2002, 181410, 1354], [2003, 64613, 255], [2004, 176663, 1390], [2005, 157803, 807], [2006, 183207, 1094], [2007, 151678, 759], [2008, 126914, 568], [2009, 171957, 914], [2010, 142108, 637], [2011, 152725, 782], [2012, 181103, 1074], [2013, 181314, 1249], [2014, 169482, 875], [2015, 38062, 139], [2016, 181444, 1056], [2017, 178046, 1375], [2018, 78851, 298], [2019, 177430, 1307], [2020, 182419, 1255]];
  const LARGE = [[1961, 37206, 508], [1962, 44079, 642], [1963, 51410, 1017], [1964, 48800, 850], [1965, 37661, 532], [1966, 51679, 949], [1967, 49455, 1082], [1968, 50315, 989], [1969, 38990, 553], [1970, 49454, 770], [1971, 30864, 399], [1972, 50244, 907], [1973, 31556, 386], [1974, 46160, 728], [1975, 32296, 406], [1976, 33583, 425], [1977, 49256, 1174], [1978, 49428, 860], [1979, 51484, 854], [1980, 26126, 298], [1981, 19591, 204], [1982, 50722, 1014], [1983, 25849, 323], [1984, 29509, 343], [1985, 27022, 315], [1986, 49891, 1112], [1987, 42264, 587], [1988, 26927, 296], [1989, 51036, 918], [1990, 32123, 402], [1991, 48247, 806], [1992, 49467, 1138], [1993, 36874, 512], [1994, 45721, 724], [1995, 50208, 883], [1996, 25005, 302], [1997, 27859, 286], [1998, 50254, 1040], [1999, 49799, 961], [2000, 50531, 929], [2001, 41253, 560], [2002, 18289, 215], [2003, 49037, 1119], [2004, 37377, 511], [2005, 39716, 556], [2006, 37945, 500], [2007, 47397, 1154], [2008, 23058, 280], [2009, 34928, 426], [2010, 44550, 634], [2011, 48886, 1188], [2012, 25640, 319], [2013, 39620, 559], [2014, 51202, 1084], [2015, 22896, 256], [2016, 45811, 668], [2017, 32857, 410], [2018, 46526, 802], [2019, 44994, 656], [2020, 48081, 974]];

  /* Exercise sheet, Table 1 (revenue, cost, BPUE per mesh size); also in the workbooks:
     small: 'small mesh - economic yield'!K2 = 10, K3 = 876, 'small mesh - biodiversity cost'!B1 = 0.005;
     large: the same cells hold "xxx" for the student to fill in from Table 1. */
  const MESH = {
    small: { key: "small", name: "Small mesh", data: SMALL, price: 10, cost: 876, bpue: 0.005 },
    large: { key: "large", name: "Large mesh", data: LARGE, price: 20, cost: 832, bpue: 0.02 },
  };
  /* External targets (exercise sheet) and capacity ('fisheries assessment'!F23: 8 hauls per day). */
  const TARGET = { food: 100000, dolphins: 20, hauls: 8 * 365 };

  /* The cod example of video lecture 3 (slides 4 to 8): K = 5.6e6 t, r = 0.3, start at 1 t, catches from year 100. */
  const COD = { r: 0.3, K: 5.6e6, B0: 1, start: 100 };

  /* Graedel et al. (2015), global level, 2008: (supply risk, environmental implications, vulnerability to supply
     restriction). The paper gives these only as plots; the values were read off Fig. 4A (labelled stems, using the
     3D projection of the axes) and matched with the 2D panels of Fig. 5, about +-3 points. */
  const GROUPS = {
    light: ["Light metals", "#c0392b"], specialty: ["Specialty metals", "#e67e22"], iron: ["Iron and alloying elements", "#d4a017"],
    superalloy: ["Superalloy metals", "#7cb342"], copper: ["Copper group", "#16a085"], zinc: ["Zinc, tin, lead group", "#3d8fd6"],
    ree: ["Rare earth elements", "#34495e"], pgm: ["Platinum-group metals", "#d63fb5"],
  };
  const METALS = [
    ["Au", "Gold", "copper", 7, 76, 62], ["Pt", "Platinum", "pgm", 8, 72, 58], ["Rh", "Rhodium", "pgm", 37, 81, 67],
    ["Pd", "Palladium", "pgm", 40, 68, 48], ["Ag", "Silver", "copper", 77, 44, 57], ["Tl", "Thallium", "specialty", 87, 28, 77],
    ["In", "Indium", "zinc", 98, 22, 44], ["Sb", "Antimony", "specialty", 85, 19, 43], ["As", "Arsenic", "copper", 89, 7, 67],
    ["Te", "Tellurium", "copper", 52, 32, 43], ["Cu", "Copper", "copper", 22, 17, 49], ["Fe", "Iron", "iron", 0, 1, 58],
    ["Mn", "Manganese", "iron", 1, 1, 66], ["Cr", "Chromium", "iron", 44, 2, 62], ["Pb", "Lead", "zinc", 41, 2, 76],
    ["Hg", "Mercury", "specialty", 5, 62, 35], ["Li", "Lithium", "light", 26, 3, 30], ["Mg", "Magnesium", "light", 3, 2, 49],
    ["Eu", "Europium", "ree", 48, 28, 50], ["Re", "Rhenium", "superalloy", 50, 60, 61],
  ].map(([sym, name, group, sr, ei, vsr]) => ({ sym, name, group, sr, ei, vsr }));
  /* What the paper says about individual metals (Graedel et al. 2015, text of the results and discussion). */
  const METAL_NOTES = {
    Au: "Large geological reserves and a low companion fraction keep its supply risk low, but its cradle-to-gate impacts per kg are high and it is used almost universally (electronics, jewellery, investment) without suitable substitutes. Near the upper left back corner, the region of danger for suppliers.",
    Pt: "Similar energy and environmental challenges to gold, and in addition its deposits are geopolitically highly concentrated.",
    Rh: "One of the three metals closest to the upper right back corner (danger for users), with silver and thallium; also among the highest vulnerability scores.",
    Ag: "High supply risk (largely a companion metal) and one of the three metals closest to the danger region for users.",
    Tl: "Highest vulnerability to supply restriction of all, high supply risk, and one of the three metals closest to the danger region for users.",
    In: "The highest supply risk: mostly recovered as a by-product (of zinc), small resources relative to demand, used in electronics and thin-film solar cells.",
    Sb: "Cluster 4 of Fig. 5A: high supply risk, used in small quantities for specific technologies.",
    As: "High supply risk and among the highest vulnerability scores.",
    Fe: "Cluster 1 of Fig. 5A with manganese, gold and platinum: very low supply risk but high vulnerability, because of extensive and important uses.",
    Mn: "Among the highest vulnerability scores (no suitable substitutes), with negligible supply risk.",
    Cr: "Steel alloying element: its limitation is vulnerability to supply restriction (few substitutes).",
    Pb: "Among the highest vulnerability scores, with mid-range supply risk.",
    Hg: "One of the few non-precious metals with high environmental implications.",
  };

  /* =====================================================================
     Models
     ===================================================================== */

  /* Least-squares line CPUE = a + b * effort (what the trendline on "graph - CPUE v effort" shows). */
  function fitCpue(rows) {
    const xs = rows.map((r) => r[2]), ys = rows.map((r) => r[1] / r[2]);
    const n = xs.length;
    if (n < 2) return { a: NaN, b: NaN, r2: NaN, n };
    const mx = xs.reduce((s, v) => s + v, 0) / n, my = ys.reduce((s, v) => s + v, 0) / n;
    let sxx = 0, sxy = 0, syy = 0;
    for (let i = 0; i < n; i++) { sxx += (xs[i] - mx) ** 2; sxy += (xs[i] - mx) * (ys[i] - my); syy += (ys[i] - my) ** 2; }
    const b = sxx > 0 ? sxy / sxx : NaN, a = my - b * mx;
    let ssr = 0;
    for (let i = 0; i < n; i++) ssr += (ys[i] - (a + b * xs[i])) ** 2;
    return { a, b, r2: syy > 0 ? 1 - ssr / syy : NaN, n };
  }
  /* Small mesh: a = 292.36, b = -0.11701 (R2 0.961); large mesh: a = 100.81, b = -0.050494 (R2 0.973). */
  const FIT = { small: fitCpue(SMALL), large: fitCpue(LARGE) };

  /* The MSY MEY calculations sheet, for given a, b, price p and cost c per unit of effort. */
  function bioeco(a, b, p, c) {
    const eMsy = -a / (2 * b), cMsy = a * eMsy + b * eMsy * eMsy;
    const eMey = c / (2 * b * p) - a / (2 * b);
    const cMey = a * eMey + b * eMey * eMey;
    const eyMey = (a * p - c) * eMey + b * p * eMey * eMey;
    const eyMsy = p * cMsy - c * eMsy;
    const eBe = (c / p - a) / b;
    return { eMsy, cMsy, eMey, cMey, eyMey, eyMsy, eBe };
  }
  const catchAt = (f, e) => Math.max(0, f.a * e + f.b * e * e);
  const meshAt = (key, e) => {
    const m = MESH[key], f = FIT[key], c = catchAt(f, e);
    return { e, c, ey: m.price * c - m.cost * e, dol: e * m.bpue, dolUp: Math.ceil(e * m.bpue - 1e-9) };
  };
  const ECO = { small: bioeco(FIT.small.a, FIT.small.b, MESH.small.price, MESH.small.cost), large: bioeco(FIT.large.a, FIT.large.b, MESH.large.price, MESH.large.cost) };

  /* One year of the discrete logistic (Schaefer) model; the catch cannot exceed what is there. */
  const surplus = (B, r, K) => r * B * (1 - B / K);
  function stepB(B, r, K, C) {
    const grown = B + surplus(B, r, K);
    const take = Math.min(Math.max(0, C), Math.max(0, grown));
    return { B: Math.max(0, grown - take), take };
  }

  /* Small view helpers */
  const tonnes = (kg) => fmt(kg / 1000, 4) + " t";
  const euro = (v) => (v < 0 ? "-" : "") + QM.fixed(Math.abs(v), 0) + " €";
  const mt = (t) => fmt(t / 1e6, 3) + " Mt";
  const pill = (text, cls) => '<span class="pill ' + (cls || "") + '">' + esc(text) + "</span>";
  function canvas(cls) { return h("canvas", { class: "chart" + (cls ? " " + cls : "") }); }
  function verdictBox(parent) { const v = h("div", { class: "verdict" }); parent.append(v); return v; }
  function setVerdict(v, tone, html) { v.className = "verdict" + (tone ? " " + tone : ""); v.innerHTML = html; QM.math && QM.math(v); }
  function meterRow(label, value, max, mark, valText, tone) {
    const pct = Math.max(0, Math.min(100, (100 * value) / max));
    const mk = mark == null ? null : Math.max(0, Math.min(100, (100 * mark) / max));
    const fill = h("span", { class: "meter-fill", style: "width:" + pct.toFixed(1) + "%;background:var(--" + (tone || "accent") + ")" });
    const track = h("span", { class: "meter-track" }, [fill, mk == null ? null : h("span", { class: "meter-mark", style: "left:" + mk.toFixed(1) + "%" })]);
    return h("div", { class: "meter-row" }, [h("span", { class: "m-label", html: label }), track, h("span", { class: "m-val", html: valText })]);
  }

  /* =====================================================================
     Quiz bank: one entry per data-quiz block. Every option is [html, correct, why].
     The six self-assessment questions of the module are included (marked "Self-assessment").
     ===================================================================== */
  const QUIZ = {
    resources: [
      { q: "Self-assessment: which of these resources is <em>not</em> a renewable resource?", options: [
        ["Lithium", true, "Lithium is a mineral: it cannot make more of itself within any timeframe useful for exploitation, so it is non-renewable like the lecture's minerals, oil and gas."],
        ["Wind", false, "Wind is on the lecture's list of renewable resources (soil, plants, animals, water, wind): it is renewed continuously by the sun heating the Earth."],
        ["Corn", false, "Corn is a plant: it reproduces every season, so it is renewable as long as we do not take more than is regrown (and keep the soil)."],
        ["Timber", false, "Timber comes from trees, which regrow: renewable, although slowly, so the harvest rate must stay below the regrowth rate."],
      ] },
      { q: "Self-assessment: can you sustain the exploitation of a non-renewable resource?", options: [
        ["It depends, it is a matter of recyclability", true, "The course's feedback: we will always run out if we keep extracting, but with a very, very high recycling rate the use can be stretched to a 'quasi-sustainable' timescale (one could argue this for aluminium). In Result 8.2 that is a recycling share close to 1."],
        ["No, you will run out of it at some point", false, "True in the end, and the lecture says recycling cannot change the shape of the use curve. But the course's answer is more nuanced: with near-complete recycling the timescale can become 'quasi-sustainable', so 'it depends' is the intended answer."],
        ["Yes, indefinitely", false, "Without renewal every extraction that is not fully recycled leaves less behind; the stock declines towards zero for any recycling share below 100%."],
      ] },
      { q: "A stock of 10,000 units renews at 10.1% a year and 10% of it is consumed every year (the 2023 deck's example, both rates applied to the current stock). What happens?", options: [
        ["It grows slowly, by 0.1% a year, to about 27,000 units after 1,000 years", true, "$N_{t+1} = N_t(1 + 0.101 - 0.1) = 1.001\\,N_t$, so $N_{1000} = 10\\,000 \\times 1.001^{1000} = 27\\,169$: the slowly rising curve of the slide."],
        ["It shrinks, because 10% is taken before the stock renews", false, "In the deck's model both rates act on the same stock in the same year; renewal minus consumption is $+0.1\\%$, so the stock grows."],
        ["It stays exactly at 10,000 units", false, "That would need renewal exactly equal to consumption (10%). With 10.1% there is a small net gain every year."],
        ["It halves in about 7 years", false, "That is the non-renewable case ($g = 0$): $\\ln 0.5/\\ln 0.9 = 6.6$ years."],
      ] },
      { q: "A non-renewable stock loses 10% of what is left every year. Roughly how long until half of it is gone?", options: [
        ["About 6.6 years", true, "$N_t = N_0 \\cdot 0.9^t$; solve $0.9^t = 0.5$: $t = \\ln 0.5/\\ln 0.9 = 6.6$ years."],
        ["Exactly 5 years", false, "That assumes 10% of the <em>original</em> amount is removed each year (linear decline). Here 10% of what is <em>left</em> is taken, so the yearly loss shrinks and halving takes longer."],
        ["10 years", false, "In a linear decline of 10% of the original amount everything would be gone after 10 years; with a proportional decline the stock never reaches exactly zero."],
        ["It never halves, because the losses get smaller and smaller", false, "The losses shrink, but the stock still falls geometrically and passes 50% after 6.6 years (and 25% after 13.2)."],
      ] },
      { q: "Oil forms from buried organic matter. Why does the lecture still treat it as non-renewable?", options: [
        ["Because it renews far too slowly for the timeframe of our exploitation", true, "The test question includes the timeframe: can it make more of itself 'within a timeframe suitable for my exploitation'? Oil is technically renewable, 'but not at a rate which is fast enough' on a human timescale."],
        ["Because burning it emits CO₂", false, "Emissions are an indirect pressure (climate), not the criterion for renewability."],
        ["Because it is a common good", false, "Renewability and the type of good are different questions; oil deposits are usually private or state property."],
        ["Because recycling is impossible", false, "Burnt oil indeed cannot be recycled, but the classification is about whether the stock renews itself fast enough."],
      ] },
      { q: "Mass beach tourism slowly erodes a dune system. In the lecture's terms, is this use consumptive?", options: [
        ["Yes: it uses a service of the resource but impairs the resource's ability to renew, which the lecturer counts as consumptive", true, "The second question on the slide: 'When using products generated by resources, do we impair resource renewing when doing so? Consumptive?' The lecturer argues tourism can be consumptive in that sense."],
        ["No: nothing is extracted, so it is non-consumptive by definition", false, "Taking nothing away is the first test, but the lecture adds that reducing the resource's ability to renew itself also reduces the pool available to others."],
        ["It is not a resource use at all, because sand is non-renewable", false, "A beach and dune system provides cultural services (recreation) and protection; using them is resource use, the subject of the module."],
        ["Only if the tourists pay an entrance fee", false, "Paying makes access excludable (a question of the type of good), not consumptive."],
      ] },
    ],
    goods: [
      { q: "Self-assessment: what is the problem with common goods?", options: [
        ["Their access cannot be restricted and the use of the resource prevents others from using it", true, "Non-excludable and rivalrous: nobody can be kept out, and every unit one user takes is lost to the others. That combination invites overexploitation."],
        ["They can be overexploited by one user alone", false, "Any good can be over-used by a single user; the problem of common goods is that <em>each</em> of many users has an incentive to over-use and nobody can be excluded."],
        ["Their access cannot be restricted and the use of the resource does not prevent others from using it", false, "That is a public good (knowledge, streetlights): there is nothing to over-use, because use does not subtract."],
        ["People have to compete for them", false, "Rivalry alone also holds for private goods like bread; private goods are managed fine because owners can exclude others."],
      ] },
      { q: "In the lecture's two-by-two, what type of good is a cinema?", options: [
        ["A club good: excludable (tickets) but non-rivalrous (my watching does not use up the film)", true, "The lecture's own example, together with clubs, unions and a private nature park. Ostrom calls these toll goods."],
        ["A private good, because it is owned by a company", false, "Ownership makes it excludable, but one viewer does not prevent another from seeing the film (until the seats run out)."],
        ["A public good, because anybody can buy a ticket", false, "A public good is non-excludable: nobody can be kept out. A cinema keeps out everyone without a ticket."],
        ["A common good, because many people share it", false, "Sharing is not the criterion; common goods are non-excludable and rivalrous, a cinema is excludable."],
      ] },
      { q: "In Ostrom's terms, which two attributes together define a common-pool resource?", options: [
        ["High subtractability of use and high difficulty of excluding beneficiaries", true, "It shares subtractability with private goods and the difficulty of exclusion with public goods: forests, water systems, fisheries, the global atmosphere."],
        ["Low subtractability and high difficulty of exclusion", false, "That combination is a public good (peace and security, knowledge, weather forecasts)."],
        ["High subtractability and low difficulty of exclusion", false, "That is a private good (food, clothing, cars)."],
        ["Common ownership by a community", false, "Ostrom insists on separating the resource (common-pool) from the rules (common-property regime). A common-pool resource can be owned by a state, a firm, a community or nobody."],
      ] },
      { q: "A country introduces individual fishing quotas that are monitored and enforced. What happens to the fish stock in the lecture's terms?", options: [
        ["It moves from the common corner to a private (or club) good: the property right makes access excludable", true, "'How do we fix it? Assign property rights! Then common goods become private [/club] goods (e.g. quotas).' A quota is a property right to a share of the stock."],
        ["It becomes a public good, because the state now manages it", false, "Management by the state does not make it non-rivalrous: a fish caught is still gone for everybody else."],
        ["Nothing: fish stocks are common goods by nature", false, "The type depends on institutions too. Fences are impossible, but enforced quotas exclude non-holders."],
        ["It becomes non-rivalrous", false, "Rivalry is a physical property of the use: every fish landed is one fewer for others, quota or not."],
      ] },
      { q: "Why does the lecture list a public park both as a public good and as a common good?", options: [
        ["At low use, one visitor does not reduce others' enjoyment (public good); when heavy use degrades the place, one person's use reduces others' (common good)", true, "The slide: 'E.g., fish stocks, but also... public park: if the use of a natural place degrades it, then some of its use is prevented by the use of others.'"],
        ["Because parks can be private or public property", false, "Ownership affects excludability, but both classifications in the lecture are for an open-access park; what changes is rivalry."],
        ["It is a mistake in the slides", false, "It is deliberate: rivalry can depend on the intensity of use."],
        ["Because parks provide both provisioning and cultural services", false, "Ecosystem service categories are a different classification from the four types of goods."],
      ] },
    ],
    "ecosystem-services": [
      { q: "A coral reef breaks storm waves and protects the coast behind it. Which category of ecosystem service is that?", options: [
        ["Regulating", true, "Regulating services are benefits from the regulation of ecosystem processes: coastal protection, climate regulation, water purification."],
        ["Provisioning", false, "Provisioning services are products we take: fish, timber, fresh water. Wave protection is not a product."],
        ["Cultural", false, "Cultural services are non-material benefits like recreation and spiritual value; snorkelling on the reef would be one."],
        ["Supporting", false, "Supporting services (nutrient cycling, primary production) underpin the others, but protecting the coast is a direct regulating benefit."],
      ] },
      { q: "Classical resource exploitation (landing fish, cutting timber) draws on which ecosystem services?", options: [
        ["Only the provisioning services", true, "The lecture: classical resource exploitation accounts for only one of the three ecosystem services we receive, the provisioning ones; regulating and cultural services are mostly overlooked."],
        ["All four categories equally", false, "Exploitation affects all of them, but it deliberately uses only the provisioning one; that is why the footprint on the others has to be added."],
        ["Only the cultural services", false, "Cultural services are recreation, aesthetics and similar non-material benefits, not landings."],
        ["Only the supporting services", false, "Supporting services make the others possible but are not what a fishery sells."],
      ] },
      { q: "What does the lecture mean by the <em>indirect use</em> of resources?", options: [
        ["Pressures our activities put on resources that are not the source of the exploitation, such as climate, air quality, biodiversity and habitat", true, "Example: a trawl fishery exploits fish directly, but indirectly causes bycatch, seabed disturbance and fuel emissions."],
        ["Using a resource through a middleman, e.g. buying fish instead of catching it", false, "Supply chains are not what the slide means; it is about pressures on non-target resources."],
        ["Non-consumptive use like whale watching", false, "Non-consumptive use is direct use of a service; indirect use is about side effects on other resources."],
        ["Using recycled material instead of virgin material", false, "Recycling concerns non-renewable resource use patterns, not indirect use."],
      ] },
      { q: "Why does the lecture call regulating and cultural ecosystem services hard to manage?", options: [
        ["Because most of them are common goods: nobody can be excluded, and degrading them reduces what others can get", true, "The conclusion of video lecture 2: common goods are complex to govern, and unfortunately most regulating and cultural ecosystem services are common goods (climate is the obvious example)."],
        ["Because they cannot be measured at all", false, "They can be measured (the EEA map is an example); the difficulty is governance, not measurement."],
        ["Because they are private goods owned by landowners", false, "If they were private, owners could manage them; the problem is precisely that they are not excludable."],
        ["Because they are non-rivalrous, so there is no incentive to protect them", false, "Degradation makes them rivalrous in practice: one user's damage reduces the benefits of others, the tragedy of the commons."],
      ] },
      { q: "According to the teaching session, how are biodiversity goals most often implemented in practice?", options: [
        ["As thresholds on species survival", true, "One goal, many objectives driven by different worldviews; the common denominator used in practice is a threshold, like the potential biological removal for bycatch in topic 12."],
        ["As a single global biodiversity price per species", false, "No such price is used; the teaching session stresses that people value biodiversity for different reasons."],
        ["By maximising the number of species caught", false, "The opposite: limits keep non-target species close to their carrying capacity."],
        ["By the maximum economic yield of each species", false, "MEY is an economic optimum for the target species; biodiversity is handled by independent thresholds."],
      ] },
    ],
    tragedy: [
      { q: "Self-assessment: why are common goods easy to overexploit?", options: [
        ["The benefits of taking more than your share are all received by the one user, while the costs of over-exploitation are shared among all users", true, "The course's answer: so the user taking more than its share always receives more net benefit than the other users, and without exclusion everybody is tempted."],
        ["Because nobody values them", false, "Common goods like fish stocks are very valuable; the problem is the incentive structure, not their value."],
        ["Because they are non-rivalrous", false, "Common goods are rivalrous: what one takes, the others lose. Non-rivalrous goods (public goods) cannot be over-exploited in this sense."],
        ["Because governments own them and manage them badly", false, "Common goods are defined by open access, not by government ownership; Ostrom showed government management is not automatically worse or better."],
      ] },
      { q: "In the lecture's story of several countries sharing a fish stock, what does it mean to <em>defect</em>?", options: [
        ["To increase your fishing effort beyond your allotment, e.g. by adding vessels", true, "'What do I mean by defect is simply that a country increases its fishing effort, because the benefits are received by that country and the costs are shared by all.'"],
        ["To leave the fishery altogether", false, "Leaving would reduce pressure on the stock; defecting means taking more."],
        ["To report another country's illegal fishing", false, "That would be monitoring, one of Ostrom's design principles, not defection."],
        ["To sell your quota to another country", false, "Trading quota keeps the total effort unchanged; defection raises it."],
      ] },
      { q: "Three identical fishers share a stock whose open-access effort (where profit is zero) is $E_\\infty = 2\\,000$ hauls a year. Using Result 8.10, what is the total effort in the Nash equilibrium?", options: [
        ["1,500 hauls", true, "$E^* = \\frac{n}{n+1}E_\\infty = \\frac{3}{4} \\times 2\\,000 = 1\\,500$ hauls."],
        ["1,000 hauls", false, "That is $E_\\infty/2$, the sole owner's MEY effort ($n = 1$). Three competing fishers fish more."],
        ["2,000 hauls", false, "That is open access with infinitely many fishers; three fishers stop a bit earlier."],
        ["667 hauls", false, "$2\\,000/3$ would be one fisher's share of open access, not the equilibrium total."],
      ] },
      { q: "On a shared stock, every extra haul lowers everybody's catch per haul by $|b| = 0.1$ kg. The other fishers make 1,000 hauls a year and fish sells at 10 €/kg. How much does your one extra haul cost the <em>others</em> per year?", options: [
        ["1,000 €", true, "Each of their 1,000 hauls catches 0.1 kg less: $10 \\times 0.1 \\times 1\\,000 = 1\\,000$ €. This is the term $p|b|(E - E_i)$ of Result 8.9 that you ignore when you decide alone."],
        ["1 €", false, "That is the loss on a single haul ($10 \\times 0.1$); it applies to every one of their 1,000 hauls."],
        ["100 €", false, "Check the units: $p|b|$ is 1 € per haul per extra haul, times 1,000 hauls."],
        ["Nothing, they can just fish more", false, "If they fish more, CPUE falls further; the external cost is real and is exactly why the commons is over-used."],
      ] },
      { q: "As the number of independent fishers sharing a stock grows without limit, what happens to the profit of the whole fishery (Result 8.10)?", options: [
        ["It falls towards zero: effort approaches the open-access level where revenue just covers cost", true, "With $n \\to \\infty$, $E^* \\to E_\\infty$, the bioeconomic equilibrium. The resource rent is dissipated, and on the small-mesh stock the effort is well beyond MSY."],
        ["It rises, because more fishers catch more fish", false, "Total catch rises only up to MSY; beyond it, more effort catches less, and costs keep growing."],
        ["It stays at the MEY level, because each fisher maximises profit", false, "Each maximises <em>his own</em> profit, ignoring the cost imposed on others; the sum is far below MEY."],
        ["It becomes negative and stays negative", false, "Below zero profit fishers leave; open access settles where profit is zero, not below."],
      ] },
      { q: "What is the lecture's first fix for the tragedy of the commons, and what does the 2023 deck add about it?", options: [
        ["Assign property rights (e.g. quotas), turning the common good into a private or club good; the deck adds that this is still a failure of common-good governance", true, "Video lecture 2: 'How do we fix it? Assign property rights!', with the EU common policy as common to club goods. The combined deck notes '(this is still a failure of common good governance)', and Ostrom shows another way."],
        ["Ban all fishing; the deck adds that this always works", false, "Neither the lecture nor the deck proposes a ban; the aim is sustainable use."],
        ["Increase subsidies so fishers can afford the losses", false, "Subsidies make over-fishing worse: they lower the cost per unit of effort and push effort up (topic 11)."],
        ["Educate fishers about MSY; the deck adds that knowledge solves the dilemma", false, "Knowing MSY does not remove the incentive to defect; that is the point of the dilemma."],
      ] },
    ],
    "game-theory": [
      { q: "In the lecture's prisoner's dilemma, prisoner B stays silent. What is prisoner A's best response?", options: [
        ["Confess: he walks free instead of serving 1 year", true, "Against a silent B, confessing gives A 0 years (he becomes a witness), staying silent gives 1 year."],
        ["Stay silent: 1 year is the best joint outcome", false, "It is the best <em>joint</em> outcome, but given B's silence, A personally does better by confessing."],
        ["Confess: he gets 5 years instead of 20", false, "The 5 versus 20 comparison applies when B <em>confesses</em>. When B is silent, the comparison is 0 versus 1."],
        ["It does not matter, both give the same sentence", false, "0 years and 1 year differ; A strictly prefers confessing."],
      ] },
      { q: "Which outcome of the lecture's game is the Nash equilibrium?", options: [
        ["Both confess, 5 years each", true, "Confessing is a dominant strategy for both; at (confess, confess) neither can shorten his sentence by changing alone (switching to silence would give 20 years)."],
        ["Neither confesses, 1 year each", false, "Best for both together, but not stable: each could get 0 years by switching to confess."],
        ["One confesses and the other is silent", false, "The silent one would rather confess (5 instead of 20 years), so this is not an equilibrium."],
        ["There is no equilibrium", false, "There is one, and it is unique: both confess."],
      ] },
      { q: "Which statement is the definition of a Nash equilibrium given on the slide?", options: [
        ["No player can improve his payoff by changing his strategy from his equilibrium strategy, provided his opponent keeps his equilibrium strategy", true, "Each strategy is a best response to the others: nobody wants to change alone."],
        ["The outcome with the highest total payoff for all players", false, "That is the social optimum; in the prisoner's dilemma it is (silent, silent), which is not the equilibrium."],
        ["An outcome where no player can be made better off without making another worse off", false, "That is Pareto optimality, a different concept; the Nash equilibrium of the dilemma is not Pareto optimal."],
        ["The strategy that maximises the minimum payoff", false, "That is a maximin strategy; a Nash equilibrium is defined by mutual best responses."],
      ] },
      { q: "With payoffs (higher is better) $T$ for defecting against a cooperator, $R$ for mutual cooperation, $P$ for mutual defection and $S$ for cooperating against a defector, which ordering makes the game a prisoner's dilemma?", options: [
        ["$T \\gt R \\gt P \\gt S$", true, "$T \\gt R$ and $P \\gt S$ make defection dominant; $R \\gt P$ makes mutual cooperation better than the equilibrium. In the two-fisher example: 497,632 € > 447,869 € > 398,106 € > 373,224 €."],
        ["$R \\gt T \\gt P \\gt S$", false, "If cooperating against a cooperator pays more than defecting ($R \\gt T$), there is no temptation: cooperation is stable."],
        ["$T \\gt P \\gt R \\gt S$", false, "If mutual defection beats mutual cooperation, there is no dilemma: defecting is simply best."],
        ["$S \\gt T \\gt R \\gt P$", false, "Then cooperating against a defector would be the best outcome, and nobody would want to defect."],
      ] },
      { q: "Ostrom criticises how the prisoner's dilemma is used to predict the fate of commons. What is her main objection?", options: [
        ["The prisoners are deliberately kept apart and cannot communicate; real resource users can talk, build trust and agree on rules and sanctions", true, "In her lecture: the idea of the dilemma was to keep them apart. In her experiments, face-to-face communication raised cooperation, and self-designed sanctions brought groups close to the optimum."],
        ["The payoffs in years of jail are unrealistic", false, "The numbers are illustrative; her point is about the missing communication and institutions."],
        ["Game theory cannot be applied to natural resources", false, "Her IAD framework is deliberately built to be compatible with game theory; she uses games in the lab herself."],
        ["Nash equilibria do not exist in real life", false, "She confirms the prediction where people cannot communicate (they over-harvest even more than predicted); she questions the assumptions, not the mathematics."],
      ] },
    ],
    ostrom: [
      { q: "Which of these is <em>not</em> one of Ostrom's design principles for long-enduring common-pool resource institutions?", options: [
        ["Full privatisation of the resource", true, "Not a principle. Ostrom warns against panaceas, both privatising everything and government-protected areas; her principles describe self-governing user groups."],
        ["Graduated sanctions", false, "Principle 5: small penalties for a first violation, larger ones for repeat offenders."],
        ["Regular monitoring of users and resource conditions", false, "Principle 4, and her forest studies found users' own monitoring more important than the type of ownership."],
        ["Nested enterprises", false, "Principle 8: governance organised in nested layers for larger systems."],
      ] },
      { q: "What happened in Ostrom's common-pool resource experiments when participants could talk face to face?", options: [
        ["Cooperation increased, although game theory treats such talk as 'cheap talk' that should not matter", true, "Without communication they over-harvested, even worse than predicted; with face-to-face communication they did much better, and with their own sanctioning system they came close to full optimality."],
        ["Nothing changed: talk is cheap and the Nash prediction held", false, "That was the theoretical expectation, and it was wrong in the lab."],
        ["They over-harvested more, because they learned how much the others took", false, "The opposite: communication built trust and agreements."],
        ["Only an external enforcer could improve the outcome", false, "Self-designed sanctioning by the participants worked; no outside enforcer was needed."],
      ] },
      { q: "What does Ostrom mean by <em>polycentric</em> governance?", options: [
        ["Many decision centres (public, private, community or mixed) at several scales, interacting as a system", true, "The concept of V. Ostrom, Tiebout and Warren; in police services a mix of large and small producers was the most efficient, and 'complexity is not the same as chaos'."],
        ["A single central government with regional offices", false, "That is one top-down hierarchy, which polycentric governance is contrasted with."],
        ["Privatising the resource and letting the market decide", false, "Markets are one possible centre, but polycentricity explicitly mixes public, private and community units."],
        ["Letting each user decide alone how much to take", false, "That is open access, the setting of the tragedy; polycentric systems have rules made at several levels."],
      ] },
      { q: "In the meta-analysis presented by Ostrom, how did farmer-managed irrigation systems compare with government systems?", options: [
        ["Over 72% of farmer-managed systems had high performance, against 42% of government systems", true, "From the coding of 47 irrigation systems (and 44 fisheries). In Nepal, farmer-built systems also grew more crops, cost less and got more water to the tail end than engineered ones."],
        ["Government systems performed better because of their engineering", false, "Even with 'fancy engineering' only 42% of government systems performed well."],
        ["Both performed equally", false, "The difference (72% versus 42%) was one of the surprising findings."],
        ["Farmer systems failed because they had no formal rules", false, "Many user groups had informal rules that worked; formal rules were not the decisive factor."],
      ] },
      { q: "Two fishers share a stock as in Result 8.16. One extra haul lowers every haul's revenue by $p|b| = 1.2$ €, and the agreed share is $e_c = 500$ hauls each. What is the smallest fine per haul above the share that makes keeping to it a Nash equilibrium?", options: [
        ["600 €", true, "$f \\geq p|b|(n - 1)e_c = 1.2 \\times 1 \\times 500 = 600$ € per extra haul: the fine must at least cover the loss the extra haul causes on the other fisher's 500 hauls."],
        ["1,200 €", false, "That uses both fishers' hauls ($n e_c$); your own loss is already in your own profit, only the $(n - 1)e_c$ hauls of the others count."],
        ["1.2 €", false, "That is the loss on one haul; the fine must cover the loss on all of the other fisher's hauls."],
        ["0 €: two fishers will cooperate anyway", false, "Without a fine each fisher's best response to cooperation is to fish more (Result 8.10: Nash effort above the cooperative share)."],
      ] },
    ],
    logistic: [
      { q: "A stock has $B_t = 2\\,000$ t, $r = 0.4$ per year and $K = 10\\,000$ t, and $C_t = 300$ t is caught this year. What is $B_{t+1}$?", options: [
        ["2,340 t", true, "$B_{t+1} = 2\\,000 + 0.4 \\times 2\\,000 \\times (1 - 2\\,000/10\\,000) - 300 = 2\\,000 + 640 - 300 = 2\\,340$ t."],
        ["2,640 t", false, "That forgets to subtract the catch of 300 t."],
        ["2,500 t", false, "That uses growth $rB = 800$ t without the density term $(1 - B/K) = 0.8$."],
        ["2,100 t", false, "Check the growth term: $0.4 \\times 2\\,000 \\times 0.8 = 640$ t, then subtract 300 t."],
      ] },
      { q: "At which biomass is the <em>per-capita</em> growth rate $r(1 - B/K)$ highest?", options: [
        ["Near zero biomass", true, "It falls linearly from $r$ at $B = 0$ to 0 at $K$. The lecture: 'the rate is maximum when biomass is low and then it drops to zero'."],
        ["At half the carrying capacity", false, "At $K/2$ the <em>total</em> production $rB(1 - B/K)$ (tonnes per year) is highest; the per-capita rate there is only $r/2$."],
        ["At the carrying capacity", false, "At $K$ the per-capita rate is zero: births and deaths balance."],
        ["It is the same at every biomass", false, "That would be exponential growth without density dependence; the logistic model makes the rate fall with density."],
      ] },
      { q: "For the lecture's cod ($K = 5.6$ million t, $r = 0.3$), how many tonnes does the stock add in a year when its biomass is 2.8 million t (and nothing is caught)?", options: [
        ["420,000 t", true, "$0.3 \\times 2.8\\,\\mathrm{Mt} \\times (1 - 2.8/5.6) = 0.3 \\times 2.8 \\times 0.5 = 0.42$ Mt, the peak of the red curve on the slide."],
        ["840,000 t", false, "That forgets the density term $(1 - B/K) = 0.5$."],
        ["1,680,000 t", false, "That is $rK$; the growth at $K/2$ is a quarter of it."],
        ["0 t", false, "Growth is zero only at $B = 0$ or $B = K$; at half of $K$ it is largest."],
      ] },
      { q: "What does the carrying capacity $K$ represent in the lecture's model?", options: [
        ["How much of the species the ecosystem can sustain: the biomass at which growth stops without fishing", true, "The slide's wording; the growth term goes to zero as the biomass approaches $K$, so $K$ is the unfished equilibrium."],
        ["The largest catch that can be taken", false, "That is MSY $= rK/4$, a quarter of $rK$, not $K$."],
        ["The biomass at which the stock grows fastest", false, "That is $K/2$ for the logistic model."],
        ["The fishing capacity of the fleet", false, "In this module $K$ is a property of the species and its ecosystem; the fleet's capacity is effort."],
      ] },
      { q: "Far below the carrying capacity, by roughly what factor does the cod biomass grow each year?", options: [
        ["1.3", true, "For $B \\ll K$, $B_{t+1} \\approx B_t(1 + r) = 1.3\\,B_t$: from 1 t to 1.3, 1.69, 2.197 t, which is why the curve looks flat for decades."],
        ["0.3", false, "$r = 0.3$ is the growth <em>rate</em>; the biomass is multiplied by $1 + r$."],
        ["2", false, "Doubling would need $r = 1$; the cod grows 30% a year at low density."],
        ["It does not grow until it reaches half of $K$", false, "It grows fastest per tonne at low biomass; it only looks flat because the absolute numbers are tiny."],
      ] },
    ],
    msy: [
      { q: "A stock follows the logistic model with $r = 0.5$ per year and $K = 200\\,000$ t. What is its MSY?", options: [
        ["25,000 t a year", true, "$\\MSY = rK/4 = 0.5 \\times 200\\,000/4 = 25\\,000$ t, taken at $B_{\\MSY} = 100\\,000$ t."],
        ["50,000 t a year", false, "That is $rK/2$; the growth at $K/2$ is $r \\cdot \\frac{K}{2} \\cdot \\frac12 = rK/4$."],
        ["100,000 t a year", false, "That is $B_{\\MSY} = K/2$, a biomass, not a yield."],
        ["12,500 t a year", false, "That is $rK/8$; check the formula $rK/4$."],
      ] },
      { q: "For the cod, a constant catch of 600,000 t a year starts at year 100, when the stock is at $K$. What happens, and why?", options: [
        ["The stock collapses within about two decades, because 600,000 t exceeds MSY = 420,000 t", true, "No biomass produces more than $rK/4 = 420\\,000$ t a year, so every year the stock loses more than it can replace; in the slide it reaches zero around year 122."],
        ["It settles at a lower biomass, about 1.6 Mt", false, "An equilibrium needs $P(B) = C$, and $P(B) \\leq 420\\,000$ t for every $B$. There is none for 600,000 t."],
        ["It stays at $K$, because a stock at $K$ grows fastest", false, "At $K$ the stock does not grow at all; the catch is pure loss in the first year."],
        ["It declines to $K/2$ and stays there", false, "That happens for a catch of exactly MSY (slowly); above MSY there is no resting point."],
      ] },
      { q: "A constant catch of $C = 200\\,000$ t is taken from the cod ($r = 0.3$, $K = 5.6$ Mt), starting at $K$. At which biomass does the stock settle (Result 8.20)?", options: [
        ["About 4.83 Mt", true, "$B_+ = \\frac{K}{2}\\big(1 + \\sqrt{1 - 4C/(rK)}\\big) = 2.8\\,(1 + \\sqrt{1 - 0.476}) = 2.8 \\times 1.724 = 4.83$ Mt, the level on the slide."],
        ["About 0.77 Mt", false, "That is $B_-$, the unstable lower equilibrium; a stock coming down from $K$ stops at the upper one first."],
        ["2.8 Mt", false, "$B_{\\MSY} = K/2$ is where a catch of exactly MSY would settle; 200,000 t is well below MSY."],
        ["5.6 Mt", false, "At $K$ there is no surplus to pay for the catch, so the stock must fall until production equals 200,000 t."],
      ] },
      { q: "Why is setting a constant catch exactly at MSY risky in practice?", options: [
        ["At MSY the two equilibria merge at $K/2$: any shock that pushes the stock below $K/2$ makes the catch exceed the surplus, and the stock collapses", true, "Result 8.20: the equilibrium is only semi-stable. A bad recruitment year, a wrong estimate of $r$ or $K$, and the fixed catch drives the stock down."],
        ["Because MSY is always below MEY", false, "MEY effort is below MSY effort; and the risk here is biological, not economic."],
        ["Because the catch is then too small to be profitable", false, "MSY is the largest sustainable catch; profitability is a separate question."],
        ["Because the stock grows too fast at $K/2$", false, "The stock grows fastest there, which is why MSY is taken there; the danger is the lack of a safety margin."],
      ] },
      { q: "Which harvest rule settles the cod stably at 2.8 Mt with a yield of 420,000 t a year?", options: [
        ["Take 15% of the current stock every year ($h = r/2$)", true, "Result 8.21: $B^* = K(1 - h/r) = 5.6 \\times 0.5 = 2.8$ Mt, yield $0.15 \\times 2.8 = 0.42$ Mt; a constant rate is self-correcting, because the catch falls when the stock falls."],
        ["Take 30% of the stock every year", false, "$h = r$ removes all growth: $B^* = K(1 - 1) = 0$, the stock is fished out."],
        ["Take a fixed 420,000 t every year", false, "This reaches 2.8 Mt only asymptotically, and it is semi-stable: any shock below 2.8 Mt leads to collapse."],
        ["Take 7.5% of the stock every year", false, "$h = r/4$ gives $B^* = 4.2$ Mt and a yield of $0.075 \\times 4.2 = 315\\,000$ t: stable but below MSY."],
      ] },
      { q: "The lecture says the values $B_{\\MSY} = K/2$ and $\\MSY = rK/4$ 'depend on the assumptions of the model'. What does that mean?", options: [
        ["They follow from the symmetric logistic growth curve; a model with a different shape (another inflexion point) puts MSY at another biomass", true, "For example, the Fox model has its maximum at $K/e$, about 37% of $K$, and Pella-Tomlinson anywhere, depending on its shape parameter."],
        ["They depend on the price of fish", false, "Prices enter MEY, not MSY; MSY is a purely biological reference point."],
        ["They are only valid when no fishing takes place", false, "They describe exactly the fished equilibrium: harvesting the surplus at $K/2$."],
        ["They only hold for cod", false, "They hold for any stock that follows the logistic model, whatever the species; only $r$ and $K$ change."],
      ] },
    ],
    cpue: [
      { q: "The Schaefer catch equation is $C_t = qE_tB_t$. What is the catch per unit effort proportional to?", options: [
        ["The biomass of the stock", true, "$\\mathrm{CPUE}_t = C_t/E_t = qB_t$: with a constant catchability $q$, CPUE is an index of abundance."],
        ["The fishing effort", false, "Catch rises with effort, but the catch <em>per unit</em> of effort depends on how many fish are there."],
        ["The growth rate $r$", false, "$r$ only enters through the equilibrium; the catch equation itself links CPUE to biomass."],
        ["The price of fish", false, "Prices do not appear in the catch equation."],
      ] },
      { q: "Regressing CPUE on effort gives $a = 300$ kg/haul and $b = -0.1$ kg/haul². What is the effort at MSY?", options: [
        ["1,500 hauls a year", true, "$E_{\\MSY} = -a/(2b) = -300/(2 \\times -0.1) = 1\\,500$ hauls."],
        ["3,000 hauls a year", false, "That is $-a/b$, where CPUE (and the catch) falls to zero: twice the MSY effort."],
        ["750 hauls a year", false, "That divides by $4b$ instead of $2b$."],
        ["150 hauls a year", false, "Check the arithmetic: $2 \\times 0.1 = 0.2$, and $300/0.2 = 1\\,500$."],
      ] },
      { q: "With $a = 300$ kg/haul and $b = -0.1$ kg/haul², what is the catch at MSY?", options: [
        ["225,000 kg a year", true, "$\\text{catch}_{\\MSY} = aE + bE^2 = 300 \\times 1\\,500 - 0.1 \\times 1\\,500^2 = 450\\,000 - 225\\,000 = 225\\,000$ kg $= -a^2/(4b)$."],
        ["450,000 kg a year", false, "That is only $aE$; the term $bE^2$ (the depletion of the stock) must be subtracted."],
        ["90,000 kg a year", false, "That is $a^2$ without dividing by $4|b|$."],
        ["300 kg a year", false, "300 kg is the CPUE at very low effort, per haul."],
      ] },
      { q: "In the Schaefer equilibrium $\\mathrm{CPUE} = a + bE$, what does the intercept $a$ stand for?", options: [
        ["$qK$: the catch per unit effort of the unfished stock, $\\mathrm{CPUE}_{\\max}$", true, "At $E = 0$ the stock is at $K$, and $\\mathrm{CPUE} = qK$. The 2023 deck calls it $\\mathrm{CPUE}_{\\max}$; the slope is $b = -q\\,\\mathrm{CPUE}_{\\max}/r$."],
        ["The maximum sustainable yield", false, "MSY is $-a^2/(4b)$; $a$ is a catch per unit of effort, not a yield."],
        ["The intrinsic growth rate $r$", false, "$r$ appears in the slope, $b = -q^2K/r$."],
        ["The cost per unit of effort", false, "Costs are not part of the regression. Do not confuse with the Gordon-Schaefer slide, where $a$ and $b$ are price and cost."],
      ] },
      { q: "A young fishery has only ever been fished at low effort. Why can its MSY not be estimated reliably from its catch and effort records?", options: [
        ["Without years beyond the top of the parabola there is no contrast: the data cannot show where the catch stops rising", true, "Tsikliras and Froese: MSY cannot be determined unless the stock has been overexploited, and surplus production models need good contrast between effort and abundance."],
        ["Because CPUE is not defined at low effort", false, "CPUE is defined for any positive effort; the problem is the missing range of effort."],
        ["Because the regression always gives $b = 0$ for young fisheries", false, "It gives some slope, but a poorly determined one; small errors move the estimated peak a lot."],
        ["It can: MSY is always half of the largest recorded catch", false, "There is no such rule; the peak of the parabola has to be estimated."],
      ] },
      { q: "Which assumption does the CPUE-on-effort method make about each year of data?", options: [
        ["That the stock was at equilibrium with that year's effort, and that catchability $q$ is constant", true, "The derivation sets catch equal to surplus production at a constant $q$. The slide warns that $q$ is rarely constant and exploited equilibria are complicated."],
        ["That the catch was exactly MSY every year", false, "The years scatter along the whole parabola; only one effort level gives MSY."],
        ["That the price of fish was constant", false, "Prices do not enter the biological estimate."],
        ["That effort was the same in every year", false, "The opposite: varying effort is what makes the slope estimable."],
      ] },
    ],
    "msy-debate": [
      { q: "How should MSY be used since the 1995 UN Fish Stocks Agreement, according to Tsikliras and Froese?", options: [
        ["As a limit: fishing mortality should stay below $F_{\\MSY}$", true, "During a phase of reducing excessive effort, MSY could be a target; once reached, it had to be treated as a limit, i.e. effort less than the one resulting in MSY."],
        ["As a target to be reached exactly every year", false, "That was the early, simplistic use that Larkin's 'epitaph' (1977) criticised."],
        ["It was abolished", false, "MSY remains in UNCLOS, the US Magnuson-Stevens Act, Australian, New Zealand and EU policy; it was reformed, not abolished."],
        ["As a minimum catch that must be landed", false, "Food-security floors exist (as in the exercise), but MSY is an upper reference point."],
      ] },
      { q: "On the Schaefer yield-effort parabola, a fishery cuts its effort from $E_{\\MSY}$ to $0.7\\,E_{\\MSY}$ (the reading's 'up to 30%'). What share of MSY does it still catch?", options: [
        ["91%", true, "$C/\\MSY = 1 - (1 - \\theta)^2 = 1 - 0.3^2 = 0.91$ (Result 8.26). Near the top the parabola is flat, so effort can drop a lot for a small loss of catch."],
        ["70%", false, "Catch is not proportional to effort: less effort also leaves a larger, more productive stock."],
        ["49%", false, "$0.7^2$; the correct formula is $1 - (1 - 0.7)^2$."],
        ["100%", false, "Any move away from $E_{\\MSY}$ lowers the equilibrium catch a little."],
      ] },
      { q: "What is 'pretty good yield' (PGY) in the reading?", options: [
        ["Catches of about 80% of MSY, proposed by Alec MacCall as a meaningful and realistic target", true, "With $F \\lt F_{\\MSY}$ and a length at first capture close to the optimum length, 'pretty good' catches below but close to MSY are possible with minimal impact."],
        ["The yield at the maximum economic yield", false, "MEY is defined by profit; PGY is a biological target expressed as a share of MSY."],
        ["Any yield above MSY in good years", false, "Above MSY means over-fishing; PGY is deliberately below."],
        ["The yield of forage fish used as feed", false, "The reading says forage fish should be fished less and used for human consumption, but that is a separate point."],
      ] },
      { q: "Which of these is one of the critiques of MSY in the reading?", options: [
        ["MSY cannot be determined for a stock unless the stock has been overexploited", true, "The top of the parabola must be well surpassed before it can be located; hence the advice to detect it early and then reduce effort."],
        ["MSY was never adopted in any law", false, "It was made mandatory for EEZs by UNCLOS (1982) and is in many national laws."],
        ["The Schaefer model puts MSY at 37% of the carrying capacity", false, "Schaefer puts it at 50% of $K$; 37% ($K/e$) is the Fox model."],
        ["MSY always leads to negative profits", false, "Profits at MSY are usually positive; they are just lower than at MEY."],
      ] },
      { q: "Where does the Fox surplus production model put the biomass at MSY?", options: [
        ["At $K/e$, about 37% of the carrying capacity", true, "The reading: maximum yield is at 50% of $K$ in Schaefer and at 37% in Fox; Pella-Tomlinson's shape parameter $p$ can put it anywhere."],
        ["At $K/2$", false, "That is the Schaefer model, whose logistic curve is symmetric."],
        ["At $K$", false, "At $K$ every surplus production model has zero surplus."],
        ["At 80% of $K$", false, "80% relates to pretty good yield (80% of MSY, a yield), not to the biomass at MSY."],
      ] },
    ],
    mey: [
      { q: "Self-assessment: what is the difference between maximum sustainable yield (MSY) and maximum economic yield (MEY)?", options: [
        ["MSY is the maximum amount you can extract without over-exploiting the resource; MEY is the maximum economic gain, accounting for the price and the total cost of extraction, and is typically reached at a smaller yield than MSY", true, "The course's answer. MSY only relates to the resource; MEY adds revenue and cost, and because cost grows with effort the profit peaks below the MSY effort."],
        ["They are the same point measured in different units (tonnes and euros)", false, "They are different efforts: MEY is to the left of MSY on the effort axis whenever effort costs something."],
        ["MEY is always larger than MSY in tonnes", false, "The catch at MEY is smaller than MSY (unless subsidies exceed costs)."],
        ["MSY accounts for costs, MEY only for prices", false, "MSY is purely biological; MEY uses both price and cost."],
      ] },
      { q: "With $a = 300$ kg/haul, $b = -0.1$ kg/haul², a price of 10 €/kg and a cost of 1,000 € per haul, what is the MEY effort?", options: [
        ["1,000 hauls a year", true, "$E_{\\MEY} = \\frac{c - ap}{2bp} = \\frac{1\\,000 - 3\\,000}{2 \\times (-0.1) \\times 10} = \\frac{-2\\,000}{-2} = 1\\,000$ hauls, below $E_{\\MSY} = 1\\,500$."],
        ["1,500 hauls a year", false, "That is $E_{\\MSY} = -a/(2b)$, which ignores the cost."],
        ["2,000 hauls a year", false, "That is the open-access (break-even) effort, $2E_{\\MEY}$, where profit is zero."],
        ["500 hauls a year", false, "Check the sign: $c - ap = -2\\,000$ and $2bp = -2$, so the ratio is $+1\\,000$."],
      ] },
      { q: "Same numbers ($a = 300$, $b = -0.1$, $p = 10$ €/kg, $c = 1\\,000$ €/haul). What is the economic yield at MEY?", options: [
        ["1,000,000 € a year", true, "Catch $= 300 \\times 1\\,000 - 0.1 \\times 1\\,000^2 = 200\\,000$ kg; $\\mathrm{EY} = 10 \\times 200\\,000 - 1\\,000 \\times 1\\,000 = 1\\,000\\,000$ €."],
        ["750,000 € a year", false, "That is the economic yield at MSY: $10 \\times 225\\,000 - 1\\,000 \\times 1\\,500$."],
        ["2,000,000 € a year", false, "That is the revenue only; the cost of 1,000 hauls must be subtracted."],
        ["0 € a year", false, "Zero profit is at the open-access effort of 2,000 hauls."],
      ] },
      { q: "Same numbers. At which effort does open access end up, where revenue just equals cost?", options: [
        ["2,000 hauls a year", true, "$E_{\\mathrm{BE}} = (c/p - a)/b = (100 - 300)/(-0.1) = 2\\,000$ hauls $= 2E_{\\MEY}$ (Result 8.29)."],
        ["1,500 hauls a year", false, "That is $E_{\\MSY}$; at MSY the revenue still exceeds the cost here."],
        ["3,000 hauls a year", false, "At 3,000 hauls the catch itself is zero; revenue falls to cost earlier."],
        ["1,000 hauls a year", false, "That is MEY, where profit is largest, not zero."],
      ] },
      { q: "A government pays fishers a subsidy per day at sea. What happens to MEY and to the bioeconomic equilibrium (BE)?", options: [
        ["Both move to higher effort: the subsidy lowers the net cost per unit of effort, and if it exceeds the cost, MEY even lies beyond MSY", true, "A flatter cost line shifts the largest gap (MEY) and the crossing point (BE) to the right; 'subsidies can often lead to sustainability challenges for fisheries'."],
        ["Both move to lower effort, protecting the stock", false, "Subsidies make each unit of effort cheaper, so more effort pays, not less."],
        ["Nothing changes, because the biology is the same", false, "MSY does not change, but MEY and BE are economic points and depend on cost."],
        ["Only MSY moves", false, "MSY is purely biological; it is the economic points that move."],
      ] },
      { q: "The Gordon-Schaefer slide says 'Revenue = aC - bE'. What are $a$ and $b$ there?", options: [
        ["The price per unit of catch and the cost per unit of effort; the expression is really the profit (economic yield)", true, "Revenue minus cost. Careful: in the exercise and the MSY MEY sheet, $a$ and $b$ are the intercept and slope of the CPUE regression."],
        ["The intercept and slope of the CPUE regression", false, "Those are the exercise's $a$ and $b$; on this slide the letters mean price and cost."],
        ["The intrinsic growth rate and the carrying capacity", false, "Those are $r$ and $K$, which do not appear in this expression."],
        ["Catchability and natural mortality", false, "Neither appears on the Gordon-Schaefer slide."],
      ] },
    ],
    tradeoffs: [
      { q: "Self-assessment: if a resource exploitation extracts less than MSY, is that exploitation sustainable?", options: [
        ["Not necessarily: the economic yield may be too small to sustain the exploiter or pay fair wages, and the exploitation may degrade biodiversity beyond an agreed threshold", true, "The course's answer: below MSY only guarantees that the target stock is not overexploited; profitability and the footprint on non-target species (e.g. bycatch above the PBR share) are separate dimensions."],
        ["Yes, by definition: below MSY the stock is not overexploited", false, "That covers only the biological dimension of the target species; sustainability in the module also needs economic viability and an acceptable biodiversity footprint."],
        ["No, only exactly MSY is sustainable", false, "Any catch up to MSY can be sustained biologically; MSY is a ceiling, not the only sustainable value."],
        ["Yes, if it is also below MEY", false, "Even at or below MEY the bycatch can exceed its threshold (the red-line case in the decision graph)."],
      ] },
      { q: "A gillnet has a bycatch per unit effort of 0.02 dolphins per haul, and the fisher may take at most 20 dolphins a year. How many hauls a year does the bycatch limit allow?", options: [
        ["1,000 hauls", true, "$E_{\\mathrm{bio}} = L/\\beta = 20/0.02 = 1\\,000$ hauls; in the exercise this is the large mesh, whose $E_{\\MSY}$ (998 hauls) is just below it."],
        ["400 hauls", false, "That is $20 \\times 0.02 \\times 1\\,000$; divide the allowance by the bycatch per haul."],
        ["0.4 hauls", false, "That multiplies the allowance by the BPUE; the effort cap is the allowance divided by it."],
        ["4,000 hauls", false, "That would be the cap for the small mesh (BPUE 0.005)."],
      ] },
      { q: "With $\\mathrm{PBR} = N_{\\min} \\times R_{\\text{\"MSY\"}} \\times F_r$, a dolphin population has $N_{\\min} = 10\\,000$, $R_{\\text{\"MSY\"}} = 0.02$ and recovery factor $F_r = 0.5$. What is its PBR?", options: [
        ["100 animals a year", true, "$10\\,000 \\times 0.02 \\times 0.5 = 100$: the maximum human-caused removals per year that still allow the population to meet its conservation objective."],
        ["200 animals a year", false, "That forgets the recovery factor $F_r = 0.5$."],
        ["5,000 animals a year", false, "That is $N_{\\min} \\times F_r$; the growth rate must also be included."],
        ["10 animals a year", false, "Check the multiplication: $10\\,000 \\times 0.02 = 200$, times 0.5 is 100."],
      ] },
      { q: "In the lecture's decision graph, how is bycatch treated differently from catch?", options: [
        ["It is not optimised: an independent threshold (such as a share of the PBR) is set to meet conservation objectives, and the fishery must stay below it", true, "'Total bycatch is not optimised: an independent threshold is set.' The biodiversity cost line is independent of MEY and MSY; if it binds before MEY, mitigation is needed."],
        ["It is maximised like MSY", false, "Nobody wants maximal bycatch; it is a limit."],
        ["It is priced in, so MEY already accounts for it", false, "MEY uses the price of the catch and the cost of effort only; bycatch is a separate constraint."],
        ["It is ignored because the species is not the target", false, "The opposite: the module's point is that the footprint on non-target species is part of sustainability."],
      ] },
      { q: "In the exercise, why can the large mesh alone never meet the food-security target of 100 t a year?", options: [
        ["Its maximum sustainable catch is only about 50 t a year ($-a^2/(4b)$ with $a = 100.8$, $b = -0.0505$)", true, "$100.8^2/(4 \\times 0.0505) \\approx 50\\,300$ kg. No effort level, sustainable or not, gives more than that in equilibrium, so the small mesh has to supply the food."],
        ["Because its bycatch limit stops it at 586 hauls", false, "586 hauls is its MEY effort; the bycatch cap is 1,000 hauls, and even then the catch is about 50 t."],
        ["Because it is too expensive to fish", false, "It is profitable (347,179 € at MEY); the limit is biological."],
        ["It can, by fishing 2,920 hauls a year", false, "Beyond $E_{\\MSY} = 998$ hauls the equilibrium catch falls; at 2,000 hauls it is zero."],
      ] },
    ],
    criticality: [
      { q: "What are the three axes of Graedel et al.'s criticality space?", options: [
        ["Supply risk, environmental implications and vulnerability to supply restriction", true, "Each is built from indicators scored 0 to 100 and weighted equally by default; the most critical corner is (100, 100, 100)."],
        ["Price, demand and recycling rate", false, "Price is not an axis; recycling and demand enter only indirectly through some indicators."],
        ["Abundance in the crust, toxicity and carbon footprint", false, "Geological abundance is part of the depletion-time indicator; toxicity and carbon are inside the environmental axis."],
        ["Rivalry, excludability and renewability", false, "Those are the concepts of topics 01 and 02, not of the criticality method."],
      ] },
      { q: "Which kind of metal has the highest supply risk in the study?", options: [
        ["Metals recovered mainly as by-products (companions) of other metals, with small resources relative to demand, such as indium, arsenic, thallium, antimony, silver and selenium", true, "Their supply cannot respond to their own demand, because mining is driven by the host metal; many are essential for electronics and thin-film solar cells."],
        ["Bulk metals like iron and aluminium", false, "Iron has a supply risk near zero; its concern is vulnerability (extensive and important uses)."],
        ["Precious metals like gold and platinum", false, "They score high on environmental implications per kg, but gold's supply risk is low (large reserves, low companion fraction)."],
        ["Radioactive elements", false, "Radium, francium and similar elements were excluded from the 62 metals as of little technological use."],
      ] },
      { q: "Gold lies near the 'upper left back' corner of the criticality space. What does that position mean?", options: [
        ["Low supply risk, but high environmental implications per kg and high vulnerability to supply restriction: a region of danger for suppliers", true, "Large reserves and a low companion fraction keep supply risk low; extraction and processing impacts and near-universal use without substitutes push the other two axes up."],
        ["High on all three axes: a region of danger for users", false, "No metal lies in that corner; rhodium, silver and thallium are closest."],
        ["Low on all three axes: a region of opportunity for users", false, "That is the lower left front corner, where bulk metals with abundant supply sit."],
        ["High supply risk and low environmental impact: an opportunity for suppliers", false, "That is the lower right front corner; gold's supply risk is low."],
      ] },
      { q: "With equal weights, a metal's national supply-risk components score 70 (geological, technological, economic), 30 (social and regulatory) and 70 (geopolitical). What is its supply risk?", options: [
        ["56.7", true, "The axis is the mean of its components: $(70 + 30 + 70)/3 = 56.7$."],
        ["70", false, "That is only the geological, technological and economic component, which is what the <em>global</em> long-term supply risk uses."],
        ["170", false, "Scores are averaged, not summed; every axis stays on the 0 to 100 scale."],
        ["30", false, "That is the minimum component, not the aggregate."],
      ] },
      { q: "Why do Graedel et al. warn against simply labelling metals 'critical' or 'not critical'?", options: [
        ["Criticality is multi-dimensional and depends on the user (corporation, nation, world), the time scale and changing deposits, politics and technology", true, "Universal designations 'can be informative and useful, but can never be prescriptive'; the assessment is a snapshot (2008) to be updated about every 5 years."],
        ["Because all metals are equally critical", false, "The study finds large differences, e.g. between iron and indium."],
        ["Because the data are secret", false, "The method is described as transparent; uncertainty comes from data limitations, not secrecy."],
        ["Because only supply risk matters", false, "The point of the method is to add environmental implications and vulnerability to supply risk."],
      ] },
    ],
  };

  /* =====================================================================
     Labs
     ===================================================================== */

  /* --- 1. Consumption against renewal (2023 deck, "What does this mean?") --- */
  function labRenewal(el) {
    const { controls, view } = QM.lab(el, {
      title: "Consumption against renewal",
      hint: "Start with 10,000 units and consume a share of what is available every year. A non-renewable stock (optionally with recycling) is compared with a renewable one. The 2023 deck's cases: consumption 10%, renewal 5% or 10.1%.",
    });
    const N0 = 10000;
    const cons = QM.slider(controls, { label: "Consumption <i>c</i> (% of the stock per year)", min: 0, max: 30, step: 0.5, value: 10, fmt: (v) => QM.fixed(v, 1) + "%" });
    const ren = QM.slider(controls, { label: "Renewal <i>g</i> of the renewable stock (% per year)", min: 0, max: 20, step: 0.1, value: 5, fmt: (v) => QM.fixed(v, 1) + "%" });
    const rec = QM.slider(controls, { label: "Recycling <i>&rho;</i> of the non-renewable stock", min: 0, max: 95, step: 5, value: 0, fmt: (v) => v + "%" });
    const hor = QM.seg(controls, { label: "Time horizon", options: [["100", "100 years"], ["1000", "1,000 years"]], value: "100" });
    const pre = QM.btnRow(controls);
    QM.button(pre, "Deck: renewal 5%", () => { cons.set(10); ren.set(5); rec.set(0); hor.set("100", true); update(); });
    QM.button(pre, "Deck: renewal 10.1%", () => { cons.set(10); ren.set(10.1); rec.set(0); hor.set("1000", true); update(); });
    const stats = QM.stats(view, [
      { key: "net", label: "Renewable: net rate <i>g</i> &minus; <i>c</i>" },
      { key: "end", label: "Renewable stock at the end" },
      { key: "half", label: "Non-renewable halving time" },
      { key: "halfr", label: "With recycling" },
    ]);
    const cv = canvas("tall");
    view.append(cv);
    const verdict = verdictBox(view);
    let spec = {};
    const draw = QM.plot(cv, () => spec);
    const halving = (ratio) => (ratio >= 1 ? Infinity : ratio <= 0 ? 0 : Math.log(0.5) / Math.log(ratio));
    function update() {
      const c = cons.value / 100, g = ren.value / 100, rho = rec.value / 100, T = parseInt(hor.value, 10);
      const rNon = 1 - c, rRec = 1 - c * (1 - rho), rRen = 1 + g - c;
      const ptsNon = [], ptsRec = [], ptsRen = [];
      for (let t = 0; t <= T; t++) {
        ptsNon.push([t, N0 * Math.pow(rNon, t)]);
        ptsRec.push([t, N0 * Math.pow(rRec, t)]);
        ptsRen.push([t, N0 * Math.pow(rRen, t)]);
      }
      const end = N0 * Math.pow(rRen, T);
      const ymax = Math.max(N0 * 1.05, Math.min(end * 1.05, N0 * 4));
      const series = [{ points: ptsNon, color: "muted", dash: true, label: "Non-renewable" }];
      if (rho > 0) series.push({ points: ptsRec, color: "warn", label: "Non-renewable, " + rec.value + "% recycled" });
      series.push({ points: ptsRen, color: "ok", label: "Renewable, g = " + QM.fixed(ren.value, 1) + "%" });
      spec = { x: { min: 0, max: T, label: "year" }, y: { min: 0, max: ymax, label: "units available" }, series, legend: true };
      draw();
      const net = (g - c) * 100;
      stats.set("net", (net >= 0 ? "+" : "") + QM.fixed(net, 1) + "% / yr", net >= 0 ? "good" : "bad");
      stats.set("end", fmt(end, 3) + (end > N0 * 4 ? " (off the chart)" : ""), end >= N0 ? "good" : "bad");
      const hn = halving(rNon), hr = halving(rRec);
      stats.set("half", isFinite(hn) ? QM.fixed(hn, 1) + " yr" : "never", isFinite(hn) ? "bad" : "good");
      stats.set("halfr", isFinite(hr) ? QM.fixed(hr, 1) + " yr" : "never", isFinite(hr) ? (rho > 0 ? "warn" : "bad") : "good");
      let txt;
      if (g >= c) txt = "<b>The renewable stock is sustained.</b> It renews " + QM.fixed(ren.value, 1) + "% a year and loses " + QM.fixed(cons.value, 1) + "%, so it " + (g > c ? "grows by " + QM.fixed(net, 1) + "% a year (" + fmt(end, 3) + " units after " + T + " years)." : "stays exactly at " + fmt(N0, 3) + " units.") + " The non-renewable stock, with the same consumption, halves every " + (isFinite(hn) ? QM.fixed(hn, 1) + " years" : "never") + ".";
      else txt = "<b>Consumption exceeds renewal</b> by " + QM.fixed(-net, 1) + " percentage points, so even the renewable stock shrinks geometrically and halves every " + QM.fixed(halving(rRen), 1) + " years: it ends like a non-renewable resource.";
      if (rho > 0 && c > 0) txt += " Recycling " + rec.value + "% stretches the non-renewable halving time from " + QM.fixed(hn, 1) + " to " + QM.fixed(hr, 1) + " years, but the stock still tends to zero.";
      setVerdict(verdict, g >= c ? "good" : "bad", txt);
    }
    cons.onchange = ren.onchange = rec.onchange = hor.onchange = update;
    update();
  }

  /* --- 2. Four types of goods: a classifier --- */
  const GOODS = [
    { id: "bread", name: "A loaf of bread", rival: true, excl: true, why: "The lecture's example of a private good: the baker can refuse to sell it, and once you eat it nobody else can." },
    { id: "parking", name: "A parking space", rival: true, excl: true, why: "A private good in the lecture: it can be fenced or rented out, and while your car is there nobody else's can be." },
    { id: "cinema", name: "A cinema", rival: false, excl: true, why: "The lecture's club good: tickets exclude non-payers, but your watching does not use up the film for others (until the seats run out)." },
    { id: "naturepark", name: "A private nature park with an entrance fee", rival: false, excl: true, why: "A club good in the lecture: members or visitors who pay get in, and one visitor does not diminish the view for another." },
    { id: "knowledge", name: "Knowledge (a published theorem)", rival: false, excl: false, why: "A public good: anybody can use it and using it leaves it intact for everybody else." },
    { id: "streetlight", name: "Streetlights", rival: false, excl: false, why: "A public good in the lecture: you cannot stop a passer-by from seeing by its light, and the light is not used up." },
    { id: "parkquiet", name: "A public park on a quiet weekday", rival: false, excl: false, why: "A public good: open to all, and at low use one visitor does not reduce anybody else's enjoyment." },
    { id: "parkbusy", name: "A public park trampled by crowds every weekend", rival: true, excl: false, why: "The lecture's 'but also... public park': when the use of a natural place degrades it, some of its use is prevented by the use of others, so it behaves like a common good." },
    { id: "fish", name: "A wild fish stock in open water", rival: true, excl: false, why: "The archetypal common good (common-pool resource): 'we can't put a fence around moving fish stocks', and every fish landed is lost to the others." },
    { id: "quota", name: "A fish stock under enforced individual quotas", rival: true, excl: true, why: "Assigning property rights makes the stock excludable: the lecture says common goods then become private (or, for a group of member states, club) goods." },
    { id: "groundwater", name: "A groundwater basin pumped by many farms", rival: true, excl: false, why: "Ostrom's common-pool resource and her first fieldwork: what one farm pumps is lost to the others, and anybody above the basin can drill." },
    { id: "atmosphere", name: "The global atmosphere as a sink for CO₂", rival: true, excl: false, why: "Ostrom lists the global atmosphere among common-pool resources: nobody can be kept from emitting, and each tonne emitted uses up part of the limited absorption capacity." },
    { id: "forecast", name: "A public weather forecast", rival: false, excl: false, why: "Ostrom's example of a public good: one listener does not reduce what others get, and nobody is excluded." },
    { id: "daycare", name: "A daycare centre", rival: false, excl: true, why: "Ostrom's toll good (the lecture's club good): excludable by fees; within its capacity one child's place does not reduce the service to the others." },
  ];
  const GOOD_NAME = (rv, ex) => (rv ? (ex ? "Private good" : "Common good") : ex ? "Club good" : "Public good");
  function labGoods(el) {
    const { controls, view } = QM.lab(el, {
      title: "Sort the goods into the two-by-two",
      hint: "Pick an example and answer the lecture's two questions. The grid shows where your answers put it, and the verdict compares them with the course's classification.",
    });
    const sel = QM.select(controls, { label: "Example", options: GOODS.map((g) => [g.id, g.name]), value: "fish" });
    const rv = QM.seg(controls, { label: "Rivalrous: does one user's use leave less for others?", options: [["yes", "Yes"], ["no", "No"]], value: null });
    const ex = QM.seg(controls, { label: "Excludable: can users be kept out?", options: [["yes", "Yes"], ["no", "No"]], value: null });
    const btns = QM.btnRow(controls);
    let reveal = false;
    QM.button(btns, "Show the course's answer", () => { reveal = true; update(); });
    QM.button(btns, "Next example", () => {
      const i = GOODS.findIndex((g) => g.id === sel.value);
      sel.set(GOODS[(i + 1) % GOODS.length].id, true);
      reset();
    });
    const grid = h("div", { class: "rm-goods" });
    view.append(grid);
    const verdict = verdictBox(view);
    function reset() { rv.set(null, true); ex.set(null, true); reveal = false; update(); }
    function update() {
      const g = GOODS.find((x) => x.id === sel.value);
      const ans = rv.value != null && ex.value != null ? { rival: rv.value === "yes", excl: ex.value === "yes" } : null;
      grid.innerHTML = "";
      grid.append(h("div", { class: "rm-g-h" }), h("div", { class: "rm-g-h", text: "Excludable" }), h("div", { class: "rm-g-h", text: "Non-excludable" }));
      [true, false].forEach((rival) => {
        grid.append(h("div", { class: "rm-g-h rm-g-row", text: rival ? "Rivalrous" : "Non-rivalrous" }));
        [true, false].forEach((excl) => {
          const mine = ans && ans.rival === rival && ans.excl === excl;
          const right = (reveal || ans) && g.rival === rival && g.excl === excl;
          const cls = "rm-g-cell" + (mine ? " pick" : "") + (right ? " right" : "") + (rival && !excl ? " danger" : "");
          grid.append(h("div", { class: cls }, [h("b", { text: GOOD_NAME(rival, excl) }), mine ? h("span", { class: "rm-g-tag", text: "your answer" }) : null, right ? h("span", { class: "rm-g-tag ok", text: "course" }) : null]));
        });
      });
      if (!ans && !reveal) { setVerdict(verdict, "", "<b>" + esc(g.name) + ".</b> Answer both questions on the left."); return; }
      if (!ans) { setVerdict(verdict, "warn", "<b>" + esc(g.name) + ": " + GOOD_NAME(g.rival, g.excl) + ".</b> " + esc(g.why)); return; }
      const ok = ans.rival === g.rival && ans.excl === g.excl;
      let txt = "<b>" + (ok ? "Right: " : "Not quite: the course says ") + GOOD_NAME(g.rival, g.excl).toLowerCase() + ".</b> " + esc(g.why);
      if (!ok) {
        if (ans.rival !== g.rival) txt += " Check rivalry: " + (g.rival ? "one user's use does reduce what is left for the others." : "one user's use does not reduce what the others get.");
        if (ans.excl !== g.excl) txt += " Check excludability: " + (g.excl ? "users can be kept out (fences, tickets, enforced rights)." : "nobody can practically be kept out.");
      }
      setVerdict(verdict, ok ? "good" : "bad", txt);
    }
    sel.onchange = reset;
    rv.onchange = ex.onchange = update;
    update();
  }

  /* --- 3. The commons game on the small-mesh stock (Definition 8.8, Results 8.10 and 8.16) --- */
  function labCommons(el) {
    const { controls, view } = QM.lab(el, {
      title: "Share a fish stock with other fishers",
      hint: "All fishers use the exercise's small-mesh stock: catch per haul $= a + bE$ with $E$ the total effort, 10 €/kg, 876 € per haul. Choose your effort and what the others do. The curve shows your profit and the whole fishery's economic yield as you change your effort, with the others' current effort held fixed.",
    });
    const F = FIT.small, M = MESH.small, p = M.price, c = M.cost, a = F.a, b = F.b;
    const Einf = (c / p - a) / b, Emey = Einf / 2, Emsy = -a / (2 * b);
    const nS = QM.slider(controls, { label: "Number of fishers <i>n</i>", min: 2, max: 10, step: 1, value: 2 });
    const youS = QM.slider(controls, { label: "Your effort (hauls per year)", min: 0, max: 1200, step: 5, value: 655, fmt: (v) => QM.fixed(v) });
    const oth = QM.seg(controls, { label: "The other fishers", options: [["coop", "Keep the share"], ["nash", "Best response"], ["copy", "Copy you"]], value: "coop" });
    const gov = QM.seg(controls, { label: "Rules", options: [["none", "None"], ["quota", "Quota"], ["fine", "Fine"]], value: "none" });
    const fineS = QM.slider(controls, { label: "Fine per haul above the share", min: 0, max: 1500, step: 10, value: 600, fmt: (v) => QM.fixed(v) + " €" });
    const btns = QM.btnRow(controls);
    QM.button(btns, "My best response", () => { youS.set(Math.round(bestForYou())); update(); });
    QM.button(btns, "All keep the share", () => { oth.set("coop", true); youS.set(Math.round(ec())); update(); });
    QM.button(btns, "Nash equilibrium", () => { oth.set("nash", true); youS.set(Math.round(nashEach())); update(); });
    const stats = QM.stats(view, [
      { key: "you", label: "Your profit" }, { key: "other", label: "Each other fisher" },
      { key: "fleet", label: "Fishery's economic yield" }, { key: "E", label: "Total effort" }, { key: "C", label: "Total catch" },
    ]);
    const cv = canvas("tall");
    view.append(cv);
    const verdict = verdictBox(view);
    let spec = {};
    const draw = QM.plot(cv, () => spec);

    const cpue = (E) => Math.max(0, a + b * E);
    const ec = () => Emey / nS.value;
    const fine = () => (gov.value === "fine" ? fineS.value : 0);
    const penalty = (e) => fine() * Math.max(0, e - ec());
    const capped = (e) => (gov.value === "quota" ? Math.min(e, ec()) : e);
    const profit = (e, E) => e * (p * cpue(E) - c) - penalty(e);
    const fleetEY = (E) => p * E * cpue(E) - c * E;
    /* g(f) solves the first-order condition with a marginal fine f; the fine creates a kink at the share. */
    function pieces(g) {
      const e_c = ec(), g0 = Math.max(0, g(0));
      let e = g0;
      if (gov.value === "fine" && g0 > e_c) { const gf = Math.max(0, g(fine())); e = gf >= e_c ? gf : e_c; }
      return capped(e);
    }
    const br = (Eo) => pieces((f) => (c + f - p * a - p * b * Eo) / (2 * p * b));
    const brOthers = (eYou) => pieces((f) => (c + f - p * a - p * b * eYou) / (p * b * nS.value));
    const nashEach = () => pieces((f) => (c + f - p * a) / (p * b * (nS.value + 1)));
    function othersFor(eYou) {
      if (oth.value === "coop") return capped(ec());
      if (oth.value === "copy") return eYou;
      return brOthers(eYou);
    }
    function bestForYou() {
      if (oth.value === "copy") return ec();
      const n = nS.value, eo = othersFor(capped(youS.value));
      return br((n - 1) * eo);
    }
    function update() {
      const n = nS.value, eYou = capped(youS.value), eo = othersFor(eYou), E = eYou + (n - 1) * eo;
      const you = profit(eYou, E), other = profit(eo, E), fleet = fleetEY(E), share = ECO.small.eyMey / n;
      const fixedOthers = oth.value === "copy" ? null : (n - 1) * eo;
      const ptsYou = [], ptsFleet = [];
      for (let e = 0; e <= 1200; e += 10) {
        const ee = capped(e), EE = fixedOthers == null ? n * ee : ee + fixedOthers;
        ptsYou.push([e, profit(ee, EE)]);
        ptsFleet.push([e, fleetEY(EE)]);
      }
      const best = bestForYou();
      spec = {
        x: { min: 0, max: 1200, label: "your effort (hauls per year)" },
        y: { label: "€ per year", fmt: (v) => QM.fmt(v / 1000, 3, { plain: true }) + "k" },
        series: [{ points: ptsYou, color: "accent", label: "your profit" }, { points: ptsFleet, color: "tech", label: "whole fishery" }],
        marks: [{ x: ec(), label: "share", color: "ok" }, { x: best, label: "best response", color: "hi" }],
        dots: [{ x: youS.value, y: you, color: "accent", r: 6 }],
        legend: true,
      };
      draw();
      stats.set("you", euro(you), you >= share ? "good" : "bad");
      stats.set("other", euro(other), other >= share ? "good" : "bad");
      stats.set("fleet", euro(fleet), fleet >= 0.98 * ECO.small.eyMey ? "good" : fleet > 0 ? "warn" : "bad");
      stats.set("E", QM.fixed(E) + " hauls", E <= Emsy ? (E <= Emey * 1.02 ? "good" : "warn") : "bad");
      stats.set("C", tonnes(E * cpue(E)));
      const parts = [];
      parts.push("Cooperation would give each of the " + n + " fishers " + euro(share) + " (the MEY of " + euro(ECO.small.eyMey) + " shared, " + QM.fixed(ec()) + " hauls each).");
      if (oth.value === "copy") parts.push("Because the others copy you, every haul you add is also added " + (n - 1) + " times by them: you feel the full cost, and your best effort is exactly the cooperative share.");
      else if (Math.abs(best - ec()) < 3) parts.push("<b>Keeping to the share is your best response</b>" + (gov.value === "none" ? "." : gov.value === "quota" ? ": the quota caps your effort there." : ": the fine of " + QM.fixed(fineS.value) + " € per extra haul is at least the " + QM.fixed(p * Math.abs(b) * (n - 1) * ec()) + " € that each extra haul costs the others (Result 8.16)."));
      else if (best > ec()) parts.push("<b>Your best response is " + QM.fixed(best) + " hauls, more than your share</b>: the extra hauls are yours, the lower catch per haul is shared." + (gov.value === "fine" ? " The fine is below the " + QM.fixed(p * Math.abs(b) * (n - 1) * ec()) + " € needed to remove the temptation." : ""));
      if (eYou > ec() + 2) parts.push("At your " + QM.fixed(eYou) + " hauls you earn " + euro(you) + ", each other fisher " + euro(other) + ", and the fishery as a whole " + euro(fleet) + " instead of " + euro(ECO.small.eyMey) + ".");
      if (E > Emsy) parts.push("Total effort exceeds the MSY effort of " + QM.fixed(Emsy) + " hauls: the stock is overfished as well.");
      if (oth.value === "nash" && gov.value === "none") parts.push("If everybody plays best responses they end at the Nash effort of " + QM.fixed(nashEach()) + " hauls each, " + QM.fixed(n * nashEach()) + " in total $= \\frac{n}{n+1}E_\\infty$.");
      const tone = fleet >= 0.98 * ECO.small.eyMey ? "good" : E > Emsy || fleet <= 0 ? "bad" : "warn";
      setVerdict(verdict, tone, parts.join(" "));
    }
    nS.onchange = youS.onchange = oth.onchange = gov.onchange = fineS.onchange = update;
    update();
  }

  /* --- 4. The prisoner's dilemma, for prisoners and for two fishers --- */
  function labPD(el) {
    const { controls, view } = QM.lab(el, {
      title: "Find the best responses and the Nash equilibrium",
      hint: "Choose a strategy for each player. Stars mark best responses: a player's payoff gets a star if he cannot do better given the other's choice. A cell with two stars is a Nash equilibrium.",
    });
    const F = FIT.small, M = MESH.small, p = M.price, c = M.cost, a = F.a, b = F.b;
    const eC = ECO.small.eMey / 2, eD = (c - p * a) / (3 * p * b);
    const prof = (e, E) => e * (p * (a + b * E) - c);
    const mode = QM.seg(controls, { label: "Story", options: [["prison", "Two prisoners"], ["fish", "Two fishers"]], value: "prison" });
    const sa = QM.seg(controls, { label: "Player A", options: [["C", "Cooperate"], ["D", "Defect"]], value: "C" });
    const sb = QM.seg(controls, { label: "Player B", options: [["C", "Cooperate"], ["D", "Defect"]], value: "C" });
    const legend = h("p", { class: "rm-sub" });
    controls.append(legend);
    const table = h("div", { class: "table-wrap" });
    view.append(table);
    const stats = QM.stats(view, [{ key: "a", label: "Player A" }, { key: "b", label: "Player B" }, { key: "sum", label: "Both together" }]);
    const verdict = verdictBox(view);
    function payoff(x, y) {
      if (mode.value === "prison") {
        const T = { CC: [1, 1], CD: [20, 0], DC: [0, 20], DD: [5, 5] };
        return T[x + y];
      }
      const ea = x === "C" ? eC : eD, eb = y === "C" ? eC : eD, E = ea + eb;
      return [prof(ea, E), prof(eb, E)];
    }
    const better = (u, v) => (mode.value === "prison" ? u < v : u > v);
    const show = (v) => (mode.value === "prison" ? v + (v === 1 ? " year" : " years") : euro(v));
    function update() {
      const names = mode.value === "prison" ? { C: "Stay silent", D: "Confess" } : { C: "Keep the share (" + QM.fixed(eC) + " hauls)", D: "Add vessels (" + QM.fixed(eD) + " hauls)" };
      legend.innerHTML = mode.value === "prison" ? "Payoffs are years in jail: <b>lower is better</b>. Cooperate = stay silent, defect = confess." : "Payoffs are annual profit on the small-mesh stock: <b>higher is better</b>. Cooperate = half the MEY effort, defect = the Nash effort of Result 8.10.";
      const S = ["C", "D"];
      let html = '<table class="dt rm-pd"><thead><tr><th>A \\ B</th>' + S.map((y) => "<th>B: " + esc(names[y]) + "</th>").join("") + "</tr></thead><tbody>";
      let nash = [];
      S.forEach((x) => {
        html += "<tr><th>A: " + esc(names[x]) + "</th>";
        S.forEach((y) => {
          const [ua, ub] = payoff(x, y);
          const xo = x === "C" ? "D" : "C", yo = y === "C" ? "D" : "C";
          const bra = !better(payoff(xo, y)[0], ua), brb = !better(payoff(x, yo)[1], ub);
          if (bra && brb) nash.push(x + y);
          const cls = (x === sa.value && y === sb.value ? "on " : "") + (bra && brb ? "rm-nash" : "");
          html += '<td class="' + cls + '">A: ' + show(ua) + (bra ? " &#9733;" : "") + "<br>B: " + show(ub) + (brb ? " &#9733;" : "") + "</td>";
        });
        html += "</tr>";
      });
      html += "</tbody></table>";
      table.innerHTML = html;
      const [ua, ub] = payoff(sa.value, sb.value);
      const [ca, cb] = payoff("C", "C");
      stats.set("a", show(ua), better(ua, ca) ? "good" : ua === ca ? "" : "bad");
      stats.set("b", show(ub), better(ub, cb) ? "good" : ub === cb ? "" : "bad");
      stats.set("sum", show(mode.value === "prison" ? ua + ub : ua + ub), sa.value + sb.value === "CC" ? "good" : "");
      const here = sa.value + sb.value;
      let txt;
      if (nash.indexOf(here) >= 0) txt = "<b>Nash equilibrium.</b> Neither player can do better by changing alone. But both would be better off if both cooperated (" + show(ca) + " each instead of " + show(ua) + "): the dilemma.";
      else {
        const [axa] = payoff(sa.value === "C" ? "D" : "C", sb.value);
        const [, bxb] = payoff(sa.value, sb.value === "C" ? "D" : "C");
        const moves = [];
        if (better(axa, ua)) moves.push("A would switch to " + names[sa.value === "C" ? "D" : "C"].toLowerCase() + " (" + show(axa) + " instead of " + show(ua) + ")");
        if (better(bxb, ub)) moves.push("B would switch to " + names[sb.value === "C" ? "D" : "C"].toLowerCase() + " (" + show(bxb) + " instead of " + show(ub) + ")");
        txt = "<b>Not an equilibrium.</b> " + esc(moves.join("; ")) + ". Defecting is the better reply whatever the other does, so both end in the cell with two stars.";
      }
      setVerdict(verdict, nash.indexOf(here) >= 0 ? "warn" : here === "CC" ? "good" : "bad", txt);
    }
    mode.onchange = sa.onchange = sb.onchange = update;
    update();
  }

  /* --- 5. Logistic growth step by step --- */
  function labLogistic(el) {
    const { controls, view } = QM.lab(el, {
      title: "Logistic growth: the lecture's cod and your own stock",
      hint: "Defaults are the lecture's cod: $K = 5.6$ million t, $r = 0.3$, start at 1 t, no catches. The table shows the first years of $B_{t+1} = B_t + rB_t(1 - B_t/K)$.",
    });
    const rS = QM.slider(controls, { label: "Growth rate <i>r</i> (per year)", min: 0.05, max: 1, step: 0.01, value: 0.3, fmt: (v) => QM.fixed(v, 2) });
    const kS = QM.slider(controls, { label: "Carrying capacity <i>K</i> (million t)", min: 0.5, max: 10, step: 0.1, value: 5.6, fmt: (v) => QM.fixed(v, 1) + " Mt" });
    const bS = QM.slider(controls, { label: "Starting biomass", min: 0, max: 6.7, step: 0.1, value: 0, map: (v) => Math.pow(10, v), unmap: (v) => Math.log10(v), fmt: (v) => fmt(v, 2) + " t" });
    const btns = QM.btnRow(controls);
    QM.button(btns, "Lecture's cod", () => { rS.set(0.3); kS.set(5.6); bS.set(1); update(); });
    QM.button(btns, "Start at 1 million t", () => { bS.set(1e6); update(); });
    const stats = QM.stats(view, [
      { key: "msy", label: "MSY $= rK/4$" }, { key: "bmsy", label: "$B_{\\MSY} = K/2$" },
      { key: "peak", label: "Fastest growth in year" }, { key: "b50", label: "Biomass in year 50" },
    ]);
    const split = h("div", { class: "split" });
    const c1 = canvas(), c2 = canvas();
    split.append(h("div", null, [h("div", { class: "panel-title", text: "Biomass over time" }), c1]), h("div", null, [h("div", { class: "panel-title", text: "Surplus production against biomass" }), c2]));
    view.append(split);
    const tbl = h("div", { class: "table-wrap" });
    view.append(tbl);
    const verdict = verdictBox(view);
    let s1 = {}, s2 = {};
    const d1 = QM.plot(c1, () => s1), d2 = QM.plot(c2, () => s2);
    function update() {
      const r = rS.value, K = kS.value * 1e6, B0 = Math.min(bS.value, K);
      const traj = [[0, B0]];
      let B = B0, peakYear = 0, peakGrowth = -1;
      for (let t = 0; t < 200; t++) {
        const g = surplus(B, r, K);
        if (g > peakGrowth) { peakGrowth = g; peakYear = t; }
        B = stepB(B, r, K, 0).B;
        traj.push([t + 1, B]);
      }
      s1 = { x: { min: 0, max: 200, label: "year" }, y: { min: 0, max: K / 1e6 * 1.08, label: "biomass (Mt)" }, series: [{ points: traj.map(([t, v]) => [t, v / 1e6]), color: "accent" }], marks: [{ y: K / 2e6, label: "K/2", color: "muted" }] };
      const par = [];
      for (let i = 0; i <= 60; i++) { const x = (K * i) / 60; par.push([x / 1e6, surplus(x, r, K) / 1e6]); }
      s2 = { x: { min: 0, max: K / 1e6, label: "biomass (Mt)" }, y: { min: 0, max: (r * K) / 4e6 * 1.15, label: "Mt per year" }, series: [{ points: par, color: "tech" }], dots: [{ x: K / 2e6, y: (r * K) / 4e6, label: "MSY", color: "hi" }], marks: [{ x: K / 2e6, color: "muted" }] };
      d1(); d2();
      stats.set("msy", fmt((r * K) / 4, 3) + " t/yr", "hi");
      stats.set("bmsy", mt(K / 2));
      stats.set("peak", String(peakYear));
      stats.set("b50", fmt(traj[50][1], 3) + " t");
      let rows = "";
      let x = B0;
      for (let t = 0; t <= 5; t++) {
        const g = surplus(x, r, K);
        rows += "<tr><td class='num'>" + t + "</td><td class='num'>" + fmt(x, 4) + "</td><td class='num'>" + fmt(g, 4) + "</td><td class='num'>" + QM.fixed(100 * r * (1 - x / K), 2) + "%</td><td class='num'>" + fmt(x + g, 4) + "</td></tr>";
        x = x + g;
      }
      tbl.innerHTML = "<table class='dt'><thead><tr><th class='num'>Year $t$</th><th class='num'>$B_t$ (t)</th><th class='num'>Growth $rB_t(1 - B_t/K)$</th><th class='num'>Per-capita rate</th><th class='num'>$B_{t+1}$ (t)</th></tr></thead><tbody>" + rows + "</tbody></table>";
      QM.math && QM.math(tbl);
      const nearK = traj.findIndex(([, v]) => v >= 0.95 * K);
      setVerdict(verdict, "", "From " + fmt(B0, 3) + " t the stock first grows by a factor of about " + QM.fixed(1 + r * (1 - B0 / K), 2) + " a year, grows fastest (" + fmt(peakGrowth, 3) + " t in one year) in year " + peakYear + " when it passes $K/2$, and " + (nearK >= 0 ? "reaches 95% of $K$ in year " + nearK : "has not reached 95% of $K$ after 200 years") + ". The surplus production on the right is the same for every starting point: it peaks at $rK/4 = $ " + fmt((r * K) / 4, 3) + " t a year at $K/2$, whatever the history.");
    }
    rS.onchange = kS.onchange = bS.onchange = update;
    update();
  }

  /* --- 6. Harvesting the cod: constant catch against constant harvest rate (video lecture 3, slide 8) --- */
  function labHarvest(el) {
    const { controls, view } = QM.lab(el, {
      title: "What happens around MSY? Constant catch or constant effort",
      hint: "The lecture's cod ($K = 5.6$ Mt, $r = 0.3$) grows from 1 t; harvesting starts in year 100, as on the slide. Take a fixed tonnage, or a fixed share of the stock (what a constant effort does), and add a bad year to test the stability.",
    });
    const { r, K } = COD;
    const MSYv = (r * K) / 4;
    const mode = QM.seg(controls, { label: "Harvest rule", options: [["catch", "Constant catch"], ["rate", "Constant rate"]], value: "catch" });
    const cS = QM.slider(controls, { label: "Catch per year (constant catch)", min: 0, max: 700000, step: 10000, value: 420000, fmt: (v) => QM.fixed(v) + " t" });
    const hS = QM.slider(controls, { label: "Share of the stock caught per year <i>h</i>", min: 0, max: 0.4, step: 0.01, value: 0.15, fmt: (v) => QM.fixed(100 * v) + "%" });
    const shock = QM.toggle(controls, { label: "Bad year: lose 30% of the stock in year 140", value: false });
    const btns = QM.btnRow(controls);
    [200000, 420000, 600000].forEach((v) => QM.button(btns, QM.fixed(v / 1000) + "k t", () => { mode.set("catch", true); cS.set(v); update(); }));
    QM.button(btns, "h = r/2", () => { mode.set("rate", true); hS.set(0.15); update(); });
    const stats = QM.stats(view, [
      { key: "eq", label: "Stable equilibrium" }, { key: "y", label: "Sustained yield there" },
      { key: "b200", label: "Biomass in year 200" }, { key: "col", label: "Collapse" },
    ]);
    const split = h("div", { class: "split" });
    const c1 = canvas(), c2 = canvas();
    split.append(h("div", null, [h("div", { class: "panel-title", text: "Biomass over time" }), c1]), h("div", null, [h("div", { class: "panel-title", text: "Surplus production and harvest" }), c2]));
    view.append(split);
    const verdict = verdictBox(view);
    let s1 = {}, s2 = {};
    const d1 = QM.plot(c1, () => s1), d2 = QM.plot(c2, () => s2);
    function simulate(harvest) {
      let B = COD.B0;
      const pts = [[0, B]];
      let collapse = null, landed = 0;
      for (let t = 0; t < 200; t++) {
        if (shock.value && t === 140) B *= 0.7;
        const C = t >= COD.start ? harvest(B) : 0;
        const s = stepB(B, r, K, C);
        B = s.B;
        if (t === 199) landed = s.take;
        if (t >= COD.start && collapse == null && B < 1) collapse = t + 1;
        pts.push([t + 1, B]);
      }
      return { pts, collapse, landed, end: B };
    }
    function update() {
      const isCatch = mode.value === "catch", C = cS.value, hh = hS.value;
      const run = simulate(isCatch ? () => C : (B) => hh * B);
      const base = simulate(() => 0);
      s1 = {
        x: { min: 0, max: 200, label: "year" }, y: { min: 0, max: 6.1, label: "biomass (Mt)" },
        series: [{ points: base.pts.map(([t, v]) => [t, v / 1e6]), color: "muted", dash: true, label: "no catch" },
          { points: run.pts.map(([t, v]) => [t, v / 1e6]), color: "accent", label: isCatch ? QM.fixed(C / 1000) + "k t/yr" : QM.fixed(100 * hh) + "% a year" }],
        marks: [{ y: 2.8, label: "K/2", color: "muted" }, { x: COD.start, color: "muted" }].concat(shock.value ? [{ x: 140, label: "bad year", color: "bad" }] : []),
        legend: true,
      };
      const par = [];
      for (let i = 0; i <= 56; i++) { const x = (K * i) / 56; par.push([x / 1e6, surplus(x, r, K) / 1e6]); }
      const dots = [];
      let eqTxt, yTxt, tone;
      if (isCatch) {
        if (C <= MSYv && C > 0) {
          const s = Math.sqrt(Math.max(0, 1 - (4 * C) / (r * K)));
          const Bp = (K / 2) * (1 + s), Bm = (K / 2) * (1 - s);
          dots.push({ x: Bp / 1e6, y: C / 1e6, color: "ok", label: "stable" });
          if (s > 1e-6) dots.push({ x: Bm / 1e6, y: C / 1e6, color: "bad", label: "unstable" });
          eqTxt = mt(Bp); yTxt = fmt(C, 3) + " t"; tone = s > 1e-6 ? "good" : "warn";
        } else if (C === 0) { eqTxt = mt(K); yTxt = "0 t"; tone = "good"; }
        else { eqTxt = "none"; yTxt = "-"; tone = "bad"; }
      } else {
        const Bs = hh < r ? K * (1 - hh / r) : 0;
        if (Bs > 0) dots.push({ x: Bs / 1e6, y: (hh * Bs) / 1e6, color: "ok", label: "stable" });
        eqTxt = Bs > 0 ? mt(Bs) : "0 (fished out)"; yTxt = fmt(hh * Bs, 3) + " t"; tone = Bs > 0 ? "good" : "bad";
      }
      const hline = isCatch ? [[0, C / 1e6], [K / 1e6, C / 1e6]] : [[0, 0], [K / 1e6, (hh * K) / 1e6]];
      s2 = {
        x: { min: 0, max: 5.6, label: "biomass (Mt)" }, y: { min: 0, max: 0.75, label: "Mt per year" },
        series: [{ points: par, color: "tech", label: "surplus production" }, { points: hline, color: "bad", label: "harvest" }],
        dots: dots.concat([{ x: 2.8, y: MSYv / 1e6, color: "hi", r: 4 }]), legend: true,
      };
      d1(); d2();
      stats.set("eq", eqTxt, tone);
      stats.set("y", yTxt);
      stats.set("b200", mt(run.end), run.end > 1 ? "" : "bad");
      stats.set("col", run.collapse ? "year " + run.collapse : "no", run.collapse ? "bad" : "good");
      let txt;
      if (isCatch) {
        if (C > MSYv) txt = "<b>Above MSY.</b> No biomass produces " + fmt(C, 3) + " t a year (the maximum is $rK/4 = 420\\,000$ t), so the stock loses ground every year" + (run.collapse ? " and is gone in year " + run.collapse + "." : ".") + " This is the 600k line of the slide.";
        else if (Math.abs(C - MSYv) < 1) txt = "<b>Exactly MSY.</b> The two equilibria merge at $K/2 = 2.8$ Mt and the stock creeps towards it (" + mt(run.end) + " in year 200). It is only semi-stable: " + (shock.value ? (run.collapse ? "the bad year pushed it below $K/2$, the catch now exceeds the surplus, and it collapses in year " + run.collapse + "." : "after the bad year it is still above $K/2$ and holds, for now.") : "switch on the bad year to see what a single shock does.");
        else if (C === 0) txt = "No catch: the stock stays at $K$.";
        else txt = "<b>Below MSY.</b> The stock settles at the upper equilibrium " + eqTxt + " where the surplus equals the catch; the lower one (unstable) is a tipping point. " + (run.collapse ? "The bad year pushed it below the tipping point: collapse in year " + run.collapse + "." : shock.value ? "After the bad year it recovers, because it is still above the tipping point." : "");
      } else {
        if (hh >= r) txt = "<b>The harvest rate is at least $r$</b>: the stock cannot even replace what is taken at low density, and it is fished out.";
        else txt = "<b>Constant rate " + QM.fixed(100 * hh) + "%.</b> The stock settles at $K(1 - h/r) = $ " + eqTxt + " with a yield of " + yTxt + " a year" + (Math.abs(hh - r / 2) < 0.005 ? ", which is MSY: the same 420,000 t as the fixed catch, but stable." : ".") + (shock.value ? " After the bad year the catch shrinks with the stock, so the stock recovers: a constant effort is self-correcting." : " Switch on the bad year: the catch falls with the stock and the stock recovers.");
      }
      setVerdict(verdict, run.collapse ? "bad" : tone === "good" ? "good" : "warn", txt);
    }
    mode.onchange = cS.onchange = hS.onchange = shock.onchange = update;
    update();
  }

  /* --- 7. From catch and effort records to a, b and MSY (sheet "... - yield", chart "graph - CPUE v effort") --- */
  function labCpue(el) {
    const { controls, view } = QM.lab(el, {
      title: "Fit the yield-effort curve to the family records",
      hint: "The exercise's catch and effort records. Regress CPUE on effort (the trendline of the workbook), then read MSY off the parabola. Drop the years with high effort to see why MSY cannot be estimated from a lightly fished stock.",
    });
    const ds = QM.seg(controls, { label: "Workbook", options: [["small", "Small mesh"], ["large", "Large mesh"]], value: "small" });
    const cap = QM.slider(controls, { label: "Use only years with effort up to", min: 200, max: 1400, step: 10, value: 1400, fmt: (v) => QM.fixed(v) + " hauls" });
    const btns = QM.btnRow(controls);
    QM.button(btns, "All years", () => { cap.set(1400); update(); });
    QM.button(btns, "Low effort only", () => { cap.set(ds.value === "small" ? 600 : 450); update(); });
    const stats = QM.stats(view, [
      { key: "n", label: "Years used" }, { key: "a", label: "Intercept <i>a</i> (kg/haul)" }, { key: "b", label: "Slope <i>b</i> (kg/haul²)" },
      { key: "r2", label: "R²" }, { key: "e", label: "$E_{\\MSY}$" }, { key: "msy", label: "MSY" },
    ]);
    const split = h("div", { class: "split" });
    const c1 = canvas(), c2 = canvas();
    split.append(h("div", null, [h("div", { class: "panel-title", text: "CPUE against effort" }), c1]), h("div", null, [h("div", { class: "panel-title", text: "Catch against effort" }), c2]));
    view.append(split);
    const verdict = verdictBox(view);
    let s1 = {}, s2 = {};
    const d1 = QM.plot(c1, () => s1), d2 = QM.plot(c2, () => s2);
    function update() {
      const m = MESH[ds.value], all = m.data, full = FIT[ds.value];
      const used = all.filter((r) => r[2] <= cap.value);
      const f = fitCpue(used);
      const xmax = ds.value === "small" ? 2600 : 2100;
      const ok = used.length >= 3 && f.b < 0;
      const eM = ok ? -f.a / (2 * f.b) : NaN, cM = ok ? -(f.a * f.a) / (4 * f.b) : NaN;
      const dots1 = all.map((r) => ({ x: r[2], y: r[1] / r[2], color: r[2] <= cap.value ? "accent" : "line-2", r: 3.2 }));
      const dots2 = all.map((r) => ({ x: r[2], y: r[1] / 1000, color: r[2] <= cap.value ? "accent" : "line-2", r: 3.2 }));
      const line = [], parab = [], fullPar = [];
      for (let e = 0; e <= xmax; e += xmax / 80) {
        if (used.length >= 2) { line.push([e, f.a + f.b * e]); parab.push([e, (f.a * e + f.b * e * e) / 1000]); }
        fullPar.push([e, (full.a * e + full.b * e * e) / 1000]);
      }
      const ymax1 = ds.value === "small" ? 330 : 120, ymax2 = ds.value === "small" ? 260 : 75;
      s1 = { x: { min: 0, max: xmax, label: "effort (hauls per year)" }, y: { min: 0, max: ymax1, label: "CPUE (kg per haul)" }, series: [{ points: line, color: "hi", label: "fitted line" }], dots: dots1, marks: cap.value < 1400 ? [{ x: cap.value, label: "cut", color: "muted" }] : [], legend: true };
      const series2 = [{ points: parab, color: "hi", label: "fitted parabola" }];
      if (cap.value < 1400) series2.push({ points: fullPar, color: "muted", dash: true, label: "all years" });
      s2 = { x: { min: 0, max: xmax, label: "effort (hauls per year)" }, y: { min: 0, max: ymax2, label: "catch (t per year)" }, series: series2, dots: dots2.concat(ok && cM / 1000 < ymax2 * 1.5 ? [{ x: eM, y: cM / 1000, color: "hi", r: 6, label: "MSY" }] : []), legend: true };
      d1(); d2();
      stats.set("n", String(used.length));
      stats.set("a", used.length >= 2 ? QM.fixed(f.a, 2) : "-");
      stats.set("b", used.length >= 2 ? fmt(f.b, 5) : "-", f.b < 0 ? "" : "bad");
      stats.set("r2", isFinite(f.r2) ? QM.fixed(f.r2, 3) : "-");
      stats.set("e", ok ? QM.fixed(eM) + " hauls" : "none", ok ? "" : "bad");
      stats.set("msy", ok ? tonnes(cM) : "none", ok ? "hi" : "bad");
      const maxUsed = used.reduce((s, r) => Math.max(s, r[2]), 0);
      let txt, tone;
      if (!ok) { txt = "<b>No MSY can be estimated</b>: with these years the CPUE does not fall with effort (or there are too few points). Without contrast in effort the data cannot show a peak."; tone = "bad"; }
      else if (cap.value >= 1400) { txt = "<b>All " + used.length + " years:</b> CPUE = " + QM.fixed(f.a, 2) + " " + (f.b < 0 ? "&minus;" : "+") + " " + fmt(Math.abs(f.b), 5) + " &times; effort, so $E_{\\MSY} = -a/(2b)$ = " + QM.fixed(eM) + " hauls and MSY $= -a^2/(4b)$ = " + tonnes(cM) + " a year. These are the values your Excel trendline gives for the workbook's G1 and G2."; tone = "good"; }
      else {
        const dev = Math.abs(cM / ECO[ds.value].cMsy - 1);
        txt = "<b>Only years with effort up to " + QM.fixed(cap.value) + " hauls</b> (" + used.length + " years). The estimate moves to $E_{\\MSY}$ = " + QM.fixed(eM) + " hauls and MSY = " + tonnes(cM) + ", " + QM.fixed(100 * dev, 0) + "% away from the full-data value of " + tonnes(ECO[ds.value].cMsy) + "." + (eM > maxUsed ? " The peak lies beyond every effort in the data: an extrapolation, which is why MSY cannot be determined until a stock has been fished past it." : "");
        tone = dev < 0.05 ? "good" : "warn";
      }
      setVerdict(verdict, tone, txt);
    }
    ds.onchange = cap.onchange = update;
    update();
  }

  /* --- 8. Yield, revenue and cost against effort: MSY, MEY and open access (MSY MEY calculations sheet) --- */
  function labYieldEffort(el) {
    const { controls, view } = QM.lab(el, {
      title: "MSY, MEY and open access on the exercise's stocks",
      hint: "Revenue $= p\\,(aE + bE^2)$ and cost $= (c - s)E$ with $a$, $b$ from the workbook data. Defaults are Table 1 of the exercise. Move the price, the cost and a subsidy, and switch on the dolphin limit.",
    });
    const ds = QM.seg(controls, { label: "Workbook", options: [["small", "Small mesh"], ["large", "Large mesh"]], value: "small" });
    const pS = QM.slider(controls, { label: "Price <i>p</i> (€ per kg)", min: 1, max: 40, step: 0.5, value: 10, fmt: (v) => QM.fixed(v, 1) + " €" });
    const cS = QM.slider(controls, { label: "Cost <i>c</i> (€ per haul)", min: 100, max: 3000, step: 2, value: 876, fmt: (v) => QM.fixed(v) + " €" });
    const sS = QM.slider(controls, { label: "Subsidy <i>s</i> (€ per haul)", min: 0, max: 1500, step: 10, value: 0, fmt: (v) => QM.fixed(v) + " €" });
    const byc = QM.toggle(controls, { label: "Show the dolphin limit (20 per year)", value: true });
    const btns = QM.btnRow(controls);
    QM.button(btns, "Exercise values", () => { const m = MESH[ds.value]; pS.set(m.price); cS.set(m.cost); sS.set(0); update(); });
    const stats = QM.stats(view, [
      { key: "emsy", label: "$E_{\\MSY}$ (hauls)" }, { key: "cmsy", label: "Catch at MSY" }, { key: "eymsy", label: "EY at MSY" },
      { key: "emey", label: "$E_{\\MEY}$ (hauls)" }, { key: "cmey", label: "Catch at MEY" }, { key: "eymey", label: "EY at MEY" }, { key: "ebe", label: "Open access $E_{\\mathrm{BE}}$" },
    ]);
    const c1 = canvas("tall"), c2 = canvas("short");
    view.append(h("div", { class: "panel-title", text: "Revenue and cost against effort" }), c1, h("div", { class: "panel-title", text: "Economic yield against effort" }), c2);
    const verdict = verdictBox(view);
    let s1 = {}, s2 = {};
    const d1 = QM.plot(c1, () => s1), d2 = QM.plot(c2, () => s2);
    ds.onchange = () => { const m = MESH[ds.value]; pS.set(m.price); cS.set(m.cost); sS.set(0); update(); };
    function update() {
      const m = MESH[ds.value], f = FIT[ds.value], p = pS.value, cnet = cS.value - sS.value;
      const r = bioeco(f.a, f.b, p, cnet);
      const xmax = -f.a / f.b;
      const rev = [], cost = [], ey = [];
      for (let i = 0; i <= 100; i++) {
        const e = (xmax * i) / 100, C = catchAt(f, e);
        rev.push([e, (p * C) / 1000]); cost.push([e, (cnet * e) / 1000]); ey.push([e, (p * C - cnet * e) / 1000]);
      }
      const eMey = Math.max(0, r.eMey), eBe = r.eBe > 0 ? r.eBe : null;
      const ebio = TARGET.dolphins / m.bpue;
      const marks = [{ x: r.eMsy, label: "MSY", color: "accent" }];
      if (r.eMey > 0) marks.push({ x: eMey, label: "MEY", color: "ok" });
      if (eBe != null && eBe <= xmax) marks.push({ x: eBe, label: "BE", color: "bad" });
      if (byc.value && ebio <= xmax) marks.push({ x: ebio, label: "20 dolphins", color: "warn" });
      s1 = { x: { min: 0, max: xmax, label: "effort (hauls per year)" }, y: { min: 0, label: "thousand € per year" }, series: [{ points: rev, color: "tech", label: "revenue p·catch" }, { points: cost, color: "bad", label: "cost (c - s)·effort" }], marks, legend: true };
      const eyMin = Math.min(0, ...ey.map((q) => q[1]));
      s2 = { x: { min: 0, max: xmax, label: "effort (hauls per year)" }, y: { min: Math.max(eyMin, -2 * Math.max(1, r.eyMey / 1000)), label: "thousand €" }, series: [{ points: ey, color: "ok" }], marks: marks.concat([{ y: 0, color: "muted", dash: false }]), dots: r.eMey > 0 ? [{ x: eMey, y: r.eyMey / 1000, color: "ok", label: "MEY" }] : [] };
      d1(); d2();
      const ex = Math.abs(p - m.price) < 1e-9 && Math.abs(cS.value - m.cost) < 1e-9 && sS.value === 0;
      stats.set("emsy", QM.fixed(r.eMsy), "");
      stats.set("cmsy", tonnes(r.cMsy));
      stats.set("eymsy", euro(r.eyMsy));
      stats.set("emey", r.eMey > 0 ? QM.fixed(r.eMey) : "0", r.eMey > r.eMsy ? "bad" : "good");
      stats.set("cmey", r.eMey > 0 ? tonnes(r.cMey) : "-");
      stats.set("eymey", r.eMey > 0 ? euro(r.eyMey) : "loss", r.eMey > 0 ? "good" : "bad");
      stats.set("ebe", eBe != null ? QM.fixed(eBe) : "never", eBe != null && eBe > r.eMsy ? "bad" : "");
      let txt;
      if (r.eMey <= 0) txt = "<b>No effort pays:</b> even the first haul costs more than it brings in ($c \\geq ap$). The fishery would not operate without subsidies.";
      else {
        txt = "MEY needs <b>" + QM.fixed(r.eMey) + " hauls</b>, " + (r.eMey < r.eMsy ? QM.fixed(100 * (1 - r.eMey / r.eMsy)) + "% less than the MSY effort of " + QM.fixed(r.eMsy) : "more than the MSY effort of " + QM.fixed(r.eMsy)) + ", and earns " + euro(r.eyMey) + " against " + euro(r.eyMsy) + " at MSY. Open access would run to " + (eBe != null ? QM.fixed(eBe) + " hauls ($= 2E_{\\MEY}$)" : "unlimited effort") + ", where the profit is zero.";
        if (sS.value > 0) txt += " The subsidy of " + QM.fixed(sS.value) + " € per haul makes effort cheaper: " + (cnet < 0 ? "it exceeds the cost, so MEY lies <b>beyond MSY</b>, the slide's 'MEY can be &gt; MSY if there are external revenues'." : "MEY and BE move to the right.");
        if (byc.value) txt += " The dolphin allowance caps effort at " + QM.fixed(ebio) + " hauls (" + (ebio < r.eMey ? "<b>binding before MEY</b>: the red-line case, mitigation needed" : ebio < r.eMsy ? "between MEY and MSY" : "not binding below MSY") + ").";
        if (ex) txt += " These are the exercise values: compare with the sheet's <code>effort_MEY</code> and <code>EY_MEY</code>.";
      }
      setVerdict(verdict, r.eMey <= 0 || r.eMey > r.eMsy ? "bad" : "good", txt);
    }
    pS.onchange = cS.onchange = sS.onchange = byc.onchange = update;
    update();
  }

  /* --- 9. The exercise's trade-offs: two meshes, four limits, one Pareto front ('fisheries assessment' sheet) --- */
  function labTradeoff(el) {
    const { controls, view } = QM.lab(el, {
      title: "Choose a fishing strategy: hauls of each mesh size per year",
      hint: "Each dot on the chart is one strategy (steps of 50 hauls): green dots meet all limits (each mesh at or below its MSY effort, food, dolphins, 2,920 hauls a year), grey dots break at least one. The line is the Pareto front of the green dots for economic yield against dolphins. The big dot is your choice.",
    });
    const es = QM.slider(controls, { label: "Small-mesh hauls per year", min: 0, max: 2400, step: 5, value: 875, fmt: (v) => QM.fixed(v) });
    const el2 = QM.slider(controls, { label: "Large-mesh hauls per year", min: 0, max: 1900, step: 5, value: 585, fmt: (v) => QM.fixed(v) });
    const food = QM.slider(controls, { label: "Food-security floor", min: 0, max: 250, step: 5, value: 100, fmt: (v) => v + " t" });
    const dol = QM.slider(controls, { label: "Dolphin allowance per year", min: 0, max: 40, step: 1, value: 20 });
    const round = QM.toggle(controls, { label: "Count dolphins as the workbook does (round up per mesh)", value: true });
    const btns = QM.btnRow(controls);
    const setE = (s, l) => { es.set(Math.round(s)); el2.set(Math.round(l)); update(); };
    QM.button(btns, "Both at MEY", () => setE(ECO.small.eMey, ECO.large.eMey));
    QM.button(btns, "Both at MSY", () => setE(ECO.small.eMsy, ECO.large.eMsy));
    QM.button(btns, "Small at MEY only", () => setE(ECO.small.eMey, 0));
    QM.button(btns, "Large at MEY only", () => setE(0, ECO.large.eMey));
    const stats = QM.stats(view, [{ key: "c", label: "Catch" }, { key: "ey", label: "Economic yield" }, { key: "d", label: "Dolphins" }, { key: "h", label: "Hauls" }]);
    const meters = h("div", { class: "meter" });
    view.append(meters);
    const cv = canvas("tall");
    view.append(cv);
    const verdict = verdictBox(view);
    let spec = {};
    const draw = QM.plot(cv, () => spec);
    function evalPlan(s, l) {
      const A = meshAt("small", s), B = meshAt("large", l);
      const d = round.value ? A.dolUp + B.dolUp : A.dol + B.dol;
      const checks = {
        msyS: s <= ECO.small.eMsy + 1e-6, msyL: l <= ECO.large.eMsy + 1e-6,
        food: A.c + B.c >= food.value * 1000 - 1e-6, dol: d <= dol.value + 1e-9, cap: s + l <= TARGET.hauls,
      };
      return { s, l, c: A.c + B.c, ey: A.ey + B.ey, dExp: A.dol + B.dol, d, checks, ok: Object.values(checks).every(Boolean) };
    }
    function update() {
      const pts = [];
      for (let s = 0; s <= 2400; s += 50) for (let l = 0; l <= 1900; l += 50) pts.push(evalPlan(s, l));
      const feas = pts.filter((q) => q.ok).sort((x, y) => x.dExp - y.dExp || y.ey - x.ey);
      const front = [];
      let best = -Infinity;
      feas.forEach((q) => { if (q.ey > best + 1e-6) { best = q.ey; front.push(q); } });
      const cur = evalPlan(es.value, el2.value);
      const dots = pts.map((q) => ({ x: q.dExp, y: q.ey / 1e6, color: q.ok ? "ok" : "line-2", r: q.ok ? 2.6 : 1.8 }));
      dots.push({ x: cur.dExp, y: cur.ey / 1e6, color: cur.ok ? "accent" : "bad", r: 7, label: "your plan" });
      spec = {
        x: { min: 0, max: 60, label: "expected dolphins per year (hauls × BPUE)" }, y: { min: -0.6, max: 1.4, label: "economic yield (million €)" },
        series: [{ points: front.map((q) => [q.dExp, q.ey / 1e6]), color: "accent", width: 2.4, label: "Pareto front", step: true }],
        marks: [{ x: dol.value, label: "allowance", color: "warn" }],
        dots, legend: true,
      };
      draw();
      stats.set("c", tonnes(cur.c), cur.checks.food ? "good" : "bad");
      stats.set("ey", euro(cur.ey), cur.ey > 0 ? "" : "bad");
      stats.set("d", (round.value ? String(cur.d) : fmt(cur.d, 3)) + " (expected " + fmt(cur.dExp, 3) + ")", cur.checks.dol ? "good" : "bad");
      stats.set("h", QM.fixed(cur.s + cur.l), cur.checks.cap ? "good" : "bad");
      meters.innerHTML = "";
      meters.append(
        meterRow("Food", cur.c / 1000, Math.max(260, food.value * 1.3), food.value, fmt(cur.c / 1000, 3) + " t", cur.checks.food ? "ok" : "bad"),
        meterRow("Dolphins", cur.d, Math.max(40, dol.value * 1.3), dol.value, (round.value ? cur.d : fmt(cur.d, 3)) + " / " + dol.value, cur.checks.dol ? "ok" : "bad"),
        meterRow("Small mesh", cur.s, 2600, ECO.small.eMsy, QM.fixed(cur.s) + " / " + QM.fixed(ECO.small.eMsy), cur.checks.msyS ? "ok" : "bad"),
        meterRow("Large mesh", cur.l, 2100, ECO.large.eMsy, QM.fixed(cur.l) + " / " + QM.fixed(ECO.large.eMsy), cur.checks.msyL ? "ok" : "bad"),
        meterRow("Capacity", cur.s + cur.l, 4300, TARGET.hauls, QM.fixed(cur.s + cur.l) + " / " + QM.fixed(TARGET.hauls), cur.checks.cap ? "ok" : "bad")
      );
      const fails = [];
      if (!cur.checks.msyS) fails.push("the small-mesh stock is fished beyond its MSY effort (" + QM.fixed(ECO.small.eMsy) + " hauls)");
      if (!cur.checks.msyL) fails.push("the large-mesh stock is fished beyond its MSY effort (" + QM.fixed(ECO.large.eMsy) + " hauls)");
      if (!cur.checks.food) fails.push("the catch of " + fmt(cur.c / 1000, 3) + " t is below the food floor of " + food.value + " t");
      if (!cur.checks.dol) fails.push(cur.d + " dolphins exceed the allowance of " + dol.value);
      if (!cur.checks.cap) fails.push("more hauls than the boat can make (" + TARGET.hauls + ")");
      const top = feas.reduce((m, q) => (q.ey > m.ey ? q : m), { ey: -Infinity });
      let txt;
      if (!feas.length) txt = "<b>No strategy meets all limits.</b> Then the exercise's last question applies: which dimensions can you meet, and what would mitigation (a lower BPUE) change?";
      else if (cur.ok) {
        const dominated = feas.some((q) => q.ey > cur.ey + 1 && q.dExp <= cur.dExp + 1e-9);
        txt = "<b>Feasible.</b> " + fmt(cur.c / 1000, 3) + " t of fish, " + euro(cur.ey) + " a year and " + (round.value ? cur.d : fmt(cur.d, 3)) + " dolphins. " + (dominated ? "Some green strategy earns more without catching more dolphins: you are below the Pareto front." : "You are on (or very near) the Pareto front: more profit would cost dolphins.") + " The most profitable feasible strategy on the grid is " + QM.fixed(top.s) + " small and " + QM.fixed(top.l) + " large hauls (" + euro(top.ey) + "), essentially both meshes at MEY.";
      } else txt = "<b>Not feasible:</b> " + fails.join("; ") + ".";
      setVerdict(verdict, cur.ok ? "good" : "bad", txt);
    }
    es.onchange = el2.onchange = food.onchange = dol.onchange = round.onchange = update;
    update();
  }

  /* --- 10. Criticality space (Graedel et al. 2015, Figs. 2, 4A and 5) --- */
  function labCriticality(el) {
    const { controls, view } = QM.lab(el, {
      title: "Explore the criticality space",
      hint: "Twenty metals placed with values read off the paper's Figs. 4A and 5 (global level, 2008; approximate, about ±3 points). Pick a two-axis view as in Fig. 5, and a metal to inspect. Below, build a national supply-risk score from its indicators with equal weights.",
    });
    const view2 = QM.seg(controls, { label: "View (as in Fig. 5)", options: [["A", "SR vs VSR"], ["B", "SR vs EI"], ["C", "EI vs VSR"]], value: "A" });
    const pick = QM.select(controls, { label: "Metal", options: METALS.map((m) => [m.sym, m.sym + ", " + m.name]), value: "In" });
    const g = QM.group(controls, "National supply risk from its indicators");
    const ind = [
      ["dt", "Depletion time", 80], ["cf", "Companion metal fraction", 60], ["ppi", "Policy potential index", 40],
      ["hdi", "Human development index", 20], ["wgi", "WGI political stability", 50], ["gsc", "Global supply concentration", 90],
    ].map(([k, label, v]) => [k, QM.slider(g, { label, min: 0, max: 100, step: 5, value: v })]);
    const I = Object.fromEntries(ind);
    const stats = QM.stats(view, [
      { key: "sr", label: "Supply risk" }, { key: "ei", label: "Environmental implications" }, { key: "vsr", label: "Vulnerability" },
      { key: "reg", label: "Region (cut at 50)" }, { key: "dist", label: "Distance to (100, 100, 100)" },
    ]);
    const cv = canvas("tall");
    view.append(cv);
    const leg = h("div", { class: "legend" });
    Object.keys(GROUPS).forEach((k) => leg.append(h("span", null, [h("i", { style: "height:10px;width:10px;border-radius:50%;background:" + GROUPS[k][1] }), GROUPS[k][0]])));
    view.append(leg);
    const verdict = verdictBox(view);
    const agg = h("div", { class: "panel" });
    view.append(agg);
    let spec = {};
    const draw = QM.plot(cv, () => spec);
    const AX = { A: ["sr", "vsr", "supply risk (long-term)", "vulnerability to supply restriction (global)"], B: ["sr", "ei", "supply risk (long-term)", "environmental implications"], C: ["ei", "vsr", "environmental implications", "vulnerability to supply restriction (global)"] };
    function region(m) {
      const s = m.sr >= 50, e = m.ei >= 50, v = m.vsr >= 50;
      if (!s && !e && !v) return ["opportunity for users", "good"];
      if (s && !e && !v) return ["opportunity for suppliers", ""];
      if (!s && e && v) return ["danger for suppliers", "warn"];
      if (s && e && v) return ["danger for users", "bad"];
      return ["between the named corners (" + [s ? "SR" : null, e ? "EI" : null, v ? "VSR" : null].filter(Boolean).join(", ") + " high)", ""];
    }
    function update() {
      const [kx, ky, lx, ly] = AX[view2.value];
      const sel = METALS.find((m) => m.sym === pick.value);
      const dots = METALS.map((m) => ({ x: m[kx], y: m[ky], color: GROUPS[m.group][1], r: m === sel ? 7.5 : 4.5, label: m.sym }));
      spec = { x: { min: 0, max: 100, label: lx }, y: { min: 0, max: 100, label: ly }, series: [], dots, bands: [{ x0: 50, x1: 100, color: "warn", alpha: 0.07 }, { y0: 50, y1: 100, color: "warn", alpha: 0.07 }] };
      draw();
      const [reg, tone] = region(sel);
      const dist = Math.sqrt((100 - sel.sr) ** 2 + (100 - sel.ei) ** 2 + (100 - sel.vsr) ** 2);
      stats.set("sr", String(sel.sr), sel.sr >= 50 ? "bad" : "");
      stats.set("ei", String(sel.ei), sel.ei >= 50 ? "bad" : "");
      stats.set("vsr", String(sel.vsr), sel.vsr >= 50 ? "bad" : "");
      stats.set("reg", reg, tone);
      stats.set("dist", QM.fixed(dist, 0));
      const ranked = METALS.map((m) => [m.sym, Math.sqrt((100 - m.sr) ** 2 + (100 - m.ei) ** 2 + (100 - m.vsr) ** 2)]).sort((x, y) => x[1] - y[1]).slice(0, 4).map((q) => q[0]);
      setVerdict(verdict, tone, "<b>" + esc(sel.name) + " (" + sel.sym + "):</b> " + (METAL_NOTES[sel.sym] ? esc(METAL_NOTES[sel.sym]) : "in " + esc(GROUPS[sel.group][0].toLowerCase()) + "; read its position against the three axes.") + " Closest to the danger corner among these twenty: " + ranked.join(", ") + " (the paper names rhodium, silver and thallium as closest; the distance is our teaching aid, the paper uses no single score).");
      const v = (k) => I[k].value;
      const gte = (v("dt") + v("cf")) / 2, sr = (v("ppi") + v("hdi")) / 2, gp = (v("wgi") + v("gsc")) / 2;
      agg.innerHTML = "<div class='panel-title'>Equal-weight aggregation (Definition 8.32)</div><p class='rm-sub'>Geological, technological, economic: (" + v("dt") + " + " + v("cf") + ")/2 = <b>" + QM.fixed(gte, 1) + "</b>. Social and regulatory: (" + v("ppi") + " + " + v("hdi") + ")/2 = <b>" + QM.fixed(sr, 1) + "</b>. Geopolitical: (" + v("wgi") + " + " + v("gsc") + ")/2 = <b>" + QM.fixed(gp, 1) + "</b>.</p><p class='rm-sub'>National supply risk = (" + QM.fixed(gte, 1) + " + " + QM.fixed(sr, 1) + " + " + QM.fixed(gp, 1) + ")/3 = <b>" + QM.fixed((gte + sr + gp) / 3, 1) + "</b>. At the global level only the first component counts: long-term supply risk <b>" + QM.fixed(gte, 1) + "</b>.</p>";
    }
    view2.onchange = pick.onchange = update;
    ind.forEach(([, s]) => (s.onchange = update));
    update();
  }

  QM.boot("resource-management", {
    renewal: labRenewal, goods: labGoods, commons: labCommons, pd: labPD, logistic: labLogistic,
    harvest: labHarvest, cpue: labCpue, yieldeffort: labYieldEffort, tradeoff: labTradeoff, criticality: labCriticality,
  }, QUIZ);
})();
