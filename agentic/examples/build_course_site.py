#!/usr/bin/env python3
"""
Course-site generator: learn/<slug>/ -> one self-contained HTML file.

Reads a folder produced by the three-agent learning pipeline
(06-learning-content-agents.md) and emits a single-file, self-hosted course site:

    python3 build_course_site.py ../../learn/apache-kafka
    python3 build_course_site.py ../../learn/apache-kafka -o site.html
    python3 build_course_site.py ../../learn --all -o .site/   # every slug, one index

Rules (same as the pipeline's diagrams):
  * one file, inline CSS + JS, no CDN, no fonts, no network requests, no build step;
  * opens by double-click, works from file:// and from any static host;
  * a complete Markdown rendering (headings, tables, code, lists, blockquotes,
    <details> toggles, inline code/bold/links, [S#] citation chips);
  * no <script> is ever injected from the source folder (snippets are escaped);
  * diagram pages from diagrams/*.html are inlined as <iframe srcdoc> - animation and
    the prefers-reduced-motion fallback come along with the page itself;
  * the same pass writes the repo's static previews: each diagram page is exported to a
    standalone diagrams/*.svg (GitHub renders SVG, shows .html as source and does not
    render .mmd), collected into diagrams/README.md, plus a course-root README.md.

Exit status: 0 built, 1 nothing to build / bad input (prints why).
"""

import argparse
import html
import json
import re
import sys
from datetime import datetime
from pathlib import Path
from typing import Dict, List, Optional, Tuple

PROJECT_NAME = "Learning library"

# --------------------------------------------------------------------------
# Minimal Markdown -> HTML (no third-party deps)
# --------------------------------------------------------------------------

RE_INLINE_CODE = re.compile(r"`([^`]+)`")
RE_BOLD = re.compile(r"\*\*(.+?)\*\*")
RE_ITALIC = re.compile(r"(?<![\*\w])\*([^*\n]+?)\*(?!\*)")
RE_LINK = re.compile(r"\[([^\]]+)\]\(([^)\s]+)\)")
RE_CITE = re.compile(r"\[(S\d+)\]")
RE_HEADING = re.compile(r"^(#{1,6})\s+(.*)$")
RE_HR = re.compile(r"^\s*([-*_])(\s*\1){2,}\s*$")
RE_UL = re.compile(r"^(\s*)[-*+]\s+(.*)$")
RE_OL = re.compile(r"^(\s*)(\d+)[.)]\s+(.*)$")
RE_QUOTE = re.compile(r"^>\s?(.*)$")
RE_TABLE_SEP = re.compile(r"^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$")


