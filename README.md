# QM Study

Interactive study notes for the course **1210X Quantitative Methods to Assess Sustainability** (12105, Polytechnical Foundation, DTU, Fall 2026).

Every concept is explained in three layers: first **in plain words** (an everyday analogy, no jargon), then **how it works** (the intuitive technical explanation with the numbers from the lectures and exercises), then **formally** (the definitions and equations, each formula read aloud in words, with worked examples). Along the way there are interactive labs that rebuild the methods behind the course's sustainability tool, and multiple-choice questions, conceptual and calculation-based like the exam, where every answer option explains why it is right or wrong. Each page ends with a cheat sheet.

| Week | Page | Module |
|------|------|--------|
| 1 | [`sustainability-challenges.html`](site/sustainability-challenges.html) | Problems, relevance and obligations |
| 2 | [`assessment-framework.html`](site/assessment-framework.html) | Assessment framework and functional unit |
| 3 | [`case-study-satellites.html`](site/case-study-satellites.html) | Case study: Satellites |
| 4 | [`carbon-footprint.html`](site/carbon-footprint.html) | Environmental indicators and carbon footprint |
| 5 | [`health.html`](site/health.html) | Health dimensions |
| 6 | [`economic-dimension.html`](site/economic-dimension.html) | Economic dimension: LCC and MCDA |
| 7 | [`absolute-sustainability.html`](site/absolute-sustainability.html) | Planetary boundaries and absolute sustainability |
| 8 | [`resource-management.html`](site/resource-management.html) | Resource management |
| 10 | [`energy-systems.html`](site/energy-systems.html) | Energy systems and decarbonisation |
| 11 | [`circular-economy.html`](site/circular-economy.html) | Circular economy |
| 12 | [`sustainability-transitions.html`](site/sustainability-transitions.html) | Sustainability transitions |
| | [`course-guide.html`](site/course-guide.html) | Course guide: modules, weekly rhythm, the sustainability tool, case study tasks, exam |
| | [`tool-walkthrough.html`](site/tool-walkthrough.html) | The sustainability tool, hands on: the spreadsheet sheet by sheet, with working snippets filled with mock data (no ecoinvent data) |

Of the course's several case studies, only **Satellites** is covered: it is the one our group did.

## Running it

The site is plain HTML, CSS and JavaScript with no build step. Open `site/index.html` in a browser, or serve the `site/` folder from any static host (the included GitHub Actions workflow deploys it to GitHub Pages). All libraries are vendored, so it also works offline and from `file://`. Quiz progress is stored in the browser's `localStorage` only.

## Layout

```
site/
  index.html                  home page with one card per module
  <module>.html               one page per module
  course-guide.html           how the course, the tool, the case study and the exam work
  tool-walkthrough.html       the tool spreadsheet hands on, with mock data
  assets/css/style.css        shared styles (light and dark theme, the three explanation layers)
  assets/css/<page>.css       page-specific styles, where needed
  assets/js/core.js           shared runtime: navigation, theme, quiz engine, lab helpers, math rendering,
                              number formatting and small canvas charts
  assets/js/<page>.js         the page's question bank and interactive labs
  assets/vendor/katex/        KaTeX 0.16 (math rendering), MIT licence
  img/<page>/                 figures from the module's slides and readings
```

## Scope

The site is for studying the general modules and for understanding the Satellites case. It deliberately contains nothing that solves the graded case study tasks: it explains the case, its data and the methods, but does not write the deliverables. It also does not reproduce the ecoinvent data in the course spreadsheets, which may only be used within DTU courses; the labs use numbers shown in the lectures and readings, or values marked as illustrative.

## Credits

### Course material

All content this site is based on comes from the video lectures, slides, exercises, self-assessments and tool instructions of **1210X Quantitative Methods to Assess Sustainability** at the Technical University of Denmark (DTU). Course responsible David Lusseau (DTU Aqua), co-responsibles Elena Corella Puertas and Stig Irving Olsen (DTU Sustain), coordinator Niklas Braarud Jordal (DTU Sustain). Module teachers:

| Week | Module | Teachers |
|------|--------|----------|
| 1 | Problems, relevance and obligations | Stig Irving Olsen, David Lusseau, Elena Corella Puertas |
| 2 | Assessment framework and functional units | Stig Irving Olsen |
| 3 | Case study Satellites | Oliver Pedros, Beatriz Sanz |
| 4 | Carbon footprint and environmental indicators | Olivier Jolliet |
| 5 | Health dimensions | Olivier Jolliet |
| 6 | Economic dimension | Georgios Manthos |
| 7 | Planetary boundaries and absolute sustainability | Michael Hauschild |
| 8 | Resource management, criticality and scarcity | David Lusseau |

The week 8 teaching session slides are by Berthe Vastenhoud. Readings used, by week:

| Week | Readings |
|------|----------|
| 1 | Steffen, Rockström, Richardson, Lenton et al. (2018), *Trajectories of the Earth System in the Anthropocene*, PNAS 115(33); European Commission, *EU taxonomy for sustainable activities* (web page) |
| 2 | McAloone and Bey (2009), *Environmental improvement through product development: a guide*, Danish EPA; Neugebauer et al. (2015), Journal of Cleaner Production 102 (as presented in the lecture) |
| 3 | Singh, Newland, Young and Braun (2025), *Formulating the Space Footprint: A Model for Quantifying Space Sustainability*, Proc. 9th European Conference on Space Debris |
| 6 | Toniolo, Tosato, Gambaro and Ren (2020), *Life cycle thinking tools: LCA, LCC and SLCA*, in *Life Cycle Sustainability Assessment for Decision-Making*; Canco, Kruja and Iancu (2021), *AHP, a reliable method for quality decision making*, Sustainability 13 |
| 7 | Hauschild (2022), *Sustainability in manufacturing: relative and absolute perspectives*; Steffen, Richardson, Rockström et al. (2015), *Planetary boundaries: guiding human development on a changing planet*, Science 347; Heide, Hauschild and Ryberg (2023), *Reflecting the importance of human needs fulfilment in absolute sustainability assessments*, Journal of Industrial Ecology |
| 8 | Graedel, Harper, Nassar, Nuss and Reck (2015), *Criticality of metals and metalloids*, PNAS 112(14); Tsikliras and Froese (2018), *Maximum sustainable yield*, Encyclopedia of Ecology; Ostrom (2009), Nobel prize lecture |

Further sources shown on the slides are credited in the figure captions. Where a page adds background that is not in the course material (for example IPCC AR6 values), it says so. The course material and its figures remain the property of their authors and of the original sources credited on the slides. This site is an unofficial study aid; it is not affiliated with or endorsed by DTU or the teachers.

All trademarks and product names belong to their respective owners.

### Removal requests

If you are a rights holder and would like a figure or page removed, please open an issue and it will be taken down.
