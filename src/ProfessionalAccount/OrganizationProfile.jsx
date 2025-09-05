import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import {
  FaBuilding,
  FaUser,
  FaPhone,
  FaEnvelope,
  FaMapMarkerAlt,
  FaClock,
  FaServicestack,
  FaEdit,
  FaSave,
  FaTimes,
  FaPlus,
  FaTrash,
  FaImage,
  FaInfoCircle,
  FaUserTie,
  FaSpinner,
  FaCalendarAlt
} from 'react-icons/fa';
import { Switch } from '@mui/material';
import api from '../api';

// Service options for each organization type (matching Auth.jsx)
const serviceOptions = {
  clinique: [
    "Consultations médicales",
    "Chirurgie ambulatoire",
    "Imagerie médicale",
    "Analyses biologiques",
    "Urgences",
    "Hospitalisation",
    "Autres",
  ],
  pharmacie: [
    "Médicaments sur ordonnance",
    "Médicaments sans ordonnance",
    "Parapharmacie",
    "Conseil pharmaceutique",
    "Préparations magistrales",
    "Matériel médical",
    "Autres",
  ],
  parapharmacie: [
    "Produits de beauté",
    "Compléments alimentaires",
    "Produits d'hygiène",
    "Matériel médical",
    "Produits bébé",
    "Cosmétiques",
    "Autres",
  ],
  labo_analyse: [
    "Analyses sanguines",
    "Analyses urinaires",
    "Microbiologie",
    "Biochimie",
    "Hématologie",
    "Immunologie",
    "Autres",
  ],
  centre_radiologie: [
    "Radiographie",
    "Échographie",
    "Scanner (CT)",
    "IRM",
    "Mammographie",
    "Doppler",
    "Autres",
  ],
};

// City options (matching Auth.jsx)
const cityOptions = [
  "Casablanca", "Rabat", "Fès", "Marrakech", "Agadir", "Tanger", 
  "Meknès", "Oujda", "Kenitra", "Tétouan", "Safi", "Mohammedia", 
  "Khouribga", "Beni Mellal", "El Jadida", "Nador", "Settat", 
  "Laâyoune", "Salé", "Temara"
];

