# ClearPath Resume Kit — Writing Guide

A short, practical guide for software, QA and automation engineers. Read it once, then keep the two checklists open while you edit.

---

## 1. How applicant tracking systems (ATS) read your resume

An ATS turns your file into plain text, splits it into sections, and matches it against the job description. Recruiters then search and filter on that text. To keep it readable:

- **One column, top to bottom.** Two-column layouts, tables and text boxes are often read out of order or dropped. All ClearPath templates are single column.
- **Standard section names.** Use *Summary, Skills, Experience, Projects, Education, Certifications*. Creative names ("My Journey", "Toolbox") may not map to the right field.
- **Contact details in the body, not the page header.** Some parsers skip header and footer areas.
- **Real text, not pictures.** No logos, skill bars, star ratings or icons. A rating bar means nothing to a parser and little to a recruiter.
- **Plain dates in one format.** `Apr 2022 – Present` or `04/2022 – Present`. Pick one and use it everywhere.
- **Spell out and abbreviate once.** Write "Continuous Integration (CI)" or list both "CI/CD" and "Jenkins" so either search term matches.
- **Submit what they ask for.** If the portal asks for .docx, upload the .docx. Otherwise a PDF exported from the template (text-based, not scanned) is safe.

### Tailoring in 10 minutes per application

1. Copy the job description into a notes file. Highlight every tool, language, practice and domain word.
2. Mark the ones you genuinely have. Ignore the rest — never list a skill you can't discuss in an interview.
3. Make sure each marked keyword appears at least once, in the same spelling the posting uses (e.g. "Playwright", not "PW").
4. Put the two or three most important ones in your **Summary** and in the first bullet of your latest role.
5. Reorder bullets so the most relevant achievement in each role comes first.
6. Rename your file: `Firstname-Lastname-Resume-RoleTitle.pdf`.

---

## 2. The bullet formula: Action – Tool – Result

> **Strong verb** + **what you built or changed** + **with which tool/method** + **measurable result**

Numbers to reach for: time saved, run time, coverage %, defects caught, escape rate, flaky rate, cost, team size, number of tests, releases, users or requests per second. If you don't have an exact number, use an honest estimate ("about", "~") and be ready to explain how you got it.

### Six before/after examples (QA and automation)

| # | Before | After |
|---|--------|-------|
| 1 | Responsible for automation testing. | Built a Selenium + Java framework for the claims portal, automating 280 regression cases and cutting manual regression from 3 days to 4 hours. |
| 2 | Worked on API testing. | Wrote 400 REST Assured API tests that run on every pull request, catching 25 breaking changes before merge in one year. |
| 3 | Fixed flaky tests. | Traced 60 flaky UI tests to hard-coded waits and shared test data; replaced them with explicit waits and isolated fixtures, dropping the flaky rate from 12% to 2%. |
| 4 | Did performance testing. | Designed JMeter load tests for checkout that revealed a database lock under 1,500 concurrent users; the fix raised peak throughput by 40%. |
| 5 | Helped set up CI/CD. | Moved the nightly suite into GitHub Actions with parallel Docker runners, shrinking feedback time from 14 hours to 50 minutes. |
| 6 | Mentored junior testers. | Coached 5 junior testers on test design and code review; 3 now own automation for their squads, and review turnaround fell from 2 days to same day. |

**Good verbs:** Automated, Built, Designed, Migrated, Reduced, Cut, Introduced, Standardised, Led, Coached, Integrated, Parallelised, Diagnosed, Replaced, Scaled.
**Avoid:** "Responsible for", "Worked on", "Helped with", "Involved in", "Various".

Aim for 3–5 bullets for your current role, 2–4 for older roles, and one or two lines per bullet.

---

## 3. Keyword checklist for engineering roles

Tick what you have and make sure it appears in **Skills** *and* in at least one bullet that shows you used it.

**Languages:** ☐ Java ☐ Python ☐ JavaScript / TypeScript ☐ C# ☐ SQL ☐ Bash ☐ SenseTalk
**UI automation:** ☐ Selenium WebDriver ☐ Playwright ☐ Cypress ☐ WebdriverIO ☐ Eggplant Functional
**Mobile:** ☐ Appium ☐ Espresso ☐ XCUITest ☐ device farms (BrowserStack, Sauce Labs)
**API and contract:** ☐ REST Assured ☐ Postman / Newman ☐ Karate ☐ Pact ☐ GraphQL ☐ gRPC
**Unit and frameworks:** ☐ JUnit ☐ TestNG ☐ pytest ☐ Jest ☐ NUnit ☐ Cucumber / BDD
**Performance:** ☐ JMeter ☐ k6 ☐ Gatling ☐ Locust
**CI/CD and infra:** ☐ Jenkins ☐ GitHub Actions ☐ GitLab CI ☐ Azure DevOps ☐ Docker ☐ Kubernetes ☐ AWS / Azure / GCP
**Reporting and tracking:** ☐ Allure ☐ TestRail ☐ Xray ☐ Jira ☐ Grafana
**Practices:** ☐ test strategy ☐ test pyramid ☐ shift-left ☐ risk-based testing ☐ page object model ☐ test data management ☐ flaky-test triage ☐ code review ☐ Agile / Scrum
**Quality signals:** ☐ coverage ☐ defect escape rate ☐ mean time to detect ☐ release sign-off
**Certifications:** ☐ ISTQB (Foundation / Advanced) ☐ cloud certifications

---

## 4. 30-second review checklist

Run this before every send.

- [ ] Name, phone, email and LinkedIn are correct and in the body of the page.
- [ ] Job title in the headline matches (or closely matches) the role you're applying for.
- [ ] Top three keywords from the posting appear in the Summary or first bullets.
- [ ] Every bullet starts with a verb and most contain a number.
- [ ] No "Responsible for", no first person ("I", "my"), no typos in tool names.
- [ ] Dates use one format and have no unexplained gaps you can't talk about.
- [ ] One or two pages; nothing spills a single line onto a new page.
- [ ] The sample-content line at the bottom is deleted.
- [ ] File name is `Firstname-Lastname-Resume.pdf` (or .docx if requested).
- [ ] You opened the exported PDF and it looks right.

---

## 5. Exporting to PDF

**Microsoft Word (Windows / Mac)**
File → Save As (or Export) → choose **PDF** → Options: keep "Document structure tags for accessibility" ticked → Save. Do not use "Print to PDF" with "Microsoft Print to PDF" if you can avoid it — Save As keeps the text cleaner and selectable.

**Google Docs**
Upload the .docx to Google Drive → Open with Google Docs → File → Download → **PDF Document (.pdf)**. Google Docs may substitute Calibri; if spacing shifts, switch the whole document to Arial (Ctrl+A → font menu) and check page breaks before downloading.

**LibreOffice Writer**
File → Export as PDF → General: leave "Hybrid PDF" off, tick "Tagged PDF" → Export. If Calibri isn't installed, LibreOffice uses Carlito, which has the same letter widths, so the layout holds.

**HTML version (resume.html)**
Open in Chrome, Edge or Firefox → Ctrl+P (Cmd+P on Mac) → Destination **Save as PDF** → Paper **A4** → Margins **Default** → turn **off** "Headers and footers" → Save.

**After exporting:** open the PDF, select all text (Ctrl+A) and paste it into a plain-text editor. If it comes out in the right order with nothing missing, an ATS can read it too.
