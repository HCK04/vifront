import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  FaCrown,
  FaUsers,
  FaUser,
  FaCalendarAlt,
  FaCreditCard,
  FaHistory,
  FaDownload,
  FaExclamationTriangle,
  FaSpinner,
  FaCheck,
  FaTimes
} from 'react-icons/fa';
import stripeService from '../services/stripe';

const SubscriptionManagement = ({ user, onSubscriptionUpdate }) => {
  const [subscriptionDetails, setSubscriptionDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (user?.id) {
      loadSubscriptionDetails();
    }
  }, [user]);

  const loadSubscriptionDetails = async () => {
    try {
      setLoading(true);
      const details = await stripeService.getSubscriptionDetails(user.id);
      setSubscriptionDetails(details);
    } catch (error) {
      console.error('Error loading subscription details:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelSubscription = async () => {
    if (!subscriptionDetails?.stripe_subscription_id) return;

    const confirmed = window.confirm(
      'Êtes-vous sûr de vouloir annuler votre abonnement ? Vous conserverez l\'accès jusqu\'à la fin de votre période de facturation.'
    );

    if (!confirmed) return;

    try {
      setActionLoading(true);
      await stripeService.cancelSubscription(subscriptionDetails.stripe_subscription_id);
      await loadSubscriptionDetails();
      if (onSubscriptionUpdate) onSubscriptionUpdate();
    } catch (error) {
      console.error('Error canceling subscription:', error);
      alert('Erreur lors de l\'annulation: ' + error.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleManageBilling = async () => {
    if (!subscriptionDetails?.stripe_customer_id) return;

    try {
      setActionLoading(true);
      const portalUrl = await stripeService.getCustomerPortalUrl(subscriptionDetails.stripe_customer_id);
      window.open(portalUrl, '_blank');
    } catch (error) {
      console.error('Error opening customer portal:', error);
      alert('Erreur lors de l\'ouverture du portail client: ' + error.message);
    } finally {
      setActionLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      active: { color: 'green', text: 'Actif', icon: FaCheck },
      canceled: { color: 'red', text: 'Annulé', icon: FaTimes },
      past_due: { color: 'yellow', text: 'Impayé', icon: FaExclamationTriangle },
      incomplete: { color: 'gray', text: 'Incomplet', icon: FaSpinner }
    };

    const config = statusConfig[status] || statusConfig.incomplete;
    const Icon = config.icon;

    return (
      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-${config.color}-100 text-${config.color}-700`}>
        <Icon className="w-3 h-3" />
        {config.text}
      </span>
    );
  };

  const getPlanIcon = (planType) => {
    return planType === 'family' ? FaUsers : FaUser;
  };

  const getPlanName = (planType, interval) => {
    const base = planType === 'family' ? 'Famille' : 'Basic';
    const period = interval === 'year' ? 'Annuel' : 'Mensuel';
    return `${base} ${period}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <FaSpinner className="animate-spin text-blue-600 text-2xl mr-3" />
        <span className="text-gray-600">Chargement de votre abonnement...</span>
      </div>
    );
  }

  if (!subscriptionDetails || !subscriptionDetails.is_subscribed) {
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <FaCreditCard className="text-gray-400 text-2xl" />
        </div>
        <h3 className="text-xl font-bold text-gray-800 mb-2">Aucun abonnement actif</h3>
        <p className="text-gray-600 mb-6">
          Souscrivez à un plan pour accéder à toutes les fonctionnalités de ViSanté
        </p>
      </div>
    );
  }

  const PlanIcon = getPlanIcon(subscriptionDetails.subscription_type);

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
                <PlanIcon className="text-2xl" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">
                  {getPlanName(subscriptionDetails.subscription_type, subscriptionDetails.billing_interval)}
                </h2>
                <p className="text-blue-100">
                  {stripeService.formatPrice(subscriptionDetails.amount)} / {subscriptionDetails.billing_interval === 'year' ? 'an' : 'mois'}
                </p>
              </div>
            </div>
            <div className="text-right">
              {getStatusBadge(subscriptionDetails.status)}
              {subscriptionDetails.subscription_type === 'family' && (
                <div className="mt-2">
                  <FaCrown className="inline text-yellow-300 mr-1" />
                  <span className="text-sm">Jusqu'à 5 membres</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Subscription Details */}
        <div className="p-8">
          <div className="grid md:grid-cols-2 gap-8">
            {/* Billing Information */}
            <div>
              <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                <FaCreditCard className="text-blue-600" />
                Informations de facturation
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Prochaine facturation:</span>
                  <span className="font-medium">
                    {subscriptionDetails.current_period_end 
                      ? formatDate(subscriptionDetails.current_period_end)
                      : 'N/A'
                    }
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Montant:</span>
                  <span className="font-medium">
                    {stripeService.formatPrice(subscriptionDetails.amount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Période:</span>
                  <span className="font-medium">
                    {subscriptionDetails.billing_interval === 'year' ? 'Annuelle' : 'Mensuelle'}
                  </span>
                </div>
                {subscriptionDetails.trial_end && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Fin d'essai:</span>
                    <span className="font-medium text-green-600">
                      {formatDate(subscriptionDetails.trial_end)}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Usage Information */}
            <div>
              <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                <FaHistory className="text-blue-600" />
                Utilisation
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Abonné depuis:</span>
                  <span className="font-medium">
                    {subscriptionDetails.created_at 
                      ? formatDate(subscriptionDetails.created_at)
                      : 'N/A'
                    }
                  </span>
                </div>
                {subscriptionDetails.subscription_type === 'family' && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Membres de famille:</span>
                    <span className="font-medium">
                      {subscriptionDetails.family_members_count || 0} / 5
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-600">Statut:</span>
                  {getStatusBadge(subscriptionDetails.status)}
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-8 pt-6 border-t border-gray-200">
            <div className="flex flex-wrap gap-4">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleManageBilling}
                disabled={actionLoading}
                className="flex-1 min-w-[200px] bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-xl font-medium hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2"
              >
                {actionLoading ? (
                  <FaSpinner className="animate-spin w-4 h-4" />
                ) : (
                  <FaCreditCard className="w-4 h-4" />
                )}
                Gérer la facturation
              </motion.button>

              {subscriptionDetails.status === 'active' && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleCancelSubscription}
                  disabled={actionLoading}
                  className="flex-1 min-w-[200px] bg-red-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-red-700 transition-all duration-200 flex items-center justify-center gap-2"
                >
                  <FaTimes className="w-4 h-4" />
                  Annuler l'abonnement
                </motion.button>
              )}
            </div>
          </div>

          {/* Cancellation Notice */}
          {subscriptionDetails.cancel_at_period_end && (
            <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-xl p-4">
              <div className="flex items-center gap-2 text-yellow-800">
                <FaExclamationTriangle className="w-5 h-5" />
                <div>
                  <p className="font-medium">Abonnement en cours d'annulation</p>
                  <p className="text-sm">
                    Votre abonnement sera annulé le {formatDate(subscriptionDetails.current_period_end)}.
                    Vous conserverez l'accès jusqu'à cette date.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SubscriptionManagement;
