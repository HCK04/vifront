import { loadStripe } from '@stripe/stripe-js';

// Initialize Stripe with your publishable key
// In production, this should be in environment variables
const stripePromise = loadStripe(process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY || 'pk_test_your_stripe_publishable_key_here');

// Subscription plans configuration
export const SUBSCRIPTION_PLANS = {
  BASIC_MONTHLY: {
    id: 'basic_monthly',
    name: 'Basic Mensuel',
    price: 9,
    currency: 'MAD',
    interval: 'month',
    description: 'Accès complet aux fonctionnalités de base',
    features: [
      'Profil patient complet',
      'Prise de rendez-vous',
      'Historique médical',
      'Code QR sécurisé',
      'Support client'
    ]
  },
  FAMILY_MONTHLY: {
    id: 'family_monthly',
    name: 'Famille Mensuel',
    price: 19,
    currency: 'MAD',
    interval: 'month',
    description: 'Toutes les fonctionnalités + gestion familiale',
    features: [
      'Toutes les fonctionnalités Basic',
      'Jusqu\'à 5 membres de famille',
      'Gestion centralisée des profils',
      'Historique médical familial',
      'Notifications familiales',
      'Support prioritaire'
    ]
  },
  BASIC_YEARLY: {
    id: 'basic_yearly',
    name: 'Basic Annuel',
    price: 108,
    currency: 'MAD',
    interval: 'year',
    description: 'Plan Basic avec 2 mois gratuits',
    originalPrice: 108, // 9 * 12 = 108
    savings: 0,
    features: [
      'Profil patient complet',
      'Prise de rendez-vous',
      'Historique médical',
      'Code QR sécurisé',
      'Support client',
      'Facturation annuelle'
    ]
  },
  FAMILY_YEARLY: {
    id: 'family_yearly',
    name: 'Famille Annuel',
    price: 215,
    currency: 'MAD',
    interval: 'year',
    description: 'Plan Famille avec 13 DH d\'économies',
    originalPrice: 228, // 19 * 12 = 228
    savings: 13,
    features: [
      'Toutes les fonctionnalités Basic',
      'Jusqu\'à 5 membres de famille',
      'Gestion centralisée des profils',
      'Historique médical familial',
      'Notifications familiales',
      'Support prioritaire',
      'Facturation annuelle',
      '13 DH d\'économies'
    ]
  }
};

// Stripe service class
class StripeService {
  constructor() {
    this.stripe = null;
    this.init();
  }

  async init() {
    this.stripe = await stripePromise;
  }

  async getStripe() {
    if (!this.stripe) {
      await this.init();
    }
    return this.stripe;
  }

  // Create checkout session for subscription
  async createCheckoutSession(planId, userId, userEmail) {
    try {
      const baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';
      const cleanUrl = baseUrl.replace(/\/+$/, ''); // Remove all trailing slashes
      const response = await fetch(`${cleanUrl}/stripe/create-checkout-session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          plan_id: planId,
          user_id: userId,
          user_email: userEmail,
          success_url: `${window.location.origin}/subscription/success`,
          cancel_url: `${window.location.origin}/subscription/cancel`
        })
      });

      const session = await response.json();
      
      if (!response.ok) {
        throw new Error(session.message || 'Failed to create checkout session');
      }

      return session;
    } catch (error) {
      console.error('Error creating checkout session:', error);
      throw error;
    }
  }

  // Redirect to Stripe Checkout
  async redirectToCheckout(sessionId) {
    const stripe = await this.getStripe();
    const { error } = await stripe.redirectToCheckout({
      sessionId: sessionId
    });

    if (error) {
      console.error('Stripe redirect error:', error);
      throw error;
    }
  }

  // Create subscription
  async createSubscription(planId, userId, userEmail) {
    try {
      const session = await this.createCheckoutSession(planId, userId, userEmail);
      await this.redirectToCheckout(session.id);
    } catch (error) {
      console.error('Error creating subscription:', error);
      throw error;
    }
  }

  // Cancel subscription
  async cancelSubscription(subscriptionId) {
    try {
      const baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';
      const cleanUrl = baseUrl.replace(/\/+$/, '');
      const response = await fetch(`${cleanUrl}/stripe/cancel-subscription`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          subscription_id: subscriptionId
        })
      });

      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.message || 'Failed to cancel subscription');
      }

      return result;
    } catch (error) {
      console.error('Error canceling subscription:', error);
      throw error;
    }
  }

  // Get customer portal URL
  async getCustomerPortalUrl(customerId) {
    try {
      const baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';
      const cleanUrl = baseUrl.replace(/\/+$/, '');
      const response = await fetch(`${cleanUrl}/stripe/customer-portal`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          customer_id: customerId,
          return_url: window.location.origin
        })
      });

      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.message || 'Failed to get customer portal URL');
      }

      return result.url;
    } catch (error) {
      console.error('Error getting customer portal URL:', error);
      throw error;
    }
  }

  // Get subscription details
  async getSubscriptionDetails(userId) {
    try {
      const baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';
      const cleanUrl = baseUrl.replace(/\/+$/, '');
      const response = await fetch(`${cleanUrl}/stripe/subscription-details/${userId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.message || 'Failed to get subscription details');
      }

      return result;
    } catch (error) {
      console.error('Error getting subscription details:', error);
      throw error;
    }
  }

  // Format price for display
  formatPrice(amount, currency = 'MAD') {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 0
    }).format(amount);
  }

  // Get plan by ID
  getPlan(planId) {
    return Object.values(SUBSCRIPTION_PLANS).find(plan => plan.id === planId);
  }

  // Get all plans
  getAllPlans() {
    return SUBSCRIPTION_PLANS;
  }
}

// Export singleton instance
const stripeService = new StripeService();
export default stripeService;
