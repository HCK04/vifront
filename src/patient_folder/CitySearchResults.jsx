import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { FaSearch, FaUserMd, FaHospital, FaMapMarkerAlt, FaPhone, FaStar, FaArrowLeft, FaFilter, FaCalendarAlt, FaChevronDown, FaClock, FaGraduationCap, FaBriefcase, FaCertificate, FaEuroSign, FaAccessibleIcon, FaTachometerAlt, FaUser } from 'react-icons/fa';
import api from '../api';
import { createSlug } from '../utils/slugUtils';

const CitySearchResults = () => {
  const { city } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [doctors, setDoctors] = useState([]);
  const [establishments, setEstablishments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalResults, setTotalResults] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const resultsPerPage = 20;
  const [sortBy, setSortBy] = useState('relevance');
  const [selectedProfessional, setSelectedProfessional] = useState(null);
  const [activeTab, setActiveTab] = useState('essentiel');
  const [user, setUser] = useState(null);
  const [isPatient, setIsPatient] = useState(false);
  
  // Get search parameters from URL
  const urlSearchQuery = searchParams.get('q') || '';
  const urlSelectedSpecialty = searchParams.get('specialty') || 'all';
  const latitude = searchParams.get('lat');
  const longitude = searchParams.get('lng');
  const radius = searchParams.get('radius') || 5;
  
  // Local state for form inputs
  const [searchQuery, setSearchQuery] = useState(urlSearchQuery);
  const [selectedSpecialty, setSelectedSpecialty] = useState(urlSelectedSpecialty);
  const [selectedDistance, setSelectedDistance] = useState('all');

  const specialties = [
    'Tous les professionnels',
    'Médecin',
    'Kinésithérapeute',
    'Orthophoniste',
    'Psychologue',
    'Clinique',
    'Pharmacie',
    'Parapharmacie',
    'Laboratoire d\'analyses',
    'Centre de radiologie'
  ];

  // Check if user is logged in patient
  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    
    if (token && userData) {
      try {
        const parsedUser = JSON.parse(userData);
        
        
        const userRole = parsedUser.role || parsedUser.role_name || '';
        
        // Check if user is a patient by checking patient_profiles table via API
        const checkPatientStatus = async () => {
          try {
            const response = await api.get(`/patient-profiles/${parsedUser.id}`);
            if (response.data) {
              setUser(parsedUser);
              setIsPatient(true);
            } else {
            }
          } catch (error) {
            // Fallback: if user_id exists and no role fields are defined, assume patient
            if (parsedUser.id && !parsedUser.role_id && !parsedUser.role && !parsedUser.role_name) {
              setUser(parsedUser);
              setIsPatient(true);
            }
          }
        };
        
        checkPatientStatus();
      } catch (error) {
      }
    } else {
    }
  }, []);

  // Fetch data based on city and search query
  useEffect(() => {
    const fetchResults = async () => {
      setLoading(true);
      try {
        // Fetch all users from the API with proximity parameters if available
        let apiUrl = "/users";
        
        // Remove duplicate call
        if (city === "Proximité" && latitude && longitude) {
          const params = new URLSearchParams({
            lat: latitude,
            lng: longitude,
            radius: radius
          });
          apiUrl = `/users?${params.toString()}`;
        }
        
        const response = await api.get(apiUrl);
 
        const allUsers = Array.isArray(response.data?.data) ? response.data.data : 
                        Array.isArray(response.data) ? response.data : [];
        
        
 
        const filteredUsers = allUsers.filter(user => {
          if (!user) return false;
          
 
          const roleId = user.role_id;
          const isValidProfessional = roleId >= 2 && roleId <= 10;
          
          if (!isValidProfessional) {
            return false;
          }
          
          const userCityFromUser = user.ville || '';
          const userCityFromMedecinProfile = user.medecinProfile?.ville || '';
          const userCityFromKineProfile = user.kineProfile?.ville || '';
          const userCityFromOrthophonisteProfile = user.orthophonisteProfile?.ville || '';
          const userCityFromPsychologueProfile = user.psychologueProfile?.ville || '';
          const userCityFromCliniqueProfile = user.cliniqueProfile?.ville || '';
          const userCityFromPharmacieProfile = user.pharmacieProfile?.ville || '';
          const userCityFromParapharmacieProfile = user.parapharmacieProfile?.ville || '';
          const userCityFromLaboProfile = user.laboAnalyseProfile?.ville || '';
          const userCityFromRadioProfile = user.centreRadiologieProfile?.ville || '';
          const userCityFromAddress = user.adresse || '';
          const userCityFromProfileData = user.profile_data?.ville || '';
          
          const userCity = userCityFromUser || userCityFromMedecinProfile || userCityFromKineProfile || 
                          userCityFromOrthophonisteProfile || userCityFromPsychologueProfile || 
                          userCityFromCliniqueProfile || userCityFromPharmacieProfile || 
                          userCityFromParapharmacieProfile || userCityFromLaboProfile || 
                          userCityFromRadioProfile || userCityFromAddress || userCityFromProfileData;
          
          let locationMatch = false;
          
          if (city === "Proximité" && latitude && longitude) {
            // For proximity search, we'll need coordinates from backend
            // For now, we'll include all users and let backend handle proximity filtering
            locationMatch = true;
          } else if (!city || city === 'undefined' || city === 'Toutes les villes') {
            // If no city specified or "Toutes les villes" selected, show all providers
            locationMatch = true;
          } else {
            // Regular city-based filtering - check all possible city fields
            if (userCity) {
              const userCityLower = userCity.toLowerCase();
              const searchCityLower = city.toLowerCase();
              locationMatch = userCityLower.includes(searchCityLower) || searchCityLower.includes(userCityLower);
            } else {
              locationMatch = false;
            }
          }
          
          // Filter by search query if provided - enhanced to search in profile data
          let searchMatch = true;
          if (urlSearchQuery) {
            const query = urlSearchQuery.toLowerCase();
            const name = `${user.name || user.prenom || ''} ${user.nom || ''}`.toLowerCase();
            const specialty = (user.specialite || '').toLowerCase();
            const address = (user.adresse || '').toLowerCase();
            
            // Also search in profile data if available
            let profileSpecialty = '';
            if (user.profile_data && user.profile_data.specialty) {
              if (Array.isArray(user.profile_data.specialty)) {
                profileSpecialty = user.profile_data.specialty[0].toLowerCase();
              } else if (typeof user.profile_data.specialty === 'string') {
                profileSpecialty = user.profile_data.specialty.toLowerCase();
              }
            }
            
            searchMatch = name.includes(query) || 
                         specialty.includes(query) || 
                         address.includes(query) ||
                         profileSpecialty.includes(query) ||
                         userCity.toLowerCase().includes(query);
          }
          
          // Filter by specialty if provided - enhanced to check role and profile data
          let specialtyMatch = true;
          const currentSpecialty = selectedSpecialty || urlSelectedSpecialty;
          if (currentSpecialty && currentSpecialty !== 'all' && currentSpecialty !== 'Tous les professionnels') {
            let userSpecialty = user.specialite || user.specialty || '';
            // Handle array specialty
            if (Array.isArray(userSpecialty)) {
              userSpecialty = userSpecialty[0] || '';
            }
            userSpecialty = userSpecialty.toLowerCase();
            const roleName = user.role?.name || user.role || '';
            const userRole = roleName.toLowerCase();
            
            // Also check profile data specialty
            let profileSpecialtyMatch = false;
            if (user.profile_data && user.profile_data.specialty) {
              let profileSpec = user.profile_data.specialty;
              if (Array.isArray(profileSpec)) {
                profileSpec = profileSpec.join(' ').toLowerCase();
              } else if (typeof profileSpec === 'string') {
                profileSpec = profileSpec.toLowerCase();
              }
              profileSpecialtyMatch = profileSpec.includes(currentSpecialty.replace('-', ' '));
            }
            
            const searchTerm = currentSpecialty.toLowerCase().replace('-', ' ');
            
            // Map dropdown values to role names for better matching
            let roleToMatch = '';
            if (currentSpecialty === 'Kinésithérapeute') {
              roleToMatch = 'kine';
            } else if (currentSpecialty === 'Médecin') {
              roleToMatch = 'medecin';
            } else if (currentSpecialty === 'Orthophoniste') {
              roleToMatch = 'orthophoniste';
            } else if (currentSpecialty === 'Psychologue') {
              roleToMatch = 'psychologue';
            } else if (currentSpecialty === 'Clinique') {
              roleToMatch = 'clinique';
            } else if (currentSpecialty === 'Pharmacie') {
              roleToMatch = 'pharmacie';
            } else if (currentSpecialty === 'Parapharmacie') {
              roleToMatch = 'parapharmacie';
            } else if (currentSpecialty === 'Laboratoire d\'analyses') {
              roleToMatch = 'labo_analyse';
            } else if (currentSpecialty === 'Centre de radiologie') {
              roleToMatch = 'centre_radiologie';
            }
            
            specialtyMatch = userSpecialty.includes(searchTerm) || 
                           userRole.includes(searchTerm) ||
                           userRole === roleToMatch ||
                           profileSpecialtyMatch;
          }
          
          const finalMatch = locationMatch && searchMatch && specialtyMatch;
          if (!finalMatch) {
          }
          
          return finalMatch;
        });
        
        // Show ALL professional profiles - no separation needed
        const allProfessionals = filteredUsers;
        
        
        // Store all professionals in doctors state for display
        setDoctors(allProfessionals);
        setEstablishments([]); // Not using separate establishments anymore
        setTotalResults(allProfessionals.length);
        
      } catch (error) {
        console.error("Error fetching search results:", error);
        setDoctors([]);
        setEstablishments([]);
        setTotalResults(0);
      } finally {
        setLoading(false);
      }
    };
    
    fetchResults();
  }, [city, urlSearchQuery, urlSelectedSpecialty, selectedSpecialty]);

  // Get paginated results - now just using doctors array which contains all professionals
  const getAllResults = () => doctors;
  const paginatedResults = getAllResults().slice(
    (currentPage - 1) * resultsPerPage,
    currentPage * resultsPerPage
  );
  const totalPages = Math.ceil(doctors.length / resultsPerPage);
  

  // Format user data for display
  const formatUserForDisplay = (user) => {
    const roleName = user.role?.name || user.role || '';
    const fullName = `${user.prenom || user.first_name || ''} ${user.nom || user.last_name || ''}`.trim();
    const displayName = fullName || user.name || 'Professionnel de santé';
    
    let category = 'Professionnel';
    let title = '';
    
    const roleStr = roleName.toLowerCase();
    if (roleStr === 'medecin' || roleStr === 'doctor') {
      category = 'Médecin';
      title = 'Dr.';
    } else if (roleStr === 'kine') {
      category = 'Kinésithérapeute';
    } else if (roleStr === 'orthophoniste') {
      category = 'Orthophoniste';
    } else if (roleStr === 'psychologue') {
      category = 'Psychologue';
    } else if (roleStr === 'clinique') {
      category = 'Clinique';
    } else if (roleStr === 'pharmacie') {
      category = 'Pharmacie';
    } else if (roleStr === 'parapharmacie') {
      category = 'Parapharmacie';
    } else if (roleStr === 'labo_analyse') {
      category = 'Laboratoire d\'analyses';
    } else if (roleStr === 'centre_radiologie') {
      category = 'Centre de radiologie';
    }
    
    // Handle specialty from profile data or user data
    let displaySpecialty = user.specialite || user.specialty || category;
    
    // Check profile_data for specialty information
    if (user.profile_data && user.profile_data.specialty) {
      if (Array.isArray(user.profile_data.specialty)) {
        displaySpecialty = user.profile_data.specialty[0] || category;
      } else if (typeof user.profile_data.specialty === 'string') {
        displaySpecialty = user.profile_data.specialty || category;
      }
    } else if (Array.isArray(displaySpecialty)) {
      displaySpecialty = displaySpecialty[0] || category;
    }
    
    // Clean up any remaining array formatting
    if (typeof displaySpecialty === 'string') {
      displaySpecialty = displaySpecialty.replace(/^\["?|"?\]$/g, '').replace(/"/g, '');
    }
    
    return {
      ...user,
      displayName: displayName,
      title: title,
      category,
      specialty: displaySpecialty,
      location: user.ville || user.profile_data?.ville || user.city || user.adresse || user.address || city,
      phone: user.telephone || user.phone || user.profile_data?.telephone || '',
      rating: 4.5 + Math.random() * 0.5, // Mock rating
    };
  };

  const handleSearch = () => {
    // Update URL with search parameters and trigger re-fetch
    const params = new URLSearchParams();
    if (searchQuery) params.set('q', searchQuery);
    if (selectedSpecialty && selectedSpecialty !== 'all') params.set('specialty', selectedSpecialty);
    const searchUrl = city && city !== 'Toutes les villes' 
      ? `/recherche/${city}?${params.toString()}` 
      : `/recherche?${params.toString()}`;
    navigate(searchUrl, { replace: true });
  };
  
  // Handle specialty filter change
  const handleSpecialtyChange = (e) => {
    const newSpecialty = e.target.value;
    setSelectedSpecialty(newSpecialty);
    
    // Update URL immediately
    const params = new URLSearchParams();
    if (searchQuery) params.set('q', searchQuery);
    if (newSpecialty && newSpecialty !== 'all') params.set('specialty', newSpecialty);
    const searchUrl = city && city !== 'Toutes les villes' 
      ? `/recherche/${city}?${params.toString()}` 
      : `/recherche?${params.toString()}`;
    navigate(searchUrl, { replace: true });
  };


return (
  <div className="min-h-screen bg-blue-50">
    {/* Doctolib-style Header */}
    <header className="fixed top-0 left-0 right-0 z-50 bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center">
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-2 hover:opacity-80 transition-opacity"
            >
              <img
                src="/visante.png"
                alt="Vi-santé logo"
                className="h-8 w-auto"
              />
              <span className="text-2xl font-bold text-blue-600">
                Vi-santé
              </span>
            </button>
          </div>
          
          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            <button
              onClick={() => navigate('/')}
              className="text-gray-700 hover:text-blue-600 font-medium text-sm transition-colors"
            >
              Accueil
            </button>
          </nav>
          
          {/* Desktop Auth Buttons / Patient Dashboard */}
          <div className="hidden md:flex items-center space-x-3">
            {isPatient ? (
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => navigate('/patient')}
                  className="flex items-center gap-2 text-gray-700 hover:text-blue-600 transition-colors p-2 rounded-lg hover:bg-blue-50"
                >
                  <FaTachometerAlt className="h-4 w-4" />
                  <span className="text-sm font-medium">Dashboard</span>
                </button>
                <div className="flex items-center gap-2 text-gray-700">
                  <div className="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-medium text-sm">
                    {user?.prenom?.charAt(0)?.toUpperCase()}{user?.nom?.charAt(0)?.toUpperCase()}
                  </div>
                  <span className="text-sm font-medium">
                    {user?.prenom} {user?.nom}
                  </span>
                </div>
              </div>
            ) : (
              <>
                <button 
                  onClick={() => navigate('/practitioner-connect')}
                  className="px-4 py-2 text-blue-600 hover:text-blue-700 font-medium text-sm transition-colors"
                >
                  Vous êtes praticien ?
                </button>
                <button 
                  onClick={() => navigate('/patient-auth')}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm rounded-lg transition-colors"
                >
                  Portail Patient
                </button>
              </>
            )}
          </div>
          
          {/* Mobile Menu Button */}
          <div className="md:hidden">
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-2 text-gray-600 hover:text-blue-600 transition-colors p-2"
            >
              <FaArrowLeft className="h-4 w-4" />
              <span className="font-medium text-sm">Retour</span>
            </button>
          </div>  
        </div>
      </div>
    </header>

    {/* Simple Header */}
    <div className="bg-white border-b border-gray-200 mt-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-gray-900">
              {city && city !== 'Toutes les villes' ? `Professionnels de santé à ${city}` : 'Tous les professionnels de santé'}
            </h1>
            <p className="text-sm text-gray-600">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-3 w-3" />
                    <input
                      type="text"
                      placeholder="Rechercher..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  
                  <button
                    onClick={handleSearch}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
                  >
                    Rechercher
                  </button>
                </div>
              </div>
            </p>
          </div>
        </div>
      </div>
    </div>

    {/* Search & Filter Section */}
    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-blue-100 py-6">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
            {/* Search Input */}
            <div className="flex-1 max-w-md">
              <div className="relative">
                <FaSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <input
                  type="text"
                  placeholder="Rechercher un professionnel..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                />
              </div>
            </div>
            
            {/* Specialty Filter */}
            <div className="flex items-center gap-4">
              <div className="relative">
                <select
                  value={selectedSpecialty}
                  onChange={(e) => setSelectedSpecialty(e.target.value)}
                  className="appearance-none bg-white px-4 py-3 pr-10 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 cursor-pointer"
                >
                  <option value="all">Toutes les spécialités</option>
                  {specialties.slice(1).map(specialty => (
                    <option key={specialty} value={specialty}>
                      {specialty}
                    </option>
                  ))}
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                  <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
              
              <button
                onClick={handleSearch}
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg text-sm font-medium transition-all duration-200 shadow-sm hover:shadow-md flex items-center gap-2"
              >
                <FaSearch className="h-4 w-4" />
                Rechercher
              </button>
            </div>
          </div>
          
          {/* Results Count */}
          <div className="mt-4 pt-4 border-t border-gray-100">
            <div className="flex items-center justify-between text-sm">
              <div className="text-gray-600">
                <span className="font-medium text-blue-600">{totalResults}</span> professionnel{totalResults !== 1 ? 's' : ''} trouvé{totalResults !== 1 ? 's' : ''}
                {city && city !== 'undefined' && (
                  <span className="ml-2">à <span className="font-medium">{city}</span></span>
                )}
              </div>
              {selectedSpecialty && selectedSpecialty !== 'all' && (
                <div className="text-xs bg-blue-100 text-blue-700 px-3 py-1 rounded-full">
                  Filtré par: {selectedSpecialty}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>

    {/* Main Content */}
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Results */}
      <div className="">

        {loading ? (
          <div className="flex justify-center items-center py-16">
            <div className="text-center">
              <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600 text-lg">Recherche en cours...</p>
            </div>
          </div>
        ) : paginatedResults.length > 0 ? (
          <div className="space-y-4">
            {paginatedResults.map((user, index) => {
              const formattedUser = formatUserForDisplay(user);
              return (
                <div 
                  key={user.id} 
                  onClick={() => {
                    const nameSlug = createSlug(user.name);
                    localStorage.setItem(`profile_${nameSlug}`, JSON.stringify({id: user.id, name: user.name}));
                    navigate(`/recherche/profil/${nameSlug}`);
                  }}
                  className="bg-white border border-gray-200 p-3 hover:shadow-sm hover:bg-gray-50 transition-all cursor-pointer rounded-lg"
                >
                  <div className="flex items-start justify-between gap-4">
                    {/* Left Section - Doctor Info */}
                    <div className="flex items-start gap-3 flex-1">
                      {/* Doctor Avatar - Small */}
                      <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <FaUserMd className="text-gray-400 h-4 w-4" />
                      </div>
                      
                      {/* Doctor Details */}
                      <div className="flex-1 min-w-0">
                        {/* Doctor Name - Smaller, Clean */}
                        <div className="text-blue-600 font-medium text-sm hover:text-blue-800 mb-1">
                          {formattedUser.title ? `${formattedUser.title} ${formattedUser.displayName}` : formattedUser.displayName}
                        </div>
                        
                        {/* Specialty - Smaller Text */}
                        <div className="text-gray-600 text-xs mb-1">
                          {(() => {
                            let specialty = Array.isArray(formattedUser.specialty) 
                              ? formattedUser.specialty[0] || formattedUser.category
                              : formattedUser.specialty || formattedUser.category;
                            
                            // Clean specialty display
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
                        
                        {/* Address - Smaller */}
                        <div className="flex items-center gap-1 text-xs text-gray-500">
                          <FaMapMarkerAlt className="h-2.5 w-2.5" />
                          <span>{formattedUser.location}</span>
                        </div>
                      </div>
                    </div>
                    
                    {/* Right Section - Simple Schedule */}
                    <div className="ml-4">
                      {(() => {
                        const profileData = user.profile_data || {};
                        const horaireStart = (profileData.horaire_start || '08:00:00').substring(0, 5);
                        const horaireEnd = (profileData.horaire_end || '21:00:00').substring(0, 5);
                        
                        return (
                          <div className="text-right">
                            <div className="text-xs text-gray-600 mb-2">
                              {horaireStart} - {horaireEnd}
                            </div>
                            <div className="flex flex-col space-y-2">
                              {/* Voir profil button */}
                              <button
                                className="w-full bg-gray-100 text-gray-700 px-3 py-1.5 rounded text-sm hover:bg-gray-200 transition-colors border border-gray-300"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const nameSlug = createSlug(user.name);
                                  localStorage.setItem(`profile_${nameSlug}`, JSON.stringify({id: user.id, name: user.name}));
                                  navigate(`/recherche/profil/${nameSlug}`);
                                }}
                              >
                                Voir profil
                              </button>
                              {/* Hide RDV button for pharmacies and parapharmacies */}
                              {!['pharmacie', 'parapharmacie'].includes(user.role_name) && (
                                <button
                                  className="w-full bg-blue-600 text-white px-3 py-1.5 rounded text-sm hover:bg-blue-700 transition-colors"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    navigate(`/rendez-vous/${user.id}`);
                                  }}
                                >
                                  Prendre RDV
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-16">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <FaSearch className="h-12 w-12 text-gray-400" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-3">Aucun praticien trouvé</h3>
            <p className="text-gray-600 mb-6 text-lg">Essayez de modifier vos critères de recherche ou élargissez votre zone géographique</p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedSpecialty('all');
                navigate(`/recherche/${city}`, { replace: true });
              }}
              className="bg-blue-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-blue-700 transition-colors"
            >
              🔄 Réinitialiser les filtres
            </button>
          </div>
        )}
        
        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex justify-center items-center mt-8 space-x-2">
            {/* Previous Button */}
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                currentPage === 1
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              Précédent
            </button>
            
            {/* Page Numbers */}
            <div className="flex space-x-1">
              {[...Array(totalPages)].map((_, index) => {
                const pageNumber = index + 1;
                const isCurrentPage = pageNumber === currentPage;
                
                // Show first page, last page, current page, and pages around current page
                if (
                  pageNumber === 1 ||
                  pageNumber === totalPages ||
                  (pageNumber >= currentPage - 1 && pageNumber <= currentPage + 1)
                ) {
                  return (
                    <button
                      key={pageNumber}
                      onClick={() => setCurrentPage(pageNumber)}
                      className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                        isCurrentPage
                          ? 'bg-blue-600 text-white'
                          : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      {pageNumber}
                    </button>
                  );
                } else if (
                  pageNumber === currentPage - 2 ||
                  pageNumber === currentPage + 2
                ) {
                  return (
                    <span key={pageNumber} className="px-2 py-2 text-gray-400">
                      ...
                    </span>
                  );
                }
                return null;
              })}
            </div>
            
            {/* Next Button */}
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                currentPage === totalPages
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              Suivant
            </button>
          </div>
        )}
        
        {/* Results Summary */}
        {doctors.length > 0 && (
          <div className="text-center mt-6 text-gray-600">
            Affichage de {((currentPage - 1) * resultsPerPage) + 1} à {Math.min(currentPage * resultsPerPage, doctors.length)} sur {doctors.length} résultats
          </div>
        )}
      </div>
    </div>
  </div>
  );
}

export default CitySearchResults;
