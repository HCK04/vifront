import React from 'react';
import { motion } from 'framer-motion';
import { FaTimes, FaArrowLeft, FaQuestionCircle } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';

const SubscriptionCancel = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="max-w-2xl mx-auto p-8 text-center"
      >
        <div className="bg-white rounded-2xl shadow-xl p-12">
          {/* Cancel Icon */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
            className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6"
          >
            <FaTimes className="text-gray-600 text-3xl" />
          </motion.div>

          {/* Title */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-3xl font-bold text-gray-800 mb-4"
          >
            Abonnement annulé
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="text-gray-600 text-lg mb-8"
          >
            Votre processus d'abonnement a été annulé. Aucun paiement n'a été effectué.
          </motion.p>

          {/* Info Box */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-blue-50 rounded-xl p-6 mb-8"
          >
            <div className="flex items-center justify-center gap-3 mb-3">
              <FaQuestionCircle className="text-blue-600 text-xl" />
              <h3 className="text-lg font-bold text-blue-800">
                Besoin d'aide ?
              </h3>
            </div>
            <p className="text-blue-700 text-sm">
              Si vous avez rencontré un problème ou si vous avez des questions sur nos plans,
              n'hésitez pas à nous contacter. Notre équipe est là pour vous aider.
            </p>
          </motion.div>

          {/* Action Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="flex flex-col sm:flex-row gap-4 justify-center"
          >
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => navigate('/subscription')}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-xl font-medium hover:shadow-lg transition-all duration-200"
            >
              Voir les plans
            </motion.button>
            
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => navigate(-1)}
              className="bg-gray-100 text-gray-700 px-6 py-3 rounded-xl font-medium hover:bg-gray-200 transition-all duration-200 flex items-center gap-2 justify-center"
            >
              <FaArrowLeft className="w-4 h-4" />
              Retour
            </motion.button>
          </motion.div>

          {/* Contact Info */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
            className="mt-8 text-sm text-gray-500"
          >
            <p>
              Questions ? Contactez-nous à{' '}
              <a href="mailto:support@visante.ma" className="text-blue-600 hover:underline">
                support@visante.ma
              </a>
            </p>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
};

export default SubscriptionCancel;
