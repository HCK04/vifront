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
import SantePanel from "./components/SantePanel";

function resolveImageUrl(path) {
  if (!path) return "";
  let raw = String(path).replace(/\\/g, "/").trim();
  // Allow local previews
  if (/^(blob:|data:)/i.test(raw)) return raw;
  // Absolute or protocol-relative
  if (/^(https?:)?\/\//i.test(raw)) return raw.startsWith('//') ? `${window.location.protocol}${raw}` : raw;
  // If JSON array or CSV string is passed, use the first entry
  if (raw[0] === '[') {
    try {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr) && arr.length) raw = String(arr.find(Boolean) || '').trim();
    } catch (_) {}
  }
  if (raw.includes(',')) raw = raw.split(',')[0].trim();
  // Strip stray wrapping quotes/brackets
  raw = raw.replace(/^["'\[]+/, '').replace(/["'\]]+$/, '');
  if (!raw) return '';

  const baseURL = (api?.defaults?.baseURL || '').replace(/\/api\/?$/, '');
  const origin = baseURL || `${window.location.protocol}//${window.location.hostname}:8000`;

  let p = raw.startsWith('/') ? raw : `/${raw}`;
  // Map Laravel public to storage
  if (/^\/public\//i.test(p)) p = p.replace(/^\/public\//i, '/storage/');
  if (/^\/storage\/public\//i.test(p)) p = p.replace(/^\/storage\/public\//i, '/storage/');
  // Collapse duplicate storage prefixes and slashes
  p = p.replace(/^(?:\/storage\/)+/i, '/storage/').replace(/\/{2,}/g, '/');

  // If already /storage path, return absolute
  if (/^\/storage\//i.test(p)) return `${origin}${p}`;

  // Known upload dirs we serve via /storage
  if (/^\/(imgs|images|uploads|upload|profiles|professional|etablissements|clinic|clinique|clinics|parapharmacie|parapharmacies|parapharmacie_profiles|pharmacie|pharmacies|pharmacy|pharmacie_profiles|labo|labo_analyse|laboratoire|radiologie|centre_radiologie|etablissement_images|gallery)\//i.test(p)) {
    return `${origin}${(`/storage${p}`).replace(/\/{2,}/g, '/')}`;
  }

  // Fallback: map to /storage/imgs/{basename}
  const clean = p.split('#')[0].split('?')[0];
  const parts = clean.split('/').filter(Boolean);
  let bn = parts[parts.length - 1] || '';
  bn = bn.replace(/^["']+/, '').replace(/["']+$/, '');
  const encBn = encodeURIComponent(bn);
  return `${origin}/storage/imgs/${encBn}`;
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
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('profil');

  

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

  const onDeleteAccount = async () => {
    setDeleting(true);
    try {
      await api.delete('/user');
      toast.success('Votre compte a été supprimé avec succès.');
      try { localStorage.removeItem('token'); } catch (_) {}
      try { navigate('/'); } catch (_) {}
      window.location.href = '/';
    } catch (e) {
      const msg = e?.response?.data?.message || e?.response?.data?.error || "Échec de la suppression du compte";
      toast.error(msg);
    } finally {
      setDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  // Load current profile
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await api.get("/user/profile");
        // console.log("Loaded user profile:", data);
        setUser(data);

        // Get profile data, prioritizing patient_profile over profile
        const profile = data?.profile || {};
        const patientProfile = data?.patient_profile || {}; // <-- FIXED LINE
        
        // console.log("Profile data:", profile);
        // console.log("Patient profile data:", patientProfile);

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
        
        // console.log("Processed medical data:", medicalData);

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

        // Fallback: if phone wasn't present on /user/profile, fetch /user as a secondary source
        if (!data?.phone) {
          try {
            const { data: userOnly } = await api.get('/user');
            if (userOnly?.phone) {
              setForm(prev => ({ ...prev, phone: userOnly.phone }));
            }
          } catch (_) {
            // ignore fallback errors
          }
        }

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

      // console.log("Sending profile update payload:", payload);
      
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
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/20 to-indigo-50/20">
        <div className="max-w-6xl mx-auto p-4 animate-pulse">
          <div className="inline-flex items-center gap-2 mb-4">
            <div className="h-8 w-8 rounded-full bg-slate-200" />
            <div className="h-4 w-24 bg-slate-200 rounded-full" />
          </div>
          <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-md border border-slate-100 p-6">
            <div className="flex items-center gap-6 mb-6 pb-6 border-b">
              <div className="w-20 h-20 rounded-full bg-slate-200" />
              <div className="flex-1 space-y-3">
                <div className="h-4 w-1/3 bg-slate-200 rounded" />
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="h-3 w-full bg-slate-200 rounded" />
                  <div className="h-3 w-full bg-slate-200 rounded" />
                  <div className="h-3 w-full bg-slate-200 rounded" />
                  <div className="h-3 w-full bg-slate-200 rounded" />
                </div>
              </div>
            </div>
            <div className="h-9 w-56 bg-slate-200 rounded mb-4" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="h-10 bg-slate-200 rounded" />
              <div className="h-10 bg-slate-200 rounded" />
              <div className="h-10 bg-slate-200 rounded" />
            </div>
          </div>
        </div>
      </div>
    );
  }


  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/20 to-indigo-50/20">
      <div className="max-w-6xl mx-auto p-4">
        <button
          onClick={() => navigate(-1)}
          className="mb-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/80 border border-slate-200 shadow-sm text-gray-700 hover:bg-white hover:text-blue-700 transition-all"
        >
          <FaArrowLeft className="mr-2" />
          Retour
        </button>

        <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-md p-6 border border-slate-100">
          {/* Header with Avatar and Basic Info */}
          <div className="flex items-center gap-6 mb-6 pb-6 border-b">
            <div className="relative">
              <div className="p-[2px] rounded-full bg-gradient-to-br from-blue-500 to-indigo-500">
                <div className="w-20 h-20 rounded-full bg-white flex items-center justify-center overflow-hidden shadow-sm">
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

          {/* Delete Confirmation Modal */}
          {showDeleteConfirm && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white p-6 rounded-2xl shadow-xl max-w-md w-full mx-4">
                <div className="text-center">
                  <div className="mx-auto mb-3 w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
                    <FaTrash className="text-red-600" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Supprimer mon profil</h3>
                  <p className="text-sm text-gray-600">
                    Êtes-vous sûr de vouloir supprimer votre compte ? Cette action est <span className="font-semibold text-gray-800">irréversible</span>.
                  </p>
                </div>
                <div className="mt-6 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(false)}
                    className="px-4 py-2 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    onClick={onDeleteAccount}
                    disabled={deleting}
                    className="px-4 py-2 rounded-xl bg-red-600 text-white hover:bg-red-700 transition-colors disabled:opacity-60"
                  >
                    {deleting ? 'Suppression...' : 'Supprimer définitivement'}
                  </button>
                </div>
              </div>
            </div>
          )}
                </div>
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
                  {form.phone || user?.phone || "Téléphone non renseigné"}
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

          {/* Tabs */}
          <div className="mb-4">
            <div className="inline-flex bg-slate-100/80 p-1 rounded-lg shadow-inner">
              <button
                type="button"
                onClick={() => setActiveTab('profil')}
                className="relative px-4 py-2 text-sm font-medium rounded-md text-gray-600 hover:text-blue-700 transition-colors"
              >
                {activeTab === 'profil' && (
                  <motion.span layoutId="activeTabPill" className="absolute inset-0 bg-white rounded-md shadow-sm" />
                )}
                <span className={`relative z-10 ${activeTab === 'profil' ? 'text-blue-700' : ''}`}>Informations</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('sante')}
                className="relative px-4 py-2 text-sm font-medium rounded-md text-gray-600 hover:text-blue-700 transition-colors"
              >
                {activeTab === 'sante' && (
                  <motion.span layoutId="activeTabPill" className="absolute inset-0 bg-white rounded-md shadow-sm" />
                )}
                <span className={`relative z-10 ${activeTab === 'sante' ? 'text-blue-700' : ''}`}>Santé</span>
              </button>
            </div>
          </div>

          {activeTab === 'profil' && (
          <>
          {/* Compact Form Fields */}
          <form onSubmit={(e) => { e.preventDefault(); save(); }} className="space-y-4">
            <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 hover:bg-white transition-colors">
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
            </div>
            {/* Password Fields */}
            <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/50 p-4 hover:bg-white transition-colors">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
            </div>

            

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 mt-4">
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

              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setShowDeleteConfirm(true)}
                className="bg-gradient-to-r from-red-600 to-rose-600 text-white px-6 py-2 rounded-lg hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2 text-sm font-medium"
              >
                <FaTrash />
                Supprimer mon profil
              </motion.button>
            </div>
          </form>

          {/* QR Code Display */}
          {qrCode && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 p-6 bg-white rounded-xl border border-slate-100 shadow-sm text-center"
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
          </>
          )}

          {activeTab === 'sante' && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 rounded-xl border border-slate-100 bg-slate-50/50 p-4 hover:bg-white transition-colors"
            >
              <SantePanel />
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;