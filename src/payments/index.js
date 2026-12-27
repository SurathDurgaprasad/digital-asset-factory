'use strict';
/**
 * Payment provider interface. This build ships NO live provider: every checkout is refused with
 * PAYMENTS_NOT_CONFIGURED. Keys are read from environment variables only and the secret key is
 * never stored on the returned object.
 *
 * To add a real provider later, implement { enabled, createCheckout(order), verifyWebhook(req) }
 * and return it from getPaymentProvider when its keys are present.
 */
const PAYMENT_ENV_VARS = ['PAYMENT_PROVIDER', 'PAYMENT_PUBLIC_KEY', 'PAYMENT_SECRET_KEY', 'PAYMENT_WEBHOOK_SECRET'];

const NOT_CONFIGURED = {
  ok: false,
  code: 'PAYMENTS_NOT_CONFIGURED',
  message: 'Payments not configured. Checkout is disabled in this build.',
};

function getPaymentProvider(env = process.env) {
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
    async verifyWebhook() {
      return { ...NOT_CONFIGURED };
    },
  };
}

module.exports = { getPaymentProvider, PAYMENT_ENV_VARS };
