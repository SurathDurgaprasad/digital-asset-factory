# Aurora Portfolio v1.0.0

An animated one-page portfolio template for software, QA and automation engineers and developers.
Plain HTML, CSS and JavaScript. No frameworks, no build step, no internet connection needed.

## What's in the box

```
portfolio-template/
├── index.html        Page structure (you rarely need to edit it)
├── css/style.css     All styles and colours
├── js/content.js     ALL your text, links, skills, projects and accent colour
├── js/main.js        Builds the page from content.js and runs the animations
├── assets/mark.svg   Logo mark and favicon
├── README.md         This guide
├── LICENSE.txt       Your licence
└── CHANGELOG.md      Version history
```

## Quick start

1. Unzip the folder.
2. Double-click `index.html`. It opens in your browser and works straight from your computer.
3. Open `js/content.js` in any text editor (VS Code, Notepad, TextEdit in plain-text mode).
4. Replace the sample details with your own, save, and refresh the browser.

The sample person, Riya Sharma, and every company and link in the sample are fictional.

## Editing your content (`js/content.js`)

Everything is in one object called `window.PORTFOLIO`. Keep the quotes around text and the commas between items.

| Field | What it does |
|---|---|
| `name`, `role`, `tagline`, `availability` | Hero text and the badge above your name |
| `typedRoles` | Phrases the hero types one after another |
| `pageTitle`, `pageDescription` | Browser tab title and search-engine description |
| `accent.dark`, `accent.light` | Your accent colour for each theme (see below) |
| `stats` | Up to 3–4 short numbers under the hero. Use `[]` to hide |
| `about` | List of paragraphs. The first one is shown larger |
| `facts` | Small label/value cards beside the about text |
| `skills` | `{ name, level (0–100), group }`. Skills are grouped into cards by `group` |
| `projects` | `{ title, description, tags, link }`. Use `link: ""` for no link. Tags create the filter buttons automatically |
| `experience` | Timeline items, newest first: `{ period, role, company, summary }` |
| `contactHeading`, `contactText`, `email` | Contact section and the copy-email button |
| `links` | `{ label, url }` buttons under the email (GitHub, LinkedIn, and so on) |
| `footerNote` | Short line in the footer |

Adding a project means copying one `{ ... }` block, pasting it after a comma, and changing the text.
Links must start with `https://`, `http://` or `mailto:`; anything else is ignored for safety.

If the page goes blank after an edit, a comma or quote is usually missing. Open the browser console
(F12, then Console) and it will point to the line.

## Changing colours

- **Accent colour:** set `accent.dark` and `accent.light` in `js/content.js`. Use a bright colour for dark
  and a deeper shade of the same colour for light, so text stays readable (aim for 4.5:1 contrast on the background;
  any online "contrast checker" will tell you).
- **Backgrounds, text and borders:** edit the variables at the top of `css/style.css`, in the
  `[data-theme="dark"]` and `[data-theme="light"]` blocks (`--bg`, `--surface`, `--text`, `--muted`, `--border`).
- **Aurora glow colours:** `--glow-1`, `--glow-2`, `--glow-3` in the same blocks.
- **Logo/favicon:** replace `assets/mark.svg` with your own SVG (keep the same file name, or update the two references in `index.html`).

## Light and dark theme

The page follows the visitor's system setting. The sun/moon button switches theme and remembers the choice
in the browser (`localStorage`). If storage is blocked, the toggle still works for that visit.

## Turning animations off

- Visitors who have **Reduce motion** turned on in their operating system get no animation at all, automatically.
- To switch animations off for **everyone**, open `js/main.js` and set `motion: false` in `AURORA_SETTINGS` at the top.
- To keep the aurora glow but drop the particle network, set `particles: false`.
- Typing speed: `typeSpeed` and `holdTime` in the same block.

## Publishing your site

The folder is a static site. Upload the contents of `portfolio-template/` anywhere that serves files.

**GitHub Pages**
1. Create a new repository and upload all files (so `index.html` is at the top level).
2. Go to Settings → Pages, choose "Deploy from a branch", pick `main` and `/ (root)`, and save.
3. Your site appears at `https://<your-username>.github.io/<repository>/` after a minute or two.

**Netlify (drag and drop)**
1. Sign in at Netlify and open the Sites page.
2. Drag the `portfolio-template` folder onto the drop area.
3. Netlify gives you a live address; you can add your own domain in its settings.

**Any other static host** (Cloudflare Pages, Vercel, an ordinary web host via FTP, an S3 bucket):
upload the files as they are. No server code, database or build command is needed.

## Browser support

Current versions of Chrome, Edge, Firefox and Safari (desktop and mobile), roughly the last two years of releases.
Older browsers still show all content; a few effects (frosted header, blended colours) simply look plainer.
JavaScript must be on, because the content is built from `content.js`.

## Accessibility notes

Semantic landmarks (header, nav, main, footer), a skip link, visible keyboard focus, 44px minimum touch targets,
screen-reader text for the typed effect and filter results, and colour contrast that meets WCAG AA in both
themes with the default palette. If you change colours, re-check contrast.

## Fonts

The template uses each device's own system fonts, so it loads instantly and works offline.
To use a web font, add its stylesheet link in `index.html` and change `--font-sans` in `css/style.css`.

## Licence

See `LICENSE.txt`. You may use the template for unlimited personal and client sites; you may not resell or
redistribute the template files themselves.
