import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FaCheck, FaCrown, FaArrowRight, FaSpinner } from 'react-icons/fa';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api';

const SubscriptionSuccess = () => {
  const [loading, setLoading] = useState(true);
  const [subscriptionData, setSubscriptionData] = useState(null);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    if (process.env.NODE_ENV === 'production') {
      setError("Les abonnements sont désactivés en production.");
      setLoading(false);
      return;
    }
    const sessionId = searchParams.get('session_id');
    if (sessionId) {
      verifySubscription(sessionId);
    } else {
      setError('Session ID manquant');
      setLoading(false);
    }
  }, [searchParams]);

  const verifySubscription = async (sessionId) => {
    try {
      const token = localStorage.getItem('token');
      const baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';
      const cleanUrl = baseUrl.replace(/\/+$/, '');
      
      const response = await fetch(`${cleanUrl}/stripe/verify-session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          session_id: sessionId
        })
      });

      if (!response.ok) {
        throw new Error('Failed to verify session');
      }

      const data = await response.json();
      setSubscriptionData(data);
    } catch (error) {
      if (process.env.NODE_ENV !== 'production') {
        // eslint-disable-next-line no-console
        console.error('Error verifying subscription:', error);
      }
      setError('Erreur lors de la vérification de l\'abonnement');
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = () => {
    navigate('/profile');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <FaSpinner className="animate-spin text-blue-600 text-4xl mx-auto mb-4" />
          <p className="text-gray-600">Vérification de votre abonnement...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-pink-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-8">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-red-600 text-2xl">✕</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-800 mb-4">Erreur</h1>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={() => navigate('/subscription')}
            className="bg-blue-600 text-white px-6 py-3 rounded-xl hover:bg-blue-700 transition-colors"
          >
            Retour aux abonnements
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="max-w-2xl mx-auto p-8 text-center"
      >
        <div className="bg-white rounded-2xl shadow-xl p-12">
          {/* Success Icon */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
            className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6"
          >
            <FaCheck className="text-green-600 text-3xl" />
          </motion.div>

          {/* Title */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-3xl font-bold text-gray-800 mb-4"
          >
            Abonnement activé avec succès !
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="text-gray-600 text-lg mb-8"
          >
            Félicitations ! Votre abonnement ViSanté est maintenant actif.
          </motion.p>

          {/* Subscription Details */}
          {subscriptionData && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 mb-8"
            >
              <div className="flex items-center justify-center gap-3 mb-4">
                <FaCrown className="text-yellow-500 text-xl" />
                <h3 className="text-xl font-bold text-gray-800">
                  Plan {subscriptionData.plan_name}
                </h3>
              </div>
              <div className="grid md:grid-cols-2 gap-4 text-sm">
                <div className="text-center">
                  <p className="text-gray-600">Montant</p>
                  <p className="font-bold text-lg">{subscriptionData.amount} DH</p>
                </div>
                <div className="text-center">
                  <p className="text-gray-600">Période</p>
                  <p className="font-bold text-lg">
                    {subscriptionData.interval === 'year' ? 'Annuel' : 'Mensuel'}
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {/* Features Unlocked */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="text-left mb-8"
          >
            <h4 className="text-lg font-bold text-gray-800 mb-4 text-center">
              Fonctionnalités débloquées :
            </h4>
            <ul className="space-y-2">
              <li className="flex items-center gap-3">
                <FaCheck className="text-green-500 w-4 h-4" />
                <span>Code QR sécurisé personnalisé</span>
              </li>
              <li className="flex items-center gap-3">
                <FaCheck className="text-green-500 w-4 h-4" />
                <span>Accès complet aux professionnels de santé</span>
              </li>
              <li className="flex items-center gap-3">
                <FaCheck className="text-green-500 w-4 h-4" />
                <span>Historique médical complet</span>
              </li>
              {subscriptionData?.plan_type === 'family' && (
                <li className="flex items-center gap-3">
                  <FaCheck className="text-green-500 w-4 h-4" />
                  <span>Gestion de jusqu'à 5 membres de famille</span>
                </li>
              )}
              <li className="flex items-center gap-3">
                <FaCheck className="text-green-500 w-4 h-4" />
                <span>Support client prioritaire</span>
              </li>
            </ul>
          </motion.div>

          {/* Action Button */}
          <motion.button
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleContinue}
            className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-8 py-4 rounded-xl font-medium hover:shadow-lg transition-all duration-200 flex items-center gap-3 mx-auto"
          >
            Accéder à mon profil
            <FaArrowRight className="w-4 h-4" />
          </motion.button>

          {/* Additional Info */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
            className="mt-8 text-sm text-gray-500"
          >
            <p>
              Un email de confirmation a été envoyé à votre adresse.
              Vous pouvez gérer votre abonnement à tout moment depuis votre profil.
            </p>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
};

export default SubscriptionSuccess;
