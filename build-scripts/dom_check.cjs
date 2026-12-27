// Usage: node dom_check.cjs <html file> [base dir]  -> loads page in jsdom, runs scripts, prints errors + a few facts
const {JSDOM, VirtualConsole} = require('/tmp/jsd/node_modules/jsdom');
const fs = require('fs'), path = require('path');
const file = process.argv[2];
const vc = new VirtualConsole(); const errs = [];
vc.on('jsdomError', e => errs.push(String(e.message || e))); vc.on('error', e => errs.push('console.error: ' + e));
const dom = new JSDOM(fs.readFileSync(file, 'utf8'), {runScripts: 'dangerously', resources: 'usable', url: 'file://' + path.resolve(file), virtualConsole: vc, pretendToBeVisual: true,
  beforeParse(w) { w.ResizeObserver = class { observe() {} disconnect() {} }; w.IntersectionObserver = class { constructor(cb){this.cb=cb} observe(el){ this.cb([{isIntersecting:true,target:el}]) } unobserve(){} disconnect(){} };
    w.matchMedia = q => ({matches:false, media:q, addEventListener(){}, removeEventListener(){}, addListener(){}, removeListener(){}}); w.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, {get:()=>()=>{}}); w.scrollTo=()=>{}; }});
setTimeout(() => {
  const d = dom.window.document;
  console.log(JSON.stringify({errors: errs, title: d.title, text: d.body.textContent.replace(/\s+/g,' ').slice(0, 300),
    ...(process.argv[3] ? {probe: eval(process.argv[3])} : {})}, null, 1));
  process.exit(0);
}, 1500);
