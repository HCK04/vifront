import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  FaUser, 
  FaStethoscope, 
  FaMapMarkerAlt, 
  FaClock, 
  FaCalendarAlt, 
  FaPhone, 
  FaEnvelope,
  FaGraduationCap,
  FaBriefcase,
  FaInfoCircle,
  FaCheckCircle,
  FaHome,
  FaSearch,
  FaUserMd,
  FaHospital,
  FaSignInAlt,
  FaUserPlus,
  FaCreditCard,
  FaBus,
  FaPhoneAlt,
  FaArrowLeft,
  FaStar
} from 'react-icons/fa';
import { MdLocationOn, MdEmail } from 'react-icons/md';
import AppointmentBooking from './AppointmentBooking';
import api from '../api';

const DoctorProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bookingDialog, setBookingDialog] = useState({ isOpen: false });
  const [activeSection, setActiveSection] = useState('essentiel');
  
  // Refs for scroll sections
  const essentielRef = useRef(null);
  const presentationRef = useRef(null);
  const horairesRef = useRef(null);

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      setError(null);
      
      try {
        let profileData = null;
        
        // Try the new professional profile endpoint first
        try {
          console.log(`🔍 Fetching profile from /professionals/${id}`);
          const response = await api.get(`/professionals/${id}`);
          profileData = response.data;
          console.log('📊 UNIVERSAL PROFILE API RESPONSE:', JSON.stringify(profileData, null, 2));
          console.log('📋 Profile Data Summary:');
          console.log('  - ID:', profileData?.id);
          console.log('  - Name:', profileData?.name);
          console.log('  - Type/Role:', profileData?.type || profileData?.role_name);
          console.log('  - Organization Names:', {
            nom_clinique: profileData?.nom_clinique,
            nom_pharmacie: profileData?.nom_pharmacie,
            nom_labo: profileData?.nom_labo,
            nom_centre: profileData?.nom_centre
          });
          console.log('  - Address:', profileData?.adresse || profileData?.location);
          console.log('  - City:', profileData?.ville);
          console.log('  - Services:', profileData?.services);
          console.log('  - Description:', profileData?.description);
          console.log('  - Presentation:', profileData?.presentation);
          console.log('  - Rating:', profileData?.rating);
          console.log('  - Phone:', profileData?.phone);
          console.log('  - Email:', profileData?.email);
          console.log('  - Images:', {
            profile_image: profileData?.profile_image,
            etablissement_image: profileData?.etablissement_image
          });
          console.log('  - Schedule:', {
            horaire_start: profileData?.horaire_start,
            horaire_end: profileData?.horaire_end,
            horaires: profileData?.horaires
          });
          console.log('  - Payment Methods:', profileData?.moyens_paiement);
          console.log('  - Transport:', profileData?.moyens_transport);
        } catch (professionalError) {
          console.log('❌ Professional profile endpoint failed:', professionalError.message);
          
          // Fallback to universal profile endpoint and other specific endpoints
          const endpoints = [`/profiles/${id}`, `/medecins/${id}`, `/organisations/${id}`, `/users/${id}`];
          
          for (const endpoint of endpoints) {
            try {
              console.log(`🔄 Trying fallback endpoint: ${endpoint}`);
              const response = await api.get(endpoint);
              profileData = response.data;
              console.log(`✅ SUCCESS with ${endpoint}:`, JSON.stringify(profileData, null, 2));
              break;
            } catch (fallbackError) {
              console.log(`❌ ${endpoint} failed:`, fallbackError.message);
              continue;
            }
          }
        }

        if (profileData) {
          console.log('🎯 FINAL PROFILE DATA BEING SET:', JSON.stringify(profileData, null, 2));
          setProfile(profileData);
          setDoctor(profileData);
          
          // Log what will be displayed in UI
          console.log('🖥️ UI DISPLAY DATA:');
          console.log('  - Display Name:', profileData.nom_clinique || profileData.nom_pharmacie || profileData.nom_parapharmacie || profileData.nom_labo || profileData.nom_centre || profileData.name);
          console.log('  - Display Role:', (() => {
            const role = profileData.role || profileData.role_name;
            const roleMap = {
              'clinique': 'Clinique',
              'pharmacie': 'Pharmacie', 
              'parapharmacie': 'Parapharmacie',
              'labo_analyse': 'Laboratoire d\'analyse',
              'centre_radiologie': 'Centre de radiologie'
            };
            return roleMap[role] || profileData?.specialty || profileData.type || role || 'Professionnel de santé';
          })());
          console.log('  - Display Address:', (profileData.localisation || profileData.location || profileData?.adresse || profileData.adresse || 'Adresse non spécifiée') + (profileData.ville || profileData?.ville ? `, ${profileData.ville || profileData?.ville}` : ''));
        } else {
          console.log('❌ No profile data found');
          setError('Profile not found');
        }
      } catch (error) {
        console.error('💥 Error fetching profile:', error);
        setError('Failed to load profile');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [id]);

  // Scroll spy effect to update active section
  useEffect(() => {
    const handleScroll = () => {
      const sections = [
        { id: 'essentiel', ref: essentielRef },
        { id: 'presentation', ref: presentationRef },
        { id: 'horaires', ref: horairesRef }
      ];

      const scrollPosition = window.scrollY + 200; // Offset for header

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
      presentation: presentationRef,
      horaires: horairesRef
    };
    
    const targetRef = refs[sectionId];
    if (targetRef.current) {
      const headerHeight = 120; // Account for sticky header
      const targetPosition = targetRef.current.offsetTop - headerHeight;
      window.scrollTo({
        top: targetPosition,
        behavior: 'smooth'
      });
    }
  };

  // Use the profile data from state instead of reassigning

  const tabs = [
    { id: 'essentiel', label: "L'essentiel" },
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
    <div className="min-h-screen bg-gray-50 font-sans">
      {/* Main Navbar */}
      <nav className="bg-white shadow-lg border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <h1 className="text-2xl font-bold text-blue-600">Vi-Santé</h1>
              </div>
            </div>

            {/* Navigation Links */}
            <div className="hidden md:block">
              <div className="ml-10 flex items-baseline space-x-4">
                <button
                  onClick={() => navigate('/')}
                  className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium flex items-center"
                >
                  <FaHome className="mr-2" />
                  Accueil
                </button>
                <button
                  onClick={() => navigate('/recherche')}
                  className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium flex items-center"
                >
                  <FaSearch className="mr-2" />
                  Rechercher
                </button>
                <button
                  onClick={() => navigate('/professionnels')}
                  className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium flex items-center"
                >
                  <FaUserMd className="mr-2" />
                  Professionnels
                </button>
                <button
                  onClick={() => navigate('/etablissements')}
                  className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium flex items-center"
                >
                  <FaHospital className="mr-2" />
                  Établissements
                </button>
              </div>
            </div>

            {/* User Actions */}
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate('/login')}
                className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium"
              >
                Connexion
              </button>
              <button
                onClick={() => navigate('/register')}
                className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700"
              >
                S'inscrire
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Profile Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between px-6 py-4">
            {/* Back Button - Exact Doctolib Style */}
            <button
              onClick={() => navigate(-1)}
              className="flex items-center text-gray-700 hover:text-gray-900 font-medium text-sm"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Retour
            </button>

            {/* Navigation Tabs - Exact Doctolib Style */}
            <nav className="hidden md:flex items-center space-x-8">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => scrollToSection(tab.id)}
                  className={`relative py-4 px-2 text-sm font-medium transition-colors ${
                    activeSection === tab.id
                      ? 'text-blue-600'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {tab.label}
                  {activeSection === tab.id && (
                    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-full"></div>
                  )}
                </button>
              ))}
            </nav>

            {/* Book Appointment Button - Exact Doctolib Style */}
            {/* Hide RDV button for pharmacies and parapharmacies */}
            {!['pharmacie', 'parapharmacie'].includes(doctor?.role_name || profile?.role_name) && (
              <button
                onClick={() => navigate(`/rendez-vous/${doctor?.id || profile?.id}`)}
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg font-medium text-sm transition-colors flex items-center"
              >
                <FaCalendarAlt className="w-4 h-4 mr-2" />
                Prendre RDV
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Exact Doctolib Hero Section */}
      <div className="bg-white">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex items-start gap-8">
            {/* Profile Image - Exact Doctolib Size */}
            <div className="w-32 h-32 rounded-full overflow-hidden flex-shrink-0 bg-gray-100">
              {profile?.profile_image || doctor?.profile_image || doctor?.etablissement_image ? (
                <img
                  src={profile?.profile_image || doctor?.profile_image || doctor?.etablissement_image}
                  alt={doctor.nom_clinique || doctor.nom_pharmacie || doctor.nom_parapharmacie || doctor.nom_labo || doctor.nom_centre || doctor.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-blue-50">
                  <FaUser className="w-16 h-16 text-blue-400" />
                </div>
              )}
            </div>

            {/* Doctor Info - Exact Doctolib Layout */}
            <div className="flex-1">
              <div className="mb-6">
                <h1 className="text-4xl font-bold text-gray-900 mb-3 leading-tight">
                  {doctor.nom_clinique || doctor.nom_pharmacie || doctor.nom_parapharmacie || doctor.nom_labo || doctor.nom_centre || doctor.name}
                </h1>
                <p className="text-xl text-blue-600 font-semibold mb-4">
                  {(() => {
                    const role = doctor.role || doctor.role_name;
                    const roleMap = {
                      'clinique': 'Clinique',
                      'pharmacie': 'Pharmacie', 
                      'parapharmacie': 'Parapharmacie',
                      'labo_analyse': 'Laboratoire d\'analyse',
                      'centre_radiologie': 'Centre de radiologie'
                    };
                    return roleMap[role] || profile?.specialty || doctor.type || role || 'Professionnel de santé';
                  })()}
                </p>
                
                {/* Address */}
                <div className="flex items-center text-gray-700 mb-4">
                  <FaMapMarkerAlt className="w-5 h-5 mr-3 text-gray-500" />
                  <span className="text-lg">
                    {doctor.localisation || doctor.location || profile?.adresse || doctor.adresse || 'Adresse non spécifiée'}{doctor.ville || profile?.ville ? `, ${doctor.ville || profile?.ville}` : ''}
                  </span>
                </div>

                {/* Rating */}
                <div className="flex items-center mb-6">
                  <div className="flex items-center">
                    <FaStar className="w-5 h-5 text-yellow-500 mr-2" />
                    <span className="font-bold text-lg text-gray-900">
                      {doctor.rating || profile?.rating || '4.8'}
                    </span>
                  </div>
                </div>
              </div>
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
              onClick={() => scrollToSection(tab.id)}
              className={`flex-shrink-0 px-4 py-3 text-sm font-medium whitespace-nowrap ${
                activeSection === tab.id
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content - Single Scrollable Page */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
        
        {/* L'essentiel Section */}
        <section ref={essentielRef} id="essentiel" className="scroll-mt-32">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">L'essentiel</h2>
            <div className="w-12 h-1 bg-blue-600 rounded"></div>
          </div>
          
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Left Column - Main Info */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* Professional Information */}
              <div className="bg-gradient-to-br from-white to-blue-50 rounded-xl shadow-lg border border-blue-100 p-8 hover:shadow-xl transition-all duration-300">
                <div className="flex items-center mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center mr-4">
                    <FaGraduationCap className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">Informations professionnelles</h3>
                </div>
                <div className="space-y-6">
                  {/* Services for organizations */}
                  {(doctor?.services || profile?.services) && (
                    <div className="bg-white rounded-lg p-4 border-l-4 border-blue-500">
                      <span className="text-sm font-semibold text-blue-600 uppercase tracking-wide">Services</span>
                      <div className="mt-2">
                        {Array.isArray(doctor.services || profile.services) ? (
                          <ul className="list-disc list-inside space-y-1">
                            {(doctor.services || profile.services).map((service, index) => (
                              <li key={index} className="text-gray-900">{service}</li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-gray-900">{doctor.services || profile.services}</p>
                        )}
                      </div>
                    </div>
                  )}
                  
                  {/* Specialty for individual professionals */}
                  {profile?.specialty && (
                    <div className="bg-white rounded-lg p-4 border-l-4 border-blue-500">
                      <span className="text-sm font-semibold text-blue-600 uppercase tracking-wide">Spécialité</span>
                      <p className="text-gray-900 mt-2 font-medium">{Array.isArray(profile.specialty) ? profile.specialty[0] : profile.specialty}</p>
                    </div>
                  )}
                  
                  {/* Experience years */}
                  {(profile?.experience_years || doctor?.experience_years) && (
                    <div className="bg-white rounded-lg p-4 border-l-4 border-green-500">
                      <span className="text-sm font-semibold text-green-600 uppercase tracking-wide">Années d'expérience</span>
                      <p className="text-gray-900 mt-2 font-medium">{profile?.experience_years || doctor?.experience_years} ans</p>
                    </div>
                  )}
                  
                  {/* Manager/Responsible person for organizations */}
                  {(doctor?.gerant_name || doctor?.responsable_name || profile?.gerant_name || profile?.responsable_name) && (
                    <div className="bg-white rounded-lg p-4 border-l-4 border-orange-500">
                      <span className="text-sm font-semibold text-orange-600 uppercase tracking-wide">Responsable</span>
                      <p className="text-gray-900 mt-2 font-medium">{doctor?.gerant_name || doctor?.responsable_name || profile?.gerant_name || profile?.responsable_name}</p>
                    </div>
                  )}
                  
                  {/* Staff count for organizations */}
                  {(doctor?.nbr_personnel || profile?.nbr_personnel) && (
                    <div className="bg-white rounded-lg p-4 border-l-4 border-indigo-500">
                      <span className="text-sm font-semibold text-indigo-600 uppercase tracking-wide">Personnel</span>
                      <p className="text-gray-900 mt-2 font-medium">{doctor?.nbr_personnel || profile?.nbr_personnel} personnes</p>
                    </div>
                  )}
                  
                  {/* Additional info */}
                  {(profile?.additional_info || doctor?.additional_info) && (
                    <div className="bg-white rounded-lg p-4 border-l-4 border-purple-500">
                      <span className="text-sm font-semibold text-purple-600 uppercase tracking-wide">Informations complémentaires</span>
                      <p className="text-gray-900 mt-2 leading-relaxed">{profile?.additional_info || doctor?.additional_info}</p>
                    </div>
                  )}
                </div>
              </div>

            </div>

            {/* Right Column - Summary Card */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 sticky top-32">
                <div className="text-center mb-6">
                  {profile?.profile_image ? (
                    <img
                      src={profile.profile_image}
                      alt={doctor.name}
                      className="w-16 h-16 rounded-full object-cover mx-auto mb-3"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-3">
                      <FaUser className="w-8 h-8 text-blue-600" />
                    </div>
                  )}
                  <h3 className="font-semibold text-gray-900">{doctor.nom_clinique || doctor.nom_pharmacie || doctor.nom_parapharmacie || doctor.nom_labo || doctor.nom_centre || doctor.name}</h3>
                  <p className="text-gray-600 text-sm">
                    {(() => {
                      const role = doctor.role || doctor.role_name;
                      const roleMap = {
                        'clinique': 'Clinique',
                        'pharmacie': 'Pharmacie',
                        'parapharmacie': 'Parapharmacie',
                        'labo_analyse': 'Laboratoire d\'analyse',
                        'centre_radiologie': 'Centre de radiologie'
                      };
                      return roleMap[role] || (Array.isArray(profile?.specialty) ? profile.specialty[0] : profile?.specialty) || role;
                    })()}
                  </p>
                </div>
                
                <button
                  onClick={() => setBookingDialog({ isOpen: true })}
                  className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 transition-colors"
                >
                  Prendre rendez-vous
                </button>
                
                <div className="mt-4 space-y-2 text-sm">
                  {(doctor?.phone || profile?.phone) && (
                    <div className="flex items-center space-x-2">
                      <FaPhone className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-600">{doctor.phone || profile.phone}</span>
                    </div>
                  )}
                  {(doctor?.location || profile?.adresse || doctor?.adresse) && (
                    <div className="flex items-center space-x-2">
                      <FaMapMarkerAlt className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-600">{doctor.localisation || doctor.location || profile?.adresse || doctor.adresse}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>


        {/* Presentation Section */}
        <section ref={presentationRef} id="presentation" className="scroll-mt-32">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Présentation</h2>
            <div className="w-12 h-1 bg-blue-600 rounded"></div>
          </div>
          
          <div className="space-y-8">
            
            {/* Presentation text - works for both doctors and organizations */}
            {(profile?.presentation || profile?.description || doctor?.presentation || doctor?.description || doctor?.org_presentation) && (
              <div className="bg-gradient-to-br from-white to-indigo-50 rounded-xl shadow-lg border border-indigo-100 p-8 hover:shadow-xl transition-all duration-300">
                <div className="flex items-center mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl flex items-center justify-center mr-4">
                    <FaUser className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">À propos</h3>
                </div>
                <div className="bg-white rounded-lg p-6 border-l-4 border-indigo-500">
                  <p className="text-gray-700 leading-relaxed text-lg">
                    {profile?.presentation || profile?.description || doctor?.presentation || doctor?.description || doctor?.org_presentation}
                  </p>
                </div>
              </div>
            )}

            {/* Services for organizations */}
            {(profile?.services_description || doctor?.services_description) && (
              <div className="bg-gradient-to-br from-white to-green-50 rounded-xl shadow-lg border border-green-100 p-8 hover:shadow-xl transition-all duration-300">
                <div className="flex items-center mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center mr-4">
                    <FaStethoscope className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">Services proposés</h3>
                </div>
                <div className="bg-white rounded-lg p-6 border-l-4 border-green-500">
                  <p className="text-gray-700 leading-relaxed text-base">{profile?.services_description || doctor?.services_description}</p>
                </div>
              </div>
            )}

            {/* Additional info for organizations */}
            {(profile?.additional_info || doctor?.additional_info) && (
              <div className="bg-gradient-to-br from-white to-purple-50 rounded-xl shadow-lg border border-purple-100 p-8 hover:shadow-xl transition-all duration-300">
                <div className="flex items-center mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center mr-4">
                    <FaInfoCircle className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">Informations complémentaires</h3>
                </div>
                <div className="bg-white rounded-lg p-6 border-l-4 border-purple-500">
                  <p className="text-gray-700 leading-relaxed text-base">{profile?.additional_info || doctor?.additional_info}</p>
                </div>
              </div>
            )}

            {/* Diplomas */}
            {profile?.diplomes && Array.isArray(profile.diplomes) && profile.diplomes.length > 0 && (
              <div className="bg-gradient-to-br from-white to-emerald-50 rounded-xl shadow-lg border border-emerald-100 p-8 hover:shadow-xl transition-all duration-300">
                <div className="flex items-center mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center mr-4">
                    <FaGraduationCap className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">Diplômes nationaux et universitaires</h3>
                </div>
                <div className="space-y-4">
                  {profile.diplomes.map((diplome, index) => (
                    <div key={index} className="bg-white rounded-lg p-4 border-l-4 border-emerald-500 hover:shadow-md transition-shadow">
                      <div className="font-semibold text-gray-900 text-lg">{diplome.nom}</div>
                      <div className="text-emerald-600 font-medium mt-1">{diplome.universite}</div>
                      {diplome.annee && <div className="text-gray-500 text-sm mt-1">Année: {diplome.annee}</div>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Experience */}
            {profile?.experiences && (
              <div className="bg-gradient-to-br from-white to-amber-50 rounded-xl shadow-lg border border-amber-100 p-8 hover:shadow-xl transition-all duration-300">
                <div className="flex items-center mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-amber-600 rounded-xl flex items-center justify-center mr-4">
                    <FaBriefcase className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">Expérience professionnelle</h3>
                </div>
                <div className="space-y-4">
                  {(() => {
                    let experiences = [];
                    try {
                      if (typeof profile.experiences === 'string') {
                        experiences = JSON.parse(profile.experiences);
                      } else if (Array.isArray(profile.experiences)) {
                        experiences = profile.experiences;
                      }
                    } catch (e) {
                      console.error('Error parsing experiences:', e);
                      experiences = [];
                    }
                    
                    return experiences.length > 0 ? experiences.map((exp, index) => (
                      <div key={index} className="bg-gradient-to-r from-white to-amber-50 rounded-lg border border-amber-200 p-6 hover:shadow-md transition-all duration-200">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex-1">
                            <h4 className="text-lg font-bold text-gray-900 mb-1">{exp.poste}</h4>
                            <p className="text-amber-600 font-semibold">{exp.etablissement}</p>
                            {exp.ville && <p className="text-gray-600 text-sm">{exp.ville}</p>}
                          </div>
                          <div className="text-right">
                            <div className="bg-amber-100 text-amber-800 px-3 py-1 rounded-full text-xs font-medium">
                              {exp.dateDebut && exp.dateFin ? 
                                `${new Date(exp.dateDebut).getFullYear()} - ${exp.dateFin ? new Date(exp.dateFin).getFullYear() : 'Présent'}` :
                                exp.periode || 'Période non spécifiée'
                              }
                            </div>
                          </div>
                        </div>
                        {exp.description && (
                          <div className="bg-white rounded-lg p-4 border-l-4 border-amber-400">
                            <p className="text-gray-700 text-sm leading-relaxed">{exp.description}</p>
                          </div>
                        )}
                        {exp.specialite && (
                          <div className="mt-3">
                            <span className="inline-block bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-medium">
                              {exp.specialite}
                            </span>
                          </div>
                        )}
                      </div>
                    )) : (
                      <div className="bg-white rounded-lg p-8 text-center border-l-4 border-gray-300">
                        <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                          <FaBriefcase className="w-6 h-6 text-gray-400" />
                        </div>
                        <p className="text-gray-500">Aucune expérience professionnelle renseignée</p>
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}

            {!profile?.presentation && !profile?.diplomes && !profile?.experiences && (
              <div className="bg-gradient-to-br from-white to-gray-50 rounded-xl shadow-lg border border-gray-200 p-12 text-center">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <FaUser className="w-8 h-8 text-gray-400" />
                </div>
                <p className="text-gray-500 text-lg">Aucune information de présentation disponible</p>
              </div>
            )}
          </div>
        </section>

        {/* Politique de rendez-vous */}
        {profile?.rdv_patients_suivis_uniquement && (
          <section className="bg-gradient-to-br from-yellow-50 to-orange-50 rounded-xl shadow-lg border border-yellow-200 p-6">
            <div className="flex items-start space-x-4">
              <div className="w-10 h-10 bg-yellow-500 rounded-full flex items-center justify-center flex-shrink-0">
                <FaInfoCircle className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-gray-800 font-medium">
                  Ce soignant réserve la prise de rendez-vous en ligne aux patients déjà suivis.
                </p>
                <p className="text-gray-700 mt-2">
                  Vous pouvez le contacter au {doctor?.phone || profile?.phone || "numéro non disponible"}.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Moyens de paiement */}
        {(profile?.moyens_paiement || doctor?.moyens_paiement) && (
          <section className="bg-gradient-to-br from-white to-blue-50 rounded-xl shadow-lg border border-blue-100 p-8">
            <div className="flex items-center mb-6">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center mr-4">
                <FaCreditCard className="w-6 h-6 text-white" />
              </div>
              <h2 className="text-xl font-bold text-gray-900">Moyens de paiement</h2>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {(() => {
                let moyens = [];
                try {
                  const moyensData = profile?.moyens_paiement || doctor?.moyens_paiement;
                  if (typeof moyensData === 'string') {
                    moyens = JSON.parse(moyensData);
                  } else if (Array.isArray(moyensData)) {
                    moyens = moyensData;
                  }
                } catch (e) {
                  moyens = [];
                }
                
                return moyens.map((moyen, index) => (
                  <div key={index} className="bg-white rounded-lg p-3 border border-blue-200 flex items-center">
                    <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
                    <span className="text-gray-700 font-medium">{moyen}</span>
                  </div>
                ));
              })()}
            </div>
          </section>
        )}

        {/* Moyens de transport */}
        {(profile?.moyens_transport || doctor?.moyens_transport) && (
          <section className="bg-gradient-to-br from-white to-green-50 rounded-xl shadow-lg border border-green-100 p-8">
            <div className="flex items-center mb-6">
              <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center mr-4">
                <FaBus className="w-6 h-6 text-white" />
              </div>
              <h2 className="text-xl font-bold text-gray-900">Moyens de transport</h2>
            </div>
            <div className="space-y-3">
              {(() => {
                let transports = [];
                try {
                  const transportData = profile?.moyens_transport || doctor?.moyens_transport;
                  if (typeof transportData === 'string') {
                    transports = JSON.parse(transportData);
                  } else if (Array.isArray(transportData)) {
                    transports = transportData;
                  }
                } catch (e) {
                  transports = [];
                }
                
                return transports.map((transport, index) => (
                  <div key={index} className="bg-white rounded-lg p-4 border-l-4 border-green-500">
                    <span className="text-gray-800 font-medium">{transport}</span>
                  </div>
                ));
              })()}
            </div>
          </section>
        )}

        {/* Informations pratiques */}
        {(profile?.informations_pratiques || doctor?.informations_pratiques) && (
          <section className="bg-gradient-to-br from-white to-orange-50 rounded-xl shadow-lg border border-orange-100 p-8">
            <div className="flex items-center mb-6">
              <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center mr-4">
                <FaInfoCircle className="w-6 h-6 text-white" />
              </div>
              <h2 className="text-xl font-bold text-gray-900">Informations pratiques</h2>
            </div>
            <div className="bg-white rounded-lg p-6 border-l-4 border-orange-500">
              <p className="text-gray-700 leading-relaxed">{profile?.informations_pratiques || doctor?.informations_pratiques}</p>
            </div>
          </section>
        )}

        {/* Horaires et disponibilité */}
        <section className="bg-gradient-to-br from-white to-teal-50 rounded-xl shadow-lg border border-teal-100 p-8 hover:shadow-xl transition-all duration-300">
          <div className="flex items-center mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-teal-500 to-teal-600 rounded-xl flex items-center justify-center mr-4">
              <FaClock className="w-6 h-6 text-white" />
            </div>
            <h2 className="text-xl font-bold text-gray-900">Horaires et coordonnées</h2>
          </div>
          <div className="space-y-6">
            {/* Horaires d'ouverture */}
            <div className="bg-white rounded-lg p-6 border-l-4 border-teal-500">
              <h3 className="text-lg font-semibold text-teal-700 mb-4">Horaires d'ouverture</h3>
              {(profile?.jours_disponibles || doctor?.jours_disponibles || profile?.horaire_start || doctor?.horaire_start) ? (
                <div className="space-y-2">
                  {(() => {
                    let jours = [];
                    try {
                      const joursData = profile?.jours_disponibles || doctor?.jours_disponibles;
                      if (typeof joursData === 'string') {
                        jours = JSON.parse(joursData);
                      } else if (Array.isArray(joursData)) {
                        jours = joursData;
                      }
                    } catch (e) {
                      jours = [];
                    }
                    
                    const joursSemaine = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
                    const horaireStart = profile?.horaire_start || doctor?.horaire_start;
                    const horaireEnd = profile?.horaire_end || doctor?.horaire_end;
                    
                    return joursSemaine.map(jour => (
                      <div key={jour} className="flex justify-between items-center py-2 border-b border-gray-100 last:border-b-0">
                        <span className="font-medium text-gray-700">{jour} :</span>
                        <span className="text-gray-600">
                          {jours.length > 0 ? (
                            jours.includes(jour) ? 
                              (horaireStart && horaireEnd ? 
                                `${horaireStart} - ${horaireEnd}` : 
                                "Consultations sur rendez-vous"
                              ) : 
                              "Fermé"
                          ) : (
                            horaireStart && horaireEnd ? 
                              `${horaireStart} - ${horaireEnd}` : 
                              "Consultations sur rendez-vous"
                          )}
                        </span>
                      </div>
                    ));
                  })()}
                </div>
              ) : (
                <p className="text-gray-600">Horaires non spécifiés - Consultations sur rendez-vous uniquement</p>
              )}
            </div>

            {/* Contact d'urgence */}
            {profile?.contact_urgence && (
              <div className="bg-white rounded-lg p-6 border-l-4 border-red-500">
                <h3 className="text-lg font-semibold text-red-700 mb-2">Contact d'urgence</h3>
                <p className="text-gray-700">{profile.contact_urgence}</p>
              </div>
            )}

            {/* Coordonnées */}
            <div className="bg-white rounded-lg p-6 border-l-4 border-blue-500">
              <h3 className="text-lg font-semibold text-blue-700 mb-4">Coordonnées</h3>
              <div className="space-y-2">
                {(profile?.phone || user?.phone) && (
                  <div className="flex items-center">
                    <FaPhoneAlt className="w-4 h-4 text-blue-600 mr-3" />
                    <span className="text-gray-700 font-medium">{profile?.phone || user?.phone}</span>
                  </div>
                )}
                {user?.email && (
                  <div className="flex items-center">
                    <MdEmail className="w-4 h-4 text-blue-600 mr-3" />
                    <span className="text-gray-700">{user.email}</span>
                  </div>
                )}
                {profile?.adresse && (
                  <div className="flex items-start">
                    <MdLocationOn className="w-4 h-4 text-blue-600 mr-3 mt-1" />
                    <span className="text-gray-700">{profile.adresse}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="bg-gradient-to-br from-white to-indigo-50 rounded-xl shadow-lg border border-indigo-100 p-8">
          <div className="flex items-center mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl flex items-center justify-center mr-4">
              <FaInfoCircle className="w-6 h-6 text-white" />
            </div>
            <h2 className="text-xl font-bold text-gray-900">Questions fréquentes</h2>
          </div>
          <div className="space-y-4">
            <div className="bg-white rounded-lg p-6 border-l-4 border-indigo-500">
              <h3 className="font-semibold text-gray-900 mb-2">Comment prendre rendez-vous ?</h3>
              <p className="text-gray-700">
                {profile?.rdv_patients_suivis_uniquement ? 
                  "Les rendez-vous en ligne sont réservés aux patients déjà suivis. Contactez directement le cabinet pour un premier rendez-vous." :
                  "Vous pouvez prendre rendez-vous directement en ligne via notre plateforme ou contacter le cabinet par téléphone."
                }
              </p>
            </div>
            
            <div className="bg-white rounded-lg p-6 border-l-4 border-indigo-500">
              <h3 className="font-semibold text-gray-900 mb-2">Quels sont les moyens de paiement acceptés ?</h3>
              <p className="text-gray-700">
                {profile?.moyens_paiement ? 
                  (() => {
                    try {
                      const moyens = typeof profile.moyens_paiement === 'string' ? 
                        JSON.parse(profile.moyens_paiement) : profile.moyens_paiement;
                      return moyens.join(', ');
                    } catch (e) {
                      return "Informations non disponibles";
                    }
                  })() :
                  "Veuillez contacter le cabinet pour connaître les moyens de paiement acceptés."
                }
              </p>
            </div>

            <div className="bg-white rounded-lg p-6 border-l-4 border-indigo-500">
              <h3 className="font-semibold text-gray-900 mb-2">Comment accéder au cabinet ?</h3>
              <p className="text-gray-700">
                {profile?.moyens_transport ? 
                  (() => {
                    try {
                      const transports = typeof profile.moyens_transport === 'string' ? 
                        JSON.parse(profile.moyens_transport) : profile.moyens_transport;
                      return `Moyens de transport disponibles : ${transports.join(', ')}.`;
                    } catch (e) {
                      return "";
                    }
                  })() : ""
                }
                {profile?.informations_pratiques && ` ${profile.informations_pratiques}`}
                {(!profile?.moyens_transport && !profile?.informations_pratiques) && 
                  "Contactez le cabinet pour obtenir des informations d'accès détaillées."
                }
              </p>
            </div>

            {profile?.contact_urgence && (
              <div className="bg-white rounded-lg p-6 border-l-4 border-red-500">
                <h3 className="font-semibold text-gray-900 mb-2">En cas d'urgence ?</h3>
                <p className="text-gray-700">{profile.contact_urgence}</p>
              </div>
            )}
          </div>
        </section>
      </div>

    {/* Appointment Booking Modal */}
    {bookingDialog.isOpen && (
      <AppointmentBooking
        isOpen={bookingDialog.isOpen}
        onClose={() => setBookingDialog({ isOpen: false })}
        doctorName={doctor?.name}
        doctorId={doctor?.id}
        specialty={profile?.specialty}
      />
    )}
    </div>
  );
};

export default DoctorProfile;
