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
    diplomas: [],
    certifications: [],
    languages: [],
    bio: "",
    vacation_mode: false,
    vacation_auto_reactivate_date: "",
  });

  // Avatar
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarUrl, setAvatarUrl] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await api.get("/user/profile");
        setUser(data);

        // Check for doctor profile data in different possible locations
        const doctorProfile = data?.medecinProfile || data?.doctor_profile || data?.medecin_profile || {};
        const generalProfile = data?.profile || {};
        
        // Backend data should now include medecinProfile
        console.log("Backend data:", data);
        console.log("Doctor profile:", doctorProfile);
        console.log("Raw medecinProfile:", data?.medecinProfile);
        console.log("User role_id:", data?.role_id);
        
        // Parse horaires JSON if it exists
        let horaireStart = "";
        let horaireEnd = "";
        if (doctorProfile.horaires) {
          try {
            const horairesData = JSON.parse(doctorProfile.horaires);
            horaireStart = horairesData.start || "";
            horaireEnd = horairesData.end || "";
          } catch (e) {
            console.log("Could not parse horaires JSON:", doctorProfile.horaires);
          }
        }

        // Parse diplomas JSON if it exists
        let diplomasArray = [];
        if (doctorProfile.diplomas) {
          try {
            diplomasArray = JSON.parse(doctorProfile.diplomas);
          } catch (e) {
            console.log("Could not parse diplomas JSON:", doctorProfile.diplomas);
          }
        }

        setForm({
          name: data?.name || "",
          email: data?.email || "",
          password: "",
          password_confirmation: "",
          phone: data?.phone || "",
          specialty: doctorProfile.specialty || "",
          other_specialty: doctorProfile.other_specialty || "",
          experience_years: doctorProfile.experience_years || "",
          address: doctorProfile.adresse || "",
          horaire_start: horaireStart,
          horaire_end: horaireEnd,
          diplomas: diplomasArray,
          certifications: doctorProfile.certifications || [],
          languages: doctorProfile.languages || [],
          bio: doctorProfile.bio || "",
          vacation_mode: doctorProfile.vacation_mode || false,
          vacation_auto_reactivate_date: doctorProfile.vacation_auto_reactivate_date || "",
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
    const doctorProfile = user?.medecinProfile || user?.doctor_profile || user?.medecin_profile || {};
    const generalProfile = user?.profile || {};
    
    // Parse horaires JSON if it exists
    let horaireStart = "";
    let horaireEnd = "";
    if (doctorProfile.horaires) {
      try {
        const horairesData = JSON.parse(doctorProfile.horaires);
        horaireStart = horairesData.start || "";
        horaireEnd = horairesData.end || "";
      } catch (e) {
        console.log("Could not parse horaires JSON:", doctorProfile.horaires);
      }
    }

    // Parse diplomas JSON if it exists
    let diplomasArray = [];
    if (doctorProfile.diplomas) {
      try {
        diplomasArray = JSON.parse(doctorProfile.diplomas);
      } catch (e) {
        console.log("Could not parse diplomas JSON:", doctorProfile.diplomas);
      }
    }
    
    setForm({
      name: user?.name || "",
      email: user?.email || "",
      password: "",
      password_confirmation: "",
      phone: user?.phone || "",
      specialty: doctorProfile.specialty || "",
      other_specialty: doctorProfile.other_specialty || "",
      experience_years: doctorProfile.experience_years || "",
      address: doctorProfile.adresse || "",
      horaire_start: horaireStart,
      horaire_end: horaireEnd,
      diplomas: diplomasArray,
      certifications: doctorProfile.certifications || [],
      languages: doctorProfile.languages || [],
      bio: doctorProfile.bio || "",
      vacation_mode: doctorProfile.vacation_mode || false,
      vacation_auto_reactivate_date: doctorProfile.vacation_auto_reactivate_date || "",
    });
    setAvatarUrl(doctorProfile.profile_image || generalProfile.profile_image || "");
  };

  const onChange = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // Handle vacation mode toggle
  const handleVacationModeToggle = async (enabled) => {
    try {
      if (enabled) {
        // When enabling vacation mode, deactivate all announcements
        await api.post("/doctor/annonces/deactivate-all");
        toast.success("Mode vacances activé. Toutes vos annonces ont été désactivées.");
      } else {
        // When disabling vacation mode, clear auto-reactivate date
        onChange("vacation_auto_reactivate_date", "");
        toast.success("Mode vacances désactivé.");
      }
      onChange("vacation_mode", enabled);
    } catch (error) {
      console.error("Error toggling vacation mode:", error);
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
        fd.append("avatar", avatarFile);
        await api.post("/user/profile/update-avatar", fd, {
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
        vacation_mode: form.vacation_mode,
        vacation_auto_reactivate_date: form.vacation_auto_reactivate_date || null,
      };

      if (form.password) {
        payload.password = form.password;
        payload.password_confirmation = form.password_confirmation;
      }

      await api.post("/user/profile/update", payload);

      const { data } = await api.get("/user/profile");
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
      <div className="max-w-7xl mx-auto p-4 md:p-6">
        <motion.button
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          onClick={() => navigate(-1)}
          className="mb-6 flex items-center text-gray-600 hover:text-blue-600 transition-colors bg-white px-4 py-2 rounded-full shadow-sm hover:shadow-md"
        >
          <FaArrowLeft className="mr-2" />
          Retour
        </motion.button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Profile Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="lg:col-span-1"
          >
            <div className="bg-white rounded-2xl shadow-lg p-6 sticky top-6">
              {/* Avatar Section */}
              <div className="text-center mb-6">
                <div className="relative inline-block">
                  <div className="w-32 h-32 rounded-full bg-gradient-to-br from-blue-500 to-green-500 p-1 shadow-lg">
                    <div
                      className="w-full h-full rounded-full bg-gray-100 flex items-center justify-center overflow-hidden"
                      style={{
                        backgroundImage: avatarUrl ? `url(${avatarUrl})` : "none",
                        backgroundSize: "cover",
                        backgroundPosition: "center",
                      }}
                    >
                      {!avatarUrl && (
                        <FaUserMd className="text-4xl text-gray-400" />
                      )}
                    </div>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={onPickImage}
                    className="absolute bottom-0 right-0 bg-blue-600 text-white p-3 rounded-full shadow-lg hover:bg-blue-700 transition"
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
                
                <h2 className="text-2xl font-bold text-gray-800 mt-4">
                  Dr. {form.name || "Nom non renseigné"}
                </h2>
                <p className="text-blue-600 font-medium">
                  {form.specialty || "Spécialité non renseignée"}
                </p>
                
                {/* Quick Stats */}
                <div className="grid grid-cols-2 gap-4 mt-6">
                  <div className="bg-blue-50 rounded-lg p-3">
                    <FaBriefcase className="text-blue-600 mx-auto mb-2" />
                    <p className="text-sm text-gray-600">Expérience</p>
                    <p className="font-bold text-blue-600">
                      {form.experience_years || "0"} ans
                    </p>
                  </div>
                  <div className="bg-green-50 rounded-lg p-3">
                    <FaStethoscope className="text-green-600 mx-auto mb-2" />
                    <p className="text-sm text-gray-600">Statut</p>
                    <p className="font-bold text-green-600">Actif</p>
                  </div>
                </div>

                {/* Contact Info */}
                <div className="mt-6 space-y-3">
                  <div className="flex items-center text-gray-600">
                    <FaEnvelope className="mr-3 text-blue-500" />
                    <span className="text-sm">{form.email || "Email non renseigné"}</span>
                  </div>
                  <div className="flex items-center text-gray-600">
                    <FaPhone className="mr-3 text-green-500" />
                    <span className="text-sm">{form.phone || "Téléphone non renseigné"}</span>
                  </div>
                  <div className="flex items-center text-gray-600">
                    <FaMapMarkerAlt className="mr-3 text-red-500" />
                    <span className="text-sm">{form.address || "Adresse non renseignée"}</span>
                  </div>
                  <div className="flex items-center text-gray-600">
                    <FaClock className="mr-3 text-purple-500" />
                    <span className="text-sm">
                      {form.horaire_start && form.horaire_end 
                        ? `${form.horaire_start} - ${form.horaire_end}`
                        : "Horaires non renseignés"
                      }
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Main Content */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-2 space-y-6"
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
              
              {/* Debug info */}
              {process.env.NODE_ENV === 'development' && (
                <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded text-sm">
                  <strong>Debug:</strong> specialty={form.specialty}, experience={form.experience_years}, address={form.address}
                </div>
              )}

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
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                    <FaAward className="mr-2 text-yellow-500" />
                    Spécialité
                  </label>
                  <select
                    value={form.specialty}
                    onChange={(e) => onChange("specialty", e.target.value)}
                    disabled={!isEditing}
                    className={`w-full px-4 py-3 rounded-xl border transition-all ${
                      isEditing
                        ? "border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        : "border-gray-200 bg-gray-50"
                    }`}
                  >
                    <option value="">Choisissez une spécialité</option>
                    {specialtyOptions.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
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
                      Le mode vacances désactive automatiquement toutes vos annonces. Vous pouvez programmer une réactivation automatique à une date spécifique.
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
                        {form.vacation_mode 
                          ? "Vos annonces sont actuellement désactivées" 
                          : "Vos annonces sont actuellement actives"
                        }
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={form.vacation_mode}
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
                {form.vacation_mode && (
                  <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                      <FaCalendarAlt className="mr-2 text-blue-500" />
                      Réactivation automatique (optionnel)
                    </label>
                    <input
                      type="datetime-local"
                      value={form.vacation_auto_reactivate_date}
                      onChange={(e) => onChange("vacation_auto_reactivate_date", e.target.value)}
                      disabled={!isEditing}
                      min={new Date().toISOString().slice(0, 16)}
                      className={`w-full px-4 py-3 rounded-xl border transition-all ${
                        isEditing
                          ? "border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          : "border-gray-200 bg-gray-50"
                      }`}
                    />
                    <p className="text-xs text-gray-500 mt-2">
                      Si vous définissez une date, vos annonces seront automatiquement réactivées à ce moment-là.
                    </p>
                  </div>
                )}

                {/* Current Status */}
                <div className="flex items-center justify-center p-4 rounded-lg border-2 border-dashed border-gray-200">
                  <div className="text-center">
                    <div className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-medium ${
                      form.vacation_mode 
                        ? 'bg-orange-100 text-orange-800' 
                        : 'bg-green-100 text-green-800'
                    }`}>
                      <div className={`w-2 h-2 rounded-full mr-2 ${
                        form.vacation_mode ? 'bg-orange-400' : 'bg-green-400'
                      }`}></div>
                      {form.vacation_mode ? 'En vacances' : 'Disponible'}
                    </div>
                    {form.vacation_mode && form.vacation_auto_reactivate_date && (
                      <p className="text-xs text-gray-500 mt-2">
                        Réactivation prévue le {new Date(form.vacation_auto_reactivate_date).toLocaleString('fr-FR')}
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
