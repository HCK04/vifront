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
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import AppointmentBooking from "../AppointmentBooking";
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
import api from "../../api";
import { toast } from "react-toastify";
import {
  Card as UICard,
  CardHeader,
  CardTitle,
  CardContent,
} from "../../components/ui/card";
import AnnouncementsFeed from "./AnnouncementsFeed";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import Slider from "react-slick";
import { motion, AnimatePresence } from "framer-motion";
import { RxHamburgerMenu } from "react-icons/rx"; // Add this import at the top

import RendezVousCard from "./RendezVousCard";
import EditAppointmentForm from "./EditAppointmentForm";
import DoctorAppointmentModal from "./DoctorAppointmentModal";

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
    } catch (_) { }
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
    className={`w-full flex items-center gap-2 px-4 py-3 rounded-xl font-medium transition-all ${active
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
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [newMember, setNewMember] = useState({ name: "", relationship: "", age: "", email: "", phone: "" });
  const [addingMember, setAddingMember] = useState(false);
  const [medicalHistory, setMedicalHistory] = useState([]);
  const [error, setError] = useState(null);
  const [showAllFilters, setShowAllFilters] = useState(false);
  const [appointmentFilter, setAppointmentFilter] = useState("all");
  const [appointmentSearch, setAppointmentSearch] = useState("");
  const [availableHours, setAvailableHours] = useState([]);
  const [editingAppointment, setEditingAppointment] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [bookingDialog, setBookingDialog] = useState({ isOpen: false, doctor: null });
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
          window.location.href = "/patient-auth";
          return;
        }

        // Run all in parallel with abort signal
        const [
          profileRes,
          notifRes,
          appointmentsRes,
        ] = await Promise.allSettled([
          api.get("/user/profile", { signal: abortController.signal }),
          api.get("/notifications", { signal: abortController.signal }),
          api.get("/appointments", { signal: abortController.signal }),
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
          setNotifications(
            notifRes.status === "fulfilled"
              ? Array.isArray(notifRes.value.data)
                ? notifRes.value.data
                : Array.isArray(notifRes.value.data?.data)
                  ? notifRes.value.data.data
                  : []
              : []
          );
          const apptRaw = appointmentsRes.status === "fulfilled" ? appointmentsRes.value.data : null;
          const apptArray = Array.isArray(apptRaw?.data) ? apptRaw.data : Array.isArray(apptRaw) ? apptRaw : [];
          setAppointments(apptArray);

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
          navigate("/patient-auth");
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
    if (showWelcomeModal && userProfile?.name) {
      const timer = setTimeout(() => {
        setShowWelcomeModal(false);
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [showWelcomeModal, userProfile?.name]);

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
            const data = response?.data;
            const arr = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
            setAppointments(arr);
          } catch (error) {
            if (error.name === "AbortError") return;
            console.error("Error loading appointments:", error);
            // Do not clear existing appointments on transient errors
          }
          break;

        case "family":
          try {
            const response = await api.get("/family-members", {
              signal: abortSignal,
            });
            // Handle both array response and object response with data property
            const data = response.data;
            if (Array.isArray(data)) {
              setFamilyMembers(data);
            } else if (data && Array.isArray(data.data)) {
              setFamilyMembers(data.data);
            } else {
              setFamilyMembers([]);
            }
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

  // Add family member function
  const addFamilyMember = async () => {
    if (!newMember.name?.trim() || !newMember.relationship?.trim()) {
      alert("Veuillez renseigner le nom et la relation.");
      return;
    }
    setAddingMember(true);
    try {
      const response = await api.post('/family-members', {
        name: newMember.name.trim(),
        relationship: newMember.relationship.trim(),
        age: newMember.age ? Number(newMember.age) : null,
        email: newMember.email?.trim() || null,
        phone: newMember.phone?.trim() || null,
      });
      setFamilyMembers([...familyMembers, response.data]);
      setNewMember({ name: "", relationship: "", age: "", email: "", phone: "" });
      setShowAddMemberModal(false);
    } catch (error) {
      console.error("Error adding family member:", error);
      alert(error?.response?.data?.message || "Erreur lors de l'ajout du membre.");
    } finally {
      setAddingMember(false);
    }
  };

  // Delete family member function
  const deleteFamilyMember = async (memberId) => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer ce membre de famille ?")) {
      return;
    }
    try {
      await api.delete(`/family-members/${memberId}`);
      setFamilyMembers(familyMembers.filter(m => m.id !== memberId));
    } catch (error) {
      console.error("Error deleting family member:", error);
      alert(error?.response?.data?.message || "Erreur lors de la suppression du membre.");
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
      } catch (_) { }
      return t
        .split(/[;,|]/)
        .map((s) => s.trim())
        .filter(Boolean);
    }
    return [];
  };


  // NEW: go to doctor details
  const viewDoctorDetail = (doctorId) => {
    navigate(`/medecins/${doctorId}`);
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
                  {appointments.slice(0, 2).map((appointment, idx) => (
                    <div key={idx} className={`flex items-center space-x-3 p-3 rounded-xl border ${appointment.status === 'canceled' || appointment.status === 'cancelled'
                      ? 'bg-gray-50/50 border-gray-200/50 opacity-60'
                      : 'bg-gradient-to-r from-blue-50/50 to-indigo-50/50 border-blue-100/50'
                      }`}>
                      <div className={`w-2 h-2 rounded-full ${appointment.status === 'canceled' || appointment.status === 'cancelled'
                        ? 'bg-gray-400'
                        : 'bg-blue-500 animate-pulse'
                        }`}></div>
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
                            {appointment.doctor_name}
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
              appointments.filter((a) => a.status === "confirmed" || a.status === "scheduled" || a.status === "pending").length || 0,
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
          return aptDate > now && !['canceled', 'cancelled'].includes(apt.status);
        });
        break;
      case "past":
        list = appointments.filter(apt => {
          const aptDate = new Date(apt.date + 'T' + apt.time);
          return aptDate <= now && !['canceled', 'cancelled'].includes(apt.status);
        });
        break;
      case "canceled":
        list = appointments.filter(apt => ['canceled', 'cancelled'].includes(apt.status));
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
    list.sort((a, b) => {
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
      const response = await api.get(`/appointments/${appointment.id}/available-hours?date=${appointment.date}`);
      setAvailableHours(response.data);
      setEditingAppointment(appointment);
    } catch (error) {
      toast.error("Erreur lors du chargement des créneaux disponibles");
    }
  };

  const generateAppointmentQR = async (appointment) => {
    try {
      // Import QR code generator dynamically
      const { generateUserQRCode } = await import('../../utils/qrCodeGenerator');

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
      // Update local state immediately
      setAppointments(prev => prev.map(apt =>
        apt.id === editingAppointment.id
          ? { ...apt, ...updatedData }
          : apt
      ));

      await api.put(`/appointments/${editingAppointment.id}`, updatedData);
      toast.success("Rendez-vous modifié avec succès!");

      setEditingAppointment(null);
    } catch (error) {
      console.error('Update appointment error:', error);

      // Revert local state on error by refetching (but keep current if fetch fails)
      try {
        const response = await api.get("/appointments");
        const data = response?.data;
        const arr = Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : []);
        setAppointments(arr);
      } catch (e) {
        console.error('Failed to refetch appointments after update error:', e);
      }

      const message = error.response?.data?.message || "Erreur lors de la modification";
      toast.error(message);
    }
  };

  // Handle cancel appointment
  const handleCancelAppointment = async (appointmentId) => {
    const originalAppointments = [...appointments];

    try {
      console.log(`Starting cancellation for appointment ${appointmentId}`);

      // DON'T remove from UI yet - wait for backend success
      console.log(`Calling POST /appointments/${appointmentId}/cancel`);

      const response = await api.post(`/appointments/${appointmentId}/cancel`);
      console.log('Cancel response:', response.data);

      // Update appointment status to cancelled instead of removing
      setAppointments(prev => prev.map(apt =>
        apt.id === appointmentId
          ? { ...apt, status: 'cancelled' }
          : apt
      ));

      toast.success("Rendez-vous annulé avec succès!");
      setShowDeleteConfirm(null);

    } catch (error) {
      console.error('Cancellation failed:', error);
      console.error('Error status:', error.response?.status);
      console.error('Error data:', error.response?.data);

      // Restore original state since backend failed
      setAppointments(originalAppointments);

      if (error.response?.status === 400) {
        toast.error("Données invalides pour l'annulation");
      } else if (error.response?.status === 404) {
        toast.error("Rendez-vous non trouvé");
      } else if (error.response?.status === 403) {
        toast.error("Vous n'avez pas l'autorisation d'annuler ce rendez-vous");
      } else {
        const message = error.response?.data?.message || "Erreur lors de l'annulation";
        toast.error(message);
      }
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
          <button onClick={() => (window.location.href = '/recherche')} className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all transform hover:-translate-y-0.5">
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
                  className={`px-3 py-2 rounded-lg shadow-sm flex flex-col items-center transition-all min-w-[90px] ${isActive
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
                className={`p-4 border rounded-xl transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${appointment.status === "canceled" || appointment.status === "cancelled"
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
                    className={`px-3 py-1 rounded-full text-xs font-medium ${appointment.status === "canceled" || appointment.status === "cancelled"
                      ? "bg-red-100 text-red-700"
                      : appointment.status === "completed"
                        ? "bg-blue-100 text-blue-700"
                        : "bg-green-100 text-green-700"
                      }`}
                  >
                    {appointment.status === "scheduled"
                      ? "Réservé"
                      : appointment.status === "canceled" || appointment.status === "cancelled"
                        ? "Annulé"
                        : appointment.status === "completed"
                          ? "Terminé"
                          : "Confirmé"}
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
                    {appointment.status !== "canceled" && appointment.status !== "cancelled" ? (
                      <>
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
              onClick={() => (window.location.href = '/recherche')}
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

    // Check if user has family subscription
    const hasFamilySubscription = userProfile?.subscription_type === 'family' && userProfile?.is_subscribed;

    // Show upgrade prompt for non-subscribers
    if (!hasFamilySubscription) {
      return (
        <div className="bg-white p-8 rounded-2xl shadow-md border border-gray-100">
          <div className="max-w-2xl mx-auto text-center">
            {/* Icon */}
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center mx-auto mb-6">
              <MdFamilyRestroom className="text-blue-600 w-12 h-12" />
            </div>

            {/* Title */}
            <h2 className="text-3xl font-bold text-gray-800 mb-4">
              Abonnement Famille
            </h2>

            {/* Description */}
            <p className="text-gray-600 mb-8 text-lg">
              Gérez la santé de toute votre famille avec un seul compte.
              Ajoutez jusqu'à 5 membres et bénéficiez de réductions exclusives.
            </p>

            {/* Benefits */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
              <div className="p-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl">
                <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-4">
                  <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
                <h3 className="font-semibold text-gray-800 mb-2">5 Membres</h3>
                <p className="text-sm text-gray-600">Ajoutez jusqu'à 5 membres de votre famille</p>
              </div>

              <div className="p-6 bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl">
                <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
                  <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="font-semibold text-gray-800 mb-2">10% Réduction</h3>
                <p className="text-sm text-gray-600">Sur toutes les consultations pour vos proches</p>
              </div>

              <div className="p-6 bg-gradient-to-br from-purple-50 to-violet-50 rounded-2xl">
                <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center mx-auto mb-4">
                  <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <h3 className="font-semibold text-gray-800 mb-2">Gestion Centralisée</h3>
                <p className="text-sm text-gray-600">Un tableau de bord pour tous les rendez-vous</p>
              </div>
            </div>

            {/* Pricing */}
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl p-8 text-white mb-6">
              <div className="flex items-center justify-center gap-2 mb-2">
                <span className="text-4xl font-bold">199</span>
                <span className="text-xl">DH</span>
                <span className="text-blue-200">/mois</span>
              </div>
              <p className="text-blue-100 text-sm">Annulez à tout moment</p>
            </div>

            {/* CTA Button */}
            <button
              onClick={() => alert("La souscription sera bientôt disponible. Contactez-nous pour plus d'informations.")}
              className="px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-lg font-semibold rounded-xl hover:shadow-xl hover:scale-105 transition-all"
            >
              Souscrire maintenant
            </button>

            <p className="mt-4 text-sm text-gray-500">
              Des questions ? <a href="/contact" className="text-blue-600 hover:underline">Contactez-nous</a>
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className="bg-white p-8 rounded-2xl shadow-md border border-gray-100">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-800">
            Membres de ma famille
          </h2>
          <button
            onClick={() => setShowAddMemberModal(true)}
            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all flex items-center"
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
            Ajouter un membre
          </button>
        </div>

        {(!Array.isArray(familyMembers) || familyMembers.length === 0) ? (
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
            <button
              onClick={() => setShowAddMemberModal(true)}
              className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all flex items-center mx-auto"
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
                    onClick={() => deleteFamilyMember(member.id)}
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
                          className={`px-3 py-1 rounded-lg text-xs font-medium ${item.type === "consultation"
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

  // ...inside AcceuilPatient component, after loading doctors...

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
              className="flex items-center space-x-3 cursor-pointer"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3 }}
              onClick={() => navigate('/')}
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
                  className={`flex items-center justify-center px-4 py-2 rounded-xl font-medium transition-all duration-300 ${activeTab === tab.key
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
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all duration-300 ${activeTab === tab.key
                    ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md"
                    : "bg-gray-50 text-gray-700 hover:bg-gray-100"
                    }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </motion.button>
              ))}
              {/* Mon profil button */}
              <motion.button
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 }}
                onClick={() => {
                  navigate("/profile");
                  setMobileNavOpen(false);
                }}
                className="flex items-center gap-3 px-4 py-3 rounded-xl font-medium bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-700 hover:from-blue-100 hover:to-indigo-100 mt-2"
              >
                <FaUser className="w-5 h-5" />
                Mon profil
              </motion.button>
              <motion.button
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 }}
                onClick={() => {
                  logout();
                  setMobileNavOpen(false);
                }}
                className="flex items-center gap-3 px-4 py-3 rounded-xl font-medium bg-gradient-to-r from-red-50 to-pink-50 text-red-700 hover:from-red-100 hover:to-pink-100"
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
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={() => setShowWelcomeModal(false)}
        >
          <div
            className="bg-white rounded-2xl p-8 text-center max-w-md w-full shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowWelcomeModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <FaTimes className="w-5 h-5" />
            </button>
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

      {/* Add Family Member Modal */}
      {showAddMemberModal && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={() => setShowAddMemberModal(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-800">Ajouter un membre</h3>
              <button
                onClick={() => setShowAddMemberModal(false)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <FaTimes className="text-gray-400" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nom complet *</label>
                <input
                  type="text"
                  value={newMember.name}
                  onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Nom du membre"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Relation *</label>
                <select
                  value={newMember.relationship}
                  onChange={(e) => setNewMember({ ...newMember, relationship: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Sélectionner</option>
                  <option value="conjoint">Conjoint(e)</option>
                  <option value="enfant">Enfant</option>
                  <option value="parent">Parent</option>
                  <option value="frère/sœur">Frère/Sœur</option>
                  <option value="autre">Autre</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Âge</label>
                <input
                  type="number"
                  value={newMember.age}
                  onChange={(e) => setNewMember({ ...newMember, age: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Âge"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  value={newMember.email}
                  onChange={(e) => setNewMember({ ...newMember, email: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="email@exemple.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Téléphone</label>
                <input
                  type="tel"
                  value={newMember.phone}
                  onChange={(e) => setNewMember({ ...newMember, phone: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="+212 6XX XX XX XX"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowAddMemberModal(false)}
                className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={addFamilyMember}
                disabled={addingMember}
                className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all disabled:opacity-50"
              >
                {addingMember ? "Ajout..." : "Ajouter"}
              </button>
            </div>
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