def slugify(text: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return s or "section"


# course pages link to sibling .md files; in a single-file site those become in-page views
PAGE_ANCHORS = {
    "index": "overview", "learning-path": "path", "focus": "focus",
    "interview": "interview", "sources": "sources", "review": "review",
    "changelog": "changelog", "glossary": "glossary", "brief": "brief",
}
RE_SCHEME = re.compile(r"^[a-z][a-z0-9+.-]*:", re.I)


def internal_anchor(href: str) -> str:
    if RE_SCHEME.match(href) or href.startswith("#"):
        return href
    if href.lower().endswith(".md"):
        stem = Path(href).stem.lower()
        return "#" + PAGE_ANCHORS.get(stem, "doc-" + slugify(Path(href).stem))
    return href


def inline(text: str, sources: Dict[str, Tuple[str, str]], current_page: str) -> str:
    """Inline Markdown. Text is escaped first; only generated HTML is added after."""
    codes: List[str] = []

    def stash(m: "re.Match[str]") -> str:
        codes.append(f"<code>{html.escape(m.group(1))}</code>")
        return f"\x00{len(codes) - 1}\x00"

    out = RE_INLINE_CODE.sub(stash, text)
    out = html.escape(out, quote=False)
    def _link(m: "re.Match[str]") -> str:
        target = internal_anchor(m.group(2))
        attrs = ('target="_blank" rel="noopener noreferrer" '
                 if RE_SCHEME.match(target) else "")
        return f'<a href="{html.escape(target, quote=True)}" {attrs}>{m.group(1)}</a>'

    out = RE_LINK.sub(_link, out)
    out = RE_BOLD.sub(r"<strong>\1</strong>", out)
    out = RE_ITALIC.sub(r"<em>\1</em>", out)
    out = RE_CITE.sub(
        lambda m: (f'<a class="cite" href="#src-{m.group(1)}" '
                   f'title="{html.escape(sources.get(m.group(1), ("unresolved", ""))[0])}'
                   f' \u2014 source">{m.group(1)}</a>'), out)
    out = re.sub(r"\x00(\d+)\x00", lambda m: codes[int(m.group(1))], out)
    return out


def _table_cells(line: str) -> List[str]:
    row = line.strip()
    if row.startswith("|"):
        row = row[1:]
    if row.endswith("|"):
        row = row[:-1]
    return [c.strip() for c in row.split("|")]


def md_to_html(md: str, sources: Dict[str, Tuple[str, str]],
               current_page: str, heading_ids: Dict[str, str]) -> str:
    """Render Markdown. Fenced code is escaped and never executed."""
    lines = md.replace("\r\n", "\n").split("\n")
    out: List[str] = []
    i = 0
    list_stack: List[str] = []  # "ul" | "ol"

    def close_lists() -> None:
        while list_stack:
            out.append(f"</{list_stack.pop()}>")

    while i < len(lines):
        line = lines[i]
        stripped = line.strip()

        if stripped.startswith("```"):
            close_lists()
            lang = stripped[3:].strip()
            i += 1
            buf: List[str] = []
            while i < len(lines) and not lines[i].strip().startswith("```"):
                buf.append(lines[i])
                i += 1
            i += 1
            cls = f' class="lang-{html.escape(lang)}"' if lang else ""
            out.append(f"<pre><code{cls}>{html.escape(chr(10).join(buf))}</code></pre>")
            continue

        if not stripped:
            close_lists()
            i += 1
            continue

        # raw HTML blocks that authors use deliberately (quiz answers, callouts).
        # Copied verbatim so <details> and off-site <iframe> embeds keep working;
        # the source folder is authored by the agent and reviewed by a human (G4).
        if re.match(r"^<details\b", stripped, re.I):
            close_lists()
            buf: List[str] = []
            if re.search(r"</details>", stripped, re.I):  # one-line block
                buf.append(lines[i])
                i += 1
            else:
                while i < len(lines):
                    buf.append(lines[i])
                    done = re.search(r"</details>", lines[i], re.I)
                    i += 1
                    if done:
                        break
            block = "\n".join(buf)
            # raw HTML passthrough: still resolve citations and inline code inside it
            block = re.sub(r"`([^`]+)`",
                           lambda m: f"<code>{html.escape(m.group(1))}</code>", block)
            block = re.sub(
                r"\[S(\d+)\]",
                lambda m: f'<a class="cite" href="#src-S{m.group(1)}">S{m.group(1)}</a>',
                block)
            out.append(block)
            continue

        if re.match(r"^<(iframe|svg|video|audio|figure)\b", stripped, re.I):
            close_lists()
            buf = []
            while i < len(lines) and lines[i].strip():
                buf.append(lines[i])
                i += 1
            out.append("\n".join(buf))
            continue

        if RE_HR.match(line):
            close_lists()
            out.append("<hr>")
            i += 1
            continue

        m = RE_HEADING.match(line)
        if m:
            close_lists()
            level = len(m.group(1))
            title = m.group(2).strip()
            # ids are globally unique in the single-file site, because nav links
            # and the URL hash both address them across pages
            base = slugify(RE_BOLD.sub(r"\1", RE_CITE.sub(r"\1", title)))
            anchor = base
            n = 2
            while anchor in seen_anchors:
                anchor = f"{base}-{n}"
                n += 1
            heading_ids[base] = anchor
            seen_anchors.add(anchor)
            out.append(f'<h{level} id="{anchor}">{inline(title, sources, current_page)}'
                       f'<a class="anchor" href="#{anchor}" aria-label="link to section">#</a>'
                       f"</h{level}>")
            i += 1
            continue

        # table: header row + separator row
        if "|" in line and i + 1 < len(lines) and RE_TABLE_SEP.match(lines[i + 1]):
            close_lists()
            header = _table_cells(line)
            i += 2
            rows: List[List[str]] = []
            while i < len(lines) and "|" in lines[i] and lines[i].strip():
                rows.append(_table_cells(lines[i]))
                i += 1
            out.append('<div class="table-wrap"><table><thead><tr>' +
                       "".join(f"<th>{inline(c, sources, current_page)}</th>"
                               for c in header) +
                       "</tr></thead><tbody>")
            for r in rows:
                cells = (r + [""] * len(header))[:len(header)]
                out.append("<tr>" + "".join(
                    f"<td>{inline(c, sources, current_page)}</td>" for c in cells) +
                    "</tr>")
            out.append("</tbody></table></div>")
            continue

        m = RE_QUOTE.match(line)
        if m:
            close_lists()
            buf = []
            while i < len(lines):
                q = RE_QUOTE.match(lines[i])
                if not q:
                    break
                buf.append(q.group(1))
                i += 1
            body = md_to_html("\n".join(buf), sources, current_page, heading_ids)
            out.append(f"<blockquote>{body}</blockquote>")
            continue

        m = RE_OL.match(line)
        if m:
            if list_stack and list_stack[-1] != "ol":
                close_lists()
            if not list_stack:
                list_stack.append("ol")
                out.append("<ol>")
            out.append(f"<li>{inline(m.group(3), sources, current_page)}</li>")
            i += 1
            continue

        m = RE_UL.match(line)
        if m:
            if list_stack and list_stack[-1] != "ul":
                close_lists()
            if not list_stack:
                list_stack.append("ul")
                out.append("<ul>")
            item = m.group(2)
            cls = ' class="task"' if re.match(r"^\[[ xX]\]\s", item) else ""
            box = ""
            tm = re.match(r"^\[([ xX])\]\s+(.*)$", item)
            if tm:
                box = ('<span class="check on">\u2713</span>' if tm.group(1).lower() == "x"
                       else '<span class="check">\u2610</span>')
                item = tm.group(2)
            out.append(f"<li{cls}>{box}{inline(item, sources, current_page)}</li>")
            i += 1
            continue

        # paragraph: join consecutive non-block lines
        close_lists()
        buf = [stripped]
        i += 1
        while i < len(lines):
            nxt = lines[i]
            ns = nxt.strip()
            if (not ns or ns.startswith(("#", "```", ">")) or RE_HR.match(nxt)
                    or RE_UL.match(nxt) or RE_OL.match(nxt)
                    or ("|" in nxt and i + 1 < len(lines) and RE_TABLE_SEP.match(lines[i + 1]))
                    or RE_UL.match(nxt) or RE_OL.match(nxt)
                    or re.match(r"^(<details|</details|<summary|</summary|</?div|<p|</p|<br)", ns)):
                break
            buf.append(ns)
            i += 1
        out.append(f"<p>{inline(' '.join(buf), sources, current_page)}</p>")

    close_lists()
    return "\n".join(out)


seen_anchors: set = set()


# --------------------------------------------------------------------------
# Reading the produced folder
# --------------------------------------------------------------------------

def read(path: Path) -> str:
    return path.read_text(encoding="utf-8", errors="replace") if path.is_file() else ""


def parse_sources(root: Path) -> Tuple[str, str, Dict[str, Tuple[str, str, str]]]:
    """Return (version, retrieved, {S1: (title, url, tier)})."""
    text = read(root / "SOURCES.md")
    version = ""
    vm = re.search(r"[Vv]ersion[^:\n]*:\s*([^|\n]+)", text)
    if vm:
        version = vm.group(1).split(",")[0].strip()
    retrieved = ""
    rm = re.search(r"Retrieved[^:]*:\s*([0-9]{4}-[0-9]{2}-[0-9]{2})", text)
    if rm:
        retrieved = rm.group(1)
    sources: Dict[str, Tuple[str, str, str]] = {}
    for line in text.splitlines():
        cells = _table_cells(line) if line.strip().startswith("|") else []
        if len(cells) >= 4 and re.fullmatch(r"S\d+", cells[0]):
            tier = re.match(r"\d", cells[3])
            sources[cells[0]] = (cells[1] or cells[0], cells[2], tier.group(0) if tier else "6")
    return version, retrieved, sources


def split_meta(line: str) -> List[str]:
    return [p.strip() for p in line.strip().strip("()").split(",") if p.strip()]


def _first_h1(md: str) -> str:
    m = re.search(r"^#\s+(.+)$", md, re.M)
    if not m:
        return ""
    return re.sub(r"\*\*|`|\[S\d+\]", "", m.group(1)).strip()


def read_modules(root: Path) -> List[Dict[str, str]]:
    """Modules from LEARNING-PATH.md plus their docs page (if generated)."""
    path = read(root / "LEARNING-PATH.md")
    docs = root / "docs"
    pages = sorted(docs.glob("[0-9][0-9]-*.md")) if docs.is_dir() else []
    modules: List[Dict[str, str]] = []
    for idx, m in enumerate(re.finditer(
            r"^#{2,4}\s+Module\s+(\d+)\s*[-\u2013\u2014]\s*(.+?)\s*(?:\(([^)]*)\))?\s*$",
            path, re.M | re.I)):
        meta = split_meta(m.group(3) or "")
        level = next((x for x in meta if re.search(r"\bL[0-4]\b", x, re.I)), "")
        time = next((x for x in meta if "~" in x or ("h" in x.lower() and "L" not in x)), "")
        page = pages[idx].name if idx < len(pages) else ""
        # the docs page's own H1 is the better label when the path says "Module 1" only
        doc_title = _first_h1(read(pages[idx])) if page else ""
        # headings may carry citation markers ([S1]) for the reader of the path document;
        # a navigation label should not
        title = re.sub(r"\s*\[S\d+\]", "", m.group(2)).strip()
        if doc_title and GENERIC_TITLE.match(title):
            title = re.sub(r"^Module\s+\d+\s*[-–—]?\s*", "", doc_title, flags=re.I)
        modules.append({"n": m.group(1), "title": title or f"Module {m.group(1)}",
                        "level": level, "time": time, "page": page})
    return modules


GENERIC_TITLE = re.compile(r"^(page|index|module|chapter|section|untitled|doc|diagram)s?$", re.I)


def clean_title(name: str) -> str:
    """02-request-lifecycle -> 'Request lifecycle' (only the first word is capitalised;
    .title() would also upper-case the second half of hyphenated words)."""
    words = re.sub(r"^[0-9]+[-_]", "", name).replace("-", " ").replace("_", " ").split()
    if not words:
        return name
    return " ".join([words[0][:1].upper() + words[0][1:]] + [w for w in words[1:]])


def gather(root: Path) -> Dict[str, object]:
    version, retrieved, sources = parse_sources(root)
    docs = root / "docs"
    modules = read_modules(root)
    doc_titles = {m["page"]: m["title"] for m in modules if m["page"]}
    pages: List[Dict[str, str]] = []
    for p in sorted(docs.glob("*.md")) if docs.is_dir() else []:
        if p.name in ("index.md", "glossary.md"):
            continue
        md = read(p)
        h1 = _first_h1(md)
        if h1 and not GENERIC_TITLE.match(h1):
            title = re.sub(r"^Module\s+\d+\s*[-–—]?\s*", "", h1, flags=re.I)
        else:
            title = doc_titles.get(p.name) or clean_title(p.stem)
        pages.append({"title": title, "filename": p.name,
                      "html": md_to_html(md, sources, p.name, {})})
    diagrams: List[Dict[str, str]] = []
    ddir = root / "diagrams"
    for d in sorted(ddir.glob("*.html")) if ddir.is_dir() else []:
        title = clean_title(d.stem)
        inner = read(d)
        t = re.search(r"<title>(.*?)</title>", inner, re.S | re.I)
        if t and len(t.group(1).strip()) > 2 and not GENERIC_TITLE.match(t.group(1).strip()):
            title = t.group(1).strip()
        size = len(inner.encode("utf-8"))
        # anchor from the file name: stable across title edits, unique per diagram
        anchor = "diagram-" + slugify(d.stem)
        if size < 400_000:
            body = inner.replace("&", "&amp;").replace('"', "&quot;")
            diagrams.append({"title": title, "anchor": anchor, "srcdoc": True,
                             "body": body, "size": str(size)})
        else:
            diagrams.append({"title": title, "anchor": anchor, "srcdoc": False,
                             "body": d.as_posix(), "size": str(size)})
    return {
        # Path('.').name is empty: resolve so a course can be built from inside its folder
        "slug": (root.resolve().name or "course"),
        "version": version, "retrieved": retrieved,
        "sources": sources, "modules": modules, "pages": pages,
        "diagrams": diagrams,
        "index": md_to_html(read(docs / "index.md"), sources, "index.md", {}),
        "glossary": md_to_html(read(docs / "glossary.md"), sources, "glossary.md", {}),
        "path": md_to_html(read(root / "LEARNING-PATH.md"), sources, "path.md", {}),
        "focus": md_to_html(read(root / "FOCUS.md"), sources, "focus.md", {}),
        "interview": md_to_html(read(root / "INTERVIEW.md"), sources, "interview.md", {}),
        "brief": md_to_html(read(root / "BRIEF.md"), sources, "brief.md", {}),
        "review": md_to_html(read(root / "REVIEW.md"), sources, "review.md", {}),
        "changelog": md_to_html(read(root / "CHANGELOG.md"), sources, "changlog.md", {}),
    }


# --------------------------------------------------------------------------
# Rendering the site
# --------------------------------------------------------------------------

CSS = """
:root{--bg:#ffffff;--bg2:#f6f8fb;--ink:#0f172a;--muted:#5b6779;--line:#e3e8ef;
--accent:#2563eb;--accent2:#0f766e;--warn:#b45309;--danger:#b91c1c;--radius:10px}
@media (prefers-color-scheme:dark){:root{--bg:#0b1220;--bg2:#111a2b;--ink:#e6edf7;
--muted:#93a0b4;--line:#22304a;--accent:#7aa2ff;--accent2:#5eead4}}
*{box-sizing:border-box}
html{scroll-behavior:smooth;scroll-padding-top:76px}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
body{margin:0;font:16px/1.65 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
color:var(--ink);background:var(--bg)}
a{color:var(--accent);text-decoration:none}
a:hover{text-decoration:underline}
.layout{display:grid;grid-template-columns:280px minmax(0,1fr);min-height:100vh}
nav{position:sticky;top:0;height:100vh;overflow:auto;background:var(--bg2);
border-right:1px solid var(--line);padding:18px 14px 40px}
nav .brand{font-weight:700;font-size:15px;margin:0 0 2px}
nav .ver{color:var(--muted);font-size:12px;margin:0 0 14px}
nav .group{color:var(--muted);font-size:11px;letter-spacing:.08em;text-transform:uppercase;
margin:18px 0 6px;padding:0 8px}
nav a.navlink{display:block;padding:6px 8px;border-radius:6px;color:var(--ink);font-size:14px}
nav a.navlink:hover{background:var(--bg);text-decoration:none}
nav a.navlink.active{background:var(--accent);color:#fff}
nav a.navlink .badge{float:right;color:var(--muted);font-size:11px}
nav a.navlink.active .badge{color:#dbeafe}
.menu-btn{display:none}
.scrim{display:none;position:fixed;inset:0;background:#00000055;z-index:15;border:0;
padding:0;margin:0;cursor:pointer}
.scrim.on{display:block}
main{padding:32px 40px 80vh;max-width:980px;width:100%}
.top{display:flex;gap:10px;align-items:center;justify-content:space-between;
flex-wrap:wrap;margin-bottom:14px;position:sticky;top:0;z-index:8;background:var(--bg);
padding:10px 0 8px;border-bottom:1px solid var(--line)}
.search{flex:1;min-width:220px;display:flex;gap:8px}
.search input{flex:1;padding:9px 12px;border:1px solid var(--line);border-radius:8px;
background:var(--bg);color:var(--ink);font:inherit}
.search input:focus{outline:2px solid var(--accent);outline-offset:1px}
button.ghost{padding:8px 12px;border:1px solid var(--line);background:var(--bg);
color:var(--ink);border-radius:8px;font:inherit;cursor:pointer}
section.view{display:none}
section.view.active{display:block;animation:fade .18s ease-out}
@keyframes fade{from{opacity:.4;transform:translateY(3px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){section.view.active{animation:none}}
h1{font-size:1.9rem;line-height:1.2;margin:.2em 0 .5em}
h2{font-size:1.35rem;margin:1.8em 0 .5em;padding-top:.3em;border-top:1px solid var(--line)}
h3{font-size:1.12rem;margin:1.5em 0 .4em}
h4{font-size:1rem;margin:1.2em 0 .3em}
h1 a.anchor,h2 a.anchor,h3 a.anchor,h4 a.anchor{opacity:0;margin-left:.4em;color:var(--muted);
font-weight:400;font-size:.8em}
h1:hover a.anchor,h2:hover a.anchor,h3:hover a.anchor,h4:hover a.anchor{opacity:1}
p{margin:.6em 0}
ul,ol{margin:.5em 0;padding-left:1.4em}
li{margin:.25em 0}
li.task{list-style:none;margin-left:-1.1em}
li.task .check{display:inline-block;width:1.2em;color:var(--muted)}
li.task .check.on{color:var(--accent2)}
code{font:13.5px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
background:var(--bg2);border:1px solid var(--line);border-radius:5px;padding:.08em .35em}
pre{background:var(--bg2);border:1px solid var(--line);border-radius:var(--radius);
padding:14px 16px;overflow:auto;margin:.9em 0}
pre code{background:none;border:0;padding:0;font-size:13.5px}
.table-wrap{overflow:auto;margin:.9em 0;border:1px solid var(--line);border-radius:var(--radius)}
table{border-collapse:collapse;width:100%;font-size:14.5px}
th,td{text-align:left;padding:9px 12px;border-bottom:1px solid var(--line);vertical-align:top}
th{background:var(--bg2);font-weight:600;white-space:nowrap}
tr:last-child td{border-bottom:0}
blockquote{margin:.9em 0;padding:10px 16px;border-left:4px solid var(--warn);
background:var(--bg2);border-radius:0 var(--radius) var(--radius) 0;color:var(--ink)}
blockquote p{margin:.3em 0}
details{border:1px solid var(--line);border-radius:var(--radius);padding:10px 14px;
margin:.8em 0;background:var(--bg2)}
summary{cursor:pointer;font-weight:600}
a.cite{display:inline-block;font-size:11px;font-weight:600;padding:0 .35em;margin:0 .1em;
border-radius:4px;border:1px solid var(--line);background:var(--bg2);color:var(--accent2);
vertical-align:middle;line-height:1.5}
a.cite:hover{text-decoration:none;border-color:var(--accent2)}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px;margin:1em 0}
.card{border:1px solid var(--line);border-radius:var(--radius);padding:14px 16px;
background:var(--bg2);cursor:pointer;transition:border-color .15s,transform .15s}
.card:hover{border-color:var(--accent);transform:translateY(-1px)}
@media (prefers-reduced-motion:reduce){.card:hover{transform:none}}
.card h3{margin:.1em 0 .3em;font-size:1rem}
.card p{margin:0;color:var(--muted);font-size:13.5px}
.pill{display:inline-block;font-size:11.5px;padding:1px 8px;border-radius:999px;
border:1px solid var(--line);color:var(--muted);background:var(--bg);margin-right:6px}
.pill.l0{color:#0f766e;border-color:#0f766e55}.pill.l1{color:#1d4ed8;border-color:#1d4ed855}
.pill.l2{color:#7c3aed;border-color:#7c3aed55}.pill.l3{color:#b45309;border-color:#b4530955}
.pill.l4{color:#be123c;border-color:#be123c55}
.meta{color:var(--muted);font-size:13.5px;margin:.2em 0 1.2em}
.frame{width:100%;border:1px solid var(--line);border-radius:var(--radius);
background:#fff;min-height:420px}
iframe.diagram{width:100%;height:460px;border:0;display:block;background:#fff}
.hit{border-left:3px solid var(--line);padding:8px 12px;margin:.5em 0;cursor:pointer;
background:var(--bg2);border-radius:0 8px 8px 0}
.hit:hover{border-left-color:var(--accent)}
.hit strong{display:block;font-size:13px;color:var(--muted);font-weight:600}
.hit span{font-size:14px}
.empty{color:var(--muted);font-style:italic}
.sourcelist li{margin:.4em 0;word-break:break-word}
.tier{font-size:11px;color:var(--muted);margin-left:.4em}
.toc{border:1px solid var(--line);border-radius:var(--radius);padding:12px 16px;
background:var(--bg2);margin:1em 0}
.toc ul{margin:.2em 0;padding-left:1.1em}
.progress{height:6px;background:var(--line);border-radius:99px;overflow:hidden;margin:.6em 0 1.2em}
.progress>div{height:100%;background:var(--accent2);width:0;transition:width .3s}
footer{color:var(--muted);font-size:12.5px;border-top:1px solid var(--line);
margin-top:3em;padding-top:1em}
@media (max-width:900px){
 .layout{grid-template-columns:1fr}
 main{padding:22px 18px 60vh}
 .menu-btn{display:inline-flex;align-items:center;gap:6px}
 nav{position:fixed;top:0;left:0;bottom:0;width:min(86vw,320px);height:100vh;z-index:20;
  border-right:1px solid var(--line);transform:translateX(-101%);
  transition:transform .2s ease-out}
 nav.open{transform:none}
 @media (prefers-reduced-motion:reduce){nav{transition:none}}
}
@media print{
 nav,.search,footer{display:none}
 section.view{display:block!important;break-before:page}
 a.cite{border:0}
 iframe.diagram{display:none}
}
"""

JS = r"""
(function(){
  var baseTitle = document.title;
  var pages = [];
  document.querySelectorAll('section.view').forEach(function(s){
    pages.push({id:s.id, title:s.getAttribute('data-title')||s.id,
                text:(s.getAttribute('data-text')||'').toLowerCase()});
  });
  var links = Array.prototype.slice.call(document.querySelectorAll('a.navlink'));
  function show(id, push){
    var found = document.getElementById(id) ? id : 'overview';
    document.querySelectorAll('section.view').forEach(function(s){
      s.classList.toggle('active', s.id === found);
    });
    links.forEach(function(a){
      var on = a.getAttribute('href') === '#' + found;
      a.classList.toggle('active', on);
      if(on && a.getAttribute('aria-current') !== 'page'){a.setAttribute('aria-current','page');}
      if(!on){a.removeAttribute('aria-current');}
    });
    if(push !== false && location.hash !== '#' + found){
      history.pushState({view:found}, '', '#' + found);
    }
    window.scrollTo(0, 0);  // instant: a native hash jump must not leave the page scrolled
    var sec = document.getElementById(found);
    var t = sec && sec.getAttribute('data-title');
    if(t){ document.title = t + ' \u00b7 ' + baseTitle; }
    updateProgress();
  }
  function current(){ return (location.hash||'').replace('#','') || 'overview'; }
  window.addEventListener('hashchange', function(){ show(current(), false); });

  var input = document.getElementById('q');
  var hits = document.getElementById('hits');
  if(input && hits){
    input.addEventListener('input', function(){
      var q = input.value.trim().toLowerCase();
      hits.innerHTML = '';
      if(q.length < 2){ return; }
      var shown = 0;
      pages.forEach(function(p){
        var t = p.text, i = t.indexOf(q);
        if(i < 0){ return; }
        shown++;
        var start = Math.max(0, i - 70);
        var el = document.createElement('div');
        el.className = 'hit';
        el.setAttribute('tabindex','0');
        var k = document.createElement('strong');
        k.textContent = p.title;
        var s = document.createElement('span');
        var pre = document.createElement('span');
        var hi = document.createElement('mark');
        var post = document.createElement('span');
        pre.textContent = (start > 0 ? '\u2026' : '') + p.text.slice(start, i);
        hi.textContent = p.text.slice(i, i + q.length);
        post.textContent = p.text.slice(i + q.length, i + q.length + 90) + '\u2026';
        s.appendChild(pre); s.appendChild(hi); s.appendChild(post);
        el.appendChild(k); el.appendChild(s);
        el.addEventListener('click', function(){ show(p.id); });
        el.addEventListener('keydown', function(e){
          if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); show(p.id); }
        });
        hits.appendChild(el);
      });
      if(!shown){
        var none = document.createElement('p');
        none.className = 'empty';
        none.textContent = 'No matches in this course.';
        hits.appendChild(none);
      }
    });
  }

  // module checkboxes persist locally (file:// safe)
  var boxes = Array.prototype.slice.call(document.querySelectorAll('input.progress-box'));
  function key(i){ return 'progress:' + (location.pathname||'') + ':' + i; }
  var bar = document.querySelector('.progress > div');
  function updateProgress(){
    if(!boxes.length || !bar){ return; }
    var done = boxes.filter(function(b){ return b.checked; }).length;
    bar.style.width = Math.round(100 * done / boxes.length) + '%';
    var label = document.getElementById('progress-label');
    if(label){ label.textContent = done + ' / ' + boxes.length + ' modules complete'; }
  }
  boxes.forEach(function(b, i){
    try{ b.checked = localStorage.getItem(key(i)) === '1'; }catch(e){}
    b.addEventListener('change', function(){
      try{ localStorage.setItem(key(i), b.checked ? '1' : '0'); }catch(e){}
      updateProgress();
    });
  });
  updateProgress();

  // mobile navigation drawer
  var menu = document.getElementById('menu'), nav = document.getElementById('nav');
  var scrim = document.getElementById('scrim');
  function setNav(open){
    if(!nav || !menu){ return; }
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', open ? 'true' : 'false');
    if(scrim){ scrim.classList.toggle('on', open); }
  }
  if(menu && nav){
    menu.addEventListener('click', function(){ setNav(!nav.classList.contains('open')); });
    if(scrim){ scrim.addEventListener('click', function(){ setNav(false); }); }
    nav.addEventListener('click', function(e){
      if(e.target.closest && e.target.closest('a.navlink')){ setNav(false); }
    });
  }

  // keyboard: "/" focuses search, Esc clears / closes the drawer
  document.addEventListener('keydown', function(e){
    if(e.key === '/' && document.activeElement !== input && input){
      e.preventDefault(); input.focus();
      show('overview');
      input.scrollIntoView({block:'center'});
    }
    if(e.key === 'Escape'){
      setNav(false);
      if(document.activeElement === input && input){
        input.value = ''; input.dispatchEvent(new Event('input')); input.blur();
      }
    }
  });

  show(current(), false);
})();
"""


def esc(text: str) -> str:
    return html.escape(text, quote=True)


def strip_tags(s: str) -> str:
    s = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", s, flags=re.S | re.I)
    return re.sub(r"<[^>]+>", " ", s)


def _level_class(level: str) -> str:
    m = re.search(r"L([0-4])", level or "", re.I)
    return f"l{m.group(1)}" if m else ""


def render_site(data: Dict[str, object], project: str = PROJECT_NAME) -> str:
    slug = data["slug"]
    sources = data["sources"]
    modules = data["modules"]
    pages = data["pages"]
    diagrams = data["diagrams"]
    title = project if len(pages) == 0 else f"{slug.replace('-', ' ').title()} \u2014 {project}"

    views: List[Tuple[str, str, str]] = []  # (id, nav title, html)

    # overview
    ov = ['<h1>' + esc(str(slug).replace("-", " ").title()) + "</h1>"]
    meta = []
    if data["version"]:
        meta.append("version " + esc(str(data["version"])))
    if data["retrieved"]:
        meta.append("sources retrieved " + esc(str(data["retrieved"])))
    if sources:
        meta.append(f"{len(sources)} cited sources")
    if modules:
        meta.append(f"{len(modules)} modules")
    ov.append('<p class="meta">' + " \u00b7 ".join(meta) + "</p>")
    ov.append('<div class="progress" role="progressbar" aria-label="course progress">'
              "<div></div></div>")
    ov.append('<p class="meta" id="progress-label"></p>')
    if modules:
        ov.append("<h2>Learning path</h2><div class=\"cards\">")
        for m in modules:
            lvl = _level_class(m["level"])
            badges = (f'<span class="pill {lvl}">{esc(m["level"])}</span>'
                      if m["level"] else "")
            if m["time"]:
                badges += f'<span class="pill">{esc(m["time"])}</span>'
            target = ("doc-" + slugify(str(Path(str(m["page"])).stem))
                      if m["page"] else "path")
            ov.append(f'<a class="card" href="#{target}">'
                      f'<h3>Module {esc(m["n"])} \u00b7 {esc(m["title"])}</h3>'
                      f"<p>{badges}</p></a>")
        ov.append("</div>")
    if diagrams:
        ov.append("<h2>Diagrams</h2><div class=\"cards\">")
        for d in diagrams:
            ov.append(f'<a class="card" href="#{d["anchor"]}">'
                      f'<h3>{esc(str(d["title"]))}</h3><p>animated \u00b7 self-contained</p></a>')
        ov.append("</div>")
    views.append(("overview", "Overview", "".join(ov)))

    for p in pages:
        views.append(("doc-" + slugify(str(Path(str(p["filename"])).stem)),
                      str(p["title"]), str(p["html"])))

    if data["path"]:
        views.append(("path", "Full learning path", str(data["path"])))
    for d in diagrams:
        did = str(d["anchor"])
        if d["srcdoc"]:
            frame = (f'<iframe class="frame diagram" title="{esc(str(d["title"]))}" '
                     f'sandbox="allow-scripts" srcdoc="{d["body"]}"></iframe>')
        else:
            frame = (f'<iframe class="frame diagram" title="{esc(str(d["title"]))}" '
                     f'sandbox="allow-scripts" src="{esc(str(d["body"]))}"></iframe>')
        views.append((did, str(d["title"]), f"<h1>{esc(str(d['title']))}</h1>"
                      "<p class=\"meta\">Animated diagram, embedded from the generated "
                      "page. Motion pauses if your system asks for reduced motion.</p>" + frame))
    if data["focus"]:
        views.append(("focus", "Focus points", str(data["focus"])))
    if data["interview"]:
        views.append(("interview", "Interview prep", str(data["interview"])))
    if data["glossary"]:
        views.append(("glossary", "Glossary", str(data["glossary"])))
    if data["brief"]:
        views.append(("brief", "Research brief", str(data["brief"])))
    if sources:
        rows = ['<h1>Sources</h1><p class="meta">Every claim in this course traces here.</p>'
                '<ul class="sourcelist">']
        for sid in sorted(sources, key=lambda x: int(x[1:])):
            t, u, tier = sources[sid]
            rows.append(f'<li id="src-{sid}"><strong>{esc(sid)}</strong> '
                        f'<a href="{esc(u)}" target="_blank" rel="noopener noreferrer">'
                        f'{esc(t)}</a><span class="tier">tier {esc(tier)}</span></li>')
        rows.append("</ul>")
        views.append(("sources", "Sources", "".join(rows)))
    if data["review"]:
        views.append(("review", "Review checklist", str(data["review"])))
    if data["changelog"]:
        views.append(("changelog", "Changelog", str(data["changelog"])))

    nav = [f'<p class="brand">{esc(project)}</p>',
           f'<p class="ver">{esc(str(slug).replace("-", " ").title())}'
           + (f" \u00b7 {esc(str(data['version']))}" if data["version"] else "") + "</p>"]
    if modules:
        nav.append('<p class="group">Modules</p>')
        for idx, m in enumerate(modules):
            target = "doc-" + slugify(str(Path(str(m["page"])).stem)) if m["page"] else "path"
            nav.append(f'<a class="navlink" href="#{target}">{esc(m["n"])}. '
                       f'{esc(m["title"])}</a>')
            nav.append(f'<label class="navlink" style="display:flex;gap:8px;'
                       f'align-items:center;font-size:13px;color:var(--muted)">'
                       f'<input type="checkbox" class="progress-box" aria-label="mark module '
                       f'{esc(m["n"])} complete"> done</label>')
    groups = {"Materials": [], "Reference": []}
    for vid, vtitle, _ in views:
        if vid == "overview":
            continue
        if vid.startswith("diagram-"):
            groups["Materials"].append((vid, vtitle))
        elif vid in ("path", "focus", "interview", "glossary"):
            groups["Materials"].append((vid, vtitle))
        else:
            groups["Reference"].append((vid, vtitle))
    if diagrams:
        nav.append('<p class="group">Diagrams</p>')
        for vid, vtitle in groups["Materials"]:
            if vid.startswith("diagram-"):
                nav.append(f'<a class="navlink" href="#{vid}">{esc(vtitle)}</a>')
    nav.append('<p class="group">Study</p>')
    nav.append('<a class="navlink" href="#overview">Overview</a>')
    for vid, vtitle in groups["Materials"]:
        if not vid.startswith("diagram-"):
            nav.append(f'<a class="navlink" href="#{vid}">{esc(vtitle)}</a>')
    nav.append('<p class="group">Reference</p>')
    for vid, vtitle in groups["Reference"]:
        nav.append(f'<a class="navlink" href="#{vid}">{esc(vtitle)}</a>')

    sections = []
    for vid, vtitle, body in views:
        plain = strip_tags(body)
        sections.append(
            f'<section class="view" id="{vid}" data-title="{esc(vtitle)}" '
            f'data-text="{esc(re.sub(r"\s+", " ", plain))}">{body}</section>')

    built = datetime.now().strftime("%Y-%m-%d %H:%M")
    doc = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%232563eb'/%3E%3Cpath d='M9 22V10l14 12V10' stroke='%23fff' stroke-width='3' fill='none' stroke-linejoin='round'/%3E%3C/svg%3E">
<style>{CSS}</style>
</head>
<body>
<div class="layout">
<button class="scrim" id="scrim" aria-hidden="true" tabindex="-1"></button>
<nav id="nav" aria-label="Course navigation">
{"".join(nav) if pages or data["path"] else ""}
</nav>
<main>
  <div class="top">
    <button class="ghost menu-btn" id="menu" aria-expanded="false"
            aria-controls="nav">Contents</button>
    <div class="search">
      <input id="q" type="search" placeholder="Search this course\u2026  (press / )"
             aria-label="Search this course" autocomplete="off">
    </div>
  </div>
  <div id="hits" aria-live="polite"></div>
  {"".join(sections) if pages or data["path"] else '<p class="empty">Nothing to render: this folder has no docs/ or LEARNING-PATH.md yet. Run the three agents (06-learning-content-agents.md) first.</p>'}
  <footer>Built {esc(built)} by Freebuff \u00b7 single self-contained file \u00b7 no network,
  no tracking \u00b7 progress is stored in this browser only.</footer>
</main>
</div>
<script>{JS}</script>
</body>
</html>
"""
    return doc


def build_project_index(sites: List[Tuple[str, Path, str]], project: str) -> str:
    """One index page for several courses (learn --all)."""
    cards = []
    for slug, path, title in sites:
        rel = path.name
        cards.append(f'<a class="card" href="{esc(rel)}"><h3>{esc(title)}</h3>'
                     f'<p>{esc(slug)}</p></a>')
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(project)}</title>
<style>{CSS}</style></head>
<body><div class="layout"><nav aria-label="Courses"><p class="brand">{esc(project)}</p>
<p class="ver">self-hosted course library</p></nav>
<main><h1>Courses</h1><p class="meta">Built {datetime.now().strftime("%Y-%m-%d")} \u00b7
{len(sites)} course(s)</p><div class="cards">{"".join(cards)}</div>
<footer>Each course is one self-contained HTML file.</footer></main></div></body></html>
"""


# --------------------------------------------------------------------------
# GitHub previews: static SVG exports + Markdown entry points
# --------------------------------------------------------------------------

RE_SVG = re.compile(r"<svg\b[^>]*>.*?</svg>", re.S | re.I)
RE_SVG_OPEN = re.compile(r"<svg\b[^>]*>", re.S | re.I)
RE_STYLE = re.compile(r"<style>(.*?)</style>", re.S | re.I)
RE_HTML_TITLE = re.compile(r"<title>(.*?)</title>", re.S | re.I)
RE_FIGCAPTION = re.compile(r"<figcaption>(.*?)</figcaption>", re.S | re.I)
RE_DESC = re.compile(r"<desc\b[^>]*>(.*?)</desc>", re.S | re.I)

# A preview is a picture: GitHub would otherwise animate it inside prose. The page keeps
# its animation.
STATIC_CSS = "@media (prefers-reduced-motion: no-preference){.pulse,.flow{animation:none}}"


def diagram_meta(page: str, fallback: str) -> Tuple[str, str]:
    """(title, one-line description) from a diagram page's head and caption."""
    t = RE_HTML_TITLE.search(page)
    title = t.group(1).strip() if t else ""
    if not title or GENERIC_TITLE.match(title):
        title = fallback
    cap = RE_FIGCAPTION.search(page) or RE_DESC.search(page)
    desc = " ".join(strip_tags(cap.group(1)).split()) if cap else ""
    return title, desc


def export_static_svg(page_path: Path) -> Optional[Path]:
    """Write page_path with a .svg suffix: the drawing alone, styles inlined, no page shell."""
    page = read(page_path)
    svg = RE_SVG.search(page)
    if not svg:
        return None
    markup = svg.group(0)
    open_tag = RE_SVG_OPEN.match(markup)
    if open_tag and "xmlns" not in open_tag.group(0):
        markup = (markup[:open_tag.end() - 1] + ' xmlns="http://www.w3.org/2000/svg">'
                  + markup[open_tag.end():])
        open_tag = RE_SVG_OPEN.match(markup)
    css = "\n".join(m.group(1).strip() for m in RE_STYLE.finditer(page))
    if css and open_tag:
        # the page's rules carry the drawing's colours and type; its shell selectors
        # (body, main, figure) simply match nothing in the standalone document
        style = "<style>\n" + css + "\n" + STATIC_CSS + "\n</style>"
        markup = markup[:open_tag.end()] + "\n" + style + markup[open_tag.end():]
    text = ('<?xml version="1.0" encoding="utf-8"?>\n'
            f'<!-- generated from {page_path.name} by build_course_site.py - '
            "edit that page, then rebuild -->\n" + markup + "\n")
    out = page_path.with_suffix(".svg")
    if not out.exists() or out.read_text(encoding="utf-8") != text:
        out.write_text(text, encoding="utf-8")
    return out


def write_diagram_gallery(root: Path) -> int:
    """Export every diagram page to SVG and index them in diagrams/README.md."""
    ddir = root / "diagrams"
    if not ddir.is_dir():
        return 0
    entries: List[Dict[str, str]] = []
    for page in sorted(ddir.glob("*.html")):
        if page.name == "index.html":
            continue
        svg = export_static_svg(page)
        if svg is None:
            continue
        title, desc = diagram_meta(read(page), clean_title(page.stem))
        entries.append({"title": title, "desc": desc, "page": page.name,
                        "svg": svg.name, "mmd": page.with_suffix(".mmd").name
                        if page.with_suffix(".mmd").exists() else ""})
    if not entries:
        return 0

    out: List[str] = [
        "# Diagrams", "",
        f"{len(entries)} diagrams from the course, as static previews. GitHub renders the "
        "`.svg` files here; it shows `.html` files as source code and does not render the "
        "Mermaid in `.mmd` files, which is why the previews exist. Open a `.html` page (or "
        "[`../site.html`](../site.html)) for the animated version, or read the `.mmd` for "
        "the diagram as text.", "",
    ]
    for e in entries:
        out += [f"## {e['title']}", "", f"![{e['title']}]({e['svg']})", ""]
        if e["desc"]:
            out += [e["desc"], ""]
        links = [f"[animated page]({e['page']})"]
        if e["mmd"]:
            links.append(f"[Mermaid source]({e['mmd']})")
        out += [" · ".join(links), ""]
    text = "\n".join(out).rstrip() + "\n"
    readme = ddir / "README.md"
    if not readme.exists() or readme.read_text(encoding="utf-8") != text:
        readme.write_text(text, encoding="utf-8")
    return len(entries)


def write_course_readme(root: Path, data: Dict[str, object]) -> Optional[Path]:
    """Write the README GitHub shows when the course folder is opened."""
    index = root / "docs" / "index.md"
    title = _first_h1(read(index)) if index.is_file() else ""
    title = re.sub(r"\s*[—–-]\s*course index\s*$", "", title, flags=re.I).strip()
    if not title or GENERIC_TITLE.match(title):
        title = str(data["slug"]).replace("-", " ").title()
    version = str(data.get("version") or "").strip()
    modules = len(data["modules"])  # type: ignore[arg-type]
    sources = len(data["sources"])  # type: ignore[arg-type]
    diagrams = len(data["diagrams"])  # type: ignore[arg-type]

    lede = (f"{modules} modules from foundation to mastery, {diagrams} diagrams, focus points "
            f"and an interview bank, built from {sources} official sources"
            + (f", researched against {version}" if version else "") + ".")
    lines = [
        f"# {title}", "", lede, "",
        "**Start here:** [docs/index.md](docs/index.md) — reading order, level and time per "
        "module.", "", "## In this folder", "",
        "- [Learning path](LEARNING-PATH.md) — every module, basic → mastery, with a worked "
        "example and a trade-off table.",
        f"- [Diagrams](diagrams/README.md) — {diagrams} diagrams; the `.svg` previews render "
        "here, the `.html` pages animate in a browser.",
        "- [Focus points](FOCUS.md) — the claims worth defending in a design review.",
        "- [Interview bank](INTERVIEW.md) — questions with answers and source ids.",
        "- [Glossary](docs/glossary.md) — terms as this course uses them.",
        "- [Sources](SOURCES.md) — official documentation, with retrieval dates.",
        "- [Review](REVIEW.md) — the spot-check: what was verified, by whom, and what still "
        "needs a human.",
        "- [Changelog](CHANGELOG.md) — what changed and why.", "",
        "## Viewing this on GitHub", "",
        "The `.md` files render as pages here — start at [docs/index.md](docs/index.md). "
        "Diagrams appear through their `.svg` previews, because GitHub shows `.html` and "
        "`.mmd` files as text rather than drawing them. For the animated diagrams and the "
        "searchable single-page version, download [site.html](site.html) and open it in a "
        "browser.", "",
    ]
    text = "\n".join(lines)
    readme = root / "README.md"
    if not readme.exists() or readme.read_text(encoding="utf-8") != text:
        readme.write_text(text, encoding="utf-8")
    return readme


# --------------------------------------------------------------------------
# CLI
# --------------------------------------------------------------------------

def html_name(slug: str) -> str:
    return f"{slug}.html"


def build(root: Path, output: Optional[Path], project: str, quiet: bool) -> int:
    if not root.is_dir():
        print(f"error: {root} is not a directory", file=sys.stderr)
        return 1
    if not ((root / "docs").is_dir() or (root / "LEARNING-PATH.md").is_file()
            or (root / "BRIEF.md").is_file()):
        print(f"error: {root} does not look like a learn/<slug>/ folder "
              "(no docs/, LEARNING-PATH.md or BRIEF.md)", file=sys.stderr)
        return 1
    seen_anchors.clear()
    data = gather(root)
    doc = render_site(data, project)
    out = output or (root / "site.html")
    if out.suffix.lower() != ".html" or (out.exists() and out.is_dir()):
        out = out / html_name(str(data["slug"]))
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(doc, encoding="utf-8")
    n_previews = write_diagram_gallery(root)
    write_course_readme(root, data)
    if not quiet:
        print(f"built {out}  ({len(doc.encode('utf-8')) / 1024:.1f} KiB)")
        print(f"  {len(data['pages'])} doc page(s), {len(data['diagrams'])} diagram(s), "
              f"{len(data['modules'])} module(s), {len(data['sources'])} source(s)")
        if n_previews:
            print(f"  {n_previews} static SVG preview(s) + diagrams/README.md + README.md "
                  "for GitHub")
        print(f"  open it: file://{out.resolve()}")
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(
        description="Build a single self-contained HTML course site from learn/<slug>/")
    ap.add_argument("folder", type=Path, help="learn/<slug> folder")
    ap.add_argument("-o", "--output", type=Path,
                    help="output .html file, or a directory (default: <folder>/site.html)")
    ap.add_argument("--all", action="store_true",
                    help="build every sub-folder of FOLDER and one index page")
    ap.add_argument("--project", default=PROJECT_NAME, help="site name in the header")
    ap.add_argument("-q", "--quiet", action="store_true")
    args = ap.parse_args()

    if not args.all:
        return build(args.folder, args.output, args.project, args.quiet)

    if not args.folder.is_dir():
        print(f"error: {args.folder} is not a directory", file=sys.stderr)
        return 1
    outdir = args.output or (args.folder / ".site")
    sites: List[Tuple[str, Path, str]] = []
    failures = 0
    for child in sorted(p for p in args.folder.iterdir() if p.is_dir()):
        seen_anchors.clear()
        if build(child, outdir / html_name(child.name), args.project, True) != 0:
            failures += 1
            continue
        sites.append((child.name, outdir / html_name(child.name),
                      child.name.replace("-", " ").title()))
    if not sites:
        print(f"error: no buildable courses under {args.folder}", file=sys.stderr)
        return 1
    index = outdir / "index.html"
    index.write_text(build_project_index(sites, args.project), encoding="utf-8")
    if not args.quiet:
        print(f"built {len(sites)} course(s) + {index}")
        for slug, path, _ in sites:
            print(f"  {slug:<24} {path}")
        print(f"  open it: file://{index.resolve()}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
