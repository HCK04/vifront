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
  FaImage,
  FaTrash,
  FaSyncAlt,
} from "react-icons/fa";
import { MdLocationOn, MdAccessTime } from "react-icons/md";
import { toast } from "react-toastify";
import { motion } from "framer-motion";
import { Switch } from "@mui/material";
import api from "../api";

import placeholderNoImg from "../styles/placeholdernoimg.jpg";

// Resolve relative storage URLs (e.g., /storage/..., /imgs/...) to absolute backend URLs
function resolveImageUrl(inputPath) {
  if (!inputPath) return "";
  let raw = String(inputPath).replace(/\\/g, '/').trim();
  // Allow local previews (blob:/data:) to pass through untouched
  if (/^(blob:|data:)/i.test(raw)) return raw;
  // Absolute HTTP(S) URL stays as-is (normalize protocol-relative)
  if (/^(https?:)?\/\//i.test(raw)) {
    return raw.startsWith('//') ? `${window.location.protocol}${raw}` : raw;
  }
  // Strip stray wrapping quotes/brackets
  raw = raw.replace(/^["'\[]+/, '').replace(/["'\]]+$/, '');

  const baseFromEnv = (process.env.REACT_APP_API_URL || "").replace(/\/api\/?$/, "");
  const origin = baseFromEnv || `${window.location.protocol}//${window.location.hostname}:8000`;

  // Ensure leading slash
  let p = raw.startsWith('/') ? raw : `/${raw}`;
  // Normalize legacy public paths
  if (/^\/public\//i.test(p)) p = p.replace(/^\/public\//i, '/storage/');
  if (/^\/storage\/public\//i.test(p)) p = p.replace(/^\/storage\/public\//i, '/storage/');

  // If already a /storage path, return as absolute
  if (/^\/storage\//i.test(p)) {
    p = p.replace(/\/+/, '/');
    return `${origin}${p}`;
  }

  // Derive basename and default directory (this page is for professionals -> imgs)
  const clean = p.split('#')[0].split('?')[0];
  const parts = clean.split('/').filter(Boolean);
  let bn = parts[parts.length - 1] || '';
  bn = bn.replace(/^["']+/, '').replace(/["']+$/, '');
  const encBn = encodeURIComponent(bn);

  // If source hints etablissements, preserve it; otherwise default to imgs
  const dir = /\betablissements\b/i.test(clean) ? 'etablissements' : 'imgs';
  const finalPath = `/storage/${dir}/${encBn}`.replace(/\/+/, '/');
  return `${origin}${finalPath}`;
}

// Convert any incoming path/URL to backend storage path form: /storage/... (for API payload)
function toStoragePath(input) {
  if (!input) return '';
  let s = String(input).replace(/\\/g, '/');
  try {
    const m = s.match(/^https?:\/\/[^/]+(\/.*)$/i);
    if (m) s = m[1];
  } catch (_) {}
  if (!s.startsWith('/storage/')) {
    if (s.startsWith('/imgs/')) s = '/storage' + s;
    else if (s.startsWith('imgs/')) s = '/storage/' + s;
    else if (!s.startsWith('/')) s = '/' + s;
    if (!s.startsWith('/storage/')) s = '/storage' + (s.startsWith('/') ? s : '/' + s);
  }
  return s;
}

// specialtyOptions removed: specialty is view-only (not editable)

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
  "Parking public",
  "Parking privé",
  "Station de taxi",
  "Vélib/Vélos en libre-service"
];

const paymentOptions = [
  "Espèces",
  "Cartes bancaires",
  "Chèques",
  "Virements",
  "Paiement mobile"
];

// Normalize arbitrary arrays to allowed AUTH options (dedupe + map synonyms + filter unknowns)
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
});

const normalizeToAuthPayment = (arr) => normalizeAuthList(arr, paymentOptions, {
  "Carte bancaire": "Cartes bancaires",
  "Chèque": "Chèques",
  "Virement": "Virements",
  // "Assurance maladie" intentionally not mapped; will be filtered out
});


const DoctorProfile = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const slotFileInputRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [accountDeleteLoading, setAccountDeleteLoading] = useState(false);

  // Form state
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    password_confirmation: "",
    phone: "",
    specialty: "",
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
  // Gallery state
  const [galleryImgs, setGalleryImgs] = useState([]);
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  // Per-slot gallery editing (6 slots)
  const MAX_GALLERY_SLOTS = 6;
  const [slotUploads, setSlotUploads] = useState({}); // { [index]: File }
  const [slotDeletes, setSlotDeletes] = useState(new Set()); // indices marked for deletion
  const [slotTarget, setSlotTarget] = useState(null); // which slot to replace
  
  // Document preview state
  const [showCartePreview, setShowCartePreview] = useState(false);
  // New entries editors
  const [newDiplome, setNewDiplome] = useState({ nom: "", universite: "", annee: "" });
  const [newExperience, setNewExperience] = useState({ poste: "", etablissement: "", ville: "", periode: "", description: "" });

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
        
        
        // Normalize specialty to a simple string (handles array or JSON-like string)
        let fixedSpecialty = doctorProfile.specialty;
        if (Array.isArray(fixedSpecialty)) {
          fixedSpecialty = fixedSpecialty[0] || "";
        } else if (typeof fixedSpecialty === 'string') {
          const t = fixedSpecialty.trim();
          if ((t.startsWith('[') && t.endsWith(']')) || (t.startsWith('{') && t.endsWith('}'))) {
            try {
              const parsed = JSON.parse(t.replace(/'/g, '"'));
              if (Array.isArray(parsed)) fixedSpecialty = parsed[0] || '';
            } catch (_) {
              // Fallback: strip brackets/quotes and take first token
              fixedSpecialty = t
                .replace(/^\[/, '')
                .replace(/\]$/, '')
                .split(',')[0]
                .replace(/^\s*\"|\"\s*$/g, '')
                .trim();
            }
          }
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

        // Parse diplomes JSON if it exists (support both 'diplomes' and legacy 'diplomas')
        let diplomesArray = [];
        const rawDiplLoad = doctorProfile.diplomes ?? doctorProfile.diplomas;
        if (rawDiplLoad) {
          try {
            diplomesArray = typeof rawDiplLoad === 'string'
              ? JSON.parse(rawDiplLoad)
              : rawDiplLoad;
          } catch (e) {
            // If it's a plain string, store as single-item array
            diplomesArray = [String(rawDiplLoad)];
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
          specialty: fixedSpecialty || "",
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
          moyens_transport: normalizeToAuthTransport(moyensTransportArray),
          moyens_paiement: normalizeToAuthPayment(moyensPaiementArray),
          informations_pratiques: doctorProfile.informations_pratiques || orgProfile.informations_pratiques || "",
          contact_urgence: doctorProfile.contact_urgence || orgProfile.contact_urgence || "",
          services_description: orgProfile.services_description || "",
          org_presentation: orgProfile.org_presentation || "",
        });
        // Try multiple potential keys coming from different backends
        // Also fallback to first gallery image if no explicit profile_image is set
        let rawAvatar = (
          doctorProfile.profile_image ||
          doctorProfile.image ||
          doctorProfile.photo ||
          ""
        );
        if (!rawAvatar) {
          try {
            let gi0 = "";
            if (doctorProfile.imgs) {
              if (Array.isArray(doctorProfile.imgs)) gi0 = doctorProfile.imgs[0] || "";
              else if (typeof doctorProfile.imgs === 'string') {
                try { const p = JSON.parse(doctorProfile.imgs); gi0 = Array.isArray(p) ? (p[0] || "") : ""; } catch {}
              }
            }
            if (!gi0 && doctorProfile.gallery) {
              if (Array.isArray(doctorProfile.gallery)) gi0 = doctorProfile.gallery[0] || "";
              else if (typeof doctorProfile.gallery === 'string') {
                try { const p = JSON.parse(doctorProfile.gallery); gi0 = Array.isArray(p) ? (p[0] || "") : ""; } catch {}
              }
            }
            rawAvatar = gi0 || generalProfile.profile_image || generalProfile.image || generalProfile.photo || "";
          } catch (_) {
            rawAvatar = generalProfile.profile_image || generalProfile.image || generalProfile.photo || "";
          }
        }
        // Store raw; we'll resolve at render-time to handle blob:/data:/http and relative paths uniformly
        setAvatarUrl(rawAvatar || "");
        // Load gallery images if present (supports array or JSON string)
        try {
          let gi = [];
          if (doctorProfile.imgs) {
            if (Array.isArray(doctorProfile.imgs)) {
              gi = doctorProfile.imgs;
            } else if (typeof doctorProfile.imgs === 'string') {
              try {
                const parsed = JSON.parse(doctorProfile.imgs);
                gi = Array.isArray(parsed) ? parsed : [];
              } catch (_) {
                gi = [];
              }
            }
          }
          if ((!gi || gi.length === 0) && doctorProfile.gallery) {
            if (Array.isArray(doctorProfile.gallery)) gi = doctorProfile.gallery;
            else if (typeof doctorProfile.gallery === 'string') {
              try { const p = JSON.parse(doctorProfile.gallery); gi = Array.isArray(p) ? p : []; } catch { gi = []; }
            }
          }
          // Normalize any backslashes
          gi = Array.isArray(gi) ? gi.map((p) => (typeof p === 'string' ? p.replace(/\\/g, '/') : p)) : [];
          setGalleryImgs(gi);
        } catch (_) {
          setGalleryImgs([]);
        }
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

  const uploadGallery = async () => {
    if (!galleryFiles || galleryFiles.length === 0) return;
    setUploadingGallery(true);
    try {
      const fd = new FormData();
      galleryFiles.slice(0, 6).forEach((file, idx) => {
        fd.append(`imgs[${idx}]`, file);
      });
      const { data } = await api.post("/professional/profile/update-image", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      if (Array.isArray(data?.imgs)) {
        setGalleryImgs(data.imgs);
        setGalleryIndex(0);
        setGalleryFiles([]);
        toast.success("Galerie mise à jour");
      } else {
        // Fallback: refetch profile and parse imgs
        const { data: refreshed } = await api.get("/professional/profile");
        const doctorProfile = refreshed?.medecinProfile || refreshed?.kineProfile || refreshed?.orthophonisteProfile || refreshed?.psychologueProfile || {};
        let gi = [];
        if (doctorProfile.imgs) {
          if (Array.isArray(doctorProfile.imgs)) gi = doctorProfile.imgs;
          else if (typeof doctorProfile.imgs === 'string') {
            try { const p = JSON.parse(doctorProfile.imgs); gi = Array.isArray(p) ? p : []; } catch { gi = []; }
          }
        }
        if ((!gi || gi.length === 0) && doctorProfile.gallery) {
          if (Array.isArray(doctorProfile.gallery)) gi = doctorProfile.gallery;
          else if (typeof doctorProfile.gallery === 'string') {
            try { const p = JSON.parse(doctorProfile.gallery); gi = Array.isArray(p) ? p : []; } catch { gi = []; }
          }
        }
        gi = Array.isArray(gi) ? gi.map((p) => (typeof p === 'string' ? p.replace(/\\/g, '/') : p)) : [];
        setGalleryImgs(gi);
        setGalleryIndex(0);
        setGalleryFiles([]);
      }
    } catch (e) {
      toast.error("Échec de l'envoi des images");
    } finally {
      setUploadingGallery(false);
    }
  };

  // Per-slot gallery helpers
  const haveGalleryChanges = () => Object.keys(slotUploads).length > 0 || slotDeletes.size > 0;

  const triggerSlotReplace = (index) => {
    try {
      setSlotTarget(index);
      // Ensure we don't keep deletion mark when replacing
      setSlotDeletes((prev) => {
        const ns = new Set(prev);
        ns.delete(index);
        return ns;
      });
      slotFileInputRef.current?.click();
    } catch (_) {}
  };

  const onSlotFilePicked = (e) => {
    const f = e.target.files?.[0];
    try { e.target.value = ''; } catch (_) {}
    if (slotTarget == null || !Number.isInteger(slotTarget)) return;
    if (!f) return;
    if (!/^image\//.test(f.type)) {
      toast.error("Veuillez sélectionner une image.");
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      toast.error("Image trop volumineuse (max 5 Mo).");
      return;
    }
    setSlotUploads((prev) => ({ ...prev, [slotTarget]: f }));
    // When replacing, it implicitly removes the old one from keep list
    setSlotDeletes((prev) => {
      const ns = new Set(prev);
      ns.delete(slotTarget);
      return ns;
    });
  };

  const handleSlotDeleteToggle = (index) => {
    setSlotDeletes((prev) => {
      const ns = new Set(prev);
      if (ns.has(index)) {
        ns.delete(index);
      } else {
        ns.add(index);
        // Clear any pending upload for this slot when marking delete
        setSlotUploads((up) => {
          const { [index]: _removed, ...rest } = up;
          return rest;
        });
      }
      return ns;
    });
  };

  const saveGalleryChanges = async () => {
    if (!haveGalleryChanges()) return;
    setUploadingGallery(true);
    try {
      const keepPaths = [];
      const deletePaths = [];
      const uploads = [];

      for (let i = 0; i < MAX_GALLERY_SLOTS; i++) {
        const existing = galleryImgs[i];
        const file = slotUploads[i];
        const isDel = slotDeletes.has(i);

        if (isDel) {
          if (existing) deletePaths.push(toStoragePath(existing));
          if (file) uploads.push(file); // treat as replace if both set
        } else if (file) {
          if (existing) deletePaths.push(toStoragePath(existing));
          uploads.push(file);
        } else if (existing) {
          keepPaths.push(toStoragePath(existing));
        }
      }

      // Respect 6 max total
      const available = Math.max(0, MAX_GALLERY_SLOTS - keepPaths.length);
      const uploadsToSend = uploads.slice(0, available);

      const fd = new FormData();
      keepPaths.forEach((p, idx) => fd.append(`imgs_paths[${idx}]`, p));
      deletePaths.forEach((p, idx) => fd.append(`delete_paths[${idx}]`, p));
      uploadsToSend.forEach((file, idx) => fd.append(`imgs[${idx}]`, file));

      const { data } = await api.post("/professional/profile/update-image", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (Array.isArray(data?.imgs)) {
        setGalleryImgs(data.imgs);
        toast.success("Galerie mise à jour");
      } else {
        // Fallback: refetch profile
        const { data: refreshed } = await api.get("/professional/profile");
        const doctorProfile = refreshed?.medecinProfile || refreshed?.kineProfile || refreshed?.orthophonisteProfile || refreshed?.psychologueProfile || {};
        let gi = [];
        if (doctorProfile.imgs) {
          if (Array.isArray(doctorProfile.imgs)) gi = doctorProfile.imgs;
          else if (typeof doctorProfile.imgs === 'string') {
            try { const p = JSON.parse(doctorProfile.imgs); gi = Array.isArray(p) ? p : []; } catch { gi = []; }
          }
        }
        if ((!gi || gi.length === 0) && doctorProfile.gallery) {
          if (Array.isArray(doctorProfile.gallery)) gi = doctorProfile.gallery;
          else if (typeof doctorProfile.gallery === 'string') {
            try { const p = JSON.parse(doctorProfile.gallery); gi = Array.isArray(p) ? p : []; } catch { gi = []; }
          }
        }
        gi = Array.isArray(gi) ? gi.map((p) => (typeof p === 'string' ? p.replace(/\\/g, '/') : p)) : [];
        setGalleryImgs(gi);
      }

      // Clear staged edits
      setSlotUploads({});
      setSlotDeletes(new Set());
      setSlotTarget(null);
    } catch (e) {
      toast.error("Échec de la mise à jour de la galerie");
    } finally {
      setUploadingGallery(false);
    }
  };

  const resetGalleryEdits = () => {
    setSlotUploads({});
    setSlotDeletes(new Set());
    setSlotTarget(null);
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

  const resetForm = () => {
    if (!user) return;
    const doctorProfile = user?.medecinProfile || user?.kineProfile || user?.orthophonisteProfile || 
                         user?.psychologueProfile || user?.doctor_profile || user?.medecin_profile || 
                         user?.kine_profile || user?.orthophoniste_profile || user?.psychologue_profile || {};
    const generalProfile = user?.profile || {};
    
    // Normalize specialty to a simple string (handles array or JSON-like string)
    let fixedSpecialty = doctorProfile.specialty;
    if (Array.isArray(fixedSpecialty)) {
      fixedSpecialty = fixedSpecialty[0] || "";
    } else if (typeof fixedSpecialty === 'string') {
      const t = fixedSpecialty.trim();
      if ((t.startsWith('[') && t.endsWith(']')) || (t.startsWith('{') && t.endsWith('}'))) {
        try {
          const parsed = JSON.parse(t.replace(/'/g, '"'));
          if (Array.isArray(parsed)) fixedSpecialty = parsed[0] || '';
        } catch (_) {
          // Fallback: strip brackets/quotes and take first token
          fixedSpecialty = t
            .replace(/^\[/, '')
            .replace(/\]$/, '')
            .split(',')[0]
            .replace(/^\s*\"|\"\s*$/g, '')
            .trim();
        }
      }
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
    
    // Parse diplomes (support both 'diplomes' and legacy 'diplomas')
    let diplomesArray = [];
    const rawDiplReset = doctorProfile.diplomes ?? doctorProfile.diplomas;
    if (rawDiplReset) {
      if (typeof rawDiplReset === 'string') {
        try {
          diplomesArray = JSON.parse(rawDiplReset);
        } catch (e) {
          diplomesArray = [rawDiplReset];
        }
      } else if (Array.isArray(rawDiplReset)) {
        diplomesArray = rawDiplReset;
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
      specialty: fixedSpecialty || "",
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
      moyens_transport: normalizeToAuthTransport(moyensTransportArray),
      moyens_paiement: normalizeToAuthPayment(moyensPaiementArray),
      informations_pratiques: doctorProfile.informations_pratiques || orgProfile.informations_pratiques || "",
      contact_urgence: doctorProfile.contact_urgence || orgProfile.contact_urgence || "",
      services_description: orgProfile.services_description || "",
      org_presentation: orgProfile.org_presentation || "",
    });
    // Avatar fallback: prefer explicit profile image, else first gallery image, else general profile image
    try {
      let rawAvatar = doctorProfile.profile_image || doctorProfile.image || doctorProfile.photo || "";
      if (!rawAvatar) {
        let gi0 = "";
        if (doctorProfile.imgs) {
          if (Array.isArray(doctorProfile.imgs)) gi0 = doctorProfile.imgs[0] || "";
          else if (typeof doctorProfile.imgs === 'string') {
            try { const p = JSON.parse(doctorProfile.imgs); gi0 = Array.isArray(p) ? (p[0] || "") : ""; } catch {}
          }
        }
        if (!gi0 && doctorProfile.gallery) {
          if (Array.isArray(doctorProfile.gallery)) gi0 = doctorProfile.gallery[0] || "";
          else if (typeof doctorProfile.gallery === 'string') {
            try { const p = JSON.parse(doctorProfile.gallery); gi0 = Array.isArray(p) ? (p[0] || "") : ""; } catch {}
          }
        }
        rawAvatar = gi0 || generalProfile.profile_image || generalProfile.image || generalProfile.photo || "";
      }
      setAvatarUrl(rawAvatar || "");
    } catch (_) {
      setAvatarUrl(generalProfile.profile_image || "");
    }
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
      onChange("moyens_transport", normalizeToAuthTransport(currentTransports.filter(t => t !== transport)));
    } else {
      onChange("moyens_transport", normalizeToAuthTransport([...currentTransports, transport]));
    }
  };

  // Helper function to handle payment methods
  const handlePaymentToggle = (payment) => {
    const currentPayments = form.moyens_paiement || [];
    const isSelected = currentPayments.includes(payment);
    
    if (isSelected) {
      onChange("moyens_paiement", normalizeToAuthPayment(currentPayments.filter(p => p !== payment)));
    } else {
      onChange("moyens_paiement", normalizeToAuthPayment([...currentPayments, payment]));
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
      // 1) Upload avatar if changed (non-blocking on error)
      if (avatarFile) {
        try {
          const fd = new FormData();
          fd.append("image", avatarFile);
          await api.post("/professional/profile/update-image", fd, {
            headers: { "Content-Type": "multipart/form-data" },
          });
        } catch (imgErr) {
          console.warn("Avatar upload failed; continuing with profile update", imgErr);
          toast.warn("La photo n'a pas été mise à jour, mais le profil sera enregistré.");
        }
      }

      // 2) Prepare update payload
      // Sanitize arrays (deduplicate, trim)
      const uniqClean = (arr) => Array.from(new Set((arr || []).map((s) => String(s).trim()))).filter(Boolean);
      const payload = {
        name: form.name?.trim(),
        email: form.email?.trim(),
        phone: form.phone?.trim() || null,
        experience_years: form.experience_years,
        horaire_start: form.horaire_start,
        horaire_end: form.horaire_end,
        address: form.address,
        ville: form.ville,
        presentation: form.presentation,
        additional_info: form.additional_info,
        diplomes: JSON.stringify(form.diplomes || []),
        experiences: JSON.stringify(form.experiences || []),
        disponible: form.disponible,
        absence_end_date: form.absence_end_date || null,
        jours_disponibles: JSON.stringify(uniqClean(form.jours_disponibles)),
        moyens_transport: JSON.stringify(normalizeToAuthTransport(uniqClean(form.moyens_transport))),
        moyens_paiement: JSON.stringify(normalizeToAuthPayment(uniqClean(form.moyens_paiement))),
        informations_pratiques: form.informations_pratiques,
        contact_urgence: form.contact_urgence,
      };

      if (form.password) {
        payload.password = form.password;
        payload.password_confirmation = form.password_confirmation;
      }

      // 3) Perform update; if it fails, stop here
      let updateSucceeded = false;
      try {
        await api.post("/professional/profile/update", payload);
        updateSucceeded = true;
      } catch (updErr) {
        // Fallback: if backend returned 500 but update actually persisted, treat as success
        try {
          const { data: after } = await api.get("/professional/profile");
          const prof = after?.medecinProfile || after?.kineProfile || after?.orthophonisteProfile || after?.psychologueProfile ||
                       after?.doctor_profile || after?.medecin_profile || after?.kine_profile || after?.orthophoniste_profile || after?.psychologue_profile || {};
          let looksUpdated = false;
          try {
            // Simple scalar checks
            if (payload.presentation != null && prof.presentation === payload.presentation) looksUpdated = true;
            if (payload.ville != null && prof.ville === payload.ville) looksUpdated = true;
            if (payload.address != null && prof.adresse === payload.address) looksUpdated = true;
            if (payload.horaire_start != null && prof.horaire_start === payload.horaire_start) looksUpdated = true;
            if (payload.horaire_end != null && prof.horaire_end === payload.horaire_end) looksUpdated = true;
            if (payload.contact_urgence != null && prof.contact_urgence === payload.contact_urgence) looksUpdated = true;

            // Helper to parse arrays safely
            const parseMaybeJsonArray = (input) => {
              if (!input) return [];
              if (Array.isArray(input)) return input;
              if (typeof input === 'string') {
                try { const p = JSON.parse(input); return Array.isArray(p) ? p : []; } catch { return []; }
              }
              return [];
            };
            const arrEq = (a, b) => {
              try {
                if (!Array.isArray(a) || !Array.isArray(b)) return false;
                if (a.length !== b.length) return false;
                return JSON.stringify(a) === JSON.stringify(b);
              } catch { return false; }
            };

            // Compare JSON fields
            const diplPayload = parseMaybeJsonArray(payload.diplomes);
            const diplProf = parseMaybeJsonArray(prof.diplomes);
            if (diplPayload.length && arrEq(diplPayload, diplProf)) looksUpdated = true;

            const expPayload = parseMaybeJsonArray(payload.experiences);
            const expProf = parseMaybeJsonArray(prof.experiences);
            if (expPayload.length && arrEq(expPayload, expProf)) looksUpdated = true;

            const joursPayload = parseMaybeJsonArray(payload.jours_disponibles);
            const joursProf = parseMaybeJsonArray(prof.jours_disponibles);
            if (joursPayload.length && arrEq(joursPayload, joursProf)) looksUpdated = true;

            const mtPayload = parseMaybeJsonArray(payload.moyens_transport);
            const mtProf = parseMaybeJsonArray(prof.moyens_transport);
            if (mtPayload.length && arrEq(mtPayload, mtProf)) looksUpdated = true;

            const mpPayload = parseMaybeJsonArray(payload.moyens_paiement);
            const mpProf = parseMaybeJsonArray(prof.moyens_paiement);
            if (mpPayload.length && arrEq(mpPayload, mpProf)) looksUpdated = true;
          } catch (_) {}
          if (looksUpdated) {
            setUser(after);
            toast.success("Profil mis à jour avec succès.");
            navigate("/doc");
            return;
          }
        } catch (_) {}
        const msg = updErr?.response?.data?.message || "Échec de la mise à jour du profil.";
        toast.error(msg);
        return; // bail out early; finally will run to reset saving
      }

      // 4) Try to refresh profile; failure should not cancel success
      try {
        const { data } = await api.get("/professional/profile");
        setUser(data);
        // Prefer professional profile image (any role), fallback to first gallery image, then general profile image
        try {
          const prof = data?.medecinProfile || data?.kineProfile || data?.orthophonisteProfile || data?.psychologueProfile ||
                       data?.doctor_profile || data?.medecin_profile || data?.kine_profile || data?.orthophoniste_profile || data?.psychologue_profile || {};
          let rawAvatar = prof.profile_image || prof.image || prof.photo || "";
          if (!rawAvatar) {
            let gi0 = "";
            if (prof.imgs) {
              if (Array.isArray(prof.imgs)) gi0 = prof.imgs[0] || "";
              else if (typeof prof.imgs === 'string') {
                try { const p = JSON.parse(prof.imgs); gi0 = Array.isArray(p) ? (p[0] || "") : ""; } catch {}
              }
            }
            if (!gi0 && prof.gallery) {
              if (Array.isArray(prof.gallery)) gi0 = prof.gallery[0] || "";
              else if (typeof prof.gallery === 'string') {
                try { const p = JSON.parse(prof.gallery); gi0 = Array.isArray(p) ? (p[0] || "") : ""; } catch {}
              }
            }
            rawAvatar = gi0 || data?.profile?.profile_image || data?.profile?.image || data?.profile?.photo || "";
          }
          setAvatarUrl(rawAvatar || "");
        } catch (_) {
          setAvatarUrl(data?.profile?.profile_image || "");
        }
      } catch (refreshErr) {
        console.warn("Profile refresh failed after update", refreshErr);
      }

      if (updateSucceeded) {
        toast.success("Profil mis à jour avec succès.");
        navigate("/doc");
      }
    } catch (e) {
      // This catch should be rare now; most failures handled above
      console.error("Unexpected error during save:", e);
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
                    <div className="w-full h-full rounded-full bg-gray-100 overflow-hidden">
                      <img
                        src={avatarUrl ? resolveImageUrl(avatarUrl) : placeholderNoImg}
                        alt="Photo de profil"
                        className="w-full h-full object-cover"
                        onError={(e) => { e.currentTarget.src = placeholderNoImg; }}
                      />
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

        {/* Galerie du cabinet */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <FaImage className="text-blue-600" />
              Galerie du cabinet
            </h2>
            {/* Empty state (view mode) */}
            {!isEditing && (!Array.isArray(galleryImgs) || galleryImgs.length === 0) && (
              <div className="flex flex-col items-start gap-3 text-sm text-gray-600">
                <div>Aucune photo du cabinet pour le moment.</div>
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="inline-flex items-center px-3 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700"
                >
                  Ajouter des photos
                </button>
              </div>
            )}
            {/* Grid view */}
            {!isEditing && Array.isArray(galleryImgs) && galleryImgs.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                {galleryImgs.slice(0, MAX_GALLERY_SLOTS).map((img, i) => (
                  <div key={i} className="w-full h-24 sm:h-28 bg-gray-100 rounded-lg overflow-hidden">
                    <img
                      src={resolveImageUrl(img)}
                      alt={`Photo ${i+1}`}
                      className="w-full h-full object-cover"
                      onError={(e) => { e.currentTarget.src = placeholderNoImg; }}
                    />
                  </div>
                ))}
              </div>
            )}

            {/* Edit mode: 6 fixed slots with delete/replace */}
            {isEditing && (
              <div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                  {Array.from({ length: MAX_GALLERY_SLOTS }).map((_, i) => {
                    const existing = galleryImgs[i];
                    const replacingFile = slotUploads[i];
                    const markedDelete = slotDeletes.has(i);
                    let previewSrc = '';
                    if (replacingFile) previewSrc = URL.createObjectURL(replacingFile);
                    else if (existing) previewSrc = resolveImageUrl(existing);
                    return (
                      <div key={i} className="flex flex-col items-center">
                        <div className={`relative w-full h-24 sm:h-28 rounded-lg overflow-hidden flex items-center justify-center ${previewSrc ? 'bg-black/5' : 'bg-gray-50 border-2 border-dashed border-gray-200'}`}>
                          {previewSrc ? (
                            <img
                              src={previewSrc}
                              alt={`Slot ${i+1}`}
                              className="w-full h-full object-cover"
                              onError={(e) => { e.currentTarget.src = placeholderNoImg; }}
                            />
                          ) : (
                            <img
                              src={placeholderNoImg}
                              alt={`Slot ${i+1}`}
                              className="w-full h-full object-cover opacity-70"
                              onError={(e) => { e.currentTarget.src = placeholderNoImg; }}
                            />
                          )}
                          <div className="absolute top-1 right-1 flex gap-1">
                            <button
                              type="button"
                              onClick={() => triggerSlotReplace(i)}
                              className="p-1.5 rounded bg-white/90 hover:bg-white text-gray-700 shadow ring-1 ring-gray-200"
                              title="Remplacer/ajouter"
                            >
                              <FaSyncAlt className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSlotDeleteToggle(i)}
                              className={`p-1.5 rounded ${markedDelete ? 'bg-red-600 text-white' : 'bg-white/90 hover:bg-white text-gray-700'} shadow ring-1 ring-gray-200`}
                              title={markedDelete ? 'Annuler suppression' : 'Supprimer'}
                            >
                              <FaTrash className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        {markedDelete && (
                          <div className="mt-1 text-xs font-semibold text-red-600">Supprimée</div>
                        )}
                      </div>
                    );
                  })}
                </div>
                {/* hidden input for slot replace */}
                <input
                  ref={slotFileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={onSlotFilePicked}
                />
                {haveGalleryChanges() && (
                  <div className="mt-4 flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={resetGalleryEdits}
                      className="px-4 py-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200"
                    >
                      Annuler
                    </button>
                    <button
                      type="button"
                      onClick={saveGalleryChanges}
                      disabled={uploadingGallery}
                      className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      {uploadingGallery ? 'Enregistrement...' : 'Enregistrer la galerie'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </motion.div>
        <div className="grid grid-cols-1 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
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
              {!form.experience_years && !form.address && (
                <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-center">
                    <FaStethoscope className="text-blue-600 mr-3" />
                    <div>
                      <h3 className="font-semibold text-blue-800">Complétez votre profil professionnel</h3>
                      <p className="text-blue-600 text-sm mt-1">
                        Cliquez sur "Modifier" pour ajouter vos informations professionnelles (expérience, adresse, etc.)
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
              {/* Practical Information Section */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                  <FaCertificate className="mr-2 text-blue-500" />
                  Informations pratiques
                </label>
                <textarea
                  value={form.informations_pratiques}
                  onChange={(e) => onChange("informations_pratiques", e.target.value)}
                  disabled={!isEditing}
                  rows={3}
                  className={`w-full px-4 py-3 rounded-xl border transition-all resize-none ${
                    isEditing
                      ? "border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      : "border-gray-200 bg-gray-50"
                  }`}
                  placeholder="Accès, stationnement, consignes pratiques, langues parlées, etc."
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                    <FaAward className="mr-2 text-yellow-500" />
                    Spécialité
                  </label>
                  <div className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50">
                    {Array.isArray(form.specialty) 
                      ? (form.specialty[0] || "Spécialité non renseignée")
                      : (form.specialty || "Spécialité non renseignée")}
                  </div>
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
                {/* Working days */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                    <FaCalendarAlt className="mr-2 text-green-600" />
                    Jours de travail
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {daysOfWeek.map((d) => {
                      const active = (form.jours_disponibles || []).includes(d.value);
                      return (
                        <button
                          key={d.value}
                          type="button"
                          onClick={() => isEditing && handleWorkingDayToggle(d.value)}
                          className={`px-3 py-2 rounded-full text-sm border transition-all ${
                            active
                              ? 'bg-green-100 text-green-700 border-green-300'
                              : 'bg-gray-50 text-gray-700 border-gray-300'
                          } ${!isEditing ? 'cursor-not-allowed opacity-70' : 'hover:shadow-sm'}`}
                          title={active ? 'Retirer' : 'Ajouter'}
                        >
                          {d.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Transport methods */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Moyens de transport</label>
                  <div className="flex flex-wrap gap-2">
                    {transportOptions.map((t) => {
                      const active = (form.moyens_transport || []).includes(t);
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={() => isEditing && handleTransportToggle(t)}
                          className={`px-3 py-2 rounded-full text-sm border transition-all ${
                            active
                              ? 'bg-blue-100 text-blue-700 border-blue-300'
                              : 'bg-gray-50 text-gray-700 border-gray-300'
                          } ${!isEditing ? 'cursor-not-allowed opacity-70' : 'hover:shadow-sm'}`}
                        >
                          {t}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Payment methods */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Moyens de paiement</label>
                  <div className="flex flex-wrap gap-2">
                    {paymentOptions.map((p) => {
                      const active = (form.moyens_paiement || []).includes(p);
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() => isEditing && handlePaymentToggle(p)}
                          className={`px-3 py-2 rounded-full text-sm border transition-all ${
                            active
                              ? 'bg-indigo-100 text-indigo-700 border-indigo-300'
                              : 'bg-gray-50 text-gray-700 border-gray-300'
                          } ${!isEditing ? 'cursor-not-allowed opacity-70' : 'hover:shadow-sm'}`}
                        >
                          {p}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Emergency contact */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Contact d'urgence</label>
                  <input
                    type="text"
                    value={form.contact_urgence || ''}
                    onChange={(e) => onChange('contact_urgence', e.target.value)}
                    disabled={!isEditing}
                    className={`w-full px-4 py-3 rounded-xl border transition-all ${
                      isEditing
                        ? 'border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent'
                        : 'border-gray-200 bg-gray-50'
                    }`}
                    placeholder="Téléphone ou contact d'urgence"
                  />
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

                  {isEditing && (
                    <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
                      <input
                        type="text"
                        value={newDiplome.nom}
                        onChange={(e) => setNewDiplome((p) => ({ ...p, nom: e.target.value }))}
                        className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-500"
                        placeholder="Intitulé du diplôme"
                      />
                      <input
                        type="text"
                        value={newDiplome.universite}
                        onChange={(e) => setNewDiplome((p) => ({ ...p, universite: e.target.value }))}
                        className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-500"
                        placeholder="Université / Établissement"
                      />
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newDiplome.annee}
                          onChange={(e) => setNewDiplome((p) => ({ ...p, annee: e.target.value }))}
                          className="flex-1 px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-500"
                          placeholder="Année"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!newDiplome.nom?.trim()) return toast.error("Veuillez saisir l'intitulé du diplôme");
                            const next = Array.isArray(form.diplomes) ? [...form.diplomes] : [];
                            next.push({ ...newDiplome });
                            onChange('diplomes', next);
                            setNewDiplome({ nom: '', universite: '', annee: '' });
                          }}
                          className="px-4 py-3 rounded-xl bg-blue-600 text-white hover:bg-blue-700"
                        >
                          Ajouter
                        </button>
                      </div>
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

                  {isEditing && (
                    <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={newExperience.poste}
                        onChange={(e) => setNewExperience((p) => ({ ...p, poste: e.target.value }))}
                        className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-500"
                        placeholder="Poste / Fonction"
                      />
                      <input
                        type="text"
                        value={newExperience.etablissement}
                        onChange={(e) => setNewExperience((p) => ({ ...p, etablissement: e.target.value }))}
                        className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-500"
                        placeholder="Établissement"
                      />
                      <input
                        type="text"
                        value={newExperience.ville}
                        onChange={(e) => setNewExperience((p) => ({ ...p, ville: e.target.value }))}
                        className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-500"
                        placeholder="Ville"
                      />
                      <input
                        type="text"
                        value={newExperience.periode}
                        onChange={(e) => setNewExperience((p) => ({ ...p, periode: e.target.value }))}
                        className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-500"
                        placeholder="Période (ex: 2018 - 2022)"
                      />
                      <div className="md:col-span-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            if (!newExperience.poste?.trim()) return toast.error('Veuillez saisir un poste');
                            const next = Array.isArray(form.experiences) ? [...form.experiences] : [];
                            next.push({ ...newExperience });
                            onChange('experiences', next);
                            setNewExperience({ poste: '', etablissement: '', ville: '', periode: '', description: '' });
                          }}
                          className="px-4 py-3 rounded-xl bg-green-600 text-white hover:bg-green-700"
                        >
                          Ajouter l'expérience
                        </button>
                      </div>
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
                      Le mode vacances masque votre profil des résultats de recherche. Vous pouvez programmer une réactivation automatique à une date spécifique.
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

            {/* Danger Zone: Permanent Delete */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-2xl font-bold text-gray-800 mb-6">Zone dangereuse</h2>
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
