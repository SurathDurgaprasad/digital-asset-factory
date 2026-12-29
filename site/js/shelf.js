/* Greenbar look: one colour per template and the drawn objects on the hero shelf.
   Every figure and name in the drawings comes from the sample data the build puts in the real
   files (build/factory/*.py). All people, companies and apps there are made up.
   Plain script (no modules) so the pages also work from file://. Sets window.Look. */
(function () {
  'use strict';
  const TONES = {
    testlens: ['#9AD4FF', '#1A0E14'],
    'excel-tracker': ['#A8EBC6', '#1A0E14'],
    'qa-resume-kit': ['#FFB627', '#1A0E14'],
    'playwright-starter': ['#FFC9DF', '#1A0E14'],
  };
  const FALLBACK = ['#FFFFFF', '#1A0E14'];
  // Width of each object on the shelf, in shelf units (--u).
  const WIDTH = { testlens: 23, 'excel-tracker': 30, 'qa-resume-kit': 15, 'playwright-starter': 13 };

  // TestLens_Workbook.xlsx, Test Cases sheet (build/factory/testlens.py)
  const CASES = [
    ['TC-001', 'Sign in with valid credentials', 'P1', 'Pass'],
    ['TC-002', 'Sign in with wrong password', 'P1', 'Pass'],
    ['TC-003', 'Lock account after 5 failed attempts', 'P2', 'Fail'],
    ['TC-004', 'Reset link arrives and works once', 'P2', 'Pass'],
    ['TC-005', 'Search by city returns only that city', 'P2', 'Pass'],
    ['TC-006', 'Date filter excludes past events', 'P2', 'Fail'],
    ['TC-007', 'Book 6 seats', 'P1', 'Pass'],
    ['TC-008', 'Seventh seat is refused', 'P2', 'Blocked'],
    ['TC-009', 'Confirmation shows seats and total', 'P2', 'Fail'],
    ['TC-010', 'Cancel 48 hours before event', 'P2', 'Not Run'],
  ];
  // QA_Execution_Tracker.xlsx, 30 sample runs of the made-up "Paylite" app (build/factory/tracker.py)
  const MODULES = [['Onboarding', 4, 1, 1, 0], ['Wallet', 4, 2, 0, 0], ['Payments', 3, 1, 1, 1], ['Rewards', 3, 1, 1, 1], ['Profile', 4, 2, 0, 0]];
  const TOTALS = [['Pass', 18], ['Fail', 7], ['Blocked', 3], ['Not run', 2]];
  const STATUS_CLASS = { Pass: 'st-pass', Fail: 'st-fail', Blocked: 'st-block', 'Not Run': 'st-not', 'Not run': 'st-not' };

  const tablet = () => `<div class="o tab"><div class="scr sh">
    <div class="xbar">TestLens_Workbook.xlsx</div>
    <table><tr><th>TC ID</th><th>Title</th><th>Priority</th><th>Status</th></tr>
    ${CASES.map(([id, t, p, s]) => `<tr><td>${id}</td><td>${t}</td><td>${p}</td><td class="${STATUS_CLASS[s]}">${s}</td></tr>`).join('')}</table>
    <div class="tabsx"><span>Read Me</span><span class="on">Test Cases</span><span>Defect Log</span><span>Traceability Matrix</span></div>
  </div></div>`;

  const laptop = () => {
    const max = Math.max(...MODULES.map((m) => m[1] + m[2] + m[3] + m[4]));
    return `<div class="o lap"><div class="lid"><div class="scr sh dash">
    <div class="t">Dashboard</div><div class="s">Paylite sample project, 30 runs</div>
    <div class="k">${TOTALS.map(([k, n]) => `<div><span>${k}</span><b class="${STATUS_CLASS[k]}">${n}</b></div>`).join('')}<div><span>Pass rate</span><b>64.3%</b></div></div>
    <div class="charts"><i class="pie"></i><div class="bars">${MODULES.map(([name, ...n]) => `<div class="bar"><div class="stack" style="height:${Math.round(((n[0] + n[1] + n[2] + n[3]) / max) * 100)}%">${n.map((v, i) => v ? `<i class="s${i}" style="flex:${v}"></i>` : '').join('')}</div><span>${name}</span></div>`).join('')}</div></div>
    <div class="tabsx"><span class="on">Dashboard</span><span>Execution Log</span><span>Setup</span></div>
  </div></div><div class="base"></div></div>`;
  };

  // QA_Resume_Classic.docx (build/factory/resume_kit.py)
  const paper = () => `<div class="o paper"><div class="rs">
    <div class="nm">Asha Example</div><div class="ti">QA Engineer, Automation</div>
    <div class="ct">Sample City, India | +91 90000 00012 | asha.example@example.com | portfolio.example.com/asha</div>
    <div class="h">SUMMARY</div><p>QA engineer with 4 years testing web and mobile payment apps. Built a Playwright + TypeScript suite of 320 tests that runs on every pull request in 9 minutes, and cut escaped defects by a third by adding risk-based regression to each release.</p>
    <div class="h">SKILLS</div><p><b>Testing:</b> Test planning, test case design, exploratory testing, regression, UAT support, defect triage</p><p><b>Automation:</b> Playwright, TypeScript, Selenium WebDriver, Java, page object model, CI pipelines</p><p><b>API:</b> Postman, REST Assured, contract checks, JSON schema validation</p><p><b>Tools:</b> Jira, TestRail, Git, GitHub Actions, SQL, Chrome DevTools</p>
    <div class="h">EXPERIENCE</div>
    <div class="rl">QA Engineer<span>2024 - present</span></div><div class="co">Northstar Fintech (sample company)</div>
    <ul><li>Built a Playwright + TypeScript suite of 320 UI and API tests that runs on every pull request in 9 minutes.</li><li>Cut flaky test reruns from 14% to 2% by replacing fixed waits with web-first assertions and test-scoped data.</li><li>Led risk-based regression for 11 monthly releases; escaped defects fell from 9 to 6 per quarter.</li></ul>
    <div class="rl">Associate Test Engineer<span>2022 - 2024</span></div><div class="co">Acme Test Labs (sample company)</div>
    <ul><li>Wrote and ran 600+ manual test cases for a booking web app across Chrome, Firefox and Safari.</li><li>Logged 210 defects with reproducible steps and traces; 93% were accepted on first review.</li></ul>
  </div></div>`;

  const box = () => `<div class="o bx"><svg viewBox="0 0 130 152" aria-hidden="true">
    <polygon points="0,20 22,4 130,4 108,20" fill="#6a3790"/><polygon points="108,20 130,4 130,136 108,152" fill="#22093a"/>
    <rect x="0" y="20" width="108" height="132" fill="#3E1A58"/>
    <text x="9" y="40" fill="#fff" font-family="Archivo,sans-serif" font-weight="800" font-size="12.5">Playwright</text>
    <text x="9" y="52" fill="#FFC9DF" font-family="Archivo,sans-serif" font-weight="600" font-size="9">starter, TypeScript</text>
    <rect x="9" y="60" width="90" height="54" rx="4" fill="#140A1E"/><circle cx="15" cy="65" r="1.6" fill="#FF6FA9"/><circle cx="20" cy="65" r="1.6" fill="#FFB627"/><circle cx="25" cy="65" r="1.6" fill="#8FEBB5"/>
    <rect x="14" y="72" width="30" height="3" rx="1.5" fill="#FFB627"/><rect x="14" y="79" width="58" height="3" rx="1.5" fill="#EDE6F2" opacity=".75"/><rect x="20" y="86" width="44" height="3" rx="1.5" fill="#EDE6F2" opacity=".55"/><rect x="20" y="93" width="62" height="3" rx="1.5" fill="#EDE6F2" opacity=".55"/><rect x="14" y="102" width="36" height="3" rx="1.5" fill="#8FEBB5"/>
    <text x="9" y="132" fill="#E9DDF0" font-family="Archivo,sans-serif" font-size="6.5">Page objects, fixtures</text><text x="9" y="141" fill="#E9DDF0" font-family="Archivo,sans-serif" font-size="6.5">GitHub Actions workflow</text>
    <circle cx="88" cy="132" r="14" fill="#FFB627"/><text x="88" y="133" text-anchor="middle" fill="#1A0E14" font-family="Archivo,sans-serif" font-weight="800" font-size="10">5</text><text x="88" y="140" text-anchor="middle" fill="#1A0E14" font-family="Archivo,sans-serif" font-size="5.5">tests</text>
  </svg></div>`;

  const DRAW = { testlens: tablet, 'excel-tracker': laptop, 'qa-resume-kit': paper, 'playwright-starter': box };

  window.Look = {
    tone: (id) => TONES[id] || FALLBACK,
    width: (id) => WIDTH[id] || 16,
    draw: (id) => (DRAW[id] ? DRAW[id]() : ''),
  };
})();
