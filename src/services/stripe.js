/*
  Stripe removed: this file is now a minimal stub to keep imports working without
  bundling any Stripe SDK or making any network calls.
*/

// Subscription plans configuration
export const SUBSCRIPTION_PLANS = {};

// Stripe service class
const stripeService = {
  // No-op helpers
  async createSubscription() { throw new Error('Abonnements désactivés.'); },
  async cancelSubscription() { throw new Error('Abonnements désactivés.'); },
  async getCustomerPortalUrl() { throw new Error('Abonnements désactivés.'); },
  async getSubscriptionDetails() { return { is_subscribed: false }; },
  formatPrice(amount, currency = 'MAD') {
    return new Intl.NumberFormat('fr-MA', { style: 'currency', currency, minimumFractionDigits: 0 }).format(amount || 0);
  },
  getPlan() { return null; },
  getAllPlans() { return SUBSCRIPTION_PLANS; },
};

export default stripeService;
