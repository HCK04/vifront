import React, { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { toast } from "react-toastify";
import {
  FaUser,
  FaEdit,
  FaSave,
  FaTimes,
  FaCamera,
  FaPhone,
  FaEnvelope,
  FaMapMarkerAlt,
  FaCalendarAlt,
  FaVenusMars,
  FaIdCard,
  FaShieldAlt,
  FaUsers,
  FaPlus,
  FaTrash,
  FaCrown,
  FaEye,
  FaEyeSlash,
  FaQrcode,
  FaDownload,
  FaSpinner,
  FaArrowLeft,
  FaLock,
  FaNotesMedical,
  FaAllergies,
} from "react-icons/fa";
import { generateUserQRCode, validateFamilyMemberAddition } from '../utils/qrCodeGenerator';
import api from "../api";
import { BsExclamationCircleFill } from "react-icons/bs";
import { GiMedicines, GiMedicalDrip } from "react-icons/gi";
import { AiOutlinePlus, AiOutlineMinus } from "react-icons/ai";

function resolveImageUrl(path) {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  const baseFromEnv = (process.env.REACT_APP_API_URL || "").replace(
    /\/api\/?$/,
    ""
  );
  const origin =
    baseFromEnv ||
    `${window.location.protocol}//${window.location.hostname}:8000`;
  return `${origin}${path.startsWith("/") ? "" : "/"}${path}`;
}

const Profile = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [familyMembers, setFamilyMembers] = useState([]);
  const [showAddMemberForm, setShowAddMemberForm] = useState(false);
  const [newMember, setNewMember] = useState({
    name: "",
    email: "",
    phone: "",
    relationship: "",
  });
  const [qrCode, setQrCode] = useState(null);
  const [showQrCode, setShowQrCode] = useState(false);
  const [generatingQr, setGeneratingQr] = useState(false);
  const [user, setUser] = useState(null);

  

  // Form state
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    password_confirmation: "",
    phone: "",
    age: "",
    gender: "",
    blood_type: "",
    allergies: [],
    chronic_diseases: [],
  });

  // Avatar
  const [avatarFile, setAvatarFile] = useState(null);
    const [avatarUrl, setAvatarUrl] = useState("");


  // Togglable sections
  const [medicalInfoOpen, setMedicalInfoOpen] = useState({
    allergies: true,
    chronic: true,
  });

  // Options for selects
  const genderOptions = useMemo(
    () => [
      { value: "", label: "Sélectionner" },
      { value: "homme", label: "Homme" },
      { value: "femme", label: "Femme" },
    ],
    []
  );

  const bloodTypeOptions = useMemo(
    () => [
      { value: "", label: "Sélectionner un groupe sanguin" },
      { value: "A+", label: "A+" },
      { value: "A-", label: "A-" },
      { value: "B+", label: "B+" },
      { value: "B-", label: "B-" },
      { value: "AB+", label: "AB+" },
      { value: "AB-", label: "AB-" },
      { value: "O+", label: "O+" },
      { value: "O-", label: "O-" }
    ],
    []
  );

  const allergiesOptions = useMemo(
    () => [
      { value: "Aucune", label: "Aucune" },
      { value: "Pollens", label: "Pollens" },
      { value: "Acariens", label: "Acariens" },
      { value: "Moisissures", label: "Moisissures" },
      { value: "Animaux", label: "Animaux" },
      { value: "Aliments", label: "Aliments" },
      { value: "Médicaments", label: "Médicaments" },
      { value: "Autres", label: "Autres" },
    ],
    []
  );

  const chronicDiseasesOptions = useMemo(
    () => [
      { value: "Aucune", label: "Aucune" },
      { value: "Diabète", label: "Diabète" },
      { value: "Hypertension", label: "Hypertension" },
      { value: "Asthme", label: "Asthme" },
      { value: "Maladie cardiaque", label: "Maladie cardiaque" },
      { value: "Arthrite", label: "Arthrite" },
      { value: "Autres", label: "Autres" },
    ],
    []
  );

  // Helper function to parse allergies/chronic diseases to array for UI
  const parseStringToArray = (str) => {
    if (!str) return [];
    if (Array.isArray(str)) return str;
    try {
      // Try JSON parse for ["Pollens","Moisissures"] format
      const arr = JSON.parse(str);
      if (Array.isArray(arr)) return arr;
    } catch {}
    // Fallback: Remove brackets/quotes and split
    return str
      .replace(/^\[|\]$/g, "")
      .replace(/\\/g, "") // Remove backslashes
      .replace(/"/g, "")
      .replace(/'/g, "")
      .split(/[,;]/)
      .map((item) => item.trim())
      .filter(Boolean);
  };

  // Load current profile
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await api.get("/user/profile");
        console.log("Loaded user profile:", data);
        setUser(data);

        // Get profile data, prioritizing patient_profile over profile
        const profile = data?.profile || {};
        const patientProfile = data?.patient_profile || {}; // <-- FIXED LINE
        
        console.log("Profile data:", profile);
        console.log("Patient profile data:", patientProfile);

        // Get the most complete data from either source
        const medicalData = {
          age: patientProfile.age !== null && patientProfile.age !== undefined 
            ? patientProfile.age 
            : (profile.age !== null && profile.age !== undefined ? profile.age : ""),
          gender: patientProfile.gender || profile.gender || "",
          blood_type: patientProfile.blood_type || profile.blood_type || "",
          allergies: patientProfile.allergies || profile.allergies || "Aucune",
          chronic_diseases: patientProfile.chronic_diseases || profile.chronic_diseases || "Aucune"
        };
        
        console.log("Processed medical data:", medicalData);

        // Parse allergies and chronic diseases
        const allergiesArray = parseStringToArray(medicalData.allergies);
        const chronicArray = parseStringToArray(medicalData.chronic_diseases);
        
        // Set form with all user data
        setForm({
          name: data?.name || "",
          email: data?.email || "",
          password: "",
          password_confirmation: "",
          phone: data?.phone || "",
          age: medicalData.age !== null && medicalData.age !== undefined 
            ? String(medicalData.age) 
            : "", 
          gender: medicalData.gender || "",
          blood_type: medicalData.blood_type || "",
          allergies: allergiesArray,
          chronic_diseases: chronicArray,
        });

        // Set profile image if available
        const profileImage = profile.profile_image || "";
        setAvatarUrl(profileImage ? resolveImageUrl(profileImage) : "");
      } catch (e) {
        console.error("Failed to load profile:", e);
        toast.error("Impossible de charger le profil. Veuillez réessayer.");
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

  const resetAvatar = () => {
    setAvatarFile(null);
    const existing = user?.profile?.profile_image || "";
    setAvatarUrl(existing ? resolveImageUrl(existing) : "");
  };

  const onChange = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // Special handling for allergies and chronic diseases checkboxes
  const handleMultipleSelect = (name, value) => {
    setForm(prev => {
      // If "Aucune" is selected
      if (value === "Aucune") {
        // If it's already selected, clear it
        if (prev[name].includes("Aucune") && prev[name].length === 1) {
          return { ...prev, [name]: [] };
        }
        // Otherwise, select ONLY "Aucune" and clear all others
        return { ...prev, [name]: ["Aucune"] };
      }
      
      // If any other option is selected
      const newValues = [...prev[name]].filter(v => v !== "Aucune"); // Remove "Aucune"
      
      // Toggle the selected value
      const index = newValues.indexOf(value);
      if (index === -1) {
        newValues.push(value);
      } else {
        newValues.splice(index, 1);
      }
      
      // If nothing is selected, default back to "Aucune"
      if (newValues.length === 0) {
        return { ...prev, [name]: ["Aucune"] };
      }
      
      return { ...prev, [name]: newValues };
    });
  };

  const resetForm = () => {
    if (!user) return;

    const profile = user?.profile || {};
    const patientProfile = user?.patient_profile || {}; // <-- FIXED LINE

    const medicalData = {
      age: patientProfile.age !== null && patientProfile.age !== undefined 
        ? patientProfile.age 
        : (profile.age !== null && profile.age !== undefined ? profile.age : ""),
      gender: patientProfile.gender || profile.gender || "",
      blood_type: patientProfile.blood_type || profile.blood_type || "",
      allergies: patientProfile.allergies || profile.allergies || "Aucune",
      chronic_diseases: patientProfile.chronic_diseases || profile.chronic_diseases || "Aucune"
    };

    // Parse allergies and chronic diseases
    const allergiesArray = parseStringToArray(medicalData.allergies);
    const chronicArray = parseStringToArray(medicalData.chronic_diseases);

    setForm({
      name: user?.name || "",
      email: user?.email || "",
      password: "",
      password_confirmation: "",
      phone: user?.phone || "",
      age: medicalData.age !== null && medicalData.age !== undefined 
        ? String(medicalData.age) 
        : "",
      gender: medicalData.gender || "",
      blood_type: medicalData.blood_type || "",
      allergies: allergiesArray,
      chronic_diseases: chronicArray,
    });
    resetAvatar();
  };

  // Update the save function to redirect after saving

  // Generate QR code function
  const generateQRCode = async () => {
    setGeneratingQr(true);
    try {
      const qrCodeDataURL = await generateUserQRCode(user, 'patient');
      setQrCode(qrCodeDataURL);
    } catch (error) {
      console.error('Error generating QR code:', error);
      alert('Erreur lors de la génération du code QR');
    } finally {
      setGeneratingQr(false);
    }
  };

  // Download QR code function
  const downloadQRCode = () => {
    if (!qrCode) return;
    
    const link = document.createElement('a');
    link.href = qrCode;
    link.download = `qr-code-${user?.name || 'patient'}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Get family member validation
  const getFamilyMemberValidation = () => {
    if (!user) return { canAdd: false, message: '' };
    
    return validateFamilyMemberAddition({
      subscriptionTier: user.subscription_type || 'basic',
      maxMembers: user.subscription_type === 'family' ? 5 : 0
    }, familyMembers.length);
  };

  // Generate QR code when profile loads
  useEffect(() => {
    if (user && !qrCode) {
      generateQRCode();
    }
  }, [user]);

  // Add and remove family member functions
  const addFamilyMember = async () => {
    if (!newMember.name || !newMember.relationship) {
      toast.error("Nom et relation sont requis");
      return;
    }

    try {
      const response = await api.post('/family-members', newMember);
      setFamilyMembers([...familyMembers, response.data]);
      setNewMember({ name: "", email: "", phone: "", relationship: "" });
      setShowAddMemberForm(false);
      toast.success("Membre ajouté avec succès");
    } catch (error) {
      toast.error("Erreur lors de l'ajout du membre");
    }
  };

  const removeFamilyMember = async (memberId) => {
    try {
      await api.delete(`/family-members/${memberId}`);
      setFamilyMembers(familyMembers.filter(member => member.id !== memberId));
      toast.success("Membre supprimé avec succès");
    } catch (error) {
      toast.error("Erreur lors de la suppression");
    }
  };

  const save = async () => {
    if (!form.name?.trim()) {
      toast.error("Le nom est requis.");
      return;
    }
    
    // Validate password matching if provided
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
        try {
          await api.post("/user/profile/update-avatar", fd, {
            headers: { "Content-Type": "multipart/form-data" },
          });
        } catch (err) {
          // Don't stop execution if avatar upload fails
        }
      }

      // 2) update profile fields
      const payload = {
        name: form.name?.trim(),
        email: form.email?.trim(),
        phone: form.phone?.trim() || null,
        // Convert empty string to null for age, but keep numbers as they are
        age: form.age === "" ? null : Number(form.age),
        // Pass gender and blood_type as is (empty string is valid)
        gender: form.gender,
        blood_type: form.blood_type,
        // For allergies and chronic diseases, join the array values with comma
        // If "Aucune" is selected or the array is empty, set it to "Aucune"
        allergies: form.allergies.includes("Aucune") || form.allergies.length === 0 
          ? "Aucune" 
          : form.allergies.join(", "),
        chronic_diseases: form.chronic_diseases.includes("Aucune") || form.chronic_diseases.length === 0 
          ? "Aucune" 
          : form.chronic_diseases.join(", "),
      };

      // Add password if provided
      if (form.password && form.password === form.password_confirmation) {
        payload.password = form.password;
        payload.password_confirmation = form.password_confirmation;
      }

      console.log("Sending profile update payload:", payload);
      
      // Use POST for update
      await api.post("/user/profile/update", payload);

      // Reload profile to get the new avatar URL from backend
      const { data } = await api.get("/user/profile");
      setUser(data);
      const newProfileImage = data?.profile?.profile_image || "";
      setAvatarUrl(newProfileImage ? resolveImageUrl(newProfileImage) : "");

      toast.success("Profil mis à jour avec succès.");
      navigate("/patient");
    } catch (e) {
      console.error("Profile update error:", e);
      
      if (e.response?.status === 422) {
        // Show validation errors
        const errorData = e.response.data;
        
        if (errorData.errors) {
          // Format Laravel validation errors
          const errorMessages = Object.values(errorData.errors)
            .flat()
            .join('\n');
          
          toast.error(errorMessages || "Validation failed");
        } else if (errorData.message) {
          toast.error(errorData.message);
        } else {
          toast.error("Validation failed. Please check your form data.");
        }
      } else {
        toast.error("Échec de la mise à jour du profil.");
      }
    } finally {
      setSaving(false);
    }
  };

  // Add debugging to the component before render

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <FaSpinner className="animate-spin text-blue-600 w-8 h-8" />
      </div>
    );
  }

  // Add this debugging
  console.log("Medical form values:", {
    allergies: form.allergies,
    chronic_diseases: form.chronic_diseases
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto p-4">
        <button
          onClick={() => navigate(-1)}
          className="mb-4 flex items-center text-gray-600 hover:text-blue-600 transition-colors"
        >
          <FaArrowLeft className="mr-2" />
          Retour
        </button>

        <div className="bg-white rounded-xl shadow-sm p-6">
          {/* Header with Avatar and Basic Info */}
          <div className="flex items-center gap-6 mb-6 pb-6 border-b">
            <div className="relative">
              <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center overflow-hidden border-2 border-gray-200">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={form.name || "Profil"}
                    className="w-full h-full object-cover rounded-full"
                  />
                ) : (
                  <span className="text-xl font-bold text-gray-400">
                    {form.name?.charAt(0)?.toUpperCase() || "U"}
                  </span>
                )}
              </div>
              <button
                onClick={onPickImage}
                className="absolute bottom-0 right-0 bg-blue-600 text-white p-1 rounded-full shadow-md hover:bg-blue-700 transition text-xs"
                title="Changer de photo"
              >
                <FaCamera className="text-xs" />
              </button>
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/*"
                onChange={onFileChange}
              />
            </div>

            <div className="flex-1">
              <div className="flex items-center gap-3 mb-3">
                <h2 className="text-xl font-semibold text-gray-800">
                  {form.name || "Nom non renseigné"}
                </h2>
                {user?.is_subscribed && (
                  <span className="bg-gradient-to-r from-yellow-400 to-yellow-500 text-white px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1">
                    <FaCrown className="w-3 h-3" />
                    Premium
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
                <div className="flex items-center text-gray-600">
                  <FaEnvelope className="mr-2 text-blue-500 text-xs" />
                  <span className="truncate">{form.email || "Email non renseigné"}</span>
                </div>
                <div className="flex items-center text-gray-600">
                  <FaPhone className="mr-2 text-green-500 text-xs" />
                  {form.phone || "Téléphone non renseigné"}
                </div>
                <div className="flex items-center text-gray-600">
                  <FaCalendarAlt className="mr-2 text-purple-500 text-xs" />
                  {form.age ? `${form.age} ans` : "Âge non renseigné"}
                </div>
                <div className="flex items-center text-gray-600">
                  <FaVenusMars className="mr-2 text-pink-500 text-xs" />
                  {genderOptions.find(g => g.value === form.gender)?.label || "Genre non renseigné"}
                </div>
              </div>
            </div>
          </div>

          {/* Compact Form Fields */}
          <form onSubmit={(e) => { e.preventDefault(); save(); }} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  <FaUser className="inline mr-1 text-xs" />
                  Nom complet
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  placeholder="Votre nom complet"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  <FaEnvelope className="inline mr-1 text-xs" />
                  Email
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  placeholder="votre@email.com"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  <FaPhone className="inline mr-1 text-xs" />
                  Téléphone
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  placeholder="+212 6XX XX XX XX"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  <FaCalendarAlt className="inline mr-1 text-xs" />
                  Âge
                </label>
                <input
                  type="number"
                  value={form.age}
                  onChange={(e) => setForm({ ...form, age: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  placeholder="Votre âge"
                  min="1"
                  max="120"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  <FaVenusMars className="inline mr-1 text-xs" />
                  Genre
                </label>
                <select
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                >
                  {genderOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  <FaIdCard className="inline mr-1 text-xs" />
                  Groupe sanguin
                </label>
                <select
                  value={form.blood_type}
                  onChange={(e) => setForm({ ...form, blood_type: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                >
                  {bloodTypeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Password Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  <FaLock className="inline mr-1 text-xs" />
                  Nouveau mot de passe
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition pr-10"
                    placeholder="Laisser vide pour ne pas changer"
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
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  <FaLock className="inline mr-1 text-xs" />
                  Confirmer le mot de passe
                </label>
                <input
                  type={showPassword ? "text" : "password"}
                  value={form.password_confirmation}
                  onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  placeholder="Confirmer le nouveau mot de passe"
                />
              </div>
            </div>

            {/* Medical Information */}
            <div className="pt-4 border-t">
              <h3 className="text-sm font-semibold text-gray-800 mb-3 flex items-center">
                <FaNotesMedical className="mr-2 text-blue-500" />
                Informations médicales
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Allergies */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-2">
                    <FaAllergies className="inline mr-1 text-red-500 text-xs" />
                    Allergies
                  </label>
                  <div className="space-y-2 max-h-32 overflow-y-auto">
                    {allergiesOptions.map((allergy) => (
                      <label key={allergy.value} className="flex items-center text-xs">
                        <input
                          type="checkbox"
                          checked={form.allergies.includes(allergy.value)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setForm({
                                ...form,
                                allergies: [...form.allergies, allergy.value]
                              });
                            } else {
                              setForm({
                                ...form,
                                allergies: form.allergies.filter(a => a !== allergy.value)
                              });
                            }
                          }}
                          className="mr-2 rounded"
                        />
                        {allergy.label}
                      </label>
                    ))}
                  </div>
                </div>

                {/* Chronic Diseases */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-2">
                    <GiMedicines className="inline mr-1 text-orange-500 text-xs" />
                    Maladies chroniques
                  </label>
                  <div className="space-y-2 max-h-32 overflow-y-auto">
                    {chronicDiseasesOptions.map((disease) => (
                      <label key={disease.value} className="flex items-center text-xs">
                        <input
                          type="checkbox"
                          checked={form.chronic_diseases.includes(disease.value)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setForm({
                                ...form,
                                chronic_diseases: [...form.chronic_diseases, disease.value]
                              });
                            } else {
                              setForm({
                                ...form,
                                chronic_diseases: form.chronic_diseases.filter(d => d !== disease.value)
                              });
                            }
                          }}
                          className="mr-2 rounded"
                        />
                        {disease.label}
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t">
              <motion.button
                type="submit"
                disabled={saving}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-2 rounded-lg hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2 text-sm font-medium disabled:opacity-50"
              >
                {saving ? (
                  <FaSpinner className="animate-spin" />
                ) : (
                  <FaSave />
                )}
                {saving ? "Enregistrement..." : "Enregistrer les modifications"}
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={generateQRCode}
                disabled={generatingQr}
                className="bg-gradient-to-r from-green-600 to-emerald-600 text-white px-6 py-2 rounded-lg hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2 text-sm font-medium disabled:opacity-50"
              >
                {generatingQr ? (
                  <FaSpinner className="animate-spin" />
                ) : (
                  <FaQrcode />
                )}
                {generatingQr ? "Génération..." : "Générer QR Code"}
              </motion.button>
            </div>
          </form>

          {/* QR Code Display */}
          {qrCode && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 p-4 bg-gray-50 rounded-lg text-center"
            >
              <h3 className="text-sm font-semibold text-gray-800 mb-3">
                Votre QR Code Personnel
              </h3>
              <div className="flex justify-center mb-3">
                <img src={qrCode} alt="QR Code" className="w-32 h-32" />
              </div>
              <button
                onClick={downloadQRCode}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition text-sm flex items-center gap-2 mx-auto"
              >
                <FaDownload />
                Télécharger
              </button>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;