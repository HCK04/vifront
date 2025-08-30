import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { FaArrowLeft, FaUserMd, FaCalendarAlt, FaClock, FaStethoscope, FaCheck, FaTag, FaMoneyBillWave, FaMapMarkerAlt, FaDownload } from 'react-icons/fa';
import api from '../api';
// import jsPDF from 'jspdf';
// import QRCode from 'qrcode';

const DoctorAppointmentBooking = () => {
  const location = useLocation();
  const navigate = useNavigate();
  
  // Get booking data from sessionStorage instead of URL params
  const getBookingData = () => {
    try {
      const bookingData = sessionStorage.getItem('bookingData');
      if (bookingData) {
        const data = JSON.parse(bookingData);
        // Check if data is not too old (1 hour max)
        if (Date.now() - data.timestamp < 3600000) {
          return data;
        } else {
          // Clear expired data
          sessionStorage.removeItem('bookingData');
        }
      }
    } catch (error) {
      console.error('Error parsing booking data:', error);
      sessionStorage.removeItem('bookingData');
    }
    return null;
  };

  const bookingData = getBookingData();
  const doctorId = bookingData?.doctorId;
  const announcementId = bookingData?.announcementId;
  
  const [doctor, setDoctor] = useState(null);
  const [announcement, setAnnouncement] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bookedSlots, setBookedSlots] = useState([]);
  const [appointmentData, setAppointmentData] = useState({
    date: '',
    time: '',
    reason: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  // Fetch booked slots for selected date
  const fetchBookedSlots = async (selectedDate) => {
    if (!doctorId || !selectedDate) return;
    
    try {
      const response = await api.get(`/appointments/booked-slots/${doctorId}?date=${selectedDate}`);
      if (response.data && response.data.bookedSlots) {
        setBookedSlots(response.data.bookedSlots);
      }
    } catch (error) {
      console.error('Error fetching booked slots:', error);
      // Don't show error to user, just continue with empty booked slots
      setBookedSlots([]);
    }
  };

  // Fetch doctor and announcement info
  useEffect(() => {
    const fetchData = async () => {
      if (!doctorId) {
        setError('Aucun médecin sélectionné');
        setLoading(false);
        return;
      }

      try {
        let doctorData = null;
        
        // Try the unified professionals endpoint first
        try {
          const response = await api.get(`/professionals/${doctorId}`);
          doctorData = response.data;
        } catch (professionalError) {
          // Fallback chain for different profile types
          const endpoints = [`/medecins/${doctorId}`, `/organisations/${doctorId}`, `/profiles/${doctorId}`];
          
          for (const endpoint of endpoints) {
            try {
              const response = await api.get(endpoint);
              doctorData = response.data;
              break;
            } catch (error) {
              continue;
            }
          }
        }
        
        if (!doctorData) {
          throw new Error('Doctor data not found');
        }
        
        setDoctor(doctorData);
        
        // Handle announcement if provided
        if (announcementId) {
          try {
            const announcementResponse = await api.get(`/annonces/${announcementId}`);
            if (announcementResponse?.data) {
              setAnnouncement(announcementResponse.data);
            }
          } catch (announcementError) {
            console.warn('Failed to fetch announcement:', announcementError);
          }
        }

      } catch (error) {
        console.error('Error fetching data:', error);
        setError('Erreur lors du chargement des données');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [doctorId, announcementId]);

  // Fetch booked slots when date changes
  useEffect(() => {
    if (appointmentData.date) {
      fetchBookedSlots(appointmentData.date);
    }
  }, [appointmentData.date, doctorId]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setAppointmentData(prev => ({
      ...prev,
      [name]: value
    }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!appointmentData.date || !appointmentData.time || !appointmentData.reason) {
      setError('Veuillez remplir tous les champs obligatoires');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      console.log('Sending appointment data:', {
        target_user_id: doctorId,
        target_role: 'doctor',
        date_time: `${appointmentData.date} ${appointmentData.time}`,
        reason: appointmentData.reason
      });

      const response = await api.post('/appointments', {
        target_user_id: doctorId,
        target_role: 'doctor',
        date_time: `${appointmentData.date} ${appointmentData.time}`,
        reason: appointmentData.reason,
        status: 'confirmed',
        announcement_id: announcementId || null
      });

      console.log('API Response:', response.data);

      if (response.data.success) {
        // Clear booking data after successful booking
        sessionStorage.removeItem('bookingData');
        setSuccess(true);
        // TODO: Generate and download PDF confirmation when dependencies are installed
        // generateAppointmentPDF(response.data.appointment);
        // Redirect to patient dashboard after 2 seconds
        setTimeout(() => {
          navigate('/patient');
        }, 2000);
      } else {
        setError(response.data.message || 'Erreur lors de la réservation');
      }
    } catch (error) {
      console.error('Error booking appointment:', error);
      console.error('Error response:', error.response?.data);
      console.error('Error status:', error.response?.status);
      setError(error.response?.data?.message || 'Erreur lors de la réservation');
      
      // If the error is about deactivated announcement, show a more prominent message
      if (error.response?.data?.message.includes('désactivée') || error.response?.data?.message.includes('indisponible')) {
        console.warn('Announcement has been deactivated by owner');
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Generate time slots based on doctor's availability
  const generateTimeSlots = () => {
    const slots = [];
    
    if (!doctor) {
      console.warn('No doctor information found');
      return slots;
    }

    let startTime, endTime;

    // Check if horaires exists and parse it
    if (doctor.horaires) {
      // Check if horaires is JSON format
      if (typeof doctor.horaires === 'string' && doctor.horaires.startsWith('{')) {
        try {
          const horairesParsed = JSON.parse(doctor.horaires);
          startTime = horairesParsed.start;
          endTime = horairesParsed.end;
        } catch (e) {
          console.error('Error parsing JSON horaires:', e);
        }
      } else if (typeof doctor.horaires === 'string') {
        // Parse doctor's horaires (format: "08:00-17:00")
        const horaires = doctor.horaires.split('-');
        if (horaires.length === 2) {
          startTime = horaires[0].trim();
          endTime = horaires[1].trim();
        }
      }
    }
    
    // Fallback to start_time and end_time fields if horaires parsing failed
    if (!startTime || !endTime) {
      if (doctor.start_time && doctor.end_time) {
        startTime = doctor.start_time;
        endTime = doctor.end_time;
      }
    }
    
    // If still no times found, provide default business hours
    if (!startTime || !endTime) {
      console.warn('No valid horaires found for doctor:', doctor.name, 'using default hours');
      // Provide reasonable default business hours
      startTime = '09:00';
      endTime = '17:00';
    }
    
    // Parse time components
    const startTimeParts = startTime.split(':');
    const endTimeParts = endTime.split(':');
    
    if (startTimeParts.length !== 2 || endTimeParts.length !== 2) {
      console.warn('Invalid time format');
      return slots;
    }
    
    const startHour = parseInt(startTimeParts[0]);
    const startMin = parseInt(startTimeParts[1]) || 0;
    const endHour = parseInt(endTimeParts[0]);
    const endMin = parseInt(endTimeParts[1]) || 0;
    
    // Validate parsed values
    if (isNaN(startHour) || isNaN(startMin) || isNaN(endHour) || isNaN(endMin)) {
      console.warn('Invalid time values');
      return slots;
    }

    let currentHour = startHour;
    let currentMin = startMin;

    // Generate hourly slots - include the end hour if minutes are 00
    while (currentHour < endHour || (currentHour === endHour && currentMin <= endMin)) {
      const timeString = `${currentHour.toString().padStart(2, '0')}:${currentMin.toString().padStart(2, '0')}`;
      
      // Add all slots (both available and booked)
      slots.push({
        time: timeString,
        isBooked: bookedSlots.includes(timeString)
      });
      
      // Increment by 1 hour
      currentHour += 1;
      
      // Handle overflow to next day for late night schedules
      if (currentHour >= 24) {
        currentHour = 0; // Reset to midnight and continue
      }
      
      // Prevent infinite loop - max 24 slots
      if (slots.length >= 24) {
        break;
      }
    }

    console.log('Generated time slots for', doctor.name, ':', slots);
    console.log('Doctor horaires data:', doctor.horaires);
    console.log('Parsed startTime:', startTime, 'endTime:', endTime);
    return slots;
  };

  const timeSlots = generateTimeSlots();

  // Get minimum date (today)
  const today = new Date().toISOString().split('T')[0];
  
  // Get current time for disabling past slots
  const now = new Date();
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();
  
  // Check if a time slot is in the past for today
  const isTimeSlotDisabled = (time) => {
    const selectedDate = new Date(appointmentData.date);
    const today = new Date();
    
    // Only disable past slots for today's date
    if (selectedDate.toDateString() === today.toDateString()) {
      const [hours, minutes] = time.split(':').map(Number);
      const slotTime = new Date(today);
      slotTime.setHours(hours, minutes, 0, 0);
      
      return slotTime <= today;
    }
    
    return false;
  };

  // TODO: Uncomment when jsPDF and QRCode dependencies are installed
  // const generateAppointmentPDF = async (appointmentData) => {
  //   try {
  //     const pdf = new jsPDF();
  //     
  //     // Header
  //     pdf.setFontSize(20);
  //     pdf.setTextColor(41, 128, 185);
  //     pdf.text('CONFIRMATION DE RENDEZ-VOUS', 20, 30);
  //     
  //     // Line separator
  //     pdf.setDrawColor(41, 128, 185);
  //     pdf.line(20, 35, 190, 35);
  //     
  //     // Patient Information
  //     pdf.setFontSize(14);
  //     pdf.setTextColor(0, 0, 0);
  //     pdf.text('INFORMATIONS PATIENT', 20, 50);
  //     
  //     pdf.setFontSize(12);
  //     const user = JSON.parse(localStorage.getItem('user'));
  //     pdf.text(`Nom: ${user?.name || 'N/A'}`, 20, 65);
  //     pdf.text(`Email: ${user?.email || 'N/A'}`, 20, 75);
  //     pdf.text(`Téléphone: ${user?.phone || 'N/A'}`, 20, 85);
  //     
  //     // Appointment Information
  //     pdf.setFontSize(14);
  //     pdf.text('DÉTAILS DU RENDEZ-VOUS', 20, 105);
  //     
  //     pdf.setFontSize(12);
  //     const doctorName = doctor?.name || announcement?.user?.name || 'N/A';
  //     pdf.text(`Médecin: Dr. ${doctorName}`, 20, 120);
  //     pdf.text(`Spécialité: ${doctor?.specialty || 'Médecine générale'}`, 20, 130);
  //     pdf.text(`Date: ${appointmentData.date}`, 20, 140);
  //     pdf.text(`Heure: ${appointmentData.time}`, 20, 150);
  //     pdf.text(`Motif: ${appointmentData.reason}`, 20, 160);
  //     pdf.text(`Statut: ${appointmentData.status}`, 20, 170);
  //     
  //     // Generate QR Code with appointment info
  //     const qrData = JSON.stringify({
  //       id: appointmentData.id,
  //       patient: user?.name,
  //       doctor: doctorName,
  //       date: appointmentData.date,
  //       time: appointmentData.time,
  //       reason: appointmentData.reason
  //     });
  //     
  //     const qrCodeDataURL = await QRCode.toDataURL(qrData, {
  //       width: 100,
  //       margin: 2,
  //       color: {
  //         dark: '#000000',
  //         light: '#FFFFFF'
  //       }
  //     });
  //     
  //     // Add QR Code to PDF
  //     pdf.addImage(qrCodeDataURL, 'PNG', 140, 110, 40, 40);
  //     pdf.setFontSize(10);
  //     pdf.text('Code QR du RDV', 145, 160);
  //     
  //     // Footer
  //     pdf.setFontSize(10);
  //     pdf.setTextColor(128, 128, 128);
  //     pdf.text('Veuillez présenter ce document lors de votre rendez-vous.', 20, 200);
  //     pdf.text(`Généré le: ${new Date().toLocaleString('fr-FR')}`, 20, 210);
  //     
  //     // Download PDF
  //     const fileName = `RDV_${doctorName.replace(/\s+/g, '_')}_${appointmentData.date}_${appointmentData.time.replace(':', 'h')}.pdf`;
  //     pdf.save(fileName);
  //     
  //   } catch (error) {
  //     console.error('Error generating PDF:', error);
  //   }
  // };  

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement...</p>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-8 text-center max-w-md">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <FaCheck className="text-green-600 text-2xl" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Rendez-vous confirmé!</h2>
          <p className="text-gray-600 mb-4">Votre rendez-vous a été réservé avec succès.</p>
          <p className="text-sm text-gray-500">Redirection vers le tableau de bord...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8">
      <div className="container mx-auto px-4 max-w-2xl">
        {/* Header */}
        <div className="flex items-center mb-8">
          <button
            onClick={() => navigate(-1)}
            className="p-2 hover:bg-white/50 rounded-full transition-colors mr-4"
          >
            <FaArrowLeft className="text-gray-600" />
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Réserver un rendez-vous</h1>
        </div>

        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          {/* Doctor/Announcement Info */}
          {announcement ? (
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-6">
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
                  <FaTag className="text-2xl" />
                </div>
                <div className="flex-1">
                  <h2 className="text-xl font-bold mb-2">{announcement.title}</h2>
                  <p className="text-blue-100 mb-2">{announcement.description}</p>
                  <div className="flex items-center gap-4 text-sm">
                    {announcement.user && (
                      <span className="flex items-center gap-1">
                        <FaUserMd />
                        {announcement.user.name}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : doctor ? (
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-6">
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
                  <FaUserMd className="text-2xl" />
                </div>
                <div className="flex-1">
                  <h2 className="text-xl font-bold mb-2">Dr. {doctor.name}</h2>
                  <p className="text-blue-100 mb-2">{doctor.specialty}</p>
                  <div className="flex flex-col gap-2 text-sm">
                    <div className="flex items-center gap-4">
                      {doctor.location && (
                        <span className="flex items-center gap-1">
                          <FaMapMarkerAlt />
                          {doctor.location}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4">
                      {doctor.phone && (
                        <span className="flex items-center gap-1">
                          📞 {doctor.phone}
                        </span>
                      )}
                      {doctor.email && (
                        <span className="flex items-center gap-1">
                          ✉️ {doctor.email}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            {/* Date */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <FaCalendarAlt className="inline mr-2" />
                Date du rendez-vous *
              </label>
              <input
                type="date"
                name="date"
                value={appointmentData.date}
                onChange={handleInputChange}
                min={today}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            {/* Time */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                <FaClock className="inline mr-2" />
                Heure du rendez-vous *
              </label>
              <div className="grid grid-cols-4 gap-2">
                {timeSlots.map(slot => {
                  const time = typeof slot === 'string' ? slot : slot.time;
                  const isBooked = typeof slot === 'object' ? slot.isBooked : false;
                  const isDisabled = isBooked || isTimeSlotDisabled(time);
                  
                  return (
                    <button
                      key={time}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => !isDisabled && setAppointmentData(prev => ({ ...prev, time }))}
                      className={`px-3 py-2 text-sm rounded-lg border transition-all duration-200 ${
                        isBooked
                          ? 'bg-gray-200 text-gray-500 border-gray-300 cursor-not-allowed opacity-60'
                          : isDisabled
                          ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                          : appointmentData.time === time
                          ? 'bg-blue-600 text-white border-blue-600 shadow-md'
                          : 'bg-white text-gray-700 border-gray-300 hover:border-blue-400 hover:bg-blue-50'
                      }`}
                      title={isBooked ? 'Créneau déjà réservé' : ''}
                    >
                      {time}
                      {isBooked && <span className="ml-1 text-xs">✕</span>}
                    </button>
                  );
                })}
              </div>
              {timeSlots.length === 0 && (
                <p className="text-sm text-gray-500 mt-2">Aucun créneau disponible</p>
              )}
            </div>

            {/* Reason */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <FaStethoscope className="inline mr-2" />
                Motif de consultation *
              </label>
              <textarea
                name="reason"
                value={appointmentData.reason}
                onChange={handleInputChange}
                required
                rows={4}
                placeholder="Décrivez brièvement le motif de votre consultation..."
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
              />
            </div>

            {/* Submit Button */}
            <div className="flex gap-4 pt-4">
              <button
                type="button"
                onClick={() => navigate('/patient/dashboard')}
                className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
              >
                Retour au tableau de bord
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-medium"
              >
                {submitting ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    Réservation...
                  </>
                ) : (
                  <>
                    <FaCheck />
                    Confirmer le rendez-vous
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default DoctorAppointmentBooking;
