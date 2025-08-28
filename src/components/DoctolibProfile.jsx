import React, { useState } from 'react';
import { 
  FaUser, 
  FaMapMarkerAlt, 
  FaPhone, 
  FaCreditCard, 
  FaParking, 
  FaSubway,
  FaBus,
  FaCheckCircle,
  FaStethoscope
} from 'react-icons/fa';

const DoctolibProfile = () => {
  const [activeTab, setActiveTab] = useState('essentiel');

  // Dummy data
  const doctorData = {
    name: "Dr Khoa Luat NGUYEN",
    specialty: "Médecin généraliste",
    address: "121 Rue de l'Ouest, 75014 Paris",
    transport: {
      metro: "Metro Plaisance (ligne 13)",
      bus: "Bus (62, 88)"
    },
    parking: "10 Rue des Suisses, Paris",
    tariffs: "Conventionné secteur 1",
    payments: "Chèques, espèces, carte bancaire",
    expertise: "Allergie respiratoire",
    profileImage: null
  };

  const tabs = [
    { id: 'essentiel', label: "L'essentiel" },
    { id: 'carte', label: 'Carte' },
    { id: 'presentation', label: 'Présentation' },
    { id: 'horaires', label: 'Horaires' },
    { id: 'tarifs', label: 'Tarifs' }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <div className="flex items-center">
              <div className="w-32 h-8 bg-blue-600 rounded flex items-center justify-center">
                <span className="text-white font-bold text-lg">Doctolib</span>
              </div>
            </div>

            {/* Navigation */}
            <nav className="hidden md:flex space-x-8">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-2 text-sm font-medium transition-colors ${
                    activeTab === tab.id
                      ? 'text-blue-600 border-b-2 border-blue-600'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>

            {/* Login & Help */}
            <div className="flex items-center space-x-4">
              <button className="text-sm text-gray-600 hover:text-gray-900">
                Aide
              </button>
              <button className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700">
                Se connecter
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center space-x-6">
            {/* Profile Image */}
            <div className="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
              {doctorData.profileImage ? (
                <img
                  src={doctorData.profileImage}
                  alt={doctorData.name}
                  className="w-full h-full object-cover rounded-full"
                />
              ) : (
                <FaUser className="w-12 h-12 text-blue-600" />
              )}
            </div>

            {/* Doctor Info */}
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {doctorData.name}
              </h1>
              <p className="text-lg text-gray-600">
                {doctorData.specialty}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Tabs */}
      <div className="md:hidden bg-white border-b border-gray-200">
        <div className="flex overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-shrink-0 px-4 py-3 text-sm font-medium whitespace-nowrap ${
                activeTab === tab.id
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'essentiel' && (
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Left Column - Main Info */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* Tarifs et remboursement */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Tarifs et remboursement
                </h3>
                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <FaCheckCircle className="w-4 h-4 text-green-500" />
                    <span className="text-gray-700">{doctorData.tariffs}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <FaCheckCircle className="w-4 h-4 text-green-500" />
                    <span className="text-gray-700">Carte Vitale acceptée</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <FaCheckCircle className="w-4 h-4 text-green-500" />
                    <span className="text-gray-700">Tiers payant : Sécurité sociale</span>
                  </div>
                </div>
                <button className="mt-4 text-blue-600 text-sm hover:text-blue-800">
                  Voir les tarifs
                </button>
              </div>

              {/* Moyens de paiement */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Moyens de paiement
                </h3>
                <div className="flex items-center space-x-2">
                  <FaCreditCard className="w-4 h-4 text-gray-500" />
                  <span className="text-gray-700">{doctorData.payments}</span>
                </div>
              </div>

              {/* Expertises et actes */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Expertises et actes
                </h3>
                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center px-3 py-2 rounded-full text-sm font-medium bg-blue-50 text-blue-700 border border-blue-200">
                    <FaStethoscope className="w-3 h-3 mr-2" />
                    {doctorData.expertise}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column - Summary Card */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 sticky top-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  En résumé
                </h3>
                
                <div className="space-y-4 mb-6">
                  <div className="flex items-center space-x-2">
                    <FaCheckCircle className="w-4 h-4 text-green-500" />
                    <span className="text-sm text-gray-700">Accepte de nouveaux patients</span>
                  </div>
                  
                  <div className="flex items-start space-x-2">
                    <FaMapMarkerAlt className="w-4 h-4 text-gray-500 mt-0.5" />
                    <span className="text-sm text-gray-700">{doctorData.address}</span>
                  </div>
                </div>

                <button className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-semibold text-sm hover:bg-blue-700 transition-colors">
                  PRENDRE RENDEZ-VOUS
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Map & Access Info (Full Width) */}
        {activeTab === 'essentiel' && (
          <div className="mt-8 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">
              Carte et informations d'accès
            </h3>
            
            <div className="grid md:grid-cols-2 gap-8">
              {/* Access Info */}
              <div className="space-y-4">
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Adresse</h4>
                  <p className="text-gray-700">{doctorData.address}</p>
                </div>

                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Transports en commun</h4>
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <FaSubway className="w-4 h-4 text-blue-600" />
                      <span className="text-sm text-gray-700">{doctorData.transport.metro}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <FaBus className="w-4 h-4 text-green-600" />
                      <span className="text-sm text-gray-700">{doctorData.transport.bus}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Parking</h4>
                  <div className="flex items-center space-x-2">
                    <FaParking className="w-4 h-4 text-gray-600" />
                    <span className="text-sm text-gray-700">{doctorData.parking}</span>
                  </div>
                </div>
              </div>

              {/* Map Placeholder */}
              <div className="bg-gray-100 rounded-lg h-64 flex items-center justify-center">
                <div className="text-center">
                  <FaMapMarkerAlt className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-gray-500 text-sm">Carte interactive</p>
                  <p className="text-gray-400 text-xs">Google Maps intégré</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Other Tab Content Placeholders */}
        {activeTab === 'carte' && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Carte</h2>
            <p className="text-gray-600">Contenu de la section Carte</p>
          </div>
        )}

        {activeTab === 'presentation' && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Présentation</h2>
            <p className="text-gray-600">Contenu de la section Présentation</p>
          </div>
        )}

        {activeTab === 'horaires' && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Horaires</h2>
            <p className="text-gray-600">Contenu de la section Horaires</p>
          </div>
        )}

        {activeTab === 'tarifs' && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Tarifs</h2>
            <p className="text-gray-600">Contenu de la section Tarifs</p>
          </div>
        )}
      </main>
    </div>
  );
};

export default DoctolibProfile;
