// Apply French translations (scripts/i18n/fr/*.txt) to the Edge console sources and tests.
const ts = require("typescript");
const fs = require("fs");
const path = require("path");
const ex = require("./extract-rules.cjs");

const src = JSON.parse(fs.readFileSync(path.join(__dirname, "source.json"), "utf8"));
const dict = new Map(); // trimmed english -> french
for (const f of fs.readdirSync(path.join(__dirname, "fr"))) {
  for (const line of fs.readFileSync(path.join(__dirname, "fr", f), "utf8").split(/\r?\n/)) {
    const i = line.indexOf("|");
    if (i < 1) continue;
    const id = line.slice(0, i).trim(), fr = line.slice(i + 1).trim();
    if (!(id in src) || !fr) continue;
    const en = src[id].replace(/\s+/g, " ").trim();
    if (en && en !== fr) dict.set(en, fr);
  }
}
const lower = new Map([...dict].map(([k, v]) => [k.toLowerCase(), v]));

function swapCore(text, fr) { // keep leading/trailing whitespace
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(text);
  return m[1] + fr + m[3];
}
function quote(s, q) {
  return q + s.replace(/\\/g, "\\\\").replace(new RegExp(q, "g"), "\\" + q).replace(/\n/g, "\\n") + q;
}
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&");

let stats = { files: 0, edits: 0 };
function processFile(file, isTest) {
  const text = fs.readFileSync(file, "utf8");
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const edits = [];
  const look = (s) => dict.get(s.replace(/\s+/g, " ").trim());
  function walk(node) {
    if (ts.isJsxText(node)) {
      const raw = node.getText();
      const fr = look(raw);
      if (fr && !/[{}<>]/.test(fr)) {
        const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(raw);
        edits.push([node.getStart() + m[1].length, node.getStart() + m[1].length + m[2].length, fr]);
      }
    } else if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      if (isTest || !ex.skipLiteral(node)) {
        const fr = look(node.text);
        if (fr && node.text.trim() && ex.looksVisible(node.text)) {
          const q = node.getText()[0];
          edits.push([node.getStart(), node.getEnd(), q === "`" ? "`" + swapCore(node.text, fr).replace(/[`\\]|\$\{/g, (c) => "\\" + c) + "`" : quote(swapCore(node.text, fr), q)]);
        }
      }
    } else if (ts.isTemplateExpression(node)) {
      if (isTest || !ex.skipLiteral(node)) {
        const parts = [node.head, ...node.templateSpans.map((s) => s.literal)];
        for (const p of parts) {
          const fr = look(p.text);
          if (!fr || !p.text.trim() || !ex.looksVisible(p.text)) continue;
          const full = p.getText(); // includes ` } ${
          const startOff = full.startsWith("`") || full.startsWith("}") ? 1 : 0;
          const endOff = full.endsWith("${") ? 2 : full.endsWith("`") ? 1 : 0;
          const rawInner = full.slice(startOff, full.length - endOff);
          if (rawInner !== p.text) continue; // escapes: skip
          edits.push([p.getStart() + startOff, p.getEnd() - endOff, swapCore(p.text, fr).replace(/[`\\]|\$\{/g, (c) => "\\" + c)]);
        }
      }
      node.templateSpans.forEach((s) => walk(s.expression));
      return;
    } else if (isTest && node.kind === ts.SyntaxKind.RegularExpressionLiteral) {
      const lit = node.getText();
      const m = /^\/(.*)\/([a-z]*)$/.exec(lit);
      if (m && !/[\\\[\]()|*+?^$]/.test(m[1].replace(/\\\//g, ""))) {
        const plain = m[1].replace(/\\\//g, "/");
        const fr = (m[2].includes("i") ? lower.get(plain.toLowerCase()) : dict.get(plain)) ?? lower.get(plain.toLowerCase());
        if (fr) edits.push([node.getStart(), node.getEnd(), "/" + escRe(fr) + "/" + (m[2].includes("i") ? m[2] : m[2] + "i")]);
      }
    }
    ts.forEachChild(node, walk);
  }
  walk(sf);
  if (!edits.length) return;
  edits.sort((a, b) => b[0] - a[0]);
  let out = text;
  let last = Infinity;
  for (const [s, e, r] of edits) { if (e > last) continue; out = out.slice(0, s) + r + out.slice(e); last = s; }
  fs.writeFileSync(file, out);
  stats.files++; stats.edits += edits.length;
}
function files(dir) {
  const res = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== "node_modules") res.push(...files(p)); }
    else if (/\.tsx?$/.test(e.name)) res.push(p);
  }
  return res;
}
for (const root of process.argv.slice(2)) {
  const list = fs.statSync(root).isDirectory() ? files(root) : [root];
  for (const f of list) processFile(f, /\.(test|spec)\.tsx?$/.test(f) || /[\\/]test[\\/]/.test(f));
}
console.log("dict", dict.size, stats);
