import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { FaArrowLeft, FaUserMd, FaMapMarkerAlt, FaClock, FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import api from '../api';

// Text sanitization helpers
const decodeUnicodeEscapes = (input) => {
  try {
    if (typeof input !== 'string') return input;
    if (!input.includes('\\u')) return input;
    return input.replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
  } catch {
    return input;
  }
};

const stripDiacritics = (s) => {
  try {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  } catch {
    return String(s || '');
  }
};

// For short labels/chips: ascii lowercase, no punctuation
const sanitizeLabel = (s) => {
  let t = decodeUnicodeEscapes(String(s ?? ''));
  t = stripDiacritics(t).toLowerCase();
  t = t.replace(/[^a-z0-9\s]/g, ' '); // remove symbols/punctuation
  t = t.replace(/\s+/g, ' ').trim();
  return t;
};

// For longer texts (addresses), keep punctuation but remove accents
const sanitizeTextKeepPunct = (s) => {
  let t = decodeUnicodeEscapes(String(s ?? ''));
  t = stripDiacritics(t);
  return t;
};

const RendezVous = () => {
  const { doctorSlug } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [doctorId, setDoctorId] = useState(null);
  const [isAuthed, setIsAuthed] = useState(false);
  
  // Day helpers for consistent ordering
  const dayOrder = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
  const normalizeDay = (d) => {
    if (!d) return null;
    const lower = d.toString().trim().toLowerCase();
    const map = {
      lundi: 'Lundi',
      mardi: 'Mardi', 
      mercredi: 'Mercredi',
      jeudi: 'Jeudi',
      vendredi: 'Vendredi',
      samedi: 'Samedi',
      dimanche: 'Dimanche',
    };
    return map[lower] || null;
  };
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

  // Preselect time from ?time=HH:mm query parameter
  useEffect(() => {
    const timeParam = searchParams.get('time');
    if (timeParam) {
      setSelectedTime(timeParam);
    }
  }, [searchParams]);

  // Preselect date from ?date=YYYY-MM-DD and move calendar to that week
  useEffect(() => {
    const dateParam = searchParams.get('date');
    if (!dateParam) return;
    try {
      // Use local midnight to avoid timezone shift
      const target = new Date(`${dateParam}T00:00:00`);
      if (isNaN(target.getTime())) return;
      const today = new Date();

      // Helper to get Monday for a given date
      const getMonday = (d) => {
        const c = new Date(d);
        const dow = c.getDay();
        const mondayOffset = (dow === 0 ? -6 : 1 - dow);
        c.setDate(c.getDate() + mondayOffset);
        c.setHours(0,0,0,0);
        return c;
      };

      setSelectedDate(dateParam);

      const tm = getMonday(target);
      const cm = getMonday(today);
      const deltaDays = Math.round((tm - cm) / (24 * 60 * 60 * 1000));
      const weeksAhead = Math.floor(deltaDays / 7);
      if (weeksAhead >= 0) {
        setCurrentWeek(Math.min(5, weeksAhead));
      }
    } catch (_) {}
  }, [searchParams]);

  // If an explicit id is provided (e.g. from profile pages), use it directly
  useEffect(() => {
    const idParam = searchParams.get('id');
    if (idParam) {
      const idNum = parseInt(idParam, 10);
      if (!Number.isNaN(idNum) && idNum > 0) {
        setDoctorId(idNum);
      }
    }
  }, [searchParams]);

  useEffect(() => {
    // Resolve slug to user ID only AFTER authentication check passes to avoid back-looping
    const resolveSlugToId = async () => {
      if (!isAuthed || !doctorSlug || doctorId) return; // already have ID from query
      try {
        const safe = encodeURIComponent(doctorSlug);
        const resp = await api.get(`/profiles/slug/${safe}`);
        const payload = resp?.data?.data ?? resp?.data;
        if (payload && payload.id) {
          setDoctorId(payload.id);
          return;
        }
      } catch (e) {
        // fall through to specific org slug endpoints as a last resort
      }
      try {
        const resp2 = await api.get(`/pharmacies/slug/${encodeURIComponent(doctorSlug)}`);
        const payload2 = resp2?.data?.data ?? resp2?.data;
        if (payload2 && payload2.id) {
          setDoctorId(payload2.id);
          return;
        }
      } catch (_) {}
      try {
        const resp3 = await api.get(`/parapharmacies/slug/${encodeURIComponent(doctorSlug)}`);
        const payload3 = resp3?.data?.data ?? resp3?.data;
        if (payload3 && payload3.id) {
          setDoctorId(payload3.id);
          return;
        }
      } catch (_) {}
      console.error('Unable to resolve slug to user ID:', doctorSlug);
      navigate(-1);
    };

    resolveSlugToId();
  }, [doctorSlug, navigate, isAuthed]);

  useEffect(() => {
    // Check authentication
    const checkAuth = async () => {
      const token = localStorage.getItem('token');
      
      if (!token) {
        // Not logged in - redirect to auth with return URL
        const nextUrl = window.location.pathname + window.location.search;
        navigate(`/patient-auth?next=${encodeURIComponent(nextUrl)}`);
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
          // Not a patient - redirect to auth with return URL
          const nextUrl = window.location.pathname + window.location.search;
          navigate(`/patient-auth?next=${encodeURIComponent(nextUrl)}`);
          return;
        }
        
        setUser(userData);
        setIsAuthed(true);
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
        const nextUrl = window.location.pathname + window.location.search;
        navigate(`/patient-auth?next=${encodeURIComponent(nextUrl)}`);
        return;
      }
    };
    
    const fetchDoctor = async () => {
      try {
        console.log('=== FETCHING PROFESSIONAL DATA FOR RENDEZVOUS ===');
        console.log('Professional Slug:', doctorSlug);
        console.log('Professional ID:', doctorId);
        
        // Use dedicated rendezvous API endpoint
        const response = await api.get(`/rendezvous/professional/${doctorId}`);
        const doctorData = response.data;
        
        console.log('=== RENDEZVOUS API RESPONSE ===');
        console.log('Professional name:', doctorData.name);
        console.log('Professional role:', doctorData.role);
        console.log('Working days (jours_disponibles):', doctorData.jours_disponibles);
        console.log('Transport methods (moyens_transport):', doctorData.moyens_transport);
        console.log('Payment methods (moyens_paiement):', doctorData.moyens_paiement);
        console.log('Working hours:', doctorData.horaire_start, '-', doctorData.horaire_end);
        console.log('Address:', doctorData.adresse);
        console.log('City:', doctorData.ville);
        console.log('Full professional data:', doctorData);
        console.log('=== END RENDEZVOUS DEBUG ===');
        
        setDoctor(doctorData);
        
        // Check if professional is in vacation mode and redirect with warning
        if (doctorData.disponible === false) {
          navigate(-1);
          // Could add toast notification here if toast is available
          return;
        }
      } catch (error) {
        console.error('Error fetching professional data for rendezvous:', error);
        
        // Fallback to original endpoints if new API fails
        try {
          console.log('Fallback: trying /professionals endpoint...');
          const fallbackResponse = await api.get(`/professionals/${doctorId}`);
          const fallbackData = fallbackResponse.data;
          setDoctor(fallbackData);
          
          // Check vacation mode in fallback data too
          if (fallbackData.disponible === false) {
            navigate(-1);
            return;
          }
        } catch (fallbackError) {
          console.error('Fallback also failed:', fallbackError);
          setDoctor(null);
        }
      } finally {
        setLoading(false);
      }
    };
    
    checkAuth();
    if (doctorId) {
      fetchDoctor();
    }
  }, [doctorId, navigate, doctorSlug]);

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
    // Base references for today and midnight cutoff
    const now = new Date();
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayString = now.toDateString();

    // Compute Monday of the week, offset by currentWeek (0 = this week, 1 = next, ...)
    const startOfWeek = new Date(now);
    const dow = startOfWeek.getDay(); // 0..6 (Sun..Sat)
    const mondayOffset = (dow === 0 ? -6 : 1 - dow); // Move to Monday
    startOfWeek.setDate(startOfWeek.getDate() + mondayOffset + currentWeek * 7);

    const weekDates = [];
    
    // Get doctor's working days from jours_disponibles - ONLY use what they selected
    let doctorWorkingDays = [];
    
    console.log('=== CALENDAR DEBUG ===');
    console.log('Doctor jours_disponibles:', doctor?.jours_disponibles);
    
    if (doctor?.jours_disponibles && Array.isArray(doctor.jours_disponibles)) {
      const filtered = doctor.jours_disponibles
        .filter(day => day && day.trim())
        .map(normalizeDay)
        .filter(Boolean);
      const uniqueDays = Array.from(new Set(filtered));
      const sortedDays = uniqueDays.sort((a, b) => dayOrder.indexOf(a) - dayOrder.indexOf(b));
      
      if (sortedDays.length > 0) {
        doctorWorkingDays = sortedDays;
        console.log('Using professional selected days:', doctorWorkingDays);
      }
    }
    
    // NO FALLBACK - only show days the professional actually selected
    if (doctorWorkingDays.length === 0) {
      console.log('Professional has not selected any working days - calendar will show no available days');
    }
    
    console.log('Final working days (professional selected only):', doctorWorkingDays);
    console.log('=== END CALENDAR DEBUG ===');

    // Map French day names to numbers (1 = Monday, 7 = Sunday)
    const dayNameToNumber = {
      'lundi': 1, 'mardi': 2, 'mercredi': 3, 'jeudi': 4, 'vendredi': 5, 'samedi': 6, 'dimanche': 7
    };

    const workingDayNumbers = doctorWorkingDays.map(day => 
      dayNameToNumber[day.toLowerCase()] || dayNameToNumber[day.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')]
    ).filter(Boolean);

    for (let i = 0; i < 7; i++) {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + i);
      
      const dayOfWeek = date.getDay();
      const dayNumber = dayOfWeek === 0 ? 7 : dayOfWeek; // Convert Sunday from 0 to 7
      
      const isPastDate = date < todayMidnight;
      const isDoctorAvailable = workingDayNumbers.includes(dayNumber);
      
      weekDates.push({
        date: date,
        value: date.toISOString().split('T')[0],
        dayName: date.toLocaleDateString('fr-FR', { weekday: 'short' }),
        dayNumber: date.getDate(),
        isToday: date.toDateString() === todayString,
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
    
    for (let hour = startHour; hour <= endHour; hour++) {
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
      
      // Add :30 slot (but not for the last hour to avoid going beyond end time)
      if (hour < endHour) {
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
    }
    return slots;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!selectedDate || !selectedTime) {
      toast.warn('Veuillez sélectionner une date et une heure', {
        position: "top-right",
        autoClose: 3000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
      });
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

      
      const response = await api.post('/rendezvous', appointmentData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.status === 201 || response.status === 200) {
        // Show success toast
        toast.success('Rendez-vous confirmé avec succès!', {
          position: "top-right",
          autoClose: 4000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
        });
        
        // Redirect to patient dashboard after a short delay
        setTimeout(() => {
          navigate('/patient');
        }, 1500);
      }
    } catch (error) {
      console.error('Error booking appointment:', error);
      if (error.response?.data?.message) {
        toast.error(`${error.response.data.message}`, {
          position: "top-right",
          autoClose: 5000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
        });
      } else {
        toast.error('Erreur lors de la prise de rendez-vous', {
          position: "top-right",
          autoClose: 5000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
        });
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
  const fullAddress = [doctor?.adresse, doctor?.ville].filter(Boolean).join(', ');
  const mapEmbedUrl = fullAddress ? `https://www.google.com/maps?q=${encodeURIComponent(fullAddress)}&output=embed` : null;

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
                  <h3 className="font-medium text-sm text-gray-900 mb-1 whitespace-normal break-words">
                    {(() => {
                      const orgName = doctor?.nom_clinique || doctor?.nom_pharmacie || doctor?.nom_parapharmacie || doctor?.nom_labo || doctor?.nom_centre || doctor?.org_name;
                      return orgName || doctor?.name;
                    })()}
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
                      return sanitizeLabel(specialty);
                    })()} 
                  </div>
                  
                  <div className="flex items-start gap-1 text-xs text-gray-500 mb-2">
                    <FaMapMarkerAlt className="h-2.5 w-2.5 mt-0.5 flex-shrink-0" />
                    <span className="break-words">
                      {sanitizeTextKeepPunct(doctor.adresse || doctor.location || 'Adresse non specifiee')}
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
              {(doctor.presentation || doctor.org_presentation) && (
                <div className="mb-4">
                  <h5 className="text-xs font-medium text-gray-700 mb-1">Présentation</h5>
                  <p className="text-xs text-gray-600 leading-relaxed">
                    {doctor.presentation || doctor.org_presentation}
                  </p>
                </div>
              )}
              
              {/* Moyens de paiement */}
              <div className="mb-4">
                <h5 className="text-xs font-medium text-gray-700 mb-1">Moyens de paiement</h5>
                <div className="flex flex-wrap gap-1">
                  {(() => {
                    // NO FALLBACK - only show actual database data
                    const moyensData = doctor.moyens_paiement || doctor.profile?.moyens_paiement;
                    if (moyensData) {
                      try {
                        const payments = Array.isArray(moyensData) 
                          ? moyensData 
                          : typeof moyensData === 'string' 
                            ? JSON.parse(moyensData) 
                            : [];
                        if (payments.length > 0) {
                          return payments.map((payment, index) => (
                            <span key={index} className="inline-block bg-blue-50 text-blue-700 text-xs px-2 py-1 rounded">
                              {sanitizeLabel(payment)}
                            </span>
                          ));
                        }
                      } catch (e) {
                        console.error('Error parsing moyens_paiement:', e);
                      }
                    }
                    return <span className="text-xs text-gray-500 italic">Aucun moyen de paiement renseigné</span>;
                  })()}
                </div>
              </div>
              
              {/* Moyens de transport */}
              <div className="mb-4">
                <h5 className="text-xs font-medium text-gray-700 mb-1">Accès transport</h5>
                <div className="flex flex-wrap gap-1">
                  {(() => {
                    // NO FALLBACK - only show actual database data
                    if (doctor.moyens_transport && Array.isArray(doctor.moyens_transport)) {
                      const filtered = doctor.moyens_transport.filter(transport => transport && transport.trim());
                      if (filtered.length > 0) {
                        return filtered.map((transport, index) => (
                          <span key={index} className="inline-block bg-green-50 text-green-700 text-xs px-2 py-1 rounded">
                            {sanitizeLabel(transport)}
                          </span>
                        ));
                      }
                    }
                    
                    return <span className="text-xs text-gray-500 italic">Aucun moyen de transport renseigné</span>;
                  })()}
                </div>
              </div>
              
              {/* Informations pratiques */}
              <div className="mb-4">
                <h5 className="text-xs font-medium text-gray-700 mb-1">Informations pratiques</h5>
                <p className="text-xs text-gray-600">
                  {doctor.informations_pratiques || "Informations pratiques non renseignées"}
                </p>
              </div>

              {/* Carte */}
              <div className="mb-4">
                <h5 className="text-xs font-medium text-gray-700 mb-1">Carte</h5>
                <div className="relative h-40 bg-gray-100 rounded overflow-hidden border">
                  {mapEmbedUrl ? (
                    <iframe
                      src={mapEmbedUrl}
                      title="Carte de l'adresse"
                      className="w-full h-full border-0"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                  ) : (
                    <div className="h-full flex items-center justify-center text-gray-400 text-xs">
                      Adresse indisponible
                    </div>
                  )}
                </div>
                {fullAddress && (
                  <a
                    href={`https://www.google.com/maps?q=${encodeURIComponent(fullAddress)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-block text-[11px] text-blue-600 hover:underline"
                  >
                    Ouvrir dans Google Maps
                  </a>
                )}
              </div>
              
              {/* Contact d'urgence */}
              <div className="mb-4">
                <h5 className="text-xs font-medium text-gray-700 mb-1">Contact d'urgence</h5>
                <p className="text-xs text-gray-600">
                  {doctor.contact_urgence || "Contact d'urgence non renseigné"}
                </p>
              </div>
              
              {/* Jours disponibles */}
              <div>
                <h5 className="text-xs font-medium text-gray-700 mb-1">Jours disponibles</h5>
                <div className="flex flex-wrap gap-1">
                  {(() => {
                    // Use jours_disponibles from API response with proper ordering
                    if (doctor.jours_disponibles && Array.isArray(doctor.jours_disponibles)) {
                      const filtered = doctor.jours_disponibles
                        .filter(day => day && day.trim())
                        .map(normalizeDay)
                        .filter(Boolean);
                      const uniqueDays = Array.from(new Set(filtered));
                      const sortedDays = uniqueDays.sort((a, b) => dayOrder.indexOf(a) - dayOrder.indexOf(b));
                      
                      if (sortedDays.length > 0) {
                        return sortedDays.map((jour, index) => (
                          <span key={index} className="inline-block bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded">
                            {jour}
                          </span>
                        ));
                      }
                    }
                    
                    // NO FALLBACK - only show what professional selected
                    return (
                      <span className="inline-block bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded">
                        Aucun jour sélectionné
                      </span>
                    );
                  })()}
                </div>
              </div>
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
      
      {/* Toast Container */}
      <ToastContainer
        position="top-right"
        autoClose={4000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
      />
    </div>
  );
};

export default RendezVous;
