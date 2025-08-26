import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  FaCrown,
  FaUsers,
  FaUser,
  FaCheck,
  FaSpinner,
  FaCreditCard,
  FaCalendarAlt,
  FaTag
} from 'react-icons/fa';
import stripeService, { SUBSCRIPTION_PLANS } from '../services/stripe';

const SubscriptionPlans = ({ user, onSubscriptionUpdate }) => {
  const [loading, setLoading] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [billingCycle, setBillingCycle] = useState('monthly'); // 'monthly' or 'yearly'

  const handleSubscribe = async (planId) => {
    if (!user?.id || !user?.email) {
      alert('Informations utilisateur manquantes');
      return;
    }

    setLoading(true);
    setSelectedPlan(planId);

    try {
      await stripeService.createSubscription(planId, user.id, user.email);
    } catch (error) {
      console.error('Subscription error:', error);
      alert('Erreur lors de la création de l\'abonnement: ' + error.message);
    } finally {
      setLoading(false);
      setSelectedPlan(null);
    }
  };

  const getPlansForCycle = () => {
    if (billingCycle === 'yearly') {
      return [SUBSCRIPTION_PLANS.BASIC_YEARLY, SUBSCRIPTION_PLANS.FAMILY_YEARLY];
    }
    return [SUBSCRIPTION_PLANS.BASIC_MONTHLY, SUBSCRIPTION_PLANS.FAMILY_MONTHLY];
  };

  const PlanCard = ({ plan, isPopular = false }) => {
    const isCurrentPlan = user?.subscription_type === plan.id.split('_')[0];
    const isLoading = loading && selectedPlan === plan.id;

    return (
      <motion.div
        whileHover={{ scale: 1.02 }}
        className={`relative bg-white rounded-2xl shadow-lg border-2 p-8 ${
          isPopular 
            ? 'border-gradient-to-r from-yellow-400 to-orange-500 ring-2 ring-yellow-400' 
            : 'border-gray-200 hover:border-blue-300'
        } ${isCurrentPlan ? 'ring-2 ring-green-500' : ''}`}
      >
        {isPopular && (
          <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
            <span className="bg-gradient-to-r from-yellow-400 to-orange-500 text-white px-4 py-1 rounded-full text-sm font-bold flex items-center gap-1">
              <FaCrown className="w-3 h-3" />
              Plus populaire
            </span>
          </div>
        )}

        {isCurrentPlan && (
          <div className="absolute -top-4 right-4">
            <span className="bg-green-500 text-white px-3 py-1 rounded-full text-xs font-bold">
              Actuel
            </span>
          </div>
        )}

        <div className="text-center mb-6">
          <div className={`w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center ${
            plan.id.includes('family') 
              ? 'bg-gradient-to-r from-purple-500 to-pink-500' 
              : 'bg-gradient-to-r from-blue-500 to-indigo-500'
          }`}>
            {plan.id.includes('family') ? (
              <FaUsers className="text-white text-2xl" />
            ) : (
              <FaUser className="text-white text-2xl" />
            )}
          </div>
          
          <h3 className="text-2xl font-bold text-gray-800 mb-2">{plan.name}</h3>
          <p className="text-gray-600 text-sm mb-4">{plan.description}</p>
          
          <div className="mb-4">
            <div className="flex items-center justify-center gap-2">
              <span className="text-4xl font-bold text-gray-800">
                {stripeService.formatPrice(plan.price)}
              </span>
              <span className="text-gray-500">
                /{plan.interval === 'month' ? 'mois' : 'an'}
              </span>
            </div>
            
            {plan.savings > 0 && (
              <div className="mt-2">
                <span className="text-green-600 text-sm font-medium flex items-center justify-center gap-1">
                  <FaTag className="w-3 h-3" />
                  Économisez {stripeService.formatPrice(plan.savings)}
                </span>
                <span className="text-gray-400 line-through text-sm">
                  {stripeService.formatPrice(plan.originalPrice)}
                </span>
              </div>
            )}
          </div>
        </div>

        <ul className="space-y-3 mb-8">
          {plan.features.map((feature, index) => (
            <li key={index} className="flex items-center gap-3">
              <FaCheck className="text-green-500 w-4 h-4 flex-shrink-0" />
              <span className="text-gray-700 text-sm">{feature}</span>
            </li>
          ))}
        </ul>

        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => handleSubscribe(plan.id)}
          disabled={loading || isCurrentPlan}
          className={`w-full py-3 px-6 rounded-xl font-medium transition-all duration-200 flex items-center justify-center gap-2 ${
            isCurrentPlan
              ? 'bg-green-100 text-green-700 cursor-not-allowed'
              : isPopular
                ? 'bg-gradient-to-r from-yellow-400 to-orange-500 text-white hover:shadow-lg'
                : 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:shadow-lg'
          }`}
        >
          {isLoading ? (
            <>
              <FaSpinner className="animate-spin w-4 h-4" />
              Traitement...
            </>
          ) : isCurrentPlan ? (
            'Plan actuel'
          ) : (
            <>
              <FaCreditCard className="w-4 h-4" />
              Choisir ce plan
            </>
          )}
        </motion.button>
      </motion.div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="text-center mb-12">
        <h2 className="text-4xl font-bold text-gray-800 mb-4">
          Choisissez votre abonnement
        </h2>
        <p className="text-gray-600 text-lg mb-8">
          Accédez à toutes les fonctionnalités de ViSanté avec nos plans flexibles
        </p>

        {/* Billing Cycle Toggle */}
        <div className="inline-flex bg-gray-100 rounded-xl p-1 mb-8">
          <button
            onClick={() => setBillingCycle('monthly')}
            className={`px-6 py-2 rounded-lg font-medium transition-all duration-200 flex items-center gap-2 ${
              billingCycle === 'monthly'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            <FaCalendarAlt className="w-4 h-4" />
            Mensuel
          </button>
          <button
            onClick={() => setBillingCycle('yearly')}
            className={`px-6 py-2 rounded-lg font-medium transition-all duration-200 flex items-center gap-2 ${
              billingCycle === 'yearly'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            <FaCalendarAlt className="w-4 h-4" />
            Annuel
            <span className="bg-green-100 text-green-700 px-2 py-1 rounded-full text-xs font-bold">
              Économies
            </span>
          </button>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
        {getPlansForCycle().map((plan, index) => (
          <PlanCard
            key={plan.id}
            plan={plan}
            isPopular={index === 1} // Family plan is popular
          />
        ))}
      </div>

      <div className="text-center mt-12">
        <div className="bg-blue-50 rounded-xl p-6 max-w-2xl mx-auto">
          <h3 className="text-lg font-bold text-blue-800 mb-2">
            Garantie de satisfaction
          </h3>
          <p className="text-blue-700 text-sm">
            Essayez ViSanté sans risque. Annulez à tout moment depuis votre espace client.
            Paiement sécurisé par Stripe.
          </p>
        </div>
      </div>
    </div>
  );
};

export default SubscriptionPlans;