const OrganizationProfile = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [profile, setProfile] = useState(null);
  const [formData, setFormData] = useState({});
  const [newService, setNewService] = useState('');
  const [imagePreview, setImagePreview] = useState(null);
  const [vacationMode, setVacationMode] = useState(false);
  const [vacationEndDate, setVacationEndDate] = useState('');

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await api.get('/user/profile');
      const userData = response.data;
      console.log('Organization profile data:', userData);
      setProfile(userData);
      
      // Parse services if it's a string
      let servicesData = userData.profile?.services || [];
      if (typeof servicesData === 'string') {
        try {
          servicesData = JSON.parse(servicesData);
        } catch (e) {
          servicesData = servicesData.split(',').map(s => s.trim()).filter(s => s);
        }
      }
      
      // Initialize form data based on organization type
      const profileData = userData.profile || {};
      console.log('Profile data:', profileData);
      
      setFormData({
        name: userData.name || '',
        email: userData.email || '',
        phone: userData.phone || '',
        adresse: profileData.adresse || '',
        ville: profileData.ville || '',
        horaire_start: profileData.horaire_start || '08:00',
        horaire_end: profileData.horaire_end || '18:00',
        services: servicesData,
        services_description: profileData.services_description || '',
        additional_info: profileData.additional_info || '',
        informations_pratiques: profileData.informations_pratiques || '',
        contact_urgence: profileData.contact_urgence || '',
        presentation: profileData.org_presentation || profileData.clinic_presentation || profileData.presentation || '',
        responsable_name: profileData.responsable_name || '',
        // Organization-specific name fields
        nom_etablissement: profileData.nom_clinique || 
                          profileData.nom_pharmacie || 
                          profileData.nom_parapharmacie || 
                          profileData.nom_centre || 
                          profileData.nom_labo ||
                          userData.name || '',
        description: profileData.description || '',
        gerant_name: profileData.gerant_name || userData.name || '',
        disponible: profileData.disponible !== undefined ? profileData.disponible : true,
        absence_start_date: profileData.absence_start_date || '',
        absence_end_date: profileData.absence_end_date || '',
        // Parse array fields
        moyens_paiement: profileData.moyens_paiement ? 
          (typeof profileData.moyens_paiement === 'string' ? 
            JSON.parse(profileData.moyens_paiement) : profileData.moyens_paiement) : [],
        moyens_transport: profileData.moyens_transport ? 
          (typeof profileData.moyens_transport === 'string' ? 
            JSON.parse(profileData.moyens_transport) : profileData.moyens_transport) : [],
        jours_disponibles: profileData.jours_disponibles ? 
          (typeof profileData.jours_disponibles === 'string' ? 
            JSON.parse(profileData.jours_disponibles) : profileData.jours_disponibles) : []
      });
      
      console.log('Form data initialized:', {
        name: userData.name,
        email: userData.email,
        phone: userData.phone,
        nom_etablissement: profileData.nom_etablissement || userData.name,
        gerant_name: profileData.gerant_name || userData.name
      });

      // Set vacation mode state
      setVacationMode(!userData.profile?.disponible);
      setVacationEndDate(userData.profile?.absence_end_date || '');
      
    } catch (error) {
      console.error('Error fetching profile:', error);
      toast.error('Erreur lors du chargement du profil');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleServiceToggle = (service) => {
    setFormData(prev => {
      const currentServices = prev.services || [];
      const isSelected = currentServices.includes(service);
      
      if (isSelected) {
        return {
          ...prev,
          services: currentServices.filter(s => s !== service)
        };
      } else {
        return {
          ...prev,
          services: [...currentServices, service]
        };
      }
    });
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData(prev => ({
        ...prev,
        etablissement_image: file
      }));
      
      const reader = new FileReader();
      reader.onload = (e) => setImagePreview(e.target.result);
      reader.readAsDataURL(file);
    }
  };

  const handleVacationModeToggle = async (enabled) => {
    try {
      setVacationMode(enabled);
      setFormData(prev => ({
        ...prev,
        disponible: !enabled,
        absence_start_date: enabled ? new Date().toISOString().split('T')[0] : '',
        absence_end_date: enabled ? vacationEndDate : ''
      }));
      
      if (enabled) {
        toast.success('Mode vacances activé. Votre établissement apparaîtra comme indisponible.');
      } else {
        setVacationEndDate('');
        toast.success('Mode vacances désactivé. Votre établissement est maintenant disponible.');
      }
    } catch (error) {
      console.error('Error toggling vacation mode:', error);
      toast.error('Erreur lors de la modification du mode vacances');
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const formDataToSend = new FormData();
      
      // Add all form fields
      Object.keys(formData).forEach(key => {
        if (key === 'services') {
          formDataToSend.append('services', JSON.stringify(formData[key]));
        } else if (key === 'etablissement_image' && formData[key] instanceof File) {
          formDataToSend.append('etablissement_image', formData[key]);
        } else if (Array.isArray(formData[key])) {
          // Handle array fields (moyens_paiement, moyens_transport, jours_disponibles)
          formData[key].forEach((item, index) => {
            formDataToSend.append(`${key}[${index}]`, item);
          });
        } else if (formData[key] !== null && formData[key] !== undefined) {
          formDataToSend.append(key, formData[key]);
        }
      });

      // Add vacation mode data
      formDataToSend.append('disponible', formData.disponible ? '1' : '0');
      formDataToSend.append('absence_start_date', formData.absence_start_date || '');
      formDataToSend.append('absence_end_date', vacationEndDate || '');

      // Ensure organization presentation is saved in the canonical field
      if (formData.presentation !== undefined && formData.presentation !== null) {
        formDataToSend.append('org_presentation', formData.presentation);
      }

      await api.post('/user/profile/update', formDataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      toast.success('Profil mis à jour avec succès!');
      setEditMode(false);
      fetchProfile(); // Refresh data
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error('Erreur lors de la mise à jour du profil');
    } finally {
      setSaving(false);
    }
  };

  const getOrganizationTypeLabel = (role) => {
    const labels = {
      clinique: 'Clinique',
      pharmacie: 'Pharmacie',
      parapharmacie: 'Parapharmacie',
      labo_analyse: 'Laboratoire d\'analyses',
      centre_radiologie: 'Centre de radiologie'
    };
    return labels[role] || 'Organisation';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <FaSpinner className="animate-spin text-blue-500 w-12 h-12 mx-auto mb-4" />
          <p className="text-gray-600">Chargement du profil...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                <FaBuilding className="text-blue-600" />
                Profil Organisation
              </h1>
              <p className="text-gray-600 mt-2">
                {getOrganizationTypeLabel(profile?.profile?.type || profile?.role?.name)}
              </p>
            </div>
            <div className="flex gap-3">
              {!editMode ? (
                <button
                  onClick={() => setEditMode(true)}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg flex items-center gap-2 transition-colors"
                >
                  <FaEdit />
                  Modifier
                </button>
              ) : (
                <div className="flex gap-2">
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg flex items-center gap-2 transition-colors disabled:opacity-50"
                  >
                    {saving ? <FaSpinner className="animate-spin" /> : <FaSave />}
                    Sauvegarder
                  </button>
                  <button
                    onClick={() => {
                      setEditMode(false);
                      fetchProfile();
                    }}
                    className="bg-gray-600 hover:bg-gray-700 text-white px-6 py-2 rounded-lg flex items-center gap-2 transition-colors"
                  >
                    <FaTimes />
                    Annuler
                  </button>
                </div>
              )}
            </div>
          </div>
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left Column - Basic Info */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-1"
          >
            {/* Organization Image */}
            <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <FaImage className="text-blue-600" />
                Image de l'établissement
              </h2>
              
              <div className="text-center">
                <div className="w-48 h-48 mx-auto mb-4 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden">
                  {imagePreview || profile?.profile?.etablissement_image ? (
                    <img
                      src={imagePreview || profile?.profile?.etablissement_image}
                      alt="Établissement"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <FaBuilding className="text-gray-400 text-6xl" />
                  )}
                </div>
                
                {editMode && (
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                )}
              </div>
            </div>

            {/* Basic Information */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <FaInfoCircle className="text-blue-600" />
                Informations de base
              </h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nom de l'établissement
                  </label>
                  {editMode ? (
                    <input
                      type="text"
                      value={formData.nom_etablissement || ''}
                      onChange={(e) => handleInputChange('nom_etablissement', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Nom de votre établissement"
                    />
                  ) : (
                    <p className="text-gray-600">{formData.nom_etablissement || formData.name || 'Non renseigné'}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email
                  </label>
                  {editMode ? (
                    <input
                      type="email"
                      value={formData.email || ''}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  ) : (
                    <p className="text-gray-600 flex items-center gap-2">
                      <FaEnvelope className="text-blue-600" />
                      {formData.email || 'Non renseigné'}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Téléphone
                  </label>
                  {editMode ? (
                    <input
                      type="tel"
                      value={formData.phone || ''}
                      onChange={(e) => handleInputChange('phone', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  ) : (
                    <p className="text-gray-600 flex items-center gap-2">
                      <FaPhone className="text-blue-600" />
                      {formData.phone || 'Non renseigné'}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Responsable
                  </label>
                  {editMode ? (
                    <input
                      type="text"
                      value={formData.responsable_name || formData.gerant_name || ''}
                      onChange={(e) => handleInputChange('responsable_name', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Nom du responsable"
                    />
                  ) : (
                    <p className="text-gray-600 flex items-center gap-2">
                      <FaUserTie className="text-blue-600" />
                      {formData.responsable_name || formData.gerant_name || formData.name || 'Non renseigné'}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right Column - Detailed Info */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-2 space-y-6"
          >
            {/* Location & Hours */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <FaMapMarkerAlt className="text-blue-600" />
                Localisation et Horaires
              </h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Adresse
                  </label>
                  {editMode ? (
                    <textarea
                      value={formData.adresse || ''}
                      onChange={(e) => handleInputChange('adresse', e.target.value)}
                      rows={3}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                      placeholder="Adresse complète de l'établissement"
                    />
                  ) : (
                    <p className="text-gray-600">{formData.adresse || 'Non renseigné'}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Ville
                  </label>
                  {editMode ? (
                    <select
                      value={formData.ville || ''}
                      onChange={(e) => handleInputChange('ville', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                    >
                      <option value="">Sélectionnez votre ville</option>
                      {cityOptions.map(city => (
                        <option key={city} value={city}>{city}</option>
                      ))}
                    </select>
                  ) : (
                    <p className="text-gray-600">{formData.ville || 'Non renseigné'}</p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Heure d'ouverture
                    </label>
                    {editMode ? (
                      <select
                        value={formData.horaire_start || '08:00'}
                        onChange={(e) => handleInputChange('horaire_start', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                      >
                        {Array.from({ length: 24 }, (_, i) => {
                          const hour = i.toString().padStart(2, '0');
                          return (
                            <option key={hour} value={`${hour}:00`}>
                              {hour}:00
                            </option>
                          );
                        })}
                      </select>
                    ) : (
                      <p className="text-gray-600 flex items-center gap-2">
                        <FaClock className="text-blue-600" />
                        {formData.horaire_start || 'Non renseigné'}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Heure de fermeture
                    </label>
                    {editMode ? (
                      <select
                        value={formData.horaire_end || '18:00'}
                        onChange={(e) => handleInputChange('horaire_end', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                      >
                        {Array.from({ length: 24 }, (_, i) => {
                          const hour = i.toString().padStart(2, '0');
                          return (
                            <option key={hour} value={`${hour}:00`}>
                              {hour}:00
                            </option>
                          );
                        })}
                      </select>
                    ) : (
                      <p className="text-gray-600 flex items-center gap-2">
                        <FaClock className="text-blue-600" />
                        {formData.horaire_end || 'Non renseigné'}
                      </p>
                    )}
                  </div>
                </div>

                {/* Time preview like in Auth.jsx */}
                {editMode && (
                  <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                    <div className="flex items-center justify-center space-x-4">
                      <div className="text-center">
                        <p className="text-sm text-blue-600">Ouverture</p>
                        <p className="text-lg font-bold text-blue-800">
                          {formData.horaire_start || '08:00'}
                        </p>
                      </div>
                      <div className="text-blue-400">→</div>
                      <div className="text-center">
                        <p className="text-sm text-blue-600">Fermeture</p>
                        <p className="text-lg font-bold text-blue-800">
                          {formData.horaire_end || '18:00'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Services */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <FaServicestack className="text-blue-600" />
                Services proposés
              </h2>

              <div className="space-y-4">
                {editMode ? (
                  <div className="space-y-4">
                    <p className="text-sm text-gray-600 mb-3">
                      Sélectionnez les services que vous proposez :
                    </p>
                    
                    <div className="grid grid-cols-1 gap-3">
                      {/* Debug info */}
                      {editMode && (
                        <div className="text-xs text-gray-500 mb-2">
                          Role: {profile?.profile?.type || profile?.role?.name || (typeof profile?.role === 'string' ? profile.role : '') || 'undefined'} | 
                          Services available: {
                            (() => {
                              const t = profile?.profile?.type || profile?.role?.name || (typeof profile?.role === 'string' ? profile.role : '') || '';
                              return t && serviceOptions[t] ? serviceOptions[t].length : 0;
                            })()
                          }
                        </div>
                      )}
                      
                      {/* Try multiple role detection methods */}
                      {(() => {
                        const orgType = profile?.profile?.type || profile?.role?.name || (typeof profile?.role === 'string' ? profile.role : null) || profile?.user?.role?.name;
                        const availableServices = serviceOptions[orgType] || serviceOptions['clinique']; // fallback to clinique
                        
                        return availableServices?.map((service) => {
                        const isSelected = (formData.services || []).includes(service);
                        const isAutres = (formData.services || []).includes("Autres");
                        const isDisabled = isAutres && service !== "Autres";
                        
                          return (
                            <label
                              key={service}
                              className={`flex items-center p-3 border rounded-xl cursor-pointer transition-all ${
                                isSelected
                                  ? 'border-blue-500 bg-blue-50'
                                  : isDisabled
                                  ? 'border-gray-200 bg-gray-50 cursor-not-allowed opacity-50'
                                  : 'border-gray-200 hover:border-blue-300 hover:bg-blue-25'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isSelected}
                                disabled={isDisabled}
                                onChange={() => handleServiceToggle(service)}
                                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                              />
                              <span className={`ml-3 text-sm ${
                                isSelected ? 'text-blue-800 font-medium' : 'text-gray-700'
                              }`}>
                                {service}
                              </span>
                            </label>
                          );
                        });
                      })()}
                    </div>
                    
                    {/* Selected services preview */}
                    {(formData.services || []).length > 0 && (
                      <div className="mt-4 p-4 bg-green-50 rounded-lg">
                        <p className="text-sm text-green-700 font-medium mb-2">
                          Services sélectionnés ({(formData.services || []).length}) :
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {(formData.services || []).map((service, index) => (
                            <span
                              key={index}
                              className="inline-flex items-center px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs"
                            >
                              {service}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {(formData.services || []).length > 0 ? (
                      (formData.services || []).map((service, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm"
                        >
                          {service}
                        </span>
                      ))
                    ) : (
                      <p className="text-gray-600">Aucun service renseigné</p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Descriptions - Simplified */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <FaInfoCircle className="text-blue-600" />
                Informations sur l'établissement
              </h2>

              <div className="space-y-4">

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description des services
                  </label>
                  {editMode ? (
                    <textarea
                      value={formData.services_description || ''}
                      onChange={(e) => handleInputChange('services_description', e.target.value)}
                      rows={3}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                      placeholder="Décrivez en détail vos services..."
                    />
                  ) : (
                    <p className="text-gray-600">{formData.services_description || 'Non renseigné'}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Informations complémentaires
                  </label>
                  {editMode ? (
                    <textarea
                      value={formData.additional_info || ''}
                      onChange={(e) => handleInputChange('additional_info', e.target.value)}
                      rows={3}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                      placeholder="Certifications, partenariats, prix, distinctions..."
                    />
                  ) : (
                    <p className="text-gray-600">{formData.additional_info || 'Non renseigné'}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Informations pratiques
                  </label>
                  {editMode ? (
                    <textarea
                      value={formData.informations_pratiques || ''}
                      onChange={(e) => handleInputChange('informations_pratiques', e.target.value)}
                      rows={3}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                      placeholder="Étage, accessibilité, entrée spécifique, code d'accès..."
                    />
                  ) : (
                    <p className="text-gray-600">{formData.informations_pratiques || 'Non renseigné'}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Présentation personnelle
                  </label>
                  {editMode ? (
                    <textarea
                      value={formData.presentation || ''}
                      onChange={(e) => handleInputChange('presentation', e.target.value)}
                      rows={3}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                      placeholder="Votre approche médicale, domaines d'expertise..."
                    />
                  ) : (
                    <p className="text-gray-600">{formData.presentation || 'Non renseigné'}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Contact d'urgence
                  </label>
                  {editMode ? (
                    <input
                      type="text"
                      value={formData.contact_urgence || ''}
                      onChange={(e) => handleInputChange('contact_urgence', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                      placeholder="Numéro ou instructions en cas d'urgence..."
                    />
                  ) : (
                    <p className="text-gray-600">{formData.contact_urgence || 'Non renseigné'}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Vacation Mode */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <FaClock className="text-blue-600" />
                Mode Vacances
              </h2>

              <div className="space-y-4">
                {/* Vacation Toggle */}
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center">
                    <div className="mr-4">
                      <h3 className="font-semibold text-gray-800">Mode Vacances</h3>
                      <p className="text-sm text-gray-600">
                        {vacationMode 
                          ? "Votre établissement est marqué comme indisponible" 
                          : "Votre établissement est actuellement disponible"
                        }
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={vacationMode}
                    onChange={(e) => handleVacationModeToggle(e.target.checked)}
                    disabled={!editMode}
                    slotProps={{ input: { 'aria-label': 'controlled' } }}
                    sx={{
                      '& .MuiSwitch-switchBase.Mui-checked': {
                        color: '#f97316',
                      },
                      '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {
                        backgroundColor: '#f97316',
                      },
                    }}
                  />
                </div>

                {/* Auto-reactivation Date */}
                {vacationMode && (
                  <div className="p-4 bg-orange-50 rounded-lg border border-orange-200">
                    <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                      <FaCalendarAlt className="mr-2 text-orange-500" />
                      Date de fin des vacances (optionnel)
                    </label>
                    <input
                      type="date"
                      value={vacationEndDate}
                      onChange={(e) => setVacationEndDate(e.target.value)}
                      disabled={!editMode}
                      min={new Date().toISOString().split('T')[0]}
                      className={`w-full px-4 py-3 rounded-xl border transition-all ${
                        !editMode 
                          ? 'bg-gray-100 text-gray-500 cursor-not-allowed border-gray-200' 
                          : 'bg-white border-gray-300 focus:border-orange-500 focus:ring-2 focus:ring-orange-200'
                      }`}
                    />
                    <p className="text-xs text-gray-500 mt-2">
                      Si spécifiée, votre établissement sera automatiquement réactivé à cette date
                    </p>
                  </div>
                )}

                {/* Status Display */}
                <div className="flex items-center justify-center p-4 rounded-lg border-2 border-dashed border-gray-200">
                  <div className="text-center">
                    <div className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-medium ${
                      vacationMode 
                        ? 'bg-orange-100 text-orange-800' 
                        : 'bg-green-100 text-green-800'
                    }`}>
                      <div className={`w-2 h-2 rounded-full mr-2 ${
                        vacationMode ? 'bg-orange-400' : 'bg-green-400'
                      }`}></div>
                      {vacationMode ? 'En vacances' : 'Disponible'}
                    </div>
                    {vacationMode && vacationEndDate && (
                      <p className="text-xs text-gray-500 mt-2">
                        Réactivation prévue le {new Date(vacationEndDate).toLocaleDateString('fr-FR')}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default OrganizationProfile;
