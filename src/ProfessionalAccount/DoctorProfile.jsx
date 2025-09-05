import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaUser,
  FaEnvelope,
  FaPhone,
  FaMapMarkerAlt,
  FaUserMd,
  FaGraduationCap,
  FaCertificate,
  FaLanguage,
  FaEdit,
  FaSave,
  FaTimes,
  FaCamera,
  FaEye,
  FaEyeSlash,
  FaCalendarAlt,
  FaCheckCircle,
  FaAward,
  FaBriefcase,
  FaSpinner,
  FaArrowLeft,
  FaStethoscope,
  FaClock,
  FaLock,
} from "react-icons/fa";
import { MdLocationOn, MdAccessTime } from "react-icons/md";
import { toast } from "react-toastify";
import { motion } from "framer-motion";
import { Switch } from "@mui/material";
import api from "../api";

const specialtyOptions = [
  "Médecine générale",
  "Pédiatrie", 
  "Gynécologie",
  "Dermatologie",
  "Psychiatrie",
  "Cardiologie",
  "Neurologie",
  "Orthopédie",
  "Autres",
];

const daysOfWeek = [
  { value: "Lundi", label: "Lundi" },
  { value: "Mardi", label: "Mardi" },
  { value: "Mercredi", label: "Mercredi" },
  { value: "Jeudi", label: "Jeudi" },
  { value: "Vendredi", label: "Vendredi" },
  { value: "Samedi", label: "Samedi" },
  { value: "Dimanche", label: "Dimanche" },
];

const transportOptions = [
  "Métro",
  "Bus", 
  "Tramway",
  "Parking disponible",
  "Vélo",
  "À pied"
];

const paymentOptions = [
  "Espèces",
  "Carte bancaire",
  "Chèque",
  "Virement",
  "Assurance maladie"
];


