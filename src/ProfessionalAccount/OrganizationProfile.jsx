import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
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
  FaCalendarAlt,
  FaArrowLeft,
  FaArrowRight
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

// Normalize incoming days to allowed set and dedupe
const normalizeDays = (arr) => {
  try {
    const a = Array.isArray(arr) ? arr : [];
    const cleaned = a.map((s) => String(s || '').trim());
    const filtered = cleaned.filter((d) => daysOfWeek.includes(d));
    return Array.from(new Set(filtered));
  } catch (_) {
    return [];
  }
};

// City options (matching Auth.jsx)
const cityOptions = [
  "Casablanca", "Rabat", "Fès", "Marrakech", "Agadir", "Tanger", 
  "Meknès", "Oujda", "Kenitra", "Tétouan", "Safi", "Mohammedia", 
  "Khouribga", "Beni Mellal", "El Jadida", "Nador", "Settat", 
  "Laâyoune", "Salé", "Temara"
];

// AUTH-aligned options (reuse same lists used in Auth.jsx)
const transportOptions = [
  "Métro",
  "Bus",
  "Tramway",
  "Parking public",
  "Parking privé",
  "Station de taxi",
  "Vélib/Vélos en libre-service",
];

const paymentOptions = [
  "Espèces",
  "Cartes bancaires",
  "Chèques",
  "Virements",
  "Paiement mobile",
];

// Days of the week for availability selection
const daysOfWeek = [
  "Lundi",
  "Mardi",
  "Mercredi",
  "Jeudi",
  "Vendredi",
  "Samedi",
  "Dimanche",
];

// Normalization helpers to map legacy values to AUTH options and filter unknowns
const normalizeAuthList = (arr, allowed, map = {}) => {
  try {
    const a = Array.isArray(arr) ? arr : [];
    const mapped = a.map((s) => {
      const v = String(s || '').trim();
      return Object.prototype.hasOwnProperty.call(map, v) ? map[v] : v;
    });
    const filtered = mapped.filter((v) => allowed.includes(v));
    return Array.from(new Set(filtered));
  } catch (_) {
    return [];
  }
};

const normalizeToAuthTransport = (arr) => normalizeAuthList(arr, transportOptions, {
  "Parking disponible": "Parking public",
  "Parking": "Parking public",
  "Taxi": "Station de taxi",
  "Vélo": "Vélib/Vélos en libre-service",
  // "À pied" intentionally dropped
});

const normalizeToAuthPayment = (arr) => normalizeAuthList(arr, paymentOptions, {
  "Carte bancaire": "Cartes bancaires",
  "Chèque": "Chèques",
  "Virement": "Virements",
  // "Assurance maladie" intentionally not mapped; filtered out
});

