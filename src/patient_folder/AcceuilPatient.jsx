import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Card as MTCard,
  CardHeader as MTCardHeader,
  CardBody as MTCardBody,
  CardFooter as MTCardFooter,
  Typography as MTTypography,
  Button as MTButton,
  Tooltip as MTTooltip,
  IconButton as MTIconButton,
} from "@material-tailwind/react";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import AppointmentBooking from "./AppointmentBooking";
import {
  FaUser,
  FaPen,
  FaNotesMedical,
  FaFileAlt,
  FaBriefcaseMedical,
  FaFileMedical,
  FaCalendarAlt,
  FaCog,
  FaSignOutAlt,
  FaMapMarkerAlt,
  FaStar,
  FaStethoscope,
  FaHospital,
  FaPills,
  FaHeartbeat,
  FaBell,
  FaSearch,
  FaHistory,
  FaClinicMedical,
  FaChevronRight,
  FaFilter,
  FaPhone,
  FaBookmark,
  FaSpinner,
  FaHeart,
  FaBars,
  FaTimes,
  FaCheck,
  FaQrcode,
  FaBaby,
  FaVenus,
  FaEye,
  FaBone,
  FaBrain,
  FaUserNurse,
  FaToilet,
  FaChevronUp,
  FaUserMd,
} from "react-icons/fa";
import {
  MdDashboard,
  MdLocalHospital,
  MdHealthAndSafety,
  MdFamilyRestroom,
} from "react-icons/md";
import {
  BsClock,
  BsCalendarCheck,
  BsBriefcaseMedical,
  BsBuilding,
} from "react-icons/bs";
import { BiPlusMedical } from "react-icons/bi";
import api from "../api";
import { toast } from "react-toastify";
import {
  Card as UICard,
  CardHeader,
  CardTitle,
  CardContent,
} from "../components/ui/card";
import AnnouncementsFeed from "./components/AnnouncementsFeed";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import Slider from "react-slick";
import { motion, AnimatePresence } from "framer-motion";
import { RxHamburgerMenu } from "react-icons/rx"; // Add this import at the top

import RendezVousCard from "./components/RendezVousCard";
import EditAppointmentForm from "./components/EditAppointmentForm";
import DoctorAppointmentModal from "./components/DoctorAppointmentModal";

