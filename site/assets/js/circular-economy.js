/* Week 11, Circular economy: the quiz bank and the interactive labs of this page.
   Slide numbers refer to the deck "12100 - E24 - Videos - McAloone" (87 slides, four lectures).
   Values marked ILLUSTRATIVE are this page's own teaching values, not course data. */
(function () {
  "use strict";
  const h = QM.h;
  const fmt = QM.fmt;

  /* =====================================================================
     Data from the course material
     ===================================================================== */
  // Lecture 1, slide 6 ("How we're doing in the linear economy"; Global e-waste monitor 2017; Tickner et al. 2016)
  const EWASTE = { generatedMt: 44.7, collectedShare: 0.20, smartphoneRecoveryBnUSD: 11.5, goldOre: 5, goldPcb: 575 };
  // Lecture 1, slide 8 (car utilisation; Ellen MacArthur Foundation, based on EU Commission)
  const CAR = { parked: 0.92, congestion: 0.01, parking: 0.016, driving: 0.05, seats: 5, occupancy: 1.5 };
  // Lecture 4, slide 84 ("Completing the picture: tackling the overlooked emissions")
  const NETZERO = { energy: 0.55, products: 0.45, ceShare: 0.45, otherShare: 0.55 };
  // AutoNova example case, "Key Information" box
  const E2 = { km: 225000, years: 15, seats: 5, refFlow: 1 };

  // Lecture 2, slide 26: the four circularity patterns with the slide's two-word translations
  const PATTERNS = [
    ["narrow", "Narrow (use less)"],
    ["slow", "Slow (use longer)"],
    ["close", "Close (use again)"],
    ["regen", "Regenerate (make clean)"],
  ];

  // Lecture 3, slide 59: Circular Strategies Scanner (Blomsma et al., 2019). Names exactly as on the slide.
  // The "plain" texts are this page's short readings, not the paper's definitions.
  const SCANNER = [
    { key: "reinvent", block: "Reinvent", sub: "strive for full decoupling (change of paradigm)", groups: [
      { name: "", items: [["Reinvent", "Rethink the whole way the need is met, aiming at full decoupling."]] },
    ] },
    { key: "rethink", block: "Rethink and reconfigure", sub: "Business model or value generation architecture", groups: [
      { name: "Result and performance", items: [
        ["Result or performance agreements", "The customer pays for an outcome, the provider keeps the product."],
        ["Activities management agreements", "The provider runs an activity for the customer."],
      ] },
      { name: "Access and availability", items: [
        ["Sharing / pooling platforms", "Many users share the same products."],
        ["Temporary contract-based services", "Renting or leasing for a period."],
      ] },
      { name: "Long life products", items: [
        ["Lifetime products", "1st life: sell a product built to last."],
        ["Buy back schemes / agreements", "2nd life: the producer buys the product back."],
        ["Direct reuse", "2nd life: the product is passed on as it is."],
      ] },
    ] },
    { key: "restore", block: "Restore, reduce & avoid", sub: "impacts in the areas of raw materials & sourcing, manufacturing, product use & operation", groups: [
      { name: "Raw materials & sourcing", items: [
        ["renewables", "Inputs from renewable sources."],
        ["recyclable materials", "Choose materials that can be recycled later."],
        ["secondary source sourcing", "Buy recycled or reused input instead of virgin."],
        ["restorative sourcing", "Sourcing that repairs damage, such as collecting waste from nature."],
        ["non-toxic & benign materials", "Avoid substances that poison the loops."],
        ["lowest suitable grade", "Do not use a higher material quality than the function needs."],
      ] },
      { name: "Manufacturing", items: [
        ["lean manufacturing & cleaner production", "Less scrap, energy and emissions in production."],
        ["rework (pre-user refurbish or remanufacturing)", "Fix faulty output before it reaches a user."],
        ["recycle (pre-user)", "Recycle production scrap."],
        ["cascade (industrial symbiosis)", "One factory's by-product is another's input."],
        ["recover (energy recovery, composting)", "Get energy or compost from production residues."],
      ] },
      { name: "Product use & operation", items: [
        ["product longevity", "The product lasts long in its first use."],
        ["low consumables (energy, water, materials)", "The product needs little while it runs."],
        ["Use idle product capacity", "Fill the hours and seats that stand empty."],
      ] },
    ] },
    { key: "parts", block: "Recirculate parts & products", sub: "value falls from top to bottom", groups: [
      { name: "Extend existing use-cycle", items: [
        ["upgrade", "Bring the product up to date for the same user."],
        ["repair & maintenance", "Keep it working or make it work again."],
      ] },
      { name: "Extend to new use-cycles", items: [
        ["reuse", "A new user takes the product as it is."],
        ["refurbish", "Clean and restore it for a new user."],
        ["remanufacture", "Rebuild it industrially to a like-new specification."],
        ["repurpose", "Use the product or part for a different function."],
      ] },
    ] },
    { key: "materials", block: "Recirculate materials", sub: "value falls from top to bottom; cascade and recover: effective application in end-of-life", groups: [
      { name: "", items: [
        ["recycle (chemical & physical recycling)", "Turn used material into new material."],
        ["cascade (to other product system)", "Use the material in another, less demanding product."],
        ["recover (energy recovery / composting)", "Get energy or compost from what is left."],
      ] },
    ] },
  ];

  // Lecture 4, slides 66 to 81: the eight ready2LOOP dimensions (slide titles) and the example shown after each
  const DIMS = [
    ["Strategy & Business Model Innovation", "Mobike"],
    ["Product & Service Innovation", "RePack"],
    ["Manufacturing & Value Chain", "Carlsberg Green Fibre Bottle"],
    ["Technology & Data", "WasteIQ"],
    ["Use, Support & Maintenance", "Konecranes"],
    ["Takeback & End-of-Life Strategies", "Refurb"],
    ["Policy & Market", "Copenhagen Village"],
    ["Organisation", "Bose"],
  ];

  /* =====================================================================
     Quiz bank: one entry per data-quiz block. Every option is [html, correct, why].
     ===================================================================== */
  const QUIZ = {
    "linear-economy": [
      { q: "Which sequence does the lecture use for the linear economy?", options: [
        ["Take, make, use, dispose", true, "These are the four words written under the bar labelled 'Linear economy' on the slide."],
        ["Narrow, slow, close, regenerate", false, "Those are the four circularity patterns of lecture 2, the answer to the linear economy, not its description."],
        ["Reduce, reuse, recycle, recover", false, "A well-known waste hierarchy, but not the wording of the linear economy slide."],
        ["Mine, refine, sell, recycle", false, "A linear economy does not end in recycling; the slide ends with 'dispose'."],
      ] },
      { q: "According to the slide, a typical European car is parked for what share of the time?", options: [
        ["92%", true, "Parked 92%, driving 5%, looking for parking 1.6%, sitting in congestion 1%."],
        ["5%", false, "5% is the share of time the car is actually driving."],
        ["30%", false, "30% is the share of seats filled on a trip (1.5 of 5), not a share of time."],
        ["80%", false, "80% is roughly the share of e-waste that is not properly collected, a different slide."],
      ] },
      { q: "A car drives 5% of the time and carries on average 1.5 people in 5 seats. What share of its seat capacity is carrying a person at an average moment?", options: [
        ["1.5%", true, "$0.05 \\times (1.5/5) = 0.05 \\times 0.30 = 0.015$. Time share times seat share."],
        ["30%", false, "That is only the seat share $1.5/5$. It ignores that the car stands still 95% of the time."],
        ["5%", false, "That is only the driving time share. It ignores that 3.5 of the 5 seats are empty."],
        ["7.5%", false, "That is $0.05 \\times 1.5$. The 1.5 people must first be divided by the 5 seats."],
      ] },
      { q: "Which work does lecture 1 cite for the 'urgent need for radically different measures'?", options: [
        ["Meadows et al. (1972), <i>The Limits to Growth</i>", true, "The slide shows the book cover and a model run with falling resources, credited to Meadows et al., 1972."],
        ["Blomsma et al. (2019)", false, "That paper is the source of the Circular Strategies Scanner in lecture 3."],
        ["The Global E-waste Monitor (2017)", false, "That is the source of the 44.7 million tonnes and the 20% on the e-waste slide."],
        ["Pigosso and McAloone (2021)", false, "That article describes the ready2LOOP readiness tool of lecture 4."],
      ] },
      { q: "Lecture 1 ends with a sentence about design. What is its message?", options: [
        ["We designed these problems, so we can and must also design the solutions", true, "The closing slide reads: 'We designed these problems. We can and MUST also design the solutions!'"],
        ["Design has little influence on resource use compared with consumer behaviour", false, "The lecture says the opposite: the problems were designed, and design is where the solutions come from."],
        ["Recycling technology will solve the resource problem without changes in design", false, "The module treats recycling as the outermost loop; the lecture puts the weight on designing products and systems differently."],
        ["Growth can continue unchanged if energy becomes renewable", false, "Lecture 4 shows that 45% of emissions come from products, which renewable energy alone does not address."],
      ] },
    ],
    "urban-mine": [
      { q: "How much e-waste was generated globally according to the slide (Global E-waste Monitor, 2017)?", options: [
        ["44.7 million tonnes", true, "44.7 million tonnes, of which 20% is collected and recycled under appropriate conditions."],
        ["8.3 billion tonnes", false, "That is the plastic produced since 1950, from the plastics slide."],
        ["11.5 million tonnes", false, "11.5 is the recovery potential in billion dollars for smartphones, not a mass."],
        ["575 million tonnes", false, "575 is grams of gold per tonne of e-waste PCBs, not a mass of waste."],
      ] },
      { q: "With 5 g of gold per tonne of ore and 575 g per tonne of e-waste PCBs, how many tonnes of ore hold as much gold as one tonne of PCBs?", options: [
        ["115 tonnes", true, "$575 / 5 = 115$. The circuit boards are 115 times richer."],
        ["570 tonnes", false, "That is the difference $575 - 5$. The question asks for a ratio."],
        ["2875 tonnes", false, "That is the product $575 \\times 5$. Divide instead."],
        ["0.0087 tonnes", false, "That is $5/575$, the ratio upside down: tonnes of PCBs per tonne of ore."],
      ] },
      { q: "If 20% of 44.7 million tonnes of e-waste is collected and recycled under appropriate conditions, how much is <em>not</em>?", options: [
        ["About 35.8 million tonnes", true, "$0.80 \\times 44.7 = 35.76$ million tonnes."],
        ["About 8.9 million tonnes", false, "That is the 20% that <em>is</em> collected: $0.20 \\times 44.7 = 8.94$."],
        ["About 24.7 million tonnes", false, "That subtracts 20 from 44.7. The 20 is a percentage, not million tonnes."],
        ["About 22.4 million tonnes", false, "That is half of 44.7; the uncollected share is 80%, not 50%."],
      ] },
      { q: "How many tonnes of e-waste PCBs contain 1 kg of gold, at 575 g per tonne?", options: [
        ["About 1.74 tonnes", true, "$1000 \\unit{g} / 575 \\unit{g/t} = 1.74 \\unit{t}$. From ore it would take $1000/5 = 200 \\unit{t}$."],
        ["About 200 tonnes", false, "That is the answer for ore at 5 g per tonne."],
        ["About 0.575 tonnes", false, "That multiplies instead of dividing: the grams wanted must be divided by the grams per tonne."],
        ["About 575 tonnes", false, "575 g is in one tonne, so 1000 g is in a little under two tonnes."],
      ] },
      { q: "What does the 11.5 billion dollars on the slide refer to?", options: [
        ["The recovery potential of materials through recycling, for smartphones", true, "The slide's label is 'recovery potential of materials through recycling for smartphones'."],
        ["The yearly value of the circular economy in Europe", false, "That promise is 1.8 trillion euros per year (McKinsey and Ellen MacArthur Foundation)."],
        ["The value of all gold in the 44.7 million tonnes of e-waste", false, "The slide does not give that number, and the 575 g per tonne applies to PCBs only, not to all e-waste."],
        ["The cost of collecting e-waste under appropriate conditions", false, "It is a potential value to recover, not a cost."],
      ] },
    ],
    "plastics-rebound": [
      { q: "What share of all plastic ever made has been recycled, according to the slide?", options: [
        ["9%", true, "'Only 9% of all plastic ever made has been recycled', out of 8.3 billion tonnes produced since 1950."],
        ["20%", false, "20% is the share of e-waste collected and recycled under appropriate conditions."],
        ["45%", false, "45% belongs to the net-zero slide (share of emissions from products)."],
        ["92%", false, "92% is the share of time a typical European car is parked."],
      ] },
      { q: "8.3 billion tonnes of plastic have been produced and 9% has been recycled. How much has been recycled?", options: [
        ["About 0.75 billion tonnes", true, "$0.09 \\times 8.3 = 0.747$ billion tonnes."],
        ["About 7.55 billion tonnes", false, "That is the 91% that was never recycled."],
        ["About 0.92 billion tonnes", false, "That divides 8.3 by 9. Take 9 percent, which is times 0.09."],
        ["About 74.7 billion tonnes", false, "Multiplying by 9 instead of 0.09 gives more plastic than was ever made."],
      ] },
      { q: "A new design uses 30% less material per product, and sales grow by 50% because the product became cheaper. Total material use ...", options: [
        ["rises by 5%", true, "$(1-0.30)(1+0.50) = 0.7 \\times 1.5 = 1.05$. The rebound more than cancels the saving."],
        ["falls by 30%", false, "That is the saving per product only; it ignores the 50% more products."],
        ["rises by 20%", false, "That adds the percentages ($50 - 30$). Factors multiply: $0.7 \\times 1.5$."],
        ["falls by 15%", false, "That would be $0.3 \\times 0.5$, which is not how the two effects combine."],
      ] },
      { q: "A product becomes 30% more material-efficient per unit. How much may sales grow before the total saving is gone?", options: [
        ["About 43%", true, "Break-even is $g = e/(1-e) = 0.3/0.7 = 0.429$."],
        ["30%", false, "$0.7 \\times 1.3 = 0.91$: at 30% growth, 9% of the saving is still left."],
        ["70%", false, "$0.7 \\times 1.7 = 1.19$: that is far beyond break-even."],
        ["About 23%", false, "That is $0.3/1.3$. The remaining share per unit is $0.7$, so divide by $0.7$."],
      ] },
      { q: "Why is the rebound effect relevant when you propose a circular strategy in the exercise?", options: [
        ["It is a typical unintended consequence that can prevent the expected improvement", true, "Exercise question 4c asks for 'one condition, trade-off, or unintended consequence'; more consumption in response to the strategy is the standard example."],
        ["It is one of the four circularity patterns", false, "The patterns are narrow, slow, close and regenerate. Rebound is a risk to all of them."],
        ["It is one of the eight readiness dimensions of ready2LOOP", false, "The dimensions describe company capabilities; rebound is not among them."],
        ["It means that recycled material always has a lower quality", false, "That is downcycling, a different issue. Rebound is about consumption growing in response to an improvement."],
      ] },
    ],
    "definition": [
      { q: "Which definition of a circular economy does the course use (Ellen MacArthur Foundation)?", options: [
        ["An economy that provides multiple value creation mechanisms, which are decoupled from consumption of finite resources", true, "This is the quotation on the definition slide, credited to the Ellen MacArthur Foundation."],
        ["An economy in which all waste is recycled into new products", false, "Recycling is only one loop, and the definition speaks of value creation and decoupling, not of waste."],
        ["An economy that grows without using any energy", false, "The definition concerns finite resources and value creation; it does not claim zero energy use."],
        ["An economy in which products are taken, made, used and disposed of efficiently", false, "That is still the linear economy, only done efficiently."],
      ] },
      { q: "What does 'decoupling' mean in this module?", options: [
        ["Value creation is no longer tied to resource consumption", true, "The slides repeat it twice: 'decoupling value creation from resource consumption'."],
        ["Producers are no longer responsible for products after the sale", false, "Circular strategies usually increase the producer's involvement after the sale (take-back, service)."],
        ["Separating materials at end of life so they can be recycled", false, "That is disassembly or sorting. Decoupling is about the link between value and resource use."],
        ["Splitting the life cycle into separate system boundaries", false, "Decoupling is an economic idea, not a modelling step in an assessment."],
      ] },
      { q: "The slide 'The promise of the circular economy' gives a value of ...", options: [
        ["1.8 trillion euros per year", true, "Written inside the green ring, credited to McKinsey and the Ellen MacArthur Foundation."],
        ["11.5 billion dollars per year", false, "That is the recovery potential for smartphones on the e-waste slide."],
        ["44.7 billion euros per year", false, "44.7 is million tonnes of e-waste, not money."],
        ["1.8 billion euros per year", false, "The unit is trillion, a thousand times more."],
      ] },
      { q: "In the butterfly diagram, which technical loop is the innermost one, closest to 'Use'?", options: [
        ["Service", true, "The loops on the technical side run service, refurbish, parts harvesting, recycle from the inside out."],
        ["Recycle", false, "Recycle is the outermost technical loop; it goes all the way back to 'Make'."],
        ["Composting", false, "Composting is on the biological side of the diagram, and it is the outermost loop there."],
        ["Parts harvesting", false, "Parts harvesting is the third loop, outside service and refurbish."],
      ] },
      { q: "A company's sales grow from 100 to 120 million euros while its material use falls from 50,000 to 42,000 tonnes. What happened to material use per million euros?", options: [
        ["It fell from 500 to 350 tonnes, a 30% drop", true, "$50\\,000/100 = 500$ and $42\\,000/120 = 350$; $350/500 = 0.70$. Value grew while resource use fell: decoupling."],
        ["It fell from 500 to 420 tonnes, a 16% drop", false, "That divides the new material use by the old sales. Use the new sales of 120."],
        ["It rose, because sales grew by 20%", false, "Sales are the denominator: more sales with less material lowers the intensity."],
        ["It stayed the same, because both numbers changed", false, "They changed in opposite directions, so the ratio changed a lot."],
      ] },
    ],
    "value-creation": [
      { q: "Which list contains the four value creation mechanisms of lecture 2?", options: [
        ["Inner circle, circling longer, cascading, pure inputs", true, "These are the four bullet points on the two 'Value Creation' slides."],
        ["Narrow, slow, close, regenerate", false, "Those are the four circularity patterns, a different list in the same lecture."],
        ["Reinvent, rethink, restore, recirculate", false, "Those are the blocks of the Circular Strategies Scanner of lecture 3."],
        ["Service, refurbish, parts harvesting, recycle", false, "Those are the technical loops of the butterfly diagram."],
      ] },
      { q: "What does the 'inner circle' mechanism say?", options: [
        ["The tighter the circle, the less the product has to be changed to return to use, with higher savings", true, "This is the slide's wording: minimising comparative materials use through re-use."],
        ["Materials should be kept inside the company and never sold", false, "The circle is about how small the loop is, not about who owns the material."],
        ["Recycling is the most valuable loop because it handles the most material", false, "Recycling is the widest loop and keeps the least of the product's value."],
        ["Products should be used by a small inner group of customers", false, "The 'circle' is the loop of the product back into use, not a group of users."],
      ] },
      { q: "A furniture maker uses offcuts from a window factory instead of buying new timber. Which mechanism is this?", options: [
        ["Cascading", true, "Diversified re-use across the value chain, substituting virgin material with existing material (including symbiosis)."],
        ["Circling longer", false, "Circling longer is about more consecutive cycles of the same product or component."],
        ["Inner circle", false, "The inner circle keeps a product in its own use with as little change as possible."],
        ["Pure inputs", false, "Pure inputs is about avoiding contaminated materials, not about finding a next use."],
      ] },
      { q: "Why do 'pure inputs' create value?", options: [
        ["Uncontaminated materials raise collection and re-use efficiency while quality is maintained", true, "The slide: avoidance of contaminated materials to increase collection and re-use efficiency whilst maintaining quality."],
        ["Pure materials are always cheaper to buy than mixed ones", false, "The slide does not claim a lower purchase price; the value comes from loops that work better."],
        ["They make the product lighter, so less material is used", false, "That would be narrowing. Purity is about being able to recover and re-use the material."],
        ["They allow products to be sold as premium goods", false, "The mechanism concerns recovery and re-use, not branding."],
      ] },
      { q: "Illustrative numbers: a device is worth 1000 euros new. Refurbishing retains 65% of that value and costs 20% of it; recycling retains 10% and costs 5%. How much more net value does refurbishing keep?", options: [
        ["400 euros more (450 against 50)", true, "$1000 \\times (0.65-0.20) = 450$ and $1000 \\times (0.10-0.05) = 50$; the difference is 400."],
        ["550 euros more (650 against 100)", false, "That compares retained value without subtracting what each loop costs."],
        ["150 euros more (200 against 50)", false, "That compares the costs of the two loops, not the net values."],
        ["They keep the same, because both are loops", false, "The inner circle principle says the tighter loop keeps much more value."],
      ] },
    ],
    "patterns": [
      { q: "Which pairing matches the slide?", options: [
        ["Narrow: use less; slow: use longer; close: use again; regenerate: make clean", true, "These are the four labels around the circle of flows."],
        ["Narrow: use again; slow: use less; close: use longer; regenerate: make clean", false, "The first three translations are shifted. Narrow is less, slow is longer, close is again."],
        ["Narrow: use less; slow: use again; close: use longer; regenerate: make clean", false, "Slow and close are swapped: slow is use longer, close is use again."],
        ["Narrow: make clean; slow: use longer; close: use again; regenerate: use less", false, "Narrow and regenerate are swapped."],
      ] },
      { q: "A phone maker offers battery replacement so that phones last five years instead of three. Which pattern is this mainly?", options: [
        ["Slow", true, "The same product stays in use longer: 'use longer'."],
        ["Close", false, "Closing would bring the material or product back after use; here the product simply stays in use."],
        ["Narrow", false, "Narrowing would use less material per phone; the phone itself is unchanged."],
        ["Regenerate", false, "Regenerating concerns renewable, non-toxic inputs, not lifetime."],
      ] },
      { q: "A bottle is made from wood fibre from managed forests instead of fossil plastic. Which pattern does the lecture illustrate with it?", options: [
        ["Regenerate", true, "The Carlsberg Green Fibre Bottle is the picture behind 'Regenerate: make clean'."],
        ["Narrow", false, "Narrow is illustrated with a small, light car: less material."],
        ["Slow", false, "Slow is illustrated with a DriveNow shared car."],
        ["Close", false, "Close is illustrated with a rail of clothes: use again."],
      ] },
      { q: "Illustrative model: a product of 1500 kg lasts 15 years, with no recycling. Doubling the lifetime to 30 years changes the virgin material demand per year of service from ...", options: [
        ["100 to 50 kg per year", true, "$1500/15 = 100$ and $1500/30 = 50$. Slowing halves the demand per year."],
        ["100 to 200 kg per year", false, "A longer life spreads the same mass over more years; demand per year falls."],
        ["1500 to 750 kg per year", false, "The mass per product is unchanged at 1500 kg. Divide by the lifetime."],
        ["100 to 85 kg per year", false, "That subtracts 15 from 100. Divide the mass by the new lifetime."],
      ] },
      { q: "Same model, lifetime 15 years: 80% of the products are collected at end of life and recycling returns 90% of the collected material. What is the virgin demand per year?", options: [
        ["28 kg per year", true, "$c \\cdot y = 0.8 \\times 0.9 = 0.72$; $100 \\times (1-0.72) = 28$."],
        ["72 kg per year", false, "72% is the share that comes back. The virgin demand is the other 28%."],
        ["20 kg per year", false, "That uses the collection rate only. Recycling losses (yield 90%) also count."],
        ["10 kg per year", false, "That uses the recycling yield only. Only 80% is collected in the first place."],
      ] },
    ],
    "scanner": [
      { q: "Who developed the Circular Strategies Scanner, and what does the slide title promise?", options: [
        ["Blomsma et al. (2019); 32 opportunities to go circular", true, "The slide is credited to Blomsma et al., 2019, with the title 'Circular Strategies Scanner: 32 opportunities to go circular!'"],
        ["Pigosso and McAloone (2021); 8 dimensions", false, "That is the ready2LOOP readiness tool of lecture 4."],
        ["Ellen MacArthur Foundation; 4 value creation mechanisms", false, "The foundation is the source of the definition, not of the scanner."],
        ["Meadows et al. (1972); 12 scenarios", false, "That is <i>The Limits to Growth</i> from lecture 1."],
      ] },
      { q: "Which strategies belong to 'Recirculate parts &amp; products'?", options: [
        ["Upgrade, repair &amp; maintenance, reuse, refurbish, remanufacture, repurpose", true, "The six rows of the blue block, in order of falling value."],
        ["Recycle, cascade, recover", false, "Those are the three rows of the grey block 'Recirculate materials'."],
        ["Renewables, recyclable materials, secondary source sourcing", false, "Those are in 'Restore, reduce &amp; avoid' under raw materials &amp; sourcing."],
        ["Sharing / pooling platforms, lifetime products, direct reuse", false, "Those are business model strategies in 'Rethink and reconfigure'."],
      ] },
      { q: "'Sharing / pooling platforms' and 'temporary contract-based services' form which group of the scanner?", options: [
        ["Access and availability, in Rethink and reconfigure", true, "The orange block has three groups: result and performance, access and availability, long life products."],
        ["Result and performance, in Rethink and reconfigure", false, "That group holds result or performance agreements and activities management agreements."],
        ["Product use &amp; operation, in Restore, reduce &amp; avoid", false, "That column holds product longevity, low consumables and use idle product capacity."],
        ["Extend to new use-cycles, in Recirculate parts &amp; products", false, "That bracket covers reuse, refurbish, remanufacture and repurpose."],
      ] },
      { q: "The arrows labelled 'reduced value' in the two recirculate blocks mean that ...", options: [
        ["strategies lower in the list retain less of the product's value", true, "Upgrade and repair are at the top; recycle, cascade and recover at the bottom. It is the inner circle principle."],
        ["strategies lower in the list cost less and should be chosen first", false, "The arrow is about value retained, and it argues for the top of the list first."],
        ["the value of every product falls over time whatever is done", false, "The arrow orders the strategies, it does not describe depreciation."],
        ["recirculating reduces the value of the company", false, "The module presents recirculation as value creation."],
      ] },
      { q: "In the scanner, 'recycle (pre-user)' in the Manufacturing column differs from 'recycle (chemical &amp; physical recycling)' under Recirculate materials because ...", options: [
        ["pre-user recycling handles production scrap before the product reaches a user", true, "The green Manufacturing column deals with what happens in production; the grey block with material after use."],
        ["pre-user recycling is done by the customer before buying", false, "Pre-user means before any user has had the product, so it happens at the producer."],
        ["they are the same cell printed twice by mistake", false, "The slide gives them different qualifiers and places them in different blocks on purpose."],
        ["pre-user recycling keeps the whole product intact", false, "Keeping the product intact would be rework, reuse or refurbishing. Recycling keeps only the material."],
      ] },
    ],
    "scanner-cases": [
      { q: "Lecture 3 shows the Steelcase 'Think' chair next to which highlighted scanner cells?", options: [
        ["Renewables and recyclable materials (raw materials &amp; sourcing)", true, "The frame covers the first two cells of the Raw materials &amp; sourcing column, and the picture shows the chair taken apart."],
        ["Result or performance agreements (rethink and reconfigure)", false, "That cell is highlighted next to the Interface carpet tiles."],
        ["Restorative sourcing (raw materials &amp; sourcing)", false, "That cell is highlighted next to The Ocean Cleanup."],
        ["Reuse (recirculate parts &amp; products)", false, "That cell is highlighted next to the refill bottles."],
      ] },
      { q: "A carpet company keeps ownership of its carpet tiles and the customer pays for a floor covering that performs. Which scanner strategy is this?", options: [
        ["Result or performance agreements", true, "A business model strategy in 'Rethink and reconfigure'; the slide pairs it with Interface."],
        ["Recycle (chemical &amp; physical recycling)", false, "Recycling may follow, but the strategy described is the change in what the customer pays for."],
        ["Lean manufacturing &amp; cleaner production", false, "That is about the factory, not about the offer to the customer."],
        ["Lowest suitable grade", false, "That is a sourcing choice about material quality."],
      ] },
      { q: "A company collects plastic from the ocean and uses it as raw material. Which cell does the lecture highlight for this kind of case?", options: [
        ["Restorative sourcing", true, "Sourcing that repairs damage; the slide shows The Ocean Cleanup."],
        ["Renewables", false, "Ocean plastic is not a renewable material; renewables are shown with the wood-fibre bottle."],
        ["Repurpose", false, "Repurpose gives a product or part a new function; here waste material is sourced."],
        ["Use idle product capacity", false, "That is about products standing unused, such as parked cars."],
      ] },
      { q: "A chair is advertised with 'This chair used to be 120 insulin pens'. How many pens correspond to 50 chairs?", options: [
        ["6000", true, "$50 \\times 120 = 6000$ pens."],
        ["170", false, "That adds 50 and 120. Each chair needs 120 pens, so multiply."],
        ["2.4", false, "That divides 120 by 50. The question asks for the total number of pens."],
        ["600", false, "A factor of ten too low: $50 \\times 120 = 6000$."],
      ] },
      { q: "When classifying a case with the scanner, what distinguishes 'Recirculate parts &amp; products' from 'Recirculate materials'?", options: [
        ["Whether the product or part survives as such, or only the material does", true, "Reuse, refurbish, remanufacture and repurpose keep products or parts; recycle, cascade and recover keep material or energy."],
        ["Whether the company or the customer pays for the take-back", false, "Who pays is a business model question, handled in 'Rethink and reconfigure'."],
        ["Whether the material is a metal or a plastic", false, "Both blocks apply to any material type."],
        ["Whether it happens in Europe or elsewhere", false, "Geography plays no role in the scanner's structure."],
      ] },
    ],
    "value-chain": [
      { q: "According to lecture 4, when does circular economy arise?", options: [
        ["Only when there is cooperation across the value chain", true, "The slide: '...PLUS circular economy only arises when there is cooperation across the value chain.'"],
        ["When a single manufacturer redesigns its product for recycling", false, "A redesign helps, but without collectors, repairers and recyclers the loop does not close."],
        ["When consumers sort their waste correctly", false, "Sorting is one hand-over among many; the slide stresses the whole chain."],
        ["When legislation bans landfilling", false, "Policy matters (it is a readiness dimension), but the slide's condition is cooperation across the chain."],
      ] },
      { q: "Which of these is <em>not</em> one of the eight value chain actors on the ready2LOOP ring?", options: [
        ["Financial auditors", true, "The eight are material providers, component manufacturers, product manufacturers, packaging manufacturers, logistic providers, product retailers &amp; wholesalers, maintenance &amp; repair services, and value recovery companies."],
        ["Value recovery companies", false, "They are on the ring, closing it between maintenance &amp; repair services and material providers."],
        ["Packaging manufacturers", false, "They are on the ring, between product manufacturers and logistic providers."],
        ["Maintenance &amp; repair services", false, "They are on the ring, between retailers &amp; wholesalers and value recovery companies."],
      ] },
      { q: "The slide reports the reach of ready2LOOP as ...", options: [
        ["800+ companies, 16 sectors, 38 countries", true, "The three hexagons at the bottom of the slide."],
        ["32 companies, 8 sectors, 4 countries", false, "32, 8 and 4 are the counts of strategies, dimensions and patterns."],
        ["44.7 million companies, 20 sectors, 115 countries", false, "Those numbers come from the e-waste slide and its gold ratio."],
        ["1800 companies, 45 sectors, 55 countries", false, "These echo the 1.8 trillion euros and the 45% and 55% of the net-zero slide."],
      ] },
      { q: "Illustrative: a take-back loop has four hand-overs with success shares 0.70, 0.90, 0.80 and 0.90. What share of products completes the loop?", options: [
        ["About 45%", true, "$0.70 \\times 0.90 \\times 0.80 \\times 0.90 = 0.454$. The shares multiply."],
        ["70%", false, "That is only the weakest step. The other three steps also lose products."],
        ["About 83%", false, "That is the average of the four shares. A chain multiplies, it does not average."],
        ["About 30%", false, "Check the multiplication: $0.7 \\times 0.9 = 0.63$, times $0.8 = 0.504$, times $0.9 = 0.454$."],
      ] },
      { q: "In the AutoNova case, which sentence shows a lack of value chain cooperation?", options: [
        ["AutoNova has limited information about the condition and subsequent use of components recovered from its end-of-life vehicles", true, "External companies dismantle the cars and the information does not flow back, so AutoNova cannot design for recovery or reuse parts."],
        ["The E2 is designed for a technical lifetime of approximately 15 years", false, "That is a product property, not a statement about cooperation between actors."],
        ["The E2 consists of a steel and aluminium structure and a lithium-ion battery pack", false, "That describes materials, not relations in the value chain."],
        ["The current reference flow is 1 AutoNova E2 passenger car", false, "That is part of the assessment set-up."],
      ] },
    ],
    "readiness": [
      { q: "How many dimensions does the ready2LOOP readiness tool have?", options: [
        ["8", true, "'8 dimensions for the CE transition': six around Organisation in the centre, plus Policy &amp; Market as the outer frame."],
        ["4", false, "Four is the number of circularity patterns and of value creation mechanisms."],
        ["32", false, "32 is the number of opportunities in the Circular Strategies Scanner."],
        ["16", false, "16 is the number of sectors that the ready2LOOP slide reports."],
      ] },
      { q: "Which dimension measures 'the external readiness of the legislative frameworks and markets'?", options: [
        ["Policy &amp; Market", true, "It is the only dimension defined as external to the company."],
        ["Organisation", false, "Organisation measures the <em>internal</em> business capabilities to implement new concepts."],
        ["Strategy &amp; Business Model Innovation", false, "That dimension is about a long-term strategy and new business models inside the company."],
        ["Manufacturing &amp; Value Chain", false, "That dimension is about value chain engagements and partnerships, not legislation."],
      ] },
      { q: "Which example company does lecture 4 show for 'Use, Support &amp; Maintenance'?", options: [
        ["Konecranes (predictive maintenance)", true, "The crane maker follows the Use, Support &amp; Maintenance slide and carries its icon."],
        ["Refurb (repair, refurbish, resell)", false, "Refurb is the example for Takeback &amp; End-of-Life Strategies."],
        ["WasteIQ (smart waste management)", false, "WasteIQ is the example for Technology &amp; Data."],
        ["Mobike (bike sharing scheme)", false, "Mobike is the example for Strategy &amp; Business Model Innovation."],
      ] },
      { q: "What does the tool assess?", options: [
        ["How ready a company's capabilities are for the transition to a circular economy", true, "Every definition slide starts 'Readiness of ... measures the capabilities ...'."],
        ["The carbon footprint of a product per functional unit", false, "That is a life cycle assessment result. Readiness is about the organisation."],
        ["The recycled content of a product in percent", false, "A product indicator; the tool is a company self-assessment."],
        ["The net present value of a circular investment", false, "That would be an economic assessment from week 6."],
      ] },
      { q: "Illustrative self-check: a company scores its eight dimensions 4, 4, 3, 2, 3, 1, 3, 4 (scale 1 to 5). What are the mean and the weakest dimension?", options: [
        ["Mean 3.0; weakest is the sixth, Takeback &amp; End-of-Life Strategies", true, "The sum is 24, and $24/8 = 3.0$. The lowest score, 1, is the sixth dimension."],
        ["Mean 3.4; weakest is the fourth, Technology &amp; Data", false, "The sum is 24, not 27, and the score 2 of the fourth dimension is not the lowest."],
        ["Mean 4.0; weakest is the sixth, Takeback &amp; End-of-Life Strategies", false, "4 is the most frequent score, not the mean. The mean is $24/8 = 3.0$."],
        ["Mean 3.0; weakest is the eighth, Organisation", false, "Organisation scores 4 here. The lowest score is the sixth."],
      ] },
    ],
    "net-zero": [
      { q: "How does the slide split total current emissions?", options: [
        ["55% energy, 45% products", true, "The pie: 55% energy and 45% products (examples: food, steel, cement, plastic and aluminium)."],
        ["45% energy, 55% products", false, "The two numbers are swapped: energy is the larger part."],
        ["80% energy, 20% products", false, "20% and 80% belong to the e-waste collection rate."],
        ["92% energy, 8% products", false, "92% is the share of time a car is parked."],
      ] },
      { q: "If products cause 45% of emissions and circular economy can deliver 45% of the reduction of those, what share of <em>total</em> emissions is that?", options: [
        ["About 20%", true, "$0.45 \\times 0.45 = 0.2025$."],
        ["45%", false, "That applies the 45% to all emissions. It applies to the products part only."],
        ["90%", false, "That adds the two percentages. A share of a share is multiplied."],
        ["About 25%", false, "$0.55 \\times 0.45 = 0.2475$ is the part left to emerging tech, carbon capture and diet shift."],
      ] },
      { q: "Besides circular economy, what covers the rest of the reduction in product emissions on the slide?", options: [
        ["Emerging tech, carbon capture storage, and diet shift (55%)", true, "The lower part of the bar reads '55% emerging tech, carbon capture storage, and diet shift'."],
        ["Renewable energy (55%)", false, "The 55% energy is the other half of the pie, not part of the bar for products."],
        ["Recycling alone (55%)", false, "Recycling is part of circular economy, the 45% segment."],
        ["Offsetting through tree planting (55%)", false, "Offsetting is not named on the slide."],
      ] },
      { q: "Out of 200 million tonnes of total emissions, how much could circular economy remove according to the slide's shares?", options: [
        ["40.5 million tonnes", true, "$200 \\times 0.45 = 90$ from products; $90 \\times 0.45 = 40.5$."],
        ["90 million tonnes", false, "That is all product emissions. Circular economy covers 45% of them."],
        ["110 million tonnes", false, "That is the energy part, $200 \\times 0.55$."],
        ["49.5 million tonnes", false, "That is $90 \\times 0.55$, the part for emerging tech, carbon capture and diet shift."],
      ] },
      { q: "What is the message of the slide for a sustainability assessment?", options: [
        ["A shift to clean energy alone leaves the emissions from making and using products untouched", true, "45% of emissions are from products, which is why circularity is 'increasingly recognised as a means to net-zero'."],
        ["Circular economy can replace the energy transition", false, "The energy part is still 55% of emissions; circular economy addresses the other part."],
        ["Product emissions are negligible compared with energy emissions", false, "They are 45% of the total, almost half."],
        ["Net zero can be reached by 2050 with recycling only", false, "The slide gives circular economy 45% of the product reduction, with other measures for the rest."],
      ] },
    ],
    "fu-boundary": [
      { q: "What is the current functional unit of the AutoNova E2?", options: [
        ["Passenger transportation with capacity for up to five occupants, over 225,000 km during a 15-year vehicle lifetime", true, "Quoted from the case's key information."],
        ["1 AutoNova E2 passenger car", false, "That is the reference flow: the amount of product that delivers the functional unit."],
        ["Cradle to grave, from raw material extraction to end-of-life disposal", false, "That is the system boundary."],
        ["One kilometre driven by one passenger", false, "That would be a possible alternative, but it is not the functional unit the case defines."],
      ] },
      { q: "A design change lets the E2 last 300,000 km instead of 225,000 km. For the unchanged functional unit (225,000 km), the reference flow becomes ...", options: [
        ["0.75 car", true, "$225\\,000 / 300\\,000 = 0.75$. One car now delivers more than one functional unit."],
        ["1.33 cars", false, "That is $300\\,000/225\\,000$: the number of old cars needed for 300,000 km."],
        ["1 car, because it is still one car", false, "The reference flow is the amount needed for the functional unit, and that amount fell."],
        ["0.25 car", false, "That is the saving, $1 - 0.75$, not the reference flow."],
      ] },
      { q: "AutoNova raises the recycled aluminium content of the E2 (closing). The car's function, lifetime and mass stay the same. What changes in the assessment?", options: [
        ["Neither the functional unit nor the reference flow; the inventory of material inputs changes", true, "The service and the number of cars are the same. What goes into the car changes, and the way recycled input is modelled must be stated."],
        ["The functional unit, because the car is now more sustainable", false, "The functional unit describes the service delivered, not how good the product is."],
        ["The reference flow becomes less than 1 car", false, "It still takes one car to deliver 225,000 km."],
        ["The system boundary shrinks to gate to gate", false, "Nothing in the strategy justifies dropping life cycle stages."],
      ] },
      { q: "The E2 battery is given a second life as stationary storage after the car is scrapped (repurpose). What does this require in the assessment?", options: [
        ["A look at the system boundary: a second product system enters, and impacts must be shared or the boundary expanded", true, "The battery now serves two functions in two systems. Cradle to grave of the car alone no longer describes it."],
        ["Nothing: the car's assessment is unaffected by what happens later", false, "End of life is inside a cradle-to-grave boundary, and the battery no longer goes to disposal."],
        ["Only a change of the reference flow to 2 cars", false, "No second car is needed; the issue is the second function of the battery."],
        ["Only a change of the lifetime in the functional unit to 30 years", false, "The car still serves 15 years. It is the battery that continues, in another system."],
      ] },
      { q: "A sharing scheme raises average occupancy from 1.5 to 2.5 people. One E2 drives 225,000 km. How many passenger-km does it deliver before and after?", options: [
        ["337,500 and 562,500 passenger-km", true, "$225\\,000 \\times 1.5 = 337\\,500$ and $225\\,000 \\times 2.5 = 562\\,500$. A functional unit in vehicle-km would miss this gain."],
        ["225,000 and 225,000 passenger-km", false, "Those are vehicle-km. Passenger-km multiply by the number of people carried."],
        ["150,000 and 90,000 passenger-km", false, "That divides by the occupancy. More people per km means more passenger-km."],
        ["1,125,000 and 1,125,000 passenger-km", false, "That multiplies by the five seats, the capacity, not by the people actually carried."],
      ] },
    ],
  };

  /* =====================================================================
     Labs
     ===================================================================== */
  const pctFmt = (v) => v + "%";
  const note = (parent, html) => parent.append(h("p", { class: "ce-note", html }));
  const chart = (parent, cls) => { const c = h("canvas", { class: "chart" + (cls ? " " + cls : "") }); parent.append(c); return c; };
  const verdictBox = (parent) => { const v = h("div", { class: "verdict" }); parent.append(v); return v; };

  /* ---- 1. Gold in ore against e-waste PCBs (slide 6) ---- */
  function labGold(el) {
    const { controls, view } = QM.lab(el, {
      title: "The urban mine: ore against e-waste circuit boards",
      hint: "Choose how much gold you want and see how many tonnes of ore or of e-waste PCBs hold it. All constants are from lecture 1, slide 6.",
    });
    const gold = QM.slider(controls, { label: "Gold wanted (kg)", min: 0.1, max: 10, step: 0.1, value: 1, fmt: (v) => QM.fixed(v, 1) + " kg" });
    const coll = QM.slider(controls, { label: "E-waste collected and recycled properly", min: 0, max: 100, step: 5, value: 100 * EWASTE.collectedShare, fmt: pctFmt });
    const stats = QM.stats(view, [
      { key: "ore", label: "Ore needed (5 g/t)" },
      { key: "pcb", label: "E-waste PCBs needed (575 g/t)" },
      { key: "ratio", label: "Ore per tonne of PCBs" },
      { key: "col", label: "Collected of 44.7 Mt" },
      { key: "lost", label: "Not collected" },
    ]);
    const canvas = chart(view, "short");
    const verdict = verdictBox(view);
    const calc = () => {
      const g = gold.value * 1000; // grams
      return { ore: g / EWASTE.goldOre, pcb: g / EWASTE.goldPcb, col: EWASTE.generatedMt * coll.value / 100 };
    };
    const draw = QM.bars(canvas, () => {
      const r = calc();
      return { bars: [{ label: "Ore", value: r.ore, color: "hi" }, { label: "E-waste PCBs", value: r.pcb, color: "ok" }], y: { label: "tonnes to process", min: 0 } };
    });
    function update() {
      const r = calc();
      stats.set("ore", fmt(r.ore) + " t");
      stats.set("pcb", fmt(r.pcb) + " t", "good");
      stats.set("ratio", fmt(EWASTE.goldPcb / EWASTE.goldOre) + " t");
      stats.set("col", fmt(r.col) + " Mt");
      stats.set("lost", fmt(EWASTE.generatedMt - r.col) + " Mt", coll.value < 50 ? "bad" : "");
      verdict.className = "verdict good";
      verdict.innerHTML = "For <b>" + QM.fixed(gold.value, 1) + " kg</b> of gold you must process <b>" + fmt(r.ore) + " tonnes of ore</b> or <b>" + fmt(r.pcb) + " tonnes of e-waste PCBs</b>: the ratio is always 575 / 5 = <b>115</b>. " +
        (coll.value === 20 ? "At the slide's collection rate of 20%, " : "At a collection rate of " + coll.value + "%, ") + "<b>" + fmt(EWASTE.generatedMt - r.col) + " million tonnes</b> of e-waste a year are not collected and recycled under appropriate conditions. " +
        "The 575 g/t applies to the circuit boards only, so the two halves of this lab must not be multiplied together.";
      draw();
    }
    gold.onchange = update; coll.onchange = update;
    update();
  }

  /* ---- 2. Rebound: saving per unit against growth in units (general definition; ILLUSTRATIVE inputs) ---- */
  function labRebound(el) {
    const { controls, view } = QM.lab(el, {
      title: "Rebound: does the saving survive?",
      hint: "A circular improvement lowers the material per unit. Consumption may grow in response. The inputs are illustrative; the formula is the general rebound definition.",
    });
    const e = QM.slider(controls, { label: "Saving per unit, <i>e</i>", min: 0, max: 80, step: 5, value: 30, fmt: pctFmt });
    const g = QM.slider(controls, { label: "Growth in units consumed, <i>g</i>", min: 0, max: 200, step: 5, value: 50, fmt: pctFmt });
    const stats = QM.stats(view, [
      { key: "tot", label: "Total, relative to before" },
      { key: "chg", label: "Change in total" },
      { key: "be", label: "Break-even growth" },
    ]);
    const canvas = chart(view);
    const verdict = verdictBox(view);
    const draw = QM.plot(canvas, () => {
      const ee = e.value / 100;
      const pts = [];
      for (let x = 0; x <= 200; x += 10) pts.push([x, (1 - ee) * (1 + x / 100)]);
      return {
        x: { min: 0, max: 200, label: "growth in units consumed (%)" }, y: { min: 0, label: "total impact (before = 1)" },
        series: [{ points: pts, color: "tech", label: "total = (1 - e)(1 + g)" }],
        marks: [{ y: 1, label: "no net change", color: "muted" }],
        dots: [{ x: g.value, y: (1 - ee) * (1 + g.value / 100), color: "hi" }],
        legend: true,
      };
    });
    function update() {
      const ee = e.value / 100, gg = g.value / 100;
      const tot = (1 - ee) * (1 + gg);
      const be = ee < 1 ? ee / (1 - ee) : Infinity;
      stats.set("tot", QM.fixed(tot, 2), tot > 1 ? "bad" : "good");
      stats.set("chg", (tot >= 1 ? "+" : "") + QM.fixed(100 * (tot - 1), 0) + "%", tot > 1 ? "bad" : "good");
      stats.set("be", QM.fixed(100 * be, 0) + "%");
      verdict.className = "verdict " + (tot > 1 ? "bad" : tot === 1 ? "warn" : "good");
      verdict.innerHTML = "(1 - " + QM.fixed(ee, 2) + ") × (1 + " + QM.fixed(gg, 2) + ") = <b>" + QM.fixed(tot, 2) + "</b>. " +
        (tot > 1 ? "The total went <b>up</b>: growth beyond " + QM.fixed(100 * be, 0) + "% eats the whole saving (backfire)."
          : tot === 1 ? "Exactly break-even: the saving per unit is cancelled by the growth."
          : "The total falls by <b>" + QM.fixed(100 * (1 - tot), 0) + "%</b>, less than the " + e.value + "% saved per unit whenever consumption grows.");
      draw();
    }
    e.onchange = update; g.onchange = update;
    update();
  }

  /* ---- 3. Inner circle and circling longer (Model 11.9). ILLUSTRATIVE shares: [retained value share, loop cost share] ---- */
  const LOOPS = [
    ["Repair & maintenance", 0.85, 0.10],
    ["Reuse", 0.75, 0.05],
    ["Refurbish", 0.65, 0.20],
    ["Remanufacture", 0.60, 0.30],
    ["Recycle", 0.10, 0.05],
    ["Recover (energy)", 0.02, 0.01],
  ];
  function labValue(el) {
    const { controls, view } = QM.lab(el, {
      title: "Inner circle against outer circle: how much value does a loop keep?",
      hint: "Each loop retains a share of the product's value and costs a share to carry out. The shares in the table are illustrative, chosen only to show the slide's principle that tighter loops keep more.",
    });
    const V = QM.slider(controls, { label: "Value of the new product (euros)", min: 100, max: 5000, step: 100, value: 1000, fmt: (v) => QM.fixed(v) });
    const n = QM.slider(controls, { label: "Number of cycles (circling longer)", min: 1, max: 6, step: 1, value: 1 });
    const d = QM.slider(controls, { label: "Value fading per cycle", min: 0, max: 50, step: 5, value: 20, fmt: pctFmt });
    const tableBox = h("div", { class: "table-wrap" });
    view.append(tableBox);
    const canvas = chart(view);
    const verdict = verdictBox(view);
    const factor = () => { let s = 0; for (let k = 0; k < n.value; k++) s += Math.pow(1 - d.value / 100, k); return s; };
    const net = (L) => V.value * (L[1] - L[2]) * factor();
    const draw = QM.bars(canvas, () => ({
      bars: LOOPS.map((L, i) => ({ label: L[0], value: net(L), color: i < 4 ? "tech" : "muted" })),
      y: { label: "net value kept (euros)", min: 0 },
    }));
    function update() {
      tableBox.innerHTML = "<table class='dt'><tr><th>Loop</th><th>Retains (illustrative)</th><th>Costs (illustrative)</th><th>Net per cycle</th><th>Net over " + n.value + (n.value === 1 ? " cycle" : " cycles") + "</th></tr>" +
        LOOPS.map((L) => "<tr><td>" + QM.esc(L[0]) + "</td><td>" + QM.pct(L[1]) + "</td><td>" + QM.pct(L[2]) + "</td><td>" + QM.fixed(V.value * (L[1] - L[2])) + "</td><td><b>" + QM.fixed(net(L)) + "</b></td></tr>").join("") + "</table>";
      const best = net(LOOPS[0]), rec = net(LOOPS[4]);
      verdict.className = "verdict good";
      verdict.innerHTML = "<b>Inner circle:</b> repair keeps " + QM.fixed(best) + " euros, recycling " + QM.fixed(rec) + " euros, a factor of <b>" + fmt(best / rec, 2) + "</b>. " +
        "<b>Circling longer:</b> " + n.value + (n.value === 1 ? " cycle counts once" : " cycles count " + QM.fixed(factor(), 2) + " times") + " (each cycle keeps " + (100 - d.value) + "% of the one before). " +
        "The ranking of the loops does not depend on the product's value, only on the shares, and those are illustrative.";
      draw();
    }
    V.onchange = update; n.onchange = update; d.onchange = update;
    update();
  }

  /* ---- 4. The four patterns on one flow (Model 11.11). ILLUSTRATIVE baseline: 1500 kg product, 15 years ---- */
  const BASE = { m: 1500, L: 15 };
  function labMaterial(el) {
    const { controls, view } = QM.lab(el, {
      title: "Narrow, slow, close, regenerate: virgin material per year of service",
      hint: "Baseline (illustrative): a product of 1500 kg that serves 15 years, with no recycling and no renewable input. Each slider is one pattern. D = (m / L)(1 - c·y)(1 - b).",
    });
    const gN = QM.group(controls, "Narrow: use less");
    const nar = QM.slider(gN, { label: "Mass reduction", min: 0, max: 50, step: 5, value: 0, fmt: pctFmt });
    const gS = QM.group(controls, "Slow: use longer");
    const life = QM.slider(gS, { label: "Lifetime <i>L</i> (years)", min: 5, max: 40, step: 1, value: 15 });
    const gC = QM.group(controls, "Close: use again");
    const col = QM.slider(gC, { label: "Collection rate <i>c</i>", min: 0, max: 100, step: 5, value: 0, fmt: pctFmt });
    const yld = QM.slider(gC, { label: "Recycling yield <i>y</i>", min: 50, max: 100, step: 5, value: 90, fmt: pctFmt });
    const gR = QM.group(controls, "Regenerate: make clean");
    const ren = QM.slider(gR, { label: "Renewable share of the remaining input <i>b</i>", min: 0, max: 100, step: 5, value: 0, fmt: pctFmt });
    const stats = QM.stats(view, [
      { key: "base", label: "Baseline" },
      { key: "now", label: "Your scenario" },
      { key: "chg", label: "Change" },
      { key: "cy", label: "Recycled back, c·y" },
    ]);
    const canvas = chart(view);
    const verdict = verdictBox(view);
    const D = (m, L, cy, b) => (m / L) * (1 - cy) * (1 - b);
    const vals = () => {
      const m = BASE.m * (1 - nar.value / 100), L = life.value, cy = (col.value / 100) * (yld.value / 100), b = ren.value / 100;
      return { m, L, cy, b, base: D(BASE.m, BASE.L, 0, 0), n: D(m, BASE.L, 0, 0), s: D(BASE.m, L, 0, 0), c: D(BASE.m, BASE.L, cy, 0), r: D(BASE.m, BASE.L, 0, b), all: D(m, L, cy, b) };
    };
    const draw = QM.bars(canvas, () => {
      const v = vals();
      return {
        bars: [
          { label: "Baseline", value: v.base, color: "muted" },
          { label: "Narrow only", value: v.n, color: "tech" },
          { label: "Slow only", value: v.s, color: "tech" },
          { label: "Close only", value: v.c, color: "tech" },
          { label: "Regenerate only", value: v.r, color: "tech" },
          { label: "All together", value: v.all, color: "ok" },
        ],
        y: { label: "kg virgin finite material per year", min: 0 },
      };
    });
    function update() {
      const v = vals();
      stats.set("base", fmt(v.base) + " kg/yr");
      stats.set("now", fmt(v.all) + " kg/yr", v.all < v.base ? "good" : v.all > v.base ? "bad" : "");
      stats.set("chg", (v.all > v.base ? "+" : "") + QM.fixed(100 * (v.all / v.base - 1), 0) + "%", v.all < v.base ? "good" : v.all > v.base ? "bad" : "");
      stats.set("cy", QM.pct(v.cy));
      verdict.className = "verdict " + (v.all < v.base ? "good" : v.all > v.base ? "bad" : "warn");
      verdict.innerHTML = "D = (" + fmt(v.m, 4) + " / " + v.L + ") × (1 - " + QM.fixed(v.cy, 2) + ") × (1 - " + QM.fixed(v.b, 2) + ") = <b>" + fmt(v.all) + " kg per year</b>, against " + fmt(v.base) + " in the baseline. " +
        (v.L < BASE.L ? "A <b>shorter</b> life than 15 years raises the demand: slowing works in both directions. " : "") +
        (v.all === v.base ? "Move a slider: each pattern changes one symbol of the formula."
          : "The patterns multiply, so the combined effect is larger than any single bar but smaller than the sum of the single savings.") +
        " All numbers are illustrative.";
      draw();
    }
    [nar, life, col, yld, ren].forEach((s) => (s.onchange = update));
    update();
  }

  /* ---- 5. Pattern sorter. Patterns from slide 26; the example strategies are this page's, set in the AutoNova case ---- */
  const SORT_ITEMS = [
    { text: "A lighter body structure that needs less aluminium per car", ans: ["narrow"], why: "Less material for the same function: use less." },
    { text: "A battery pack whose modules can be diagnosed and replaced one by one", ans: ["slow"], why: "The car and the rest of the pack stay in use longer: use longer." },
    { text: "Taking back end-of-life cars and recycling their aluminium into new E2 bodies", ans: ["close"], why: "Material returns to production after use: use again." },
    { text: "Seat textiles made from renewable, non-toxic fibres", ans: ["regen"], why: "Renewable and benign inputs: make clean." },
    { text: "Software and hardware upgrades that keep ageing electronics useful", ans: ["slow"], why: "Upgrading extends the existing use-cycle: use longer." },
    { text: "Lean manufacturing that cuts production scrap", ans: ["narrow"], why: "Less material is taken per car made: use less." },
    { text: "Buying recycled steel instead of virgin steel (secondary source sourcing)", ans: ["close"], why: "Used material comes back as input: use again." },
    { text: "Replacing a toxic flame retardant in the plastics with a benign material", ans: ["regen"], why: "Non-toxic and benign materials keep the loops clean: make clean." },
    { text: "A smaller battery matched to the range that drivers really use", ans: ["narrow"], why: "Lowest suitable size for the function: use less." },
    { text: "Remanufacturing electric motors from returned cars for use as spare parts", ans: ["slow", "close"], why: "The part gets a new use-cycle. It can be read as slowing (parts stay in use) or as closing (the product comes back), so both are accepted." },
  ];
  function labPatternSorter(el) {
    const { controls, view } = QM.lab(el, {
      title: "Which pattern is it?",
      hint: "Ten strategies for a car like the AutoNova E2. Pick the circularity pattern for each and press Check. The four patterns are the slide's; the ten examples and their sorting are this page's.",
    });
    const rows = SORT_ITEMS.map((it) => {
      const sel = h("select", { class: "text-in ce-sel", "aria-label": "Pattern for: " + it.text });
      sel.append(h("option", { value: "", text: "choose..." }));
      PATTERNS.forEach(([v, l]) => sel.append(h("option", { value: v, text: l })));
      const fb = h("td", { class: "ce-fb" });
      const tr = h("tr", null, [h("td", { text: it.text }), h("td", null, [sel]), fb]);
      sel.addEventListener("change", () => { tr.className = ""; fb.innerHTML = ""; status(); });
      return { it, sel, fb, tr };
    });
    const table = h("table", { class: "dt ce-sort" });
    table.append(h("tr", null, [h("th", { text: "Strategy" }), h("th", { text: "Pattern" }), h("th", { text: "Feedback" })]));
    rows.forEach((r) => table.append(r.tr));
    view.append(h("div", { class: "table-wrap" }, [table]));
    const verdict = verdictBox(view);
    const label = (v) => (PATTERNS.find((p) => p[0] === v) || ["", v])[1];
    function status() {
      const done = rows.filter((r) => r.sel.value).length;
      verdict.className = "verdict";
      verdict.innerHTML = done + " of " + rows.length + " chosen. Press <b>Check</b> when you are ready.";
    }
    function check() {
      let ok = 0;
      rows.forEach((r) => {
        const good = r.it.ans.indexOf(r.sel.value) !== -1;
        if (good) ok++;
        r.tr.className = good ? "good" : "bad";
        r.fb.innerHTML = (good ? "<b>✓</b> " : "<b>✗</b> " + QM.esc(r.it.ans.map(label).join(" or ")) + ". ") + r.it.why;
      });
      verdict.className = "verdict " + (ok === rows.length ? "good" : ok >= 7 ? "warn" : "bad");
      verdict.innerHTML = "<b>" + ok + " of " + rows.length + "</b> correct. " + (ok === rows.length ? "You have the four pairs: use less, use longer, use again, make clean." : "Slow keeps the same product in use; close brings product or material back; narrow uses less; regenerate changes what the inputs are.");
    }
    const br = QM.btnRow(controls);
    QM.button(br, "Check", check);
    QM.button(br, "Show answers", () => { rows.forEach((r) => (r.sel.value = r.it.ans[0])); check(); });
    QM.button(br, "Clear", () => { rows.forEach((r) => { r.sel.value = ""; r.tr.className = ""; r.fb.innerHTML = ""; }); status(); });
    status();
  }

  /* ---- 6. Scanner explorer and drill (slide 59, Blomsma et al. 2019) ---- */
  function labScanner(el) {
    const { controls, view } = QM.lab(el, {
      title: "The Circular Strategies Scanner: browse and drill",
      hint: "Browse a block to see its strategies with the slide's exact names, then drill: which block does a strategy belong to? The short readings are this page's, not the paper's definitions.",
    });
    const block = QM.seg(controls, { label: "Browse block", value: "rethink", options: SCANNER.map((b) => [b.key, b.block]) });
    const box = h("div", { class: "table-wrap" });
    view.append(box);
    function show() {
      const b = SCANNER.find((x) => x.key === block.value) || SCANNER[0];
      let n = 0;
      const rows = b.groups.map((g) => g.items.map((it, i) => { n++; return "<tr>" + (i === 0 ? "<td rowspan='" + g.items.length + "'>" + QM.esc(g.name || b.block) + "</td>" : "") + "<td><b>" + QM.esc(it[0]) + "</b></td><td>" + QM.esc(it[1]) + "</td></tr>"; }).join("")).join("");
      box.innerHTML = "<table class='dt ce-scan ce-" + b.key + "'><tr><th>Group</th><th>Strategy (slide wording)</th><th>Plain reading (this page)</th></tr>" + rows + "</table>" +
        "<p class='ce-note'><b>" + QM.esc(b.block) + "</b>: " + QM.esc(b.sub) + ". " + n + (n === 1 ? " entry." : " entries.") + "</p>";
    }
    block.onchange = show;
    show();

    // Drill: every strategy with its block, in a fixed shuffled order
    const all = [];
    SCANNER.forEach((b) => b.groups.forEach((g) => g.items.forEach((it) => { if (b.key !== "reinvent") all.push({ name: it[0], block: b.key, group: g.name }); })));
    const rand = QM.rng(11);
    for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); const t = all[i]; all[i] = all[j]; all[j] = t; }
    let pos = 0, right = 0, asked = 0, answered = false;
    const drill = h("div", { class: "ce-drill" });
    const qEl = h("p", { class: "ce-q" });
    const btns = h("div", { class: "btn-row" });
    const verdict = h("div", { class: "verdict" });
    drill.append(h("div", { class: "block-label", text: "Drill" }), qEl, btns, verdict);
    view.append(drill);
    const blockName = (k) => SCANNER.find((b) => b.key === k).block;
    function ask() {
      answered = false;
      qEl.innerHTML = "Where does <b>" + QM.esc(all[pos].name) + "</b> belong?";
      verdict.className = "verdict";
      verdict.innerHTML = "Score: " + right + " of " + asked + ". Strategy " + (pos + 1) + " of " + all.length + ".";
    }
    SCANNER.filter((b) => b.key !== "reinvent").forEach((b) => {
      QM.button(btns, QM.esc(b.block), () => {
        const cur = all[pos];
        if (!answered) { asked++; if (b.key === cur.block) right++; answered = true; }
        const ok = b.key === cur.block;
        verdict.className = "verdict " + (ok ? "good" : "bad");
        verdict.innerHTML = (ok ? "<b>Correct.</b> " : "<b>Not quite.</b> ") + "<b>" + QM.esc(cur.name) + "</b> is in <b>" + QM.esc(blockName(cur.block)) + "</b>" + (cur.group ? ", group " + QM.esc(cur.group) : "") + ". Score: " + right + " of " + asked + ".";
      });
    });
    QM.button(btns, "Next strategy", () => { pos = (pos + 1) % all.length; ask(); });
    ask();
  }

  /* ---- 7. Readiness self-check over the 8 ready2LOOP dimensions. The 1 to 5 scale is ILLUSTRATIVE, not the tool's questionnaire ---- */
  function labReadiness(el) {
    const { controls, view } = QM.lab(el, {
      title: "A readiness self-check over the eight dimensions",
      hint: "Score a company (the AutoNova of the case, or your case company) from 1 (not ready) to 5 (ready) on each dimension. The dimensions are ready2LOOP's; the scale and the start values are illustrative and are not the real questionnaire at www.ready2loop.org.",
    });
    const start = [4, 4, 3, 2, 3, 1, 3, 4];
    const sl = DIMS.map((d, i) => QM.slider(controls, { label: (i + 1) + ". " + QM.esc(d[0]), min: 1, max: 5, step: 1, value: start[i] }));
    const stats = QM.stats(view, [
      { key: "mean", label: "Mean readiness" },
      { key: "min", label: "Lowest score" },
      { key: "weak", label: "Weakest dimension" },
    ]);
    const canvas = chart(view);
    const verdict = verdictBox(view);
    const short = ["Strategy", "Product", "Manufact.", "Tech & data", "Use & maint.", "Takeback", "Policy", "Organis."];
    const draw = QM.bars(canvas, () => {
      const lo = Math.min.apply(null, sl.map((s) => s.value));
      return { bars: sl.map((s, i) => ({ label: short[i], value: s.value, color: s.value === lo ? "bad" : "tech" })), y: { min: 0, max: 5, label: "readiness (1 to 5)" } };
    });
    function update() {
      const v = sl.map((s) => s.value);
      const mean = v.reduce((a, b) => a + b, 0) / v.length;
      const lo = Math.min.apply(null, v);
      const weak = DIMS.filter((d, i) => v[i] === lo);
      stats.set("mean", QM.fixed(mean, 2));
      stats.set("min", String(lo), lo <= 2 ? "bad" : "");
      stats.set("weak", weak.length > 3 ? weak.length + " dimensions" : weak.map((d) => QM.esc(d[0])).join("; "));
      verdict.className = "verdict " + (lo <= 2 ? "warn" : "good");
      verdict.innerHTML = "Mean <b>" + QM.fixed(mean, 2) + "</b>, lowest score <b>" + lo + "</b>" + (weak.length === 1 ? " in <b>" + QM.esc(weak[0][0]) + "</b> (lecture example: " + QM.esc(weak[0][1]) + ")" : " in " + weak.length + " dimensions") + ". " +
        (lo === 5 ? "All eight at the top of the scale."
          : "The transition needs all eight: a high mean does not help if one dimension blocks the loop. Policy & Market is the only external one, so the company cannot raise it alone.");
      draw();
    }
    sl.forEach((s) => (s.onchange = update));
    update();
  }

  /* ---- 8. Net zero (slide 84): 55% energy, 45% products; CE 45% of the reduction in products ---- */
  function labNetzero(el) {
    const { controls, view } = QM.lab(el, {
      title: "How much of total emissions can circular economy address?",
      hint: "The start values are the slide's: 45% of emissions come from products, and circular economy delivers 45% of the reduction there. Move them to see how the product of two shares behaves.",
    });
    const p = QM.slider(controls, { label: "Share of emissions from products", min: 0, max: 100, step: 5, value: 100 * NETZERO.products, fmt: pctFmt });
    const q = QM.slider(controls, { label: "Circular economy's share of the product reduction", min: 0, max: 100, step: 5, value: 100 * NETZERO.ceShare, fmt: pctFmt });
    const stats = QM.stats(view, [
      { key: "en", label: "Energy" },
      { key: "ce", label: "Products: circular economy" },
      { key: "ot", label: "Products: other measures" },
    ]);
    const canvas = chart(view, "short");
    const verdict = verdictBox(view);
    const parts = () => ({ en: 100 - p.value, ce: p.value * q.value / 100, ot: p.value * (100 - q.value) / 100 });
    const draw = QM.bars(canvas, () => {
      const r = parts();
      return {
        bars: [{ label: "Total emissions = 100", parts: [
          { value: r.en, color: "muted", label: "Energy" },
          { value: r.ce, color: "ok", label: "Circular economy" },
          { value: r.ot, color: "tech", label: "Emerging tech, CCS, diet shift" },
        ] }],
        y: { min: 0, max: 100, label: "% of total emissions" }, legend: true, values: false,
      };
    });
    function update() {
      const r = parts();
      stats.set("en", QM.fixed(r.en, 2).replace(/\.?0+$/, "") + "%");
      stats.set("ce", QM.fixed(r.ce, 2) + "%", "good");
      stats.set("ot", QM.fixed(r.ot, 2) + "%");
      const slide = p.value === 45 && q.value === 45;
      verdict.className = "verdict good";
      verdict.innerHTML = QM.fixed(p.value / 100, 2) + " × " + QM.fixed(q.value / 100, 2) + " = <b>" + QM.fixed(r.ce / 100, 4) + "</b>: circular economy addresses <b>" + QM.fixed(r.ce, 2) + "%</b> of total emissions" +
        (slide ? " with the slide's numbers, about a fifth. " : ". ") + "Energy measures cannot reach the " + p.value + "% that come from products.";
      draw();
    }
    p.onchange = update; q.onchange = update;
    update();
  }

  /* ---- 9. AutoNova E2: does a strategy change the FU, the reference flow or the system boundary?
     Case constants from the "Key Information" box. The judgements are this page's reasoning; the course gives no solution. ---- */
  const STRATS = [
    { key: "recycled", name: "Secondary source sourcing: more recycled steel and aluminium", pattern: "Close", stage: "Raw materials",
      fu: [false, "The service is the same: 225,000 km, five seats, 15 years."],
      rf: [false, "Still 1 car per functional unit."],
      sb: [false, "Still cradle to grave. The inventory changes (recycled instead of virgin input), and you must state how recycled input and end-of-life recycling are credited."] },
    { key: "light", name: "Narrowing: a lighter structure and a right-sized battery", pattern: "Narrow", stage: "Raw materials, manufacturing, use",
      fu: [false, "Same service, as long as range and capacity still meet the functional unit. Check that five occupants and the daily range are still provided."],
      rf: [false, "Still 1 car, with a smaller bill of materials and lower energy use per km."],
      sb: [false, "Same stages. Only the amounts inside them change."] },
    { key: "repair", name: "Repair & maintenance, upgrade: modular parts and battery modules, life extended", pattern: "Slow", stage: "Use and maintenance", life: 300000,
      fu: [true, "The functional unit ties 225,000 km to a 15-year lifetime. A longer life breaks that pair: either redefine it (for example 300,000 km in 20 years) and compare both designs on the new one, or keep it and change the reference flow."],
      rf: [true, "If the functional unit is kept, one car delivers more than one functional unit: 225,000 / 300,000 = 0.75 car, plus the spare parts and modules consumed."],
      sb: [true, "Maintenance is already inside, but production of spare parts, diagnosis and workshop activity must now be modelled explicitly."] },
    { key: "reman", name: "Remanufacture: restore removed components and use them as spare parts", pattern: "Slow / close", stage: "Use, end of life",
      fu: [false, "The car delivers the same service."],
      rf: [false, "Still 1 car, but its maintenance flow now contains remanufactured instead of new parts."],
      sb: [true, "Take-back logistics, inspection and remanufacturing processes enter the system, and you must decide how the burden of the original part is shared between its lives."] },
    { key: "battery", name: "Repurpose: second life of the battery as stationary storage", pattern: "Slow / close", stage: "End of life",
      fu: [false, "The car's own service is unchanged. The battery gains a second function outside it."],
      rf: [false, "Still 1 car for the transport function."],
      sb: [true, "A second product system (energy storage) enters. Either expand the boundary to include it and the storage it replaces, or allocate the battery's impacts between the two lives."] },
    { key: "sharing", name: "Sharing / pooling platforms: the E2 offered as shared mobility", pattern: "Narrow (use idle capacity)", stage: "Business model, use", occ: 2.5,
      fu: [true, "Vehicle-km no longer measure the service when occupancy and utilisation change. Use passenger-km: 225,000 km × 1.5 people = 337,500 passenger-km as the common unit."],
      rf: [true, "At a higher occupancy one car delivers more passenger-km, so less than 1 car is needed per functional unit. Faster wear and a calendar life shorter than 15 years must be checked."],
      sb: [true, "The platform, its data infrastructure, cleaning and relocation of cars come in. Also check which trips are replaced: a rebound if they were bus or bicycle trips."] },
    { key: "bio", name: "Renewables and non-toxic & benign materials in the interior", pattern: "Regenerate", stage: "Raw materials",
      fu: [false, "Same service, provided durability over 15 years is still met."],
      rf: [false, "Still 1 car."],
      sb: [false, "Same cradle-to-grave stages, but the raw material stage now contains agriculture or forestry, with land and water use that the fossil route did not have."] },
  ];
  function labAutonova(el) {
    const { controls, view } = QM.lab(el, {
      title: "AutoNova E2: functional unit, reference flow, system boundary",
      hint: "Current set-up (from the case): functional unit 225,000 km of passenger transport, up to five occupants, 15 years; reference flow 1 car; boundary cradle to grave. Pick a strategy. The judgements are reasoned suggestions for discussion, not official solutions.",
    });
    const strat = QM.select(controls, { label: "Circular strategy", value: "repair", options: STRATS.map((s) => [s.key, s.name]) });
    const gC = QM.group(controls, "Calculator");
    const km = QM.slider(gC, { label: "Distance one car lasts (km)", min: 150000, max: 400000, step: 25000, value: 300000, fmt: (v) => QM.fixed(v) });
    const occ = QM.slider(gC, { label: "Average occupancy (people)", min: 1, max: 5, step: 0.1, value: CAR.occupancy, fmt: (v) => QM.fixed(v, 1) });
    const box = h("div", { class: "table-wrap" });
    view.append(box);
    const stats = QM.stats(view, [
      { key: "rf", label: "Cars per 225,000 km" },
      { key: "pkm", label: "Passenger-km per car" },
      { key: "rfp", label: "Cars per 337,500 passenger-km" },
    ]);
    const verdict = verdictBox(view);
    const cell = (x) => "<td class='" + (x[0] ? "ce-yes" : "ce-no") + "'><b>" + (x[0] ? "Changes" : "No change") + "</b></td><td>" + x[1] + "</td>";
    function update() {
      const s = STRATS.find((x) => x.key === strat.value) || STRATS[0];
      box.innerHTML = "<table class='dt ce-auto'><tr><th>Item</th><th>Current (case)</th><th>With this strategy</th><th>Reasoning</th></tr>" +
        "<tr><td><b>Functional unit</b></td><td>Passenger transport, up to five occupants, 225,000 km in 15 years</td>" + cell(s.fu) + "</tr>" +
        "<tr><td><b>Reference flow</b></td><td>1 AutoNova E2 passenger car</td>" + cell(s.rf) + "</tr>" +
        "<tr><td><b>System boundary</b></td><td>Cradle to grave</td>" + cell(s.sb) + "</tr></table>" +
        "<p class='ce-note'>Pattern: <b>" + QM.esc(s.pattern) + "</b>. Life cycle part affected: <b>" + QM.esc(s.stage) + "</b>.</p>";
      const rf = E2.km / km.value;
      const basePkm = E2.km * CAR.occupancy; // 337,500
      const pkm = km.value * occ.value;
      stats.set("rf", fmt(rf, 3), rf < 1 ? "good" : rf > 1 ? "bad" : "");
      stats.set("pkm", QM.fixed(pkm));
      stats.set("rfp", fmt(basePkm / pkm, 3), basePkm / pkm < 1 ? "good" : basePkm / pkm > 1 ? "bad" : "");
      const changes = [s.fu[0] ? "functional unit" : null, s.rf[0] ? "reference flow" : null, s.sb[0] ? "system boundary" : null].filter(Boolean);
      verdict.className = "verdict " + (changes.length ? "warn" : "good");
      verdict.innerHTML = (changes.length ? "This strategy touches the <b>" + changes.join("</b>, the <b>") + "</b>. " : "The three items can stay as they are; only the inventory inside the boundary changes. ") +
        "Calculator: a car that lasts " + QM.fixed(km.value) + " km delivers the 225,000 km functional unit with <b>" + fmt(rf, 3) + " car</b> (225,000 / " + QM.fixed(km.value) + "). " +
        "At " + QM.fixed(occ.value, 1) + " people it delivers <b>" + QM.fixed(pkm) + " passenger-km</b>, so 337,500 passenger-km (the current car at the lecture's 1.5 people per trip) need <b>" + fmt(basePkm / pkm, 3) + " car</b>. The slider values are illustrative.";
    }
    strat.onchange = () => {
      const s = STRATS.find((x) => x.key === strat.value);
      if (s && s.life) km.set(s.life);
      if (s && s.occ) occ.set(s.occ);
      update();
    };
    km.onchange = update; occ.onchange = update;
    update();
  }

  QM.boot("circular-economy", {
    "gold": labGold,
    "rebound": labRebound,
    "value": labValue,
    "material": labMaterial,
    "pattern-sorter": labPatternSorter,
    "scanner": labScanner,
    "readiness": labReadiness,
    "netzero": labNetzero,
    "autonova": labAutonova,
  }, QUIZ);
})();
