import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
// import { toast } from 'react-toastify';
import {
  FaCalendarAlt,
  FaClock,
  FaUserMd,
  FaFileAlt,
  FaQrcode,
  FaDownload,
  FaArrowLeft,
  FaSpinner,
  FaMapMarkerAlt,
  FaPhone,
  FaEnvelope
} from 'react-icons/fa';
import api from '../api';

const AppointmentDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [appointment, setAppointment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [qrCode, setQrCode] = useState(null);
  const [generatingQr, setGeneratingQr] = useState(false);

  useEffect(() => {
    fetchAppointmentDetails();
  }, [id]);

  const fetchAppointmentDetails = async () => {
    try {
      const response = await api.get(`/appointments/${id}`);
      console.log('=== PATIENT APPOINTMENT API RESPONSE DEBUG ===');
      console.log('Response Data:', response.data);
      console.log('Price from API:', response.data?.price);
      console.log('Annonce Object:', response.data?.annonce);
      console.log('Annonce Price:', response.data?.annonce?.price);
      console.log('Discount Percentage:', response.data?.annonce?.pourcentage_reduction);
      console.log('=== END DEBUG ===');
      setAppointment(response.data);
      generateQRCode(response.data);
    } catch (error) {
      console.error('Error fetching appointment details:', error);
      console.error('Erreur lors du chargement des détails du rendez-vous');
      navigate('/patient');
    } finally {
      setLoading(false);
    }
  };

  const generateQRCode = async (appointmentData) => {
    setGeneratingQr(true);
    try {
      const { generateUserQRCode } = await import('../utils/qrCodeGenerator');
      
      const qrData = {
        id: appointmentData.id,
        doctor_name: appointmentData.doctor_name,
        date: formatDate(appointmentData.date),
        time: appointmentData.time,
        reason: appointmentData.reason,
        status: appointmentData.status,
        patient_name: appointmentData.patient_name || 'Patient',
        type: 'appointment'
      };
      
      const qrCodeDataURL = await generateUserQRCode(qrData, 'appointment');
      setQrCode(qrCodeDataURL);
    } catch (error) {
      console.error('Error generating QR code:', error);
      console.error('Erreur lors de la génération du code QR');
    } finally {
      setGeneratingQr(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      scheduled: { color: 'bg-green-100 text-green-700', text: 'Réservé' },
      canceled: { color: 'bg-red-100 text-red-700', text: 'Annulé' },
      completed: { color: 'bg-blue-100 text-blue-700', text: 'Terminé' },
      pending: { color: 'bg-yellow-100 text-yellow-700', text: 'En attente' }
    };
    
    const config = statusConfig[status] || statusConfig.pending;
    return (
      <span className={`px-3 py-1 rounded-full text-sm font-medium ${config.color}`}>
        {config.text}
      </span>
    );
  };

  const downloadAppointmentDetails = async () => {
    if (!appointment || !qrCode) return;

    try {
      // Create a canvas to combine appointment details and QR code
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      // Set canvas size
      canvas.width = 600;
      canvas.height = 800;
      
      // White background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // Header
      ctx.fillStyle = '#1e40af';
      ctx.fillRect(0, 0, canvas.width, 80);
      
      // Title
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 24px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('DÉTAILS DU RENDEZ-VOUS', canvas.width / 2, 50);
      
      // Appointment details
      ctx.fillStyle = '#374151';
      ctx.font = '16px Arial';
      ctx.textAlign = 'left';
      
      let y = 120;
      const lineHeight = 30;
      
      const details = [
        `Médecin: ${appointment.doctor_name}`,
        `Date: ${formatDate(appointment.date)}`,
        `Heure: ${appointment.time}`,
        `Motif: ${appointment.reason}`,
        `Statut: ${getStatusText(appointment.status)}`,
        `Patient: ${appointment.patient_name || 'Patient'}`,
        `ID Rendez-vous: ${appointment.id}`
      ];
      
      details.forEach(detail => {
        ctx.fillText(detail, 50, y);
        y += lineHeight;
      });
      
      // Add QR code if available
      if (qrCode) {
        const qrImg = new Image();
        qrImg.onload = () => {
          // Draw QR code
          ctx.drawImage(qrImg, (canvas.width - 200) / 2, y + 20, 200, 200);
          
          // QR code label
          ctx.font = '14px Arial';
          ctx.textAlign = 'center';
          ctx.fillText('Code QR du rendez-vous', canvas.width / 2, y + 240);
          
          // Download the canvas as image
          const link = document.createElement('a');
          link.download = `rdv-${appointment.id}-details.png`;
          link.href = canvas.toDataURL();
          link.click();
        };
        qrImg.src = qrCode;
      } else {
        // Download without QR code
        const link = document.createElement('a');
        link.download = `rdv-${appointment.id}-details.png`;
        link.href = canvas.toDataURL();
        link.click();
      }
    } catch (error) {
      console.error('Error downloading appointment details:', error);
      console.error('Erreur lors du téléchargement');
    }
  };

  const getStatusText = (status) => {
    const statusMap = {
      scheduled: 'Réservé',
      canceled: 'Annulé',
      completed: 'Terminé',
      pending: 'En attente'
    };
    return statusMap[status] || 'En attente';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <FaSpinner className="animate-spin text-blue-500 w-12 h-12 mx-auto mb-4" />
          <p className="text-gray-600">Chargement des détails...</p>
        </div>
      </div>
    );
  }

  if (!appointment) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Rendez-vous introuvable</p>
          <button
            onClick={() => navigate('/patient')}
            className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Retour au tableau de bord
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <button
            onClick={() => navigate('/patient')}
            className="flex items-center gap-2 text-blue-600 hover:text-blue-800 mb-4"
          >
            <FaArrowLeft />
            Retour au tableau de bord
          </button>
          
          <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
            <FaCalendarAlt className="text-blue-600" />
            Détails du Rendez-vous
          </h1>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Appointment Information */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white rounded-2xl shadow-lg p-6"
          >
            <h2 className="text-xl font-semibold text-gray-800 mb-6 flex items-center gap-2">
              <FaFileAlt className="text-blue-600" />
              Informations du Rendez-vous
            </h2>

            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <FaUserMd className="text-blue-600 mt-1" />
                <div>
                  <p className="font-medium text-gray-800">Médecin</p>
                  <p className="text-gray-600">{appointment.doctor_name}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <FaCalendarAlt className="text-blue-600 mt-1" />
                <div>
                  <p className="font-medium text-gray-800">Date</p>
                  <p className="text-gray-600">{formatDate(appointment.date)}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <FaClock className="text-blue-600 mt-1" />
                <div>
                  <p className="font-medium text-gray-800">Heure</p>
                  <p className="text-gray-600">{appointment.time}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <FaFileAlt className="text-blue-600 mt-1" />
                <div>
                  <p className="font-medium text-gray-800">Motif</p>
                  <p className="text-gray-600">{appointment.reason}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-blue-600 mt-1"></div>
                <div>
                  <p className="font-medium text-gray-800">Statut</p>
                  <div className="mt-1">
                    {getStatusBadge(appointment.status)}
                  </div>
                </div>
              </div>

              {appointment.patient_name && (
                <div className="flex items-start gap-3">
                  <FaUserMd className="text-blue-600 mt-1" />
                  <div>
                    <p className="font-medium text-gray-800">Patient</p>
                    <p className="text-gray-600">{appointment.patient_name}</p>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-3">
                <div className="w-5 h-5 rounded bg-blue-600 mt-1"></div>
                <div>
                  <p className="font-medium text-gray-800">ID Rendez-vous</p>
                  <p className="text-gray-600 font-mono">#{appointment.id}</p>
                </div>
              </div>

              {/* Price Information */}
              <div className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-green-600 mt-1"></div>
                <div className="w-full">
                  <p className="font-medium text-gray-800">Tarification</p>
                  <div className="mt-2 space-y-2">
                    {appointment.price || appointment.annonce?.price ? (
                      appointment.annonce?.pourcentage_reduction > 0 ? (
                        <>
                          <div className="flex items-center justify-between">
                            <span className="text-gray-600">Prix original:</span>
                            <span className="text-gray-500 line-through">{appointment.price || appointment.annonce?.price} MAD</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-green-600">Réduction ({appointment.annonce.pourcentage_reduction}%):</span>
                            <span className="text-green-600">
                              -{((appointment.price || appointment.annonce?.price) * appointment.annonce.pourcentage_reduction / 100).toFixed(2)} MAD
                            </span>
                          </div>
                          <div className="flex items-center justify-between font-semibold border-t pt-2">
                            <span className="text-gray-800">Prix final:</span>
                            <span className="text-green-600 text-lg">
                              {((appointment.price || appointment.annonce?.price) * (1 - appointment.annonce.pourcentage_reduction / 100)).toFixed(2)} MAD
                            </span>
                          </div>
                        </>
                      ) : (
                        <div className="flex items-center justify-between">
                          <span className="text-gray-800">Prix:</span>
                          <span className="text-blue-600 text-lg font-semibold">{appointment.price || appointment.annonce?.price} MAD</span>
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
          </motion.div>

          {/* QR Code Section */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white rounded-2xl shadow-lg p-6"
          >
            <h2 className="text-xl font-semibold text-gray-800 mb-6 flex items-center gap-2">
              <FaQrcode className="text-blue-600" />
              Code QR du Rendez-vous
            </h2>

            <div className="text-center">
              {generatingQr ? (
                <div className="flex flex-col items-center justify-center h-64">
                  <FaSpinner className="animate-spin text-blue-500 w-8 h-8 mb-4" />
                  <p className="text-gray-600">Génération du code QR...</p>
                </div>
              ) : qrCode ? (
                <div>
                  <div className="bg-gray-50 p-4 rounded-lg mb-4 inline-block">
                    <img src={qrCode} alt="QR Code" className="w-48 h-48 mx-auto" />
                  </div>
                  <p className="text-sm text-gray-600 mb-4">
                    Présentez ce code QR lors de votre arrivée au rendez-vous
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-64 text-gray-500">
                  <FaQrcode className="w-16 h-16 mb-4" />
                  <p>Code QR non disponible</p>
                </div>
              )}
            </div>

            {/* Download Button */}
            <div className="mt-6">
              <button
                onClick={downloadAppointmentDetails}
                disabled={!appointment || generatingQr}
                className="w-full bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2 font-medium disabled:opacity-50"
              >
                <FaDownload />
                Télécharger les Détails + QR Code
              </button>
            </div>
          </motion.div>
        </div>

        {/* Additional Information */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mt-8 bg-white rounded-2xl shadow-lg p-6"
        >
          <h2 className="text-xl font-semibold text-gray-800 mb-4">
            Instructions Importantes
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-medium text-gray-800 mb-2">Avant le rendez-vous</h3>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Arrivez 15 minutes avant l'heure prévue</li>
                <li>• Apportez votre carte d'identité</li>
                <li>• Préparez vos documents médicaux</li>
                <li>• Ayez votre code QR prêt à présenter</li>
              </ul>
            </div>
            <div>
              <h3 className="font-medium text-gray-800 mb-2">En cas de problème</h3>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Contactez le cabinet médical</li>
                <li>• Présentez votre code QR à l'accueil</li>
                <li>• Gardez ce document accessible</li>
                <li>• Vérifiez vos informations</li>
              </ul>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default AppointmentDetails;
