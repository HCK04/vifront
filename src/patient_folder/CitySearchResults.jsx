import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { FaSearch, FaUserMd, FaHospital, FaMapMarkerAlt, FaPhone, FaStar, FaArrowLeft, FaFilter, FaCalendarAlt, FaChevronDown, FaClock, FaGraduationCap, FaBriefcase, FaCertificate, FaEuroSign, FaAccessibleIcon } from 'react-icons/fa';
import api from '../api';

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
  
  // Get search parameters from URL
  const urlSearchQuery = searchParams.get('q') || '';
  const urlSelectedSpecialty = searchParams.get('specialty') || 'all';
  const latitude = searchParams.get('lat');
  const longitude = searchParams.get('lng');
  const radius = searchParams.get('radius') || 5;
  
  // Local state for form inputs
  const [searchQuery, setSearchQuery] = useState(urlSearchQuery);
  const [selectedSpecialty, setSelectedSpecialty] = useState(urlSelectedSpecialty);

  const specialties = [
    { value: 'all', label: 'Toutes les spécialités' },
    { value: 'medecin', label: 'Médecin généraliste' },
    { value: 'kine', label: 'Kinésithérapeute' },
    { value: 'orthophoniste', label: 'Orthophoniste' },
    { value: 'psychologue', label: 'Psychologue' },
    { value: 'clinique', label: 'Clinique' },
    { value: 'pharmacie', label: 'Pharmacie' },
    { value: 'parapharmacie', label: 'Parapharmacie' },
    { value: 'labo_analyse', label: 'Laboratoire d\'analyses' },
    { value: 'centre_radiologie', label: 'Centre de radiologie' }
  ];

  // Fetch data based on city and search query
  useEffect(() => {
    const fetchResults = async () => {
      setLoading(true);
      try {
        // Fetch all users from the API with proximity parameters if available
        let apiUrl = "/users";
        if (city === "Proximité" && latitude && longitude) {
          const params = new URLSearchParams({
            lat: latitude,
            lng: longitude,
            radius: radius
          });
          apiUrl = `/users?${params.toString()}`;
        }
        
        const response = await api.get(apiUrl);
        const allUsers = Array.isArray(response.data) ? response.data : [];
        
        console.log('API Response:', response.data);
        console.log('AllUsers type:', typeof allUsers, 'isArray:', Array.isArray(allUsers));
        console.log('Search city:', city);
        console.log('All users from API:', allUsers.length);
        console.log('Users with ville:', allUsers.map(user => ({ 
          id: user.id, 
          name: user.prenom + ' ' + user.nom, 
          ville: user.ville, 
          role: user.role?.name,
          roleId: user.role_id,
          medecinProfile: user.medecinProfile?.ville || 'No medecin profile ville'
        })));
        
        // Filter users based on city/proximity and search criteria
        const filteredUsers = allUsers.filter(user => {
          if (!user) return false;
          
          // Exclude patients and admins
          const roleName = user.role?.name || user.role || '';
          const roleId = user.role_id;
          const isPatient = roleId === 1 || roleName.toLowerCase().includes('patient');
          const isAdmin = roleId === 3 || roleName.toLowerCase().includes('admin');
          
          if (isPatient || isAdmin) {
            console.log(`Excluding user ${user.prenom} ${user.nom}: isPatient=${isPatient}, isAdmin=${isAdmin}, roleId=${roleId}, roleName=${roleName}`);
            return false;
          }
          
          // Check if user has ville data - check multiple sources
          const userCityFromUser = user.ville || '';
          const userCityFromProfile = user.medecinProfile?.ville || '';
          const userCityFromAddress = user.adresse || '';
          const userCity = userCityFromUser || userCityFromProfile || userCityFromAddress;
          
          let locationMatch = false;
          
          // Handle proximity search
          if (city === "Proximité" && latitude && longitude) {
            // For proximity search, we'll need coordinates from backend
            // For now, we'll include all users and let backend handle proximity filtering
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
            console.log(`City match for ${user.prenom} ${user.nom}: userCity="${userCity}" (sources: user.ville="${userCityFromUser}", profile.ville="${userCityFromProfile}", adresse="${userCityFromAddress}"), searchCity="${city}", match=${locationMatch}`);
          }
          
          // Filter by search query if provided
          let searchMatch = true;
          if (urlSearchQuery) {
            const query = urlSearchQuery.toLowerCase();
            const name = `${user.prenom || ''} ${user.nom || ''}`.toLowerCase();
            const specialty = (user.specialite || '').toLowerCase();
            const address = (user.adresse || '').toLowerCase();
            
            searchMatch = name.includes(query) || 
                         specialty.includes(query) || 
                         address.includes(query) ||
                         userCity.toLowerCase().includes(query);
          }
          
          // Filter by specialty if provided
          let specialtyMatch = true;
          if (urlSelectedSpecialty && urlSelectedSpecialty !== 'all') {
            let userSpecialty = user.specialite || user.specialty || '';
            // Handle array specialty
            if (Array.isArray(userSpecialty)) {
              userSpecialty = userSpecialty[0] || '';
            }
            userSpecialty = userSpecialty.toLowerCase();
            const userRole = roleName.toLowerCase();
            
            specialtyMatch = userSpecialty.includes(urlSelectedSpecialty.replace('-', ' ')) || 
                           userRole.includes(urlSelectedSpecialty.replace('-', ' '));
          }
          
          const finalMatch = locationMatch && searchMatch && specialtyMatch;
          if (!finalMatch) {
            console.log(`Filtered out ${user.prenom} ${user.nom}: locationMatch=${locationMatch}, searchMatch=${searchMatch}, specialtyMatch=${specialtyMatch}`);
          }
          
          return finalMatch;
        });
        
        // Separate doctors and establishments
        const doctorsList = filteredUsers.filter(user => {
          const roleName = (user.role?.name || user.role || '').toLowerCase();
          return ['medecin', 'doctor', 'kine', 'orthophoniste', 'psychologue'].includes(roleName);
        });
        
        const establishmentsList = filteredUsers.filter(user => {
          const roleName = (user.role?.name || user.role || '').toLowerCase();
          return ['clinique', 'pharmacie', 'parapharmacie', 'labo_analyse', 'centre_radiologie', 'hopital'].includes(roleName);
        });
        
        console.log(`Filtered users: ${filteredUsers.length}, Doctors: ${doctorsList.length}, Establishments: ${establishmentsList.length}`);
        
        setDoctors(doctorsList.map(formatUserForDisplay));
        setEstablishments(establishmentsList.map(formatUserForDisplay));
        setTotalResults(filteredUsers.length);
        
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
  }, [city, searchQuery, selectedSpecialty]);

  // Get paginated results
  const getAllResults = () => [...doctors, ...establishments];
  const paginatedResults = getAllResults().slice(
    (currentPage - 1) * resultsPerPage,
    currentPage * resultsPerPage
  );
  const totalPages = Math.ceil(totalResults / resultsPerPage);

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
    
    // Handle specialty array conversion
    let displaySpecialty = user.specialite || user.specialty || category;
    if (Array.isArray(displaySpecialty)) {
      displaySpecialty = displaySpecialty[0] || category;
    }
    
    return {
      ...user,
      displayName: displayName, // Remove title prefix here since we add it in display
      title: title, // Store title separately
      category,
      specialty: displaySpecialty,
      location: user.ville || user.medecinProfile?.ville || user.city || user.adresse || user.address || city,
      phone: user.telephone || user.phone || '',
      rating: 4.5 + Math.random() * 0.5, // Mock rating
      reviewCount: Math.floor(Math.random() * 50) + 10 // Mock review count
    };
  };

  const handleSearch = (e) => {
    e.preventDefault();
    // Update URL with search parameters
    const params = new URLSearchParams();
    if (searchQuery) params.set('q', searchQuery);
    if (selectedSpecialty && selectedSpecialty !== 'all') params.set('specialty', selectedSpecialty);
    navigate(`/recherche/${city}?${params.toString()}`, { replace: true });
  };


return (
  <div className="min-h-screen bg-gray-50">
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
            <a href="#" className="text-gray-700 hover:text-blue-600 font-medium text-sm transition-colors">
              Spécialités
            </a>
            <a href="#" className="text-gray-700 hover:text-blue-600 font-medium text-sm transition-colors">
              Établissements
            </a>
            <a href="#" className="text-gray-700 hover:text-blue-600 font-medium text-sm transition-colors">
              Aide
            </a>
          </nav>
          
          {/* Desktop Auth Buttons */}
          <div className="hidden md:flex items-center space-x-3">
            <button 
              onClick={() => navigate('/practitioner-connect')}
              className="px-4 py-2 text-blue-600 hover:text-blue-700 font-medium text-sm transition-colors"
            >
              Vous êtes un praticien ?
            </button>
            <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm rounded-lg transition-colors">
              Portail Patient
            </button>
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

    {/* Search Header - Enhanced */}
    <div className="bg-gradient-to-br from-blue-50 to-green-50 border-b py-8" style={{marginTop: '64px'}}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-2">
            Médecins à {city}
          </h1>
          <p className="text-gray-600">
            {totalResults} médecin{totalResults > 1 ? 's' : ''} trouvé{totalResults > 1 ? 's' : ''}
          </p>
        </div>

        {/* Enhanced Search Form */}
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <div className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-blue-50 rounded-full p-2">
                <FaSearch className="text-blue-600 h-4 w-4" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher un médecin, spécialité ou établissement..."
                className="w-full pl-16 pr-4 py-4 border-2 border-gray-200 rounded-2xl text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-0 focus:border-blue-500 text-lg bg-gray-50 focus:bg-white transition-all duration-200"
              />
            </div>
            
            <div className="md:w-64 relative">
              <div className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-green-50 rounded-full p-2">
                <FaMapMarkerAlt className="text-green-600 h-4 w-4" />
              </div>
              <input
                type="text"
                value={city}
                readOnly
                className="w-full pl-16 pr-4 py-4 border-2 border-gray-200 rounded-2xl text-gray-900 bg-gray-100 text-lg cursor-not-allowed"
              />
            </div>
            
            <button
              onClick={handleSearch}
              className="bg-gradient-to-r from-blue-600 to-green-500 text-white px-8 py-4 rounded-2xl font-semibold text-lg hover:from-blue-700 hover:to-green-600 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 whitespace-nowrap"
            >
              🔍 Rechercher
            </button>
          </div>
        </div>
      </div>
    </div>

    {/* Enhanced Filters Bar */}
    <div className="bg-white border-b shadow-sm py-4">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <FaFilter className="h-4 w-4 text-blue-600" />
              <span className="text-sm font-semibold text-gray-700">Filtres:</span>
            </div>
            
            <div className="relative">
              <select
                value={selectedSpecialty}
                onChange={(e) => setSelectedSpecialty(e.target.value)}
                className="appearance-none bg-gradient-to-r from-blue-50 to-blue-100 border-2 border-blue-200 rounded-xl px-4 py-2 pr-8 text-sm font-medium text-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 hover:from-blue-100 hover:to-blue-200"
              >
                {specialties.map(specialty => (
                  <option key={specialty.value} value={specialty.value}>
                    {specialty.label}
                  </option>
                ))}
              </select>
              <FaChevronDown className="absolute right-2 top-1/2 transform -translate-y-1/2 h-3 w-3 text-blue-600 pointer-events-none" />
            </div>
            
            <div className="flex gap-2">
              <button className="flex items-center gap-2 px-4 py-2 text-sm bg-gradient-to-r from-green-50 to-green-100 border-2 border-green-200 rounded-xl font-medium text-green-800 hover:from-green-100 hover:to-green-200 transition-all duration-200 transform hover:scale-105">
                <FaClock className="h-3 w-3" />
                Disponible aujourd'hui
              </button>
              <button className="flex items-center gap-2 px-4 py-2 text-sm bg-gradient-to-r from-purple-50 to-purple-100 border-2 border-purple-200 rounded-xl font-medium text-purple-800 hover:from-purple-100 hover:to-purple-200 transition-all duration-200 transform hover:scale-105">
                📱 Téléconsultation
              </button>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold text-gray-700">Trier par:</span>
            <div className="relative">
              <select className="appearance-none bg-gradient-to-r from-gray-50 to-gray-100 border-2 border-gray-200 rounded-xl px-4 py-2 pr-8 text-sm font-medium text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 hover:from-gray-100 hover:to-gray-200">
                <option>⭐ Pertinence</option>
                <option>📍 Distance</option>
                <option>🕐 Disponibilité</option>
                <option>⭐ Note</option>
              </select>
              <FaChevronDown className="absolute right-2 top-1/2 transform -translate-y-1/2 h-3 w-3 text-gray-600 pointer-events-none" />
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
            {paginatedResults.map((user) => {
              const formattedUser = formatUserForDisplay(user);
              return (
                <div key={user.id} className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200 border border-gray-200">
                  <div className="p-6">
                    <div className="flex items-start justify-between">
                      {/* Left Section - Doctor Info */}
                      <div className="flex items-start gap-4 flex-1">
                        {/* Doctor Avatar */}
                        <div className="w-16 h-16 bg-gradient-to-br from-teal-100 to-teal-200 rounded-full flex items-center justify-center flex-shrink-0">
                          <FaUserMd className="text-teal-600 h-8 w-8" />
                        </div>
                        
                        {/* Doctor Details */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between mb-2">
                            <h3 className="text-lg font-semibold text-gray-900">
                              {formattedUser.title ? `${formattedUser.title} ${formattedUser.displayName}` : formattedUser.displayName}
                            </h3>
                            <div className="flex items-center gap-1 text-sm">
                              <div className="flex items-center">
                                {[...Array(5)].map((_, i) => (
                                  <FaStar
                                    key={i}
                                    className={`h-3 w-3 ${
                                      i < Math.floor(formattedUser.rating)
                                        ? 'text-yellow-400'
                                        : 'text-gray-300'
                                    }`}
                                  />
                                ))}
                              </div>
                              <span className="text-gray-600 ml-1">
                                {formattedUser.rating.toFixed(1)} ({formattedUser.reviewCount})
                              </span>
                            </div>
                          </div>
                          
                          <div className="inline-flex items-center bg-teal-50 text-teal-700 px-2 py-1 rounded text-sm font-medium mb-3">
                            {Array.isArray(formattedUser.specialty) 
                              ? formattedUser.specialty[0] || formattedUser.category
                              : formattedUser.specialty || formattedUser.category}
                          </div>
                          
                          <div className="flex items-center gap-4 text-sm text-gray-600 mb-3">
                            <div className="flex items-center gap-1">
                              <FaMapMarkerAlt className="h-4 w-4 text-gray-400" />
                              <span>{formattedUser.location}</span>
                            </div>
                            {formattedUser.phone && (
                              <div className="flex items-center gap-1">
                                <FaPhone className="h-4 w-4 text-gray-400" />
                                <span>{formattedUser.phone}</span>
                              </div>
                            )}
                          </div>
                          
                          <div className="flex items-center gap-3 text-sm">
                            <span className="inline-flex items-center text-green-600 bg-green-50 px-2 py-1 rounded-full text-xs font-medium">
                              ✓ Disponible
                            </span>
                            <span className="text-gray-500">Prochaine disponibilité: Aujourd'hui</span>
                          </div>
                        </div>
                      </div>
                      
                      {/* Right Section - Action Buttons */}
                      <div className="flex flex-col gap-2 ml-6">
                        <button className="bg-teal-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-teal-700 transition-colors text-sm whitespace-nowrap">
                          Prendre RDV
                        </button>
                        <button 
                          onClick={() => navigate(`/recherche/profil/${user.id}`)}
                          className="border border-gray-300 text-gray-700 px-6 py-2 rounded-lg font-medium hover:bg-gray-50 transition-colors text-sm whitespace-nowrap"
                        >
                          Voir profil
                        </button>
                      </div>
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
      </div>
    </div>
  </div>
  );
}

export default CitySearchResults;
