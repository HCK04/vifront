import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  FaArrowLeft, 
  FaUser, 
  FaPhone, 
  FaCalendarAlt, 
  FaClock, 
  FaFileAlt, 
  FaTag, 
  FaEuroSign,
  FaCheck,
  FaTimes,
  FaSpinner
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import api from '../api';

const AppointmentDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [appointment, setAppointment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchAppointmentDetails();
  }, [id]);

  const fetchAppointmentDetails = async () => {
    try {
      const response = await api.get(`/doctor/appointments/${id}`);
      console.log('=== APPOINTMENT API RESPONSE DEBUG ===');
      console.log('Full API Response:', response);
      console.log('Response Data:', response.data);
      console.log('Appointment ID:', response.data?.id);
      console.log('Annonce ID:', response.data?.annonce_id);
      console.log('Annonce Object:', response.data?.annonce);
      console.log('Has annonce_id but no annonce object?', response.data?.annonce_id && !response.data?.annonce);
      console.log('Price from API:', response.data?.price);
      console.log('Price from Annonce:', response.data?.annonce?.price);
      console.log('Patient Info:', response.data?.patient);
      console.log('Patient Phone (direct):', response.data?.patient_phone);
      console.log('Patient Email (direct):', response.data?.patient_email);
      console.log('=== END DEBUG ===');
      setAppointment(response.data);
    } catch (error) {
      console.error('Error fetching appointment details:', error);
      toast.error('Erreur lors du chargement des détails du rendez-vous');
      navigate('/doctor/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleAppointmentAction = async (action) => {
    try {
      setActionLoading(true);
      await api.put(`/doctor/appointments/${id}/status`, { status: action });
      
      setAppointment(prev => ({ ...prev, status: action }));
      
      toast.success(
        action === 'confirmed' 
          ? 'Rendez-vous confirmé avec succès' 
          : 'Rendez-vous refusé'
      );
    } catch (error) {
      console.error('Error updating appointment:', error);
      toast.error('Erreur lors de la mise à jour du rendez-vous');
    } finally {
      setActionLoading(false);
    }
  };

  const calculateDiscountedPrice = (originalPrice, discountPercentage) => {
    const price = parseFloat(originalPrice) || 0;
    const discount = parseFloat(discountPercentage) || 0;
    if (discount === 0) return price;
    const discountAmount = (price * discount) / 100;
    return price - discountAmount;
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Non spécifié';
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('fr-FR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(date);
  };

  const formatTime = (dateString) => {
    if (!dateString) return 'Non spécifié';
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <FaSpinner className="text-blue-500 text-4xl animate-spin" />
      </div>
    );
  }

  if (!appointment) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Rendez-vous introuvable</h2>
          <button
            onClick={() => navigate('/doctor/dashboard')}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg"
          >
            Retour au tableau de bord
          </button>
        </div>
      </div>
    );
  }

  const originalPrice = appointment.annonce?.price || appointment.price; // No default fallback
  const discountPercentage = appointment.annonce?.pourcentage_reduction || 0;
  const finalPrice = calculateDiscountedPrice(originalPrice, discountPercentage);
  
  // Debug pricing calculation
  console.log('=== PRICING CALCULATION DEBUG ===');
  console.log('Original Price Sources:');
  console.log('  - appointment.annonce?.price:', appointment.annonce?.price);
  console.log('  - appointment.price:', appointment.price);
  console.log('  - Final originalPrice:', originalPrice);
  console.log('Discount:', discountPercentage);
  console.log('Final calculated price:', finalPrice);
  console.log('=== END PRICING DEBUG ===');

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center">
            <button
              onClick={() => navigate('/doctor/dashboard')}
              className="mr-4 p-2 rounded-full hover:bg-gray-100"
            >
              <FaArrowLeft className="text-gray-600" />
            </button>
            <h1 className="text-2xl font-bold text-gray-800">Détails du Rendez-vous</h1>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Status Badge */}
          <div className="mb-6">
            <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
              appointment.status === 'confirmed' 
                ? 'bg-green-100 text-green-800' 
                : appointment.status === 'pending'
                ? 'bg-yellow-100 text-yellow-800'
                : appointment.status === 'cancelled'
                ? 'bg-red-100 text-red-800'
                : 'bg-gray-100 text-gray-800'
            }`}>
              {appointment.status === 'confirmed' ? 'Confirmé' : 
               appointment.status === 'pending' ? 'En attente' : 
               appointment.status === 'cancelled' ? 'Annulé' :
               appointment.status}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Patient Information */}
            <div className="bg-white rounded-xl shadow p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-6 flex items-center">
                <FaUser className="mr-2 text-blue-600" />
                Informations Patient
              </h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-500 mb-1">Nom complet</label>
                  <p className="text-lg font-medium text-gray-800">
                    {appointment.patient?.name || 'Non spécifié'}
                  </p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-500 mb-1">Téléphone</label>
                  <p className="text-gray-800 flex items-center">
                    <FaPhone className="mr-2 text-gray-400" />
                    {appointment.patient_phone || appointment.patient?.phone || 'Non spécifié'}
                  </p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-500 mb-1">Email</label>
                  <p className="text-gray-800">
                    {appointment.patient_email || appointment.patient?.email || 'Non spécifié'}
                  </p>
                </div>
              </div>
            </div>

            {/* Appointment Information */}
            <div className="bg-white rounded-xl shadow p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-6 flex items-center">
                <FaCalendarAlt className="mr-2 text-blue-600" />
                Détails du Rendez-vous
              </h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-500 mb-1">Date</label>
                  <p className="text-lg font-medium text-gray-800">
                    {appointment.date || formatDate(appointment.date_time)}
                  </p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-500 mb-1">Heure</label>
                  <p className="text-gray-800 flex items-center">
                    <FaClock className="mr-2 text-gray-400" />
                    {appointment.time || formatTime(appointment.date_time)}
                  </p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-500 mb-1">Motif</label>
                  <p className="text-gray-800 flex items-start">
                    <FaFileAlt className="mr-2 text-gray-400 mt-1" />
                    {appointment.reason || 'Consultation générale'}
                  </p>
                </div>
                
                {/* Price Information */}
                <div>
                  <label className="block text-sm font-medium text-gray-500 mb-1">Tarification</label>
                  <div className="space-y-2">
                    {originalPrice ? (
                      discountPercentage > 0 ? (
                        <>
                          <div className="flex items-center justify-between">
                            <span className="text-gray-600">Prix original:</span>
                            <span className="text-gray-500 line-through">{originalPrice} MAD</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-green-600">Réduction ({discountPercentage}%):</span>
                            <span className="text-green-600">-{(originalPrice - finalPrice).toFixed(2)} MAD</span>
                          </div>
                          <div className="flex items-center justify-between font-semibold border-t pt-2">
                            <span className="text-gray-800">Prix final:</span>
                            <span className="text-green-600 text-lg">{finalPrice.toFixed(2)} MAD</span>
                          </div>
                        </>
                      ) : (
                        <div className="flex items-center justify-between">
                          <span className="text-gray-800">Prix:</span>
                          <span className="text-blue-600 text-lg font-semibold">{originalPrice} MAD</span>
                        </div>
                      )
                    ) : (
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600">Prix:</span>
                        <span className="text-gray-500 italic">Non spécifié</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Annonce Information */}
            <div className="bg-white rounded-xl shadow p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-6 flex items-center">
                <FaTag className="mr-2 text-blue-600" />
                {appointment.annonce ? 'Annonce Associée' : 'Information Tarifaire'}
              </h2>
              
              <div className="space-y-4">
                {appointment.annonce ? (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-500 mb-1">Titre</label>
                      <p className="text-lg font-medium text-gray-800">
                        {appointment.annonce.title}
                      </p>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-500 mb-1">Description</label>
                      <p className="text-gray-800">
                        {appointment.annonce.description}
                      </p>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-500 mb-1">Prix original</label>
                      <p className="text-gray-800">
                        {originalPrice} MAD
                      </p>
                    </div>
                    
                    {discountPercentage > 0 && (
                      <div>
                        <label className="block text-sm font-medium text-gray-500 mb-1">Réduction</label>
                        <p className="text-green-600 font-medium">
                          -{discountPercentage}%
                        </p>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-center py-4">
                    <p className="text-gray-500 text-sm">
                      Aucune annonce associée à ce rendez-vous
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Price Information */}
            <div className="bg-white rounded-xl shadow p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-6 flex items-center">
                <FaEuroSign className="mr-2 text-blue-600" />
                Tarification
              </h2>
              
              <div className="space-y-4">
                {discountPercentage > 0 && (
                  <div>
                    <label className="block text-sm font-medium text-gray-500 mb-1">Prix original</label>
                    <p className="text-gray-500 line-through">
                      {originalPrice} MAD
                    </p>
                  </div>
                )}
                
                <div>
                  <label className="block text-sm font-medium text-gray-500 mb-1">Prix final</label>
                  <p className="text-2xl font-bold text-green-600">
                    {finalPrice.toFixed(2)} MAD
                  </p>
                  {discountPercentage > 0 && (
                    <p className="text-sm text-green-600">
                      Économie de {(originalPrice - finalPrice).toFixed(2)} MAD
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          {appointment.status === 'pending' && (
            <div className="mt-8 bg-white rounded-xl shadow p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Actions</h3>
              <div className="flex space-x-4">
                <button
                  onClick={() => handleAppointmentAction('confirmed')}
                  disabled={actionLoading}
                  className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white px-6 py-3 rounded-lg font-medium flex items-center justify-center"
                >
                  {actionLoading ? (
                    <FaSpinner className="animate-spin mr-2" />
                  ) : (
                    <FaCheck className="mr-2" />
                  )}
                  Confirmer le Rendez-vous
                </button>
                
                <button
                  onClick={() => handleAppointmentAction('cancelled')}
                  disabled={actionLoading}
                  className="flex-1 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white px-6 py-3 rounded-lg font-medium flex items-center justify-center"
                >
                  {actionLoading ? (
                    <FaSpinner className="animate-spin mr-2" />
                  ) : (
                    <FaTimes className="mr-2" />
                  )}
                  Refuser le Rendez-vous
                </button>
              </div>
            </div>
          )}

          {/* Notes Section */}
          {appointment.notes && (
            <div className="mt-8 bg-white rounded-xl shadow p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Notes</h3>
              <p className="text-gray-700 leading-relaxed">
                {appointment.notes}
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default AppointmentDetails;
