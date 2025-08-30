import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  FaCalendarAlt,
  FaUserMd,
  FaMapMarkerAlt,
  FaStar,
  FaArrowLeft,
  FaPhone,
  FaEnvelope,
  FaClock,
  FaCheck,
  FaStethoscope
} from "react-icons/fa";
import api from "../api";

const AppointmentBooking = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [organization, setOrganization] = useState(null);
  const [loading, setLoading] = useState(true);
  const [appointmentData, setAppointmentData] = useState({
    date: '',
    time: '',
    reason: '',
    patientName: '',
    patientPhone: '',
    patientEmail: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  // Fetch organization or doctor info
  useEffect(() => {
    const fetchProviderDetails = async () => {
      try {
        setLoading(true);
        let providerData = null;
        
        // Try the new professional profile endpoint first
        try {
          console.log(`Fetching provider from /professionals/${id}`);
          const response = await api.get(`/professionals/${id}`);
          providerData = response.data;
          console.log('Professional profile data:', providerData);
        } catch (professionalError) {
          console.log('Professional profile failed, trying fallback endpoints...');
          
          // Fallback to other endpoints
          const endpoints = [`/profiles/${id}`, `/medecins/${id}`, `/organisations/${id}`, `/users/${id}`];
          
          for (const endpoint of endpoints) {
            try {
              console.log(`Trying fallback endpoint: ${endpoint}`);
              const response = await api.get(endpoint);
              providerData = response.data;
              console.log(`Success with ${endpoint}:`, providerData);
              break;
            } catch (fallbackError) {
              console.log(`${endpoint} failed:`, fallbackError.message);
              continue;
            }
          }
        }

        if (providerData) {
          setOrganization(providerData);
        } else {
          console.log('No provider data found');
          setOrganization(null);
        }
      } catch (err) {
        console.error('Error fetching provider details:', err);
        setOrganization(null);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchProviderDetails();
    }
  }, [id]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setAppointmentData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    
    // Debug: Log the data being sent
    const requestData = {
      organization_id: id,
      date_time: `${appointmentData.date} ${appointmentData.time}`,
      reason: appointmentData.reason,
      patient_name: appointmentData.patientName,
      patient_phone: appointmentData.patientPhone,
      patient_email: appointmentData.patientEmail,
      status: 'confirmed'
    };
    console.log('Sending appointment data:', requestData);
    
    try {
      const response = await api.post('/appointments', requestData);
      
      if (response.data.success) {
        setSuccess(true);
        setTimeout(() => navigate(`/patient/organization/${id}`), 2000);
      }
    } catch (error) {
      console.error('Error booking appointment:', error);
      console.error('Error response:', error.response?.data);
      alert('Erreur lors de la prise de rendez-vous. Veuillez réessayer.');
    } finally {
      setSubmitting(false);
    }
  };

  // UI: Loading organization
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-xl p-8 text-center max-w-md w-full">
          <div className="animate-pulse flex flex-col items-center">
            <div className="rounded-full bg-gray-100 h-20 w-20 flex items-center justify-center mb-6">
              <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
            </div>
            <div className="h-6 bg-gray-200 rounded w-3/4 mb-3"></div>
            <div className="h-4 bg-gray-100 rounded w-1/2"></div>
          </div>
        </div>
      </div>
    );
  }

  // UI: No organization found
  if (!organization) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-xl p-8 text-center max-w-md w-full">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <FaStethoscope className="text-red-600 text-3xl" />
          </div>
          <h2 className="text-2xl font-semibold mb-3 text-gray-900">
            Établissement non trouvé
          </h2>
          <p className="text-gray-500 mb-8 text-sm">
            L'établissement que vous recherchez n'existe pas ou n'est plus disponible.
          </p>
          <button
            onClick={() => navigate("/patient")}
            className="px-6 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-all w-full shadow-md"
          >
            Retour à l'accueil
          </button>
        </div>
      </div>
    );
  }

  const getOrgIcon = (type) => {
    switch (type) {
      case 'clinique': return <FaUserMd className="w-8 h-8" />;
      case 'pharmacie': return <FaStethoscope className="w-8 h-8" />;
      case 'parapharmacie': return <FaStethoscope className="w-8 h-8" />;
      case 'centre_radiologie': return <FaStethoscope className="w-8 h-8" />;
      case 'labo_analyse': return <FaStethoscope className="w-8 h-8" />;
      default: return <FaUserMd className="w-8 h-8" />;
    }
  };

  const getOrgTypeLabel = (type) => {
    switch (type) {
      case 'clinique': return 'Clinique';
      case 'pharmacie': return 'Pharmacie';
      case 'parapharmacie': return 'Parapharmacie';
      case 'centre_radiologie': return 'Centre de Radiologie';
      case 'labo_analyse': return 'Laboratoire d\'Analyses';
      default: return 'Établissement de Santé';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <button
            onClick={() => navigate(`/patient/organization/${id}`)}
            className="flex items-center text-gray-600 hover:text-gray-900 transition-colors"
          >
            <FaArrowLeft className="mr-2" />
            Retour aux détails
          </button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          {/* Hero Section */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-700 px-8 py-12 text-white text-center">
            <div className="w-24 h-24 bg-white bg-opacity-20 rounded-full flex items-center justify-center mx-auto mb-6">
              {getOrgIcon(organization.type)}
            </div>
            <h1 className="text-3xl font-bold mb-2">Prendre rendez-vous</h1>
            <p className="text-blue-100 text-lg">Réservez votre consultation en quelques clics</p>
          </div>

          {/* Organization Info */}
          <div className="px-8 py-6 bg-gray-50 border-b">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                  {organization.etablissement_image ? (
                    <img 
                      src={organization.etablissement_image} 
                      alt={organization.name}
                      className="w-full h-full rounded-full object-cover"
                    />
                  ) : (
                    getOrgIcon(organization.type)
                  )}
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">{organization.name}</h2>
                  <p className="text-gray-600">{getOrgTypeLabel(organization.type) || organization.type}</p>
                  <div className="flex items-center text-gray-500 text-sm mt-1">
                    <FaMapMarkerAlt className="mr-1" />
                    <span>{organization.location || organization.adresse}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <FaStar className="text-yellow-500" />
                <span className="font-semibold">{organization.rating || '4.8'}</span>
              </div>
            </div>
          </div>

          {/* Appointment Form */}
          <form onSubmit={handleSubmit} className="px-8 py-8 space-y-8">
            {/* Personal Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Nom complet *
                </label>
                <input
                  type="text"
                  name="patientName"
                  value={appointmentData.patientName}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                  placeholder="Votre nom complet"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Téléphone *
                </label>
                <input
                  type="tel"
                  name="patientPhone"
                  value={appointmentData.patientPhone}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                  placeholder="Votre numéro de téléphone"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Email (optionnel)
              </label>
              <input
                type="email"
                name="patientEmail"
                value={appointmentData.patientEmail}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                placeholder="Votre adresse email"
              />
            </div>

            {/* Date and Time Selection */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Date souhaitée *
                </label>
                <input
                  type="date"
                  name="date"
                  value={appointmentData.date}
                  onChange={handleInputChange}
                  required
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Heure souhaitée *
                </label>
                <select
                  name="time"
                  value={appointmentData.time}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                >
                  <option value="">Sélectionner une heure</option>
                  <option value="08:00">08:00</option>
                  <option value="08:30">08:30</option>
                  <option value="09:00">09:00</option>
                  <option value="09:30">09:30</option>
                  <option value="10:00">10:00</option>
                  <option value="10:30">10:30</option>
                  <option value="11:00">11:00</option>
                  <option value="11:30">11:30</option>
                  <option value="14:00">14:00</option>
                  <option value="14:30">14:30</option>
                  <option value="15:00">15:00</option>
                  <option value="15:30">15:30</option>
                  <option value="16:00">16:00</option>
                  <option value="16:30">16:30</option>
                  <option value="17:00">17:00</option>
                </select>
              </div>
            </div>

            {/* Reason */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Motif de consultation
              </label>
              <textarea
                name="reason"
                value={appointmentData.reason}
                onChange={handleInputChange}
                rows="4"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all resize-none"
                placeholder="Décrivez brièvement le motif de votre consultation"
              />
            </div>

            {/* Actions */}
            <div className="flex gap-4 pt-6">
              <button
                type="button"
                onClick={() => navigate(`/patient/organization/${id}`)}
                className="flex-1 px-6 py-4 rounded-xl border-2 border-gray-200 text-gray-700 hover:bg-gray-50 font-semibold transition-all"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`flex-1 px-6 py-4 rounded-xl font-semibold transition-all flex items-center justify-center ${
                  submitting
                    ? "bg-gray-400 text-white cursor-not-allowed"
                    : "bg-blue-600 text-white hover:bg-blue-700 shadow-lg hover:shadow-xl"
                }`}
              >
                {submitting ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                    Confirmation...
                  </>
                ) : (
                  <>
                    <FaCalendarAlt className="mr-2" />
                    Confirmer le rendez-vous
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Success Modal */}
          {success && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-2xl p-8 text-center max-w-md w-full">
                <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-6 mx-auto">
                  <FaCheck className="w-10 h-10 text-green-600" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">
                  Rendez-vous confirmé !
                </h3>
                <p className="text-gray-600 mb-2">
                  Votre demande de rendez-vous a été envoyée avec succès.
                </p>
                <p className="text-sm text-gray-500">
                  Vous serez contacté prochainement pour confirmation.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AppointmentBooking;
