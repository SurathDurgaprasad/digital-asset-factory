'use strict';
/**
 * Payment provider interface. Checkout stays disabled (PAYMENTS_NOT_CONFIGURED) unless
 * PAYMENT_PROVIDER=razorpay and both Razorpay keys are set; any other provider name stays disabled.
 * Keys are read from environment variables only and the secret key is never stored on the
 * returned object.
 *
 * A provider implements { name, enabled, describe(), createCheckout(order),
 * verifyPayment(body), verifyWebhook(rawBody, signature) }. See ./razorpay.js.
 */
const { createRazorpayProvider } = require('./razorpay.js');

const PAYMENT_ENV_VARS = ['PAYMENT_PROVIDER', 'PAYMENT_PUBLIC_KEY', 'PAYMENT_SECRET_KEY', 'PAYMENT_WEBHOOK_SECRET'];

const NOT_CONFIGURED = {
  ok: false,
  code: 'PAYMENTS_NOT_CONFIGURED',
  message: 'Payments not configured. Checkout is disabled in this build.',
};

function getPaymentProvider(env = process.env, { fetch } = {}) {
  if (env.PAYMENT_PROVIDER === 'razorpay' && env.PAYMENT_PUBLIC_KEY && env.PAYMENT_SECRET_KEY) {
    return createRazorpayProvider({
      keyId: env.PAYMENT_PUBLIC_KEY,
      keySecret: env.PAYMENT_SECRET_KEY,
      webhookSecret: env.PAYMENT_WEBHOOK_SECRET,
      ...(fetch ? { fetch } : {}),
    });
  }
  const providerName = env.PAYMENT_PROVIDER || null;
  const configuredKeys = Boolean(env.PAYMENT_PUBLIC_KEY && env.PAYMENT_SECRET_KEY);
  const publicKey = env.PAYMENT_PUBLIC_KEY || null;

  return {
    name: providerName || 'disabled',
    enabled: false,
    configuredKeys,
    describe() {
      return { name: providerName || 'disabled', enabled: false, configuredKeys, publicKeySet: Boolean(publicKey) };
    },
    async createCheckout(/* { orderId, amountInr, items } */) {
      return { ...NOT_CONFIGURED };
    },
    async verifyPayment() {
      return { ...NOT_CONFIGURED };
    },
    verifyWebhook() {
      return { ...NOT_CONFIGURED };
    },
  };
}

module.exports = { getPaymentProvider, PAYMENT_ENV_VARS };
