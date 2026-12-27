/*
 * Aurora Portfolio — content file
 * ------------------------------------------------------------
 * Edit everything about YOU here. You never need to touch the HTML.
 * - Keep the quotes around text values.
 * - Keep the commas between items.
 * - Save, then refresh index.html in your browser.
 *
 * The sample person below (Riya Sharma) and every company, project
 * and link are FICTIONAL. Replace them with your own details.
 */
window.PORTFOLIO = {
  // ---- Identity ------------------------------------------------
  name: "Riya Sharma",
  role: "Test Automation Engineer",
  // Phrases the hero types out one after another.
  typedRoles: [
    "Test Automation Engineer",
    "Quality Engineering Lead",
    "CI/CD pipeline tinkerer",
    "Flaky-test exterminator"
  ],
  tagline:
    "I build fast, trustworthy test suites so product teams can ship on Friday afternoons without holding their breath.",
  availability: "Open to senior QA / SDET roles",

  // Page <title> and search description.
  pageTitle: "Riya Sharma — Test Automation Engineer",
  pageDescription:
    "Portfolio of Riya Sharma, a test automation engineer working on UI, API and performance testing.",

  // ---- Colours -------------------------------------------------
  // One bright accent. "dark" is used on the dark theme, "light" on the
  // light theme (pick a deeper shade there so text stays readable).
  accent: {
    dark: "#3ee6b0",
    light: "#047857"
  },

  // ---- Hero stats (optional; delete items or leave [] to hide) --
  stats: [
    { value: "7+", label: "years in QA" },
    { value: "4,200", label: "automated checks maintained" },
    { value: "-63%", label: "regression time cut" }
  ],

  // ---- About ---------------------------------------------------
  // Each string becomes its own paragraph.
  about: [
    "I'm a test automation engineer based in Pune, India. I started in manual QA, got tired of clicking the same buttons every sprint, and taught myself to automate them. Seven years later I design test strategy for teams of 5 to 50 engineers.",
    "My sweet spot is the boring-but-vital middle: stable locators, sensible test data, parallel runs and reports people actually read. I like turning a 3-hour nightly regression into a 20-minute pull-request check.",
    "Outside work I mentor new testers, write about test design, and lose to my niece at chess."
  ],
  // Small facts shown beside the about text.
  facts: [
    { label: "Location", value: "Pune, India (remote friendly)" },
    { label: "Focus", value: "UI, API & performance testing" },
    { label: "Languages", value: "English, Hindi, Marathi" }
  ],

  // ---- Skills --------------------------------------------------
  // level: 0–100. group: any heading you like; skills are grouped by it.
  skills: [
    { name: "Selenium WebDriver", level: 92, group: "UI automation" },
    { name: "Playwright", level: 88, group: "UI automation" },
    { name: "Cypress", level: 75, group: "UI automation" },
    { name: "REST Assured / Postman", level: 90, group: "API & performance" },
    { name: "k6 / JMeter", level: 72, group: "API & performance" },
    { name: "Contract testing (Pact)", level: 64, group: "API & performance" },
    { name: "Java", level: 85, group: "Languages" },
    { name: "TypeScript", level: 80, group: "Languages" },
    { name: "Python", level: 74, group: "Languages" },
    { name: "GitHub Actions / Jenkins", level: 86, group: "Delivery" },
    { name: "Docker", level: 70, group: "Delivery" },
    { name: "Test strategy & mentoring", level: 90, group: "Delivery" }
  ],

  // ---- Projects ------------------------------------------------
  // link: full URL, or "" to hide the link. tags power the filter buttons.
  projects: [
    {
      title: "Checkout Regression Suite",
      description:
        "Rebuilt a flaky 900-test UI suite for a retail checkout using the page-object pattern and API-seeded test data. Runtime fell from 3h 10m to 24m across 8 parallel workers.",
      tags: ["Playwright", "TypeScript", "CI/CD"],
      link: "https://example.com/projects/checkout-suite"
    },
    {
      title: "Contract Test Gate",
      description:
        "Introduced consumer-driven contract tests between 11 microservices so breaking API changes fail in the pull request instead of in staging.",
      tags: ["API", "Java"],
      link: "https://example.com/projects/contract-gate"
    },
    {
      title: "Flake Radar",
      description:
        "A small dashboard that scores every test by failure history and quarantines repeat offenders automatically. Cut false-red builds by 71% in one quarter.",
      tags: ["Python", "CI/CD", "Tooling"],
      link: "https://example.com/projects/flake-radar"
    },
    {
      title: "Load Test Playbook",
      description:
        "k6 scripts and a one-page runbook for testing a payments API at 2,000 requests per second before a festival sale.",
      tags: ["Performance", "API"],
      link: ""
    },
    {
      title: "Accessibility Smoke Checks",
      description:
        "Automated axe-based checks on 40 key pages, wired into nightly runs with a readable HTML report for designers.",
      tags: ["Playwright", "Accessibility"],
      link: "https://example.com/projects/a11y-smoke"
    },
    {
      title: "Test Data Factory",
      description:
        "A Java library that builds realistic, privacy-safe customer records on demand, replacing a shared and frequently broken staging database.",
      tags: ["Java", "Tooling"],
      link: ""
    }
  ],

  // ---- Experience timeline (newest first) ----------------------
  experience: [
    {
      period: "2023 — Present",
      role: "Senior Test Automation Engineer",
      company: "Northwind Commerce (fictional)",
      summary:
        "Own the automation strategy for web checkout and mobile APIs. Lead a guild of 6 SDETs and run monthly test-design clinics."
    },
    {
      period: "2020 — 2023",
      role: "Test Automation Engineer",
      company: "Bluepeak Fintech (fictional)",
      summary:
        "Built the API regression framework and moved nightly runs into GitHub Actions with parallel, containerised execution."
    },
    {
      period: "2018 — 2020",
      role: "QA Engineer",
      company: "Lumen Health Apps (fictional)",
      summary:
        "Started in manual testing, then automated the 120 most-run regression cases with Selenium and Java."
    },
    {
      period: "2017",
      role: "B.E. Computer Engineering",
      company: "Fictional Institute of Technology",
      summary: "Final-year project: a record-and-replay tool for web forms."
    }
  ],

  // ---- Contact -------------------------------------------------
  contactHeading: "Let's make your releases boring.",
  contactText:
    "Hiring for QA or SDET, or need a second pair of eyes on a flaky suite? Drop me a line — I reply within two working days.",
  email: "riya.sharma@example.com",
  // label is what visitors see; url is where it goes.
  links: [
    { label: "GitHub", url: "https://github.com/" },
    { label: "LinkedIn", url: "https://www.linkedin.com/" },
    { label: "Blog", url: "https://example.com/blog" }
  ],

  footerNote: "Built with the Aurora Portfolio template."
};
