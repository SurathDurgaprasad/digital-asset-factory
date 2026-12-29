/* Order page: re-checks the payment with the store server and shows fresh download links.
   Opening the page again (it can be bookmarked) gives new links. Ported from the cloud build. */
(function () {
  'use strict';
  const q = new URLSearchParams(location.search);
  const body = { razorpay_order_id: q.get('o') || '', razorpay_payment_id: q.get('p') || '', razorpay_signature: q.get('s') || '' };
  const $ = (id) => document.getElementById(id);
  const store = window.STORE || {};
  function help() {
    $('order-help').hidden = false;
    $('order-help').textContent = `Need help? ${store.SUPPORT_EMAIL ? `Email ${store.SUPPORT_EMAIL}` : 'Contact support'} with your payment ID ${body.razorpay_payment_id}.`;
  }
  let tries = 0;
  async function load() {
    if (!body.razorpay_order_id) {
      $('order-heading').textContent = 'No order found';
      $('order-message').textContent = 'Open the link from your checkout, or contact support.';
      help();
      return;
    }
    try {
      const r = await fetch('api/verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const b = await r.json();
      if (r.status === 409 && b.retry && tries++ < 6) {
        $('order-message').textContent = 'Your bank is still confirming the payment…';
        setTimeout(load, 4000);
        return;
      }
      if (!r.ok || !b.ok) throw new Error('We could not confirm this payment.');
      $('order-heading').textContent = 'Thank you. Your files are ready.';
      $('order-message').textContent = `Bookmark this page: it gives you fresh download links whenever you open it. Each link works for ${b.expiresInHours} hours.`;
      $('order-links').replaceChildren(...b.links.map((l) => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = l.url;
        a.className = 'btn';
        a.textContent = `Download ${l.name}`;
        li.append(a);
        return li;
      }));
      help();
    } catch (e) {
      $('order-heading').textContent = 'Payment not confirmed yet';
      $('order-message').textContent = `${e.message} If money left your account, email support with your payment ID and we will send your files or a refund.`;
      help();
    }
  }
  load();
})();
