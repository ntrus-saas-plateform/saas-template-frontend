// Collect user-visible English strings in the Edge console (TS AST based).
const ts = require("typescript");
const fs = require("fs");
const path = require("path");

const ROOTS = process.argv.slice(2);
const SKIP_ATTR = new Set(["className","href","key","data-testid","id","type","variant","size","tone","role","name","value","htmlFor","src","rel","target","method","inputMode","autoComplete","as","side","align","aria-controls","aria-describedby","aria-labelledby","aria-current","aria-live","testId","section","status","permission","mode","step","min","max","pattern","defaultValue","form","lang","dir","sizes","fill","stroke","d","viewBox","xmlns","colorScheme","variantClass","permissions","requiredPermission","icon","kind","domainId","queryKey","sortBy","accept","encType","color","position","orientation","direction","layout","density","width","height","tabIndex","autoFocus","pathname","defaultSection","initialSection"]);
const SKIP_CALLEE = /^(fetch|edgeRequest|toQuery|cn|clsx|console\.\w+|require|import|URLSearchParams|searchParams\.get|params\.get|.*\.startsWith|.*\.endsWith|.*\.split|.*\.join|.*\.replace|.*\.match|.*\.test|.*\.setAttribute|.*\.getAttribute|.*\.querySelector(All)?|.*\.addEventListener|.*\.removeEventListener|localStorage\.\w+|sessionStorage\.\w+|.*\.toLocale\w+|Intl\.\w+|new Intl\.\w+|hasEdgePermission|hasAnyEdgePermission|useStudioSectionParam|.*\.has|.*\.get|.*\.set|.*\.delete|encodeURIComponent|redirect|router\.\w+|.*\.push|.*\.prefetch|.*\.invalidateQueries|.*\.padStart|.*\.padEnd|.*\.indexOf|.*\.includes|Number|parseInt|parseFloat|Symbol|.*\.createElement|.*\.toFixed|navPathname|navSection|.*\.toUpperCase|.*\.toLowerCase|BigInt)$/;

function looksVisible(s) {
  const t = s.trim();
  if (t.length < 2) return false;
  if (!/[a-z]/.test(t)) return false;              // enums, codes
  if (/^[\/?#.]/.test(t) || t.includes("://")) return false; // paths, urls
  if (/^[a-z0-9_.:-]+$/.test(t)) return false;      // identifiers, permissions, keys
  if (/^[a-z]+[A-Z][A-Za-z0-9]*$/.test(t)) return false; // camelCase
  if (/(^|\s)(px|py|p|m|mx|my|mt|mb|ml|mr|pt|pb|pl|pr|gap|text|bg|border|rounded|flex|grid|w|h|min-w|max-w|size|items|justify|space-[xy]|font|type|shadow|hover|focus|lg|md|sm|xl|col-span|inline|block|hidden|truncate|overflow)[-:]/.test(t)) return false; // tailwind
  if (t.includes("var(--")) return false;
  if (/^[\w-]+\/[\w\-/]+$/.test(t)) return false;   // mime / path-ish
  if (/^\{.*\}$/.test(t)) return false;
  if (/^[A-Z][a-zA-Z]+$/.test(t) && /[a-z][A-Z]/.test(t)) return false; // PascalCase identifiers
  return /\s/.test(t) || /^[A-Z]/.test(t) || /[…!?.]$/.test(t);
}

function calleeName(call) {
  const e = call.expression;
  return e.getText().replace(/\s+/g, "");
}

const out = new Map(); // text -> {count, files:Set, kinds:Set}
function add(text, file, kind) {
  const rec = out.get(text) ?? { count: 0, files: new Set(), kinds: new Set() };
  rec.count++; rec.files.add(file); rec.kinds.add(kind);
  out.set(text, rec);
}

function inType(node) {
  for (let p = node.parent; p; p = p.parent) {
    if (ts.isTypeNode(p) && !ts.isTypeQueryNode?.(p)) return true;
    if (ts.isStatement(p) || ts.isBlock(p)) return false;
  }
  return false;
}

function skipLiteral(node) {
  const p = node.parent;
  if (!p) return true;
  if (ts.isExpressionStatement(p)) return true;
  if (ts.isImportDeclaration(p) || ts.isExportDeclaration(p) || ts.isExternalModuleReference(p)) return true;
  if ((ts.isPropertyAssignment(p) || ts.isPropertySignature(p) || ts.isMethodDeclaration(p)) && p.name === node) return true;
  if (ts.isElementAccessExpression(p) && p.argumentExpression === node) return true;
  if (ts.isLiteralTypeNode(p) || inType(node)) return true;
  if (ts.isJsxAttribute(p)) return SKIP_ATTR.has(p.name.getText());
  if (ts.isJsxExpression(p) && p.parent && ts.isJsxAttribute(p.parent)) return SKIP_ATTR.has(p.parent.name.getText());
  if (ts.isCallExpression(p) || ts.isNewExpression(p)) {
    const name = ts.isCallExpression(p) ? calleeName(p) : "new " + p.expression.getText();
    if (SKIP_CALLEE.test(name) || /^(new )?(URL|URLSearchParams|RegExp|Date|Map|Set)$/.test(name)) return true;
    if (/^(useQuery|useMutation|useInfiniteQuery)$/.test(name)) return true;
  }
  if (ts.isPropertyAssignment(p) && /^(queryKey|className|href|id|key|testId|path|pathname|section|permission|status|type|variant|tone|method|code|slug|icon|value|kind|mode)$/.test(p.name.getText())) return true;
  if (ts.isCaseClause(p)) return true;
  if (ts.isBinaryExpression(p) && /^(===|!==|==|!=|in|instanceof)$/.test(p.operatorToken.getText())) return true;
  return false;
}

function visit(sf, file) {
  function walk(node) {
    if (ts.isJsxText(node)) {
      const t = node.getText().replace(/\s+/g, " ").trim();
      if (t && /[A-Za-z]{2}/.test(t)) add(t, file, "jsx");
    } else if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      if (!skipLiteral(node) && looksVisible(node.text)) add(node.text, file, "str");
    } else if (ts.isTemplateExpression(node)) {
      if (!skipLiteral(node)) {
        const parts = [node.head.text, ...node.templateSpans.map((s) => s.literal.text)];
        for (const part of parts) if (looksVisible(part) && /[A-Za-z]{3}/.test(part)) add(part, file, "tpl");
      }
      node.templateSpans.forEach((s) => walk(s.expression));
      return;
    }
    ts.forEachChild(node, walk);
  }
  walk(sf);
}

function files(dir) {
  const res = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) res.push(...files(p));
    else if (/\.(tsx?|)$/.test(e.name) && /\.tsx?$/.test(e.name) && !/\.(test|spec)\.tsx?$/.test(e.name)) res.push(p);
  }
  return res;
}

for (const root of ROOTS) {
  const list = fs.statSync(root).isDirectory() ? files(root) : [root];
  for (const f of list) {
    const src = fs.readFileSync(f, "utf8");
    const sf = ts.createSourceFile(f, src, ts.ScriptTarget.Latest, true, f.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    visit(sf, f.replace(/\\/g, "/"));
  }
}
const arr = [...out.entries()].map(([text, r]) => ({ text, count: r.count, kinds: [...r.kinds], files: [...r.files].slice(0, 3) }));
arr.sort((a, b) => b.count - a.count);
fs.writeFileSync(process.env.OUT || "strings.json", JSON.stringify(arr, null, 1));
console.log("unique", arr.length, "occurrences", arr.reduce((s, a) => s + a.count, 0));
