import React, { useState, useEffect } from 'react';
import { FaCookie, FaTimes } from 'react-icons/fa';

const CookieConsent = () => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Check if user has already made a choice
    const cookieConsent = localStorage.getItem('cookieConsent');
    if (!cookieConsent) {
      // Show popup after a short delay
      const timer = setTimeout(() => {
        setIsVisible(true);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem('cookieConsent', 'accepted');
    setIsVisible(false);
  };

  const handleDecline = () => {
    localStorage.setItem('cookieConsent', 'declined');
    setIsVisible(false);
  };

  const handleClose = () => {
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 pointer-events-none">
      <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 max-w-md w-full pointer-events-auto transform transition-all duration-500 ease-out animate-in slide-in-from-bottom-4">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-full">
                <FaCookie className="h-5 w-5 text-blue-600" />
              </div>
              <h3 className="text-lg font-bold text-gray-900">
                Nous utilisons des cookies
              </h3>
            </div>
            <button
              onClick={handleClose}
              className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
              aria-label="Fermer"
            >
              <FaTimes className="h-4 w-4" />
            </button>
          </div>

          {/* Content */}
          <p className="text-gray-600 text-sm mb-6 leading-relaxed">
            Nous utilisons des cookies pour améliorer votre expérience sur Vi-santé, 
            analyser le trafic et personnaliser le contenu. Vous pouvez choisir d'accepter 
            ou de refuser l'utilisation de ces cookies.
          </p>

          {/* Buttons */}
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleAccept}
              className="flex-1 bg-blue-600 text-white px-4 py-3 rounded-xl font-semibold hover:bg-blue-700 transition-all duration-200 hover:scale-[1.02] shadow-lg"
            >
              Accepter les cookies
            </button>
            <button
              onClick={handleDecline}
              className="flex-1 bg-gray-100 text-gray-700 px-4 py-3 rounded-xl font-semibold hover:bg-gray-200 transition-all duration-200 hover:scale-[1.02] border border-gray-300"
            >
              Refuser
            </button>
          </div>

          {/* Additional info */}
          <div className="mt-4 pt-4 border-t border-gray-100">
            <p className="text-xs text-gray-500 text-center">
              Vous pouvez modifier vos préférences à tout moment dans les paramètres.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CookieConsent;
