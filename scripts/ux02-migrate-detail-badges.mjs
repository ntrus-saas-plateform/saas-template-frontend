import fs from "node:fs";

const p = "components/edge/tenant-management/edge-tenant-detail-module.tsx";
let s = fs.readFileSync(p, "utf8");

s = s.replace(
  /import \{ Badge \} from "@\/components\/ui\/badge";\nimport \{ DomainStatusBadge \} from "@\/components\/edge\/tenant-management\/tenant-management-shared";\n/,
  'import { Badge } from "@/components/ui/badge";\n',
);

if (!s.includes("DomainStatusBadge")) {
  s = s.replace(
    /statusTone,\n\} from "\.\/tenant-management-shared";/,
    'statusTone,\n  DomainStatusBadge,\n} from "./tenant-management-shared";',
  );
}

// <Badge tone={statusTone(x)}>{x}</Badge> or {expr}
s = s.replace(
  /<Badge tone=\{statusTone\(([^)]+)\)\}>\{([^}]+)\}<\/Badge>/g,
  "<DomainStatusBadge status={$1} />",
);

// Multi-line: <Badge tone={statusTone(x)}>\n  {x}\n</Badge>
s = s.replace(
  /<Badge\s+tone=\{statusTone\(([^)]+)\)\}\s*>\s*\{([^}]+)\}\s*<\/Badge>/g,
  "<DomainStatusBadge status={$1} />",
);

fs.writeFileSync(p, s);
console.log("DomainStatusBadge count", (s.match(/DomainStatusBadge/g) || []).length);
console.log("remaining statusTone Badge", (s.match(/Badge tone=\{statusTone/g) || []).length);