const DoctorProfile = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // Form state
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    password_confirmation: "",
    phone: "",
    specialty: "",
    other_specialty: "",
    experience_years: "",
    horaire_start: "",
    horaire_end: "",
    address: "",
    ville: "",
    presentation: "",
    additional_info: "",
    diplomes: [],
    experiences: [],
    carte_professionnelle: "",
    certifications: [],
    languages: [],
    bio: "",
    disponible: true,
    absence_end_date: "",
    jours_disponibles: [],
    moyens_transport: [],
    moyens_paiement: [],
    informations_pratiques: "",
    contact_urgence: "",
  });

  // Avatar
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarUrl, setAvatarUrl] = useState("");
  
  // Document preview state
  const [showCartePreview, setShowCartePreview] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await api.get("/professional/profile");
        console.log("=== COMPLETE ACCOUNT DATA ===", data);
        console.log("=== USER OBJECT ===", JSON.stringify(data, null, 2));
        setUser(data);

        // Check for professional profile data in different possible locations
        const doctorProfile = data?.medecinProfile || data?.kineProfile || data?.orthophonisteProfile || 
                             data?.psychologueProfile || data?.doctor_profile || data?.medecin_profile || 
                             data?.kine_profile || data?.orthophoniste_profile || data?.psychologue_profile || {};
        
        // Check for organization profile data
        const orgProfile = data?.cliniqueProfile || data?.pharmacieProfile || data?.parapharmacieProfile || 
                          data?.laboAnalyseProfile || data?.centreRadiologieProfile || {};
        
        const generalProfile = data?.profile || {};
        
        console.log("=== PROFESSIONAL PROFILE DATA ===", doctorProfile);
        console.log("=== CLINIC/ORGANIZATION PROFILE DATA ===", orgProfile);
        console.log("=== ALL ORGANIZATION PROFILES ===", {
          cliniqueProfile: data?.cliniqueProfile,
          pharmacieProfile: data?.pharmacieProfile,
          parapharmacieProfile: data?.parapharmacieProfile,
          laboAnalyseProfile: data?.laboAnalyseProfile,
          centreRadiologieProfile: data?.centreRadiologieProfile
        });
        
        
        // Fix specialty if it's an array
        let fixedSpecialty = doctorProfile.specialty;
        if (Array.isArray(doctorProfile.specialty)) {
          fixedSpecialty = doctorProfile.specialty[0] || "";
        }
        
        
        // Parse horaires JSON if it exists
        let horaireStart = "";
        let horaireEnd = "";
        if (doctorProfile.horaires) {
          try {
            const horairesData = JSON.parse(doctorProfile.horaires);
            horaireStart = horairesData.start || "";
            horaireEnd = horairesData.end || "";
          } catch (e) {
            // Could not parse horaires JSON
          }
        }

        // Parse diplomes JSON if it exists
        let diplomesArray = [];
        if (doctorProfile.diplomes) {
          try {
            diplomesArray = typeof doctorProfile.diplomes === 'string' 
              ? JSON.parse(doctorProfile.diplomes) 
              : doctorProfile.diplomes;
          } catch (e) {
            // Could not parse diplomes JSON
          }
        }

        // Parse experiences JSON if it exists
        let experiencesArray = [];
        if (doctorProfile.experiences) {
          try {
            experiencesArray = typeof doctorProfile.experiences === 'string' 
              ? JSON.parse(doctorProfile.experiences) 
              : doctorProfile.experiences;
          } catch (e) {
            // Could not parse experiences JSON
          }
        }

        // Parse working days
        let joursDisponiblesArray = [];
        if (doctorProfile.jours_disponibles) {
          if (typeof doctorProfile.jours_disponibles === 'string') {
            try {
              joursDisponiblesArray = JSON.parse(doctorProfile.jours_disponibles);
            } catch (e) {
              joursDisponiblesArray = [];
            }
          } else if (Array.isArray(doctorProfile.jours_disponibles)) {
            joursDisponiblesArray = doctorProfile.jours_disponibles;
          }
        }

        // Parse transport methods
        let moyensTransportArray = [];
        if (doctorProfile.moyens_transport) {
          if (typeof doctorProfile.moyens_transport === 'string') {
            try {
              moyensTransportArray = JSON.parse(doctorProfile.moyens_transport);
            } catch (e) {
              moyensTransportArray = [];
            }
          } else if (Array.isArray(doctorProfile.moyens_transport)) {
            moyensTransportArray = doctorProfile.moyens_transport;
          }
        }

        // Parse payment methods
        let moyensPaiementArray = [];
        if (doctorProfile.moyens_paiement) {
          if (typeof doctorProfile.moyens_paiement === 'string') {
            try {
              moyensPaiementArray = JSON.parse(doctorProfile.moyens_paiement);
            } catch (e) {
              moyensPaiementArray = [];
            }
          } else if (Array.isArray(doctorProfile.moyens_paiement)) {
            moyensPaiementArray = doctorProfile.moyens_paiement;
          }
        }

        setForm({
          name: data?.name || "",
          email: data?.email || "",
          password: "",
          password_confirmation: "",
          phone: data?.phone || "",
          specialty: Array.isArray(doctorProfile.specialty) 
            ? doctorProfile.specialty[0] || "" 
            : doctorProfile.specialty || "",
          other_specialty: doctorProfile.other_specialty || "",
          experience_years: doctorProfile.experience_years || "",
          address: doctorProfile.adresse || orgProfile.adresse || "",
          ville: doctorProfile.ville || orgProfile.ville || "",
          presentation: doctorProfile.presentation || orgProfile.org_presentation || "",
          additional_info: doctorProfile.additional_info || orgProfile.additional_info || "",
          horaire_start: doctorProfile.horaire_start || orgProfile.horaire_start || horaireStart,
          horaire_end: doctorProfile.horaire_end || orgProfile.horaire_end || horaireEnd,
          diplomes: diplomesArray,
          experiences: experiencesArray,
          carte_professionnelle: doctorProfile.carte_professionnelle || "",
          certifications: doctorProfile.certifications || [],
          languages: doctorProfile.languages || [],
          bio: doctorProfile.bio || "",
          disponible: doctorProfile.disponible ?? orgProfile.disponible ?? true,
          absence_end_date: doctorProfile.absence_end_date || "",
          jours_disponibles: joursDisponiblesArray,
          moyens_transport: moyensTransportArray,
          moyens_paiement: moyensPaiementArray,
          informations_pratiques: doctorProfile.informations_pratiques || orgProfile.informations_pratiques || "",
          contact_urgence: doctorProfile.contact_urgence || orgProfile.contact_urgence || "",
          services_description: orgProfile.services_description || "",
          org_presentation: orgProfile.org_presentation || "",
        });
        setAvatarUrl(doctorProfile.profile_image || generalProfile.profile_image || "");
      } catch (e) {
        setUser(null);
        toast.error("Impossible de charger le profil.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const onPickImage = () => fileInputRef.current?.click();

  const onFileChange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!/^image\//.test(f.type)) {
      toast.error("Veuillez sélectionner une image.");
      return;
    }
    if (f.size > 3 * 1024 * 1024) {
      toast.error("Image trop volumineuse (max 3 Mo).");
      return;
    }
    setAvatarFile(f);
    setAvatarUrl(URL.createObjectURL(f));
  };

  const resetForm = () => {
    if (!user) return;
    const doctorProfile = user?.medecinProfile || user?.kineProfile || user?.orthophonisteProfile || 
                         user?.psychologueProfile || user?.doctor_profile || user?.medecin_profile || 
                         user?.kine_profile || user?.orthophoniste_profile || user?.psychologue_profile || {};
    const generalProfile = user?.profile || {};
    
    // Fix specialty if it's an array
    let fixedSpecialty = doctorProfile.specialty;
    if (Array.isArray(doctorProfile.specialty)) {
      fixedSpecialty = doctorProfile.specialty[0] || "";
    }
    
    // Parse horaires JSON if it exists
    let horaireStart = "";
    let horaireEnd = "";
    if (doctorProfile.horaires) {
      try {
        const horairesData = JSON.parse(doctorProfile.horaires);
        horaireStart = horairesData.start || "";
        horaireEnd = horairesData.end || "";
      } catch (e) {
        console.error("Error parsing horaires:", e);
      }
    }
    
    // Parse diplomes if it's a string
    let diplomesArray = [];
    if (doctorProfile.diplomes) {
      if (typeof doctorProfile.diplomes === 'string') {
        try {
          diplomesArray = JSON.parse(doctorProfile.diplomes);
        } catch (e) {
          diplomesArray = [doctorProfile.diplomes];
        }
      } else if (Array.isArray(doctorProfile.diplomes)) {
        diplomesArray = doctorProfile.diplomes;
      }
    }
    
    // Parse experiences if it's a string
    let experiencesArray = [];
    if (doctorProfile.experiences) {
      if (typeof doctorProfile.experiences === 'string') {
        try {
          experiencesArray = JSON.parse(doctorProfile.experiences);
        } catch (e) {
          experiencesArray = [doctorProfile.experiences];
        }
      } else if (Array.isArray(doctorProfile.experiences)) {
        experiencesArray = doctorProfile.experiences;
      }
    }

    // Parse working days
    let joursDisponiblesArray = [];
    if (doctorProfile.jours_disponibles) {
      if (typeof doctorProfile.jours_disponibles === 'string') {
        try {
          joursDisponiblesArray = JSON.parse(doctorProfile.jours_disponibles);
        } catch (e) {
          joursDisponiblesArray = [];
        }
      } else if (Array.isArray(doctorProfile.jours_disponibles)) {
        joursDisponiblesArray = doctorProfile.jours_disponibles;
      }
    }

    // Parse transport methods
    let moyensTransportArray = [];
    if (doctorProfile.moyens_transport) {
      if (typeof doctorProfile.moyens_transport === 'string') {
        try {
          moyensTransportArray = JSON.parse(doctorProfile.moyens_transport);
        } catch (e) {
          moyensTransportArray = [];
        }
      } else if (Array.isArray(doctorProfile.moyens_transport)) {
        moyensTransportArray = doctorProfile.moyens_transport;
      }
    }

    // Parse payment methods
    let moyensPaiementArray = [];
    if (doctorProfile.moyens_paiement) {
      if (typeof doctorProfile.moyens_paiement === 'string') {
        try {
          moyensPaiementArray = JSON.parse(doctorProfile.moyens_paiement);
        } catch (e) {
          moyensPaiementArray = [];
        }
      } else if (Array.isArray(doctorProfile.moyens_paiement)) {
        moyensPaiementArray = doctorProfile.moyens_paiement;
      }
    }
    
    // Check for organization profile data in resetForm too
    const orgProfile = user?.cliniqueProfile || user?.pharmacieProfile || user?.parapharmacieProfile || 
                      user?.laboAnalyseProfile || user?.centreRadiologieProfile || {};
    
    setForm({
      name: user?.name || "",
      email: user?.email || "",
      password: "",
      password_confirmation: "",
      phone: user?.phone || "",
      specialty: Array.isArray(doctorProfile.specialty) 
        ? doctorProfile.specialty[0] || "" 
        : doctorProfile.specialty || "",
      other_specialty: doctorProfile.other_specialty || "",
      experience_years: doctorProfile.experience_years || "",
      address: doctorProfile.adresse || orgProfile.adresse || "",
      ville: doctorProfile.ville || orgProfile.ville || "",
      presentation: doctorProfile.presentation || orgProfile.org_presentation || "",
      additional_info: doctorProfile.additional_info || orgProfile.additional_info || "",
      horaire_start: doctorProfile.horaire_start || orgProfile.horaire_start || horaireStart,
      horaire_end: doctorProfile.horaire_end || orgProfile.horaire_end || horaireEnd,
      diplomes: diplomesArray,
      experiences: experiencesArray,
      carte_professionnelle: doctorProfile.carte_professionnelle || "",
      certifications: doctorProfile.certifications || [],
      languages: doctorProfile.languages || [],
      bio: doctorProfile.bio || "",
      disponible: doctorProfile.disponible ?? orgProfile.disponible ?? true,
      absence_end_date: doctorProfile.absence_end_date || "",
      jours_disponibles: joursDisponiblesArray,
      moyens_transport: moyensTransportArray,
      moyens_paiement: moyensPaiementArray,
      informations_pratiques: doctorProfile.informations_pratiques || orgProfile.informations_pratiques || "",
      contact_urgence: doctorProfile.contact_urgence || orgProfile.contact_urgence || "",
      services_description: orgProfile.services_description || "",
      org_presentation: orgProfile.org_presentation || "",
    });
    setAvatarUrl(doctorProfile.profile_image || generalProfile.profile_image || "");
  };

  const onChange = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // Helper function to handle working days selection
  const handleWorkingDayToggle = (day) => {
    const currentDays = form.jours_disponibles || [];
    const isSelected = currentDays.includes(day);
    
    if (isSelected) {
      onChange("jours_disponibles", currentDays.filter(d => d !== day));
    } else {
      onChange("jours_disponibles", [...currentDays, day]);
    }
  };

  // Helper function to handle transport methods
  const handleTransportToggle = (transport) => {
    const currentTransports = form.moyens_transport || [];
    const isSelected = currentTransports.includes(transport);
    
    if (isSelected) {
      onChange("moyens_transport", currentTransports.filter(t => t !== transport));
    } else {
      onChange("moyens_transport", [...currentTransports, transport]);
    }
  };

  // Helper function to handle payment methods
  const handlePaymentToggle = (payment) => {
    const currentPayments = form.moyens_paiement || [];
    const isSelected = currentPayments.includes(payment);
    
    if (isSelected) {
      onChange("moyens_paiement", currentPayments.filter(p => p !== payment));
    } else {
      onChange("moyens_paiement", [...currentPayments, payment]);
    }
  };

  // Handle vacation mode toggle
  const handleVacationModeToggle = async (enabled) => {
    try {
      const response = await api.post("/professional/profile/toggle-vacation-mode", {
        vacation_mode: enabled,
        vacation_auto_reactivate_date: enabled ? form.absence_end_date : null
      });
      
      if (enabled) {
        toast.success("Mode vacances activé. Votre profil est maintenant masqué des résultats de recherche.");
      } else {
        onChange("absence_end_date", "");
        toast.success("Mode vacances désactivé. Votre profil est maintenant visible dans les résultats de recherche.");
      }
      onChange("disponible", !enabled);
    } catch (error) {
      console.error("Vacation mode toggle error:", error);
      toast.error("Erreur lors de la modification du mode vacances");
    }
  };

  const save = async () => {
    if (!form.name?.trim()) {
      toast.error("Le nom est requis.");
      return;
    }
    if (form.password || form.password_confirmation) {
      if (form.password !== form.password_confirmation) {
        toast.error("Les mots de passe ne correspondent pas.");
        return;
      }
      if (form.password.length < 8) {
        toast.error("Le mot de passe doit contenir au moins 8 caractères.");
        return;
      }
    }

    setSaving(true);
    try {
      // 1) Upload avatar if changed
      if (avatarFile) {
        const fd = new FormData();
        fd.append("image", avatarFile);
        await api.post("/professional/profile/update-image", fd, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }

      // 2) Update profile
      const payload = {
        name: form.name?.trim(),
        email: form.email?.trim(),
        phone: form.phone?.trim() || null,
        specialty: form.specialty,
        other_specialty: form.specialty === "Autres" ? form.other_specialty : "",
        experience_years: form.experience_years,
        horaire_start: form.horaire_start,
        horaire_end: form.horaire_end,
        address: form.address,
        ville: form.ville,
        presentation: form.presentation,
        additional_info: form.additional_info,
        disponible: form.disponible,
        absence_end_date: form.absence_end_date || null,
        jours_disponibles: JSON.stringify(form.jours_disponibles || []),
        moyens_transport: JSON.stringify(form.moyens_transport || []),
        moyens_paiement: JSON.stringify(form.moyens_paiement || []),
        informations_pratiques: form.informations_pratiques,
        contact_urgence: form.contact_urgence,
      };

      if (form.password) {
        payload.password = form.password;
        payload.password_confirmation = form.password_confirmation;
      }

      await api.post("/professional/profile/update", payload);

      const { data } = await api.get("/professional/profile");
      setUser(data);
      setAvatarUrl(data?.profile?.profile_image || "");
      toast.success("Profil mis à jour avec succès.");
      navigate("/doc");
    } catch (e) {
      toast.error("Échec de la mise à jour du profil.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <FaSpinner className="animate-spin text-blue-600 w-8 h-8" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-red-600 font-bold text-lg">Profil non trouvé.</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50">
      <div className="max-w-6xl mx-auto p-4 md:p-6">
        <motion.button
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          onClick={() => navigate(-1)}
          className="mb-6 flex items-center text-gray-600 hover:text-blue-600 transition-colors bg-white px-4 py-2 rounded-full shadow-sm hover:shadow-md"
        >
          <FaArrowLeft className="mr-2" />
          Retour
        </motion.button>

        {/* Profile Card - Full Width */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-center">
              {/* Avatar Section */}
              <div className="text-center">
                <div className="relative inline-block">
                  <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-500 to-green-500 p-1 shadow-lg">
                    <div
                      className="w-full h-full rounded-full bg-gray-100 flex items-center justify-center overflow-hidden"
                      style={{
                        backgroundImage: avatarUrl ? `url(${avatarUrl})` : "none",
                        backgroundSize: "cover",
                        backgroundPosition: "center",
                      }}
                    >
                      {!avatarUrl && (
                        <FaUserMd className="text-2xl text-gray-400" />
                      )}
                    </div>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={onPickImage}
                    className="absolute bottom-0 right-0 bg-blue-600 text-white p-2 rounded-full shadow-lg hover:bg-blue-700 transition text-xs"
                    title="Changer de photo"
                  >
                    <FaCamera />
                  </motion.button>
                  <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    accept="image/*"
                    onChange={onFileChange}
                  />
                </div>
                
                <h2 className="text-xl font-bold text-gray-800 mt-2">
                  Dr. {form.name || "Nom non renseigné"}
                </h2>
                <p className="text-blue-600 font-medium text-sm">
                  {Array.isArray(form.specialty) 
                    ? (form.specialty[0] || "Spécialité non renseignée")
                    : (form.specialty || "Spécialité non renseignée")}
                </p>
              </div>

              {/* Contact Info */}
              <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center text-gray-600">
                  <FaEnvelope className="mr-2 text-blue-500" />
                  <span className="text-sm">{form.email || "Email non renseigné"}</span>
                </div>
                <div className="flex items-center text-gray-600">
                  <FaPhone className="mr-2 text-green-500" />
                  <span className="text-sm">{form.phone || "Téléphone non renseigné"}</span>
                </div>
                <div className="flex items-center text-gray-600">
                  <FaMapMarkerAlt className="mr-2 text-red-500" />
                  <span className="text-sm">{form.address || "Adresse non renseignée"}</span>
                </div>
                <div className="flex items-center text-gray-600">
                  <FaClock className="mr-2 text-purple-500" />
                  <span className="text-sm">
                    {form.horaire_start && form.horaire_end 
                      ? `${form.horaire_start} - ${form.horaire_end}`
                      : "Horaires non renseignés"
                    }
                  </span>
                </div>
              </div>

              {/* Quick Stats */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-blue-50 rounded-lg p-3 text-center">
                  <FaBriefcase className="text-blue-600 mx-auto mb-1" />
                  <p className="text-xs text-gray-600">Expérience</p>
                  <p className="font-bold text-blue-600 text-sm">
                    {form.experience_years || "0"} ans
                  </p>
                </div>
                <div className="bg-green-50 rounded-lg p-3 text-center">
                  <FaStethoscope className="text-green-600 mx-auto mb-1" />
                  <p className="text-xs text-gray-600">Statut</p>
                  <p className="font-bold text-green-600 text-sm">Actif</p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 gap-6">
          {/* Main Content */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="space-y-6"
          >
            {/* Header with Edit Toggle */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold text-gray-800 flex items-center">
                  <FaUserMd className="text-blue-600 mr-3" />
                  Mon Profil Professionnel
                </h1>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setIsEditing(!isEditing)}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    isEditing
                      ? "bg-red-100 text-red-600 hover:bg-red-200"
                      : "bg-blue-100 text-blue-600 hover:bg-blue-200"
                  }`}
                >
                  {isEditing ? (
                    <>
                      <FaTimes className="mr-2 inline" />
                      Annuler
                    </>
                  ) : (
                    <>
                      <FaEdit className="mr-2 inline" />
                      Modifier
                    </>
                  )}
                </motion.button>
              </div>

              {/* Personal Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                    <FaUser className="mr-2 text-blue-500" />
                    Nom complet
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => onChange("name", e.target.value)}
                    disabled={!isEditing}
                    className={`w-full px-4 py-3 rounded-xl border transition-all ${
                      isEditing
                        ? "border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        : "border-gray-200 bg-gray-50"
                    }`}
                    placeholder="Votre nom complet"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                    <FaEnvelope className="mr-2 text-blue-500" />
                    Email
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => onChange("email", e.target.value)}
                    disabled={!isEditing}
                    className={`w-full px-4 py-3 rounded-xl border transition-all ${
                      isEditing
                        ? "border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        : "border-gray-200 bg-gray-50"
                    }`}
                    placeholder="Votre email"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                    <FaPhone className="mr-2 text-green-500" />
                    Téléphone
                  </label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => onChange("phone", e.target.value)}
                    disabled={!isEditing}
                    className={`w-full px-4 py-3 rounded-xl border transition-all ${
                      isEditing
                        ? "border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        : "border-gray-200 bg-gray-50"
                    }`}
                    placeholder="Votre numéro"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                    <MdLocationOn className="mr-2 text-red-500" />
                    Adresse
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={form.address}
                      onChange={(e) => onChange("address", e.target.value)}
                      disabled={!isEditing}
                      className={`w-full px-4 py-3 pr-12 rounded-xl border transition-all ${
                        isEditing
                          ? "border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          : "border-gray-200 bg-gray-50"
                      }`}
                      placeholder="Cliquez sur l'icône pour détecter votre adresse"
                    />
                    {isEditing && (
                      <button
                        type="button"
                        onClick={() => {
                          if (navigator.geolocation) {
                            navigator.geolocation.getCurrentPosition(
                              (position) => {
                                const { latitude, longitude } = position.coords;
                                fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`)
                                  .then(response => response.json())
                                  .then(data => {
                                    if (data.display_name) {
                                      onChange("address", data.display_name);
                                      toast.success("Adresse détectée automatiquement!");
                                    }
                                  })
                                  .catch(() => {
                                    const location = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
                                    onChange("address", location);
                                    toast.success("Coordonnées GPS obtenues!");
                                  });
                              },
                              (error) => {
                                toast.error("Impossible d'obtenir votre localisation. Veuillez saisir manuellement.");
                                console.error("Geolocation error:", error);
                              }
                            );
                          } else {
                            toast.error("La géolocalisation n'est pas supportée par votre navigateur.");
                          }
                        }}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-red-500 hover:text-red-700 transition-colors p-1 rounded-full hover:bg-red-50"
                        title="Détecter ma position actuelle"
                      >
                        <MdLocationOn className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                    <MdLocationOn className="mr-2 text-blue-500" />
                    Ville
                  </label>
                  <input
                    type="text"
                    value={form.ville}
                    onChange={(e) => onChange("ville", e.target.value)}
                    disabled={!isEditing}
                    className={`w-full px-4 py-3 rounded-xl border transition-all ${
                      isEditing
                        ? "border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        : "border-gray-200 bg-gray-50"
                    }`}
                    placeholder="Votre ville"
                  />
                </div>
              </div>

              {/* Password Section */}
              {isEditing && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8 p-4 bg-gray-50 rounded-xl">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                      <FaLock className="mr-2 text-purple-500" />
                      Nouveau mot de passe (optionnel)
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        value={form.password}
                        onChange={(e) => onChange("password", e.target.value)}
                        className="w-full px-4 py-3 pr-12 rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="••••••••"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showPassword ? <FaEyeSlash /> : <FaEye />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                      <FaLock className="mr-2 text-purple-500" />
                      Confirmer mot de passe
                    </label>
                    <input
                      type={showPassword ? "text" : "password"}
                      value={form.password_confirmation}
                      onChange={(e) => onChange("password_confirmation", e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="••••••••"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Professional Information */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
                <FaStethoscope className="text-green-600 mr-3" />
                Informations Professionnelles
              </h2>
              

              {/* Empty profile message */}
              {!form.specialty && !form.experience_years && !form.address && (
                <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-center">
                    <FaStethoscope className="text-blue-600 mr-3" />
                    <div>
                      <h3 className="font-semibold text-blue-800">Complétez votre profil professionnel</h3>
                      <p className="text-blue-600 text-sm mt-1">
                        Cliquez sur "Modifier" pour ajouter vos informations professionnelles (spécialité, expérience, adresse, etc.)
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Presentation Section */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                  <FaUser className="mr-2 text-purple-500" />
                  Présentation
                </label>
                <textarea
                  value={form.presentation}
                  onChange={(e) => onChange("presentation", e.target.value)}
                  disabled={!isEditing}
                  rows={4}
                  className={`w-full px-4 py-3 rounded-xl border transition-all resize-none ${
                    isEditing
                      ? "border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      : "border-gray-200 bg-gray-50"
                  }`}
                  placeholder="Décrivez votre approche médicale, vos domaines d'expertise, votre parcours..."
                />
              </div>

              {/* Additional Info Section */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                  <FaCertificate className="mr-2 text-orange-500" />
                  Informations complémentaires
                </label>
                <textarea
                  value={form.additional_info}
                  onChange={(e) => onChange("additional_info", e.target.value)}
                  disabled={!isEditing}
                  rows={3}
                  className={`w-full px-4 py-3 rounded-xl border transition-all resize-none ${
                    isEditing
                      ? "border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      : "border-gray-200 bg-gray-50"
                  }`}
                  placeholder="Certifications, formations spécialisées, distinctions, informations pratiques..."
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                    <FaAward className="mr-2 text-yellow-500" />
                    Spécialité
                  </label>
                  {isEditing ? (
                    <select
                      value={Array.isArray(form.specialty) ? form.specialty[0] || "" : form.specialty || ""}
                      onChange={(e) => onChange("specialty", e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Choisissez une spécialité</option>
                      {specialtyOptions.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50">
                      {Array.isArray(form.specialty) 
                        ? (form.specialty[0] || "Spécialité non renseignée")
                        : (form.specialty || "Spécialité non renseignée")}
                    </div>
                  )}
                  {form.specialty === "Autres" && isEditing && (
                    <input
                      type="text"
                      value={form.other_specialty}
                      onChange={(e) => onChange("other_specialty", e.target.value)}
                      className="mt-2 w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-500"
                      placeholder="Précisez votre spécialité"
                    />
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                    <FaCalendarAlt className="mr-2 text-blue-500" />
                    Années d'expérience
                  </label>
                  <input
                    type="number"
                    value={form.experience_years}
                    onChange={(e) => onChange("experience_years", e.target.value)}
                    disabled={!isEditing}
                    className={`w-full px-4 py-3 rounded-xl border transition-all ${
                      isEditing
                        ? "border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        : "border-gray-200 bg-gray-50"
                    }`}
                    placeholder="Ex: 10"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                    <MdAccessTime className="mr-2 text-purple-500" />
                    Horaires de consultation
                  </label>
                  <div className="flex gap-4">
                    <div className="flex-1">
                      <label className="block text-xs text-gray-500 mb-1">Début</label>
                      <input
                        type="time"
                        value={form.horaire_start}
                        onChange={(e) => onChange("horaire_start", e.target.value)}
                        disabled={!isEditing}
                        className={`w-full px-4 py-3 rounded-xl border transition-all ${
                          isEditing
                            ? "border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            : "border-gray-200 bg-gray-50"
                        }`}
                      />
                    </div>
                    <div className="flex-1">
                      <label className="block text-xs text-gray-500 mb-1">Fin</label>
                      <input
                        type="time"
                        value={form.horaire_end}
                        onChange={(e) => onChange("horaire_end", e.target.value)}
                        disabled={!isEditing}
                        className={`w-full px-4 py-3 rounded-xl border transition-all ${
                          isEditing
                            ? "border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            : "border-gray-200 bg-gray-50"
                        }`}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Documents Section */}
              <div className="mt-8">
                <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
                  <FaGraduationCap className="text-blue-600 mr-3" />
                  Documents et Certifications
                </h3>

                {/* Diplomes */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                    <FaGraduationCap className="mr-2 text-blue-500" />
                    Diplômes
                  </label>
                  {form.diplomes && form.diplomes.length > 0 ? (
                    <div className="space-y-2">
                      {form.diplomes.map((diplome, index) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border border-blue-200">
                          <div className="text-blue-800 font-medium">
                            {typeof diplome === 'object' ? (
                              <div>
                                <div className="font-semibold">{diplome.nom || 'Diplôme'}</div>
                                <div className="text-sm text-blue-600">
                                  {diplome.universite} {diplome.annee && `(${diplome.annee})`}
                                </div>
                              </div>
                            ) : (
                              diplome
                            )}
                          </div>
                          {isEditing && (
                            <button
                              onClick={() => {
                                const newDiplomes = form.diplomes.filter((_, i) => i !== index);
                                onChange("diplomes", newDiplomes);
                              }}
                              className="text-red-500 hover:text-red-700 p-1"
                            >
                              <FaTimes />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300 text-center text-gray-500">
                      Aucun diplôme renseigné
                    </div>
                  )}
                </div>

                {/* Experiences */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                    <FaBriefcase className="mr-2 text-green-500" />
                    Expériences professionnelles
                  </label>
                  {form.experiences && form.experiences.length > 0 ? (
                    <div className="space-y-2">
                      {form.experiences.map((experience, index) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-200">
                          <div className="text-green-800 font-medium">
                            {typeof experience === 'object' ? (
                              <div>
                                <div className="font-semibold">{experience.poste || 'Expérience professionnelle'}</div>
                                <div className="text-sm text-green-600">
                                  {experience.etablissement} {experience.ville && `- ${experience.ville}`}
                                </div>
                                {experience.periode && (
                                  <div className="text-xs text-green-500">{experience.periode}</div>
                                )}
                                {experience.description && (
                                  <div className="text-sm text-gray-700 mt-1">{experience.description}</div>
                                )}
                              </div>
                            ) : (
                              experience
                            )}
                          </div>
                          {isEditing && (
                            <button
                              onClick={() => {
                                const newExperiences = form.experiences.filter((_, i) => i !== index);
                                onChange("experiences", newExperiences);
                              }}
                              className="text-red-500 hover:text-red-700 p-1"
                            >
                              <FaTimes />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300 text-center text-gray-500">
                      Aucune expérience renseignée
                    </div>
                  )}
                </div>

                {/* Carte Professionnelle - Read Only */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                    <FaLock className="mr-2 text-gray-500" />
                    Carte professionnelle (lecture seule)
                  </label>
                  {form.carte_professionnelle ? (
                    <div className="p-4 bg-gray-100 rounded-lg border border-gray-300">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-700">Document téléchargé</span>
                        <button
                          onClick={() => setShowCartePreview(!showCartePreview)}
                          className="text-blue-600 hover:text-blue-800 flex items-center gap-2"
                        >
                          <FaEye />
                          {showCartePreview ? 'Masquer' : 'Voir'}
                        </button>
                      </div>
                      
                      {/* Inline Preview */}
                      {showCartePreview && (
                        <div className="mt-4 p-4 bg-white rounded-lg border border-gray-200">
                          <div className="text-center">
                            {form.carte_professionnelle.toLowerCase().includes('.pdf') ? (
                              <div className="space-y-4">
                                <div className="text-gray-600 mb-2">Aperçu PDF</div>
                                <iframe
                                  src={`http://localhost:8000/storage/${form.carte_professionnelle.replace('public/', '')}`}
                                  className="w-full h-96 border border-gray-300 rounded"
                                  title="Carte Professionnelle"
                                  onError={(e) => {
                                    e.target.style.display = 'none';
                                    e.target.nextSibling.style.display = 'block';
                                  }}
                                />
                                <div style={{display: 'none'}} className="text-red-500 p-4">
                                  Impossible de charger l'aperçu PDF. 
                                  <a
                                    href={`http://localhost:8000/storage/${form.carte_professionnelle.replace('public/', '')}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="ml-2 text-blue-600 hover:text-blue-800 underline"
                                  >
                                    Ouvrir directement
                                  </a>
                                </div>
                                <a
                                  href={`http://localhost:8000/storage/${form.carte_professionnelle.replace('public/', '')}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800"
                                >
                                  <FaEye />
                                  Ouvrir en plein écran
                                </a>
                              </div>
                            ) : (
                              <div>
                                <img
                                  src={`http://localhost:8000/storage/${form.carte_professionnelle.replace('public/', '')}`}
                                  alt="Carte Professionnelle"
                                  className="max-w-full h-auto rounded-lg shadow-sm mx-auto"
                                  onError={(e) => {
                                    e.target.style.display = 'none';
                                    e.target.nextSibling.style.display = 'block';
                                  }}
                                />
                                <div style={{display: 'none'}} className="text-red-500 p-4">
                                  Impossible de charger l'image. 
                                  <a
                                    href={`http://localhost:8000/storage/${form.carte_professionnelle.replace('public/', '')}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="ml-2 text-blue-600 hover:text-blue-800 underline"
                                  >
                                    Ouvrir directement
                                  </a>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-4 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300 text-center text-gray-500">
                      Aucune carte professionnelle téléchargée
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Vacation Mode Section */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
                <FaCalendarAlt className="text-orange-600 mr-3" />
                Mode Vacances
              </h2>
              
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 mb-6">
                <div className="flex items-start">
                  <FaCalendarAlt className="text-orange-600 mr-3 mt-1" />
                  <div>
                    <h3 className="font-semibold text-orange-800">À propos du mode vacances</h3>
                    <p className="text-orange-700 text-sm mt-1">
                      Le mode vacances masque votre profil des résultats de recherche dans /recherche. Vous pouvez programmer une réactivation automatique à une date spécifique.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                {/* Vacation Mode Toggle */}
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center">
                    <div className="mr-4">
                      <h3 className="font-semibold text-gray-800">Mode Vacances</h3>
                      <p className="text-sm text-gray-600">
                        {!form.disponible 
                          ? "Votre profil est masqué des résultats de recherche" 
                          : "Votre profil est visible dans les résultats de recherche"
                        }
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={!form.disponible}
                    onChange={(e) => handleVacationModeToggle(e.target.checked)}
                    slotProps={{ input: { 'aria-label': 'controlled' } }}
                    sx={{
                      '& .MuiSwitch-switchBase.Mui-checked': {
                        color: '#22c55e',
                      },
                      '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {
                        backgroundColor: '#22c55e',
                      },
                      '& .MuiSwitch-switchBase': {
                        color: '#ef4444',
                      },
                      '& .MuiSwitch-track': {
                        backgroundColor: '#ef4444',
                      },
                    }}
                  />
                </div>

                {/* Auto-reactivation Date */}
                {!form.disponible && (
                  <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                      <FaCalendarAlt className="mr-2 text-blue-500" />
                      Réactivation automatique (optionnel)
                    </label>
                    <input
                      type="datetime-local"
                      value={form.absence_end_date}
                      onChange={(e) => onChange("absence_end_date", e.target.value)}
                      disabled={!isEditing}
                      min={new Date().toISOString().slice(0, 16)}
                      className={`w-full px-4 py-3 rounded-xl border transition-all ${
                        isEditing
                          ? "border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          : "border-gray-200 bg-gray-50"
                      }`}
                    />
                    <p className="text-xs text-gray-500 mt-2">
                      Si vous définissez une date, votre profil sera automatiquement rendu visible dans les résultats de recherche à ce moment-là.
                    </p>
                  </div>
                )}

                {/* Current Status */}
                <div className="flex items-center justify-center p-4 rounded-lg border-2 border-dashed border-gray-200">
                  <div className="text-center">
                    <div className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-medium ${
                      !form.disponible 
                        ? 'bg-orange-100 text-orange-800' 
                        : 'bg-green-100 text-green-800'
                    }`}>
                      <div className={`w-2 h-2 rounded-full mr-2 ${
                        !form.disponible ? 'bg-orange-400' : 'bg-green-400'
                      }`}></div>
                      {!form.disponible ? 'En vacances' : 'Disponible'}
                    </div>
                    {!form.disponible && form.absence_end_date && (
                      <p className="text-xs text-gray-500 mt-2">
                        Réactivation prévue le {new Date(form.absence_end_date).toLocaleString('fr-FR')}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Save Actions */}
            {isEditing && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-2xl shadow-lg p-6"
              >
                <div className="flex justify-end gap-4">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      resetForm();
                      setIsEditing(false);
                    }}
                    className="px-6 py-3 rounded-xl bg-gray-200 text-gray-700 font-semibold hover:bg-gray-300 transition-colors"
                  >
                    Annuler
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={save}
                    disabled={saving}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-green-600 text-white font-semibold flex items-center gap-2 hover:from-blue-700 hover:to-green-700 transition-all shadow-lg disabled:opacity-50"
                  >
                    {saving ? (
                      <FaSpinner className="animate-spin" />
                    ) : (
                      <FaCheckCircle />
                    )}
                    {saving ? "Enregistrement..." : "Sauvegarder"}
                  </motion.button>
                </div>
              </motion.div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default DoctorProfile;