// Hoisted helper: resolve relative storage URLs to absolute (robust)
function resolveImageUrl(path) {
  if (!path) return "";
  let raw = String(path).replace(/\\/g, "/").trim();
  // Local previews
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

const SidebarButton = ({ active, icon, label, onClick }) => (
  <button
    className={`w-full flex items-center gap-2 px-4 py-3 rounded-xl font-medium transition-all ${
      active
        ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md"
        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
    }`}
    onClick={onClick}
    type="button"
  >
    {icon}
    <span className="hidden md:block font-medium">{label}</span>
  </button>
);

const navTabs = [
  {
    key: "dashboard",
    label: "Tableau de bord",
    icon: <MdDashboard className="w-6 h-6" />,
  },
  {
    key: "appointments",
    label: "Mes rendez-vous",
    icon: <FaCalendarAlt className="w-6 h-6" />,
  },
  {
    key: "family",
    label: "Famille",
    icon: <MdFamilyRestroom className="w-6 h-6" />,
  },
];

const specialtyIcons = {
  Cardiologie: <FaHeartbeat className="h-5 w-5 text-red-500" />,
  Dermatologie: <FaUser className="h-5 w-5 text-pink-400" />,
  Pédiatrie: <FaBaby className="h-5 w-5 text-yellow-400" />,
  Gynécologie: <FaVenus className="h-5 w-5 text-pink-600" />,
  Ophtalmologie: <FaEye className="h-5 w-5 text-blue-400" />,
  Orthopédie: <FaBone className="h-5 w-5 text-gray-500" />,
  Neurologie: <FaBrain className="h-5 w-5 text-purple-500" />,
  Psychiatrie: <FaUserNurse className="h-5 w-5 text-indigo-500" />,
  Urologie: <FaToilet className="h-5 w-5 text-blue-700" />,
  Gastroentérologie: <FaBriefcaseMedical className="h-5 w-5 text-green-500" />,
  default: <FaBriefcaseMedical className="h-5 w-5 text-blue-500" />,
};

const AcceuilPatient = () => {
  const navigate = useNavigate();
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [doctors, setDoctors] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    current_password: "",
    new_password: "",
    new_password_confirmation: "",
  });
  const [showAppointmentModal, setShowAppointmentModal] = useState(false);
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  const [tabLoading, setTabLoading] = useState(false);
  const [familyMembers, setFamilyMembers] = useState([]);
  const [medicalHistory, setMedicalHistory] = useState([]);
  const [showAllDoctors, setShowAllDoctors] = useState(false);
  const [error, setError] = useState(null);
  const [showAllFilters, setShowAllFilters] = useState(false);
  const [appointmentFilter, setAppointmentFilter] = useState("all");
  const [appointmentSearch, setAppointmentSearch] = useState("");
  const [availableHours, setAvailableHours] = useState([]);
  const [editingAppointment, setEditingAppointment] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [bookingDialog, setBookingDialog] = useState({ isOpen: false, doctor: null });
  const [showAllOrganizations, setShowAllOrganizations] = useState(false);
  const [specialties, setSpecialties] = useState([
    "Cardiologie",
    "Dermatologie",
    "Pédiatrie",
    "Gynécologie",
    "Ophtalmologie",
    "Orthopédie",
    "Neurologie",
    "Psychiatrie",
    "Urologie",
    "Gastroentérologie",
  ]);
  const [orgTypes, setOrgTypes] = useState([
    "clinique",
    "pharmacie",
    "parapharmacie",
    "centre_radiologie",
    "labo_analyse",
  ]);
  const [tabData, setTabData] = useState({
    appointments: { loaded: false, loading: false },
    family: { loaded: false, loading: false },
    history: { loaded: false, loading: false },
    profile: { loaded: false, loading: false },
  });
  const [favoritesDoctors, setFavoritesDoctors] = useState([]);
  const [mobileNavOpen, setMobileNavOpen] = useState(false); // Add this state
  const [annonces, setAnnonces] = useState([]);
  const [showAllSpecialties, setShowAllSpecialties] = useState(false); // Add this state
  const [showWelcomePopup, setShowWelcomePopup] = useState(true); // Welcome popup state

  // Derived avatar and initial
  const avatarUrl = resolveImageUrl(
    userProfile?.profile?.profile_image || userProfile?.profile_image || ""
  );
  const userInitial =
    (userProfile?.name && userProfile.name.charAt(0).toUpperCase()) || "U";

  // Initial data load (run requests concurrently for speed)
  useEffect(() => {
    let mounted = true;
    const abortController = new AbortController();

    const fetchInitialData = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          window.location.href = "/auth";
          return;
        }

        // Run all in parallel with abort signal
        const [
          profileRes,
          doctorsRes,
          orgsRes,
          notifRes,
          appointmentsRes,
          annoncesRes,
        ] = await Promise.allSettled([
          api.get("/user/profile", { signal: abortController.signal }),
          api.get("/medecins", { signal: abortController.signal }),
          api.get("/organizations", { signal: abortController.signal }),
          api.get("/notifications", { signal: abortController.signal }),
          api.get("/appointments", { signal: abortController.signal }),
          api.get("/annonces", { signal: abortController.signal }),
        ]);

        if (!mounted) return;

        if (profileRes.status === "fulfilled") {
          setUserProfile(profileRes.value.data);
        } else if (mounted) {
          setUserProfile({
            name: "Utilisateur",
            email: "",
            role_name: "patient",
          });
        }

        if (mounted) {
          setDoctors(
            doctorsRes.status === "fulfilled" ? doctorsRes.value.data || [] : []
          );
          setOrganizations(
            orgsRes.status === "fulfilled" ? orgsRes.value.data || [] : []
          );
          setNotifications(
            notifRes.status === "fulfilled" ? notifRes.value.data || [] : []
          );
          setAppointments(
            appointmentsRes.status === "fulfilled" ? appointmentsRes.value.data || [] : []
          );

          // Show welcome popup for patients
          const isFirstLogin = !localStorage.getItem('hasSeenWelcome');
          if (isFirstLogin) {
            setShowWelcomeModal(true);
            localStorage.setItem('hasSeenWelcome', 'true');
          }
        }
      } catch (error) {
        console.error("Error fetching initial data:", error);
        if (error.response?.status === 401) {
          localStorage.removeItem("token");
          navigate("/auth");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchInitialData();

    return () => {
      mounted = false;
      abortController.abort();
    };
  }, []);

  // Auto-hide welcome popup after 5 seconds
  useEffect(() => {
    if (showWelcomePopup && userProfile?.name) {
      const timer = setTimeout(() => {
        setShowWelcomePopup(false);
      }, 5000);
      
      return () => clearTimeout(timer);
    }
  }, [showWelcomePopup, userProfile?.name]);

  // Tab-specific data loading
  const loadTabData = async (tab, abortSignal) => {
    // If data is already loaded for this tab, no need to fetch again
    if (tabData[tab]?.loaded) return;

    // If already loading, don't start another request
    if (tabData[tab]?.loading) return;

    // Update tab loading state
    setTabData((prev) => ({
      ...prev,
      [tab]: { ...prev[tab], loading: true },
    }));

    setTabLoading(true);

    try {
      switch (tab) {
        case "appointments":
          try {
            const response = await api.get("/appointments", {
              signal: abortSignal,
            });
            setAppointments(response.data || []);
          } catch (error) {
            if (error.name === "AbortError") return;
            console.error("Error loading appointments:", error);
            setAppointments([]);
          }
          break;

        case "family":
          try {
            const response = await api.get("/family-members", {
              signal: abortSignal,
            });
            setFamilyMembers(response.data || []);
          } catch (error) {
            if (error.name === "AbortError") return;
            console.error("Error loading family members:", error);
            setFamilyMembers([]);
          }
          break;

        case "history":
          try {
            const response = await api.get("/medical-history", {
              signal: abortSignal,
            });
            setMedicalHistory(response.data || []);
          } catch (error) {
            if (error.name === "AbortError") return;
            console.error("Error loading medical history:", error);
            setMedicalHistory([]);
          }
          break;

        case "profile":
          // If we already have user profile data, no need to fetch again
          if (!userProfile || Object.keys(userProfile).length === 0) {
            try {
              const response = await api.get("/user/profile", {
                signal: abortSignal,
              });
              setUserProfile(response.data);
            } catch (error) {
              if (error.name === "AbortError") return;
              console.error("Error loading user profile:", error);
              // Keep existing user profile if we have it
            }
          }
          break;
      }

      // Update tab data state to indicate the data is loaded
      setTabData((prev) => ({
        ...prev,
        [tab]: { loading: false, loaded: true },
      }));
    } catch (error) {
      if (error.name === "AbortError") return;
      console.error(`Error loading data for tab ${tab}:`, error);
    } finally {
      setTabLoading(false);
    }
  };

  // Effect to load data when tab changes
  useEffect(() => {
    if (activeTab !== "dashboard" && activeTab !== "settings") {
      const abortController = new AbortController();
      loadTabData(activeTab, abortController.signal);
      return () => {
        abortController.abort();
      };
    }
  }, [activeTab]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
  };

  const handleBookAppointment = (doctorId) => {
    const doctor = doctors.find((d) => d.id === doctorId);
    if (doctor) {
      setBookingDialog({
        isOpen: true,
        doctor,
      });
    }
  };

  // Keep only ONE copy of these helpers. Delete any duplicate definitions below.
  const parseSpecialties = (value) => {
    if (!value) return [];
    if (Array.isArray(value)) return value.filter(Boolean);
    if (typeof value === "string") {
      const t = value.trim();
      if (!t) return [];
      try {
        if (
          (t.startsWith("[") && t.endsWith("]")) ||
          (t.startsWith("{") && t.endsWith("}"))
        ) {
          const json = JSON.parse(t.replace(/'/g, '"'));
          if (Array.isArray(json)) return json.filter(Boolean);
        }
      } catch (_) {}
      return t
        .split(/[;,|]/)
        .map((s) => s.trim())
        .filter(Boolean);
    }
    return [];
  };

  const getDoctorSpecialties = (doctor) =>
    parseSpecialties(
      doctor?.specialties ??
        doctor?.speciality ??
        doctor?.specialites ??
        doctor?.profile?.specialties ??
        doctor?.specialty
    );

  // NEW: go to doctor details
  const viewDoctorDetail = (doctorId) => {
    navigate(`/medecins/${doctorId}`);
  };

  const handleContactOrganization = async (orgId, orgName) => {
    try {
      await api.post("/contact-request", { organisation_id: orgId });

      toast.success(`Votre demande de contact avec ${orgName} a été envoyée`, {
        position: "top-right",
        autoClose: 4000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
      });
    } catch (err) {
      toast.error(`Impossible d'envoyer votre demande de contact`, {
        position: "top-right",
        autoClose: 4000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
      });
    }
  };

  const toggleFavoriteDoctor = (doctorId) => {
    setFavoritesDoctors((prev) => {
      if (prev.includes(doctorId)) {
        return prev.filter((id) => id !== doctorId);
      } else {
        return [...prev, doctorId];
      }
    });

    toast.success("Médecin ajouté à vos favoris", {
      position: "bottom-right",
      autoClose: 2000,
      hideProgressBar: true,
    });
  };

  const logout = async () => {
    try {
      await api.post("/logout");
      localStorage.removeItem("token");
      window.location.href = "/";
    } catch (err) {
      console.error("Error logging out:", err);
      // Even if API logout fails, clear token and redirect
      localStorage.removeItem("token");
      window.location.href = "/";
    }
  };

  // Filtering logic that works properly with specialty and type
  const filteredDoctors = doctors.filter((doctor) => {
    // Accept if doctor is a professional de santé:
    // - role_name/type/profile.role_name/profile.type includes "doctor", "médecin", "professionnel", "santé", "medecin", "specialiste"
    // - specialty/specialties exists
    const roleStrings = [
      doctor.role_name,
      doctor.role,
      doctor.type,
      doctor.profile?.role_name,
      doctor.profile?.type,
    ]
      .map((r) => (r || "").toLowerCase())
      .filter(Boolean);

    const isProfessional =
      roleStrings.some((r) =>
        [
          "doctor",
          "médecin",
          "medecin",
          "professionnel",
          "santé",
          "specialiste",
          "specialist",
        ].some((keyword) => r.includes(keyword))
      ) ||
      doctor.specialty ||
      doctor.specialties;

    if (!isProfessional) return false;

    // Existing search and filter logic
    const matchesSearch =
      (doctor.name &&
        doctor.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (doctor.specialty &&
        doctor.specialty.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (doctor.location &&
        doctor.location.toLowerCase().includes(searchTerm.toLowerCase()));

    const specs = getDoctorSpecialties(doctor);
    const matchesType =
      filterType === "all" ||
      specs.includes(filterType) ||
      (doctor.specialty && doctor.specialty === filterType) ||
      (doctor.specialty && doctor.specialty.toLowerCase() === filterType) ||
      (doctor.role && doctor.role.toLowerCase().includes(filterType)) ||
      (doctor.type && doctor.type.toLowerCase().includes(filterType)) ||
      // Match profile types
      (filterType === "medecin_profiles" && (doctor.role?.toLowerCase().includes("medecin") || doctor.specialty)) ||
      (filterType === "kine_profiles" && (doctor.role?.toLowerCase().includes("kine") || doctor.specialty?.toLowerCase().includes("kine"))) ||
      (filterType === "orthophoniste_profiles" && (doctor.role?.toLowerCase().includes("orthophoniste") || doctor.specialty?.toLowerCase().includes("orthophon"))) ||
      (filterType === "psychologue_profiles" && (doctor.role?.toLowerCase().includes("psychologue") || doctor.specialty?.toLowerCase().includes("psy")));

    return matchesSearch && matchesType;
  });

  const filteredOrganizations = organizations.filter((org) => {
    const matchesSearch =
      org.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      org.location?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (org.specialties &&
        org.specialties.some((s) =>
          s.toLowerCase().includes(searchTerm.toLowerCase())
        ));

    const matchesType =
      filterType === "all" || 
      (org.type && org.type === filterType) ||
      (org.type && org.type.toLowerCase() === filterType) ||
      // Match profile types for organizations
      (filterType === "medecin_profiles" && org.type?.toLowerCase().includes("medecin")) ||
      (filterType === "kine_profiles" && org.type?.toLowerCase().includes("kine")) ||
      (filterType === "orthophoniste_profiles" && org.type?.toLowerCase().includes("orthophoniste")) ||
      (filterType === "psychologue_profiles" && org.type?.toLowerCase().includes("psychologue"));

    return matchesSearch && matchesType;
  });

  // Function to format specialties from array to readable string
  const formatSpecialties = (specialtiesArray) => {
    if (!specialtiesArray || !Array.isArray(specialtiesArray)) return "";
    return specialtiesArray.join(" • ");
  };

  // Get the visible doctors based on showAllDoctors toggle
  const visibleDoctors = showAllDoctors
    ? filteredDoctors
    : filteredDoctors.slice(0, 3);

  // Get the visible organizations based on showAllOrganizations toggle
  const visibleOrganizations = showAllOrganizations
    ? filteredOrganizations
    : filteredOrganizations.slice(0, 3);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
        <motion.div
          className="text-center"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <div className="w-16 h-16 border-3 border-t-blue-600 border-blue-200 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 text-sm">
            Chargement...
          </p>
        </motion.div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
        <motion.div
          className="text-center max-w-md p-8 bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-white/50"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
        >
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-r from-red-100 to-pink-100 text-red-600 mb-8 shadow-lg">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-10 w-10"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <h2 className="text-3xl font-bold text-gray-800 mb-4">
            Une erreur est survenue
          </h2>
          <p className="text-gray-600 mb-8 text-lg">{error}</p>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => window.location.reload()}
            className="px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all transform hover:-translate-y-1 font-medium shadow-lg"
          >
            Réessayer
          </motion.button>
        </motion.div>
      </div>
    );
  }

  const getOrgIcon = (type) => {
    switch (type) {
      case "clinique":
        return FaHospital;
      case "pharmacie":
        return FaPills;
      case "centre_radiologie":
        return MdLocalHospital;
      case "labo_analyse":
        return BiPlusMedical;
      case "parapharmacie":
        return MdHealthAndSafety;
      default:
        return FaClinicMedical;
    }
  };

  const formatDate = (dateString) => {
    try {
      const date = new Date(dateString);
      return new Intl.DateTimeFormat("fr-FR", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }).format(date);
    } catch (e) {
      return dateString;
    }
  };

  // Enhanced dashboard content with smooth animations
  const renderDashboardContent = () => (
    <div className="space-y-8">
      {/* Welcome Header - Compact */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-6"
      >
        <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 border border-white/50 shadow-md">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center shadow-sm">
              <FaUser className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-base text-gray-700">
                <span className="font-semibold text-blue-600">{userProfile?.name || "Patient"}</span>
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Appointment Notifications */}
      {appointments.filter(appointment => appointment.status !== 'canceled' && appointment.status !== 'cancelled').length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-blue-600/5 to-indigo-600/5 rounded-2xl"></div>
          <div className="relative bg-white/90 backdrop-blur-sm border border-blue-100 rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300">
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-xl flex items-center justify-center shadow-lg">
                  <FaCalendarAlt className="w-6 h-6 text-white" />
                </div>
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-lg font-bold text-gray-900">
                    Rendez-vous à venir
                  </h3>
                  <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-semibold">
                    {appointments.filter(appointment => appointment.status !== 'canceled' && appointment.status !== 'cancelled').length} RDV
                  </span>
                </div>
                <div className="space-y-3">
                  {appointments.filter(appointment => appointment.status !== 'canceled' && appointment.status !== 'cancelled').slice(0, 2).map((appointment, idx) => (
                    <div key={idx} className="flex items-center space-x-3 p-3 bg-gradient-to-r from-blue-50/50 to-indigo-50/50 rounded-xl border border-blue-100/50">
                      <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                      <div className="flex-1">
                        <div className="text-sm font-semibold text-gray-900">
                          {new Date(appointment.date + 'T' + appointment.time).toLocaleDateString('fr-FR', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          })}
                        </div>
                        <div className="text-xs text-gray-600 mt-1">
                          <span className="font-medium text-blue-600">{appointment.time}</span>
                          {' • '}
                          <span className="font-medium">
                            {appointment.is_organization_appointment ? appointment.doctor_name : `Dr. ${appointment.doctor_name}`}
                          </span>
                        </div>
                      </div>
                      <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center shadow-sm">
                        <FaStethoscope className="w-4 h-4 text-blue-500" />
                      </div>
                    </div>
                  ))}
                </div>
                {appointments.filter(appointment => appointment.status !== 'canceled' && appointment.status !== 'cancelled').length > 2 && (
                  <button
                    onClick={() => handleTabChange("appointments")}
                    className="mt-4 w-full py-2 text-sm text-blue-600 hover:text-blue-800 font-semibold bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors duration-200"
                  >
                    Voir tous les rendez-vous ({appointments.filter(appointment => appointment.status !== 'canceled' && appointment.status !== 'cancelled').length})
                  </button>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          {
            label: "Tous mes RDV",
            value: appointments.length || 0,
            icon: <BsCalendarCheck className="w-7 h-7" />,
            color: "blue",
            gradient: "from-blue-500 to-blue-600",
            bgGradient: "from-blue-50 to-blue-100",
            cta: () => handleTabChange("appointments"),
            ctaLabel: "Voir tous mes rendez-vous",
          },
          {
            label: "RDV confirmés",
            value:
              appointments.filter((a) => a.status === "confirmed" || a.status === "scheduled").length || 0,
            icon: <FaStethoscope className="w-7 h-7" />,
            color: "green",
            gradient: "from-green-500 to-green-600",
            bgGradient: "from-green-50 to-green-100",
            cta: () => handleTabChange("appointments"),
            ctaLabel: "Gérer mes rendez-vous",
          },
        ].map((stat, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: index * 0.05 }}
            whileHover={{ y: -5, scale: 1.02 }}
            className={`group bg-gradient-to-br ${stat.bgGradient} rounded-2xl p-6 border border-white/50 shadow-lg hover:shadow-xl transition-all duration-300`}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-lg text-gray-800">
                {stat.label}
              </h3>
              <div className={`text-${stat.color}-600 group-hover:scale-110 transition-transform duration-300`}>
                {stat.icon}
              </div>
            </div>
            <div className={`text-4xl font-bold text-${stat.color}-600 mb-4`}>
              {stat.value}
            </div>
            <button
              onClick={stat.cta}
              className={`text-${stat.color}-600 hover:text-${stat.color}-800 text-sm font-medium transition-colors flex items-center group-hover:underline`}
            >
              {stat.ctaLabel}
              <FaChevronRight className="ml-1 h-3 w-3 transform group-hover:translate-x-1 transition-transform" />
            </button>
          </motion.div>
        ))}
      </div>

      {/* Filter Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
        className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-lg border border-white/50"
      >
        <div className="flex flex-col space-y-4">
          <div className="flex items-center font-semibold text-gray-800 mb-4">
            <FaFilter className="w-5 h-5 mr-3 text-blue-500" />
            Rechercher et filtrer
          </div>

          <div className="relative group">
            <input
              type="text"
              placeholder="Rechercher médecins, spécialités, établissements..."
              className="w-full py-4 pl-12 pr-12 text-gray-700 bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-300 focus:bg-white focus:shadow-lg transition-all duration-300"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <FaSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 group-focus-within:text-blue-500 transition-colors duration-300" />
            {searchTerm && (
              <motion.button
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setSearchTerm("")}
                className="absolute right-4 top-1/2 transform -translate-y-1/2 p-1 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors duration-200"
              >
                <FaTimes className="w-4 h-4 text-gray-500" />
              </motion.button>
            )}
          </div>

          <div className="flex flex-wrap gap-3 justify-center">
            {/* "Tous" button - always visible */}
            <motion.button
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setFilterType("all")}
              className={`px-6 py-3 rounded-xl text-sm font-medium transition-all duration-300 ${
                filterType === "all"
                  ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/25"
                  : "bg-white/80 text-gray-600 hover:bg-white hover:shadow-md border border-gray-200/50"
              }`}
            >
              Tous
            </motion.button>

            {/* Most common filters - always visible */}
            {["medecin generale", "pediatrie", "kine", "orthophoniste"].map((specialty, index) => (
              <motion.button
                key={specialty}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: (index + 1) * 0.05 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setFilterType(specialty)}
                className={`px-6 py-3 rounded-xl text-sm font-medium transition-all duration-300 ${
                  filterType === specialty
                    ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/25"
                    : "bg-white/80 text-gray-600 hover:bg-white hover:shadow-md border border-gray-200/50"
                }`}
              >
                {specialty === "medecin generale"
                  ? "Médecin Générale"
                  : specialty === "pediatrie"
                  ? "Pédiatrie"
                  : specialty === "kine"
                  ? "Kinésithérapie"
                  : specialty === "orthophoniste"
                  ? "Orthophonie"
                  : specialty}
              </motion.button>
            ))}

            {/* Show more/less button */}
            <motion.button
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowAllFilters(!showAllFilters)}
              className="px-6 py-3 rounded-xl text-sm font-medium transition-all duration-300 bg-gray-100/80 text-gray-700 hover:bg-gray-200/80 hover:shadow-md border border-gray-200/50 flex items-center gap-2"
            >
              {showAllFilters ? (
                <>
                  <FaChevronUp className="w-3 h-3" />
                  Voir moins
                </>
              ) : (
                <>
                  <FaFilter className="w-3 h-3" />
                  Plus de filtres
                </>
              )}
            </motion.button>

            {/* Additional filters - shown when expanded */}
            {showAllFilters && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                className="w-full flex flex-wrap gap-3 justify-center mt-3"
              >
                {/* Remaining specialty buttons */}
                {uniqueSpecialties
                  .filter(specialty => !["medecin generale", "pediatrie", "kine", "orthophoniste"].includes(specialty))
                  .map((specialty, index) => (
                    <motion.button
                      key={specialty}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setFilterType(specialty)}
                      className={`px-6 py-3 rounded-xl text-sm font-medium transition-all duration-300 ${
                        filterType === specialty
                          ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/25"
                          : "bg-white/80 text-gray-600 hover:bg-white hover:shadow-md border border-gray-200/50"
                      }`}
                    >
                      {specialty === "gynecologue"
                        ? "Gynécologie"
                        : specialty === "dermatologie"
                        ? "Dermatologie"
                        : specialty === "psychiatrie"
                        ? "Psychiatrie"
                        : specialty === "kine respiratoire"
                        ? "Kiné Respiratoire"
                        : specialty === "kine ortho"
                        ? "Kiné Orthopédique"
                        : specialty === "kine neuro"
                        ? "Kiné Neurologique"
                        : specialty === "ortho"
                        ? "Orthopédie"
                        : specialty === "psy clinique"
                        ? "Psychologie Clinique"
                        : specialty === "psy travail"
                        ? "Psychologie du Travail"
                        : specialty}
                    </motion.button>
                  ))}

                {/* Organization type buttons */}
                {uniqueOrgTypes.map((type, index) => (
                  <motion.button
                    key={type}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      delay: (index + uniqueSpecialties.filter(s => !["medecin generale", "pediatrie", "kine", "orthophoniste"].includes(s)).length) * 0.05,
                    }}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setFilterType(type)}
                    className={`px-6 py-3 rounded-xl text-sm font-medium transition-all duration-300 ${
                      filterType === type
                        ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/25"
                        : "bg-white/80 text-gray-600 hover:bg-white hover:shadow-md border border-gray-200/50"
                    }`}
                  >
                    {type === "medecin_profiles"
                      ? "Médecins"
                      : type === "kine_profiles"
                      ? "Kinésithérapeutes"
                      : type === "orthophoniste_profiles"
                      ? "Orthophonistes"
                      : type === "psychologue_profiles"
                      ? "Psychologues"
                      : type}
                  </motion.button>
                ))}
              </motion.div>
            )}

          </div>
        </div>
      </motion.div>

      {/* Médecins disponibles */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.2 }}
        className="mb-8"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900 flex items-center">
            <FaUserMd className="text-blue-600 mr-3" />
            Médecins disponibles
          </h2>
        </div>
        {filteredDoctors.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 text-center shadow-lg border border-white/50"
          >
            <div className="w-24 h-24 rounded-2xl bg-gradient-to-r from-blue-100 to-indigo-100 flex items-center justify-center mx-auto mb-6 shadow-lg">
              <FaStethoscope className="text-blue-500 w-12 h-12" />
            </div>
            <h3 className="text-2xl font-bold text-gray-800 mb-4">
              Aucun médecin trouvé
            </h3>
            <p className="text-gray-600 mb-8 max-w-md mx-auto text-lg">
              Aucun médecin ne correspond à vos critères de recherche. Essayez
              de modifier vos filtres.
            </p>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                setSearchTerm("");
                setFilterType("all");
              }}
              className="px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all transform hover:-translate-y-1 font-medium"
            >
              Réinitialiser les filtres
            </motion.button>
          </motion.div>
        ) : (
          <div className="overflow-x-auto py-4 px-2">
            <div
              className="flex gap-4"
              style={{
                minWidth: "100%",
                width: "max-content",
              }}
            >
              {filteredDoctors.map((doctor, idx) => (
                <motion.div
                  key={doctor.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: idx * 0.1 }}
                  whileHover={{ y: -4, scale: 1.02 }}
                  className="flex-shrink-0 w-full sm:w-[calc(20%-0.8rem)] md:w-[calc(20%-0.8rem)] max-w-xs bg-white/95 backdrop-blur-sm rounded-xl shadow-md border border-gray-100 hover:shadow-lg transition-all duration-300 relative"
                  style={{
                    minWidth: "200px",
                    width: "calc(100vw / 4 - 1rem)",
                    height: "240px",
                  }}
                >
                  {/* Favorite star - positioned near top-right */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavoriteDoctor(doctor.id);
                    }}
                    className={`absolute top-4 right-4 transition-all duration-200 z-10 ${
                      favoritesDoctors.includes(doctor.id)
                        ? 'text-yellow-400'
                        : 'text-gray-400 hover:text-yellow-400'
                    }`}
                  >
                    <FaStar className="w-4 h-4" />
                  </button>

                  <div className="flex flex-col items-center h-full p-5">
                    {/* Profile picture or initial */}
                    <div className="flex-shrink-0 mb-3">
                      {doctor.profile_image ? (
                        <img
                          src={resolveImageUrl(doctor.profile_image)}
                          alt={doctor.name}
                          className="w-20 h-20 rounded-full object-cover border-2 border-blue-100"
                        />
                      ) : (
                        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-2xl font-semibold">
                          {doctor.name?.charAt(0).toUpperCase() || "?"}
                        </div>
                      )}
                    </div>
                    
                    {/* Doctor info */}
                    <div className="flex-1 flex flex-col items-center text-center">
                      <h3 className="font-semibold text-gray-800 text-sm mb-1 line-clamp-1">
                        {doctor.name}
                      </h3>
                      <p className="text-xs text-blue-600 font-medium mb-2 line-clamp-1" title={doctor.specialty}>
                        {doctor.specialty && doctor.specialty.length > 25 
                          ? `${doctor.specialty.substring(0, 25)}...` 
                          : doctor.specialty}
                      </p>
                      
                      {/* Simplified info */}
                      <div className="flex items-center justify-center gap-2 mb-3">
                        {doctor.disponible && (
                          <span className="bg-green-50 text-green-700 px-2 py-1 rounded-md text-xs font-medium">
                            Disponible
                          </span>
                        )}
                      </div>
                    </div>
                    
                    {/* Action Buttons */}
                    <div className="flex-shrink-0 w-full flex gap-2">
                      <button
                        className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-3 py-2 rounded-lg text-xs font-medium hover:from-blue-700 hover:to-indigo-700 transition-all duration-200"
                        onClick={() => {
                          setBookingDialog({ 
                            isOpen: true, 
                            doctor: {
                              id: doctor.id,
                              name: doctor.name,
                              specialty: doctor.specialty
                            }
                          });
                        }}
                      >
                        Prendre RDV
                      </button>
                      <button
                        className="px-3 py-2 bg-gray-100 text-gray-600 rounded-lg text-xs font-medium hover:bg-gray-200 transition-all duration-200"
                        onClick={() => viewDoctorDetail(doctor.id)}
                      >
                        Profil
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </motion.section>

      {/* Organizations Section */}
      <motion.section
        className="mt-12"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.3 }}
      >
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-bold text-gray-900 flex items-center">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 flex items-center justify-center mr-4 shadow-lg">
              <BsBuilding className="text-white text-xl" />
            </div>
            Établissements de santé
          </h2>
        </div>
        {organizations.length === 0 ? (
          <div className="bg-white rounded-xl p-6 text-center shadow border border-gray-100">
            <div className="w-20 h-20 rounded-full bg-indigo-100 flex items-center justify-center mx-auto mb-4">
              <FaHospital className="w-10 h-10 text-indigo-300" />
            </div>
            <h3 className="text-xl font-semibold text-gray-800 mb-3">
              Aucun établissement trouvé
            </h3>
            <p className="text-gray-500 mb-6 max-w-md mx-auto">
              Aucun établissement disponible pour le moment.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto py-4 px-2">
            <div
              className="flex gap-4"
              style={{
                minWidth: "100%",
                width: "max-content",
              }}
            >
              {organizations.map((org, index) => (
              <motion.div
                key={org.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.1 }}
                whileHover={{ y: -5, scale: 1.02 }}
                className="flex-shrink-0 w-full sm:w-[calc(25%-0.75rem)] md:w-[calc(25%-0.75rem)] max-w-sm bg-white/95 backdrop-blur-sm rounded-xl shadow-md border border-gray-100 hover:shadow-lg transition-all duration-300 flex flex-col"
                style={{
                  minWidth: "280px",
                  width: "calc(100vw / 4 - 1rem)",
                  height: "380px",
                }}
              >
                {/* CardHeader */}
                <div className="relative rounded-t-xl overflow-hidden">
                  <img
                    src={
                      org.etablissement_image 
                        ? resolveImageUrl(org.etablissement_image)
                        : org.type === "clinique"
                        ? "/clinique.jpeg"
                        : org.type === "pharmacie"
                        ? "/p.jpg"
                        : org.type === "parapharmacie"
                        ? "/p.jpg"
                        : org.type === "centre_radiologie"
                        ? "/Centre.jpg"
                        : org.type === "labo_analyse"
                        ? "/akdital.jpg"
                        : "/clinique2.jpeg"
                    }
                    alt={org.name}
                    className="w-full h-48 object-cover"
                    onError={(e) => {
                      e.target.src = org.type === "clinique"
                        ? "/clinique.jpeg"
                        : org.type === "pharmacie"
                        ? "/p.jpg"
                        : org.type === "parapharmacie"
                        ? "/p.jpg"
                        : org.type === "centre_radiologie"
                        ? "/Centre.jpg"
                        : org.type === "labo_analyse"
                        ? "/akdital.jpg"
                        : "/clinique2.jpeg";
                      e.target.onerror = null;
                    }}
                  />
                  <div className="absolute inset-0 h-full w-full bg-gradient-to-tr from-transparent via-transparent to-black/60" />
                  <button
                    className="absolute top-4 right-4 rounded-full bg-blue-100 p-2 hover:bg-blue-200 transition"
                    title="Voir les détails"
                    onClick={() => navigate(`/etablissement/${org.id}`)}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      className="h-6 w-6 text-blue-600"
                    >
                      <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
                    </svg>
                  </button>
                </div>
                {/* CardBody */}
                <div className="p-5 flex-1 flex flex-col">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-lg font-medium text-blue-gray-900">
                      {org.name}
                    </span>
                    <span className="flex items-center gap-1.5 font-normal text-blue-gray-700">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        className="-mt-0.5 h-5 w-5 text-yellow-700"
                      >
                        <path
                          fillRule="evenodd"
                          d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.007 5.404.433c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.433 2.082-5.006z"
                          clipRule="evenodd"
                        />
                      </svg>
                      {org.rating || (Math.random() * 1.5 + 3.5).toFixed(1)}
                    </span>
                  </div>
                  <span className="text-gray-600 mb-2 block text-sm">
                    {org.description || 
                      (org.type === "clinique" 
                        ? `Clinique ${org.nom_clinique || org.name} - Services médicaux complets avec une équipe de ${org.nbr_personnel || 'plusieurs'} professionnels qualifiés.`
                        : org.type === "pharmacie"
                        ? `Pharmacie ${org.nom_pharmacie || org.name} - Médicaments, conseils pharmaceutiques et services de santé de proximité.`
                        : org.type === "parapharmacie"
                        ? `Parapharmacie ${org.nom_parapharmacie || org.name} - Produits de bien-être, cosmétiques et compléments alimentaires.`
                        : org.type === "centre_radiologie"
                        ? `Centre de radiologie ${org.nom_centre || org.name} - Imagerie médicale moderne et diagnostics précis.`
                        : org.type === "labo_analyse"
                        ? `Laboratoire d'analyses ${org.nom_labo || org.name} - Analyses biologiques et examens médicaux spécialisés.`
                        : "Établissement de santé moderne et équipé pour tous vos besoins médicaux."
                      )
                    }
                  </span>
                  <div className="group mt-6 flex flex-wrap items-center gap-2">
                    {/* Always show location icon with hover text */}
                    <span
                      className="relative flex items-center justify-center cursor-pointer rounded-full border border-gray-900/5 bg-gray-900/5 p-2 text-gray-900 transition-all"
                      title={org.location || "Adresse non spécifiée"}
                      style={{ minWidth: 36, minHeight: 36 }}
                    >
                      <FaMapMarkerAlt className="h-4 w-4" />
                      <span
                        className="absolute left-1/2 top-full z-10 -translate-x-1/2 mt-2 px-2 py-1 rounded bg-gray-900 text-white text-xs whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-all duration-200 scale-95 group-hover:scale-100"
                        style={{ minWidth: 80 }}
                      >
                        {org.location || "Adresse non spécifiée"}
                      </span>
                    </span>
                    {/* Show up to 2 specialties, with icon and hover text */}
                    {org.specialties &&
                      org.specialties
                        .slice(
                          0,
                          showAllSpecialties ? org.specialties.length : 2
                        )
                        .map((specialty, idx) => (
                          <span
                            key={idx}
                            className="relative flex items-center justify-center cursor-pointer rounded-full border border-gray-900/5 bg-gray-900/5 p-2 text-gray-900 transition-all"
                            title={specialty}
                            style={{ minWidth: 36, minHeight: 36 }}
                          >
                            {specialtyIcons[specialty] ||
                              specialtyIcons.default}
                            <span
                              className="absolute left-1/2 top-full z-10 -translate-x-1/2 mt-2 px-2 py-1 rounded bg-gray-900 text-white text-xs whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-all duration-200 scale-95 group-hover:scale-100"
                              style={{ minWidth: 80 }}
                            >
                              {specialty}
                            </span>
                          </span>
                        ))}
                    {/* More button if there are more specialties */}
                    {org.specialties &&
                      org.specialties.length > 2 &&
                      !showAllSpecialties && (
                        <button
                          className="relative flex items-center justify-center px-2 py-1 rounded-full bg-indigo-50 text-indigo-600 text-[10px] font-medium hover:bg-indigo-100 transition"
                          onClick={() => setShowAllSpecialties(true)}
                          style={{ minWidth: 36, minHeight: 36 }}
                        >
                          +{org.specialties.length - 2}
                          <span
                            className="absolute left-1/2 top-full z-10 -translate-x-1/2 mt-2 px-2 py-1 rounded bg-gray-900 text-white text-xs whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-all duration-200 scale-95 group-hover:scale-100"
                            style={{ minWidth: 80 }}
                          >
                            Voir tout
                          </span>
                        </button>
                      )}
                    {/* Hide button if showing all specialties */}
                    {org.specialties &&
                      org.specialties.length > 2 &&
                      showAllSpecialties && (
                        <button
                          className="relative flex items-center justify-center px-2 py-1 rounded-full bg-gray-100 text-gray-600 text-[10px] font-medium hover:bg-gray-200 transition"
                          onClick={() => setShowAllSpecialties(false)}
                          style={{ minWidth: 36, minHeight: 36 }}
                        >
                          Masquer
                          <span
                            className="absolute left-1/2 top-full z-10 -translate-x-1/2 mt-2 px-2 py-1 rounded bg-gray-900 text-white text-xs whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-all duration-200 scale-95 group-hover:scale-100"
                            style={{ minWidth: 80 }}
                          >
                            Masquer
                          </span>
                        </button>
                      )}
                  </div>
                </div>
                {/* CardFooter */}
                <div className="pt-3 px-5 pb-5">
                  <button
                    className="w-full py-3 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 transition"
                    onClick={() => navigate(`/etablissement/${org.id}`)}
                  >
                    Voir les détails
                  </button>
                </div>
              </motion.div>
              ))}
            </div>
          </div>
        )}
      </motion.section>

      {/* Announcements Section */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="mt-8"
      >
        <AnnouncementsFeed />
      </motion.div>
    </div>
  );

  // Filter appointments based on selected filter
  const getFilteredAppointments = () => {
    const now = new Date();
    let list;
    switch (appointmentFilter) {
      case "upcoming":
        list = appointments.filter(apt => {
          const aptDate = new Date(apt.date + 'T' + apt.time);
          return aptDate > now && !['canceled','cancelled'].includes(apt.status);
        });
        break;
      case "past":
        list = appointments.filter(apt => {
          const aptDate = new Date(apt.date + 'T' + apt.time);
          return aptDate <= now && !['canceled','cancelled'].includes(apt.status);
        });
        break;
      case "canceled":
        list = appointments.filter(apt => ['canceled','cancelled'].includes(apt.status));
        break;
      default:
        list = appointments.slice();
    }
    const term = (appointmentSearch || '').toLowerCase().trim();
    if (term) {
      const startsWithAnyWord = (text) => {
        const t = (text || '').toLowerCase();
        if (!t) return false;
        if (t.startsWith(term)) return true;
        return t.split(/\s+|[.,;:!()\[\]{}\-_/\\]/).some(w => w && w.startsWith(term));
      };
      list = list.filter(a =>
        startsWithAnyWord(a.doctor_name) ||
        startsWithAnyWord(a.reason) ||
        startsWithAnyWord(a.date) ||
        startsWithAnyWord(a.time)
      );
    }
    // Sort by date+time DESC (latest on top)
    list.sort((a,b) => {
      const ta = new Date(`${a.date}T${a.time}`).getTime() || 0;
      const tb = new Date(`${b.date}T${b.time}`).getTime() || 0;
      return tb - ta;
    });
    return list;
  };

  // Handle edit appointment
  const handleEditAppointment = async (appointment) => {
    try {
      // Fetch available hours for the doctor
      const response = await api.get(`/doctors/${appointment.doctor_id}/available-hours?date=${appointment.date}`);
      setAvailableHours(response.data);
      setEditingAppointment(appointment);
    } catch (error) {
      toast.error("Erreur lors du chargement des créneaux disponibles");
    }
  };

  const generateAppointmentQR = async (appointment) => {
    try {
      // Import QR code generator dynamically
      const { generateUserQRCode } = await import('../utils/qrCodeGenerator');
      
      // Create appointment data
      const appointmentData = {
        id: appointment.id,
        doctor_name: appointment.doctor_name,
        date: formatDate(appointment.date),
        time: appointment.time,
        reason: appointment.reason,
        status: appointment.status,
        patient_name: userProfile?.name || 'Patient',
        type: 'appointment'
      };
      
      // Generate QR code as image
      const qrCodeDataURL = await generateUserQRCode(appointmentData, 'appointment');
      
      // Download QR code image
      const a = document.createElement('a');
      a.href = qrCodeDataURL;
      a.download = `rdv-${appointment.id}-qr.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error generating appointment QR:', error);
      // Fallback to text file
      const appointmentData = `Rendez-vous avec ${appointment.doctor_name}\nDate: ${formatDate(appointment.date)}\nHeure: ${appointment.time}\nMotif: ${appointment.reason}\nStatut: ${appointment.status}`;
      
      const blob = new Blob([appointmentData], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `rdv-${appointment.id}-qr.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  // Handle update appointment
  const handleUpdateAppointment = async (updatedData) => {
    try {
      await api.put(`/appointments/${editingAppointment.id}`, updatedData);
      toast.success("Rendez-vous modifié avec succès!");
      
      // Refresh appointments
      const response = await api.get("/appointments");
      setAppointments(response.data || []);
      
      setEditingAppointment(null);
    } catch (error) {
      const message = error.response?.data?.message || "Erreur lors de la modification";
      toast.error(message);
    }
  };

  // Handle cancel appointment
  const handleCancelAppointment = async (appointmentId) => {
    try {
      await api.delete(`/appointments/${appointmentId}`);
      toast.success("Rendez-vous annulé avec succès!");
      
      // Refresh appointments
      const response = await api.get("/appointments");
      setAppointments(response.data || []);
      
      setShowDeleteConfirm(null);
    } catch (error) {
      const message = error.response?.data?.message || "Erreur lors de l'annulation";
      toast.error(message);
    }
  };

  // Appointments tab content
  const renderAppointmentsContent = () => {
    if (tabData.appointments?.loading || tabLoading) {
      return (
        <div className="bg-white p-8 rounded-2xl shadow-md text-center border border-gray-100 min-h-[300px] flex flex-col items-center justify-center">
          <FaSpinner className="animate-spin text-blue-500 w-10 h-10 mb-4" />
          <h2 className="text-xl font-semibold text-gray-700">
            Chargement de vos rendez-vous...
          </h2>
        </div>
      );
    }

    if (appointments.length === 0) {
      return (
        <div className="bg-white p-8 rounded-2xl shadow-md text-center border border-gray-100">
          <div className="w-20 h-20 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-4">
            <FaCalendarAlt className="text-blue-500 w-10 h-10" />
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            Aucun rendez-vous
          </h2>
          <p className="text-gray-500 mb-6">
            Vous n'avez pas encore de rendez-vous programmés.
          </p>
          <button className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all transform hover:-translate-y-0.5">
            Prendre un rendez-vous
          </button>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        <div className="bg-white p-6 rounded-2xl shadow-md border border-gray-100">
          <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
            <FaCalendarAlt className="text-blue-600 mr-3" />
            Mes rendez-vous
          </h2>
          {/* Search bar for appointments */}
          <div className="mb-4 relative">
            <input
              type="text"
              value={appointmentSearch}
              onChange={(e) => setAppointmentSearch(e.target.value)}
              placeholder="Rechercher un rendez-vous (médecin, motif, date, heure)"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <FaSearch className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" />
          </div>
          
          {/* Warning message */}
          <div className="bg-orange-50 border-l-4 border-orange-400 p-4 mb-6">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center">
                <FaBell className="text-orange-400 mr-3" />
                <p className="text-sm text-orange-700">
                  <strong>Important:</strong> Veuillez présenter votre code QR lors de votre arrivée au rendez-vous.
                </p>
              </div>
              <a
                href="/profile"
                className="px-3 py-1.5 text-xs font-medium rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200"
              >
                Voir mon QR
              </a>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 mb-6">
            {[
              { key: "all", label: "Tous", icon: FaCalendarAlt, desc: "Voir tous vos rendez-vous" },
              { key: "upcoming", label: "À venir", icon: BsClock, desc: "Rendez-vous programmés" },
              { key: "past", label: "Passés", icon: FaCheck, desc: "Rendez-vous terminés" },
              { key: "canceled", label: "Annulés", icon: FaTimes, desc: "Rendez-vous annulés" },
            ].map((filter) => {
              const Icon = filter.icon;
              const isActive = appointmentFilter === filter.key;
              return (
                <button
                  key={filter.key}
                  onClick={() => setAppointmentFilter(filter.key)}
                  className={`px-3 py-2 rounded-lg shadow-sm flex flex-col items-center transition-all min-w-[90px] ${
                    isActive
                      ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  <Icon className="mb-1 text-base" />
                  <span className="font-medium text-xs md:text-sm">{filter.label}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-4">
            {getFilteredAppointments().map((appointment) => (
              <div
                key={appointment.id}
                className={`p-4 border rounded-xl transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  appointment.status === "canceled"
                    ? "bg-gray-50 border-gray-300 opacity-60"
                    : "bg-white border-gray-200 hover:shadow-md"
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-blue-100 rounded-xl text-blue-600 hidden md:flex">
                    <FaCalendarAlt className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-800">
                      {appointment.doctor_name}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {appointment.reason}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-lg text-xs font-medium flex items-center">
                        <FaCalendarAlt className="mr-1 w-3 h-3" />{" "}
                        {formatDate(appointment.date)}
                      </span>
                      <span className="bg-indigo-50 text-indigo-700 px-3 py-1 rounded-lg text-xs font-medium flex items-center">
                        <BsClock className="mr-1 w-3 h-3" /> {appointment.time}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 md:flex-nowrap">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                      appointment.status === "scheduled"
                        ? "bg-green-100 text-green-700"
                        : appointment.status === "canceled"
                        ? "bg-red-100 text-red-700"
                        : appointment.status === "completed"
                        ? "bg-blue-100 text-blue-700"
                        : "bg-yellow-100 text-yellow-700"
                    }`}
                  >
                    {appointment.status === "scheduled"
                      ? "Réservé"
                      : appointment.status === "canceled"
                      ? "Annulé"
                      : appointment.status === "completed"
                      ? "Terminé"
                      : "En attente"}
                  </span>
                  <div className="flex gap-2 ml-auto">
                    <div className="flex flex-col items-center">
                      <button
                        onClick={() => navigate(`/patient/appointment/${appointment.id}`)}
                        className="p-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors"
                        title="Voir les détails et le code QR"
                      >
                        <FaQrcode className="h-5 w-5" />
                      </button>
                      <span className="text-xs text-gray-500 mt-1">Code QR</span>
                    </div>
                    {appointment.status !== "canceled" ? (
                      <>
                        <div className="flex flex-col items-center">
                          <button 
                            onClick={() => handleEditAppointment(appointment)}
                            className="p-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors"
                            title="Modifier le rendez-vous"
                          >
                            <FaPen className="h-5 w-5" />
                          </button>
                          <span className="text-xs text-gray-500 mt-1">Modifier</span>
                        </div>
                        <div className="flex flex-col items-center">
                          <button 
                            onClick={() => setShowDeleteConfirm(appointment.id)}
                            className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
                            title="Annuler le rendez-vous"
                          >
                            <FaTimes className="h-5 w-5" />
                          </button>
                          <span className="text-xs text-gray-500 mt-1">Annuler</span>
                        </div>
                      </>
                    ) : (
                      <span className="text-xs text-gray-400 italic px-2 py-1">
                        Rendez-vous annulé
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 text-center">
            <button
              onClick={() => setActiveTab("dashboard")}
              className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all transform hover:-translate-y-0.5 flex items-center mx-auto"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 mr-2"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                />
              </svg>
              Prendre un nouveau rendez-vous
            </button>
          </div>
        </div>

        {/* Edit Appointment Modal */}
        {editingAppointment && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-3xl shadow-2xl max-w-5xl w-full h-[85vh] flex flex-col">
              {/* Modal Header */}
              <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4 rounded-t-3xl flex-shrink-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                      <FaPen className="text-white w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-white">
                        Modifier le rendez-vous
                      </h3>
                      <p className="text-blue-100 text-sm">
                        Avec Dr. {editingAppointment.doctor_name}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setEditingAppointment(null)}
                    className="w-8 h-8 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center transition-colors"
                  >
                    <FaTimes className="text-white w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <div className="flex-1 overflow-hidden p-6">
                <EditAppointmentForm
                  appointment={editingAppointment}
                  availableHours={availableHours}
                  onUpdate={handleUpdateAppointment}
                  onCancel={() => setEditingAppointment(null)}
                />
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-2xl shadow-xl max-w-md w-full mx-4">
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
                  <FaTimes className="text-red-600 w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">
                  Annuler le rendez-vous
                </h3>
                <p className="text-gray-600 mb-6">
                  Êtes-vous sûr de vouloir annuler ce rendez-vous ? Cette action ne peut pas être annulée.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowDeleteConfirm(null)}
                    className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-colors"
                  >
                    Garder
                  </button>
                  <button
                    onClick={() => handleCancelAppointment(showDeleteConfirm)}
                    className="flex-1 px-4 py-2 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors"
                  >
                    Annuler RDV
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // Family tab content
  const renderFamilyContent = () => {
    if (tabData.family?.loading || tabLoading) {
      return (
        <div className="bg-white p-8 rounded-2xl shadow-md text-center border border-gray-100 min-h-[300px] flex flex-col items-center justify-center">
          <FaSpinner className="animate-spin text-blue-500 w-10 h-10 mb-4" />
          <h2 className="text-xl font-semibold text-gray-700">
            Chargement des membres de votre famille...
          </h2>
        </div>
      );
    }

    return (
      <div className="bg-white p-8 rounded-2xl shadow-md border border-gray-100">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-800">
            Membres de ma famille
          </h2>
          <button className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all flex items-center">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5 mr-2"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 6v6m0 0v6m0-6h6m-6 0H6"
              />
            </svg>
            Ajouter un membre
          </button>
        </div>

        {familyMembers.length === 0 ? (
          <div className="text-center py-10">
            <div className="w-20 h-20 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-4">
              <MdFamilyRestroom className="text-blue-500 w-10 h-10" />
            </div>
            <h3 className="text-xl font-semibold text-gray-800 mb-3">
              Aucun membre de famille
            </h3>
            <p className="text-gray-500 mb-6 max-w-md mx-auto">
              Vous n'avez pas encore ajouté de membres de famille à votre
              compte. Ajoutez-les pour gérer leurs rendez-vous et leur santé.
            </p>
            <button className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all flex items-center mx-auto">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 mr-2"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                />
              </svg>
              Ajouter un membre
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {familyMembers.map((member) => (
              <div
                key={member.id}
                className="p-4 border border-gray-200 rounded-xl hover:shadow-md transition-all flex justify-between items-center"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-r from-green-500 to-teal-500 flex items-center justify-center text-white font-bold text-xl">
                    {member.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-800">
                      {member.name}
                    </h3>
                    <div className="flex gap-2 text-sm text-gray-500">
                      <span className="flex items-center">
                        <FaUser className="mr-1 w-3 h-3" /> {member.age} ans
                      </span>
                      <span className="flex items-center">
                        <FaNotesMedical className="mr-1 w-3 h-3" />{" "}
                        {member.blood_type || "Groupe sanguin non spécifié"}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    className="p-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100"
                    title="Voir le profil"
                  >
                    <FaEye className="h-5 w-5" />
                  </button>
                  <button
                    className="p-2 rounded-lg bg-green-50 text-green-600 hover:bg-green-100"
                    title="Prendre un rendez-vous"
                  >
                    <FaCalendarAlt className="h-5 w-5" />
                  </button>
                  <button
                    className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100"
                    title="Supprimer"
                  >
                    <FaTimes className="h-5 w-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  // History tab content
  const renderHistoryContent = () => {
    if (tabData.history?.loading || tabLoading) {
      return (
        <div className="bg-white p-8 rounded-2xl shadow-md text-center border border-gray-100 min-h-[300px] flex flex-col items-center justify-center">
          <FaSpinner className="animate-spin text-blue-500 w-10 h-10 mb-4" />
          <h2 className="text-xl font-semibold text-gray-700">
            Chargement de votre historique médical...
          </h2>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        <div className="bg-white p-6 rounded-2xl shadow-md border border-gray-100">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">
            Mon historique médical
          </h2>

          <div className="flex flex-wrap gap-4 mb-6">
            <button className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl shadow-md flex items-center">
              <FaFileAlt className="mr-2" />
              Tous
            </button>
            <button className="px-4 py-2 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 flex items-center">
              Consultations
            </button>
            <button className="px-4 py-2 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 flex items-center">
              Médicaments
            </button>
            <button className="px-4 py-2 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 flex items-center">
              Analyses
            </button>
          </div>

          {medicalHistory.length === 0 ? (
            <div className="text-center py-10">
              <div className="w-20 h-20 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-4">
                <FaHistory className="text-blue-500 w-10 h-10" />
              </div>
              <h3 className="text-xl font-semibold text-gray-800 mb-3">
                Aucun historique médical
              </h3>
              <p className="text-gray-500 mb-6 max-w-md mx-auto">
                Votre historique médical est vide. Après vos consultations, les
                informations apparaîtront ici.
              </p>
              <button
                onClick={() => setActiveTab("dashboard")}
                className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all"
              >
                Prendre un rendez-vous
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {medicalHistory.map((item) => (
                <div
                  key={item.id}
                  className="p-4 border border-gray-200 rounded-xl hover:shadow-md transition-all"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-semibold text-gray-800">
                        {item.title}
                      </h3>
                      <p className="text-sm text-gray-500">{item.doctor}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-lg text-xs font-medium flex items-center">
                          <FaCalendarAlt className="mr-1 w-3 h-3" />{" "}
                          {formatDate(item.date)}
                        </span>
                        <span
                          className={`px-3 py-1 rounded-lg text-xs font-medium ${
                            item.type === "consultation"
                              ? "bg-green-50 text-green-700"
                              : item.type === "medication"
                              ? "bg-purple-50 text-purple-700"
                              : "bg-orange-50 text-orange-700"
                          }`}
                        >
                          {item.type === "consultation"
                            ? "Consultation"
                            : item.type === "medication"
                            ? "Médicament"
                            : "Analyse"}
                        </span>
                      </div>
                    </div>
                    <button className="p-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100">
                      <FaEye className="h-5 w-5" />
                    </button>
                  </div>
                  <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-600">{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  // Profile tab content
  const renderProfileContent = () => {
    if (tabData.profile?.loading || tabLoading) {
      return (
        <div className="bg-white p-8 rounded-2xl shadow-md text-center border border-gray-100 min-h-[300px] flex flex-col items-center justify-center">
          <FaSpinner className="animate-spin text-blue-500 w-10 h-10 mb-4" />
          <h2 className="text-xl font-semibold text-gray-700">
            Chargement de votre profil...
          </h2>
        </div>
      );
    }

    return (
      <div className="bg-white p-8 rounded-2xl shadow-md border border-gray-100">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">Mon profil</h2>

        <div className="mb-8">
          <div className="flex flex-col items-center sm:flex-row sm:items-start gap-6">
            <div className="w-24 h-24 rounded-full flex items-center justify-center bg-gradient-to-r from-blue-600 to-indigo-600 overflow-hidden shadow">
              {userProfile?.profile?.profile_image ||
              userProfile?.profile_image ? (
                <img
                  src={resolveImageUrl(
                    userProfile?.profile?.profile_image ||
                      userProfile?.profile_image
                  )}
                  alt={userProfile?.name || "Profil"}
                  className="w-full h-full object-cover rounded-full"
                />
              ) : (
                <span className="text-white text-3xl font-bold">
                  {userProfile?.name ? userProfile.name.charAt(0) : "U"}
                </span>
              )}
            </div>
            <div className="flex-1">
              <h3 className="text-xl font-bold text-gray-800">
                {userProfile?.name || "Utilisateur"}
              </h3>
              <p className="text-gray-500">{userProfile?.email || ""}</p>
              <p className="text-gray-500">
                {userProfile?.phone || "Aucun numéro de téléphone"}
              </p>
              <div className="mt-2">
                <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-xs font-medium">
                  {userProfile?.role_name === "patient"
                    ? "Patient"
                    : userProfile?.role_name || "Patient"}
                </span>
              </div>
            </div>
            <button className="px-4 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors flex items-center self-start">
              <FaPen className="mr-2 h-4 w-4" />
              Modifier
            </button>
          </div>
        </div>

        <div className="border-t border-gray-200 pt-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            Informations médicales
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-4 bg-gray-50 rounded-xl">
              <h4 className="font-medium text-gray-700 mb-2 flex items-center">
                <FaUser className="mr-2 text-blue-500" />
                Informations personnelles
              </h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-500">Âge:</span>
                  <span className="font-medium">
                    {userProfile?.profile?.age || "Non spécifié"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Genre:</span>
                  <span className="font-medium">
                    {userProfile?.profile?.gender === "homme"
                      ? "Homme"
                      : "Femme"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Téléphone:</span>
                  <span className="font-medium">
                    {userProfile?.phone || "Non spécifié"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Email:</span>
                  <span className="font-medium">{userProfile?.email}</span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-gray-50 rounded-xl">
              <h4 className="font-medium text-gray-700 mb-2 flex items-center">
                <FaBriefcaseMedical className="mr-2 text-blue-500" />
                Informations médicales
              </h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-500">Groupe sanguin:</span>
                  <span className="font-medium">
                    {userProfile?.profile?.blood_type || "Non spécifié"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Allergies:</span>
                  <span className="font-medium">
                    {(() => {
                      const allergies = userProfile?.profile?.allergies;
                      if (!allergies) return "Aucune";
                      let arr;
                      if (Array.isArray(allergies)) {
                        arr = allergies;
                      } else {
                        try {
                          arr = JSON.parse(allergies);
                          if (!Array.isArray(arr)) {
                            arr = String(allergies)
                              .split(",")
                              .map((s) => s.trim())
                              .filter(Boolean);
                          }
                        } catch {
                          arr = String(allergies)
                            .split(",")
                            .map((s) => s.trim())
                            .filter(Boolean);
                        }
                      }
                      return arr.length ? arr.join(", ") : "Aucune";
                    })()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Maladies chroniques:</span>
                  <span className="font-medium">
                    {(() => {
                      const chronic = userProfile?.profile?.chronic_diseases;
                      if (!chronic) return "Aucune";
                      let arr;
                      if (Array.isArray(chronic)) {
                        arr = chronic;
                      } else {
                        try {
                          arr = JSON.parse(chronic);
                          if (!Array.isArray(arr)) {
                            arr = String(chronic)
                              .split(",")
                              .map((s) => s.trim())
                              .filter(Boolean);
                          }
                        } catch {
                          arr = String(chronic)
                            .split(",")
                            .map((s) => s.trim())
                            .filter(Boolean);
                        }
                      }
                      return arr.length ? arr.join(", ") : "Aucune";
                    })()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Médicaments actuels:</span>
                  <span className="font-medium">
                    {(() => {
                      const meds = userProfile?.profile?.current_medications;
                      if (!meds) return "Aucun";
                      let arr;
                      if (Array.isArray(meds)) arr = meds;
                      else {
                        try {
                          arr = JSON.parse(meds);
                          if (!Array.isArray(arr))
                            arr = String(meds)
                              .split(",")
                              .map((s) => s.trim())
                              .filter(Boolean);
                        } catch {
                          arr = String(meds)
                            .split(",")
                            .map((s) => s.trim())
                            .filter(Boolean);
                        }
                      }
                      return arr.length ? arr.join(", ") : "Aucun";
                    })()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Other tab contents with loading states
  const renderTabContent = (tab) => {
    if (tabData[tab]?.loading || tabLoading) {
      return (
        <div className="bg-white p-8 rounded-2xl shadow-md text-center border border-gray-100 min-h-[300px] flex flex-col items-center justify-center">
          <FaSpinner className="animate-spin text-blue-500 w-10 h-10 mb-4" />
          <h2 className="text-xl font-semibold text-gray-700">
            Chargement en cours...
          </h2>
        </div>
      );
    }

    // Tab-specific content
    switch (tab) {
      case "appointments":
        return renderAppointmentsContent();

      case "family":
      case "history":
      case "profile":
      case "settings":
      default:
        return (
          <div className="bg-white p-8 rounded-2xl shadow-md text-center border border-gray-100">
            <div className="w-20 h-20 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-6">
              {tab === "history" && (
                <FaHistory className="text-blue-500 w-10 h-10" />
              )}
              {tab === "family" && (
                <MdFamilyRestroom className="text-blue-500 w-10 h-10" />
              )}
              {tab === "profile" && (
                <FaUser className="text-blue-500 w-10 h-10" />
              )}
              {tab === "settings" && (
                <FaCog className="text-blue-500 w-10 h-10" />
              )}
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-4">
              {tab === "history" && "Historique médical"}
              {tab === "family" && "Membres de famille"}
              {tab === "profile" && "Mon profil"}
              {tab === "settings" && "Paramètres"}
            </h2>
            <p className="text-gray-500 mb-8 max-w-md mx-auto">
              Cette fonctionnalité sera bientôt disponible. Nous travaillons
              actuellement à son développement pour vous offrir une expérience
              optimale.
            </p>

            <button
              onClick={() => handleTabChange("dashboard")}
              className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all transform hover:-translate-y-0.5"
            >
              Retour au tableau de bord
            </button>
          </div>
        );
    }
  };

  // ...inside AcceuilPatient component, after loading doctors and organizations...

  const OFFICIAL_SPECIALTIES = [
    "medecin generale",
    "pediatrie",
    "gynecologue",
    "dermatologie",
    "psychiatrie",
    "kine",
    "orthophoniste",
    "kine respiratoire",
    "kine ortho",
    "kine neuro",
    "ortho",
    "psy clinique",
    "psy travail",
  ];

  const OFFICIAL_ORG_TYPES = [
    "medecin_profiles",
    "kine_profiles",
    "orthophoniste_profiles",
    "psychologue_profiles",
  ];

  // Use the official specialties directly instead of filtering from doctors
  const uniqueSpecialties = OFFICIAL_SPECIALTIES;

  // Use the official org types directly instead of filtering from organizations
  const uniqueOrgTypes = OFFICIAL_ORG_TYPES;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
      {/* Animated background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-200/20 rounded-full blur-3xl animate-pulse" />
        <div
          className="absolute -bottom-40 -left-40 w-96 h-96 bg-indigo-200/20 rounded-full blur-3xl animate-pulse"
          style={{ animationDelay: "2s" }}
        />
        <div
          className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-cyan-200/10 rounded-full blur-3xl animate-pulse"
          style={{ animationDelay: "4s" }}
        />
      </div>

      {/* Navbar */}
      <nav className="bg-white border-b border-gray-100 shadow-lg fixed top-0 left-0 right-0 z-50">
        <div className="w-full px-8">
          <div className="flex justify-between items-center h-16">
            {/* Brand */}
            <motion.div
              className="flex items-center space-x-3"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3 }}
            >
              <img
                src="/visante.png"
                alt="Vi-santé"
                className="w-10 h-10 object-contain"
              />
              <div>
                <span className="font-bold text-lg bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                  Vi-santé
                </span>
                <div className="text-xs text-gray-500 font-medium">Patient Portal</div>
              </div>
            </motion.div>

            {/* Tabs - Desktop */}
            <div className="hidden md:flex items-center space-x-2">
              {navTabs.map((tab, index) => (
                <motion.button
                  key={tab.key}
                  onClick={() => handleTabChange(tab.key)}
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className={`flex items-center justify-center px-4 py-2 rounded-xl font-medium transition-all duration-300 ${
                    activeTab === tab.key
                      ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/25"
                      : "text-gray-600 hover:bg-blue-50 hover:text-blue-600"
                  }`}
                  title={tab.label}
                >
                  <div className="w-5 h-5 flex items-center justify-center mr-2">
                    {tab.icon}
                  </div>
                  <span className="text-sm font-semibold">{tab.label}</span>
                </motion.button>
              ))}
            </div>

            {/* Hamburger - Mobile */}
            <div className="md:hidden flex items-center">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center justify-center p-2 rounded-xl border border-gray-200/50 hover:bg-white/80 transition-all duration-300"
                onClick={() => setMobileNavOpen(!mobileNavOpen)}
                aria-label="Ouvrir le menu"
              >
                {mobileNavOpen ? (
                  <FaTimes className="w-6 h-6 text-blue-600" />
                ) : (
                  <RxHamburgerMenu className="w-6 h-6 text-blue-600" />
                )}
              </motion.button>
            </div>

            {/* Profile & Logout - Desktop */}
            <div className="hidden md:flex items-center gap-3">
              {/* Profile picture button */}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate("/profile")}
                className="flex items-center space-x-3 px-4 py-2 rounded-xl bg-white/80 hover:bg-white border border-gray-200/50 hover:border-blue-200 transition-all duration-200 shadow-sm hover:shadow-md"
                title="Mon profil"
              >
                <div className="relative">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={userProfile?.name || "Profil"}
                      className="w-8 h-8 rounded-full object-cover ring-2 ring-blue-100"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold text-sm shadow-lg">
                      {userInitial}
                    </div>
                  )}
                </div>
                <div className="text-left">
                  <div className="text-sm font-semibold text-gray-800">{userProfile?.name || 'Patient'}</div>
                  <div className="text-xs text-gray-500">Mon Profil</div>
                </div>
              </motion.button>

              {/* Logout button */}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={logout}
                className="flex items-center justify-center w-10 h-10 rounded-xl text-gray-500 hover:bg-red-50 hover:text-red-600 border border-gray-200 hover:border-red-200 transition-all duration-200 shadow-sm hover:shadow-md"
                title="Se déconnecter"
              >
                <FaSignOutAlt className="w-4 h-4" />
              </motion.button>
            </div>
          </div>
        </div>

        {/* Mobile Nav */}
        {mobileNavOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="md:hidden bg-white/95 backdrop-blur-md shadow-lg border-t border-gray-100/50 px-4 py-4"
          >
            <nav className="flex flex-col gap-3">
              {navTabs.map((tab, index) => (
                <motion.button
                  key={tab.key}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  onClick={() => {
                    handleTabChange(tab.key);
                    setMobileNavOpen(false);
                  }}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all duration-300 ${
                    activeTab === tab.key
                      ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md"
                      : "bg-gray-50 text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </motion.button>
              ))}
              <motion.button
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 }}
                onClick={() => {
                  logout();
                  setMobileNavOpen(false);
                }}
                className="flex items-center gap-3 px-4 py-3 rounded-xl font-medium bg-gradient-to-r from-red-50 to-pink-50 text-red-700 hover:from-red-100 hover:to-pink-100 mt-2"
              >
                <FaSignOutAlt className="w-5 h-5" />
                Se déconnecter
              </motion.button>
            </nav>
          </motion.div>
        )}
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 mt-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
        >
          {activeTab === "dashboard" && renderDashboardContent()}
          {activeTab === "appointments" && renderAppointmentsContent()}
          {activeTab === "family" && renderFamilyContent()}
          {activeTab === "history" && renderHistoryContent()}
          {activeTab === "profile" && renderProfileContent()}
        </motion.div>
      </main>

      {/* Welcome Modal */}
      {showWelcomeModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-8 text-center max-w-md w-full shadow-2xl">
            <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center mb-6 mx-auto">
              <FaHeart className="w-10 h-10 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">
              Bienvenue !
            </h2>
            <p className="text-gray-600 mb-6">
              Nous sommes ravis de vous accueillir sur notre plateforme de santé. 
              Vous pouvez maintenant prendre rendez-vous, consulter vos médecins favoris et gérer votre santé facilement.
            </p>
            <button
              onClick={() => setShowWelcomeModal(false)}
              className="w-full px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              Commencer
            </button>
          </div>
        </div>
      )}

      {/* Doctor Appointment Modal */}
      {bookingDialog.isOpen && bookingDialog.doctor && (
        <DoctorAppointmentModal
          doctor={bookingDialog.doctor}
          onClose={() => setBookingDialog({ isOpen: false, doctor: null })}
          onSuccess={async () => {
            // Refresh appointments after successful booking
            try {
              const response = await api.get("/appointments");
              setAppointments(response.data || []);
            } catch (error) {
              console.error("Error refreshing appointments:", error);
            }
            setBookingDialog({ isOpen: false, doctor: null });
          }}
        />
      )}
    </div>
  );
};

export default AcceuilPatient;