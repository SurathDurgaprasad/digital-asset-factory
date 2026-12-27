// Store settings. This is the only file you need to edit to go live.
window.STORE = {
  // 'demo'     : Buy buttons show a "checkout isn't live" message (what you see now).
  // 'razorpay' : real payments through the Worker in worker/ (Razorpay Checkout + automatic download links).
  // 'links'    : each Buy button opens a payment link you paste below (Instamojo, Gumroad, Razorpay Payment Link...).
  MODE: 'demo',
  BUSINESS_NAME: 'Digital Asset Factory',   // the legal or trading name on your invoices
  SUPPORT_EMAIL: '',                          // e.g. support@yourdomain.in, shown on the site and legal pages
  CITY: '',                                   // city for 'courts of …' in the terms, e.g. Hyderabad
  LEGAL_REVIEWED: false,                      // set true once you have read and approved the legal pages
  LINKS: { testlens: '', playwright: '', aurora: '', clearpath: '', smallbiz: '', 'b-qa': '', 'b-all': '' },
};
