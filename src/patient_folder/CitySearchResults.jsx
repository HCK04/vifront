import React, { useState, useEffect } from "react";
import { useParams, useSearchParams, Link, useNavigate } from "react-router-dom";
import { 
  FaSearch, 
  FaMapMarkerAlt, 
  FaUserMd, 
  FaHospital, 
  FaStethoscope, 
  FaStar,
  FaFilter,
  FaSort,
  FaChevronDown,
  FaPhone,
  FaClock,
  FaCalendarAlt,
  FaArrowLeft,
  FaHeart,
  FaEye,
  FaTooth,
  FaPills
} from "react-icons/fa";
import api from "../api";

function CitySearchResults() {
  const { city } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  // Search and filter states
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [selectedSpecialty, setSelectedSpecialty] = useState('');
  const [sortBy, setSortBy] = useState('relevance');
  const [showFilters, setShowFilters] = useState(false);
  
  // Data states
  const [doctors, setDoctors] = useState([]);
  const [establishments, setEstablishments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalResults, setTotalResults] = useState(0);
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const resultsPerPage = 10;

  // Specialties for filtering
  const specialties = [
    { id: 'all', name: 'Toutes les spécialités', icon: FaStethoscope },
    { id: 'medecine-generale', name: 'Médecine générale', icon: FaStethoscope },
    { id: 'cardiologie', name: 'Cardiologie', icon: FaHeart },
    { id: 'dermatologie', name: 'Dermatologie', icon: FaUserMd },
    { id: 'ophtalmologie', name: 'Ophtalmologie', icon: FaEye },
    { id: 'dentaire', name: 'Dentaire', icon: FaTooth },
    { id: 'pediatrie', name: 'Pédiatrie', icon: FaUserMd },
    { id: 'gynecologie', name: 'Gynécologie', icon: FaUserMd },
    { id: 'psychiatrie', name: 'Psychiatrie', icon: FaUserMd },
    { id: 'pharmacie', name: 'Pharmacie', icon: FaPills },
    { id: 'clinique', name: 'Clinique', icon: FaHospital }
  ];

  // Fetch data based on city and search query
  useEffect(() => {
    const fetchResults = async () => {
      setLoading(true);
      try {
        // Fetch all users from the API
        const response = await api.get("/users");
        const allUsers = response.data || [];
        
        // Filter users based on city and search criteria
        const filteredUsers = allUsers.filter(user => {
          if (!user) return false;
          
          // Exclude patients and admins
          const roleName = user.role?.name || user.role || '';
          const roleId = user.role_id;
          const isPatient = roleId === 1 || roleName.toLowerCase().includes('patient');
          const isAdmin = roleId === 3 || roleName.toLowerCase().includes('admin');
          
          if (isPatient || isAdmin) return false;
          
          // Filter by city
          const userCity = (user.ville || user.city || user.localisation || '').toLowerCase();
          const searchCity = city.toLowerCase();
          
          if (!userCity.includes(searchCity)) return false;
          
          // Filter by search query if provided
          if (searchQuery) {
            const query = searchQuery.toLowerCase();
            const name = (user.name || '').toLowerCase();
            const firstName = (user.prenom || user.first_name || '').toLowerCase();
            const lastName = (user.nom || user.last_name || '').toLowerCase();
            const specialty = (user.specialite || user.specialty || '').toLowerCase();
            const role = roleName.toLowerCase();
            
            const matchesSearch = name.includes(query) || 
                                firstName.includes(query) || 
                                lastName.includes(query) || 
                                specialty.includes(query) || 
                                role.includes(query);
            
            if (!matchesSearch) return false;
          }
          
          // Filter by specialty if selected
          if (selectedSpecialty && selectedSpecialty !== 'all') {
            const userSpecialty = (user.specialite || user.specialty || '').toLowerCase();
            const userRole = roleName.toLowerCase();
            
            if (!userSpecialty.includes(selectedSpecialty.replace('-', ' ')) && 
                !userRole.includes(selectedSpecialty.replace('-', ' '))) {
              return false;
            }
          }
          
          return true;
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
        
        setDoctors(doctorsList);
        setEstablishments(establishmentsList);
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
    
    return {
      ...user,
      displayName: title ? `${title} ${displayName}` : displayName,
      category,
      specialty: user.specialite || user.specialty || category,
      location: user.ville || user.city || user.adresse || user.address || city,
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
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/')}
                className="flex items-center gap-2 text-gray-600 hover:text-blue-600 transition-colors"
              >
                <FaArrowLeft className="h-4 w-4" />
                <span className="font-medium">Retour</span>
              </button>
              <div className="flex items-center gap-2">
                <img src="/visante.png" alt="Vi-santé" className="h-8 w-auto" />
                <span className="text-xl font-bold text-blue-600">Vi-santé</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Search Header */}
      <div className="bg-blue-600 text-white py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-6">
            <h1 className="text-2xl md:text-3xl font-bold mb-2">
              Professionnels de santé à {city}
            </h1>
            <p className="text-blue-100">
              {totalResults} professionnel{totalResults > 1 ? 's' : ''} trouvé{totalResults > 1 ? 's' : ''}
            </p>
          </div>

          {/* Search Form */}
          <form onSubmit={handleSearch} className="bg-white rounded-lg p-4 shadow-lg">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <div className="relative">
                  <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Rechercher un professionnel, spécialité..."
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
              <div>
                <select
                  value={selectedSpecialty}
                  onChange={(e) => setSelectedSpecialty(e.target.value)}
                  className="w-full py-3 px-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {specialties.map(specialty => (
                    <option key={specialty.id} value={specialty.id}>
                      {specialty.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button
              type="submit"
              className="mt-4 w-full md:w-auto bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-6 rounded-lg transition-colors"
            >
              Rechercher
            </button>
          </form>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Filters Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm p-6 sticky top-4">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <FaFilter className="h-4 w-4" />
                Filtres
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Spécialité
                  </label>
                  <select
                    value={selectedSpecialty}
                    onChange={(e) => setSelectedSpecialty(e.target.value)}
                    className="w-full py-2 px-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {specialties.map(specialty => (
                      <option key={specialty.id} value={specialty.id}>
                        {specialty.name}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Trier par
                  </label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="w-full py-2 px-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="relevance">Pertinence</option>
                    <option value="rating">Note</option>
                    <option value="name">Nom</option>
                    <option value="distance">Distance</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Results */}
          <div className="lg:col-span-3">
            {loading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-4 text-gray-600">Recherche en cours...</p>
              </div>
            ) : paginatedResults.length > 0 ? (
              <div className="space-y-4">
                {paginatedResults.map((user) => {
                  const formattedUser = formatUserForDisplay(user);
                  return (
                    <div key={user.id} className="bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow">
                      <div className="p-6">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-start gap-4">
                              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                                <FaUserMd className="h-8 w-8 text-blue-600" />
                              </div>
                              
                              <div className="flex-1 min-w-0">
                                <h3 className="text-lg font-semibold text-gray-900 mb-1">
                                  {formattedUser.displayName}
                                </h3>
                                
                                <div className="flex items-center gap-2 mb-2">
                                  <span className="inline-block bg-blue-100 text-blue-800 text-xs font-medium px-2 py-1 rounded-full">
                                    {formattedUser.category}
                                  </span>
                                  {formattedUser.specialty && formattedUser.specialty !== formattedUser.category && (
                                    <span className="text-sm text-gray-600">
                                      {formattedUser.specialty}
                                    </span>
                                  )}
                                </div>
                                
                                <div className="flex items-center gap-4 text-sm text-gray-600 mb-3">
                                  <div className="flex items-center gap-1">
                                    <FaMapMarkerAlt className="h-3 w-3" />
                                    <span>{formattedUser.location}</span>
                                  </div>
                                  {formattedUser.phone && (
                                    <div className="flex items-center gap-1">
                                      <FaPhone className="h-3 w-3" />
                                      <span>{formattedUser.phone}</span>
                                    </div>
                                  )}
                                </div>
                                
                                <div className="flex items-center gap-2 mb-4">
                                  <div className="flex items-center">
                                    {[...Array(5)].map((_, i) => (
                                      <FaStar
                                        key={i}
                                        className={`h-4 w-4 ${
                                          i < Math.floor(formattedUser.rating)
                                            ? 'text-yellow-400'
                                            : 'text-gray-300'
                                        }`}
                                      />
                                    ))}
                                  </div>
                                  <span className="text-sm text-gray-600">
                                    {formattedUser.rating.toFixed(1)} ({formattedUser.reviewCount} avis)
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex flex-col gap-2 ml-4">
                            <Link
                              to={`/medecins/${user.id}`}
                              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors text-center"
                            >
                              Voir le profil
                            </Link>
                            <button className="border border-blue-600 text-blue-600 hover:bg-blue-50 px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                              <FaCalendarAlt className="h-3 w-3 inline mr-1" />
                              Prendre RDV
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex justify-center items-center gap-2 mt-8">
                    <button
                      onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                      disabled={currentPage === 1}
                      className="px-3 py-2 border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                    >
                      Précédent
                    </button>
                    
                    {[...Array(totalPages)].map((_, i) => (
                      <button
                        key={i + 1}
                        onClick={() => setCurrentPage(i + 1)}
                        className={`px-3 py-2 border rounded-md ${
                          currentPage === i + 1
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        {i + 1}
                      </button>
                    ))}
                    
                    <button
                      onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                      disabled={currentPage === totalPages}
                      className="px-3 py-2 border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                    >
                      Suivant
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-12">
                <FaSearch className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Aucun résultat trouvé
                </h3>
                <p className="text-gray-600 mb-4">
                  Essayez de modifier vos critères de recherche
                </p>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedSpecialty('all');
                  }}
                  className="text-blue-600 hover:text-blue-700 font-medium"
                >
                  Réinitialiser les filtres
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default CitySearchResults;
