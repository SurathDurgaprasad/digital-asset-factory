// The only place prices live for real payments. The storefront shows prices from site/index.html,
// but the amount charged always comes from here. Keep both in step when you change a price.
export const PRODUCTS = {
  testlens:   { name: 'TestLens v1.0.0',                 price: 1500, files: ['testlens-v1.0.0.zip'] },
  playwright: { name: 'Playwright Python Starter v1.0.0', price: 3000, files: ['playwright-python-starter-v1.0.0.zip'] },
  aurora:     { name: 'Aurora Portfolio v1.0.0',          price: 2000, files: ['aurora-portfolio-v1.0.0.zip'] },
  clearpath:  { name: 'ClearPath Resume Kit v1.0.0',      price: 300,  files: ['clearpath-resume-kit-v1.0.0.zip'] },
  smallbiz:   { name: 'SmallBiz Tracker v1.0.0',          price: 400,  files: ['smallbiz-tracker-v1.0.0.zip'] },
  'b-qa':     { name: 'QA Automation Bundle v1.0.0',      price: 3800, files: ['qa-automation-bundle-v1.0.0.zip'] },
  'b-all':    { name: 'Everything Bundle v1.0.0',         price: 5500, files: ['testlens-v1.0.0.zip', 'playwright-python-starter-v1.0.0.zip', 'aurora-portfolio-v1.0.0.zip', 'clearpath-resume-kit-v1.0.0.zip', 'smallbiz-tracker-v1.0.0.zip'] },
};
export const ALL_FILES = [...new Set(Object.values(PRODUCTS).flatMap(p => p.files))];
