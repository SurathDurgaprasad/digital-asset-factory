"""Sample content for the ClearPath Resume Kit.

Every person, employer, institute and figure below is fictional sample text.
Both the DOCX builder and the HTML builder read from this one file so the
three formats always carry the same content.
"""

NAME = "Arjun Mehta"
HEADLINE = "Senior Test Automation Engineer"
# Placeholder contact details: example.com addresses and a dummy number.
CONTACT = [
    "Bengaluru, IN",
    "+91 90000 00000",
    "arjun.mehta@example.com",
    "linkedin.com/in/arjun-example",
    "github.com/arjun-example",
]

SUMMARY = (
    "Senior Test Automation Engineer with 8 years of experience building UI, API and "
    "mobile test frameworks for fintech and retail platforms. Cut regression cycles from "
    "days to hours by moving suites into CI/CD pipelines, and coach teams on test design, "
    "flaky-test triage and shift-left quality. Comfortable owning automation strategy "
    "end to end, from framework architecture to release sign-off."
)

# (label, comma-separated skills) - plain text, no rating bars or icons.
SKILLS = [
    ("Languages", "Java, Python, TypeScript, SenseTalk, SQL"),
    ("UI and mobile", "Selenium WebDriver, Playwright, Appium, Eggplant Functional"),
    ("API and performance", "REST Assured, Postman, pytest, k6, JMeter"),
    ("CI/CD and tooling", "Jenkins, GitHub Actions, Docker, Git, Allure, Jira, TestRail"),
    ("Practices", "Test strategy, BDD (Cucumber), page object model, contract testing, "
                  "risk-based testing, Agile/Scrum"),
]

# Each role: title, employer, location, dates, bullets (action - tool - result).
EXPERIENCE = [
    {
        "title": "Senior Test Automation Engineer",
        "org": "Kestrel FinServe Pvt Ltd",
        "location": "Bengaluru",
        "dates": "Apr 2022 – Present",
        "bullets": [
            "Designed a Playwright + TypeScript framework for 3 web apps, replacing legacy "
            "Selenium scripts and cutting UI suite run time from 4 h to 55 min.",
            "Built 650+ REST Assured API tests running on every pull request in GitHub Actions, "
            "catching 38 contract-breaking changes before merge in 2025.",
            "Introduced a flaky-test quarantine and retry report in Allure, lowering the false "
            "failure rate from 14% to under 3% within two quarters.",
            "Led a team of 4 automation engineers; set code-review standards and ran fortnightly "
            "test-design clinics for 20+ developers.",
            "Partnered with DevOps to run tests in parallel Docker containers, reducing CI cost "
            "per build by 30%.",
        ],
    },
    {
        "title": "Test Automation Engineer",
        "org": "Bluepeak Retail Labs",
        "location": "Pune",
        "dates": "Jun 2019 – Mar 2022",
        "bullets": [
            "Automated 420 regression cases for Android and iOS checkout flows with Appium and "
            "Java, raising automated coverage from 35% to 80%.",
            "Created k6 load tests for the order API that exposed a connection-pool bottleneck, "
            "helping the team sustain 2,500 requests per second during the festive sale.",
            "Moved nightly regression into Jenkins pipelines with Slack alerts, shrinking defect "
            "feedback time from 2 days to 6 hours.",
            "Wrote SQL data-validation checks for the pricing service, preventing an estimated "
            "INR 12 lakh in mispriced orders.",
        ],
    },
    {
        "title": "QA Engineer",
        "org": "Tessellate Health Systems",
        "location": "Bengaluru",
        "dates": "Jul 2017 – May 2019",
        "bullets": [
            "Executed and maintained 300+ manual and Selenium test cases for a patient-records "
            "portal across 12 releases, with zero critical escapes to production.",
            "Converted 120 high-value manual cases into Eggplant Functional (SenseTalk) scripts, "
            "saving about 25 tester-hours per release.",
            "Logged and triaged 500+ defects in Jira with clear repro steps, cutting developer "
            "re-open rate by 40%.",
        ],
    },
]

PROJECTS = [
    {
        "name": "Open-source test data generator",
        "detail": "Python, Faker, pytest",
        "bullets": [
            "Built a CLI that generates locale-aware synthetic test data for Indian addresses "
            "and PAN-style IDs; used by 3 internal teams to remove production data from test runs.",
        ],
    },
    {
        "name": "Visual regression pipeline",
        "detail": "Playwright, GitHub Actions, Docker",
        "bullets": [
            "Set up screenshot-diff checks on 60 key pages with automatic baseline review, "
            "catching 15 layout regressions before release.",
        ],
    },
]

EDUCATION = [
    {
        "degree": "B.E. in Computer Science and Engineering",
        "org": "Kaveri Institute of Technology (fictional)",
        "location": "Bengaluru",
        "dates": "2013 – 2017",
        "note": "",
    },
]

CERTIFICATIONS = [
    "ISTQB Certified Tester – Advanced Level Test Automation Engineering (2023)",
    "ISTQB Certified Tester – Foundation Level (2018)",
    "AWS Certified Cloud Practitioner (2024)",
]

SAMPLE_NOTE = (
    "Sample content: Arjun Mehta, all employers, the institute and all figures are fictional. "
    "Replace this text with your own details and delete this line."
)
