// Fills names and contact details from ../config.js and shows the draft banner until LEGAL_REVIEWED is true.
(function () {
  const c = Object.assign({ BUSINESS_NAME: 'Greenbar', SUPPORT_EMAIL: '', CITY: '', LEGAL_REVIEWED: false }, window.STORE || {});
  const fill = (sel, v, blank) => document.querySelectorAll(sel).forEach((e) => { e.textContent = v || blank; });
  fill('[data-name]', c.BUSINESS_NAME, 'Greenbar');
  fill('[data-mail]', c.SUPPORT_EMAIL, '[support email]');
  fill('[data-city]', c.CITY, '[your city]');
  const d = document.querySelector('.draft');
  if (d && c.LEGAL_REVIEWED) d.remove();
})();
