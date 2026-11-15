/* The sustainability tool, hands on: a small spreadsheet engine (formulas, cross-sheet lookups, Excel-style
   errors), the mock workbooks of every lab, and the quiz bank.
   The layout of the sheets (cell addresses, headers, formulas) follows the course's Sustainability tool in its
   Satellites version and the "Sustainability Tool Instructions". EVERY per-process number below is invented
   (mock data): no value of the ecoinvent database is used anywhere on this page. */
(function () {
  "use strict";
  const h = QM.h;

  /* =====================================================================
     Mini workbook engine
     ===================================================================== */
  function XErr(code) { this.err = code; }
  const isErr = (v) => v instanceof XErr;
  const colNum = (c) => { let n = 0; for (const ch of c) n = n * 26 + ch.charCodeAt(0) - 64; return n; };
  const colName = (n) => { let s = ""; while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = (n - 1 - r) / 26; } return s; };
  const splitRef = (ref) => { const m = /^([A-Z]+)(\d+)$/.exec(ref); return [m[1], +m[2]]; };

  const TOKEN = /\s*(?:(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+)|"([^"]*)"|'([^']+)'!|([A-Za-z_][\w.]*)!|(\$?[A-Za-z]{1,2}\$?\d+)(?![\w(])|([A-Za-z_][\w.]*)|(<=|>=|<>|[-+*\/^&(),:;<>=%]))/y;
  function tokenize(src) {
    const out = [];
    let i = 0;
    while (i < src.length) {
      TOKEN.lastIndex = i;
      const m = TOKEN.exec(src);
      if (!m) { if (/^\s*$/.test(src.slice(i))) break; throw new XErr("#NAME?"); }
      i = TOKEN.lastIndex;
      if (m[1] !== undefined) out.push(["num", parseFloat(m[1])]);
      else if (m[2] !== undefined) out.push(["str", m[2]]);
      else if (m[3] !== undefined) out.push(["sheet", m[3].trim()]);
      else if (m[4] !== undefined) out.push(["sheet", m[4]]);
      else if (m[5] !== undefined) out.push(["ref", m[5].replace(/\$/g, "").toUpperCase()]);
      else if (m[6] !== undefined) out.push(["id", m[6].toUpperCase()]);
      else out.push(["op", m[7]]);
    }
    return out;
  }

  function parse(src) {
    const t = tokenize(src);
    let p = 0;
    const peek = () => t[p];
    const isOp = (v) => t[p] && t[p][0] === "op" && t[p][1] === v;
    const eat = (v) => { if (isOp(v)) { p++; return true; } return false; };
    const need = (v) => { if (!eat(v)) throw new XErr("#NAME?"); };
    function primary() {
      const k = peek();
      if (!k) throw new XErr("#NAME?");
      if (k[0] === "num") { p++; return ["num", k[1]]; }
      if (k[0] === "str") { p++; return ["str", k[1]]; }
      if (eat("(")) { const e = cmp(); need(")"); return e; }
      if (k[0] === "id") {
        p++;
        if (eat("(")) {
          const args = [];
          if (!eat(")")) {
            do { args.push(cmp()); } while (eat(",") || eat(";"));
            need(")");
          }
          return ["call", k[1], args];
        }
        if (k[1] === "TRUE") return ["bool", true];
        if (k[1] === "FALSE") return ["bool", false];
        throw new XErr("#NAME?");
      }
      let sheet = null;
      if (k[0] === "sheet") { sheet = k[1]; p++; }
      const a = peek();
      if (!a || a[0] !== "ref") throw new XErr("#NAME?");
      p++;
      if (eat(":")) {
        const b = peek();
        if (!b || b[0] !== "ref") throw new XErr("#NAME?");
        p++;
        return ["range", sheet, a[1], b[1]];
      }
      return ["ref", sheet, a[1]];
    }
    function postfix() { let e = primary(); while (eat("%")) e = ["pct", e]; return e; }
    function unary() { if (eat("-")) return ["neg", unary()]; if (eat("+")) return unary(); return postfix(); }
    function bin(next, ops) {
      return function () {
        let e = next();
        for (;;) {
          const o = ops.find((x) => isOp(x));
          if (!o) return e;
          p++;
          e = ["bin", o, e, next()];
        }
      };
    }
    const pow = bin(unary, ["^"]);
    const mul = bin(pow, ["*", "/"]);
    const add = bin(mul, ["+", "-"]);
    const cat = bin(add, ["&"]);
    const cmp = bin(cat, ["<=", ">=", "<>", "<", ">", "="]);
    const e = cmp();
    if (p < t.length) throw new XErr("#NAME?");
    return e;
  }
  const astCache = new Map();
  function ast(src) {
    if (!astCache.has(src)) { try { astCache.set(src, parse(src)); } catch (e) { astCache.set(src, e); } }
    const a = astCache.get(src);
    if (isErr(a)) throw a;
    return a;
  }

  const isRange = (v) => v && typeof v === "object" && !isErr(v) && v.vals;
  function num(v) {
    if (v == null) return 0;
    if (typeof v === "number") return v;
    if (typeof v === "boolean") return v ? 1 : 0;
    if (isErr(v)) throw v;
    if (typeof v === "string") { const s = v.trim(); if (s === "") return 0; if (/^-?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(s)) return parseFloat(s); }
    throw new XErr("#VALUE!");
  }
  function same(a, b) {
    if (typeof a === "string" && typeof b === "string") return a.trim().toLowerCase() === b.trim().toLowerCase();
    if (a == null && b == null) return true;
    if (typeof a === "string" || typeof b === "string") return false;
    return num(a) === num(b);
  }
  function numbers(vals) {
    const out = [];
    vals.forEach((v) => {
      if (isRange(v)) v.vals.forEach((x) => { if (isErr(x)) throw x; if (typeof x === "number") out.push(x); });
      else if (v != null) out.push(num(v));
    });
    return out;
  }
  function roundTo(x, d, mode) {
    const f = Math.pow(10, d), y = Math.abs(x) * f, e = 1e-9;
    const r = mode === "up" ? Math.ceil(y - e) : mode === "down" ? Math.floor(y + e) : Math.round(y);
    return (x < 0 ? -1 : 1) * r / f;
  }

  function ev(n, cx) {
    switch (n[0]) {
      case "num": case "str": case "bool": return n[1];
      case "ref": return cx.cell(n[1], n[2]);
      case "range": return cx.range(n[1], n[2], n[3]);
      case "neg": return -num(ev(n[1], cx));
      case "pct": return num(ev(n[1], cx)) / 100;
      case "bin": {
        const a = ev(n[2], cx), b = ev(n[3], cx);
        if (isRange(a) || isRange(b)) throw new XErr("#VALUE!");
        switch (n[1]) {
          case "+": return num(a) + num(b);
          case "-": return num(a) - num(b);
          case "*": return num(a) * num(b);
          case "/": { const d = num(b), u = num(a); if (d === 0) throw new XErr("#DIV/0!"); return u / d; }
          case "^": return Math.pow(num(a), num(b));
          case "&": return String(a == null ? "" : a) + String(b == null ? "" : b);
          case "=": return same(a, b);
          case "<>": return !same(a, b);
          case "<": return num(a) < num(b);
          case ">": return num(a) > num(b);
          case "<=": return num(a) <= num(b);
          default: return num(a) >= num(b);
        }
      }
      default: return call(n[1], n[2], cx);
    }
  }
  function call(name, args, cx) {
    const val = (i) => ev(args[i], cx);
    const all = () => args.map((a) => ev(a, cx));
    switch (name) {
      case "IF": return num(val(0)) ? val(1) : (args.length > 2 ? val(2) : false);
      case "IFERROR": try { const v = val(0); if (isErr(v)) throw v; return v; } catch (e) { if (isErr(e)) return val(1); throw e; }
      case "AND": return all().every((v) => num(v) !== 0);
      case "OR": return all().some((v) => num(v) !== 0);
      case "NOT": return !num(val(0));
      case "SUM": return numbers(all()).reduce((s, x) => s + x, 0);
      case "COUNT": return numbers(all()).length;
      case "AVERAGE": { const v = numbers(all()); if (!v.length) throw new XErr("#DIV/0!"); return v.reduce((s, x) => s + x, 0) / v.length; }
      case "MAX": { const v = numbers(all()); return v.length ? Math.max.apply(null, v) : 0; }
      case "MIN": { const v = numbers(all()); return v.length ? Math.min.apply(null, v) : 0; }
      case "ABS": return Math.abs(num(val(0)));
      case "SQRT": { const x = num(val(0)); if (x < 0) throw new XErr("#NUM!"); return Math.sqrt(x); }
      case "ROUND": return roundTo(num(val(0)), args.length > 1 ? num(val(1)) : 0);
      case "ROUNDUP": return roundTo(num(val(0)), args.length > 1 ? num(val(1)) : 0, "up");
      case "ROUNDDOWN": return roundTo(num(val(0)), args.length > 1 ? num(val(1)) : 0, "down");
      case "MATCH": {
        const key = val(0), r = val(1);
        if (!isRange(r)) throw new XErr("#N/A");
        if (key != null && key !== "") for (let i = 0; i < r.vals.length; i++) { const x = r.vals[i]; if (x != null && !isErr(x) && same(x, key)) return i + 1; }
        throw new XErr("#N/A");
      }
      case "INDEX": {
        const r = val(0), i = num(val(1)), j = args.length > 2 ? num(val(2)) : null;
        if (!isRange(r)) throw new XErr("#VALUE!");
        const k = j == null ? i - 1 : (i - 1) * r.w + (j - 1);
        if (!(k >= 0 && k < r.vals.length)) throw new XErr("#REF!");
        const v = r.vals[k];
        if (isErr(v)) throw v;
        return v;
      }
      default: throw new XErr("#NAME?");
    }
  }

  /* What a typed cell holds: a formula, a number, text or nothing. A comma is accepted as decimal sign. */
  function parseRaw(raw) {
    const s = String(raw == null ? "" : raw).trim();
    if (s === "") return null;
    if (s[0] === "=") return { formula: s.slice(1) };
    let t = s.replace(/\s/g, ""), pct = false;
    if (/%$/.test(t)) { pct = true; t = t.slice(0, -1); }
    if (/^-?\d+,\d+$/.test(t)) t = t.replace(",", ".");
    if (/^-?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(t)) return pct ? parseFloat(t) / 100 : parseFloat(t);
    return s;
  }

  /* Cell shorthands: T(text), HD(header text), N(number), IN(typed value), F(formula). */
  const T = (t, o) => Object.assign({ k: "t", t: t }, o);
  const HD = (t, o) => Object.assign({ k: "t", t: t, cls: "h" }, o);
  const N = (v, o) => Object.assign({ k: "n", v: v }, o);
  const IN = (raw, o) => Object.assign({ k: "in", raw: raw == null ? "" : String(raw) }, o);
  const F = (f, o) => Object.assign({ k: "f", f: f }, o);
  const plain = (s) => String(s).replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ");

  function makeBook(spec) {
    const sheets = {};
    spec.sheets.forEach((s) => { sheets[s.name] = s; });
    let cache = new Map(), deps = new Map();
    const busy = new Set();
    function value(sheet, ref) {
      const key = sheet + "!" + ref;
      if (cache.has(key)) return cache.get(key);
      const s = sheets[sheet];
      if (!s) return new XErr("#REF!");
      const c = s.cells[ref];
      let v = null;
      if (c) {
        if (busy.has(key)) return new XErr("#CIRC!");
        busy.add(key);
        const d = [];
        try { v = compute(c, sheet, d); } catch (e) { v = isErr(e) ? e : new XErr("#ERROR"); }
        busy.delete(key);
        deps.set(key, d);
      }
      cache.set(key, v);
      return v;
    }
    function formula(src, sheet, d) {
      const cx = {
        cell(sh, ref) { const s = sh || sheet; d.push(s + "!" + ref); const v = value(s, ref); if (isErr(v)) throw v; return v; },
        range(sh, a, b) {
          const s = sh || sheet;
          const pa = splitRef(a), pb = splitRef(b);
          const c1 = Math.min(colNum(pa[0]), colNum(pb[0])), c2 = Math.max(colNum(pa[0]), colNum(pb[0]));
          const r1 = Math.min(pa[1], pb[1]), r2 = Math.max(pa[1], pb[1]);
          const vals = [];
          for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) {
            const ref = colName(c) + r;
            if (sheets[s] && sheets[s].cells[ref]) d.push(s + "!" + ref);
            vals.push(value(s, ref));
          }
          return { vals, w: c2 - c1 + 1 };
        },
      };
      const v = ev(ast(src), cx);
      if (isRange(v)) throw new XErr("#VALUE!");
      return v == null ? 0 : v;
    }
    function compute(c, sheet, d) {
      if (c.k === "t") return c.v !== undefined ? c.v : plain(c.t);
      if (c.k === "n") return c.v;
      if (c.k === "f") return formula(c.f.replace(/^=/, ""), sheet, d);
      const p = parseRaw(c.raw);
      return p && typeof p === "object" ? formula(p.formula, sheet, d) : p;
    }
    return {
      sheets,
      first: spec.sheets[0].name,
      value,
      deps: (sheet, ref) => { value(sheet, ref); return deps.get(sheet + "!" + ref) || []; },
      recalc() { cache = new Map(); deps = new Map(); },
    };
  }

  function show(v, c) {
    if (v == null) return "";
    if (isErr(v)) return v.err;
    if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
    if (typeof v === "string") return QM.esc(v);
    if (!isFinite(v)) return "#NUM!";
    const f = c && c.fmt;
    if (f === "raw") return String(v);
    if (f === "pct") return QM.fixed(100 * v, 1) + "%";
    if (f === "int") return QM.fixed(v, 0);
    if (f === "d2") return QM.fixed(v, 2);
    if (f === "d3") return QM.fixed(v, 3);
    if (v === 0) return "0";
    const a = Math.abs(v);
    if (Number.isInteger(v) || a >= 1e5) return QM.fixed(v, 0);
    if (a < 1e-3) return QM.sci(v, 3);
    return QM.fmt(v, 4);
  }
  /* The same as plain text, for the value shown inside an input cell. */
  function showText(v, c) {
    if (isErr(v)) return v.err;
    if (typeof v === "string") return v;
    if (typeof v === "number" && v !== 0 && Math.abs(v) < 1e-3) return v.toExponential(2);
    return plain(show(v, c));
  }

  /* =====================================================================
     The spreadsheet widget
     cfg: { title, hint, build(state) -> { sheets: [{ name, cols, rows, cells, widths }] },
            state0() -> state, actions: [{ label, run(state) }], tasks: [{ t, ok(B, state) }] }
     ===================================================================== */
  const DEFAULT_W = 96;
  function sheetLab(el, cfg) {
    const { controls, view } = QM.lab(el, { title: cfg.title, hint: cfg.hint });
    el.classList.add("wide");
    el.classList.add("xl-lab");
    let state = null, book = null, active = null, sel = null, editing = null;
    let cellEls = new Map();
    let solved = new Set();
    const refEl = h("span", { class: "xl-ref", text: "" });
    const fxEl = h("span", { class: "xl-formula", text: "" });
    const bar = h("div", { class: "xl-bar" }, [refEl, h("span", { class: "xl-fx", text: "fx" }), fxEl, h("span", { class: "xl-mock", text: "mock data" })]);
    const scroll = h("div", { class: "xl-scroll" });
    const tabs = h("div", { class: "xl-tabs" });
    const note = h("div", { class: "xl-note" });
    const taskBox = h("div", { class: "xl-tasks" });
    const row = QM.btnRow(controls);
    (cfg.actions || []).forEach((a) => QM.button(row, a.label, () => { a.run(state); rebuild(false); }));
    QM.button(row, "Reset the sheet", () => rebuild(true));
    row.append(h("span", { class: "xl-legend", html: "<i class=\"xl-key in\"></i> you type here <i class=\"xl-key f\"></i> formula: click a cell to read it" }));
    view.append(bar, scroll, tabs, note, taskBox);

    const api = {
      val(ref) { const i = ref.indexOf("!"); return i < 0 ? book.value(book.first, ref) : book.value(ref.slice(0, i), ref.slice(i + 1)); },
      v(ref) { const x = api.val(ref); return typeof x === "number" ? x : NaN; },
      raw(ref) { const i = ref.indexOf("!"); const s = book.sheets[i < 0 ? book.first : ref.slice(0, i)]; const c = s && s.cells[i < 0 ? ref : ref.slice(i + 1)]; return c && c.k === "in" ? String(c.raw).trim() : ""; },
      near(ref, x, tol) { const y = api.v(ref); return isFinite(y) && isFinite(x) && Math.abs(y - x) <= (tol == null ? 1e-6 : tol) * Math.abs(x) + 1e-300; },
      err(ref) { return isErr(api.val(ref)); },
    };

    function rebuild(reset) {
      if (reset || !state) { state = cfg.state0 ? cfg.state0() : {}; solved = new Set(); }
      /* typed values of cells that carry a key survive a rebuild caused by a button (not a reset) */
      const kept = {};
      if (book && !reset) Object.keys(book.sheets).forEach((n) => { const cs = book.sheets[n].cells; Object.keys(cs).forEach((r) => { if (cs[r].k === "in" && cs[r].key) kept[cs[r].key] = cs[r].raw; }); });
      book = makeBook(cfg.build(state));
      Object.keys(book.sheets).forEach((n) => { const cs = book.sheets[n].cells; Object.keys(cs).forEach((r) => { if (cs[r].k === "in" && cs[r].key && kept[cs[r].key] !== undefined) cs[r].raw = kept[cs[r].key]; }); });
      if (!active || !book.sheets[active] || reset) active = book.first;
      sel = null;
      editing = null;
      tabs.replaceChildren();
      Object.keys(book.sheets).forEach((name) => {
        tabs.append(h("button", { type: "button", class: "xl-tab", "data-sheet": name, text: name, onclick: () => { active = name; sel = null; renderSheet(); } }));
      });
      renderSheet();
    }

    function renderSheet() {
      const s = book.sheets[active];
      Array.from(tabs.children).forEach((b) => b.setAttribute("aria-pressed", String(b.getAttribute("data-sheet") === active)));
      cellEls = new Map();
      const widths = s.cols.map((c) => (s.widths && s.widths[c]) || DEFAULT_W);
      const table = h("table", { class: "xl", style: "width:" + (36 + widths.reduce((a, b) => a + b, 0)) + "px" });
      const cg = h("colgroup", null, [h("col", { style: "width:36px" })]);
      widths.forEach((w) => cg.append(h("col", { style: "width:" + w + "px" })));
      table.append(cg);
      const head = h("tr", null, [h("th", { class: "xl-corner" })]);
      s.cols.forEach((c) => head.append(h("th", { text: c })));
      table.append(head);
      let prev = null;
      s.rows.forEach((r) => {
        if (prev != null && r !== prev + 1) table.append(h("tr", { class: "xl-gap" }, [h("th", { text: "⋮" }), h("td", { colspan: s.cols.length })]));
        prev = r;
        const tr = h("tr", null, [h("th", { text: String(r) })]);
        for (let i = 0; i < s.cols.length; i++) {
          const ref = s.cols[i] + r;
          const c = s.cells[ref];
          const td = h("td");
          if (c && c.span) { td.setAttribute("colspan", c.span); i += c.span - 1; }
          const o = { td, c, input: null, body: null };
          if (c && c.k === "in") {
            td.className = "xl-in";
            const input = h("input", { type: "text", class: "xl-input", spellcheck: "false", autocomplete: "off", "aria-label": "Cell " + ref, placeholder: c.ph || "" });
            input.addEventListener("focus", () => { editing = ref; input.value = c.raw; select(ref); });
            input.addEventListener("input", () => { c.raw = input.value; refresh(); });
            input.addEventListener("blur", () => { editing = null; refresh(); });
            input.addEventListener("keydown", (e) => { if (e.key === "Enter") input.blur(); });
            o.input = input;
            td.append(input);
          } else if (c) {
            td.className = c.k === "f" ? "xl-f" : c.k === "n" ? "xl-n" : "xl-t";
            o.body = h("span", { class: "xl-v" });
            if (c.k === "t") o.body.innerHTML = c.t;
            td.append(o.body);
          }
          if (c && c.cls) c.cls.split(" ").forEach((k) => td.classList.add("xl-" + k));
          td.addEventListener("click", () => select(ref));
          cellEls.set(ref, o);
          tr.append(td);
        }
        table.append(tr);
      });
      scroll.replaceChildren(table);
      refresh();
    }

    function refresh() {
      book.recalc();
      cellEls.forEach((o, ref) => {
        const c = o.c;
        if (!c) return;
        const v = book.value(active, ref);
        const bad = isErr(v);
        o.td.classList.toggle("xl-err", bad);
        o.td.classList.toggle("xl-num", typeof v === "number");
        if (c.tone) { const tone = bad ? "" : c.tone(v); o.td.classList.toggle("xl-good", tone === "good"); o.td.classList.toggle("xl-bad", tone === "bad"); }
        if (o.input) {
          if (editing !== ref) { const p = parseRaw(c.raw); o.input.value = p && typeof p === "object" ? showText(v, c) : c.raw; }
        } else if (c.k !== "t") o.body.innerHTML = show(v, c);
      });
      drawSel();
      drawTasks();
    }

    function select(ref) { sel = ref; drawSel(); }
    function drawSel() {
      cellEls.forEach((o) => { o.td.classList.remove("xl-sel"); o.td.classList.remove("xl-prec"); });
      const o = sel && cellEls.get(sel);
      if (!o) {
        refEl.textContent = "";
        fxEl.textContent = "";
        note.innerHTML = "Click any cell to see what it holds. Formula cells show their formula up here and outline the cells they read.";
        return;
      }
      o.td.classList.add("xl-sel");
      const c = o.c;
      refEl.textContent = sel;
      if (!c) { fxEl.textContent = ""; note.innerHTML = "An empty cell."; return; }
      fxEl.textContent = c.k === "f" ? c.f : c.k === "in" ? c.raw : c.k === "n" ? String(c.v) : plain(c.t);
      const typedFormula = c.k === "in" && /^\s*=/.test(c.raw);
      let msg = c.note || (c.k === "in" ? "An input cell: this one is yours to fill in. You can type a number, text, or a formula starting with =." : c.k === "f" ? "A formula cell of the tool: you do not type here, it recalculates by itself." : c.k === "n" ? "A fixed number." : "A label.");
      if (c.k === "f" || typedFormula) {
        const seen = new Set(), here = [], other = [];
        book.deps(active, sel).forEach((d) => {
          if (seen.has(d)) return;
          seen.add(d);
          const i = d.lastIndexOf("!"), sh = d.slice(0, i), r = d.slice(i + 1);
          if (sh === active) { here.push(r); const p = cellEls.get(r); if (p) p.td.classList.add("xl-prec"); }
          else if (other.indexOf(sh) < 0) other.push(sh);
        });
        const bits = [];
        if (here.length) bits.push(here.length > 8 ? here.slice(0, 8).join(", ") + " and " + (here.length - 8) + " more" : here.join(", "));
        if (other.length) bits.push("the sheet" + (other.length > 1 ? "s " : " ") + other.map((x) => "<b>" + QM.esc(x) + "</b>").join(" and "));
        if (bits.length) msg += " <span class=\"xl-reads\">Reads " + bits.join(", and ") + ".</span>";
        const v = book.value(active, sel);
        if (isErr(v)) msg += " <span class=\"xl-why\">" + (WHY[v.err] || "") + "</span>";
      }
      note.innerHTML = msg;
    }

    function drawTasks() {
      const list = cfg.tasks || [];
      if (!list.length) { taskBox.innerHTML = ""; return; }
      let done = 0;
      const items = list.map((t, i) => {
        /* a solved task stays ticked until the sheet is reset, so later tasks may undo its condition */
        try { if (t.ok(api, state)) solved.add(i); } catch (e) { /* not solved */ }
        const ok = solved.has(i);
        if (ok) done++;
        return "<li class=\"" + (ok ? "done" : "") + "\"><span class=\"xl-tick\">" + (ok ? "&#10003;" : "") + "</span><span>" + t.t + (ok && t.after ? " <em>" + t.after + "</em>" : "") + "</span></li>";
      });
      taskBox.innerHTML = "<div class=\"xl-tasks-head\"><b>Your turn</b><span class=\"" + (done === list.length ? "all" : "") + "\">" + done + " / " + list.length + " done</span></div><ul>" + items.join("") + "</ul>";
    }

    rebuild(true);
  }

  const WHY = {
    "#N/A": "#N/A means a lookup found nothing: the process number is missing or not in the list it searches.",
    "#DIV/0!": "#DIV/0! means a division by zero or by an empty cell, here usually because a total or a quantity is still zero.",
    "#VALUE!": "#VALUE! means text sits where a number is needed.",
    "#NAME?": "#NAME? means the formula could not be read: check brackets, cell names and function names.",
    "#REF!": "#REF! means the formula points at something that does not exist.",
    "#CIRC!": "This formula ends up reading itself (a circular reference).",
  };

  /* =====================================================================
     MOCK DATA. Invented for this page: process numbers, names and every indicator value are made up
     (round, plausible orders of magnitude). They are NOT values of the ecoinvent database.
     [process #, activity name, geography, reference product, unit, kg CO2-eq, min. lost, PDF.m2.yr, MJ]
     ===================================================================== */
  const MOCK = [
    [90101, "paraffin wax production (mock)", "RER", "paraffin wax", "kg", 1.9, 1.1, 0.35, 52],
    [90102, "cotton yarn production (mock)", "GLO", "cotton wick", "kg", 6.4, 5.2, 2.8, 71],
    [90103, "market for electricity, low voltage (mock)", "DK", "electricity, low voltage", "kWh", 0.21, 0.11, 0.026, 4.6],
    [90104, "LED bulb production (mock)", "GLO", "LED bulb", "unit", 3.2, 2.4, 0.6, 48],
    [90105, "treatment of mixed waste, incineration (mock)", "DK", "mixed waste", "kg", 2.6, 0.4, 0.075, 0.9],
    [90106, "heat production, district heating (mock)", "DK", "heat, district", "MJ", 0.031, 0.012, 0.004, 0.78],
    [90107, "packaging glass production (mock)", "RER", "packaging glass", "kg", 1.1, 0.8, 0.2, 14],
    [90201, "aluminium production, primary (mock)", "GLO", "aluminium", "kg", 14, 9.2, 2.6, 170],
    [90202, "titanium production (mock)", "GLO", "titanium", "kg", 38, 30, 7.4, 470],
    [90203, "market for gold (mock)", "GLO", "gold", "kg", 31000, 26000, 8100, 410000],
    [90204, "copper production (mock)", "GLO", "copper", "kg", 5.8, 21, 4.9, 92],
    [90205, "electronics production, generic (mock)", "GLO", "electronic component", "kg", 140, 120, 28, 1900],
    [90206, "metal working, average (mock)", "RER", "metal working", "kg", 2.3, 1.6, 0.4, 41],
    [90207, "transport, freight, lorry (mock)", "RER", "transport, freight, lorry", "t*km", 0.13, 0.07, 0.025, 2.8],
    [90208, "rocket launch to low Earth orbit (mock)", "GLO", "payload in orbit", "kg", 62, 18, 2.2, 780],
    [90209, "treatment of scrap metal (mock)", "GLO", "scrap metal", "kg", 0.02, 0.03, 0.002, 0.25],
  ];
  const ECO_LAST = 4 + MOCK.length;

  function ecoSheet() {
    const cells = {
      C1: T("MOCK DATA: invented numbers for this study page, not the ecoinvent database", { span: 5, cls: "mockrow" }),
      H2: HD("Category"), I2: T("climate change"), J2: T("human health"), K2: T("ecosystem quality"), L2: T("energy resources: non-renewable"),
      H3: HD("Indicator"), I3: T("carbon footprint"), J3: T("remaining human health damage"), K3: T("remaining ecosystem quality damage"), L3: T("fossil and nuclear energy use"),
      C4: HD("Process #"), D4: HD("Activity Name"), E4: HD("Geography"), F4: HD("Reference Product Name"), G4: HD("Reference Product Unit"), H4: HD("Reference Product Amount"),
      I4: HD("kg CO2-Eq"), J4: HD("Min. lost"), K4: HD("PDF.m2.yr"), L4: HD("MJ deprived"),
    };
    const rows = [1, 2, 3, 4];
    MOCK.forEach((m, i) => {
      const r = 5 + i;
      rows.push(r);
      cells["C" + r] = N(m[0], { fmt: "raw", note: "The process number: this is what you copy into column B of Selected processes." });
      cells["D" + r] = T(m[1]); cells["E" + r] = T(m[2]); cells["F" + r] = T(m[3]);
      cells["G" + r] = T(m[4], { note: "The unit one row of the database refers to. Your quantities must be in this unit." });
      cells["H" + r] = N(1);
      cells["I" + r] = N(m[5]); cells["J" + r] = N(m[6]); cells["K" + r] = N(m[7]); cells["L" + r] = N(m[8]);
    });
    return { name: "Ecoinvent data", cols: ["C", "D", "E", "F", "G", "H", "I", "J", "K", "L"], rows, cells, widths: { C: 76, D: 290, E: 84, F: 170, G: 92, H: 92, I: 104, J: 104, K: 120, L: 120 } };
  }

  const ECO = "'Ecoinvent data'!";
  function selSheet(list, cols) {
    const cells = {
      A2: HD("Process"), B2: HD("Process #"), C2: HD("Ecoinvent Activity Name"), D2: HD("Geography"), E2: HD("Reference Product Name"),
      F2: HD("Reference Product Unit"), G2: HD("Reference Product Amount"), H2: HD("Carbon footprint [kg CO2-Eq]"),
      I2: HD("Human health damage [Min. lost]"), J2: HD("Ecosystem quality damage [PDF.m2.yr]"), K2: HD("Fossil and nuclear energy use [MJ deprived]"),
    };
    const map = { C: "D", D: "E", E: "F", F: "G", G: "H", H: "I", I: "J", J: "K", K: "L" };
    const rows = [2];
    list.forEach((p, i) => {
      const r = 4 + i;
      rows.push(r);
      cells["A" + r] = IN(p[0], { note: "Your own name for what you need. Keeping it next to the database name documents how good the match is." });
      cells["B" + r] = IN(p[1], { note: "The process number, copied from column C of the Ecoinvent data sheet. Everything to the right is looked up from it." });
      Object.keys(map).forEach((c) => {
        cells[c + r] = F("=INDEX(" + ECO + map[c] + "$5:" + map[c] + "$" + ECO_LAST + ",MATCH($B" + r + "," + ECO + "$C$5:$C$" + ECO_LAST + ",0))",
          { note: "MATCH finds the row of the database whose process number equals B" + r + "; INDEX returns the value of this column from that row." });
      });
    });
    return { name: "Selected processes", cols: cols || ["A", "B", "C", "D", "F", "H", "I", "K"], rows, cells, widths: { A: 200, B: 84, C: 290, D: 84, E: 170, F: 92, G: 92, H: 116, I: 116, J: 120, K: 130 } };
  }

  /* ---- "Carbon & health footprint": the same columns and formulas as the tool ---- */
  const CH = "Carbon & health footprint";
  const SEL = "'Selected processes'!";
  const look = (col, r) => "=INDEX(" + SEL + "$" + col + "$4:$" + col + "$91,MATCH($B" + r + "," + SEL + "$B$4:$B$91,0))";
  const CW = { A: 210, B: 80, C: 260, D: 76, E: 100, F: 66, G: 112, H: 66, I: 116, J: 116, K: 96, L: 110, M: 110, N: 96, R: 116, S: 116, T: 96, U: 104 };
  const NOTE = {
    B: "Column B: the process number. It must also be listed in Selected processes, otherwise the whole row turns into #N/A.",
    E: "Column E: how much of this process one product unit needs (one candle, one satellite). Any unit you like; it is your working column.",
    Fu: "Column F: the unit of column E. Free text, for you and your reader.",
    G: "Column G: how much is needed for ONE functional unit, in the unit of the database shown in column H. This is the only quantity the footprint is calculated from.",
    H: "Column H: the unit of the database process, looked up. Column G must be in this unit.",
    I: "Column I: kg CO2-eq per unit of the process, looked up from Selected processes.",
    J: "Column J: the footprint of this row, per functional unit.",
    K: "Column K: this row's share of the total.",
  };
  function procRow(cells, r, tot, p) {
    cells["A" + r] = IN(p.a, { note: "Your name for the process." });
    cells["B" + r] = IN(p.b, { note: NOTE.B });
    cells["C" + r] = F(look("C", r), { note: "Looked up from Selected processes with the number in column B, so you can check you picked the process you meant." });
    cells["D" + r] = F(look("D", r));
    cells["E" + r] = IN(p.e, { note: NOTE.E });
    cells["F" + r] = IN(p.f, { note: NOTE.Fu });
    cells["G" + r] = IN(p.g, { note: NOTE.G, ph: p.ph });
    cells["H" + r] = F(look("F", r), { note: NOTE.H });
    cells["I" + r] = F(look("H", r), { note: NOTE.I });
    cells["J" + r] = F("=I" + r + "*$G" + r, { note: NOTE.J });
    cells["K" + r] = F("=J" + r + "/$J$" + tot, { fmt: "pct", note: NOTE.K });
    cells["L" + r] = F(look("I", r), { note: "Column L: minutes of healthy life lost per unit of the process, looked up." });
    cells["M" + r] = F("=L" + r + "*$G" + r, { note: "Column M: minutes lost per functional unit: the per-unit value times the quantity per FU." });
    cells["N" + r] = F("=M" + r + "/M$" + tot, { fmt: "pct", note: "Column N: this row's share of all minutes lost." });
    cells["R" + r] = F(look("K", r), { note: "Column R: non-renewable primary energy per unit of the process, looked up." });
    cells["S" + r] = F("=R" + r + "*$G" + r, { note: "Column S: MJ of non-renewable primary energy per functional unit." });
    cells["T" + r] = F("=S" + r + "/S$" + tot, { fmt: "pct" });
    if (p.key) ["A", "B", "E", "F", "G"].forEach((c) => { cells[c + r].key = p.key + ":" + c; });
    cells["U" + r] = F("=J" + r + "/S" + r + "*$I$3", { note: "The check column: g CO2-eq per MJ of non-renewable energy for this row. G cancels out of it, so it tests the database row, not your quantity." });
  }
  function carbonHead(cells) {
    Object.assign(cells, {
      A18: HD("List of Processes"), B18: HD("Process ID"), C18: HD("Corresponding Eco-invent process"), D18: HD("Location"), E18: HD("Quantity per unit"),
      F18: HD("Unit"), G18: HD("Quantity per FU"), H18: HD("Unit"), I18: HD("Carbon footprint [kg CO2eq/Unit]"), J18: HD("Carbon footprint [kg CO2eq/FU]"),
      K18: HD("fraction carbon footprint"), L18: HD("Human health [min. lost/Unit]"), M18: HD("Human health [min. lost/FU]"), N18: HD("fraction human health"),
      R18: HD("Non renewable primary energy resources [MJ/Unit]"), S18: HD("Non renewable primary energy resources impacts [MJ/FU]"),
      T18: HD("fraction non renewable primary energy"), U18: HD("Check [gCO2eq/MJ]"),
    });
  }
  function carbonTop(cells, fu) {
    Object.assign(cells, {
      B3: HD("Functional Unit:"), C3: IN(fu, { note: "The functional unit: the service every scenario must deliver. All the 'per FU' columns refer to it." }),
      F3: T("Transformation multiplier", { span: 3 }), I3: N(1000, { note: "A helper for unit conversions (g per kg, kg per t). The check column also uses it to turn kg into g." }), J3: T("t/kg, kg/g..."),
      F4: T("Conversion factor", { span: 3 }), I4: N(3.6, { note: "1 kWh is 3.6 MJ." }), J4: T("MJ/kWh"),
      F5: T("Conversion efficiency - Electricity", { span: 3 }), I5: IN(0.25, { note: "The share of the waste's energy that the incineration plant turns into electricity." }),
      F6: T("Conversion efficiency - Heat", { span: 3 }), I6: IN(0.8, { note: "The share of the waste's energy that the incineration plant turns into useful heat." }),
    });
  }
  function stage(cells, r, name, per) { cells["A" + r] = HD(name); cells["E" + r] = T(per, { cls: "sub" }); cells["G" + r] = T("Per FU", { cls: "sub" }); }
  function totals(cells, first, tot) {
    const sum = (c) => "=SUM(" + c + first + ":" + c + (tot - 1) + ")";
    cells["I" + tot] = HD("Total kgCO2eq/FU");
    cells["J" + tot] = F(sum("J"), { cls: "total", note: "The carbon footprint of the whole system per functional unit: the sum of column J. One #N/A anywhere in the column makes this #N/A too." });
    cells["L" + tot] = HD("Total min. lost/FU");
    cells["M" + tot] = F(sum("M"), { cls: "total", note: "Minutes of healthy life lost per functional unit, summed over all rows." });
    cells["R" + tot] = HD("Total MJ/FU");
    cells["S" + tot] = F(sum("S"), { cls: "total" });
    cells["T" + tot] = HD("Total gCO2eq/MJ");
    cells["U" + tot] = F("=J" + tot + "/S" + tot + "*$I$3", { cls: "total" });
  }
  const CCOLS = ["A", "B", "C", "E", "F", "G", "H", "I", "J", "K"];
  const seq = (a, b) => { const o = []; for (let i = a; i <= b; i++) o.push(i); return o; };

  /* =====================================================================
     Lab 1: the sheets and how they feed each other
     ===================================================================== */
  const SHEETS = [
    { name: "Ecoinvent data", holds: "A copy of a life cycle database: about 25,000 processes, one per row, each with a process number, a reference unit and several indicator values per unit.", type: "Nothing. You only search it (Ctrl+F) for the process that matches what you need.", calc: "Nothing.", reads: [], feeds: ["Selected processes"] },
    { name: "Selected processes", holds: "Your shortlist: one row per process you actually use, with your own name next to the database name.", type: "Your name for the process (column A) and its process number (column B).", calc: "The rest of the row: name, geography, unit and the indicator values, looked up from the database by number.", reads: ["Ecoinvent data"], feeds: ["Carbon & health footprint"] },
    { name: "Carbon & health footprint", holds: "The inventory of each system, one block per system, grouped by life cycle stage, plus the reference flows at the top.", type: "The functional unit and reference flows; per row the process number (B), quantity per unit (E), its unit (F) and the quantity per FU (G).", calc: "Per row and in total: kg CO2-eq, minutes of healthy life lost, ecosystem quality and non-renewable energy per FU, the share of each row, and a check value.", reads: ["Selected processes"], feeds: ["Life cycle costing", "Scenario ranking", "Absolute sustainability"] },
    { name: "Life cycle costing", holds: "The same systems in money: manufacturing, launch, operations and end of life.", type: "The cost per unit in column F (and the exchange rate).", calc: "Cost per FU, the share of each cost, the total in euro and in kroner.", reads: ["Carbon & health footprint"], feeds: ["Scenario ranking", "Absolute sustainability"] },
    { name: "Scenario ranking", holds: "The systems side by side with their carbon footprint, cost and health impact, and an AHP weighting.", type: "Three weight ratios between the criteria (the green bold cells).", calc: "The pairwise comparison matrix, the weights, the consistency ratio and a total score from 0% to 100% per system.", reads: ["Carbon & health footprint", "Life cycle costing"], feeds: [] },
    { name: "Absolute sustainability", holds: "The climate planetary boundary per person, and the slice of it assigned to one functional unit by two sharing rules.", type: "The reference country, the reference scenario, the people concerned and the duration; and the links to your totals.", calc: "The boundary assigned to 1 FU by grandfathering and by economic allocation, and the exceedance of every system.", reads: ["Carbon & health footprint", "Life cycle costing", "World carbon footprint"], feeds: [] },
    { name: "World carbon footprint", holds: "Country data from Our World in Data: carbon footprint per person and GDP per person.", type: "Nothing.", calc: "Nothing.", reads: [], feeds: ["Absolute sustainability"] },
  ];
  function labMap(el) {
    const { view } = QM.lab(el, { title: "Seven sheets, one direction of travel", hint: "Click a sheet tab. The card says what you type there and what it works out; the tabs it <span class=\"tm-key src\">reads from</span> and <span class=\"tm-key dst\">feeds</span> light up." });
    el.classList.add("wide");
    const tabs = h("div", { class: "xl-tabs tm-tabs" });
    const card = h("div", { class: "tm-card" });
    const btns = [];
    let cur = 2;
    function draw() {
      const s = SHEETS[cur];
      btns.forEach((b, i) => {
        b.setAttribute("aria-pressed", String(i === cur));
        b.classList.toggle("src", s.reads.indexOf(SHEETS[i].name) >= 0);
        b.classList.toggle("dst", s.feeds.indexOf(SHEETS[i].name) >= 0);
      });
      const rowHtml = (k, v) => "<div class=\"tm-row\"><div class=\"tm-k\">" + k + "</div><div>" + v + "</div></div>";
      card.innerHTML = "<h4>" + QM.esc(s.name) + "</h4>" + rowHtml("Holds", s.holds) + rowHtml("You type", s.type) + rowHtml("It calculates", s.calc) +
        rowHtml("Reads from", s.reads.length ? s.reads.map(QM.esc).join(", ") : "nothing") + rowHtml("Feeds", s.feeds.length ? s.feeds.map(QM.esc).join(", ") : "nothing: this is an end result");
    }
    SHEETS.forEach((s, i) => { const b = h("button", { type: "button", class: "xl-tab", text: s.name, onclick: () => { cur = i; draw(); } }); btns.push(b); tabs.append(b); });
    view.append(card, tabs);
    draw();
  }

  /* =====================================================================
     Lab 2: searching the database
     ===================================================================== */
  function labDb(el) {
    const { controls, view } = QM.lab(el, { title: "Find a process number", hint: "Type part of a name, as you would with Ctrl+F in the database sheet, then click the row you want. The mock database has 16 processes instead of 25,000, numbered from 90101 so that they cannot be mistaken for real process numbers." });
    const q = QM.textInput(controls, { label: "Search the mock database", placeholder: "for example: electricity", value: "metal" });
    const stats = QM.stats(controls, [{ key: "n", label: "Matches" }]);
    const wrap = h("div", { class: "xl-scroll" });
    const verdict = h("div", { class: "verdict" });
    view.append(wrap, verdict);
    let picked = null;
    function draw() {
      const words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
      const hits = MOCK.filter((m) => words.every((w) => (m[0] + " " + m[1] + " " + m[2] + " " + m[3]).toLowerCase().indexOf(w) >= 0));
      stats.set("n", String(hits.length), hits.length ? "good" : "bad");
      const table = h("table", { class: "xl db", style: "width:100%" });
      table.append(h("tr", null, ["Process #", "Activity Name", "Geography", "Reference Product", "Unit"].map((t) => h("th", { text: t }))));
      hits.forEach((m) => {
        const tr = h("tr", { class: picked === m[0] ? "picked" : "", onclick: () => { picked = m[0]; draw(); } }, [m[0], m[1], m[2], m[3], m[4]].map((t) => h("td", { text: String(t) })));
        table.append(tr);
      });
      wrap.replaceChildren(table);
      const p = MOCK.find((m) => m[0] === picked);
      if (!hits.length) { verdict.className = "verdict bad"; verdict.innerHTML = "No match. Try fewer letters or another word: database names are often not the everyday word (\"market for electricity\", not \"power\")."; }
      else if (!p) { verdict.className = "verdict"; verdict.innerHTML = "Click the row that matches what you need best."; }
      else { verdict.className = "verdict good"; verdict.innerHTML = "Process <b>#" + p[0] + "</b>, per <b>" + QM.esc(p[4]) + "</b> of " + QM.esc(p[3]) + " (" + QM.esc(p[2]) + "). Type " + p[0] + " into column B of <b>Selected processes</b>, and remember the unit: your quantities per FU must be in <b>" + QM.esc(p[4]) + "</b>."; }
    }
    q.onchange = draw;
    draw();
  }

  /* =====================================================================
     Lab 3: Selected processes
     ===================================================================== */
  function labSelected(el) {
    sheetLab(el, {
      title: "Selected processes: a number in, a row out",
      hint: "Two sheet tabs sit under the grid, as in Excel. Type process numbers into column B and watch the row fill in from the (mock) database.",
      build: () => ({ sheets: [selSheet([["Paraffin for the candle", 90101], ["Candle wick", ""], ["Electricity for the light bulb", 99999], ["", ""]]), ecoSheet()] }),
      tasks: [
        { t: "Row 5 has no process number. Open the <b>Ecoinvent data</b> tab, find the cotton process and type its number into B5.", ok: (B) => B.v("B5") === 90102 },
        { t: "Row 6 is full of #N/A because process 99999 does not exist. Replace it with the number of the electricity process.", ok: (B) => B.v("B6") === 90103 },
        { t: "Add a process of your own in row 7: a name in A7 and any valid number in B7.", ok: (B) => B.raw("A7") !== "" && !B.err("H7"), after: "That is all this sheet ever asks of you." },
      ],
    });
  }

  /* =====================================================================
     Lab 4: reference flows of the Satellites version
     ===================================================================== */
  function labRefFlow(el) {
    const mats = [["I", "Aluminium", 0.5], ["J", "Titanium", 0.2], ["K", "Silver", 0.05], ["L", "Gold", 0.01], ["M", "Copper", 0.14]];
    sheetLab(el, {
      title: "The reference flow block (Satellites version)",
      hint: "A made-up constellation. The block at the top of each system turns the functional unit into numbers that every row below can point at.",
      build: () => {
        const cells = {
          A8: HD("System 1: an invented constellation", { span: 3 }),
          A10: HD("Reference flow (quantity of ... required to provide 1 FU)"), C10: HD("Unit"), F10: HD("Material composition"), S10: HD("Total"),
          A11: T("Active satellites in the constellation"), B11: IN(10, { note: "How many satellites must be in orbit at the same time to deliver the service." }), C11: T("satellites"),
          F11: T("Share of satellite mass"), S11: F("=SUM(I11:R11)", { fmt: "pct", tone: (v) => (Math.abs(v - 1) < 1e-6 ? "good" : "bad"), note: "The shares must add up to 100%, otherwise part of the satellite has no material (or is counted twice)." }),
          A12: T("Mass per satellite"), B12: IN(100, { note: "Mass of one satellite in kg." }), C12: T("kg/satellite"),
          F12: T("kg per satellite"), S12: F("=SUM(I12:R12)", { note: "Should equal the mass per satellite in B12 once the shares add up to 100%." }),
          A13: T("Satellite lifetime"), B13: IN(4, { note: "How many years one satellite works before it must be replaced." }), C13: T("years/satellite"),
          A14: T("Years of operation (service duration)"), B14: IN(10, { note: "The duration in the functional unit." }), C14: T("years/FU"),
          A15: T("Total number of satellites built (initial + replacement)"), C15: T("satellites/FU"),
          B15: F("=IFERROR(B11*ROUNDUP(B14/B13,0),0)", { cls: "total", note: "Service years divided by lifetime, rounded UP to whole generations, times the satellites in orbit. IFERROR shows 0 while the inputs are still empty." }),
          A16: T("Total satellite mass launched"), B16: F("=B15*B12", { cls: "total", note: "Every satellite that is built is also launched." }), C16: T("kg/FU"),
        };
        mats.forEach((m) => {
          cells[m[0] + "10"] = HD(m[1]);
          cells[m[0] + "11"] = IN(m[2], { note: "The share of the satellite's mass made of " + m[1].toLowerCase() + " (0.5 or 50%)." });
          cells[m[0] + "12"] = F("=" + m[0] + "$11*$B$12", { note: "Share times the mass of one satellite: kg of this material per satellite. The process rows further down point here." });
        });
        return { sheets: [{ name: CH, cols: ["A", "B", "C", "F", "I", "J", "K", "L", "M", "S"], rows: [8, 10, 11, 12, 13, 14, 15, 16], cells, widths: { A: 300, B: 84, C: 110, F: 170, I: 92, J: 92, K: 92, L: 92, M: 92, S: 84 } }] };
      },
      tasks: [
        { t: "The material shares in row 11 only add up to 90%. Change them until S11 shows 100%.", ok: (B) => B.near("S11", 1) },
        { t: "Choose a satellite lifetime (B13) so that exactly 20 satellites are built.", ok: (B) => B.v("B15") === 20, after: "With 10 satellites and 10 years, any lifetime from 5 to 9 years gives 20." },
        { t: "Make the lifetime longer than the service, for example 15 years. How many satellites are built now?", ok: (B) => B.v("B13") > B.v("B14") && B.v("B15") === B.v("B11"), after: "Still one full set: ROUNDUP never builds a fraction of a satellite." },
      ],
    });
  }

  /* =====================================================================
     Lab 5: process rows, the candle example of the tool instructions
     ===================================================================== */
  function labRows(el) {
    sheetLab(el, {
      title: "One row, three columns of yours: B, E and G",
      hint: "The candle example of the tool instructions: 720 lumen for 1 hour takes 15 candles, and one candle holds 10 g of paraffin. Something in column G is wrong.",
      build: () => {
        const cells = {};
        carbonTop(cells, "720 lumen provided for 1 hour");
        cells.A10 = HD("Reference flow (quantity of ... required to provide 1 FU)"); cells.C10 = HD("Unit");
        cells.A11 = T("Candles burnt per FU"); cells.B11 = IN(15, { note: "The reference flow: how many product units one functional unit takes." }); cells.C11 = T("candles/FU");
        carbonHead(cells);
        stage(cells, 19, "Manufacturing (Materials)", "Per candle");
        procRow(cells, 20, 45, { a: "Paraffin wax", b: 90101, e: 10, f: "g", g: 150 });
        procRow(cells, 21, 45, { a: "Wick", b: 90102, e: 0.1, f: "g", g: "=E21/$I$3*$B$11" });
        totals(cells, 20, 45);
        return { sheets: [{ name: CH, cols: CCOLS, rows: [3, 4, 5, 6, 10, 11, 18, 19, 20, 21, 45], cells, widths: CW }, selSheet([["Paraffin wax", 90101], ["Cotton wick", 90102]]), ecoSheet()] };
      },
      tasks: [
        { t: "G20 holds 150: the grams of paraffin per FU. But H20 says the database counts in kg. Put the right number in G20.", ok: (B) => B.near("G20", B.v("E20") / 1000 * B.v("B11")), after: "The total footprint just dropped by a factor of about 1000." },
        { t: "Now the robust way: replace the number in G20 by a formula that reads E20, the multiplier I3 and the candle count B11. G21 is a model.", ok: (B) => B.raw("G20")[0] === "=" && B.near("G20", B.v("E20") / 1000 * B.v("B11")) },
        { t: "A bigger candle: set E20 to 20 g. With a formula in G20, the footprint follows by itself.", ok: (B) => B.v("E20") === 20 && B.near("G20", 20 / 1000 * B.v("B11")) },
      ],
    });
  }

  /* =====================================================================
     Lab 6: unused rows and inserted rows
     ===================================================================== */
  function labExpand(el) {
    const KIND = {
      par: { a: "Paraffin wax", b: 90101, e: 10, f: "g", g: 0.15 },
      wick: { a: "Wick", b: 90102, e: 0.1, f: "g", g: 0.0015 },
      blank: {}, good: { a: "Glass jar" }, bad: { a: "Glass jar" },
    };
    const count = (s, k) => s.list.filter((x) => x === k).length;
    sheetLab(el, {
      title: "Too many rows, too few rows",
      hint: "The template gives each life cycle stage a fixed number of rows. Here one is unused. The glass jar is mock process 90107; give it a quantity per FU of 0.2 kg.",
      state0: () => ({ list: ["par", "wick", "blank"] }),
      actions: [
        { label: "Delete the unused row", run: (s) => { const i = s.list.indexOf("blank"); if (i >= 0) s.list.splice(i, 1); } },
        { label: "Insert a row, formulas copied down", run: (s) => { if (count(s, "good") < 1) s.list.push("good"); } },
        { label: "Insert a row, formulas forgotten", run: (s) => { if (count(s, "bad") < 1) s.list.push("bad"); } },
      ],
      build: (s) => {
        const cells = {};
        const tot = 20 + s.list.length;
        cells.I3 = N(1000);
        carbonHead(cells);
        stage(cells, 19, "Manufacturing (Materials)", "Per candle");
        s.list.forEach((k, i) => {
          const r = 20 + i;
          procRow(cells, r, tot, Object.assign({ key: k }, KIND[k]));
          if (k === "bad") ["C", "D", "H", "I", "J", "K", "L", "M", "N", "R", "S", "T", "U"].forEach((c) => { delete cells[c + r]; });
        });
        totals(cells, 20, tot);
        return { sheets: [{ name: CH, cols: CCOLS, rows: [18, 19].concat(seq(20, tot)), cells, widths: CW }, selSheet([["Paraffin wax", 90101], ["Cotton wick", 90102], ["Glass jar", 90107]]), ecoSheet()] };
      },
      tasks: [
        { t: "The total at the bottom is #N/A because of one empty row. Get a real total back (there are two ways).", ok: (B, s) => !B.err("J" + (20 + s.list.length)) },
        { t: "Insert a row with the formulas copied down, then type 90107 in its column B and 0.2 in its column G.", ok: (B, s) => { const i = s.list.indexOf("good"); return i >= 0 && B.near("J" + (20 + i), 0.2 * 1.1); }, after: "The total went up by the jar's footprint." },
        { t: "Now insert a row with the formulas forgotten and fill it in the same way.", ok: (B, s) => { const i = s.list.indexOf("bad"); return i >= 0 && B.v("B" + (20 + i)) === 90107 && B.v("G" + (20 + i)) > 0; }, after: "No error anywhere, and the total ignores the row. This is the dangerous one." },
      ],
    });
  }

  /* =====================================================================
     Lab 7: avoided electricity and heat
     ===================================================================== */
  function labAvoided(el) {
    sheetLab(el, {
      title: "Avoided electricity and heat from incineration",
      hint: "The candle stubs (0.015 kg per FU) are burnt in a waste-to-energy plant. The energy it delivers replaces other electricity and heat, which you enter as negative quantities. G43 and G44 are waiting for your formulas.",
      build: () => {
        const cells = {};
        carbonTop(cells, "720 lumen provided for 1 hour");
        cells.F11 = T("Energy content of the waste [MJ/kg]", { span: 3 });
        cells.I11 = IN(42, { note: "The energy content (lower heating value) of what is burnt, in MJ per kg. A mock value for wax." });
        carbonHead(cells);
        stage(cells, 41, "Disposal", "Per candle");
        procRow(cells, 42, 45, { a: "Incineration of the candle stubs", b: 90105, e: 1, f: "g", g: 0.015 });
        procRow(cells, 43, 45, { a: "Avoided electricity", b: 90103, ph: "= ?" });
        procRow(cells, 44, 45, { a: "Avoided heat", b: 90106, ph: "= ?" });
        totals(cells, 20, 45);
        return { sheets: [{ name: CH, cols: CCOLS, rows: [3, 4, 5, 6, 11, 18, 41, 42, 43, 44, 45], cells, widths: CW }, selSheet([["Waste incineration", 90105], ["Electricity", 90103], ["District heat", 90106]]), ecoSheet()] };
      },
      tasks: [
        { t: "Avoided electricity (G43): minus the waste in G42, times the energy content I11, times the electricity efficiency I5, divided by I4 to turn MJ into kWh. Type it as one formula.", ok: (B) => B.v("G43") < 0 && B.near("G43", -B.v("G42") * B.v("I11") * B.v("I5") / B.v("I4")) },
        { t: "Avoided heat (G44): the same with the heat efficiency I6 and no division, because the database counts heat in MJ.", ok: (B) => B.v("G44") < 0 && B.near("G44", -B.v("G42") * B.v("I11") * B.v("I6")) },
        { t: "Read the total in J45: it should now be smaller than the incineration row J42 alone.", ok: (B) => B.v("G43") < 0 && B.v("G44") < 0 && B.v("J45") < B.v("J42"), after: "The credit lowers the footprint, but with these mock numbers burning is still a net emission." },
      ],
    });
  }

  /* =====================================================================
     Lab 8: health columns and the check column
     ===================================================================== */
  function labHealth(el) {
    sheetLab(el, {
      title: "Same rows, further right: health and the check column",
      hint: "The light bulb scenario: one LED bulb lasts 15,000 hours and draws 9 W, so one hour of light takes 1/15,000 of a bulb and 9 Wh of electricity. Columns L to N are health, R and S energy, U the check.",
      build: () => {
        const cells = {};
        cells.I3 = N(1000);
        carbonHead(cells);
        stage(cells, 19, "Manufacturing (Materials)", "Per bulb");
        procRow(cells, 20, 45, { a: "LED bulb", b: 90104, e: 1, f: "bulb", g: "=1/15000" });
        stage(cells, 37, "Use phase", "Per hour");
        procRow(cells, 38, 45, { a: "Electricity", b: 90103, e: 9, f: "Wh", g: 9 });
        totals(cells, 20, 45);
        cells.A47 = T("Row with the largest share of minutes lost:");
        cells.B47 = IN("", { note: "Type the row number (20 or 38) of the process with the largest value in column N." });
        return { sheets: [{ name: CH, cols: ["A", "B", "G", "H", "L", "M", "N", "R", "S", "U"], rows: [18, 19, 20, 37, 38, 45, 47], cells, widths: CW }, selSheet([["LED bulb", 90104], ["Electricity", 90103]], ["A", "B", "C", "F", "H", "I", "K"]), ecoSheet()] };
      },
      tasks: [
        { t: "G38 holds 9, the Wh of one hour, while H38 says kWh. Correct the quantity per FU.", ok: (B) => B.near("G38", 0.009), after: "Minutes lost in M38 fell by a factor of 1000." },
        { t: "Which process row has the largest share of minutes lost (column N)? Type its row number in B47.", ok: (B) => B.near("G38", 0.009) && B.v("B47") === (B.v("M20") > B.v("M38") ? 20 : 38) },
        { t: "Change G20 to any other number and watch the check value in U20.", ok: (B) => B.raw("G20") !== "=1/15000" && B.v("G20") > 0 && isFinite(B.v("U20")), after: "It did not move: G cancels out of J/S, so the check tests the database row, not your quantity." },
      ],
    });
  }

  /* =====================================================================
     Lab 9: life cycle costing
     ===================================================================== */
  function labLcc(el) {
    sheetLab(el, {
      title: "Life cycle costing: only column F is yours",
      hint: "Invented price list: a satellite costs 2,000,000 euro, launch 8,000 euro per kg, operations 50,000 euro per satellite-year, disposal 10,000 euro per satellite. The quantities in column B come from the other sheet.",
      build: () => {
        const link = (r) => "='" + CH + "'!B" + r;
        const cost = (r) => ({ F: IN("", { note: "Column F: the cost of ONE unit of column E (one satellite, one kg launched, one satellite-year). The only column you fill in.", ph: "euro" }), G: F("=F" + r + "*D" + r, { note: "Cost per FU: cost per unit times quantity per FU." }), H: F("=IF(G$32=0,0,G" + r + "/G$32)", { fmt: "pct", note: "This row's share of the total cost. The IF avoids a division by zero while the sheet is empty." }) });
        const cells = {
          A1: HD("Life cycle costing tool", { span: 2 }),
          A8: HD("Reference flow (quantity of ... required to provide 1 FU)"), C8: HD("Unit"),
          A9: T("Active satellites in the constellation"), B9: F(link(11)), C9: T("satellites"),
          A10: T("Mass per satellite"), B10: F(link(12)), C10: T("kg/satellite"),
          A11: T("Satellite lifetime"), B11: F(link(13)), C11: T("years/satellite"),
          A12: T("Years of operation (service duration)"), B12: F(link(14)), C12: T("years/FU"),
          A13: T("Total number of satellites built (initial + replacement)"), B13: F(link(15)), C13: T("satellites/FU"),
          A14: T("Total satellite mass launched"), B14: F(link(16)), C14: T("kg/FU"),
          A17: HD("Process"), B17: HD("Basis [units per FU]"), C17: HD("Quantity per unit"), D17: HD("Quantity per FU"), E17: HD("Unit"), F17: HD("Cost/Unit [Euro/Unit]"), G17: HD("Cost per FU [Euro/FU]"), H17: HD("fraction costs"),
          A18: HD("Manufacturing"), B18: T("Satellites built", { cls: "sub" }), C18: T("per satellite", { cls: "sub" }), D18: T("per FU", { cls: "sub" }),
          A19: T("Satellite manufacturing - initial constellation"), B19: F("=$B$9"), E19: T("satellite"),
          A20: T("Satellite manufacturing - replacement satellites"), B20: F("=MAX($B$13-$B$9,0)", { note: "All satellites built minus the first set. MAX keeps it from going negative." }), E20: T("satellite"),
          A21: HD("Launch"), B21: T("Mass launched [kg]", { cls: "sub" }), C21: T("per kg", { cls: "sub" }), D21: T("per FU", { cls: "sub" }),
          A22: T("Launch - initial constellation"), B22: F("=$B$9*$B$10"), E22: T("kg"),
          A23: T("Launch - replacement satellites"), B23: F("=MAX($B$14-B22,0)"), E23: T("kg"),
          A24: HD("Operations (annual)"), B24: T("Active satellite-years", { cls: "sub" }), C24: T("per satellite-year", { cls: "sub" }), D24: T("per FU", { cls: "sub" }),
          A25: T("Annual operations of the active constellation"), B25: F("=$B$9*$B$12", { note: "Satellites in orbit times years of service: the number of satellite-years to pay for." }), E25: T("satellite-year"),
          A26: HD("End of life (disposal)"), B26: T("Satellites disposed", { cls: "sub" }), C26: T("per satellite", { cls: "sub" }), D26: T("per FU", { cls: "sub" }),
          A27: T("Disposal / graveyard transfer"), B27: F("=$B$13"), E27: T("satellite"),
          A29: T("Active satellite-years provided per FU"), B29: F("=$B$9*$B$12"), C29: N(1), D29: F("=B29*C29"), E29: T("satellite-year"),
          A30: T("Cost per active satellite-year"), E30: T("Euro/satellite-year"), G30: F("=IFERROR(G32/D29,0)", { note: "The total divided by the service delivered: handy for comparing systems of different size." }),
          A32: HD("Total"), B32: T("Euro/FU"), G32: F("=SUM(G19:G20,G22:G23,G25,G27)", { cls: "total", note: "The life cycle cost per functional unit in euro. Not discounted: every euro counts the same whenever it is spent." }), H32: F("=SUM(H19:H20,H22:H23,H25,H27)", { fmt: "pct" }),
          A33: T("Conversion rate"), B33: T("Kr/Euro"), C33: IN(7.44, { note: "Euro to Danish kroner. The absolute sustainability sheet needs the cost in the currency of the reference country." }),
          A34: HD("Total"), B34: T("DKK/FU"), G34: F("=G32*$C$33", { cls: "total", note: "The total in kroner: this is the cell the Absolute sustainability sheet reads." }),
        };
        [19, 20, 22, 23, 25, 27].forEach((r) => {
          const c = cost(r);
          cells["C" + r] = N(1); cells["D" + r] = F("=B" + r + "*C" + r, { note: "Quantity per FU: the basis in column B times the quantity per unit in column C." });
          cells["F" + r] = c.F; cells["G" + r] = c.G; cells["H" + r] = c.H;
        });
        const cf = {
          A10: HD("Reference flow (quantity of ... required to provide 1 FU)"), C10: HD("Unit"),
          A11: T("Active satellites in the constellation"), B11: IN(10), C11: T("satellites"),
          A12: T("Mass per satellite"), B12: IN(100), C12: T("kg/satellite"),
          A13: T("Satellite lifetime"), B13: IN(10), C13: T("years/satellite"),
          A14: T("Years of operation (service duration)"), B14: IN(10), C14: T("years/FU"),
          A15: T("Total number of satellites built (initial + replacement)"), B15: F("=IFERROR(B11*ROUNDUP(B14/B13,0),0)"), C15: T("satellites/FU"),
          A16: T("Total satellite mass launched"), B16: F("=B15*B12"), C16: T("kg/FU"),
        };
        return { sheets: [
          { name: "Life cycle costing", cols: ["A", "B", "C", "D", "E", "F", "G", "H"], rows: [1].concat(seq(8, 14), seq(17, 27), [29, 30, 32, 33, 34]), cells, widths: { A: 300, B: 124, C: 110, D: 100, E: 104, F: 120, G: 130, H: 92 } },
          { name: CH, cols: ["A", "B", "C"], rows: seq(10, 16), cells: cf, widths: { A: 320, B: 100, C: 120 } },
        ] };
      },
      tasks: [
        { t: "Fill in the six cost cells of column F (F19, F20, F22, F23, F25, F27) from the price list in the hint.", ok: (B) => B.v("F19") === 2e6 && B.v("F20") === 2e6 && B.v("F22") === 8000 && B.v("F23") === 8000 && B.v("F25") === 50000 && B.v("F27") === 10000 },
        { t: "The replacement rows cost nothing because the satellites live as long as the service. Open the <b>Carbon &amp; health footprint</b> tab, set the lifetime B13 to 5 years and come back.", ok: (B) => B.v("B20") > 0, after: "Rows 20 and 23 woke up without you touching this sheet." },
        { t: "Change prices only, until launch is the most expensive of the four stages.", ok: (B) => { const l = B.v("G22") + B.v("G23"); return l > B.v("G19") + B.v("G20") && l > B.v("G25") && l > B.v("G27"); } },
      ],
    });
  }

  /* =====================================================================
     Lab 10: scenario ranking with AHP
     ===================================================================== */
  function labAhp(el) {
    const crit = ["e-LCA", "LCC", "Health impact"];
    const cr = (v) => (v < 0.1 ? "good" : "bad");
    sheetLab(el, {
      title: "Scenario ranking: three ratios decide the winner",
      hint: "Mock results for two systems. The three green cells H2 to H4 say how much more one criterion matters than another; everything else on the sheet follows.",
      build: () => {
        const cells = {
          A1: HD("System"), B1: HD("Carbon footprint (kg CO2/FU)"), C1: HD("Cost (Euro/FU)"), D1: HD("Human health impact (min.lost/FU)"), E1: HD("Total Score"), G1: HD("Inputs"),
          A2: T("Conventional satellites"), A3: T("CubeSats"),
          G2: T("e-LCA/LCC"), H2: IN(2, { cls: "green", note: "How many times more important the environmental result is than cost. 1 means equally important, below 1 means less important." }),
          G3: T("LCC/health"), H3: IN(1, { cls: "green", note: "How many times more important cost is than the health result." }),
          G4: T("e-LCA/health"), H4: IN(8, { cls: "green", note: "How many times more important the environmental result is than the health result. To be consistent it should be close to H2 times H3." }),
          G6: T("Consistency Ratio="), H6: F("=O26", { fmt: "d3", tone: cr, note: "Copied from the CR worksheet below. Green below 0.1, red otherwise." }), I6: T("must be <0.1"),
          A14: HD("Reverse Negative"), G14: HD("Pairwise comparison"), H14: HD(crit[0]), I14: HD(crit[1]), J14: HD(crit[2]),
          G15: T(crit[0]), H15: N(1), I15: F("=H2"), J15: F("=H4"),
          G16: T(crit[1]), H16: F("=1/I15", { note: "The mirror cell: if e-LCA is 2 times as important as LCC, LCC is one half as important as e-LCA." }), I16: N(1), J16: F("=H3"),
          G17: T(crit[2]), H17: F("=1/J15"), I17: F("=1/J16"), J17: N(1),
          G18: HD("Sum"), H18: F("=SUM(H15:H17)"), I18: F("=SUM(I15:I17)"), J18: F("=SUM(J15:J17)"),
          G20: HD("Standardized Matrix"), H20: HD(crit[0]), I20: HD(crit[1]), J20: HD(crit[2]), K20: HD("Weight"),
          A21: HD("Normalization"),
          G25: HD("CI and CR worksheet"), H25: HD(crit[0]), I25: HD(crit[1]), J25: HD(crit[2]), K25: HD("Weighted sum value"), L25: HD("Weighted sum value/weight"), M25: HD("λmax"), N25: HD("CI"), O25: HD("CR"),
          M26: F("=AVERAGE(L26:L28)", { fmt: "d3", note: "The average of the three ratios in column L. Exactly 3 for perfectly consistent ratios, larger otherwise." }),
          N26: F("=(M26-3)/2", { fmt: "d3", note: "The consistency index: (λmax minus n) divided by (n minus 1), with n = 3 criteria." }),
          O26: F("=N26/0.58", { fmt: "d3", tone: cr, note: "The consistency ratio: CI divided by the random index, which is 0.58 for three criteria." }),
          A28: HD("Weights"), B28: F("=K21", { fmt: "pct" }), C28: F("=K22", { fmt: "pct" }), D28: F("=K23", { fmt: "pct" }),
        };
        const res = [[5000, 900, 4000], [3000, 1400, 2500]];
        [2, 3].forEach((r, i) => {
          ["B", "C", "D"].forEach((c, j) => {
            cells[c + r] = IN(res[i][j], { note: "In the real tool this cell is a link to the total of the footprint or costing sheet. Here it is a mock result you can change." });
            cells[c + (13 + r)] = F("=MAX(" + c + "$2:" + c + "$6)-" + c + r, { note: "Reverse negative: lower is better for all three criteria, so each value is subtracted from the worst one. The worst system gets 0." });
            cells[c + (20 + r)] = F("=IFERROR(" + c + (13 + r) + "/MAX(" + c + "$15:" + c + "$19),0)", { fmt: "d2", note: "Normalisation: divide by the best value, so the best system gets 1 and the worst 0." });
            cells[c + (27 + r)] = F("=" + c + (20 + r) + "*" + c + "$28", { fmt: "d3", note: "The normalised score times the weight of its criterion." });
          });
          cells["A" + (13 + r)] = F("=A" + r); cells["A" + (20 + r)] = F("=A" + (13 + r)); cells["A" + (27 + r)] = F("=A" + (20 + r));
          cells["E" + r] = F("=SUM(B" + (27 + r) + ":D" + (27 + r) + ")", { fmt: "pct", cls: "total", note: "The total score: the weighted sum of the three normalised scores, from 0% to 100%. Higher is better." });
        });
        [0, 1, 2].forEach((i) => {
          const r = 21 + i, w = 26 + i;
          cells["G" + r] = T(crit[i]);
          ["H", "I", "J"].forEach((c, j) => {
            cells[c + r] = F("=" + c + (15 + i) + "/" + c + "$18", { fmt: "d3", note: "The pairwise value divided by the sum of its column." });
            cells[c + w] = F("=" + c + (15 + i) + "*$K$" + (21 + j), { fmt: "d3" });
          });
          cells["K" + r] = F("=AVERAGE(H" + r + ":J" + r + ")", { fmt: "pct", cls: "total", note: "The weight of this criterion: the average of its row in the standardized matrix. The three weights add up to 100%." });
          cells["G" + w] = T(crit[i]);
          cells["K" + w] = F("=SUM(H" + w + ":J" + w + ")", { fmt: "d3" });
          cells["L" + w] = F("=K" + w + "/K" + r, { fmt: "d3" });
        });
        return { sheets: [{ name: "Scenario ranking", cols: ["A", "B", "C", "D", "E", "G", "H", "I", "J", "K", "L", "M", "N", "O"], rows: [1, 2, 3, 4, 6].concat(seq(14, 18), seq(20, 23), seq(25, 30)), cells,
          widths: { A: 180, B: 120, C: 100, D: 130, E: 92, G: 170, H: 84, I: 84, J: 104, K: 100, L: 120, M: 76, N: 76, O: 76 } }] };
      },
      tasks: [
        { t: "The ratios contradict each other (2 times 1 is not 8), so the consistency ratio in H6 is red. Change only H4 until it turns green.", ok: (B) => B.v("H6") < 0.1 && B.v("H2") === 2 && B.v("H3") === 1, after: "Around H4 = 2 the three statements agree." },
        { t: "Give all three criteria the same weight (K21 to K23 all 33.3%).", ok: (B) => B.near("K21", 1 / 3) && B.near("K22", 1 / 3) },
        { t: "The conventional system is the cheaper one. Find ratios that make it win, with the consistency ratio still below 0.1.", ok: (B) => B.v("E2") > B.v("E3") && B.v("H6") < 0.1, after: "The ranking is a result of your weights as much as of the data: say which ones you used." },
      ],
    });
  }

  /* =====================================================================
     Lab 11: absolute sustainability
     ===================================================================== */
  const WORLD = [["Brazil", "BRA", 13.279, 46700], ["China", "CHN", 8.871, 82666], ["Denmark", "DNK", 11.312, 432647], ["Germany", "DEU", 10.151, 43947], ["India", "IND", 2.505, 188736], ["United States", "USA", 19.191, 74159]];
  function labAbs(el) {
    const W = "'World carbon footprint'!";
    const wl = (c) => "=INDEX(" + W + "$" + c + "$2:$" + c + "$7,MATCH(B14," + W + "$C$2:$C$7,0))";
    const ex = (v) => (v <= 1 ? "good" : "bad");
    const perCap = (cell) => "='" + CH + "'!" + cell + "/($B$16*$B$17)";
    sheetLab(el, {
      title: "Absolute sustainability: from the planet's budget to a verdict",
      hint: "Mock totals for two systems sit in the last two tabs. The country data is the public Our World in Data table of the tool (six countries of it). F16 and I16 are left for you.",
      build: () => {
        const cells = {
          A1: HD("Absolute sustainability assessment for carbon footprint per FU", { span: 3 }),
          A5: HD("Planetary boundary for climate change per capita"), B5: HD("Unit"), C5: HD("Values (Bjørn et al. 2015)"),
          A6: T("Planetary Boundary (PB) - climate change in CO2eq"), B6: T("kgCO2eq/yr"), C6: F("=6916000000*985", { note: "The climate budget of the whole planet per year, as the tool states it (Bjørn et al. 2015)." }),
          A7: T("World population"), B7: T("cap"), C7: N(8000000000),
          A8: T("Planetary Boundary (PB) - CO2eq impacts per capita"), B8: T("kgCO2eq/cap/yr"), C8: F("=C6/C7", { fmt: "d2", cls: "total", note: "The budget shared equally between everyone on Earth: about 852 kg CO2-eq per person per year." }),
          A13: HD("Reference corresponding to present status"), B13: HD("Select reference country & scenario"), C13: HD("Reference system"), D13: HD("Grand Fathering (GF)", { span: 3 }), G13: HD("Economic Allocation (EA)", { span: 3 }),
          A14: T("Reference country (see ISO code in \"World carbon footprint\" tab)"), B14: IN("DNK", { note: "The three-letter ISO code of the reference country. It selects the row of the World carbon footprint sheet." }), C14: F(wl("A")),
          D14: T("Total present consumption-based carbon footprint per capita"), E14: T("kgCO2eq/cap/yr"),
          F14: F(wl("H") + "*'" + CH + "'!$I$3", { note: "What an average person of the reference country causes today, converted from tonnes to kg with the multiplier 1000." }),
          G14: T("GDP at purchasing power parity (PPP) per capita per yr"), H14: T("LCU/cap/yr"), I14: F(wl("K"), { note: "What an average person of the reference country produces and spends per year, in local currency units (LCU)." }),
          A15: T("Reference scenario representative of present status"), B15: IN("Conventional satellites", { note: "The system that stands for how the service is delivered today. Free text." }),
          D15: T("Carbon footprint reference scenario per FU per person concerned and per year"), E15: T("kgCO2eq/cap/yr"),
          F15: IN(perCap("J45"), { note: "The reference system's total footprint, divided by the people concerned and the years of the FU, so that it can be compared with per person and per year values." }),
          G15: T("Life cycle cost per FU per person concerned and per year (in local currency)"), H15: T("LCU/cap/yr"),
          I15: IN("='Life cycle costing'!G34/($B$16*$B$17)", { note: "The reference system's life cycle cost in the reference country's currency, per person and per year." }),
          A16: T("Number of people concerned by the FU [cap]"), B16: IN("=C7", { note: "Who shares the service. Here the whole world population." }),
          D16: T("Share of total boundary attributable to 1 FU - GF"), E16: T("-"), F16: IN("", { ph: "= ?", note: "Grandfathering: the share the reference has of a person's footprint today (F15 divided by F14)." }),
          G16: T("Share of total boundary attributable to 1 FU - EA"), H16: T("-"), I16: IN("", { ph: "= ?", note: "Economic allocation: the share the service has of a person's spending (I15 divided by I14)." }),
          A17: T("Duration of the FU [years]"), B17: IN(10),
          D17: T("Sustainability boundary assigned to 1 FU - GF"), E17: T("kgCO2eq/cap/yr"), F17: F("=F16*C8", { cls: "total", note: "The slice of the personal budget this service may use under grandfathering." }),
          G17: T("Sustainability boundary assigned to 1 FU - EA"), H17: T("kgCO2eq/cap/yr"), I17: F("=I16*C8", { cls: "total", note: "The slice of the personal budget this service may use under economic allocation." }),
          D18: T("Exceedance reference scenario - GF"), E18: T("-"), F18: F("=F15/F17", { fmt: "d2", tone: ex, note: "Footprint divided by the assigned boundary. At or below 1 the system is absolutely sustainable under this rule." }),
          G18: T("Exceedance reference scenario - EA"), H18: T("-"), I18: F("=F15/I17", { fmt: "d2", tone: ex }),
          B23: HD("Unit"), C23: HD("Reference System (Conventional satellites)"), D23: HD("CubeSats"),
          A24: T("Carbon footprint impact per FU"), B24: T("kgCO2eq/cap/yr"), C24: IN(perCap("J45")), D24: IN(perCap("J86")),
          A25: T("Sustainability Boundary assigned to FU - GF"), B25: T("kgCO2eq/cap/yr"), C25: F("=$F$17"), D25: F("=$F$17", { note: "The same boundary for every system: the boundary belongs to the service, not to the technology." }),
          A26: T("Sustainability Boundary assigned to FU - EA"), B26: T("kgCO2eq/cap/yr"), C26: F("=$I$17"), D26: F("=$I$17"),
          A27: T("Exceedance - GF"), B27: T("-"), C27: F("=C24/$F$17", { fmt: "d2", tone: ex }), D27: F("=D24/$F$17", { fmt: "d2", tone: ex }),
          A28: T("Exceedance - EA"), B28: T("-"), C28: F("=C24/$I$17", { fmt: "d2", tone: ex }), D28: F("=D24/$I$17", { fmt: "d2", tone: ex }),
        };
        const world = { A1: HD("Country [Source: https://ourworldindata.org]"), B1: HD("Year"), C1: HD("iso_code"), H1: HD("Total carbon footprint [tCO2e/cap/year]"), K1: HD("GDP/cap [Local cur]") };
        WORLD.forEach((w, i) => { const r = 2 + i; world["A" + r] = T(w[0]); world["B" + r] = N(2023, { fmt: "raw" }); world["C" + r] = T(w[1]); world["H" + r] = N(w[2], { fmt: "d3" }); world["K" + r] = N(w[3]); });
        const carbon = {
          A3: T("Transformation multiplier (kg per t)"), I3: N(1000),
          A8: HD("System 1: Conventional satellites"), I45: HD("Total kgCO2eq/FU"), J45: IN(400000000, { note: "A mock total. In the tool this is the sum at the bottom of system 1." }),
          A49: HD("System 2: CubeSats"), I86: HD("Total kgCO2eq/FU"), J86: IN(25000000, { note: "A mock total. In the tool this is the sum at the bottom of system 2." }),
        };
        const lcc = { A34: HD("Total"), B34: T("DKK/FU"), G34: IN(20000000000, { note: "A mock life cycle cost of the reference system in Danish kroner." }) };
        return { sheets: [
          { name: "Absolute sustainability", cols: ["A", "B", "C", "D", "E", "F", "G", "H", "I"], rows: [1].concat(seq(5, 8), seq(13, 18), seq(23, 28)), cells, widths: { A: 270, B: 150, C: 150, D: 250, E: 116, F: 112, G: 250, H: 104, I: 112 } },
          { name: "World carbon footprint", cols: ["A", "B", "C", "H", "K"], rows: seq(1, 7), cells: world, widths: { A: 260, B: 70, C: 90, H: 190, K: 150 } },
          { name: CH, cols: ["A", "I", "J"], rows: [3, 8, 45, 49, 86], cells: carbon, widths: { A: 280, I: 150, J: 140 } },
          { name: "Life cycle costing", cols: ["A", "B", "G"], rows: [34], cells: lcc, widths: { A: 120, B: 100, G: 160 } },
        ] };
      },
      tasks: [
        { t: "F16 and I16 are empty, so everything below them is #DIV/0!. Type the two share formulas: F15 divided by F14, and I15 divided by I14.", ok: (B) => B.near("F16", B.v("F15") / B.v("F14")) && B.near("I16", B.v("I15") / B.v("I14")), after: "Green means at or below 1: inside the assigned slice." },
        { t: "Change the number of people concerned (B16) to 1000000. Which results change?", ok: (B) => B.v("B16") === 1e6, after: "The per person numbers change, the exceedances do not: people and years cancel out." },
        { t: "Switch the reference country to India: type IND in B14.", ok: (B) => String(B.val("B14")).trim().toUpperCase() === "IND", after: "GF got milder, because India's footprint is closer to the budget. EA now divides a cost in kroner by a GDP in rupees: convert the cost first or the result means nothing." },
      ],
    });
  }

  /* =====================================================================
     Quiz bank. Numbers are either from the tool instructions (the candle example) or mock values.
     ===================================================================== */
  const QUIZ = {
    "tool-map": [
      { q: "Which sheet of the tool do you search in but never type into?", options: [
        ["Ecoinvent data", true, "It is a reference copy of the database. You look up a process number there and type it into Selected processes."],
        ["Selected processes", false, "Here you type your own process name and the process number; the rest of the row is looked up."],
        ["Carbon &amp; health footprint", false, "This is where most of your typing happens: process numbers, quantities per unit and quantities per FU."],
        ["Life cycle costing", false, "You fill in the cost per unit in column F there."],
      ] },
      { q: "You correct a quantity per FU in <em>Carbon &amp; health footprint</em>. Which sheets can show a different result afterwards?", options: [
        ["Scenario ranking and Absolute sustainability, because they read its totals", true, "Results flow one way: the footprint totals are linked into the ranking table and into the absolute sustainability sheet."],
        ["Ecoinvent data", false, "The database is upstream. Nothing you do in the footprint sheet changes it."],
        ["Selected processes", false, "It is read by the footprint sheet, not the other way round."],
        ["World carbon footprint", false, "That sheet holds fixed country data and reads nothing from your inventory."],
      ] },
      { q: "According to the tool instructions, what do you need before you can use the tool?", options: [
        ["A functional unit and a list of the materials and processes of the cradle-to-grave life cycle", true, "The tool only does the multiplying and adding. What to multiply (the inventory per functional unit) is your work."],
        ["A licence for a commercial LCA program", false, "The tool is an Excel workbook with its own copy of the data for use in the course."],
        ["The planetary boundary of your product", false, "The climate boundary per person is already in the Absolute sustainability sheet; the sheet works out the share for your FU."],
        ["The consistency ratio of your weights", false, "That is a result of the Scenario ranking sheet, not an input you bring along."],
      ] },
    ],
    database: [
      { q: "What does one row of the database sheet describe?", options: [
        ["One process, with its reference product and unit, and several indicator values per unit of that product", true, "For example a production process per kg of product, with kg $\\COeq$, minutes lost, PDF.m2.yr and MJ per kg."],
        ["One product system from cradle to grave, per functional unit", false, "The database knows nothing about your functional unit. Scaling to the FU happens in the footprint sheet."],
        ["One country's carbon footprint per person", false, "That is the World carbon footprint sheet."],
        ["One life cycle stage of your system", false, "Stages are how you group your own rows in the footprint sheet."],
      ] },
      { q: "In the database header, which indicator is measured in \"Min. lost\"?", options: [
        ["Human health damage", true, "Minutes of healthy life lost per unit of the process. The tool converts from DALYs with the number of minutes in a year."],
        ["Ecosystem quality damage", false, "That one is in PDF.m2.yr: the potentially disappeared fraction of species over an area and a time."],
        ["Fossil and nuclear energy use", false, "That one is in MJ deprived."],
        ["Carbon footprint", false, "That one is in kg $\\CO$-eq."],
      ] },
      { q: "A transport process has the reference unit t*km (tonne-kilometre). You move $2\\unit{t}$ over $300\\unit{km}$. What quantity do you enter?", options: [
        ["$600$", true, "Tonnes times kilometres: $2 \\times 300 = 600\\unit{t\\,km}$. The quantity must be in the unit of the database row."],
        ["$300$", false, "That is the distance only. One tonne-kilometre is one tonne moved one kilometre, so the mass must be multiplied in."],
        ["$2$", false, "That is the mass only. Without the distance the row would describe moving the load a single kilometre."],
        ["$600\\,000$", false, "That would be kg times km. The reference unit is tonne-kilometres."],
      ] },
    ],
    "selected-processes": [
      { q: "A row of <em>Selected processes</em> shows #N/A in every looked-up column. What is the most likely cause?", options: [
        ["The process number in column B is empty or does not exist in the database sheet", true, "MATCH cannot find the number, returns #N/A, and every INDEX built on it shows #N/A too."],
        ["The quantity per FU is zero", false, "Quantities live in the footprint sheet. A zero there gives a zero or a #DIV/0!, not #N/A."],
        ["The functional unit is missing", false, "The functional unit is a text cell. No lookup depends on it."],
        ["The weights of the ranking are inconsistent", false, "That only colours the consistency ratio red in Scenario ranking."],
      ] },
      { q: "Why does the sheet keep your own process name in column A next to the database name in column C?", options: [
        ["Because an exact match is rare, so the pair documents which assumption you made", true, "The instructions say so: listing the desired process next to the available one keeps an overview of the assumptions."],
        ["Because the lookup searches for the text of column A", false, "The lookup uses the process number in column B. Column A is free text for you and your reader."],
        ["Because Excel needs a text column before a number column", false, "There is no such rule. Column A is documentation."],
        ["Because column A is exported to the report automatically", false, "Nothing is exported. You decide what goes into your report."],
      ] },
      { q: "Which pair of Excel functions do the lookups of the tool use?", options: [
        ["MATCH to find the row of a process number, INDEX to return a value from that row", true, "MATCH(number, column of numbers, 0) gives a position; INDEX(column of values, position) returns the value."],
        ["SUM and AVERAGE", false, "Those add up totals and build the AHP weights; they do not look anything up."],
        ["IF and IFERROR", false, "They guard against empty inputs and divisions by zero in a few cells."],
        ["ROUNDUP and MAX", false, "They count whole satellites and keep replacements from going negative."],
      ] },
    ],
    "reference-flows": [
      { q: "A constellation has 12 active satellites, each lasting 4 years, and the service runs for 10 years. How many satellites does the tool count as built?", options: [
        ["$36$", true, "$\\lceil 10/4 \\rceil = 3$ generations, times 12 satellites. The formula is B11*ROUNDUP(B14/B13,0)."],
        ["$30$", false, "That uses $10/4 = 2.5$ generations without rounding. The tool rounds up: half a satellite cannot be built."],
        ["$24$", false, "That rounds $2.5$ down. The third generation is needed for the last two years."],
        ["$12$", false, "That is only the first generation, which is worn out after 4 of the 10 years."],
      ] },
      { q: "The same 12 satellites now last 15 years, for a 10-year service. How many are built?", options: [
        ["$12$", true, "$\\lceil 10/15 \\rceil = 1$: one full generation, even though it is not used up. The tool does not credit the unused 5 years."],
        ["$8$", false, "That scales by $10/15$. The tool rounds the number of generations up to a whole number."],
        ["$0$", false, "ROUNDUP of $0.67$ is 1, not 0. The satellites must exist to deliver the service."],
        ["$24$", false, "A second generation is only needed when the service outlasts the first."],
      ] },
      { q: "The material shares of a $100\\unit{kg}$ satellite add up to 90% instead of 100%. What is the consequence?", options: [
        ["$10\\unit{kg}$ of every satellite has no material behind it, so the footprint is underestimated", true, "The kg per satellite of each material is share times mass. Missing shares are missing kilograms, which silently lowers every total."],
        ["Excel shows #N/A in the shares row", false, "A sum of 90% is a perfectly valid number for Excel. Only the Total cell tells you something is off."],
        ["The tool rescales the shares to 100% by itself", false, "It does not. The kg per satellite are computed from the shares exactly as typed."],
        ["Nothing: the shares are only for information", false, "The process rows point at the kg per satellite, so the shares drive the whole manufacturing stage."],
      ] },
    ],
    "process-rows": [
      { q: "The functional unit is now 720 lumen for 2 hours, which takes 30 candles of $10\\unit{g}$ paraffin each. The database counts paraffin in kg. What goes in column G?", options: [
        ["$0.3$", true, "$30 \\times 10\\unit{g} = 300\\unit{g} = 0.3\\unit{kg}$: the quantity for one FU, in the unit of the database."],
        ["$300$", false, "That is the amount in grams. With a database row per kg the footprint would come out 1000 times too large."],
        ["$0.01$", false, "That is one candle in kg. Column G is per functional unit, and the FU takes 30 candles."],
        ["$10$", false, "That is the quantity per unit in grams, which belongs in column E."],
      ] },
      { q: "With mock data, a paraffin row has $1.9\\unit{kg}\\ \\COeq$ per kg in column I and $0.15\\unit{kg}$ in column G. What does column J show?", options: [
        ["$0.285\\unit{kg}\\ \\COeq$ per FU", true, "$J = I \\times G = 1.9 \\times 0.15 = 0.285$."],
        ["$12.7\\unit{kg}\\ \\COeq$ per FU", false, "That divides I by G. The footprint is the factor times the quantity."],
        ["$285\\unit{kg}\\ \\COeq$ per FU", false, "That uses 150 (grams) as the quantity. Column G must be in kg here."],
        ["$1.9\\unit{kg}\\ \\COeq$ per FU", false, "That is the value per kg of paraffin, before it is scaled to the functional unit."],
      ] },
      { q: "Which column must be in the unit of the database process?", options: [
        ["Column G, quantity per FU", true, "J is I times G, and I is per database unit, shown in column H. So G has to be in that unit."],
        ["Column E, quantity per unit", false, "E is your working column and can be in any unit, as long as you convert on the way to G."],
        ["Column F, unit", false, "F is a free text label that says which unit you used in E."],
        ["Column B, process ID", false, "B holds a process number, not a quantity."],
      ] },
    ],
    "expand-sheet": [
      { q: "The total at the bottom of column J shows #N/A. What do you look for first?", options: [
        ["A row whose process number is empty or not listed in Selected processes", true, "One #N/A in the column is enough to turn the SUM into #N/A. Unused template rows are the usual culprit."],
        ["A quantity per FU that is too large", false, "A large number gives a large total, not an error."],
        ["A wrong exchange rate", false, "The exchange rate only matters in Life cycle costing."],
        ["A missing functional unit text", false, "No formula reads the text of the functional unit."],
      ] },
      { q: "You insert a new row, type a process number and a quantity per FU, but do not copy the formulas down. What happens?", options: [
        ["No error appears, and the total does not include the new row", true, "Without the formulas the row has no value in column J, and SUM skips empty cells. Nothing warns you."],
        ["The row shows #N/A until the formulas are added", false, "#N/A comes from a lookup formula that finds nothing. A row without formulas shows nothing at all."],
        ["Excel copies the formulas automatically", false, "Not in this workbook: the instructions tell you to pull them down or copy them from a row above."],
        ["The process is counted twice", false, "It is not counted at all."],
      ] },
      { q: "You do not need three of the rows of a life cycle stage. What do the instructions recommend?", options: [
        ["Simply remove the unused rows", true, "Removing them takes their #N/A cells out of the totals. Filling them in properly would also work; leaving them does not."],
        ["Leave them: empty rows do no harm", false, "Their lookup formulas return #N/A, and that propagates into every total."],
        ["Type 0 in column G", false, "The lookups in the row still fail on the empty process number, so the #N/A stays."],
        ["Hide the rows", false, "Hidden cells are still part of the SUM range, so the total stays #N/A."],
      ] },
    ],
    "avoided-energy": [
      { q: "$0.015\\unit{kg}$ of waste with $40\\unit{MJ/kg}$ is incinerated with an electricity efficiency of 0.25. How much electricity is avoided?", options: [
        ["$0.042\\unit{kWh}$", true, "$0.015 \\times 40 \\times 0.25 / 3.6 = 0.0417$: mass, energy content, efficiency, then MJ to kWh."],
        ["$0.15\\unit{kWh}$", false, "That is the result in MJ. Electricity is counted in kWh in the database, so divide by 3.6."],
        ["$0.54\\unit{kWh}$", false, "That multiplies by 3.6 instead of dividing. There are 3.6 MJ in one kWh."],
        ["$0.167\\unit{kWh}$", false, "That leaves out the efficiency: only a quarter of the energy becomes electricity."],
      ] },
      { q: "How is avoided electricity entered in the disposal stage?", options: [
        ["As an electricity process with a negative quantity per FU", true, "A negative quantity gives a negative footprint in that row, which the total then subtracts."],
        ["As an electricity process with a positive quantity", false, "That would add the footprint of producing that electricity instead of crediting it."],
        ["By lowering the quantity of the incineration row", false, "The waste is still burnt in full. The credit is a separate row, so both remain visible."],
        ["By typing a negative value over the total", false, "Totals are formulas. Overwriting one breaks the sheet and hides what you did."],
      ] },
      { q: "The same waste ($0.015\\unit{kg}$, $40\\unit{MJ/kg}$) with a heat efficiency of 0.8: how much heat is avoided, if the database counts heat in MJ?", options: [
        ["$0.48\\unit{MJ}$", true, "$0.015 \\times 40 \\times 0.8 = 0.48$. No division by 3.6, because the unit already is MJ."],
        ["$0.133\\unit{MJ}$", false, "That divides by 3.6, which is only needed to get kWh."],
        ["$0.6\\unit{MJ}$", false, "That is the energy content of the waste, before the efficiency of the plant."],
        ["$0.15\\unit{MJ}$", false, "That uses the electricity efficiency of 0.25 instead of the heat efficiency."],
      ] },
    ],
    "health-check": [
      { q: "With mock data, a process causes 2.4 minutes lost per unit and its quantity per FU is 0.5 units. What is its human health result per FU?", options: [
        ["1.2 minutes lost", true, "The same logic as for carbon: per-unit value times quantity per FU, $2.4 \\times 0.5$."],
        ["4.8 minutes lost", false, "That divides by the quantity instead of multiplying."],
        ["2.9 minutes lost", false, "That adds the two numbers. Impacts scale with the quantity, so they are multiplied."],
        ["2.4 minutes lost", false, "That is the value per unit of the process, not per functional unit."],
      ] },
      { q: "With mock data, a row has $0.21\\unit{kg}\\ \\COeq$ and $4.6\\unit{MJ}$ of non-renewable energy per unit. What does the check column show?", options: [
        ["About $46\\unit{g}\\ \\COeq$ per MJ", true, "$0.21 / 4.6 \\times 1000 = 45.7$. The check is the carbon footprint divided by the energy, in grams."],
        ["About $0.046$", false, "That forgets the multiplier 1000 that turns kg into g."],
        ["About $21.9$", false, "That is energy divided by carbon, the wrong way round."],
        ["About $966$", false, "That multiplies the two values. The check is a ratio."],
      ] },
      { q: "You typed a quantity per FU that is 1000 times too large. Does the check column of that row reveal it?", options: [
        ["No: the quantity is in both the carbon and the energy result, so it cancels out of their ratio", true, "The check equals I/R times 1000, whatever G is. It catches a strange database row, not a wrong quantity."],
        ["Yes: the check becomes 1000 times too large", false, "Both J and S are multiplied by the same G, so their ratio does not move."],
        ["Yes: the check turns red", false, "The cell has no colour rule, and its value does not change with G."],
        ["Yes: the check shows #DIV/0!", false, "That only happens when the energy result is zero, for example when G is still empty."],
      ] },
    ],
    "life-cycle-costing": [
      { q: "In the costing sheet, 20 satellites are built in total (10 initial and 10 replacements) at an invented price of 2,000,000 euro each. What is the manufacturing cost per FU?", options: [
        ["40,000,000 euro", true, "Both manufacturing rows count: $10 \\times 2\\,000\\,000 + 10 \\times 2\\,000\\,000$."],
        ["20,000,000 euro", false, "That is only the initial constellation. The replacement row adds the second generation."],
        ["2,000,000 euro", false, "That is the price of one satellite."],
        ["400,000,000 euro", false, "One zero too many: 20 times 2 million is 40 million."],
      ] },
      { q: "10 satellites are active for 10 years and 20 are built in total. Operations cost an invented 50,000 euro per satellite-year. What is the operations cost per FU?", options: [
        ["5,000,000 euro", true, "The basis is active satellite-years: $10 \\times 10 = 100$, times 50,000."],
        ["10,000,000 euro", false, "That uses the 20 satellites built. Only the 10 in orbit at a time are operated, in every year."],
        ["500,000 euro", false, "That is one year of operations. The service lasts 10 years."],
        ["50,000 euro", false, "That is one satellite for one year."],
      ] },
      { q: "Which cells of the costing sheet are yours to fill in?", options: [
        ["The cost per unit in column F", true, "The quantities are linked from the footprint sheet, and cost per FU and the fractions are formulas."],
        ["The cost per FU in column G", false, "G is F times the quantity per FU. Typing over it breaks the link to your quantities."],
        ["The basis in column B", false, "B is linked to the reference flows of the footprint sheet."],
        ["The fractions in column H", false, "H is each cost divided by the total."],
      ] },
    ],
    "scenario-ranking": [
      { q: "You set e-LCA/LCC to 2 and LCC/health to 3. Which value of e-LCA/health is perfectly consistent with these?", options: [
        ["$6$", true, "If the environment is twice as important as cost, and cost three times as important as health, the environment is $2 \\times 3 = 6$ times as important as health."],
        ["$5$", false, "Ratios multiply along the chain, they do not add."],
        ["$1.5$", false, "That divides 3 by 2. Following the chain from e-LCA to LCC to health multiplies the two ratios."],
        ["$2/3$", false, "That would make health more important than the environment, against both statements."],
      ] },
      { q: "The e-LCA row of the standardized matrix reads 0.6, 0.5 and 0.7. What is the weight of e-LCA?", options: [
        ["$0.6$", true, "The weight is the average of the row: $(0.6 + 0.5 + 0.7)/3$."],
        ["$1.8$", false, "That is the sum of the row. Weights are row averages, so that the three weights add up to 1."],
        ["$0.21$", false, "That is the product of the three values."],
        ["$0.7$", false, "That is the largest value of the row, not its average."],
      ] },
      { q: "For three criteria the sheet finds $\\lambda_{\\max} = 3.12$. With a random index of 0.58, are the weight ratios consistent enough?", options: [
        ["No: $\\CI = 0.06$ and $\\CR = 0.103$, just above the limit of 0.1", true, "$\\CI = (3.12 - 3)/2 = 0.06$ and $\\CR = 0.06/0.58 = 0.103$. The cell would be red."],
        ["Yes: $\\CR = 0.06$", false, "$0.06$ is the consistency index. It still has to be divided by the random index."],
        ["Yes: $\\CR = 0.035$", false, "That multiplies $\\CI$ by 0.58 instead of dividing."],
        ["No: $\\CR = 1.04$", false, "That divides $\\lambda_{\\max}$ by 3. The index starts from the difference $\\lambda_{\\max} - n$."],
      ] },
    ],
    absolute: [
      { q: "The budget is $852\\unit{kg}\\ \\COeq$ per person per year and the reference country emits $11\\,312\\unit{kg}$ per person per year. Under grandfathering, what is the exceedance of the reference scenario itself?", options: [
        ["About $13.3$", true, "$11\\,312 / 852 = 13.3$: the reference gets the same share of the budget as it has of today's footprint, so it must shrink like the country as a whole."],
        ["About $0.075$", false, "That is the ratio upside down. An exceedance below 1 would mean the country already fits the budget."],
        ["About $10\\,460$", false, "That is the difference in kg, not a ratio."],
        ["Exactly $1$", false, "That would need a country that emits exactly its share of the planetary boundary."],
      ] },
      { q: "A service costs 40 kr per person per year in a country with a GDP of 400,000 kr per person per year. With a budget of $852\\unit{kg}\\ \\COeq$ per person per year, what boundary does economic allocation assign to it?", options: [
        ["$0.085\\unit{kg}\\ \\COeq$ per person per year", true, "The share of spending is $40/400\\,000 = 0.0001$, and $0.0001 \\times 852 = 0.0852$."],
        ["$34\\,080\\unit{kg}\\ \\COeq$ per person per year", false, "That multiplies the cost by the budget. The cost first has to be turned into a share of GDP."],
        ["$0.0001\\unit{kg}\\ \\COeq$ per person per year", false, "That is the share of spending, before it is applied to the budget."],
        ["$8.52\\unit{kg}\\ \\COeq$ per person per year", false, "That uses a share of 1%. $40/400\\,000$ is 0.01%."],
      ] },
      { q: "The sheet shows an exceedance of 0.6 for a system under one allocation rule. What does it mean?", options: [
        ["The system uses 60% of the boundary assigned to the FU, so it is absolutely sustainable under that rule", true, "Exceedance is impact divided by assigned boundary. At or below 1 the system fits inside its slice."],
        ["The system is 60% over its boundary", false, "That would be an exceedance of 1.6."],
        ["The system emits 60% of the national footprint", false, "The exceedance compares the system with the slice assigned to the functional unit, not with the whole country."],
        ["The system must still cut its emissions by a factor of 0.6", false, "A reduction is only required above 1. Below 1 there is room left."],
      ] },
    ],
  };

  QM.boot("tool-walkthrough", {
    "tool-map": labMap,
    "db-search": labDb,
    "selected-sheet": labSelected,
    "reference-flow-sheet": labRefFlow,
    "process-rows-sheet": labRows,
    "expand-sheet-lab": labExpand,
    "avoided-energy-sheet": labAvoided,
    "health-sheet": labHealth,
    "lcc-sheet": labLcc,
    "ahp-sheet": labAhp,
    "absolute-sheet": labAbs,
  }, QUIZ);
})();
