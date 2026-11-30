# -*- coding: utf-8 -*-
from pathlib import Path

ROOT = Path(r"E:\whatif\saas-template-frontend")

nav = ROOT / "lib" / "edge" / "nav-registry.ts"
text = nav.read_text(encoding="utf-8")
old_import = "  FileSearch,\n  Gauge,\n  Handshake,"
new_import = "  FileSearch,\n  Gauge,\n  Globe,\n  Handshake,"
if "Globe," not in text:
    if old_import not in text:
        raise SystemExit("import block not found")
    text = text.replace(old_import, new_import, 1)

nav_item = (
    '      {\n'
    '        id: "site",\n'
    '        href: "/edge/site",\n'
    '        label: "Site",\n'
    '        icon: Globe,\n'
    '        group: "Commercial Ecosystem",\n'
    '        scope: "global",\n'
    '        command: true,\n'
    '        keywords: "cms corporate website pages nav content publish",\n'
    '        description: "Corporate site CMS (adge-site) - not Marketing GTM",\n'
    '        requiredAnyPermissions: [\n'
    '          "platform:site:read",\n'
    '          "platform:site:manage",\n'
    '          "platform:site:publish",\n'
    '        ],\n'
    '      },\n'
)
marker = (
    '      {\n'
    '        id: "sales",\n'
    '        href: "/edge/sales",\n'
    '        label: "Sales",\n'
    '        icon: Handshake,'
)
if 'id: "site"' not in text:
    sales_idx = text.find(marker)
    m = text.find('id: "marketing"')
    if sales_idx < 0 or m < 0 or sales_idx < m:
        raise SystemExit("sales/marketing markers not found")
    text = text[:sales_idx] + nav_item + text[sales_idx:]
nav.write_text(text, encoding="utf-8")
print("nav-registry ok")

crumbs = ROOT / "lib" / "edge" / "route-crumbs.ts"
ct = crumbs.read_text(encoding="utf-8")
old = '  marketing: "Marketing",\n  sales: "Sales",'
new = '  marketing: "Marketing",\n  site: "Site",\n  sales: "Sales",'
if 'site: "Site"' not in ct:
    if old not in ct:
        raise SystemExit("crumbs marker not found")
    crumbs.write_text(ct.replace(old, new, 1), encoding="utf-8")
print("route-crumbs ok")
