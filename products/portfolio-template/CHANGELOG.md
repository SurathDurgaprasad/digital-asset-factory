# Changelog

## v1.0.0 — 2026-12-26

First release of Aurora Portfolio.

- One-page portfolio: sticky nav, hero, about, skills, projects, experience, contact, footer.
- All content in a single file: `js/content.js`.
- Animated hero: drifting aurora glow (CSS) and a particle network (canvas) that pauses when the tab is hidden or the hero is off-screen.
- Typed-role effect, scroll-reveal sections, animated skill bars.
- Project tag filters with screen-reader announcements.
- Experience timeline.
- Copy-email button with a fallback for older browsers and `file://`.
- Light and dark themes: follows the system setting, toggle remembers the choice.
- Every animation switches off under `prefers-reduced-motion`, or for everyone with one setting.
- Responsive down to 360px; keyboard and screen-reader friendly; system fonts only, no external requests.
