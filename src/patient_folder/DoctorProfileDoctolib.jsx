import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  FaUser, 
  FaMapMarkerAlt, 
  FaPhone, 
  FaCheckCircle,
  FaArrowLeft,
  FaStar,
  FaGraduationCap,
  FaBriefcase,
  FaEuroSign,
  FaClock,
  FaAccessibleIcon,
  FaCalendarAlt,
  FaBus
} from 'react-icons/fa';
import api from '../api';
import AppointmentBooking from './AppointmentBooking';

const DoctorProfile = () => {
  const { nameSlug } = useParams();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bookingDialog, setBookingDialog] = useState({ isOpen: false });
  const [activeSection, setActiveSection] = useState('essentiel');
  
  // Refs for scroll sections
  const essentielRef = useRef(null);
  const carteRef = useRef(null);
  const presentationRef = useRef(null);
  const horairesRef = useRef(null);

  useEffect(() => {
    const fetchDoctor = async () => {
      setLoading(true);
      try {
        // Extract ID from localStorage or URL state
        const storedProfileData = localStorage.getItem(`profile_${nameSlug}`);
        let profileId = null;
        
        if (storedProfileData) {
          const data = JSON.parse(storedProfileData);
          profileId = data.id;
        }
        
        if (!profileId) {
          console.error('No profile ID found for slug:', nameSlug);
          setDoctor(null);
          setLoading(false);
          return;
        }
        
        // Try different endpoints based on profile type
        let response;
        try {
          response = await api.get(`/medecins/${profileId}`);
        } catch (error) {
          // If doctor endpoint fails, try organization endpoint
          if (error.response?.status === 404) {
            try {
              response = await api.get(`/organisations/${profileId}`);
            } catch (orgError) {
              // If both fail, try generic user endpoint
              response = await api.get(`/users/${profileId}`);
            }
          } else {
            throw error;
          }
        }
        
        setDoctor(response.data);
      } catch (error) {
        console.error('Error fetching doctor:', error);
        setDoctor(null);
      } finally {
        setLoading(false);
      }
    };
    fetchDoctor();
  }, [nameSlug]);

  // Scroll spy effect to update active section
  useEffect(() => {
    const handleScroll = () => {
      const sections = [
        { id: 'essentiel', ref: essentielRef },
        { id: 'carte', ref: carteRef },
        { id: 'presentation', ref: presentationRef },
        { id: 'horaires', ref: horairesRef }
      ];

      const scrollPosition = window.scrollY + 200;

      for (let i = sections.length - 1; i >= 0; i--) {
        const section = sections[i];
        if (section.ref.current && section.ref.current.offsetTop <= scrollPosition) {
          setActiveSection(section.id);
          break;
        }
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Smooth scroll to section
  const scrollToSection = (sectionId) => {
    const refs = {
      essentiel: essentielRef,
      carte: carteRef,
      presentation: presentationRef,
      horaires: horairesRef
    };
    
    const targetRef = refs[sectionId];
    if (targetRef.current) {
      const headerHeight = 120;
      const targetPosition = targetRef.current.offsetTop - headerHeight;
      window.scrollTo({
        top: targetPosition,
        behavior: 'smooth'
      });
    }
  };

  const profile = doctor;

  const tabs = [
    { id: 'essentiel', label: "L'essentiel" },
    { id: 'carte', label: 'Carte' },
    { id: 'presentation', label: 'Présentation' },
    { id: 'horaires', label: 'Horaires' }
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-pulse text-gray-500">Chargement du profil...</div>
      </div>
    );
  }

  if (!doctor) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <button onClick={() => navigate(-1)} className="mb-4 inline-flex items-center text-blue-600 hover:text-blue-800">
          <FaArrowLeft className="mr-2" /> Retour
        </button>
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <p className="text-gray-600">Professionnel de santé introuvable.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Doctolib-style Header */}
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            {/* Back Button */}
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
            >
              <FaArrowLeft className="w-4 h-4" />
              <span className="font-medium">Retour</span>
            </button>

            {/* Navigation Tabs - Flat Design */}
            <nav className="hidden md:flex space-x-6">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => scrollToSection(tab.id)}
                  className={`py-3 px-4 font-medium text-sm transition-colors ${
                    activeSection === tab.id
                      ? 'bg-blue-50 text-blue-600'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>

            {/* Book Appointment Button */}
            {/* Hide RDV button for pharmacies and parapharmacies */}
            {!['pharmacie', 'parapharmacie'].includes(profile?.role_name || profile?.type) && (
              <button
                onClick={() => navigate(`/rendez-vous/${doctor?.id}`)}
                disabled={profile?.disponible === false}
                className={`px-6 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 ${
                  profile?.disponible === false
                    ? 'bg-gradient-to-r from-gray-400 to-gray-500 text-gray-300 cursor-not-allowed border-2 border-gray-300 opacity-60'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                <FaCalendarAlt className="w-4 h-4" />
                {profile?.disponible === false ? '🚫 Indisponible (Vacances)' : 'Prendre RDV'}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Vacation Mode Warning */}
      {profile?.disponible === false && (
        <div className="bg-gradient-to-r from-red-50 to-orange-50 border-b-4 border-red-400">
          <div className="max-w-6xl mx-auto px-4 py-6">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-orange-500 rounded-full flex items-center justify-center mr-4 flex-shrink-0">
                <FaCalendarAlt className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <h2 className="text-red-800 font-bold text-xl mb-1">⚠️ Professionnel en vacances</h2>
                <p className="text-red-700 font-medium">
                  Ce professionnel n'accepte pas de nouveaux rendez-vous actuellement.
                  {profile?.absence_end_date && (
                    <span className="block mt-1 font-semibold">
                      📅 Retour prévu le {new Date(profile.absence_end_date).toLocaleDateString('fr-FR', {
                        weekday: 'long',
                        year: 'numeric', 
                        month: 'long',
                        day: 'numeric'
                      })}
                    </span>
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Doctolib-style Hero Section */}
      <div className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex items-start gap-6">
            {/* Profile Image */}
            <div className="w-32 h-32 bg-gradient-to-br from-blue-100 to-blue-200 rounded-full flex items-center justify-center flex-shrink-0 border-2 border-blue-200">
              {profile?.profile_image ? (
                <img
                  src={profile.profile_image}
                  alt={doctor.name}
                  className="w-full h-full object-cover rounded-full"
                />
              ) : (
                <FaUser className="w-16 h-16 text-blue-600" />
              )}
            </div>

            {/* Doctor Info */}
            <div className="flex-1">
              <div className="flex items-start justify-between">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">
                    {doctor.name}
                  </h1>
                  <p className="text-xl text-blue-600 font-semibold mb-3">
                    {(() => {
                      let specialty = profile?.specialty || doctor.role || 'Professionnel de santé';
                      if (typeof specialty === 'string') {
                        // Remove brackets and quotes if present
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
                  </p>
                  
                  {/* Address */}
                  <div className="flex items-center text-gray-700 mb-4">
                    <FaMapMarkerAlt className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="font-medium">
                      {profile?.adresse}, {profile?.ville || doctor.ville}
                    </span>
                  </div>
                  
                  {/* Rating */}
                  <div className="flex items-center bg-yellow-50 px-4 py-2 rounded-full w-fit">
                    <FaStar className="w-5 h-5 text-yellow-500 mr-2" />
                    <span className="font-bold text-lg text-gray-900">
                      {profile?.rating || '4.8'}
                    </span>
                  </div>
                </div>
              </div>
              
              {/* Quick Info Bar */}
              <div className="flex items-center gap-8 mt-6 text-sm text-gray-600">
                {profile?.experience_years && (
                  <div className="flex items-center">
                    <FaBriefcase className="w-4 h-4 mr-2" />
                    <span>{profile.experience_years} ans d'expérience</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Tabs */}
      <div className="md:hidden bg-white border-b">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => scrollToSection(tab.id)}
                className={`flex-shrink-0 px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 ${
                  activeSection === tab.id
                    ? 'text-blue-600 border-blue-600'
                    : 'text-gray-600 border-transparent'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content - Doctolib Style */}
      <main className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        
        {/* L'essentiel Section - Doctolib Style */}
        <section ref={essentielRef} id="essentiel" className="scroll-mt-24">
          <div className="space-y-6">
            {/* Resume Section */}
            <div className="bg-gray-50 border border-gray-200 p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Résumé</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="space-y-3">
                  <div className="flex items-center">
                    <FaClock className="w-4 h-4 mr-3 text-gray-500" />
                    <div>
                      <div className="font-medium text-gray-900">Horaires</div>
                      <div className="text-gray-600">
                        {profile?.horaire_start && profile?.horaire_end 
                          ? `${profile.horaire_start} - ${profile.horaire_end}`
                          : 'Non spécifiés'
                        }
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center">
                    <FaMapMarkerAlt className="w-4 h-4 mr-3 text-gray-500" />
                    <div>
                      <div className="font-medium text-gray-900">Adresse</div>
                      <div className="text-gray-600">
                        {profile?.adresse}, {profile?.ville || doctor.ville}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="space-y-3">
                  {profile?.experience_years && (
                    <div className="flex items-center">
                      <FaBriefcase className="w-4 h-4 mr-3 text-gray-500" />
                      <div>
                        <div className="font-medium text-gray-900">Expérience</div>
                        <div className="text-gray-600">{profile.experience_years} ans</div>
                      </div>
                    </div>
                  )}
                  {profile?.phone && (
                    <div className="flex items-center">
                      <FaPhone className="w-4 h-4 mr-3 text-gray-500" />
                      <div>
                        <div className="font-medium text-gray-900">Téléphone</div>
                        <div className="text-gray-600">{profile.phone}</div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>


            {/* Expertises et actes */}
            <div className="bg-white border border-gray-200 p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Expertises et actes</h3>
              {profile?.specialty ? (
                <div className="flex flex-wrap gap-3">
                  {(() => {
                    let specialties = [];
                    try {
                      let rawSpecialty = profile.specialty;
                      
                      // Handle string that looks like an array: '["Kinésithérapie neurologique"]'
                      if (typeof rawSpecialty === 'string') {
                        // Remove outer brackets and quotes if present
                        if (rawSpecialty.startsWith('["') && rawSpecialty.endsWith('"]')) {
                          rawSpecialty = rawSpecialty.slice(2, -2);
                          specialties = [rawSpecialty];
                        } else if (rawSpecialty.startsWith('[') && rawSpecialty.endsWith(']')) {
                          // Try to parse as JSON array
                          specialties = JSON.parse(rawSpecialty);
                        } else {
                          specialties = [rawSpecialty];
                        }
                      } else if (Array.isArray(rawSpecialty)) {
                        specialties = rawSpecialty;
                      } else {
                        specialties = [rawSpecialty];
                      }
                    } catch (e) {
                      // Fallback: treat as plain string
                      let cleanSpecialty = profile.specialty;
                      if (typeof cleanSpecialty === 'string') {
                        // Remove brackets and quotes manually
                        cleanSpecialty = cleanSpecialty.replace(/^\["/, '').replace(/"\]$/, '');
                      }
                      specialties = [cleanSpecialty];
                    }
                    return specialties.map((spec, index) => (
                      <span key={index} className="bg-blue-100 text-blue-800 px-4 py-2 rounded-full text-sm font-medium border border-blue-200">
                        {spec}
                      </span>
                    ));
                  })()
                  }
                </div>
              ) : (
                <p className="text-gray-500">Spécialités non spécifiées</p>
              )}
              <button className="text-blue-600 hover:underline mt-3 text-sm">▾ Voir plus</button>
            </div>
          </div>
        </section>

        {/* Carte Section - Doctolib Style */}
        <section ref={carteRef} id="carte" className="scroll-mt-24">
          <div className="bg-white border border-gray-200 overflow-hidden">
            {/* Map */}
            <div className="bg-gray-200 h-80 flex items-center justify-center">
              <div className="text-center text-gray-500">
                <FaMapMarkerAlt className="w-12 h-12 mx-auto mb-3" />
                <p className="text-lg font-medium">Carte interactive</p>
                <p className="text-sm">{profile?.adresse}, {profile?.ville || doctor.ville}</p>
              </div>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Moyens de transport - Real Data */}
              {profile?.moyens_transport && (
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center">
                    <FaBus className="w-5 h-5 mr-3 text-blue-600" />
                    Moyens de transport
                  </h3>
                  <div className="space-y-1">
                    {(() => {
                      let transports = [];
                      try {
                        transports = typeof profile.moyens_transport === 'string' 
                          ? JSON.parse(profile.moyens_transport) 
                          : profile.moyens_transport;
                      } catch (e) {
                        transports = [];
                      }
                      return transports.map((transport, index) => (
                        <div key={index} className="text-gray-700 ml-8">
                          {transport}
                        </div>
                      ));
                    })()
                    }
                  </div>
                </div>
              )}

              {/* Moyens de paiement - Real Data */}
              {profile?.moyens_paiement && (
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center">
                    <FaEuroSign className="w-5 h-5 mr-3 text-green-600" />
                    Moyens de paiement
                  </h3>
                  <div className="space-y-1">
                    {(() => {
                      let paiements = [];
                      try {
                        paiements = typeof profile.moyens_paiement === 'string' 
                          ? JSON.parse(profile.moyens_paiement) 
                          : profile.moyens_paiement;
                      } catch (e) {
                        paiements = [];
                      }
                      return paiements.map((paiement, index) => (
                        <div key={index} className="text-gray-700 ml-8">
                          {paiement}
                        </div>
                      ));
                    })()
                    }
                  </div>
                </div>
              )}

              {/* Informations pratiques - Real Data */}
              {profile?.informations_pratiques && (
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-3">Informations pratiques</h3>
                  <div className="text-gray-700">
                    <p>{profile.informations_pratiques}</p>
                  </div>
                </div>
              )}

              {/* Contact d'urgence - Real Data */}
              {profile?.contact_urgence && (
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-3">Contact d'urgence</h3>
                  <div className="flex items-center text-gray-700">
                    <FaPhone className="w-4 h-4 mr-3 text-red-600" />
                    <span>{profile.contact_urgence}</span>
                  </div>
                </div>
              )}

              {/* RDV patients suivis uniquement - Real Data */}
              {profile?.rdv_patients_suivis_uniquement !== undefined && (
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-3">Politique de rendez-vous</h3>
                  <div className="flex items-center text-gray-700">
                    <FaCheckCircle className={`w-4 h-4 mr-3 ${profile.rdv_patients_suivis_uniquement ? 'text-orange-600' : 'text-green-600'}`} />
                    <span>
                      {profile.rdv_patients_suivis_uniquement 
                        ? 'Rendez-vous réservés aux patients déjà suivis'
                        : 'Accepte de nouveaux patients'
                      }
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Presentation Section - Doctolib Style */}
        <section ref={presentationRef} id="presentation" className="scroll-mt-24">
          <div className="space-y-6">
            {/* Presentation text */}
            {profile?.presentation && (
              <div className="bg-white border border-gray-200 p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-4">Présentation</h3>
                <p className="text-gray-700 leading-relaxed text-base">{profile.presentation}</p>
              </div>
            )}

            {/* Diplomas */}
            {profile?.diplomes && Array.isArray(profile.diplomes) && profile.diplomes.length > 0 && (
              <div className="bg-white border border-gray-200 p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
                  <FaGraduationCap className="mr-3 text-blue-600 w-5 h-5" />
                  Études et diplômes
                </h3>
                <div className="space-y-4">
                  {profile.diplomes.map((diplome, index) => (
                    <div key={index} className="border-l-4 border-blue-500 pl-4">
                      <div className="font-semibold text-gray-900">{diplome.nom || diplome.title}</div>
                      <div className="text-gray-600">{diplome.etablissement || diplome.institution || diplome.universite}</div>
                      {(diplome.annee || diplome.year) && <div className="text-gray-500 text-sm">{diplome.annee || diplome.year}</div>}
                    </div>
                  ))}
                </div>
              </div>
            )}


            {/* Experience */}
            {profile?.experiences && (
              typeof profile.experiences === 'string' ? 
                JSON.parse(profile.experiences).length > 0 : 
                Array.isArray(profile.experiences) && profile.experiences.length > 0
            ) && (
              <div className="bg-white border border-gray-200 p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
                  <FaBriefcase className="mr-3 text-green-600 w-5 h-5" />
                  Expériences
                </h3>
                <div className="space-y-4">
                  {(typeof profile.experiences === 'string' ? JSON.parse(profile.experiences) : profile.experiences).map((exp, index) => {
                    // Parse experience data if it's a string
                    let experienceData = exp;
                    if (typeof exp === 'string') {
                      try {
                        experienceData = JSON.parse(exp);
                      } catch (e) {
                        console.error('Error parsing experience:', e);
                        return null;
                      }
                    }
                    
                    // Format date period
                    let periode = '';
                    if (experienceData.dateDebut) {
                      const startYear = new Date(experienceData.dateDebut).getFullYear();
                      if (experienceData.dateFin) {
                        const endYear = new Date(experienceData.dateFin).getFullYear();
                        periode = `${startYear} - ${endYear}`;
                      } else {
                        periode = `${startYear} - Présent`;
                      }
                    } else if (experienceData.periode && experienceData.periode !== '111111111111111111') {
                      periode = experienceData.periode;
                    } else if (experienceData.period) {
                      periode = experienceData.period;
                    }
                    
                    return (
                      <div key={index} className="border-l-4 border-green-500 pl-4">
                        <div className="font-semibold text-gray-900">{experienceData.poste || experienceData.position}</div>
                        <div className="text-gray-600">{experienceData.etablissement || experienceData.institution}</div>
                        {experienceData.description && (
                          <div className="text-gray-600 text-sm mt-1">{experienceData.description}</div>
                        )}
                        {periode && <div className="text-gray-500 text-sm mt-1">{periode}</div>}
                      </div>
                    );
                  }).filter(Boolean)}
                </div>
              </div>
            )}

            {!profile?.presentation && !profile?.diplomes && !profile?.experiences && (
              <div className="bg-white border border-gray-200 p-8 text-center">
                <p className="text-gray-500">Aucune information de présentation disponible</p>
              </div>
            )}
          </div>
        </section>

        {/* Horaires Section - Doctolib Style */}
        <section ref={horairesRef} id="horaires" className="scroll-mt-24">
          <div className="bg-white border border-gray-200 p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
              <FaClock className="mr-3 text-purple-600 w-5 h-5" />
              Horaires d'ouverture
            </h3>
            <div className="space-y-4">
              {/* Horaires généraux */}
              {(profile?.horaires || (profile?.horaire_start && profile?.horaire_end)) && (
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">Horaires généraux</h4>
                  {profile?.horaires && (
                    <p className="text-gray-700">
                      {typeof profile.horaires === 'object' && profile.horaires.start && profile.horaires.end 
                        ? `${profile.horaires.start} - ${profile.horaires.end}`
                        : typeof profile.horaires === 'string' 
                        ? profile.horaires
                        : 'Horaires disponibles'
                      }
                    </p>
                  )}
                  {profile?.horaire_start && profile?.horaire_end && (
                    <p className="text-gray-700">
                      {profile.horaire_start} - {profile.horaire_end}
                    </p>
                  )}
                </div>
              )}
              
              {/* Jours disponibles - Real Data */}
              {profile?.jours_disponibles && (
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">Jours de consultation</h4>
                  <div className="flex flex-wrap gap-2">
                    {(() => {
                      let jours = [];
                      try {
                        jours = typeof profile.jours_disponibles === 'string' 
                          ? JSON.parse(profile.jours_disponibles) 
                          : profile.jours_disponibles;
                      } catch (e) {
                        jours = [];
                      }
                      return jours.map((jour, index) => (
                        <span key={index} className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium">
                          {jour}
                        </span>
                      ));
                    })()
                    }
                  </div>
                </div>
              )}
              
              {/* Absence periods - Real Data */}
              {(profile?.absence_start_date || profile?.absence_end_date) && (
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">Période d'absence</h4>
                  <div className="bg-orange-50 border border-orange-200 p-3 rounded">
                    <p className="text-orange-800 text-sm">
                      {profile.absence_start_date && profile.absence_end_date 
                        ? `Du ${profile.absence_start_date} au ${profile.absence_end_date}`
                        : profile.absence_start_date 
                          ? `À partir du ${profile.absence_start_date}`
                          : `Jusqu'au ${profile.absence_end_date}`
                      }
                    </p>
                  </div>
                </div>
              )}
              
              {!profile?.horaires && !profile?.horaire_start && !profile?.horaire_end && !profile?.jours_disponibles && (
                <p className="text-gray-500">Horaires non spécifiés</p>
              )}
            </div>
          </div>
        </section>

      </main>

      {/* Appointment Booking Modal */}
      {bookingDialog.isOpen && (
        <AppointmentBooking
          isOpen={bookingDialog.isOpen}
          onClose={() => setBookingDialog({ isOpen: false })}
          doctorName={doctor.name}
          doctorId={doctor.id}
          specialty={profile?.specialty}
        />
      )}
    </div>
  );
};

export default DoctorProfile;
