# Contributing

Thanks for helping. Bug reports, template ideas and pull requests are all welcome.

## Report a problem or suggest a template

Open an issue at https://github.com/SurathDurgaprasad/digital-asset-factory/issues. For a file that
will not open, say which template, which file and which app (and version) you used.

## Make a change

1. Fork the repository and create a branch.
2. Set up as in the README (`pip install -r requirements.txt`, then `npm run build:assets`).
3. Change a builder in `build/factory/`, the catalogue in `config/catalog.json`, the Playwright
   starter in `templates/playwright-starter/` or the site in `site/`.
4. Run `npm run test:node`, `npm run test:py` and `npm run check:site -- --built`. If you have
   Playwright installed, run `npm run test:e2e` and `npm run test:starter` too.
5. Open a pull request that says what changed and how you checked it.

## Rules for sample data

- Every person, company, email and phone number in a template must be made up: emails end in
  `example.com`, phone numbers follow `+91 90000 000XX`. A test checks every built file.
- Show only what a template really does: no invented reviews, download counts or user numbers on
  the site.
- If you add an AI feature, it must use the visitor's own API key, keep the key in their browser
  and never send it anywhere but the AI provider.

By contributing you agree that your contribution is released under the MIT licence of this project.
