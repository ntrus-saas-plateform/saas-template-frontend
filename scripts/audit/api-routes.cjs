// Compare edgeApi calls (frontend) with NestJS routes (console backend).
const ts = require("typescript");
const fs = require("fs");
const path = require("path");
const FE = path.join(__dirname, "..", "..", "lib", "api", "edge.ts");
const BE = process.argv[2] || "E:/whatif/saas-templates-backend/src";

const norm = (p) => p.replace(/\/+$/, "").replace(/:[A-Za-z0-9_]+/g, ":p").replace(/\/+/g, "/");

// ---- frontend
const src = fs.readFileSync(FE, "utf8");
const sf = ts.createSourceFile(FE, src, ts.ScriptTarget.Latest, true);
const calls = [];
function tplToPath(node) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  if (ts.isTemplateExpression(node)) {
    let s = node.head.text;
    for (const span of node.templateSpans) {
      const e = span.expression.getText();
      // query helpers appended to the path are not path segments
      s += /query|Query|qs|params|search/i.test(e) && !/encodeURIComponent/.test(e) ? "?" : ":p";
      s += span.literal.text;
    }
    return s;
  }
  return null;
}
function methodOf(callNode) {
  const t = callNode.getText();
  const m = /method:\s*["'`](GET|POST|PUT|PATCH|DELETE)["'`]/.exec(t);
  return m ? m[1] : "GET";
}
function visit(node, owner) {
  if (ts.isPropertyAssignment(node) && node.parent && ts.isObjectLiteralExpression(node.parent) && owner === null) {
    // top-level edgeApi members only are tracked via name below
  }
  if (ts.isCallExpression(node) && node.arguments.length) {
    const p = tplToPath(node.arguments[0]);
    if (p && p.startsWith("/api/edge-backend/")) {
      let name = "?";
      for (let q = node.parent; q; q = q.parent) {
        if (ts.isPropertyAssignment(q) || ts.isMethodDeclaration(q)) { name = q.name.getText(); }
        if (ts.isVariableDeclaration(q) && q.name.getText() === "edgeApi") break;
      }
      const clean = p.slice("/api/edge-backend/".length).split("?")[0];
      calls.push({ name, method: methodOf(node), path: clean });
    }
  }
  ts.forEachChild(node, (c) => visit(c, owner));
}
visit(sf, null);

// ---- backend
const routes = new Set();
const routeList = [];
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.controller\.ts$/.test(e.name)) {
      const s = fs.readFileSync(p, "utf8");
      const f = ts.createSourceFile(p, s, ts.ScriptTarget.Latest, true);
      f.forEachChild(function cls(n) {
        if (ts.isClassDeclaration(n)) {
          const decs = ts.getDecorators?.(n) ?? [];
          const c = decs.map((d) => d.expression).find((x) => ts.isCallExpression(x) && x.expression.getText() === "Controller");
          if (!c) return;
          let bases = [""];
          const a = c.arguments[0];
          if (a && (ts.isStringLiteral(a) || ts.isNoSubstitutionTemplateLiteral(a))) bases = [a.text];
          else if (a && ts.isObjectLiteralExpression(a)) {
            const pp = a.properties.find((x) => x.name?.getText() === "path");
            if (pp && ts.isStringLiteral(pp.initializer)) bases = [pp.initializer.text];
          } else if (a && ts.isArrayLiteralExpression(a)) bases = a.elements.map((x) => x.text);
          for (const m of n.members) {
            for (const d of ts.getDecorators?.(m) ?? []) {
              const x = d.expression;
              if (!ts.isCallExpression(x)) continue;
              const verb = x.expression.getText();
              if (!/^(Get|Post|Put|Patch|Delete)$/.test(verb)) continue;
              const sub = x.arguments[0] && (ts.isStringLiteral(x.arguments[0]) || ts.isNoSubstitutionTemplateLiteral(x.arguments[0])) ? x.arguments[0].text : "";
              for (const b of bases) {
                const full = norm(`${b}/${sub}`.replace(/^\//, ""));
                routes.add(`${verb.toUpperCase()} ${full}`);
                routeList.push(`${verb.toUpperCase()} ${full}  (${path.basename(p)})`);
              }
            }
          }
        }
      });
    }
  }
}
walk(BE);

const missing = [];
for (const c of calls) {
  const key = `${c.method} ${norm("edge/" + c.path)}`;
  // a literal segment may match a :p route param
  const ok = routes.has(key) || [...routes].some((r) => {
    const [rv, rp] = r.split(" ");
    if (rv !== c.method) return false;
    const a = rp.split("/"), b = norm("edge/" + c.path).split("/");
    return a.length === b.length && a.every((s, i) => s === b[i] || s === ":p" || b[i] === ":p");
  });
  if (!ok) missing.push(`${key}   <- edgeApi.${c.name}`);
}
console.log("frontend calls:", calls.length, "backend routes:", routes.size, "unmatched:", missing.length);
console.log([...new Set(missing)].sort().join("\n"));
if (process.env.ROUTES) fs.writeFileSync(process.env.ROUTES, routeList.sort().join("\n"));
if (process.env.GETS) {
  const gets = [...new Set(calls.filter((c) => c.method === "GET" && !c.path.includes(":p")).map((c) => c.path))].sort();
  fs.writeFileSync(process.env.GETS, JSON.stringify(gets));
  console.log("param-less GETs:", gets.length);
}
