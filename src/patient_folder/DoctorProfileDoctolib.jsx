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
  const { id } = useParams();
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
  const tarifsRef = useRef(null);

  useEffect(() => {
    const fetchDoctor = async () => {
      setLoading(true);
      try {
        const response = await api.get(`/medecins/${id}`);
        console.log('Doctor data:', response.data);
        setDoctor(response.data);
      } catch (error) {
        console.error('Error fetching doctor:', error);
        setDoctor(null);
      } finally {
        setLoading(false);
      }
    };
    fetchDoctor();
  }, [id]);

  // Scroll spy effect to update active section
  useEffect(() => {
    const handleScroll = () => {
      const sections = [
        { id: 'essentiel', ref: essentielRef },
        { id: 'carte', ref: carteRef },
        { id: 'presentation', ref: presentationRef },
        { id: 'horaires', ref: horairesRef },
        { id: 'tarifs', ref: tarifsRef }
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
      horaires: horairesRef,
      tarifs: tarifsRef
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
    { id: 'horaires', label: 'Horaires' },
    { id: 'tarifs', label: 'Tarifs' }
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

            {/* Navigation Tabs */}
            <nav className="hidden md:flex space-x-8">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => scrollToSection(tab.id)}
                  className={`py-4 px-2 border-b-2 font-medium text-sm transition-all duration-200 ${
                    activeSection === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>

            {/* Book Appointment Button */}
            <button
              onClick={() => setBookingDialog({ isOpen: true })}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center gap-2"
            >
              <FaCalendarAlt className="w-4 h-4" />
              Prendre RDV
            </button>
          </div>
        </div>
      </header>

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
                    {profile?.specialty || doctor.role || 'Professionnel de santé'}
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
                    <span className="text-gray-600 ml-2">
                      (127 avis)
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
                <div className="flex items-center">
                  <FaEuroSign className="w-4 h-4 mr-2" />
                  <span>Consultation 60€</span>
                </div>
                <div className="flex items-center">
                  <FaClock className="w-4 h-4 mr-2" />
                  <span className="text-green-600 font-medium">Disponible aujourd'hui</span>
                </div>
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
            {/* Booking Section */}
            <div className="bg-blue-50 rounded-xl p-6 border border-blue-100">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">Prendre rendez-vous</h3>
                  <p className="text-gray-600">Prochaine disponibilité: <span className="font-semibold text-green-600">Aujourd'hui 14h30</span></p>
                </div>
                <button
                  onClick={() => setBookingDialog({ isOpen: true })}
                  className="bg-blue-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors flex items-center gap-2 text-lg"
                >
                  <FaCalendarAlt className="w-5 h-5" />
                  Prendre RDV en ligne
                </button>
              </div>
            </div>

            {/* Tarifs et remboursement */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
                <FaEuroSign className="mr-3 text-green-600 w-5 h-5" />
                Tarifs et remboursement
              </h3>
              <div className="space-y-4">
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="text-red-800 font-medium">Consultation non remboursée par l'Assurance Maladie</p>
                </div>
                <button className="text-blue-600 hover:underline font-medium">Voir les tarifs</button>
              </div>
            </div>

            {/* Expertises et actes */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Expertises et actes</h3>
              {profile?.specialty && Array.isArray(profile.specialty) ? (
                <div className="flex flex-wrap gap-3">
                  {profile.specialty.map((spec, index) => (
                    <span key={index} className="bg-blue-100 text-blue-800 px-4 py-2 rounded-full text-sm font-medium border border-blue-200">
                      {spec}
                    </span>
                  ))}
                </div>
              ) : profile?.specialty ? (
                <span className="bg-blue-100 text-blue-800 px-4 py-2 rounded-full text-sm font-medium border border-blue-200">
                  {profile.specialty}
                </span>
              ) : (
                <p className="text-gray-500">Spécialités non spécifiées</p>
              )}
              <button className="text-blue-600 hover:underline mt-3 text-sm">▾ Voir plus</button>
            </div>
          </div>
        </section>

        {/* Carte Section - Doctolib Style */}
        <section ref={carteRef} id="carte" className="scroll-mt-24">
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            {/* Map */}
            <div className="bg-gray-200 h-80 flex items-center justify-center">
              <div className="text-center text-gray-500">
                <FaMapMarkerAlt className="w-12 h-12 mx-auto mb-3" />
                <p className="text-lg font-medium">Carte interactive</p>
                <p className="text-sm">{profile?.adresse}, {profile?.ville || doctor.ville}</p>
              </div>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Transport */}
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-3">Moyens de transport</h3>
                <div className="space-y-2">
                  <div className="flex items-center text-gray-700">
                    <FaBus className="w-4 h-4 mr-3 text-blue-600" />
                    <span>Bus - Ligne principale</span>
                  </div>
                </div>
              </div>

              {/* Parking */}
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-3">Parking public</h3>
                <p className="text-gray-700">Parking payant</p>
                <p className="text-sm text-gray-600">Place principale, entrée rue adjacente</p>
              </div>

              {/* Practical Info */}
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-3">Informations pratiques</h3>
                <div className="space-y-2">
                  <div className="flex items-center text-gray-700">
                    <FaAccessibleIcon className="w-4 h-4 mr-3 text-green-600" />
                    <span>Rez-de-chaussée</span>
                  </div>
                  <div className="flex items-center text-gray-700">
                    <FaAccessibleIcon className="w-4 h-4 mr-3 text-green-600" />
                    <span>Entrée accessible</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Presentation Section - Doctolib Style */}
        <section ref={presentationRef} id="presentation" className="scroll-mt-24">
          <div className="space-y-6">
            {/* Presentation text */}
            {profile?.presentation && (
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-4">Présentation</h3>
                <p className="text-gray-700 leading-relaxed text-base">{profile.presentation}</p>
              </div>
            )}

            {/* Diplomas */}
            {profile?.diplomes && Array.isArray(profile.diplomes) && profile.diplomes.length > 0 && (
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
                  <FaGraduationCap className="mr-3 text-blue-600 w-5 h-5" />
                  Diplômes nationaux et universitaires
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

            {/* Other formations */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Autres formations</h3>
              <div className="space-y-3 text-gray-700">
                <p>Séminaires spécialisés - Formation continue</p>
                <p>Espace études - Formation complémentaire</p>
                <p>Conférences cycle professionnel - Centre de formation</p>
                <p>Formation de spécialiste - Institut professionnel</p>
              </div>
            </div>

            {/* Experience */}
            {profile?.experiences && Array.isArray(profile.experiences) && profile.experiences.length > 0 && (
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
                  <FaBriefcase className="mr-3 text-green-600 w-5 h-5" />
                  Expérience
                </h3>
                <div className="space-y-4">
                  {profile.experiences.map((exp, index) => (
                    <div key={index} className="border-l-4 border-green-500 pl-4">
                      <div className="font-semibold text-gray-900">{exp.poste || exp.position}</div>
                      <div className="text-gray-600">{exp.etablissement || exp.institution}</div>
                      {(exp.ville || exp.city) && <div className="text-gray-600 text-sm">{exp.ville || exp.city}</div>}
                      {(exp.periode || exp.period) && <div className="text-gray-500 text-sm">{exp.periode || exp.period}</div>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!profile?.presentation && !profile?.diplomes && !profile?.experiences && (
              <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
                <p className="text-gray-500">Aucune information de présentation disponible</p>
              </div>
            )}
          </div>
        </section>

        {/* Horaires Section - Doctolib Style */}
        <section ref={horairesRef} id="horaires" className="scroll-mt-24">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
              <FaClock className="mr-3 text-purple-600 w-5 h-5" />
              Horaires d'ouverture
            </h3>
            {profile?.horaires || (profile?.horaire_start && profile?.horaire_end) ? (
              <div className="space-y-3">
                {profile?.horaires && (
                  <p className="text-gray-700">{profile.horaires}</p>
                )}
                {profile?.horaire_start && profile?.horaire_end && (
                  <p className="text-gray-700">
                    Horaires: {profile.horaire_start} - {profile.horaire_end}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-gray-500">Horaires non spécifiés</p>
            )}
          </div>
        </section>

        {/* Tarifs Section - Doctolib Style */}
        <section ref={tarifsRef} id="tarifs" className="scroll-mt-24">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
              <FaEuroSign className="mr-3 text-green-600 w-5 h-5" />
              Tarifs
            </h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center py-3 border-b border-gray-100">
                <span className="text-gray-700 font-medium">Consultation</span>
                <span className="font-bold text-gray-900">60€</span>
              </div>
              <p className="text-sm text-gray-600">
                Ces tarifs sont donnés à titre indicatif et peuvent varier.
              </p>
              <div className="bg-gray-50 rounded-lg p-4 mt-4">
                <h4 className="font-semibold text-gray-900 mb-2">Informations légales</h4>
                <p className="text-sm text-gray-600">
                  Consultation non remboursée par l'Assurance Maladie
                </p>
              </div>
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