const OrganizationProfile = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [profile, setProfile] = useState(null);
  const [formData, setFormData] = useState({});
  const [newService, setNewService] = useState('');
  const [imagePreview, setImagePreview] = useState(null);
  const [vacationMode, setVacationMode] = useState(false);
  const [vacationEndDate, setVacationEndDate] = useState('');
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [gallerySlots, setGallerySlots] = useState([null, null, null, null, null, null]);
  const [togglingVacation, setTogglingVacation] = useState(false);
  const [togglingGuard, setTogglingGuard] = useState(false);
  const [accountDeleteLoading, setAccountDeleteLoading] = useState(false);
  const slotFileInputsRef = useRef([]);
  const addFilesInputRef = useRef(null);
  const [userId, setUserId] = useState(null);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await api.get('/user/profile');
      const userData = response.data;
      setProfile(userData);
      try { setUserId(userData?.id || userData?.profile?.id || null); } catch (_) {}
      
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
      
      
      // Build imgs array robustly once so we can feed both the form and the slot editor
      const imgsVal = (() => {
        const v = profileData.imgs || profileData.gallery;
        if (!v) return [];
        if (Array.isArray(v)) return v;
        if (typeof v === 'string') {
          try { const parsed = JSON.parse(v); return Array.isArray(parsed) ? parsed : [v]; } catch (_) { return [v]; }
        }
        return [];
      })();

      // Normalize AUTH-aligned arrays for transport and payment
      let moyensPaiementRaw = [];
      try {
        if (userData.profile?.moyens_paiement) {
          moyensPaiementRaw = typeof userData.profile.moyens_paiement === 'string'
            ? JSON.parse(userData.profile.moyens_paiement)
            : (Array.isArray(userData.profile.moyens_paiement) ? userData.profile.moyens_paiement : []);
        }
      } catch (_) { moyensPaiementRaw = []; }

      let moyensTransportRaw = [];
      try {
        if (userData.profile?.moyens_transport) {
          moyensTransportRaw = typeof userData.profile.moyens_transport === 'string'
            ? JSON.parse(userData.profile.moyens_transport)
            : (Array.isArray(userData.profile.moyens_transport) ? userData.profile.moyens_transport : []);
        }
      } catch (_) { moyensTransportRaw = []; }

      const orgTypeGuess = String(userData?.profile?.type || userData?.role?.name || (typeof userData?.role === 'string' ? userData.role : '') || '').toLowerCase();

      setFormData({
        name: userData.name || '',
        email: userData.email || '',
        phone: userData.phone || '',
        adresse: profileData.adresse || '',
        ville: profileData.ville || '',
        horaire_start: profileData.horaire_start || '08:00',
        horaire_end: profileData.horaire_end || '18:00',
        services: servicesData,
        services_description: orgTypeGuess === 'clinique'
          ? (profileData.clinic_services_description || profileData.services_description || '')
          : (profileData.services_description || ''),
        clinic_services_description: profileData.clinic_services_description || profileData.services_description || '',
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
        // Guard fields (pharmacy only UI, but safe to store here)
        guard: !!profileData.guard,
        guard_start_date: profileData.guard_start_date || '',
        guard_end_date: profileData.guard_end_date || '',
        imgs: imgsVal,
        // Parse array fields
        moyens_paiement: normalizeToAuthPayment(moyensPaiementRaw),
        moyens_transport: normalizeToAuthTransport(moyensTransportRaw),
        jours_disponibles: normalizeDays(
          profileData.jours_disponibles ?
            (typeof profileData.jours_disponibles === 'string'
              ? (() => { try { return JSON.parse(profileData.jours_disponibles); } catch (_) { return []; } })()
              : profileData.jours_disponibles)
            : []
        )
      });
      
      

      // Initialize 6 editable gallery slots (keep order)
      try {
        const API_ORIGIN = (api?.defaults?.baseURL || '').replace(/\/api$/, '');
        const normalize = (p) => {
          if (!p) return '';
          const s = String(p);
          if (s.startsWith('http')) return s;
          const raw = s.startsWith('/') ? s : `/${s}`;
          const rel = raw.startsWith('/storage/') ? raw : `/storage/${raw.replace(/^\/?storage\//,'').replace(/^\//,'')}`;
          return API_ORIGIN ? `${API_ORIGIN}${rel}` : rel;
        };

        const slots = Array.from({ length: 6 }, (_, i) => {
          const p = imgsVal[i];
          return p ? { existingPath: p, file: null, preview: normalize(p) } : null;
        });
        setGallerySlots(slots);
      } catch (_) {}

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

  // Removed profile-only deletion per product decision; keep permanent deletion only

  // Permanently delete the authenticated user's entire account (irreversible)
  const handleDeleteAccount = async () => {
    try {
      const warn = "Cette action est IRRÉVERSIBLE et supprimera définitivement votre compte et vos données associées (si aucune contrainte d'archives).";
      const step1 = window.confirm(`${warn}\n\nVoulez-vous continuer ?`);
      if (!step1) return;
      const step2 = window.confirm('Confirmer la suppression DÉFINITIVE de votre compte ?');
      if (!step2) return;
      setAccountDeleteLoading(true);
      await api.deleteSelfAccount();
      toast.success('Compte supprimé définitivement.');
      try {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      } catch (_) {}
      setTimeout(() => {
        navigate('/');
        try { window.location.reload(); } catch (_) {}
      }, 900);
    } catch (e) {
      const msg = e?.response?.data?.message || e?.response?.data?.error || "Échec de la suppression du compte";
      toast.error(msg);
    } finally {
      setAccountDeleteLoading(false);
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

  // Generic array toggle for AUTH-aligned multi-select fields
  const handleArrayToggle = (key, value) => {
    setFormData(prev => {
      const current = Array.isArray(prev[key]) ? prev[key] : [];
      let next = current.includes(value)
        ? current.filter(v => v !== value)
        : [...current, value];

      // Normalize to AUTH lists and dedupe
      if (key === 'moyens_transport') next = normalizeToAuthTransport(next);
      if (key === 'moyens_paiement') next = normalizeToAuthPayment(next);
      if (key === 'jours_disponibles') next = normalizeDays(next);

      return { ...prev, [key]: next };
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
      if (togglingVacation) return;
      setTogglingVacation(true);
      let ok = false;
      try {
        // Preferred endpoint (covers professionals and organizations)
        await api.post('/professional/profile/toggle-vacation-mode', {
          vacation_mode: enabled,
          vacation_auto_reactivate_date: enabled ? (vacationEndDate || null) : null,
        });
        ok = true;
      } catch (err) {
        // Fallback for stacks where the above route isn't deployed yet
        if (err?.response?.status === 404) {
          try {
            // Try the availability toggle which exists broadly for all roles
            await api.post('/professional/profile/toggle-availability', {
              // disponible is inverse of vacation mode
              disponible: !enabled,
            });
            ok = true;
          } catch (err2) {
            if (err2?.response?.status === 404 || err2?.response?.status === 405) {
              // Try direct organization update route with authenticated user id
              const today = new Date().toISOString().split('T')[0];
              const payload = enabled
                ? {
                    disponible: '0',
                    vacation_mode: '1',
                    absence_start_date: today,
                    absence_end_date: vacationEndDate || null,
                  }
                : {
                    disponible: '1',
                    vacation_mode: '0',
                    absence_start_date: null,
                    absence_end_date: null,
                  };
              if (userId) {
                try {
                  await api.put(`/organizations/${userId}`, payload);
                  ok = true;
                } catch (err3) {
                  // Final fallback: update via user/profile/update which delegates to org controller
                  await api.post('/user/profile/update', payload);
                  ok = true;
                }
              } else {
                // No userId resolved, fallback to user/profile/update
                await api.post('/user/profile/update', payload);
                ok = true;
              }
            } else {
              throw err2;
            }
          }
        } else {
          throw err;
        }
      }

      if (ok) {
        setVacationMode(enabled);
        setFormData(prev => ({
          ...prev,
          disponible: !enabled,
          absence_start_date: enabled ? new Date().toISOString().split('T')[0] : '',
          absence_end_date: enabled ? (vacationEndDate || '') : ''
        }));

        if (enabled) {
          toast.success('Mode vacances activé. Votre établissement est maintenant masqué des résultats de recherche.');
        } else {
          setVacationEndDate('');
          toast.success('Mode vacances désactivé. Votre établissement est maintenant visible.');
        }

        // Refresh profile to ensure UI reflects backend state
        try { await fetchProfile(); } catch (_) {}
      }
    } catch (error) {
      console.error('Error toggling vacation mode:', error);
      toast.error("Erreur lors de la modification du mode vacances");
    } finally {
      setTogglingVacation(false);
    }
  };

  const handleGuardToggle = async (enabled) => {
    try {
      if (togglingGuard) return;
      setTogglingGuard(true);
      const orgType = profile?.profile?.type || profile?.role?.name || (typeof profile?.role === 'string' ? profile.role : '');
      if (String(orgType).toLowerCase() !== 'pharmacie') {
        toast.error("La garde n'est disponible que pour les pharmacies.");
        return;
      }

      const today = new Date();
      const toISO = (d) => d.toISOString().split('T')[0];
      const defaultEnd = toISO(new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000));
      const startDate = enabled ? (formData.guard_start_date || toISO(today)) : null;
      const endDate = enabled ? (formData.guard_end_date || defaultEnd) : null;

      const payload = {
        guard: enabled ? '1' : '0',
        guard_start_date: startDate,
        guard_end_date: endDate,
      };

      let ok = false;
      if (userId) {
        try {
          await api.put(`/organizations/${userId}`, payload);
          ok = true;
        } catch (e) {
          await api.post('/user/profile/update', payload);
          ok = true;
        }
      } else {
        await api.post('/user/profile/update', payload);
        ok = true;
      }

      if (ok) {
        setFormData((prev) => ({
          ...prev,
          guard: enabled,
          guard_start_date: startDate || '',
          guard_end_date: endDate || '',
        }));
        toast.success(enabled ? 'Garde activée (1 semaine par défaut).' : 'Garde désactivée.');
        try { await fetchProfile(); } catch (_) {}
      }
    } catch (error) {
      console.error('Error toggling guard:', error);
      toast.error("Erreur lors de la modification de la garde");
    } finally {
      setTogglingGuard(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const formDataToSend = new FormData();

      // Add all form fields
      Object.keys(formData).forEach(key => {
        if (key === 'imgs' || key === 'gallery') {
          return; // handled separately below when uploading files
        }

        // We'll handle clinic_services_description explicitly for clinics
        if (key === 'clinic_services_description') {
          return;
        }

        if (key === 'services') {
          formDataToSend.append('services', JSON.stringify(formData[key] || []));
          return;
        }

        if (key === 'etablissement_image' && formData[key] instanceof File) {
          formDataToSend.append('etablissement_image', formData[key]);
          return;
        }

        if (Array.isArray(formData[key])) {
          // Only append known non-file arrays; send as a single JSON string for robustness
          const allowArrays = ['moyens_paiement','moyens_transport','jours_disponibles'];
          if (allowArrays.includes(key)) {
            let normalized = formData[key];
            if (key === 'moyens_paiement') normalized = normalizeToAuthPayment(normalized);
            if (key === 'moyens_transport') normalized = normalizeToAuthTransport(normalized);
            if (key === 'jours_disponibles') normalized = normalizeDays(normalized);
            const unique = Array.from(new Set(normalized));
            formDataToSend.append(key, JSON.stringify(unique));
          }
          return;
        }

        if (formData[key] !== null && formData[key] !== undefined) {
          formDataToSend.append(key, formData[key]);
        }
      });

      // Add vacation mode data (avoid empty date strings that break validation)
      formDataToSend.append('disponible', formData.disponible ? '1' : '0');
      if (formData.absence_start_date) {
        formDataToSend.append('absence_start_date', formData.absence_start_date);
      }
      if (vacationEndDate) {
        formDataToSend.append('absence_end_date', vacationEndDate);
      }

      // Add guard fields for pharmacies
      try {
        const orgType = profile?.profile?.type || profile?.role?.name || (typeof profile?.role === 'string' ? profile.role : '');
        if (String(orgType).toLowerCase() === 'pharmacie') {
          formDataToSend.append('guard', formData.guard ? '1' : '0');
          if (formData.guard) {
            const todayISO = new Date().toISOString().split('T')[0];
            const start = formData.guard_start_date || todayISO;
            const end = formData.guard_end_date || new Date(Date.now() + 7*24*60*60*1000).toISOString().split('T')[0];
            formDataToSend.append('guard_start_date', start);
            formDataToSend.append('guard_end_date', end);
          } else {
            formDataToSend.append('guard_start_date', '');
            formDataToSend.append('guard_end_date', '');
          }
        }
      } catch (_) {}

      // Ensure organization presentation is saved in the canonical field
      if (formData.presentation !== undefined && formData.presentation !== null) {
        const orgType = profile?.profile?.type || profile?.role?.name || (typeof profile?.role === 'string' ? profile.role : '');
        if (orgType === 'clinique') {
          formDataToSend.append('clinic_presentation', formData.presentation);
        } else {
          formDataToSend.append('org_presentation', formData.presentation);
        }
      }

      // For clinics, always send clinic_services_description equal to the edited services_description
      try {
        const orgType = (profile?.profile?.type || profile?.role?.name || (typeof profile?.role === 'string' ? profile.role : '') || '').toLowerCase();
        if (orgType === 'clinique') {
          const sd = (formData.services_description ?? '').toString().trim();
          if (sd.length > 0) {
            if (typeof formDataToSend.set === 'function') {
              formDataToSend.set('clinic_services_description', sd);
            } else {
              formDataToSend.append('clinic_services_description', sd);
            }
          } else {
            // allow clearing if empty
            if (typeof formDataToSend.set === 'function') {
              formDataToSend.set('clinic_services_description', '');
            } else {
              formDataToSend.append('clinic_services_description', '');
            }
          }
        }
      } catch (_) {}

      // Build gallery from 6 editable slots. Preserve existing gallery unless explicit changes are made.
      try {
        const slots = Array.isArray(gallerySlots) ? gallerySlots.slice(0, 6) : [];
        const hasAny = slots.some(s => s && (s.file || s.existingPath));
        if (hasAny) {
          slots.forEach((slot, idx) => {
            if (!slot) return; // empty slot => do not send a directive; server retains existing for that index
            if (slot.file) {
              formDataToSend.append(`imgs[${idx}]`, slot.file);
            } else if (slot.existingPath) {
              formDataToSend.append(`imgs_keep[${idx}]`, String(slot.existingPath));
            }
          });
        }
      } catch (_) {}

      const endpoint = userId ? `/organizations/${userId}` : '/user/profile/update';
      // For organizations, use POST with _method=PUT for best compatibility with multipart/form-data
      if (userId) {
        try { formDataToSend.append('_method', 'PUT'); } catch (_) {}
      }
      let ok = false;
      try {
        await api.post(endpoint, formDataToSend, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        ok = true;
      } catch (primaryErr) {
        // Single fallback: try unified user profile update route with same form data (without _method)
        try {
          const fdForUser = new FormData();
          for (const [k, v] of formDataToSend.entries()) {
            if (k === '_method') continue;
            fdForUser.append(k, v);
          }
          await api.post('/user/profile/update', fdForUser, { headers: { 'Content-Type': 'multipart/form-data' } });
          ok = true;
        } catch (fallbackErr) {
          throw primaryErr;
        }
      }

      if (ok) {
        await fetchProfile();
        toast.success('Profil mis à jour avec succès!');
        setEditMode(false);
        return;
      }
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

  const getPresentationLabel = (role) => {
    const labels = {
      clinique: "Présentation de la clinique",
      pharmacie: "Présentation de la pharmacie",
      parapharmacie: "Présentation de la parapharmacie",
      labo_analyse: "Présentation du laboratoire",
      centre_radiologie: "Présentation du centre",
    };
    return labels[role] || "Présentation de l'établissement";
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
                <img
                  src="/visante.png"
                  alt="Vi-santé"
                  title="Aller à l'accueil"
                  className="h-8 w-auto object-contain cursor-pointer rounded-none"
                  onClick={() => navigate('/')}
                />
                <FaBuilding className="text-blue-600" />
                Profil Organisation
              </h1>
              <p className="text-gray-600 mt-2">
                {getOrganizationTypeLabel(profile?.profile?.type || profile?.role?.name)}
              </p>
            </div>
            <div className="flex gap-3 items-center">
              <button
                type="button"
                onClick={() => window.location.assign('/doc')}
                className="bg-gray-100 hover:bg-gray-200 text-gray-800 px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
                title="Retourner à l'accueil"
              >
                <FaArrowLeft />
                Retourner
              </button>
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
                  {(() => {
                    const API_ORIGIN = (api?.defaults?.baseURL || '').replace(/\/api$/, '');
                    const normalize = (p) => {
                      if (!p) return '';
                      const s = String(p);
                      if (s.startsWith('http')) return s;
                      const raw = s.startsWith('/') ? s : `/${s}`;
                      const rel = raw.startsWith('/storage/') ? raw : `/storage/${raw.replace(/^\/?storage\//,'').replace(/^\//,'')}`;
                      return API_ORIGIN ? `${API_ORIGIN}${rel}` : rel;
                    };
                    const firstGallery = (Array.isArray(formData?.imgs) && formData.imgs[0]) ? formData.imgs[0] : null;
                    const etab = profile?.profile?.etablissement_image || '';
                    const resolved = imagePreview || (firstGallery ? normalize(firstGallery) : (etab ? normalize(etab) : ''));
                    return resolved ? (
                      <img
                        src={resolved}
                        alt="Établissement"
                        className="w-full h-full object-contain"
                        onError={(e) => {
                          try {
                            const raw = (firstGallery || etab || '').toString();
                            const fname = raw.split('/').filter(Boolean).pop();
                            if (fname) {
                              const altRel = `/storage/imgs/${fname}`;
                              e.currentTarget.src = API_ORIGIN ? `${API_ORIGIN}${altRel}` : altRel;
                              return;
                            }
                          } catch (_) {}
                          try { e.currentTarget.src = '/doc1.jpg'; } catch (_) {}
                        }}
                      />
                    ) : (
                      <FaBuilding className="text-gray-400 text-6xl" />
                    );
                  })()}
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

            {/* Pharmacie - Garde */}
            {(() => {
              const orgType = profile?.profile?.type || profile?.role?.name || (typeof profile?.role === 'string' ? profile.role : '');
              if (String(orgType).toLowerCase() !== 'pharmacie') return null;
              const todayISO = new Date().toISOString().split('T')[0];
              return (
                <div className="bg-white rounded-2xl shadow-lg p-6">
                  <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
                    <FaClock className="text-green-600" />
                    Garde (pharmacie)
                  </h2>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="mr-4">
                        <h3 className="font-semibold text-gray-800">Pharmacie de garde</h3>
                        <p className="text-sm text-gray-600">
                          {formData.guard ? 'Actuellement de garde' : 'Actuellement hors garde'}
                        </p>
                      </div>
                      <Switch
                        checked={!!formData.guard}
                        onChange={(e) => handleGuardToggle(e.target.checked)}
                        disabled={togglingGuard}
                        slotProps={{ input: { 'aria-label': 'toggle-guard' } }}
                      />
                    </div>
                    {formData.guard && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-green-50 rounded-lg border border-green-200">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                            <FaCalendarAlt className="mr-2 text-green-500" />
                            Début de garde
                          </label>
                          <input
                            type="date"
                            value={formData.guard_start_date || todayISO}
                            onChange={(e) => setFormData((p) => ({ ...p, guard_start_date: e.target.value }))}
                            className="w-full px-4 py-3 rounded-xl border bg-white border-gray-300 focus:border-green-500 focus:ring-2 focus:ring-green-200"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                            <FaCalendarAlt className="mr-2 text-green-500" />
                            Fin de garde
                          </label>
                          <input
                            type="date"
                            value={formData.guard_end_date || ''}
                            onChange={(e) => setFormData((p) => ({ ...p, guard_end_date: e.target.value }))}
                            min={formData.guard_start_date || todayISO}
                            className="w-full px-4 py-3 rounded-xl border bg-white border-gray-300 focus:border-green-500 focus:ring-2 focus:ring-green-200"
                          />
                          <p className="text-xs text-gray-500 mt-2">Par défaut 1 semaine à partir d'aujourd'hui.</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Galerie photos */}
            <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <FaImage className="text-blue-600" />
                Galerie photos
              </h2>

              {/* Read-only slider (view mode) */}
              {!editMode && Array.isArray(formData.imgs) && formData.imgs.length > 0 && (
                <div className="relative w-full max-w-xl mx-auto mb-4">
                  <div className="aspect-[16/9] w-full bg-gray-100 rounded-xl overflow-hidden flex items-center justify-center">
                    {(() => {
                      const API_ORIGIN = (api?.defaults?.baseURL || '').replace(/\/api$/, '');
                      const normalize = (p) => {
                        if (!p) return '';
                        const s = String(p);
                        if (s.startsWith('http')) return s;
                        const raw = s.startsWith('/') ? s : `/${s}`;
                        const rel = raw.startsWith('/storage/') ? raw : `/storage/${raw.replace(/^\/?storage\//,'').replace(/^\//,'')}`;
                        return API_ORIGIN ? `${API_ORIGIN}${rel}` : rel;
                      };
                      const imgs = Array.isArray(formData.imgs) ? formData.imgs : [];
                      const idx = ((galleryIndex % imgs.length) + imgs.length) % imgs.length;
                      const item = imgs[idx] || '';
                      const src = normalize(item);
                      return (
                        <img src={src} alt={`Photo ${idx+1}`} className="w-full h-full object-contain" />
                      );
                    })()}
                  </div>
                  <div className="flex justify-center gap-2 mt-2">
                    {formData.imgs.map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setGalleryIndex(i)}
                        className={`w-2 h-2 rounded-full ${i === galleryIndex ? 'bg-blue-600' : 'bg-gray-300'}`}
                        aria-label={`Aller à l'image ${i+1}`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Editable 6-slot grid (edit mode) */}
              {editMode && (
                <div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {gallerySlots.map((slot, i) => (
                      <div key={i} className="border rounded-xl p-3 bg-gray-50 group shadow-sm">
                        <div className="relative aspect-[16/9] w-full bg-white rounded-lg overflow-hidden flex items-center justify-center">
                          {slot?.preview ? (
                            <img src={slot.preview} alt={`Slot ${i+1}`} className="w-full h-full object-contain" />
                          ) : (
                            <button
                              type="button"
                              onClick={() => slotFileInputsRef.current[i]?.click()}
                              className="w-full h-full flex items-center justify-center border-2 border-dashed border-gray-200 hover:border-blue-300 hover:bg-blue-50/40 transition-colors"
                              aria-label={`Ajouter une image au slot ${i+1}`}
                              title={`Ajouter une image au slot ${i+1}`}
                            >
                              <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-white shadow ring-1 ring-gray-200 text-blue-600">
                                <FaPlus />
                              </span>
                            </button>
                          )}

                          {/* Hidden file input per slot */}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            ref={(el) => (slotFileInputsRef.current[i] = el)}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const url = URL.createObjectURL(file);
                              setGallerySlots((prev) => {
                                const next = [...prev];
                                next[i] = { file, preview: url, existingPath: null };
                                return next;
                              });
                            }}
                          />

                          {/* Top-right action icons */}
                          <div className="absolute top-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                            <button
                              type="button"
                              onClick={() => slotFileInputsRef.current[i]?.click()}
                              className="w-9 h-9 inline-flex items-center justify-center rounded-full bg-white/80 backdrop-blur-sm ring-1 ring-black/5 shadow-sm hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition-transform hover:scale-105"
                              aria-label={`Remplacer l'image du slot ${i+1}`}
                              title={`Remplacer l'image du slot ${i+1}`}
                            >
                              <FaEdit size={16} className="text-blue-600" />
                            </button>
                            {slot && (
                              <button
                                type="button"
                                onClick={() => {
                                  setGallerySlots((prev) => {
                                    const next = [...prev];
                                    next[i] = null;
                                    return next;
                                  });
                                }}
                                className="w-9 h-9 inline-flex items-center justify-center rounded-full bg-white/80 backdrop-blur-sm ring-1 ring-black/5 shadow-sm hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition-transform hover:scale-105"
                                aria-label={`Supprimer l'image du slot ${i+1}`}
                                title={`Supprimer l'image du slot ${i+1}`}
                              >
                                <FaTrash size={16} className="text-red-600" />
                              </button>
                            )}
                          </div>

                          {/* Left/Right reorder icons */}
                          {slot && (
                          <button
                            type="button"
                            disabled={i === 0}
                            onClick={() => {
                              if (i === 0) return;
                              setGallerySlots((prev) => {
                                const next = [...prev];
                                [next[i-1], next[i]] = [next[i], next[i-1]];
                                return next;
                              });
                            }}
                            className={`absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 inline-flex items-center justify-center rounded-full shadow bg-gray-900/40 text-white backdrop-blur-sm hover:bg-gray-900/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${i===0 ? 'opacity-0 pointer-events-none' : ''}`}
                            title="Monter"
                            aria-label="Monter"
                          >
                            <FaArrowLeft size={14} />
                          </button>
                          )}
                          {slot && (
                          <button
                            type="button"
                            disabled={i === 5}
                            onClick={() => {
                              if (i === 5) return;
                              setGallerySlots((prev) => {
                                const next = [...prev];
                                [next[i+1], next[i]] = [next[i], next[i+1]];
                                return next;
                              });
                            }}
                            className={`absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 inline-flex items-center justify-center rounded-full shadow bg-gray-900/40 text-white backdrop-blur-sm hover:bg-gray-900/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${i===5 ? 'opacity-0 pointer-events-none' : ''}`}
                            title="Descendre"
                            aria-label="Descendre"
                          >
                            <FaArrowRight size={14} />
                          </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Add multiple files into next empty slots */}
                  <div className="mt-4 flex justify-end">
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      ref={addFilesInputRef}
                      className="hidden"
                      onChange={(e) => {
                        const files = Array.from(e.target.files || []);
                        if (files.length === 0) return;
                        setGallerySlots((prev) => {
                          const next = [...prev];
                          let ptr = 0;
                          for (const f of files) {
                            // find next empty slot
                            while (ptr < next.length && next[ptr]) ptr++;
                            if (ptr >= next.length) break;
                            const url = URL.createObjectURL(f);
                            next[ptr] = { file: f, preview: url, existingPath: null };
                          }
                          return next;
                        });
                        // reset input value so selecting the same file again triggers change
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => addFilesInputRef.current?.click()}
                      className="w-10 h-10 inline-flex items-center justify-center bg-blue-50 text-blue-700 rounded-full border border-blue-200 hover:bg-blue-100"
                      aria-label="Ajouter des images"
                      title="Ajouter des images"
                    >
                      <FaPlus />
                    </button>
                  </div>
                </div>
              )}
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

            {/* Jours disponibles */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Jours disponibles</h2>
              {editMode ? (
                <div className="flex flex-wrap gap-2">
                  {daysOfWeek.map((d) => {
                    const active = (formData.jours_disponibles || []).includes(d);
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => handleArrayToggle('jours_disponibles', d)}
                        className={`px-3 py-2 rounded-full text-sm border transition-all ${
                          active
                            ? 'bg-indigo-100 text-indigo-700 border-indigo-300'
                            : 'bg-gray-50 text-gray-700 border-gray-300 hover:shadow-sm'
                        }`}
                        title={active ? 'Retirer' : 'Ajouter'}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {(formData.jours_disponibles || []).map((d, i) => (
                    <span key={`${d}-${i}`} className="px-3 py-1 rounded-full bg-indigo-100 text-indigo-800 text-sm border border-indigo-200">
                      {d}
                    </span>
                  ))}
                  {(Array.isArray(formData.jours_disponibles) && formData.jours_disponibles.length === 0) && (
                    <p className="text-gray-600">Non renseigné</p>
                  )}
                </div>
              )}
            </div>

            {/* Moyens de transport */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Moyens de transport</h2>
              {editMode ? (
                <div className="flex flex-wrap gap-2">
                  {transportOptions.map((t) => {
                    const active = (formData.moyens_transport || []).includes(t);
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => handleArrayToggle('moyens_transport', t)}
                        className={`px-3 py-2 rounded-full text-sm border transition-all ${
                          active
                            ? 'bg-blue-100 text-blue-700 border-blue-300'
                            : 'bg-gray-50 text-gray-700 border-gray-300 hover:shadow-sm'
                        }`}
                        title={active ? 'Retirer' : 'Ajouter'}
                      >
                        {t}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {(formData.moyens_transport || []).map((t, i) => (
                    <span key={`${t}-${i}`} className="px-3 py-1 rounded-full bg-green-100 text-green-800 text-sm border border-green-200">
                      {t}
                    </span>
                  ))}
                  {(Array.isArray(formData.moyens_transport) && formData.moyens_transport.length === 0) && (
                    <p className="text-gray-600">Non renseigné</p>
                  )}
                </div>
              )}
            </div>

            {/* Moyens de paiement */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Moyens de paiement</h2>
              {editMode ? (
                <div className="flex flex-wrap gap-2">
                  {paymentOptions.map((p) => {
                    const active = (formData.moyens_paiement || []).includes(p);
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => handleArrayToggle('moyens_paiement', p)}
                        className={`px-3 py-2 rounded-full text-sm border transition-all ${
                          active
                            ? 'bg-indigo-100 text-indigo-700 border-indigo-300'
                            : 'bg-gray-50 text-gray-700 border-gray-300 hover:shadow-sm'
                        }`}
                        title={active ? 'Retirer' : 'Ajouter'}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {(formData.moyens_paiement || []).map((p, i) => (
                    <span key={`${p}-${i}`} className="px-3 py-1 rounded-full bg-indigo-100 text-indigo-800 text-sm border border-indigo-200">
                      {p}
                    </span>
                  ))}
                  {(Array.isArray(formData.moyens_paiement) && formData.moyens_paiement.length === 0) && (
                    <p className="text-gray-600">Non renseigné</p>
                  )}
                </div>
              )}
            </div>

            {/* Descriptions - Simplified */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <FaInfoCircle className="text-blue-600" />
                Informations sur l'établissement
              </h2>

              <div className="space-y-4">

                {/* Description */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  {editMode ? (
                    <textarea
                      value={formData.description || ''}
                      onChange={(e) => handleInputChange('description', e.target.value)}
                      rows={3}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                      placeholder="Décrivez brièvement votre établissement (objectifs, spécialités, équipe, équipements...)"
                    />
                  ) : (
                    <p className="text-gray-600">{formData.description || 'Non renseigné'}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {(
                      (profile?.profile?.type || profile?.role?.name || (typeof profile?.role === 'string' ? profile.role : '') || '').toLowerCase() === 'clinique'
                    ) ? 'Services de la clinique' : 'Description des services'}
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
                    {getPresentationLabel(profile?.profile?.type || profile?.role?.name || (typeof profile?.role === 'string' ? profile.role : ''))}
                  </label>
                  {editMode ? (
                    <textarea
                      value={formData.presentation || ''}
                      onChange={(e) => handleInputChange('presentation', e.target.value)}
                      rows={3}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                      placeholder={
                        (profile?.profile?.type || profile?.role?.name || (typeof profile?.role === 'string' ? profile.role : '')) === 'clinique'
                          ? "Présentation de la clinique, spécialités, équipements..."
                          : "Présentation de l'établissement, services, atouts..."
                      }
                    />
                  ) : (
                    <p className="text-gray-600">{formData.presentation || formData.description || 'Non renseigné'}</p>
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

            {/* Danger Zone: Permanent Delete */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Zone dangereuse</h2>
              <div className="border border-red-200 bg-red-50 rounded-lg p-4">
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleDeleteAccount}
                    disabled={accountDeleteLoading}
                    className={`px-6 py-3 rounded-xl font-semibold ${accountDeleteLoading ? 'bg-gray-400 text-white cursor-not-allowed' : 'border border-red-600 text-red-700 hover:bg-red-600 hover:text-white'}`}
                  >
                    {accountDeleteLoading ? 'suppression...' : 'supprimer définitivement mon compte'}
                  </button>
                </div>
                <p className="text-xs text-red-600 mt-2">
                  La suppression définitive supprime votre compte utilisateur et toutes les données associées (si aucune contrainte d’archives). Action irréversible.
                </p>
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
                    disabled={togglingVacation}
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
