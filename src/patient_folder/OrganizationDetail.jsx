import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FaArrowLeft, 
  FaStar, 
  FaPhone, 
  FaEnvelope, 
  FaMapMarkerAlt, 
  FaClock, 
  FaUsers,
  FaHospital,
  FaPills,
  FaXRay,
  FaFlask,
  FaStethoscope,
  FaUserMd,
  FaHeartbeat,
  FaTimes,
  FaCalendarAlt
} from 'react-icons/fa';
import api from '../api';

// Helper function to resolve image URLs (handles Laravel storage symlink correctly)
function resolveImageUrl(path) {
  if (!path) return "";
  let raw = String(path).replace(/\\/g, '/').trim();
  // Absolute or local preview
  if (/^(https?:|blob:|data:)/i.test(raw)) return raw.startsWith('//') ? `${window.location.protocol}${raw}` : raw;
  // JSON-like or CSV -> first entry
  if (raw[0] === '[') {
    try { const arr = JSON.parse(raw); if (Array.isArray(arr) && arr.length) raw = String(arr.find(Boolean) || '').trim(); } catch (_) {}
  }
  if (raw.includes(',')) raw = raw.split(',')[0].trim();
  // Strip stray quotes/brackets
  raw = raw.replace(/^["'\[]+/, '').replace(/["'\]]+$/, '');
  if (!raw) return "";

  const baseURL = (api?.defaults?.baseURL || '').replace(/\/api\/?$/, '');
  const backendBase = baseURL || `${window.location.protocol}//${window.location.hostname}:8000`;
  let p = raw.startsWith('/') ? raw : `/${raw}`;
  // Map any 'public/' segments to '/storage/'
  if (/^\/public\//i.test(p)) p = p.replace(/^\/public\//i, '/storage/');
  if (/^\/storage\/public\//i.test(p)) p = p.replace(/^\/storage\/public\//i, '/storage/');
  p = p.replace(/^(?:\/storage\/)+/i, '/storage/').replace(/\/{2,}/g, '/');
  // Already a storage path
  if (/^\/storage\//i.test(p)) return `${backendBase}${p}`;
  // Known public disk dirs -> prefix storage
  if (/^\/(imgs|images|uploads|upload|profiles|professional|etablissements|clinic|clinique|clinics|parapharmacie|parapharmacies|parapharmacie_profiles|pharmacie|pharmacies|pharmacy|pharmacie_profiles|labo|labo_analyse|laboratoire|radiologie|centre_radiologie|etablissement_images|gallery)\//i.test(p)) {
    return `${backendBase}${(`/storage${p}`).replace(/\/{2,}/g, '/')}`;
  }
  // Fallback: assume organization context -> /storage/etablissements/{basename}
  const clean = p.split('#')[0].split('?')[0];
  const parts = clean.split('/').filter(Boolean);
  let bn = parts[parts.length - 1] || '';
  bn = bn.replace(/^["']+/, '').replace(/["']+$/, '');
  const encBn = encodeURIComponent(bn);
  return `${backendBase}/storage/etablissements/${encBn}`;
}

const OrganizationDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [organization, setOrganization] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showAppointmentModal, setShowAppointmentModal] = useState(false);
  const [appointmentData, setAppointmentData] = useState({
    date: '',
    time: '',
    reason: '',
    patientName: '',
    patientPhone: '',
    patientEmail: ''
  });

  useEffect(() => {
    fetchOrganizationDetails();
  }, [id]);

  const fetchOrganizationDetails = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/organizations/${id}`);
      setOrganization(response.data);
    } catch (err) {
      setError('Erreur lors du chargement des détails de l\'établissement');
      console.error('Error fetching organization details:', err);
    } finally {
      setLoading(false);
    }
  };

  const getOrgIcon = (type) => {
    switch (type) {
      case 'clinique': return <FaUserMd className="w-6 h-6" />;
      case 'pharmacie': return <FaPills className="w-6 h-6" />;
      case 'parapharmacie': return <FaPills className="w-6 h-6" />;
      case 'centre_radiologie': return <FaXRay className="w-6 h-6" />;
      case 'labo_analyse': return <FaFlask className="w-6 h-6" />;
      default: return <FaUserMd className="w-6 h-6" />;
    }
  };

  const getOrgTypeLabel = (type) => {
    switch (type) {
      case 'clinique': return 'Clinique';
      case 'pharmacie': return 'Pharmacie';
      case 'parapharmacie': return 'Parapharmacie';
      case 'centre_radiologie': return 'Centre de Radiologie';
      case 'labo_analyse': return 'Laboratoire d\'Analyses';
      default: return 'Établissement de Santé';
    }
  };

  const formatHoraires = (horaires) => {
    if (!horaires) return 'Non spécifié';
    if (typeof horaires === 'string') return horaires;
    return 'Voir détails';
  };

  const handleAppointmentSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await api.post('/appointments', {
        organization_id: id,
        ...appointmentData
      });
      
      if (response.data.success) {
        alert('Rendez-vous pris avec succès!');
        setShowAppointmentModal(false);
        setAppointmentData({
          date: '',
          time: '',
          reason: '',
          patientName: '',
          patientPhone: '',
          patientEmail: ''
        });
      }
    } catch (error) {
      console.error('Error booking appointment:', error);
      alert('Erreur lors de la prise de rendez-vous. Veuillez réessayer.');
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setAppointmentData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const renderStars = (rating) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;

    for (let i = 0; i < 5; i++) {
      if (i < fullStars) {
        stars.push(<FaStar key={i} className="text-yellow-400" />);
      } else if (i === fullStars && hasHalfStar) {
        stars.push(<FaStar key={i} className="text-yellow-400 opacity-50" />);
      } else {
        stars.push(<FaStar key={i} className="text-gray-300" />);
      }
    }
    return stars;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Chargement des détails...</p>
        </div>
      </div>
    );
  }

  if (error || !organization) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Établissement non trouvé</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={() => navigate('/patient')}
            className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 transition"
          >
            Retour à l'accueil
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <button
            onClick={() => navigate('/patient')}
            className="flex items-center text-indigo-600 hover:text-indigo-800 transition"
          >
            <FaArrowLeft className="mr-2" />
            Retour à l'accueil
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="bg-white rounded-xl shadow-lg overflow-hidden"
        >
          {/* Compact Hero Section */}
          <div className="relative h-64 bg-gradient-to-br from-blue-50 to-indigo-100 overflow-hidden">
            {(() => {
              const displayOrgName = (
                organization.nom_clinique ||
                organization.nom_pharmacie ||
                organization.nom_parapharmacie ||
                organization.nom_centre ||
                organization.nom_labo ||
                organization.org_name ||
                organization.name
              );
              // Parse gallery data if it's a string
              let galleryImages = organization.gallery;
              if (typeof galleryImages === 'string') {
                try {
                  galleryImages = JSON.parse(galleryImages);
                } catch (e) {
                  galleryImages = null;
                }
              }
              
              if (galleryImages && Array.isArray(galleryImages) && galleryImages.length > 0) {
                return (
                  <motion.img
                    initial={{ scale: 1.1, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.6 }}
                    src={resolveImageUrl(galleryImages[currentImageIndex])}
                    alt={displayOrgName}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      // Fallback to default images
                      e.target.src = organization.type === "clinique"
                        ? "/clinique.jpeg"
                        : organization.type === "pharmacie"
                        ? "/p.jpg"
                        : organization.type === "parapharmacie"
                        ? "/p.jpg"
                        : organization.type === "centre_radiologie"
                        ? "/Centre.jpg"
                        : organization.type === "labo_analyse"
                        ? "/akdital.jpg"
                        : "/clinique2.jpeg";
                    }}
                  />
                );
              } else {
                return (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-50 via-slate-50 to-gray-100">
                    <motion.div 
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.5 }}
                      className="text-center"
                    >
                      <div className="text-indigo-300 text-7xl mb-3 drop-shadow-sm">
                        {getOrgIcon(organization.type)}
                      </div>
                      <p className="text-indigo-600 text-base font-medium">
                        {getOrgTypeLabel(organization.type)}
                      </p>
                    </motion.div>
                  </div>
                );
              }
            })()}
            <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
          </div>

          {/* Compact Header Info */}
          <div className="px-6 py-4 bg-gradient-to-r from-white to-gray-50">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <div className="flex items-center mb-2">
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold bg-white text-black mr-3 shadow-sm border border-gray-200">
                    {getOrgIcon(organization.type)}
                    <span className="ml-1">{getOrgTypeLabel(organization.type)}</span>
                  </span>
                  <div className="flex items-center bg-white rounded-full px-2 py-1 shadow-sm border border-gray-100">
                    {renderStars(organization.rating)}
                    <span className="ml-1 text-xs font-medium text-gray-700">
                      {organization.rating > 0 ? `${organization.rating}/5` : 'Nouveau'}
                    </span>
                  </div>
                </div>
                {(() => {
                  const displayOrgName = (
                    organization.nom_clinique ||
                    organization.nom_pharmacie ||
                    organization.nom_parapharmacie ||
                    organization.nom_centre ||
                    organization.nom_labo ||
                    organization.org_name ||
                    organization.name
                  );
                  return (
                    <h1 className="text-2xl font-bold text-gray-900 mb-1 leading-tight">
                      {displayOrgName}
                    </h1>
                  );
                })()}
                {organization.location && (
                  <p className="text-gray-600 flex items-center text-sm">
                    <div className="bg-gray-100 rounded-full p-1 mr-2">
                      <FaMapMarkerAlt className="w-3 h-3 text-gray-500" />
                    </div>
                    {organization.location}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Optimized Content Layout */}
          <div className="px-6 pb-6">
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              {/* Expanded Main Content */}
              <div className="lg:col-span-3">
                {/* Enhanced Description Section */}
                <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-100 mb-6">
                  <div className="flex items-center mb-4">
                    <div className="bg-slate-100 rounded-lg p-2 mr-3">
                      <FaStethoscope className="w-4 h-4 text-slate-600" />
                    </div>
                    {(() => {
                      const displayOrgName = (
                        organization.nom_clinique ||
                        organization.nom_pharmacie ||
                        organization.nom_parapharmacie ||
                        organization.nom_centre ||
                        organization.nom_labo ||
                        organization.org_name ||
                        organization.name
                      );
                      return (
                        <h2 className="text-xl font-bold text-gray-900">À propos de {displayOrgName}</h2>
                      );
                    })()}
                  </div>
                  <div className="prose prose-gray max-w-none">
                    <p className="text-gray-700 text-base leading-relaxed mb-4">
                      {organization.description}
                    </p>
                    
                    {/* Additional Info Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                      {organization.gerant_name && (
                        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 border border-blue-100">
                          <div className="flex items-center mb-2">
                            <FaUsers className="w-4 h-4 text-blue-600 mr-2" />
                            <h3 className="font-semibold text-gray-900">Direction</h3>
                          </div>
                          <p className="text-gray-700">{organization.gerant_name}</p>
                        </div>
                      )}
                      
                      {organization.nbr_personnel && (
                        <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg p-4 border border-green-100">
                          <div className="flex items-center mb-2">
                            <FaUsers className="w-4 h-4 text-green-600 mr-2" />
                            <h3 className="font-semibold text-gray-900">Équipe</h3>
                          </div>
                          <p className="text-gray-700">{organization.nbr_personnel} professionnels</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Enhanced Services Section */}
                {organization.services && Array.isArray(organization.services) && organization.services.length > 0 && (
                  <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-100 mb-6">
                    <div className="flex items-center mb-4">
                      <div className="bg-slate-100 rounded-lg p-2 mr-3">
                        <FaFlask className="w-4 h-4 text-slate-600" />
                      </div>
                      <h2 className="text-xl font-bold text-gray-900">Services proposés</h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {organization.services.map((service, index) => (
                        <div
                          key={index}
                          className="flex items-center p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-100 hover:shadow-md transition-shadow"
                        >
                          <div className="bg-indigo-500 rounded-full p-1 mr-3">
                            <div className="w-2 h-2 bg-white rounded-full"></div>
                          </div>
                          <span className="font-medium text-gray-800">{service}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Enhanced Gallery Section */}
                {(() => {
                  // Parse gallery data if it's a string
                  let galleryImages = organization.gallery;
                  if (typeof galleryImages === 'string') {
                    try {
                      galleryImages = JSON.parse(galleryImages);
                    } catch (e) {
                      galleryImages = null;
                    }
                  }
                  
                  return galleryImages && Array.isArray(galleryImages) && galleryImages.length > 1 && (
                    <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-100">
                      <div className="flex items-center mb-4">
                        <div className="bg-slate-100 rounded-lg p-2 mr-3">
                          <FaHospital className="w-4 h-4 text-slate-600" />
                        </div>
                        <h2 className="text-xl font-bold text-gray-900">Galerie photos</h2>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {galleryImages.slice(0, 8).map((image, index) => (
                          <div 
                            key={index} 
                            className="relative group cursor-pointer"
                            onClick={() => setCurrentImageIndex(index)}
                          >
                            <img
                              src={resolveImageUrl(image)}
                              alt={`${organization.name} ${index + 1}`}
                              className="w-full h-24 object-cover rounded-lg shadow-sm group-hover:shadow-lg transition-all duration-300 group-hover:scale-105"
                              onError={(e) => {
                                e.target.src = organization.type === "clinique"
                                  ? "/clinique.jpeg"
                                : organization.type === "pharmacie"
                                ? "/p.jpg"
                                : organization.type === "parapharmacie"
                                ? "/p.jpg"
                                : organization.type === "centre_radiologie"
                                ? "/Centre.jpg"
                                : organization.type === "labo_analyse"
                                ? "/akdital.jpg"
                                : "/clinique2.jpeg";
                              }}
                            />
                            <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-300 rounded-lg flex items-center justify-center">
                              <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                                <div className="bg-white rounded-full p-2">
                                  <FaHospital className="w-4 h-4 text-gray-700" />
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Compact Contact Sidebar */}
              <div className="lg:col-span-1">
                <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100 sticky top-6">
                  <div className="flex items-center mb-4">
                    <div className="bg-slate-100 rounded-lg p-1.5 mr-2">
                      <FaPhone className="w-3 h-3 text-slate-600" />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900">Contact</h3>
                  </div>
                  
                  <div className="space-y-3">
                    {organization.phone && (
                      <div className="flex items-center p-2 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-md border border-blue-100">
                        <div className="bg-blue-100 rounded-full p-1 mr-2">
                          <FaPhone className="w-2.5 h-2.5 text-blue-600" />
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 font-medium">Téléphone</p>
                          <p className="text-sm font-semibold text-gray-800">{organization.phone}</p>
                        </div>
                      </div>
                    )}

                    {organization.email && (
                      <div className="flex items-center p-2 bg-gradient-to-r from-green-50 to-emerald-50 rounded-md border border-green-100">
                        <div className="bg-green-100 rounded-full p-1 mr-2">
                          <FaEnvelope className="w-2.5 h-2.5 text-green-600" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-gray-500 font-medium">Email</p>
                          <p className="text-sm font-semibold text-gray-800 truncate">{organization.email}</p>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center p-2 bg-gradient-to-r from-gray-50 to-slate-50 rounded-md border border-gray-200">
                      <div className="bg-gray-200 rounded-full p-1 mr-2">
                        <FaClock className="w-2.5 h-2.5 text-gray-600" />
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 font-medium">Horaires</p>
                        <p className="text-sm font-semibold text-gray-800">{formatHoraires(organization.horaires)}</p>
                      </div>
                    </div>

                    {organization.gerant_name && (
                      <div className="flex items-center p-2 bg-gradient-to-r from-orange-50 to-amber-50 rounded-md border border-orange-100">
                        <div className="bg-orange-100 rounded-full p-1 mr-2">
                          <FaUsers className="w-2.5 h-2.5 text-orange-600" />
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 font-medium">Gérant</p>
                          <p className="text-sm font-semibold text-gray-800">{organization.gerant_name}</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Enhanced Action Buttons */}
                  <div className="mt-6 space-y-3">
                    <button 
                      onClick={() => navigate(`/patient/appointment/${id}`)}
                      className="w-full bg-blue-600 text-white py-5 px-4 rounded-xl text-base font-semibold hover:bg-blue-700 transition-all duration-200 shadow-md hover:shadow-lg flex items-center justify-center"
                    >
                      <FaClock className="mr-2 w-4 h-4" />
                      Prendre rendez-vous
                    </button>
                    <button className="w-full bg-green-600 text-white py-5 px-4 rounded-xl text-base font-semibold hover:bg-green-700 transition-all duration-200 shadow-md hover:shadow-lg flex items-center justify-center">
                      <FaPhone className="mr-2 w-4 h-4" />
                      Contacter
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

    </div>
  );
};

export default OrganizationDetail;
