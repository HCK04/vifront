import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaUserMd, FaMapMarkerAlt, FaCalendarAlt, FaClock, FaPhone, FaEnvelope, FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import api from '../api';

const RendezVous = () => {
  const { doctorId } = useParams();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [currentWeek, setCurrentWeek] = useState(0); // 0 = this week, 1 = next week, etc.
  const [bookedSlots, setBookedSlots] = useState([]);
  const [user, setUser] = useState(null);
  const [patientInfo, setPatientInfo] = useState({
    nom: '',
    telephone: '',
    email: '',
    motif: ''
  });

  useEffect(() => {
    // Check authentication
    const checkAuth = async () => {
      const token = localStorage.getItem('token');
      
      if (!token) {
        // Not logged in - redirect to auth
        navigate('/patient-auth');
        return;
      }
      
      try {
        // Get user info from backend using the token
        const response = await api.get('/user', {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        
        const userData = response.data;
        const userRole = userData.role?.name || userData.role_name;
        
        if (userRole !== 'patient') {
          // Not a patient - redirect to auth
          navigate('/patient-auth');
          return;
        }
        
        setUser(userData);
        // Pre-fill patient info if available
        setPatientInfo({
          nom: userData.name || '',
          telephone: userData.phone || '',
          email: userData.email || '',
          motif: ''
        });
      } catch (error) {
        console.error('Auth check failed:', error);
        // Invalid token, remove it and redirect
        localStorage.removeItem('token');
        navigate('/patient-auth');
        return;
      }
    };
    
    const fetchDoctor = async () => {
      setLoading(true);
      try {
        let response;
        let doctorData = null;
        
        // Try the unified professionals endpoint first
        try {
          console.log(`Trying /professionals/${doctorId}`);
          response = await api.get(`/professionals/${doctorId}`);
          doctorData = response.data;
          console.log('Professional data:', doctorData);
        } catch (professionalError) {
          console.log('Professional endpoint failed, trying fallbacks...');
          
          // Fallback to medecins endpoint
          try {
            console.log(`Trying /medecins/${doctorId}`);
            response = await api.get(`/medecins/${doctorId}`);
            doctorData = response.data;
            console.log('Medecin data:', doctorData);
          } catch (medecinError) {
            // Fallback to organisations endpoint
            try {
              console.log(`Trying /organisations/${doctorId}`);
              response = await api.get(`/organisations/${doctorId}`);
              doctorData = response.data;
              console.log('Organisation data:', doctorData);
            } catch (orgError) {
              // Final fallback to profiles endpoint
              try {
                console.log(`Trying /profiles/${doctorId}`);
                response = await api.get(`/profiles/${doctorId}`);
                doctorData = response.data;
                console.log('Profile data:', doctorData);
              } catch (profileError) {
                console.error('All endpoints failed:', {
                  professional: professionalError.message,
                  medecin: medecinError.message,
                  organisation: orgError.message,
                  profile: profileError.message
                });
                throw profileError;
              }
            }
          }
        }
        
        setDoctor(doctorData);
      } catch (error) {
        console.error('Error fetching doctor:', error);
        setDoctor(null);
      } finally {
        setLoading(false);
      }
    };
    
    checkAuth();
    if (doctorId) {
      fetchDoctor();
    }
  }, [doctorId, navigate]);

  // Fetch booked slots when date is selected
  useEffect(() => {
    const fetchBookedSlots = async () => {
      if (selectedDate && doctorId) {
        try {
          const response = await api.get(`/appointments/booked-slots/${doctorId}?date=${selectedDate}`);
          setBookedSlots(response.data.bookedSlots || []);
        } catch (error) {
          console.error('Error fetching booked slots:', error);
          setBookedSlots([]);
        }
      }
    };

    fetchBookedSlots();
  }, [selectedDate, doctorId]);

  // Generate week dates for calendar view
  const generateWeekDates = () => {
    const today = new Date();
    const startOfWeek = new Date(today);
    
    // Start from Monday of the current week + offset
    const dayOfWeek = today.getDay();
    const daysToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek; // Handle Sunday as 0
    startOfWeek.setDate(today.getDate() + daysToMonday + (currentWeek * 7));
    
    // Get doctor's available days with robust fallback
    let doctorWorkingDays = [];
    
    console.log('Doctor data for calendar:', {
      jours_disponibles: doctor?.jours_disponibles,
      type: typeof doctor?.jours_disponibles
    });
    
    if (doctor?.jours_disponibles) {
      try {
        if (Array.isArray(doctor.jours_disponibles)) {
          doctorWorkingDays = doctor.jours_disponibles.filter(day => day && day.trim());
        } else if (typeof doctor.jours_disponibles === 'string') {
          const parsed = JSON.parse(doctor.jours_disponibles);
          doctorWorkingDays = Array.isArray(parsed) ? parsed.filter(day => day && day.trim()) : [];
        }
      } catch (e) {
        console.error('Error parsing doctor working days:', e);
        doctorWorkingDays = [];
      }
    }
    
    // If no working days found or empty array, use default business days including Sunday
    if (!doctorWorkingDays || doctorWorkingDays.length === 0) {
      console.log('No working days found, using default business days');
      doctorWorkingDays = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
    }
    
    console.log('Final working days:', doctorWorkingDays);
    
    // Map French day names to day numbers (Monday = 1, Sunday = 0)
    const dayNameToNumber = {
      'Lundi': 1, 'Mardi': 2, 'Mercredi': 3, 'Jeudi': 4, 
      'Vendredi': 5, 'Samedi': 6, 'Dimanche': 0
    };
    
    const weekDates = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + i);
      
      const dayNumber = date.getDay();
      const dayName = date.toLocaleDateString('fr-FR', { weekday: 'long' });
      const dayNameCapitalized = dayName.charAt(0).toUpperCase() + dayName.slice(1);
      
      // Check if doctor works on this day - use direct comparison with available days
      const isDoctorAvailable = doctorWorkingDays.some(workDay => {
        // Handle different possible formats and ensure exact match
        const normalizedWorkDay = workDay.trim();
        const normalizedDayName = dayNameCapitalized.trim();
        return normalizedWorkDay === normalizedDayName || dayNameToNumber[normalizedWorkDay] === dayNumber;
      });
      
      console.log(`Day ${dayNameCapitalized} (${dayNumber}):`, {
        isDoctorAvailable,
        doctorWorkingDays,
        dayNumber,
        matchingWorkDays: doctorWorkingDays.filter(workDay => dayNameToNumber[workDay] === dayNumber),
        dayNameToNumber: dayNameToNumber[dayNameCapitalized]
      });
      
      // Check if date is in the past (but allow today)
      const isPastDate = currentWeek === 0 && date < today && date.toDateString() !== today.toDateString();
      
      // Always show all days Monday to Sunday, but mark availability
      weekDates.push({
        date: date,
        value: date.toISOString().split('T')[0],
        dayName: date.toLocaleDateString('fr-FR', { weekday: 'short' }),
        dayNumber: date.getDate(),
        isToday: date.toDateString() === today.toDateString(),
        isDoctorAvailable: isDoctorAvailable,
        isPastDate: isPastDate,
        isDisabled: !isDoctorAvailable || isPastDate
      });
    }
    return weekDates;
  };
  
  const navigateWeek = (direction) => {
    if (direction === 'prev' && currentWeek > 0) {
      setCurrentWeek(currentWeek - 1);
    } else if (direction === 'next' && currentWeek < 5) {
      setCurrentWeek(currentWeek + 1);
    }
    setSelectedDate(''); // Reset selected date when changing week
  };

  // Generate available time slots
  const generateTimeSlots = () => {
    const slots = [];
    const startHour = parseInt((doctor?.horaire_start || '08:00:00').substring(0, 2));
    const endHour = parseInt((doctor?.horaire_end || '18:00:00').substring(0, 2));
    const now = new Date();
    const currentHour = now.getHours();
    const currentMinutes = now.getMinutes();
    const isToday = selectedDate === now.toISOString().split('T')[0];
    
    for (let hour = startHour; hour < endHour; hour++) {
      // Add :00 slot
      const timeSlot00 = `${hour.toString().padStart(2, '0')}:00`;
      const isPastTime = isToday && (hour < currentHour || (hour === currentHour && currentMinutes > 0));
      const isBooked = bookedSlots.includes(timeSlot00);
      slots.push({
        time: timeSlot00,
        isPast: isPastTime,
        isBooked: isBooked,
        isDisabled: isPastTime || isBooked
      });
      
      // Add :30 slot
      const timeSlot30 = `${hour.toString().padStart(2, '0')}:30`;
      const isPastTime30 = isToday && (hour < currentHour || (hour === currentHour && currentMinutes > 30));
      const isBooked30 = bookedSlots.includes(timeSlot30);
      slots.push({
        time: timeSlot30,
        isPast: isPastTime30,
        isBooked: isBooked30,
        isDisabled: isPastTime30 || isBooked30
      });
    }
    return slots;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!selectedDate || !selectedTime) {
      alert('Veuillez sélectionner une date et une heure');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      
      // Combine date and time into datetime format
      const dateTime = `${selectedDate} ${selectedTime}:00`;
      
      const appointmentData = {
        target_user_id: doctorId,
        target_role: doctor.role,
        date_time: dateTime,
        reason: patientInfo.motif || 'Consultation',
        patient_name: patientInfo.nom,
        patient_phone: patientInfo.telephone,
        patient_email: patientInfo.email,
        notes: `Patient: ${patientInfo.nom}, Téléphone: ${patientInfo.telephone}, Email: ${patientInfo.email}`,
        status: 'confirmed'
      };

      console.log('Booking appointment:', appointmentData);
      
      const response = await api.post('/rendezvous', appointmentData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.status === 201 || response.status === 200) {
        // Redirect to patient dashboard
        alert('Rendez-vous pris avec succès!');
        navigate('/patient');
      }
    } catch (error) {
      console.error('Error booking appointment:', error);
      if (error.response?.data?.message) {
        alert(error.response.data.message);
      } else {
        alert('Erreur lors de la prise de rendez-vous');
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-blue-50 flex items-center justify-center">
        <div className="animate-pulse text-gray-500">Chargement...</div>
      </div>
    );
  }

  if (!doctor) {
    return (
      <div className="min-h-screen bg-blue-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Praticien non trouvé</h2>
          <button
            onClick={() => navigate(-1)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            Retour
          </button>
        </div>
      </div>
    );
  }

  const weekDates = generateWeekDates();
  const currentMonth = weekDates.length > 0 ? weekDates[0].date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }) : '';
  const timeSlots = generateTimeSlots();

  return (
    <div className="min-h-screen bg-blue-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 text-gray-600 hover:text-blue-600 transition-colors"
            >
              <FaArrowLeft className="h-4 w-4" />
              <span className="font-medium text-sm">Retour</span>
            </button>
            <h1 className="text-lg font-semibold text-gray-900">
              Prendre rendez-vous
            </h1>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Doctor Info Card */}
          <div className="lg:col-span-1 space-y-4">
            {/* Basic Info Card */}
            <div className="bg-white border border-gray-200 p-4">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <FaUserMd className="text-gray-400 h-5 w-5" />
                </div>
                
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-sm text-gray-900 mb-1">
                    {doctor.name}
                  </h3>
                  
                  <div className="text-xs text-gray-600 mb-2">
                    {(() => {
                      let specialty = doctor.specialty || doctor.role || 'Professionnel de santé';
                      if (typeof specialty === 'string') {
                        if (specialty.startsWith('["') && specialty.endsWith('"]')) {
                          specialty = specialty.slice(2, -2);
                        } else if (specialty.startsWith('[') && specialty.endsWith(']')) {
                          try {
                            const parsed = JSON.parse(specialty);
                            specialty = Array.isArray(parsed) ? parsed[0] : specialty;
                          } catch (e) {
                            specialty = specialty.replace(/^\["/, '').replace(/"\]$/, '');
                          }
                        }
                      }
                      return specialty;
                    })()} 
                  </div>
                  
                  <div className="flex items-start gap-1 text-xs text-gray-500 mb-2">
                    <FaMapMarkerAlt className="h-2.5 w-2.5 mt-0.5 flex-shrink-0" />
                    <span className="break-words">
                      {doctor.adresse || doctor.location || 'Adresse non spécifiée'}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-1 text-xs text-gray-500">
                    <FaClock className="h-2.5 w-2.5" />
                    <span>
                      {(doctor.horaire_start || '08:00:00').substring(0, 5)} - {(doctor.horaire_end || '18:00:00').substring(0, 5)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Additional Info Card */}
            <div className="bg-white border border-gray-200 p-4">
              <h4 className="font-medium text-sm text-gray-900 mb-3">Informations pratiques</h4>
              
              {/* Presentation */}
              {doctor.presentation && (
                <div className="mb-4">
                  <h5 className="text-xs font-medium text-gray-700 mb-1">Présentation</h5>
                  <p className="text-xs text-gray-600 leading-relaxed">
                    {doctor.presentation}
                  </p>
                </div>
              )}
              
              {/* Moyens de paiement */}
              {doctor.moyens_paiement && (
                <div className="mb-4">
                  <h5 className="text-xs font-medium text-gray-700 mb-1">Moyens de paiement</h5>
                  <div className="flex flex-wrap gap-1">
                    {(Array.isArray(doctor.moyens_paiement) 
                      ? doctor.moyens_paiement 
                      : JSON.parse(doctor.moyens_paiement || '[]')
                    ).map((payment, index) => (
                      <span key={index} className="inline-block bg-blue-50 text-blue-700 text-xs px-2 py-1 rounded">
                        {payment}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              
              {/* Moyens de transport */}
              {doctor.moyens_transport && (
                <div className="mb-4">
                  <h5 className="text-xs font-medium text-gray-700 mb-1">Accès transport</h5>
                  <div className="flex flex-wrap gap-1">
                    {(Array.isArray(doctor.moyens_transport) 
                      ? doctor.moyens_transport 
                      : JSON.parse(doctor.moyens_transport || '[]')
                    ).map((transport, index) => (
                      <span key={index} className="inline-block bg-green-50 text-green-700 text-xs px-2 py-1 rounded">
                        {transport}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              
              {/* Informations pratiques */}
              {doctor.informations_pratiques && (
                <div className="mb-4">
                  <h5 className="text-xs font-medium text-gray-700 mb-1">Informations pratiques</h5>
                  <p className="text-xs text-gray-600">
                    {doctor.informations_pratiques}
                  </p>
                </div>
              )}
              
              {/* Contact d'urgence */}
              {doctor.contact_urgence && (
                <div className="mb-4">
                  <h5 className="text-xs font-medium text-gray-700 mb-1">Contact d'urgence</h5>
                  <p className="text-xs text-gray-600">
                    {doctor.contact_urgence}
                  </p>
                </div>
              )}
              
              {/* Jours disponibles */}
              {doctor.jours_disponibles && (
                <div>
                  <h5 className="text-xs font-medium text-gray-700 mb-1">Jours disponibles</h5>
                  <div className="flex flex-wrap gap-1">
                    {(Array.isArray(doctor.jours_disponibles) 
                      ? doctor.jours_disponibles 
                      : JSON.parse(doctor.jours_disponibles || '[]')
                    ).map((jour, index) => (
                      <span key={index} className="inline-block bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded">
                        {jour}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Booking Form */}
          <div className="lg:col-span-2">
            <div className="bg-white border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-6">Informations du rendez-vous</h2>
              
              <form onSubmit={handleSubmit} className="space-y-6">
                
                {/* Date Selection - Calendar View */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Date souhaitée
                  </label>
                  
                  {/* Week Navigation */}
                  <div className="flex items-center justify-between mb-3">
                    <button
                      type="button"
                      onClick={() => navigateWeek('prev')}
                      disabled={currentWeek === 0}
                      className={`p-2 rounded-md transition-colors ${
                        currentWeek === 0 
                          ? 'text-gray-300 cursor-not-allowed' 
                          : 'text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      <FaChevronLeft className="h-4 w-4" />
                    </button>
                    
                    <span className="text-sm font-medium text-gray-700 capitalize">
                      {currentMonth}
                    </span>
                    
                    <button
                      type="button"
                      onClick={() => navigateWeek('next')}
                      disabled={currentWeek === 5}
                      className={`p-2 rounded-md transition-colors ${
                        currentWeek === 5 
                          ? 'text-gray-300 cursor-not-allowed' 
                          : 'text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      <FaChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                  
                  {/* Calendar Grid */}
                  <div className="grid grid-cols-7 gap-2">
                    {weekDates.map(dateObj => (
                      <button
                        key={dateObj.value}
                        type="button"
                        onClick={() => !dateObj.isDisabled && setSelectedDate(dateObj.value)}
                        disabled={dateObj.isDisabled}
                        className={`p-3 text-center rounded-md border transition-colors ${
                          dateObj.isDisabled
                            ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                            : selectedDate === dateObj.value
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        <div className="text-xs font-medium mb-1">
                          {dateObj.dayName}
                        </div>
                        <div className="text-sm">
                          {dateObj.dayNumber}
                        </div>
                        {dateObj.isDisabled && !dateObj.isDoctorAvailable && (
                          <div className="text-xs text-gray-400 mt-1">
                            Non dispo
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Time Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Heure souhaitée
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {timeSlots.map(slot => (
                      <button
                        key={slot.time}
                        type="button"
                        onClick={() => !slot.isDisabled && setSelectedTime(slot.time)}
                        disabled={slot.isDisabled}
                        className={`px-3 py-2 text-xs font-medium rounded border transition-colors ${
                          slot.isDisabled
                            ? slot.isBooked
                              ? 'bg-red-100 text-red-400 border-red-200 cursor-not-allowed'
                              : 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                            : selectedTime === slot.time
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        {slot.time}
                        {slot.isBooked && <span className="ml-1 text-xs">✗</span>}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Patient Information */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nom complet *
                  </label>
                  <input
                    type="text"
                    value={patientInfo.nom}
                    onChange={(e) => setPatientInfo({...patientInfo, nom: e.target.value})}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Nom et prénom"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Téléphone *
                    </label>
                    <input
                      type="tel"
                      value={patientInfo.telephone}
                      onChange={(e) => setPatientInfo({...patientInfo, telephone: e.target.value})}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      value={patientInfo.email}
                      onChange={(e) => setPatientInfo({...patientInfo, email: e.target.value})}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Motif de consultation
                  </label>
                  <textarea
                    value={patientInfo.motif}
                    onChange={(e) => setPatientInfo({...patientInfo, motif: e.target.value})}
                    rows={3}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Décrivez brièvement le motif de votre consultation..."
                  />
                </div>

                {/* Submit Button */}
                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="flex-1 bg-gray-100 text-gray-700 px-4 py-3 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-blue-600 text-white px-4 py-3 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
                  >
                    Confirmer le rendez-vous
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RendezVous;
