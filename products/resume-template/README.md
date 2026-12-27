# ClearPath Resume Kit v1.0.0

An ATS-friendly resume template kit for software, QA and automation engineers, by Digital Asset Factory.

## What's included

| File | What it is |
|------|------------|
| `resume.docx` | **Classic** Word template — accent-coloured name, thin rules under section headings. Start here. |
| `resume-modern.docx` | **Modern** Word template — same content with a bolder shaded header band. |
| `resume.html` + `resume.css` | Browser version of the Classic style. Edit the text, then print to PDF. |
| `resume.pdf` | PDF preview of `resume.docx` with the sample content (2 pages, A4). |
| `preview-page1.png`, `preview-modern-page1.png` | Page 1 previews of each style. |
| `writing-guide.md` | How to tailor for ATS, the bullet formula with before/after examples, keyword and review checklists, PDF export steps. |
| `LICENSE.txt` | What you may and may not do with these files. |
| `CHANGELOG.md` | Version history. |

All sample content (Arjun Mehta, the employers, the institute and every number) is **fictional**. Replace it with your own.

## Which file should I open?

- **Microsoft Word, LibreOffice Writer or Google Docs:** open `resume.docx` (or `resume-modern.docx` if you prefer the header band).
- **Prefer editing text in a code editor or have no word processor:** open `resume.html` in any text editor, edit, then open it in a browser to print.

## Why it is ATS-safe

- Single column, read top to bottom.
- No tables, text boxes, images, icons or skill bars.
- Contact details are in the page body, not the header/footer.
- Real Word styles: `Title` (name), `Heading 1` (sections), `Heading 2` (roles), `List Bullet` (bullets). This keeps the document structure readable to parsers and screen readers.
- Standard section names: Summary, Skills, Experience, Projects, Education, Certifications.
- The Modern header band uses paragraph shading only; the text inside it is ordinary text.

## How to edit (Word / LibreOffice)

1. Click into any line and type over it. Keep the existing paragraph — that keeps its style.
2. **New bullet:** put the cursor at the end of a bullet and press Enter.
3. **New role:** copy a whole role block (title line, company line, bullets), paste it, then edit. The title line uses `Heading 2`; dates sit after a tab and align right automatically.
4. **New section:** type the name on a new line and apply the `Heading 1` style. The rule underneath appears by itself.
5. **Change the accent colour:** Home → Styles → right-click `Heading 1` → Modify → Font colour. Do the same for `Title` and `Role Meta`. (Modern band: select the three header lines → Borders and Shading → Shading, and set the border colour to match.)
6. Delete the grey italic "Sample content" line at the bottom before sending.

Tip: in Word, open the Navigation Pane (View → Navigation Pane) to see the heading structure and jump between sections.

## Fonts

- Word templates use **Calibri** (installed with Microsoft Office). LibreOffice substitutes **Carlito**, which has identical letter widths, so the layout stays the same.
- If you open the file in Google Docs and the spacing looks off, select all and switch to **Arial**, then check the page breaks.
- The HTML version asks for Calibri, then Carlito, Segoe UI, Arial and other system sans-serif fonts. No web fonts are downloaded.
- Body text is 10.5 pt. Don't go below 10 pt to squeeze onto one page — cut a weak bullet instead.

## Page size

All files are set to **A4** (210 × 297 mm). For US Letter in Word: Layout → Size → Letter, then check page breaks. In the HTML version, change `size: A4;` to `size: Letter;` in `resume.css` and pick Letter in the print dialog.

## Exporting to PDF

- **Word:** File → Save As / Export → PDF.
- **Google Docs:** File → Download → PDF Document.
- **LibreOffice:** File → Export as PDF (tick "Tagged PDF").
- **HTML:** open `resume.html` in Chrome, Edge or Firefox → Ctrl+P / Cmd+P → Save as PDF → Paper A4, Margins Default, **Headers and footers off**.

Full steps and a copy-paste text check are in `writing-guide.md`, section 5.

## Editing the HTML version

- All text is in `resume.html`; each role is one `<div class="entry">` block. Copy a block to add a role.
- Change the accent colour by editing `--accent` and `--rule` at the top of `resume.css`.
- Page margins are in the `@page` rule.

## Licence

Personal licence — see `LICENSE.txt`. You may use and modify the templates for your own resumes and cover letters, and for clients if you offer resume-writing services. You may not resell or share the template files themselves.
