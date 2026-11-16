/* QM Study: shared runtime (theme, navigation, quizzes, lab helpers, math rendering, number formatting, charts).
   Plain script, no build step, works from file:// as well as any static host. */
(function () {
  "use strict";

  const QM = (window.QM = window.QM || {});

  /* ---------- Storage (per-browser conveniences only) ---------- */
  QM.store = {
    get(key, fallback) {
      try {
        const v = localStorage.getItem(key);
        return v == null ? fallback : JSON.parse(v);
      } catch (e) {
        return fallback;
      }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ }
    },
    remove(key) {
      try { localStorage.removeItem(key); } catch (e) { /* ignore */ }
    },
  };

  /* ---------- Theme ---------- */
  const THEME_KEY = "qm-theme";
  const media = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function effectiveTheme() {
    const forced = document.documentElement.getAttribute("data-theme");
    if (forced) return forced;
    return media && media.matches ? "dark" : "light";
  }
  function applyTheme(theme) {
    if (theme) document.documentElement.setAttribute("data-theme", theme);
    else document.documentElement.removeAttribute("data-theme");
    document.dispatchEvent(new CustomEvent("qm:theme"));
  }
  applyTheme(QM.store.get(THEME_KEY, null));
  if (media && media.addEventListener) {
    media.addEventListener("change", () => document.dispatchEvent(new CustomEvent("qm:theme")));
  }
  QM.toggleTheme = function () {
    const next = effectiveTheme() === "dark" ? "light" : "dark";
    QM.store.set(THEME_KEY, next);
    applyTheme(next);
  };

  QM.css = function (name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  };

  /* ---------- Small DOM helpers ---------- */
  QM.h = function (tag, attrs, children) {
    const el = document.createElement(tag);
    if (attrs) {
      for (const k in attrs) {
        const v = attrs[k];
        if (v == null || v === false) continue;
        if (k === "class") el.className = v;
        else if (k === "html") el.innerHTML = v;
        else if (k === "text") el.textContent = v;
        else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
        else el.setAttribute(k, v === true ? "" : v);
      }
    }
    (children || []).forEach((c) => c != null && el.append(c));
    return el;
  };
  const h = QM.h;

  QM.clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  QM.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  QM.gauss = function (rand) {
    let u = 0, v = 0;
    while (u === 0) u = rand();
    while (v === 0) v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };

  /* ---------- Canvas with DPR, resize and theme redraw ---------- */
  QM.canvas = function (canvas, draw) {
    const ctx = canvas.getContext("2d");
    function render() {
      const r = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const w = Math.max(1, Math.round(r.width));
      const hgt = Math.max(1, Math.round(r.height));
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(hgt * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(hgt * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, hgt);
      draw(ctx, w, hgt);
    }
    if (window.ResizeObserver) new ResizeObserver(() => render()).observe(canvas);
    document.addEventListener("qm:theme", render);
    return render;
  };

  /* ---------- Lab scaffolding ---------- */
  QM.lab = function (el, opts) {
    el.classList.add("lab");
    el.innerHTML = "";
    const controls = h("div", { class: "lab-controls" });
    const view = h("div", { class: "lab-view" });
    el.append(
      h("div", { class: "lab-head" }, [
        h("span", { class: "lab-tag", text: "Try it" }),
        h("h3", { html: opts.title }),
      ]),
      opts.hint ? h("p", { class: "lab-hint", html: opts.hint }) : null,
      h("div", { class: "lab-body" }, [controls, view])
    );
    return { controls, view };
  };

  /* ---------- Floating-point noise ----------
     Binary floats cannot hold most decimals exactly, so 14 * 0.1 is 1.4000000000000001.
     QM.num rounds a number to 12 significant digits, which removes that noise and nothing else.
     QM.tidy does the same for numbers inside a piece of text. */
  QM.num = function (x) {
    return typeof x === "number" && isFinite(x) ? parseFloat(x.toPrecision(12)) : x;
  };
  QM.tidy = function (text) {
    return String(text).replace(/-?\d+\.\d{9,}(?:e[-+]?\d+)?/gi, function (m) { return String(QM.num(Number(m))); });
  };
  /* Safety net for lab read-outs that print a computed number directly: clean the text
     whenever a lab or an <output> changes. Code samples and typeset math are left alone. */
  (function () {
    if (!window.MutationObserver || !document.body) return;
    const NOISE = /\d\.\d{9,}/;
    function fix(node) {
      if (node.nodeType === 3) {
        const p = node.parentElement;
        if (!p || !NOISE.test(node.nodeValue) || !p.closest(".lab, output") || p.closest("pre, code, .katex, textarea")) return;
        const t = QM.tidy(node.nodeValue);
        if (t !== node.nodeValue) node.nodeValue = t;
      } else if (node.nodeType === 1 && NOISE.test(node.textContent)) {
        node.childNodes.forEach(fix);
      }
    }
    new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        if (m.type === "characterData") fix(m.target);
        else m.addedNodes.forEach(fix);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  })();

  let ctlId = 0;
  QM.slider = function (parent, o) {
    const id = "ctl-" + ++ctlId;
    const out = h("output", { for: id });
    const input = h("input", { id, type: "range", min: o.min, max: o.max, step: o.step || 1, value: o.value });
    const wrap = h("div", { class: "ctl" }, [
      h("label", { class: "ctl-label", for: id }, [h("span", { html: o.label }), out]),
      input,
    ]);
    parent.append(wrap);
    const api = {
      input,
      wrap,
      get value() {
        const raw = parseFloat(input.value);
        return QM.num(o.map ? o.map(raw) : raw);
      },
      set(v) { input.value = o.unmap ? o.unmap(v) : v; sync(); },
      onchange: null,
    };
    function sync() { out.textContent = QM.tidy(o.fmt ? o.fmt(api.value) : String(api.value)); }
    input.addEventListener("input", () => { sync(); api.onchange && api.onchange(); });
    sync();
    return api;
  };

  QM.seg = function (parent, o) {
    const wrap = h("div", { class: "ctl" });
    if (o.label) wrap.append(h("div", { class: "ctl-label" }, [h("span", { html: o.label })]));
    const group = h("div", { class: "seg", role: "group", "aria-label": (o.label || "").replace(/<[^>]+>/g, "") });
    const buttons = new Map();
    const api = {
      wrap,
      value: o.value,
      onchange: null,
      set(v, silent) {
        api.value = v;
        buttons.forEach((b, k) => b.setAttribute("aria-pressed", String(k === v)));
        if (!silent && api.onchange) api.onchange();
      },
      disable(flag) { buttons.forEach((b) => (b.disabled = !!flag)); wrap.style.opacity = flag ? "0.55" : ""; },
    };
    o.options.forEach(([val, label]) => {
      const b = h("button", { type: "button", html: label, onclick: () => api.set(val) });
      buttons.set(val, b);
      group.append(b);
    });
    wrap.append(group);
    parent.append(wrap);
    api.set(o.value, true);
    return api;
  };

  QM.group = function (parent, title) {
    const g = h("div", { class: "ctl-group" }, [h("div", { class: "ctl-group-title", html: title })]);
    parent.append(g);
    return g;
  };

  QM.stats = function (parent, defs) {
    const wrap = h("div", { class: "stats" });
    const map = {};
    defs.forEach((d) => {
      const v = h("div", { class: "stat-v", text: "-" });
      const box = h("div", { class: "stat" }, [h("div", { class: "stat-k", html: d.label }), v]);
      map[d.key] = { box, v };
      wrap.append(box);
    });
    parent.append(wrap);
    return {
      wrap,
      set(key, value, tone) {
        const s = map[key];
        s.v.innerHTML = value;
        s.box.className = "stat" + (tone ? " " + tone : "");
      },
    };
  };

  /* Run a callback only while an element is on screen (saves CPU for animations). */
  QM.whenVisible = function (el, onShow, onHide) {
    if (!window.IntersectionObserver) { onShow(); return; }
    new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? onShow() : onHide && onHide()));
    }, { rootMargin: "100px" }).observe(el);
  };

  /* ---------- Quiz engine ---------- */
  QM.initQuizzes = function (pageKey, bank) {
    const storeKey = "qm-quiz-" + pageKey;
    let state = QM.store.get(storeKey, {});
    const all = [];

    function save() { QM.store.set(storeKey, state); }

    document.querySelectorAll(".quiz[data-quiz]").forEach((box) => {
      const topic = box.dataset.quiz;
      const qs = bank[topic] || [];
      box.innerHTML = "";
      box.append(
        h("div", { class: "quiz-head" }, [
          h("span", { class: "quiz-title", text: "Check yourself" }),
          h("span", { class: "quiz-count", text: qs.length + (qs.length === 1 ? " question" : " questions") }),
        ])
      );
      qs.forEach((q, qi) => {
        const qid = topic + "#" + qi;
        all.push({ qid, topic });
        const card = h("div", { class: "q", "data-qid": qid });
        card.append(h("p", { class: "q-text" }, [h("span", { class: "q-num", text: "Q" + (qi + 1) }), h("span", { html: q.q })]));
        const list = h("ol", { class: "opts" });
        q.options.forEach((opt, oi) => {
          const [text, correct, why] = opt;
          const mark = h("span", { class: "opt-mark", "aria-hidden": "true" });
          const btn = h("button", { type: "button", class: "opt", "aria-expanded": "false" }, [
            h("span", { class: "opt-letter", text: "ABCDEF"[oi] }),
            h("span", { class: "opt-text", html: text }),
            mark,
          ]);
          const whyEl = h("div", { class: "why " + (correct ? "good" : "bad"), hidden: true, role: "status" }, [
            h("span", { class: "why-tag", text: correct ? "Correct." : "Not quite." }),
            h("span", { html: why }),
          ]);
          function reveal() {
            btn.classList.add(correct ? "correct" : "wrong");
            mark.textContent = correct ? "✓" : "✗";
            whyEl.hidden = false;
            btn.setAttribute("aria-expanded", "true");
            if (correct) card.classList.add("solved");
          }
          btn.addEventListener("click", () => {
            const s = state[qid] || (state[qid] = { tried: [] });
            if (s.first == null) { s.first = oi; s.firstCorrect = !!correct; }
            if (s.tried.indexOf(oi) === -1) s.tried.push(oi);
            if (correct) s.solved = true;
            save();
            reveal();
            refresh();
          });
          // restore
          const saved = state[qid];
          if (saved && saved.tried && saved.tried.indexOf(oi) !== -1) reveal();
          list.append(h("li", null, [btn, whyEl]));
        });
        card.append(list);
        box.append(card);
      });
    });

    function refresh() {
      const total = all.length;
      let answered = 0, firstRight = 0;
      const perTopic = {};
      all.forEach(({ qid, topic }) => {
        const s = state[qid];
        const t = (perTopic[topic] = perTopic[topic] || { n: 0, solved: 0 });
        t.n++;
        if (s && s.first != null) answered++;
        if (s && s.firstCorrect) firstRight++;
        if (s && s.solved) t.solved++;
      });
      document.querySelectorAll("[data-progress-answered]").forEach((el) => (el.textContent = answered + " / " + total));
      document.querySelectorAll("[data-progress-first]").forEach((el) => (el.textContent = firstRight));
      document.querySelectorAll("[data-progress-bar]").forEach((el) => (el.style.width = (total ? (answered / total) * 100 : 0) + "%"));
      document.querySelectorAll(".toc-dot[data-topic]").forEach((dot) => {
        const t = perTopic[dot.dataset.topic];
        dot.className = "toc-dot" + (t && t.solved === t.n && t.n ? " done" : t && t.solved ? " partial" : "");
        dot.title = t ? t.solved + " of " + t.n + " solved" : "";
      });
      QM.store.set("qm-summary-" + pageKey, { answered, firstRight, total });
    }

    document.querySelectorAll("[data-quiz-reset]").forEach((btn) =>
      btn.addEventListener("click", () => {
        if (!window.confirm("Reset all quiz answers on this page?")) return;
        state = {};
        QM.store.remove(storeKey);
        QM.initQuizzes(pageKey, bank);
      })
    );
    refresh();
    document.querySelectorAll(".quiz[data-quiz]").forEach((b) => QM.math && QM.math(b));
  };

  /* ---------- Page chrome: TOC, scrollspy, mobile nav, lightbox ---------- */
  QM.initPage = function () {
    // Table of contents from sections
    const toc = document.querySelector("[data-toc]");
    const topics = Array.from(document.querySelectorAll("section.topic:not([data-toc-extra])"));
    if (toc) {
      const parts = new Map();
      topics.forEach((sec) => {
        const part = sec.dataset.part || "";
        if (!parts.has(part)) parts.set(part, []);
        parts.get(part).push(sec);
      });
      parts.forEach((secs, part) => {
        const ol = h("ol");
        secs.forEach((sec) => {
          const num = sec.querySelector(".topic-num");
          const title = sec.dataset.short || sec.querySelector("h2").textContent;
          ol.append(
            h("li", null, [
              h("a", { href: "#" + sec.id, "data-nav": sec.id }, [
                h("span", { class: "toc-num", text: num ? num.textContent : "" }),
                h("span", { text: title }),
                sec.querySelector(".quiz") ? h("span", { class: "toc-dot", "data-topic": sec.querySelector(".quiz").dataset.quiz }) : h("span"),
              ]),
            ])
          );
        });
        toc.append(h("div", null, [part ? h("p", { class: "toc-part-title", text: part }) : null, ol]));
      });
      const extra = document.querySelectorAll("[data-toc-extra]");
      if (extra.length) {
        const ol = h("ol");
        extra.forEach((sec) =>
          ol.append(h("li", null, [h("a", { href: "#" + sec.id, "data-nav": sec.id }, [h("span", { class: "toc-num", text: "•" }), h("span", { text: sec.dataset.tocExtra }), h("span")])]))
        );
        toc.append(h("div", null, [h("p", { class: "toc-part-title", text: "Review" }), ol]));
      }
    }

    // Scrollspy
    const links = new Map();
    document.querySelectorAll("[data-nav]").forEach((a) => links.set(a.dataset.nav, a));
    const spyTargets = topics.concat(Array.from(document.querySelectorAll("[data-toc-extra]")));
    if (window.IntersectionObserver && spyTargets.length) {
      const visible = new Map();
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => visible.set(e.target.id, e.isIntersecting ? e.boundingClientRect.top : null));
          let best = null, bestTop = Infinity;
          spyTargets.forEach((s) => {
            const top = visible.get(s.id);
            if (top != null && Math.abs(top) < bestTop) { best = s.id; bestTop = Math.abs(top); }
          });
          if (best) links.forEach((a, id) => a.classList.toggle("active", id === best));
        },
        { rootMargin: "-20% 0px -60% 0px" }
      );
      spyTargets.forEach((s) => io.observe(s));
    }

    // Mobile nav
    document.querySelectorAll("[data-nav-toggle]").forEach((b) =>
      b.addEventListener("click", () => document.body.classList.toggle("nav-open"))
    );
    document.querySelectorAll(".scrim, .toc a").forEach((el) =>
      el.addEventListener("click", () => document.body.classList.remove("nav-open"))
    );
    document.querySelectorAll("[data-theme-toggle]").forEach((b) => b.addEventListener("click", QM.toggleTheme));

    // Lightbox for slide figures
    const lb = h("div", { class: "lightbox", role: "dialog", "aria-label": "Enlarged figure" }, [h("img", { alt: "" })]);
    document.body.append(lb);
    const lbImg = lb.querySelector("img");
    lb.addEventListener("click", () => lb.classList.remove("open"));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") { lb.classList.remove("open"); document.body.classList.remove("nav-open"); } });
    document.querySelectorAll(".fig-frame img").forEach((img) => {
      const btn = h("button", { type: "button", class: "fig-zoom", "aria-label": "Enlarge figure: " + img.alt });
      img.replaceWith(btn);
      btn.append(img);
      btn.addEventListener("click", () => {
        lbImg.src = img.src;
        lbImg.alt = img.alt;
        lb.classList.add("open");
      });
    });
  };
  /* ---------- Math (KaTeX) ---------- */
  /* Shared notation, so every page and lab writes the same symbols the same way. */
  QM.texMacros = {
    "\\CO": "\\mathrm{CO_2}",
    "\\COeq": "\\mathrm{CO_2\\text{-}eq}",
    "\\CH": "\\mathrm{CH_4}",
    "\\NO": "\\mathrm{N_2O}",
    "\\unit": "\\,\\mathrm{#1}",
    "\\GWP": "\\mathrm{GWP}",
    "\\CF": "\\mathit{CF}",
    "\\DALY": "\\mathrm{DALY}",
    "\\YLL": "\\mathrm{YLL}",
    "\\YLD": "\\mathrm{YLD}",
    "\\NPV": "\\mathrm{NPV}",
    "\\LCC": "\\mathrm{LCC}",
    "\\CI": "\\mathrm{CI}",
    "\\CR": "\\mathrm{CR}",
    "\\RI": "\\mathrm{RI}",
    "\\MSY": "\\mathrm{MSY}",
    "\\MEY": "\\mathrm{MEY}",
    "\\SoSOS": "\\mathrm{SoSOS}",
    "\\N": "\\mathbb{N}",
    "\\R": "\\mathbb{R}",
  };

  /* ---------- Numbers ---------- */
  /* Format a number for reading: `sig` significant digits (default 3), thousands separated
     by commas, trailing zeros dropped. Very large or small values switch to "a × 10^b" (HTML). */
  QM.fmt = function (x, sig, opts) {
    if (x == null || !isFinite(x)) return x == null ? "-" : (x > 0 ? "∞" : x < 0 ? "-∞" : "-");
    sig = sig == null ? 3 : sig;
    const o = opts || {};
    if (x === 0) return "0";
    const ax = Math.abs(x);
    if (!o.plain && (ax >= 1e9 || ax < 1e-3)) return QM.sci(x, sig);
    const digits = Math.max(0, sig - 1 - Math.floor(Math.log10(ax)));
    const r = Number(x.toFixed(Math.min(digits, 12)));
    return r.toLocaleString("en-US", { maximumFractionDigits: Math.min(digits, 12) });
  };
  QM.sci = function (x, sig) {
    if (x === 0) return "0";
    const e = Math.floor(Math.log10(Math.abs(x)));
    const m = x / Math.pow(10, e);
    return Number(m.toFixed(Math.max(0, (sig == null ? 3 : sig) - 1))) + "&thinsp;×&thinsp;10<sup>" + String(e).replace("-", "&minus;") + "</sup>";
  };
  /* Fixed decimals with thousands separators, e.g. money: QM.fixed(1234.5, 2) = "1,234.50". */
  QM.fixed = function (x, dec) {
    if (x == null || !isFinite(x)) return "-";
    return x.toLocaleString("en-US", { minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 0 });
  };
  QM.pct = function (x, dec) { return QM.fixed(100 * x, dec == null ? 0 : dec) + "%"; };

  /* ---------- Charts (canvas) ----------
     QM.plot(canvas, spec) draws a line/scatter chart and redraws on resize and theme change.
     `spec` is an object or a function returning one (called on every redraw):
       { x: { min, max, label, fmt, ticks }, y: { min, max, label, fmt, ticks },
         series: [{ points: [[x, y], ...], color, width, dash, fill, label, step }],
         marks:  [{ x | y, label, color, dash }],       vertical / horizontal reference lines
         dots:   [{ x, y, label, color, r }],           highlighted points
         bands:  [{ x0, x1 } or { y0, y1 }, color, alpha], shaded regions
         legend: true }
     QM.bars(canvas, spec) draws vertical bars, optionally stacked:
       { bars: [{ label, value } or { label, parts: [{ value, color, label }] }],
         y: { min, max, label, fmt }, colors: [...], legend: true, marks: [{ y, label, color }] }
     Colours may be theme names (accent, tech, formal, hi, lo, ok, bad, warn, muted, ink)
     or any CSS colour. Both return the redraw function. */
  const THEME_COLORS = ["accent", "tech", "formal", "hi", "lo", "ok", "bad", "warn", "muted", "ink", "ink-2", "line", "line-2", "grid", "card"];
  QM.color = function (c) {
    if (!c) return QM.css("--accent");
    return THEME_COLORS.indexOf(c) !== -1 ? QM.css("--" + c) : c;
  };
  QM.palette = ["accent", "tech", "hi", "formal", "ok", "warn", "lo", "bad"];

  function niceStep(span, n) {
    const raw = span / Math.max(1, n);
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const f = raw / mag;
    return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * mag;
  }
  function ticks(min, max, n) {
    if (!(max > min)) return [min];
    const step = niceStep(max - min, n);
    const out = [];
    for (let v = Math.ceil(min / step - 1e-9) * step; v <= max + step * 1e-9; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v);
    return out;
  }
  function extent(vals, pad) {
    let lo = Infinity, hi = -Infinity;
    vals.forEach((v) => { if (isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } });
    if (!isFinite(lo)) return [0, 1];
    if (lo === hi) { lo -= 1; hi += 1; }
    const p = (hi - lo) * (pad || 0);
    return [lo - p, hi + p];
  }
  function axisFmt(a) { return a && a.fmt ? a.fmt : (v) => QM.fmt(v, 3, { plain: true }); }

  function frame(ctx, w, hgt, spec, xr, yr, opts) {
    const font = QM.css("--font") || "sans-serif";
    ctx.font = "12px " + font;
    const yt = (spec.y && spec.y.ticks) || ticks(yr[0], yr[1], Math.max(2, Math.round(hgt / 60)));
    const yf = axisFmt(spec.y);
    const left = 14 + Math.max(...yt.map((v) => ctx.measureText(String(yf(v))).width), 10) + (spec.y && spec.y.label ? 16 : 0);
    const bottom = 30 + (spec.x && spec.x.label ? 16 : 0) + (opts && opts.extraBottom || 0);
    const top = 12 + (spec.legend ? 22 : 0);
    const right = 14;
    const P = { left, right, top, bottom, W: Math.max(10, w - left - right), H: Math.max(10, hgt - top - bottom) };
    P.sx = (v) => P.left + ((v - xr[0]) / (xr[1] - xr[0])) * P.W;
    P.sy = (v) => P.top + P.H - ((v - yr[0]) / (yr[1] - yr[0])) * P.H;
    ctx.strokeStyle = QM.css("--grid");
    ctx.fillStyle = QM.css("--muted");
    ctx.lineWidth = 1;
    ctx.textAlign = "right"; ctx.textBaseline = "middle";
    yt.forEach((v) => {
      const y = Math.round(P.sy(v)) + 0.5;
      ctx.beginPath(); ctx.moveTo(P.left, y); ctx.lineTo(P.left + P.W, y); ctx.stroke();
      ctx.fillText(String(yf(v)), P.left - 6, y);
    });
    if (!(opts && opts.noXTicks)) {
      const xt = (spec.x && spec.x.ticks) || ticks(xr[0], xr[1], Math.max(2, Math.round(P.W / 90)));
      const xf = axisFmt(spec.x);
      ctx.textAlign = "center"; ctx.textBaseline = "top";
      xt.forEach((v) => {
        const x = Math.round(P.sx(v)) + 0.5;
        ctx.beginPath(); ctx.moveTo(x, P.top + P.H); ctx.lineTo(x, P.top + P.H + 4); ctx.stroke();
        ctx.fillText(String(xf(v)), x, P.top + P.H + 7);
      });
    }
    ctx.strokeStyle = QM.css("--line-2");
    ctx.beginPath(); ctx.moveTo(P.left + 0.5, P.top); ctx.lineTo(P.left + 0.5, P.top + P.H + 0.5); ctx.lineTo(P.left + P.W, P.top + P.H + 0.5); ctx.stroke();
    ctx.fillStyle = QM.css("--ink-2");
    if (spec.x && spec.x.label) { ctx.textAlign = "center"; ctx.textBaseline = "bottom"; ctx.fillText(spec.x.label, P.left + P.W / 2, hgt - 2); }
    if (spec.y && spec.y.label) {
      ctx.save(); ctx.translate(11, P.top + P.H / 2); ctx.rotate(-Math.PI / 2);
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(spec.y.label, 0, 0); ctx.restore();
    }
    return P;
  }

  function legend(ctx, w, items) {
    let x = w - 8;
    ctx.font = "12px " + (QM.css("--font") || "sans-serif");
    ctx.textBaseline = "middle"; ctx.textAlign = "right";
    items.slice().reverse().forEach((it) => {
      const tw = ctx.measureText(it.label).width;
      ctx.fillStyle = QM.css("--ink-2");
      ctx.fillText(it.label, x, 11);
      x -= tw + 6;
      ctx.fillStyle = QM.color(it.color);
      if (it.dash) { ctx.strokeStyle = QM.color(it.color); ctx.lineWidth = 2; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(x - 14, 11); ctx.lineTo(x, 11); ctx.stroke(); ctx.setLineDash([]); }
      else ctx.fillRect(x - 12, 6, 12, 10);
      x -= 26;
    });
  }

  QM.plot = function (canvas, specOrFn) {
    return QM.canvas(canvas, (ctx, w, hgt) => {
      const spec = typeof specOrFn === "function" ? specOrFn() : specOrFn;
      const series = spec.series || [];
      const xs = [], ys = [];
      series.forEach((s) => s.points.forEach((p) => { xs.push(p[0]); ys.push(p[1]); }));
      (spec.dots || []).forEach((d) => { xs.push(d.x); ys.push(d.y); });
      const xr = [spec.x && spec.x.min != null ? spec.x.min : extent(xs)[0], spec.x && spec.x.max != null ? spec.x.max : extent(xs)[1]];
      const ye = extent(ys, 0.06);
      const yr = [spec.y && spec.y.min != null ? spec.y.min : ye[0], spec.y && spec.y.max != null ? spec.y.max : ye[1]];
      const P = frame(ctx, w, hgt, spec, xr, yr);
      ctx.save();
      ctx.beginPath(); ctx.rect(P.left, P.top - 1, P.W + 1, P.H + 2); ctx.clip();
      (spec.bands || []).forEach((b) => {
        ctx.globalAlpha = b.alpha == null ? 0.14 : b.alpha;
        ctx.fillStyle = QM.color(b.color || "accent");
        if (b.x0 != null) ctx.fillRect(P.sx(b.x0), P.top, P.sx(b.x1) - P.sx(b.x0), P.H);
        else ctx.fillRect(P.left, P.sy(b.y1), P.W, P.sy(b.y0) - P.sy(b.y1));
        ctx.globalAlpha = 1;
      });
      series.forEach((s, i) => {
        if (!s.points.length) return;
        const col = QM.color(s.color || QM.palette[i % QM.palette.length]);
        ctx.strokeStyle = col; ctx.fillStyle = col;
        ctx.lineWidth = s.width || 2.2; ctx.lineJoin = "round";
        ctx.setLineDash(s.dash ? [6, 4] : []);
        ctx.beginPath();
        s.points.forEach((p, k) => {
          const X = P.sx(p[0]), Y = P.sy(p[1]);
          if (k === 0) ctx.moveTo(X, Y);
          else if (s.step) { ctx.lineTo(X, P.sy(s.points[k - 1][1])); ctx.lineTo(X, Y); }
          else ctx.lineTo(X, Y);
        });
        ctx.stroke();
        ctx.setLineDash([]);
        if (s.fill) {
          ctx.globalAlpha = 0.12;
          ctx.lineTo(P.sx(s.points[s.points.length - 1][0]), P.sy(Math.max(yr[0], 0)));
          ctx.lineTo(P.sx(s.points[0][0]), P.sy(Math.max(yr[0], 0)));
          ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
        }
      });
      (spec.marks || []).forEach((m) => {
        ctx.strokeStyle = QM.color(m.color || "muted"); ctx.fillStyle = ctx.strokeStyle;
        ctx.lineWidth = 1.5; ctx.setLineDash(m.dash === false ? [] : [5, 4]);
        ctx.beginPath();
        if (m.x != null) { ctx.moveTo(P.sx(m.x), P.top); ctx.lineTo(P.sx(m.x), P.top + P.H); }
        else { ctx.moveTo(P.left, P.sy(m.y)); ctx.lineTo(P.left + P.W, P.sy(m.y)); }
        ctx.stroke(); ctx.setLineDash([]);
        if (m.label) {
          ctx.font = "12px " + (QM.css("--font") || "sans-serif");
          if (m.x != null) { ctx.textAlign = P.sx(m.x) > P.left + P.W * 0.8 ? "right" : "left"; ctx.textBaseline = "top"; ctx.fillText(m.label, P.sx(m.x) + (ctx.textAlign === "left" ? 5 : -5), P.top + 2); }
          else { ctx.textAlign = "right"; ctx.textBaseline = "bottom"; ctx.fillText(m.label, P.left + P.W - 4, P.sy(m.y) - 3); }
        }
      });
      (spec.dots || []).forEach((d) => {
        ctx.fillStyle = QM.color(d.color || "accent");
        ctx.beginPath(); ctx.arc(P.sx(d.x), P.sy(d.y), d.r || 5, 0, 2 * Math.PI); ctx.fill();
        ctx.strokeStyle = QM.css("--card"); ctx.lineWidth = 2; ctx.stroke();
        if (d.label) {
          ctx.fillStyle = QM.css("--ink");
          ctx.font = "600 12px " + (QM.css("--font") || "sans-serif");
          ctx.textAlign = P.sx(d.x) > P.left + P.W * 0.75 ? "right" : "left"; ctx.textBaseline = "bottom";
          ctx.fillText(d.label, P.sx(d.x) + (ctx.textAlign === "left" ? 8 : -8), P.sy(d.y) - 6);
        }
      });
      ctx.restore();
      if (spec.legend) legend(ctx, w, series.filter((s) => s.label).map((s, i) => ({ label: s.label, color: s.color || QM.palette[i % QM.palette.length], dash: s.dash })));
    });
  };

  QM.bars = function (canvas, specOrFn) {
    return QM.canvas(canvas, (ctx, w, hgt) => {
      const spec = typeof specOrFn === "function" ? specOrFn() : specOrFn;
      const bars = spec.bars || [];
      const colors = spec.colors || QM.palette;
      let lo = 0, hi = 0;
      bars.forEach((b) => {
        if (b.parts) {
          let pos = 0, neg = 0;
          b.parts.forEach((p) => (p.value >= 0 ? (pos += p.value) : (neg += p.value)));
          hi = Math.max(hi, pos); lo = Math.min(lo, neg);
        } else { hi = Math.max(hi, b.value); lo = Math.min(lo, b.value); }
      });
      (spec.marks || []).forEach((m) => { hi = Math.max(hi, m.y); lo = Math.min(lo, m.y); });
      if (hi === lo) hi = lo + 1;
      const yr = [spec.y && spec.y.min != null ? spec.y.min : lo + (lo < 0 ? (lo - hi) * 0.06 : 0), spec.y && spec.y.max != null ? spec.y.max : hi + (hi - lo) * 0.08];
      ctx.font = "12px " + (QM.css("--font") || "sans-serif");
      const P = frame(ctx, w, hgt, spec, [0, bars.length || 1], yr, { noXTicks: true, extraBottom: 4 });
      const slot = P.W / Math.max(1, bars.length);
      const bw = Math.min(64, slot * 0.62);
      const zero = P.sy(Math.max(yr[0], Math.min(yr[1], 0)));
      bars.forEach((b, i) => {
        const cx = P.left + slot * (i + 0.5);
        const parts = b.parts || [{ value: b.value, color: b.color || colors[i % colors.length] }];
        let pos = 0, neg = 0;
        parts.forEach((p, k) => {
          const base = p.value >= 0 ? pos : neg;
          const y0 = P.sy(base), y1 = P.sy(base + p.value);
          ctx.fillStyle = QM.color(p.color || colors[k % colors.length]);
          ctx.fillRect(cx - bw / 2, Math.min(y0, y1), bw, Math.abs(y1 - y0));
          if (p.value >= 0) pos += p.value; else neg += p.value;
        });
        ctx.fillStyle = QM.css("--ink-2");
        ctx.textAlign = "center"; ctx.textBaseline = "top";
        const lab = String(b.label);
        const maxW = slot - 4;
        let text = lab;
        while (text.length > 3 && ctx.measureText(text).width > maxW) text = text.slice(0, -2);
        if (text !== lab) text = text.slice(0, -1) + "…";
        ctx.fillText(text, cx, P.top + P.H + 7);
        if (spec.values !== false) {
          const total = b.parts ? pos + neg : b.value;
          ctx.fillStyle = QM.css("--ink");
          ctx.textBaseline = "bottom";
          ctx.fillText(String((spec.y && spec.y.fmt ? spec.y.fmt : (v) => QM.fmt(v, 3, { plain: true }))(total)), cx, Math.min(P.sy(pos), zero) - 3);
        }
      });
      (spec.marks || []).forEach((m) => {
        ctx.strokeStyle = QM.color(m.color || "bad"); ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.moveTo(P.left, P.sy(m.y)); ctx.lineTo(P.left + P.W, P.sy(m.y)); ctx.stroke(); ctx.setLineDash([]);
        if (m.label) { ctx.fillStyle = QM.color(m.color || "bad"); ctx.textAlign = "right"; ctx.textBaseline = "bottom"; ctx.fillText(m.label, P.left + P.W - 4, P.sy(m.y) - 3); }
      });
      if (spec.legend) {
        const seen = new Map();
        bars.forEach((b) => (b.parts || []).forEach((p, k) => { if (p.label && !seen.has(p.label)) seen.set(p.label, p.color || colors[k % colors.length]); }));
        legend(ctx, w, Array.from(seen, ([label, color]) => ({ label, color })));
      }
    });
  };

  QM.esc = function (s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  };

  /* TeX source to HTML (for labs that build math on the fly). */
  QM.tex = function (src, display) {
    if (!window.katex) return "<code>" + QM.esc(src) + "</code>";
    try {
      return window.katex.renderToString(src, {
        displayMode: !!display, throwOnError: false, macros: Object.assign({}, QM.texMacros), strict: "ignore",
      });
    } catch (e) {
      return "<code>" + QM.esc(src) + "</code>";
    }
  };

  /* Render every $...$ and $$...$$ inside an element. Safe to call more than once. */
  QM.math = function (el) {
    if (!el || !window.renderMathInElement) return;
    window.renderMathInElement(el, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "\\[", right: "\\]", display: true },
        { left: "$", right: "$", display: false },
        { left: "\\(", right: "\\)", display: false },
      ],
      ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code", "option", "select", "input"],
      ignoredClasses: ["no-math", "katex"],
      throwOnError: false,
      strict: "ignore",
      macros: Object.assign({}, QM.texMacros),
    });
  };

  /* ---------- Code highlighting (highlight.js from the course site) ---------- */
  QM.code = function (el) {
    if (!window.hljs) return;
    (el || document).querySelectorAll("pre code[class*='language-']").forEach((c) => {
      if (c.dataset.highlighted) return;
      try { window.hljs.highlightElement(c); } catch (e) { /* ignore */ }
    });
  };

  /* Build a highlighted <pre><code> block from a string. */
  QM.codeBlock = function (src, lang) {
    const code = h("code", { class: "language-" + (lang || "plaintext") });
    code.textContent = src;
    const pre = h("pre", null, [code]);
    if (window.hljs) { try { window.hljs.highlightElement(code); } catch (e) { /* ignore */ } }
    return pre;
  };

  /* ---------- More lab helpers ---------- */
  QM.button = function (parent, label, onclick, cls) {
    const b = h("button", { type: "button", class: "btn" + (cls ? " " + cls : ""), html: label, onclick });
    parent.append(b);
    return b;
  };

  QM.btnRow = function (parent) {
    const r = h("div", { class: "btn-row" });
    parent.append(r);
    return r;
  };

  let inId = 0;
  QM.textInput = function (parent, o) {
    const id = "in-" + ++inId;
    const input = o.rows
      ? h("textarea", { id, class: "text-in", rows: o.rows, spellcheck: "false", placeholder: o.placeholder || "" })
      : h("input", { id, type: "text", class: "text-in", spellcheck: "false", autocomplete: "off", placeholder: o.placeholder || "" });
    input.value = o.value == null ? "" : o.value;
    const wrap = h("div", { class: "ctl" }, [o.label ? h("label", { class: "ctl-label", for: id }, [h("span", { html: o.label })]) : null, input]);
    parent.append(wrap);
    const api = {
      input, wrap, onchange: null,
      get value() { return input.value; },
      set(v) { input.value = v; api.onchange && api.onchange(); },
      bad(flag) { input.classList.toggle("bad", !!flag); },
    };
    input.addEventListener("input", () => api.onchange && api.onchange());
    return api;
  };

  QM.select = function (parent, o) {
    const id = "sel-" + ++inId;
    const sel = h("select", { id, class: "text-in" });
    o.options.forEach(([val, label]) => sel.append(h("option", { value: val, text: label })));
    sel.value = o.value != null ? o.value : o.options[0][0];
    const wrap = h("div", { class: "ctl" }, [o.label ? h("label", { class: "ctl-label", for: id }, [h("span", { html: o.label })]) : null, sel]);
    parent.append(wrap);
    const api = {
      select: sel, wrap, onchange: null,
      get value() { return sel.value; },
      set(v, silent) { sel.value = v; if (!silent && api.onchange) api.onchange(); },
    };
    sel.addEventListener("change", () => api.onchange && api.onchange());
    return api;
  };

  /* A toggle switch (checkbox) with a label. */
  QM.toggle = function (parent, o) {
    const id = "tg-" + ++inId;
    const input = h("input", { id, type: "checkbox" });
    input.checked = !!o.value;
    const wrap = h("label", { class: "ctl ctl-toggle", for: id }, [input, h("span", { html: o.label })]);
    parent.append(wrap);
    const api = {
      input, wrap, onchange: null,
      get value() { return input.checked; },
      set(v, silent) { input.checked = !!v; if (!silent && api.onchange) api.onchange(); },
    };
    input.addEventListener("change", () => api.onchange && api.onchange());
    return api;
  };

  /* ---------- Boot a lecture page ---------- */
  QM.boot = function (pageKey, labs, quiz) {
    function run() {
      QM.initPage();
      document.querySelectorAll("[data-lab]").forEach((el) => {
        const fn = labs[el.dataset.lab];
        if (!fn) { el.textContent = "Missing lab: " + el.dataset.lab; console.error("Missing lab", el.dataset.lab); return; }
        try { fn(el); } catch (e) { el.textContent = "This lab failed to load: " + e.message; console.error(e); }
      });
      QM.initQuizzes(pageKey, quiz || {});
      QM.math(document.body);
      QM.code(document);
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
    else run();
  };
})();
