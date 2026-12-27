#!/usr/bin/env python3
"""Build resume.html (print-to-PDF version) from resume_content.py.

resume.css is written alongside it. No external fonts, scripts or CDNs.
"""
import html
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import resume_content as C  # noqa: E402

OUT_DIR = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("/home/user/daf/assets/resume-template")
e = html.escape

CSS = """/* ClearPath Resume Kit v1.0.0 - print stylesheet
   Open resume.html in Chrome, Edge or Firefox, press Ctrl+P (Cmd+P on Mac),
   choose "Save as PDF", paper size A4, margins "Default", and turn OFF
   "Headers and footers". Turn ON "Background graphics" only if you add colour fills. */

:root {
  --accent: #1f5f7a;      /* change this one value to recolour the name and rules */
  --text: #222222;
  --muted: #555b63;
  --rule: #1f5f7a;
  --body-size: 10.5pt;
}

@page {
  size: A4;
  margin: 15mm 18mm;
}

* { box-sizing: border-box; }

html { background: #e9ecef; }

body {
  margin: 0;
  font-family: Calibri, Carlito, "Segoe UI", Arial, "Liberation Sans", Helvetica, sans-serif;
  font-size: var(--body-size);
  line-height: 1.35;
  color: var(--text);
}

/* On screen: show the resume as an A4 sheet. */
.page {
  width: 210mm;
  min-height: 297mm;
  margin: 12mm auto;
  padding: 15mm 18mm;
  background: #ffffff;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.12);
}

header { margin-bottom: 4pt; }

h1 {
  margin: 0;
  font-size: 22pt;
  line-height: 1.1;
  color: var(--accent);
  font-weight: 700;
}

.headline {
  margin: 2pt 0 1pt;
  font-size: 12pt;
  font-weight: 700;
}

.contact {
  margin: 0;
  font-size: 9.5pt;
  color: var(--muted);
}
.contact span + span::before {
  content: " | ";
  color: var(--muted);
}

h2 {
  margin: 11pt 0 4pt;
  padding-bottom: 2pt;
  border-bottom: 0.75pt solid var(--rule);
  font-size: 11.5pt;
  letter-spacing: 0.75pt;
  text-transform: uppercase;
  color: var(--accent);
  break-after: avoid;
  page-break-after: avoid;
}

h3 {
  display: flex;
  justify-content: space-between;
  gap: 12pt;
  margin: 6pt 0 0;
  font-size: 11pt;
  break-after: avoid;
  page-break-after: avoid;
}
h3 .right {
  font-weight: 400;
  color: var(--muted);
  white-space: nowrap;
}

p { margin: 0 0 2pt; }

.meta {
  margin: 0 0 2pt;
  color: var(--accent);
}

ul {
  margin: 0 0 0;
  padding-left: 15pt;
}
li { margin: 0 0 1.5pt; padding-left: 1pt; }

.skills p strong { font-weight: 700; }

.entry {
  break-inside: avoid;
  page-break-inside: avoid;
}

.sample-note {
  margin-top: 10pt;
  font-size: 8pt;
  font-style: italic;
  color: var(--muted);
}

@media print {
  html, body { background: #ffffff; }
  .page {
    width: auto;
    min-height: 0;
    margin: 0;
    padding: 0;
    box-shadow: none;
  }
  a { color: inherit; text-decoration: none; }
  li, .entry p { orphans: 2; widows: 2; }
}
"""


def entry(left, right, meta=None, bullets=()):
    out = ['<div class="entry">',
           f'<h3><span>{e(left)}</span><span class="right">{e(right)}</span></h3>']
    if meta:
        out.append(f'<p class="meta">{e(meta)}</p>')
    if bullets:
        out.append("<ul>" + "".join(f"<li>{e(b)}</li>" for b in bullets) + "</ul>")
    out.append("</div>")
    return "\n".join(out)


def build():
    contact = "".join(f"<span>{e(c)}</span>" for c in C.CONTACT)
    skills = "\n".join(f"<p><strong>{e(k)}:</strong> {e(v)}</p>" for k, v in C.SKILLS)
    exp = "\n".join(entry(j["title"], j["dates"], f'{j["org"]}, {j["location"]}', j["bullets"])
                    for j in C.EXPERIENCE)
    proj = "\n".join(entry(p["name"], p["detail"], None, p["bullets"]) for p in C.PROJECTS)
    edu = "\n".join(entry(d["degree"], d["dates"], f'{d["org"]}, {d["location"]}')
                    for d in C.EDUCATION)
    certs = "<ul>" + "".join(f"<li>{e(c)}</li>" for c in C.CERTIFICATIONS) + "</ul>"

    doc = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(C.NAME)} – Resume</title>
<!-- ClearPath Resume Kit v1.0.0 by Digital Asset Factory. Sample content is fictional.
     Edit the text below, then print to PDF (see resume.css for print settings). -->
<link rel="stylesheet" href="resume.css">
</head>
<body>
<main class="page">

<header>
<h1>{e(C.NAME)}</h1>
<p class="headline">{e(C.HEADLINE)}</p>
<p class="contact">{contact}</p>
</header>

<section>
<h2>Summary</h2>
<p>{e(C.SUMMARY)}</p>
</section>

<section class="skills">
<h2>Skills</h2>
{skills}
</section>

<section>
<h2>Experience</h2>
{exp}
</section>

<section>
<h2>Projects</h2>
{proj}
</section>

<section>
<h2>Education</h2>
{edu}
</section>

<section>
<h2>Certifications</h2>
{certs}
</section>

<p class="sample-note">{e(C.SAMPLE_NOTE)}</p>

</main>
</body>
</html>
"""
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    (OUT_DIR / "resume.html").write_text(doc, encoding="utf-8")
    (OUT_DIR / "resume.css").write_text(CSS, encoding="utf-8")
    print("wrote", OUT_DIR / "resume.html")
    print("wrote", OUT_DIR / "resume.css")


if __name__ == "__main__":
    build()
