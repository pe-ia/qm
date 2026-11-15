/* Course guide: the quiz bank and the labs (quantity per functional unit, avoided energy from incineration,
   a character counter for the case study tasks, and a progress dashboard across all modules).
   Figures from the week 1 teaching session slides and the "Sustainability Tool Instructions". */
(function () {
  "use strict";
  const h = QM.h;
  const fmt = QM.fmt;

  /* The pages of the site, for the dashboard (key, label). */
  const PAGES = [
    ["sustainability-challenges", "W1 Problems, relevance and obligations"],
    ["assessment-framework", "W2 Assessment framework and FU"],
    ["case-study-satellites", "Case study: Satellites"],
    ["carbon-footprint", "W4 Carbon footprint"],
    ["health", "W5 Health dimensions"],
    ["economic-dimension", "W6 LCC and MCDA"],
    ["absolute-sustainability", "W7 Absolute sustainability"],
    ["resource-management", "W8 Resource management"],
    ["course-guide", "Course guide"],
    ["tool-walkthrough", "The tool, hands on"],
  ];

  /* Case study length limits: the course defaults (week 1 teaching session, formalities of task 1 to 3)
     and the Satellites case's own limits (case description V2 and the task sheets). */
  const LIMITS = {
    course: { t1: 7200, t2: 9600, t3: 9600 },
    sat: { t1: 4800, t2: 7200, t3: 7200 },
  };

  /* =====================================================================
     Quiz bank
     ===================================================================== */
  const QUIZ = {
    "at-a-glance": [
      { q: "Which part of the course does the multiple-choice exam focus on?", options: [
        ["The general modules, with conceptual and calculation-based questions", true, "That is what the assessment slide of the week 1 teaching session says. The case study is assessed through Task 3."],
        ["The case study tasks of your own group", false, "The case study counts through the Task 3 submission (40%). The exam is individual and about the general modules."],
        ["Only the week 1 to week 3 material", false, "The exam covers the general modules of the whole course, not the introduction weeks only."],
        ["The quality of your peer feedback", false, "Peer feedback is complete or incomplete and is an exam prerequisite, not exam content."],
      ] },
      { q: "How does the course justify using <em>quantitative</em> methods?", options: [
        ["\"You cannot manage what you cannot measure\"", true, "That is the slide's one-line answer: without numbers you cannot tell whether an option is better, or good enough."],
        ["Because qualitative arguments are always wrong", false, "The course also asks you to reflect critically and qualitatively; numbers are a tool for that, not a replacement."],
        ["Because the exam only has calculation questions", false, "The exam has both conceptual and calculation-based questions."],
        ["Because sustainability is defined by a single number", false, "The course works with several dimensions (environment, health, economy) and several indicators per dimension."],
      ] },
      { q: "Which of these is one of the course's learning objectives?", options: [
        ["Describe the main components of an absolute environmental sustainability assessment", true, "It is in the list from the course description, and week 7 teaches exactly that."],
        ["Certify a company's environmental management system to ISO 14001", false, "Not part of the course. The course is about quantifying the sustainability of products, services and practices."],
        ["Write and maintain a life cycle inventory database", false, "You use a copy of a database in the tool; building one is not a course objective."],
        ["Design a satellite", false, "The Satellites case is about assessing a satellite system, not designing it."],
      ] },
    ],
    teachers: [
      { q: "Who teaches the economic dimension (life cycle costing, MCDA and AHP)?", options: [
        ["Georgios Manthos, DTU Sustain", true, "He gives the week 6 video lectures on LCC and on MCDA and AHP."],
        ["Olivier Jolliet, DTU Sustain", false, "He teaches the carbon footprint and environmental indicators (week 4) and the health dimensions (week 5)."],
        ["Michael Hauschild, DTU Sustain", false, "He teaches planetary boundaries and absolute sustainability (week 7)."],
        ["Tim McAloone, DTU Construct", false, "He teaches circular economy, a later module."],
      ] },
      { q: "Which two modules does Olivier Jolliet teach?", options: [
        ["Carbon footprint and environmental indicators, and health dimensions", true, "Weeks 4 and 5; both use the same sustainability tool, first for CO2-eq and then for health."],
        ["Assessment framework and absolute sustainability", false, "Those are Stig Irving Olsen (week 2) and Michael Hauschild (week 7)."],
        ["Resource management and sustainability transitions", false, "Both of those are David Lusseau's."],
        ["Energy systems and circular economy", false, "Those are Asger Bech Abrahamsen and Tim McAloone with Giovana Monteiro Gomas."],
      ] },
      { q: "Who is the main course responsible?", options: [
        ["David Lusseau, Professor, DTU Aqua", true, "With Elena Corella Puertas and Stig Irving Olsen (DTU Sustain) as co-responsibles."],
        ["Stig Irving Olsen, Associate Professor, DTU Sustain", false, "He is a co-responsible and teaches week 2."],
        ["Niklas Braarud Jordal, DTU Sustain", false, "He is the course coordinator."],
        ["Each case study teacher", false, "Case study teachers plan their own case sessions, but the course has one main responsible."],
      ] },
    ],
    "weekly-rhythm": [
      { q: "What do the module descriptions ask you to do <em>before</em> a teaching session?", options: [
        ["Watch the video lectures, read the literature, and study the self-assessment if there is one", true, "These are the \"studies before\" of every module; the teaching session then works on the exercise."],
        ["Hand in the exercise spreadsheet", false, "Exercises are for practice and are not handed in."],
        ["Nothing: the session introduces the topic from scratch", false, "The sessions assume you have watched the videos; they focus on the exercise."],
        ["Write a summary for the teaching assistant", false, "No such requirement exists in the course material."],
      ] },
      { q: "Are the weekly exercises and self-assessments part of your grade?", options: [
        ["No, they are for practice only", true, "The module descriptions say so explicitly; you can take a self-assessment as many times as you like."],
        ["Yes, they count 20%", false, "The grade is 60% exam and 40% Task 3; there is no exercise component."],
        ["Only the self-assessments count", false, "Neither counts; some solution files are released after you submit a self-assessment."],
        ["They are exam prerequisites", false, "The prerequisites are submitting Task 1 and Task 2 and giving the peer feedback on both."],
      ] },
      { q: "What is the two-hour teaching session of a general module mainly for?", options: [
        ["An exercise: introduction and tool explanation, follow-up and interpretation, with guidance from teachers and teaching assistants", true, "That is the list on the teaching session slide; sometimes there is also time for the case study."],
        ["A repeat of the video lecture", false, "The lecture is watched beforehand; the session is for practice."],
        ["The multiple-choice exam of that week", false, "There is one exam at the end, on a course-specific date."],
        ["Group formation", false, "That happens in week 1 only."],
      ] },
    ],
    tool: [
      { q: "The functional unit is 720 lumen for 1 hour, which takes 15 candles. Each candle needs 10 g of paraffin. What goes in column G (quantity per FU) for the paraffin process, whose database unit is kg?", options: [
        ["$0.15$", true, "$15 \\times 10\\unit{g} = 150\\unit{g} = 0.15\\unit{kg}$, in the unit of the database process."],
        ["$150$", false, "That is the amount in grams. Column G must be in the database unit (kg), otherwise the footprint is 1000 times too large."],
        ["$0.01$", false, "That is the paraffin of one candle in kg. The FU needs 15 candles."],
        ["$10$", false, "That is the amount per candle in grams, which belongs in column E (quantity per unit), not in G."],
      ] },
      { q: "In the \"Carbon &amp; health footprint\" sheet, where does the amount of a process needed for one functional unit go?", options: [
        ["Column G, quantity per FU", true, "Column E is the amount per product unit and F its unit; G is what the footprint is calculated from."],
        ["Column B", false, "Column B is where the process number goes."],
        ["Column E", false, "E is the amount needed for one product unit (for example one candle), before scaling to the FU."],
        ["In the Ecoinvent sheet next to the process", false, "The database sheet is a reference; you never edit it."],
      ] },
      { q: "Incinerating $m = 2\\unit{kg}$ of waste with energy content $H = 10\\unit{MJ/kg}$ at an electric efficiency of $25\\%$. How much electricity is avoided?", options: [
        ["$1.39\\unit{kWh}$", true, "$E = m H \\eta / 3.6 = 2 \\times 10 \\times 0.25 / 3.6 = 1.39\\unit{kWh}$."],
        ["$5\\unit{kWh}$", false, "$2 \\times 10 \\times 0.25 = 5$ is in MJ. Divide by $3.6\\unit{MJ/kWh}$ to get kWh."],
        ["$18\\unit{kWh}$", false, "That multiplies by 3.6 instead of dividing."],
        ["$20\\unit{kWh}$", false, "That ignores the efficiency and the unit conversion."],
      ] },
      { q: "In the \"Scenario ranking\" sheet, when are the weight ratios accepted as consistent?", options: [
        ["When the consistency ratio is below 0.1 (shown in green)", true, "The tool instructions: the CR has to be less than 0.1 for a robust ranking; the cell turns red otherwise."],
        ["When the consistency ratio is exactly 1", false, "A CR of 1 means the judgements are as inconsistent as random ones."],
        ["When every weight is above 0.1", false, "The check is on the consistency of the pairwise judgements, not on the size of the weights."],
        ["Always, with two factors or more", false, "With two factors the matrix is always consistent; with three or more you need the check."],
      ] },
      { q: "You type a process number in column B of the footprint sheet and the row stays empty. What is the most likely reason?", options: [
        ["The process number is not in the \"Selected processes\" sheet", true, "The tool instructions: the lookup only works if the process number exists in Selected processes. Add it there first."],
        ["The functional unit is not defined yet", false, "The FU affects column G, not whether the row fills in."],
        ["The quantity per unit in column E is zero", false, "A zero quantity gives zero impacts, but the descriptive columns still fill in."],
        ["Process numbers must be entered as negative numbers", false, "Negative amounts (avoided energy) go in the quantity columns, not in the process number."],
      ] },
    ],
    tasks: [
      { q: "What is the maximum length of Task 2, unless the case study description says otherwise?", options: [
        ["9,600 characters, about four normal pages, excluding bibliography and tables", true, "Task 1 is 7,200 characters (three pages); Task 2 and Task 3 are 9,600 (four pages)."],
        ["7,200 characters", false, "That is the limit for Task 1."],
        ["2,400 characters", false, "That is one normal page."],
        ["There is no limit", false, "Each task has a stated maximum."],
      ] },
      { q: "How is peer feedback given?", options: [
        ["Individually: each student reviews two submissions from other groups in the same case study, addressing every criterion", true, "That is the rule for Task 1 and Task 2; it is an exam prerequisite."],
        ["By the group, as one joint review", false, "Submission is per group, but peer feedback is individual."],
        ["By the teaching assistants only", false, "Students review each other; teachers grade Task 3."],
        ["With the help of a language model, if declared", false, "Declaring language model use applies to submissions. In peer feedback, AI is not allowed at all."],
      ] },
      { q: "What must the Task 3 submission include besides the task itself?", options: [
        ["A table of contributions agreed by the group, and an annex with the final Task 1 and Task 2", true, "So the teacher can follow the changes made after peer feedback."],
        ["Peer feedback on two other groups' Task 3", false, "Task 3 has no peer feedback."],
        ["The filled-in exercise spreadsheets of weeks 4 to 7", false, "The exercises are practice material; they are not attached."],
        ["A signed declaration that no language model was used", false, "Language model use must be declared, not forbidden, in submissions."],
      ] },
      { q: "Who submits a task?", options: [
        ["One student on behalf of the group", true, "Every task is submitted by only one student from each group."],
        ["Every student separately", false, "That would give duplicates; only peer feedback is individual."],
        ["The case study teacher", false, "The group submits; the teacher assesses."],
        ["The teaching assistant of your room", false, "The group submits in the FeedbackFruits element (Task 1, Task 2) or under CASE STUDIES (Task 3)."],
      ] },
    ],
    assessment: [
      { q: "How much does the multiple-choice exam count in the final grade?", options: [
        ["60%", true, "The exam counts 60% and Task 3 counts 40%."],
        ["40%", false, "That is Task 3."],
        ["100%", false, "Task 3 also counts."],
        ["50%", false, "50% is the minimum share of correct answers needed to pass, not the weight."],
      ] },
      { q: "A student gets 45% of the multiple-choice questions right and the group's Task 3 is excellent. What happens?", options: [
        ["The student does not pass the course", true, "At least 50% correct in the exam is required to pass, whatever Task 3 gets."],
        ["The student passes, because 0.6 x 45% + 0.4 x 100% is above 50%", false, "The weighting only applies once the exam floor is met."],
        ["The student passes with 02", false, "Below the exam floor the course is failed."],
        ["Task 3 is graded twice to compensate", false, "There is no such rule."],
      ] },
      { q: "Which of these is an exam prerequisite?", options: [
        ["Submitting Task 1 and Task 2 and giving peer feedback on both", true, "Both submissions and both rounds of peer feedback are required."],
        ["Getting every self-assessment right", false, "Self-assessments are practice only."],
        ["Attending every teaching session", false, "Attendance is not listed as a prerequisite."],
        ["Submitting Task 3 before week 13", false, "Task 3 has its own deadline but it is not the prerequisite; it is graded."],
      ] },
      { q: "What is the lowest passing grade on the Danish 7-point scale?", options: [
        ["02 (ECTS E)", true, "12, 10, 7, 4 and 02 pass; 00 and -3 fail; IG means the exam requirements were not fulfilled."],
        ["00 (ECTS Fx)", false, "00 is a fail."],
        ["4 (ECTS D)", false, "4 passes, but 02 is lower and also passes."],
        ["-3 (ECTS F)", false, "-3 is the lowest grade and a fail."],
      ] },
    ],
    "using-this-site": [
      { q: "You picked a wrong option in a quiz. What is the most useful next step?", options: [
        ["Read its explanation, then try the others and read theirs too", true, "Every option explains why it is right or wrong; the wrong ones usually describe a typical mistake that the exam's distractors also use."],
        ["Reset the quiz immediately", false, "You would lose the record of which questions you got right on the first try."],
        ["Skip to the cheat sheet", false, "The cheat sheet is for revision; the explanation tells you what went wrong."],
        ["Nothing: only the first answer counts", false, "Nothing is graded here; the point is to learn from the explanation."],
      ] },
      { q: "Where are your quiz answers stored?", options: [
        ["Only in this browser, on this device", true, "The site has no server; answers are kept in the browser's local storage, and the Reset button clears them."],
        ["On DTU Learn", false, "This is an unofficial study aid, not connected to DTU Learn."],
        ["On a server that the teachers can see", false, "There is no server."],
        ["Nowhere: they are lost when you leave the page", false, "They are kept in local storage, unless your browser blocks it or you use a private window."],
      ] },
    ],
  };

  /* =====================================================================
     Labs
     ===================================================================== */

  /* --- Quantity per functional unit (tool instructions, section 3.2) --- */
  function labPerFu(el) {
    const { controls, view } = QM.lab(el, {
      title: "Quantity per functional unit, and the classic unit mistake",
      hint: "The tool's candle example: the FU is 720 lumen for 1 hour, which takes about 15 candles of 10 g paraffin each. The emission factor here is illustrative, not from the course database.",
    });
    const q = QM.slider(controls, { label: "Paraffin per candle, column E (g)", min: 1, max: 40, value: 10, fmt: (v) => v + " g" });
    const n = QM.slider(controls, { label: "Candles per functional unit", min: 1, max: 30, value: 15 });
    const c = QM.slider(controls, { label: "Illustrative factor (kg CO2-eq per kg)", min: 0.1, max: 3, step: 0.1, value: 1, fmt: (v) => v.toFixed(1) });
    const mode = QM.seg(controls, { label: "What you type in column G", options: [["kg", "kg (database unit)"], ["g", "grams by mistake"]], value: "kg" });
    const stats = QM.stats(view, [
      { key: "Q", label: "Quantity per FU (kg)" },
      { key: "G", label: "Number typed in column G" },
      { key: "I", label: "Footprint per FU" },
    ]);
    const verdict = h("div", { class: "verdict" });
    view.append(verdict);
    function update() {
      const Qkg = (n.value * q.value) / 1000;
      const typed = mode.value === "kg" ? Qkg : n.value * q.value;
      const footprint = typed * c.value;
      stats.set("Q", fmt(Qkg, 3) + " kg");
      stats.set("G", fmt(typed, 3), mode.value === "kg" ? "good" : "bad");
      stats.set("I", fmt(footprint, 3) + " kg CO2-eq", mode.value === "kg" ? "" : "bad");
      verdict.className = "verdict " + (mode.value === "kg" ? "good" : "bad");
      verdict.innerHTML = mode.value === "kg"
        ? "<b>$Q = " + n.value + " \\times " + q.value + "\\unit{g} = " + fmt(n.value * q.value) + "\\unit{g} = " + fmt(Qkg, 3) + "\\unit{kg}$.</b> Typed in kg, the footprint is $Q \\times c = " + fmt(footprint, 3) + "\\unit{kg}\\ \\COeq$ per functional unit."
        : "<b>The footprint is 1000 times too large.</b> The database factor is per kg, so typing " + fmt(typed) + " (grams) makes the tool count " + fmt(typed) + " kg of paraffin. The \"Check\" column in the tool is there to catch values like this.";
      QM.math(verdict);
    }
    [q, n, c, mode].forEach((x) => (x.onchange = update));
    update();
  }

  /* --- Avoided electricity and heat (tool instructions, section 3.1) --- */
  function labAvoided(el) {
    const { controls, view } = QM.lab(el, {
      title: "Avoided electricity and heat from incinerated waste",
      hint: "The tool's example burns 0.015 kg of waste. The energy content and the efficiencies below are illustrative values to play with.",
    });
    const m = QM.slider(controls, { label: "Mass incinerated (kg)", min: 0.005, max: 1, step: 0.005, value: 0.015, fmt: (v) => v.toFixed(3) + " kg" });
    const H = QM.slider(controls, { label: "Energy content (MJ/kg)", min: 5, max: 45, step: 1, value: 40, fmt: (v) => v + " MJ/kg" });
    const el_ = QM.slider(controls, { label: "Electric efficiency", min: 0, max: 0.4, step: 0.01, value: 0.2, fmt: (v) => QM.pct(v) });
    const ht = QM.slider(controls, { label: "Heat efficiency", min: 0, max: 0.9, step: 0.01, value: 0.7, fmt: (v) => QM.pct(v) });
    const stats = QM.stats(view, [
      { key: "E", label: "Energy in the waste (MJ)" },
      { key: "el", label: "Avoided electricity (kWh)" },
      { key: "heat", label: "Avoided heat (MJ)" },
    ]);
    const verdict = h("div", { class: "verdict" });
    view.append(verdict);
    function update() {
      const E = m.value * H.value;
      const kwh = (E * el_.value) / 3.6;
      const heat = E * ht.value;
      stats.set("E", fmt(E, 3));
      stats.set("el", fmt(kwh, 3), "good");
      stats.set("heat", fmt(heat, 3), "good");
      verdict.className = "verdict good";
      verdict.innerHTML = "$E_\\text{el} = " + m.value.toFixed(3) + " \\times " + H.value + " \\times " + el_.value.toFixed(2) + " / 3.6 = " + fmt(kwh, 3) + "\\unit{kWh}$ and $E_\\text{heat} = " + m.value.toFixed(3) + " \\times " + H.value + " \\times " + ht.value.toFixed(2) + " = " + fmt(heat, 3) + "\\unit{MJ}$. Enter both as <b>negative</b> amounts of an electricity and a heat process in the disposal stage, so that they are subtracted from the footprint.";
      QM.math(verdict);
    }
    [m, H, el_, ht].forEach((x) => (x.onchange = update));
    update();
  }

  /* --- Character counter for the case study tasks --- */
  function labChars(el) {
    const { controls, view } = QM.lab(el, {
      title: "How long is my task text?",
      hint: "Paste the body text of your task (without the bibliography and tables). Nothing leaves your browser.",
    });
    el.classList.add("wide");
    const which = QM.seg(controls, { label: "Limits", options: [["sat", "Satellites case"], ["course", "Course default"]], value: "sat" });
    const task = QM.seg(controls, { label: "Task", options: [["t1", "Task 1"], ["t2", "Task 2"], ["t3", "Task 3"]], value: "t1" });
    const text = QM.textInput(controls, { label: "Body text", rows: 7, placeholder: "Paste your text here" });
    const stats = QM.stats(view, [
      { key: "with", label: "Characters with spaces" },
      { key: "without", label: "Characters without spaces" },
      { key: "words", label: "Words" },
      { key: "pages", label: "Normal pages (2,400 characters)" },
    ]);
    const bar = h("div", { class: "meter" }, [h("div", { class: "meter-track" }, [h("div", { class: "meter-fill" })])]);
    const fill = bar.querySelector(".meter-fill");
    view.append(bar);
    const verdict = h("div", { class: "verdict" });
    view.append(verdict);
    function update() {
      const s = text.value;
      const withSp = s.length;
      const without = s.replace(/\s/g, "").length;
      const words = (s.trim().match(/\S+/g) || []).length;
      const lim = LIMITS[which.value][task.value];
      const over = withSp > lim;
      stats.set("with", QM.fixed(withSp) + " / " + QM.fixed(lim), over ? "bad" : withSp > 0.9 * lim ? "warn" : "good");
      stats.set("without", QM.fixed(without));
      stats.set("words", QM.fixed(words));
      stats.set("pages", fmt(withSp / 2400, 2));
      if (fill) {
        fill.style.width = Math.min(100, (100 * withSp) / lim) + "%";
        fill.style.background = over ? "var(--bad)" : withSp > 0.9 * lim ? "var(--warn)" : "var(--accent)";
      }
      verdict.className = "verdict " + (over ? "bad" : "good");
      verdict.innerHTML = !withSp
        ? "Paste some text to count it. The limits are stated in characters; when a limit does not say otherwise, count characters including spaces to be safe."
        : over
          ? "<b>" + QM.fixed(withSp - lim) + " characters over</b> the limit of " + QM.fixed(lim) + " (counting spaces). Tables and the bibliography do not count, so move tabular material into tables or cut text."
          : "<b>" + QM.fixed(lim - withSp) + " characters left</b> of " + QM.fixed(lim) + " (counting spaces). Without spaces you are at " + QM.fixed(without) + ".";
    }
    which.onchange = update;
    task.onchange = update;
    text.onchange = update;
    update();
  }

  /* --- Progress across all modules (reads the per-page summaries in local storage) --- */
  function labDashboard(el) {
    const { controls, view } = QM.lab(el, {
      title: "Your progress across the modules",
      hint: "Each module page saves a summary of your answers in this browser when you visit it. Pages you have not opened yet show as not started.",
    });
    el.classList.add("wide");
    const row = QM.btnRow(controls);
    const canvas = h("canvas", { class: "chart short" });
    const tableWrap = h("div", { class: "table-wrap" });
    const verdict = h("div", { class: "verdict" });
    view.append(canvas, tableWrap, verdict);
    let data = [];
    const draw = QM.bars(canvas, () => ({
      bars: data.map((d) => ({ label: d.short, value: d.total ? (100 * d.answered) / d.total : 0, color: d.total && d.answered === d.total ? "ok" : "accent" })),
      y: { min: 0, max: 100, label: "% answered", fmt: (v) => Math.round(v) },
    }));
    function update() {
      data = PAGES.map(([key, label]) => {
        const s = QM.store.get("qm-summary-" + key, null) || {};
        return { key, label, short: label.split(" ")[0], answered: s.answered || 0, total: s.total || 0, first: s.firstRight || 0 };
      });
      const tab = h("table", { class: "dt" });
      tab.innerHTML = "<thead><tr><th>Module</th><th class=\"num\">Answered</th><th class=\"num\">Right first try</th></tr></thead>";
      const tb = h("tbody");
      let A = 0, T = 0, F = 0;
      data.forEach((d) => {
        A += d.answered; T += d.total; F += d.first;
        const tr = h("tr", { class: d.total && d.answered === d.total ? "good" : "" });
        tr.append(
          h("td", null, [h("a", { href: d.key + ".html", text: d.label })]),
          h("td", { class: "num", text: d.total ? d.answered + " / " + d.total : "not started" }),
          h("td", { class: "num", text: d.answered ? d.first + " (" + Math.round((100 * d.first) / d.answered) + "%)" : "-" })
        );
        tb.append(tr);
      });
      tab.append(tb);
      tableWrap.innerHTML = "";
      tableWrap.append(tab);
      verdict.className = "verdict " + (T && A === T ? "good" : "");
      verdict.innerHTML = T
        ? "<b>" + A + " of " + T + " questions answered</b> on the pages you have visited, " + F + " of them right on the first try" + (A ? " (" + Math.round((100 * F) / A) + "%)" : "") + ". The exam needs at least 50% correct; aim well above that here, where you can read every explanation."
        : "No answers saved yet in this browser. Open a module page and try its questions.";
      draw();
    }
    QM.button(row, "Refresh", update);
    update();
  }

  QM.boot("course-guide", { perfu: labPerFu, avoided: labAvoided, chars: labChars, dashboard: labDashboard }, QUIZ);
})();
