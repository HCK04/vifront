import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import NumberFlow from "@number-flow/react";
import api from "./api";
import { useSpring, animated, easings } from "@react-spring/web";
import { motion } from "framer-motion"; // Added import
import { createSlug } from './utils/slugUtils';
import { RxHamburgerMenu } from "react-icons/rx";
import {
  FaSearch,
  FaMapMarkerAlt,
  FaCalendarAlt,
  FaUserMd,
  FaHospital,
  FaStethoscope,
  FaAmbulance,
  FaChevronRight,
  FaUser,
  FaHeart,
  FaEye,
  FaBrain,
  FaBaby,
  FaTooth,
  FaUserCheck,
  FaPills,
  FaShieldAlt,
  FaCheckCircle,
  FaQuoteLeft,
  FaPhone,
  FaEnvelope,
  FaMapPin,
  FaStar,
  FaChevronDown,
  FaClock,
  FaTachometerAlt,
  FaLocationArrow,
  FaSignOutAlt,
} from "react-icons/fa";

// Resolve backend storage/image URLs to absolute URL (works in dev and production)
const resolveMediaUrl = (path) => {
  if (!path) return '';
  let p = typeof path === 'string' ? path : String(path);
  p = p.trim().replace(/\\/g, '/');
  if (!p) return '';
  // Absolute URL (http, https, protocol-relative)
  if (/^(https?:)?\/\//i.test(p)) return p.startsWith('//') ? `${window.location.protocol}${p}` : p;
  const baseURL = (api?.defaults?.baseURL || '').replace(/\/api\/?$/, '');
  const origin = baseURL || `${window.location.protocol}//${window.location.hostname}:8000`;
  // Ensure a single leading slash
  if (!p.startsWith('/')) p = `/${p}`;
  // Map Laravel public disk segments to /storage
  if (/^\/public\//i.test(p)) {
    p = p.replace(/^\/public\//i, '/storage/');
  }
  if (/^\/storage\/public\//i.test(p)) {
    p = p.replace(/^\/storage\/public\//i, '/storage/');
  }
  // If already under /storage, return absolute
  if (/^\/storage\//i.test(p) || /\/storage\//i.test(p)) {
    return `${origin}${p}`;
  }
  // Common public disk folders we want to serve from /storage
  const needsStoragePrefix = /^\/(imgs|images|uploads|upload|profiles|etablissements|clinic|clinique|clinics|parapharmacie|parapharmacies|parapharmacie_profiles|pharmacie|pharmacies|pharmacy|pharmacie_profiles|labo|labo_analyse|laboratoire|radiologie|centre_radiologie|etablissement_images|gallery)\//i.test(p);
  if (needsStoragePrefix) {
    return `${origin}/storage${p}`;
  }
  // Fallback: assume directly under public
  return `${origin}${p}`;
};

// Pick the best available profile picture path from a user/org payload
const pickProfileImageSrc = (obj) => {
  if (!obj) return '';
  const asStringPath = (val) => {
    if (!val) return '';
    if (typeof val === 'string') return val.trim();
    if (Array.isArray(val)) {
      for (const item of val) {
        const s = asStringPath(item);
        if (s) return s;
      }
      return '';
    }
    if (typeof val === 'object') {
      const candidates = [val.url, val.path, val.src, val.image, val.file, val[0]];
      for (const c of candidates) {
        const s = asStringPath(c);
        if (s) return s;
      }
      try {
        const str = String(val);
        if (str && str !== '[object Object]') return str;
      } catch (_) { }
      return '';
    }
    return '';
  };
  const parseArrayish = (val) => {
    if (!val) return [];
    if (Array.isArray(val)) return val;
    if (typeof val === 'string') {
      const s = val.trim();
      if (!s) return [];
      try { const parsed = JSON.parse(s); return Array.isArray(parsed) ? parsed : []; } catch (_) {
        return s.includes(',') ? s.split(',').map((x) => x.trim()).filter(Boolean) : [s];
      }
    }
    return [];
  };
  const candidates = [
    obj.profile_image,
    obj.etablissement_image,
    obj.clinic_image,
    obj.logo,
    obj.avatar,
    obj.photo,
    ...parseArrayish(obj.imgs),
    ...parseArrayish(obj.gallery),
  ]
    .map(asStringPath)
    .map((x) => (typeof x === 'string' ? x.trim() : ''))
    .filter(Boolean);
  if (candidates.length === 0) return '';
  return resolveMediaUrl(candidates[0]);
};

// Smooth scroll helpers
const scrollToServices = () =>
  document.getElementById("services")?.scrollIntoView({ behavior: "smooth" });
const scrollToHowItWorks = () =>
  document.getElementById("howItWorks")?.scrollIntoView({ behavior: "smooth" });
const scrollToContact = () =>
  document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });

// Animated counter component for statistics
function AnimatedCounter({ type, incrementInterval = 10000 }) {
  const [display, setDisplay] = useState(0);
  const [hasAnimated, setHasAnimated] = useState(false);
  const targetRef = useRef(0);

  useEffect(() => {
    let mounted = true;

    const fetchData = () => {
      if (type === 'patients') {
        // Use existing site-stats API for patients
        api.get("/site-stats").then((res) => {
          if (!mounted) return;
          const baseline = typeof res.data.baseline === "number" && !isNaN(res.data.baseline) ? res.data.baseline : 0;
          const startTime = res.data.start_time ? new Date(res.data.start_time) : new Date();
          const now = new Date();
          const secondsElapsed = Math.floor((now - startTime) / 1000);
          const usersAdded = Math.floor(secondsElapsed / 10);
          const initialCount = baseline + usersAdded;
          targetRef.current = initialCount;
          setHasAnimated(false);
          animateCount(initialCount);
        });
      } else {
        // Use new statistics API for doctors and pharmacies
        api.get("/statistics").then((res) => {
          if (!mounted || !res.data.success) return;
          const count = res.data.data[type] || 0;
          targetRef.current = count;
          setHasAnimated(false);
          animateCount(count);
        });
      }
    };

    fetchData();
    return () => { mounted = false; };
  }, [type]);

  const animateCount = (newTarget) => {
    const duration = 1000;
    const startTime = performance.now();
    const startValue = hasAnimated ? newTarget - 1 : 0;
    const diff = newTarget - startValue;

    const step = (time) => {
      const progress = Math.min((time - startTime) / duration, 1);
      const value = startValue + diff * progress;
      setDisplay(Math.max(0, Math.round(value)));
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        setHasAnimated(true);
      }
    };
    requestAnimationFrame(step);
  };

  // Auto-increment based on interval
  useEffect(() => {
    if (!hasAnimated) return;
    const interval = setInterval(() => {
      const newTarget = targetRef.current + 1;
      targetRef.current = newTarget;
      animateCount(newTarget);
    }, incrementInterval);
    return () => clearInterval(interval);
  }, [hasAnimated, incrementInterval]);

  return <span>{display.toLocaleString("fr-FR")}</span>;
}

// Specific counter components
function AnimatedPatientsCounter() {
  return <AnimatedCounter type="patients" incrementInterval={10000} />;
}

function AnimatedDoctorsCounter() {
  return <AnimatedCounter type="doctors" incrementInterval={600000} />; // 10 minutes
}

function AnimatedPharmaciesCounter() {
  return <AnimatedCounter type="pharmacies" incrementInterval={3600000} />; // 1 hour
}

// Updated PatientPricing switches with improved design
function PatientPricing() {
  const [annual, setAnnual] = useState(false);

  // Prices
  const prices = {
    individual: { monthly: 9, annual: 108 },
    family: { monthly: 19, annual: 215 },
  };

  // Colors for each card
  const colors = {
    individual: { primary: "#2563EB", light: "#EFF6FF" },
    family: { primary: "#8B5CF6", light: "#F5F3FF" },
  };

  return (
    <div className="flex flex-col items-center w-full mx-auto px-0">
      {/* Toggle Buttons */}
      <div className="flex gap-4 mb-8">
        <button
          onClick={() => setAnnual(false)}
          className={`px-6 py-3 rounded-xl font-semibold transition-all duration-300 transform ${!annual
            ? "bg-blue-600 text-white shadow-lg scale-105"
            : "bg-gray-100 text-gray-700 hover:bg-blue-50"
            }`}
        >
          Mensuel
        </button>
        <button
          onClick={() => setAnnual(true)}
          className={`px-6 py-3 rounded-xl font-semibold transition-all duration-300 transform ${annual
            ? "bg-green-600 text-white shadow-lg scale-105"
            : "bg-gray-100 text-gray-700 hover:bg-green-50"
            }`}
        >
          Annuel
        </button>
      </div>

      {/* Cards Row */}
      <div className="flex flex-col sm:flex-row gap-8 w-full justify-center items-stretch">
        {/* Individual Card */}
        <div
          className="flex-1 bg-white rounded-2xl shadow-lg border-2 transition-all duration-500 hover:scale-[1.03] hover:shadow-xl min-w-[400px] max-w-[500px] flex flex-col"
          style={{ borderColor: colors.individual.light }}
        >
          <div className="p-6 flex flex-col justify-between text-center flex-1">
            <div className="flex flex-col items-center">
              <div
                className="px-4 py-2 rounded-xl font-semibold mb-3"
                style={{
                  background: colors.individual.light,
                  color: colors.individual.primary,
                }}
              >
                Individuel
              </div>
              <div className="flex items-baseline justify-center gap-2 mb-2 transition-all duration-500 ease-in-out">
                <span
                  className="text-4xl sm:text-5xl font-extrabold transition-all duration-500"
                  style={{ color: colors.individual.primary }}
                >
                  {annual
                    ? prices.individual.annual
                    : prices.individual.monthly}
                  <span
                    className="text-xl sm:text-2xl font-bold ml-1 align-top"
                    style={{ color: colors.individual.primary }}
                  >
                    DH
                  </span>
                </span>
                <span
                  className="text-base opacity-80 font-medium"
                  style={{ color: colors.individual.primary }}
                >
                  {annual ? "/an" : "/mois"}
                </span>
              </div>
              <ul className="space-y-2 text-sm mt-2 mb-4">
                {[
                  "Accès à tous les services partenaires",
                  "Réductions de 5% à 20%",
                  "Prendre rendez-vous en ligne",
                ].map((item, i) => (
                  <li
                    key={i}
                    className="flex items-center justify-center gap-2"
                  >
                    <svg
                      className="h-4 w-4"
                      style={{ color: colors.individual.primary }}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2.5"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <button
              className="w-full py-3 mt-auto rounded-xl font-bold text-white text-base transition-all duration-300 hover:scale-[1.04] shadow-lg"
              style={{
                background: `linear-gradient(90deg, ${colors.individual.primary} 0%, ${colors.individual.primary}cc 100%)`,
              }}
            >
              Choisir Individuel
            </button>
          </div>
        </div>

        {/* Family Card */}
        <div
          className="flex-1 bg-white rounded-2xl shadow-lg border-2 transition-all duration-500 hover:scale-[1.03] hover:shadow-xl min-w-[400px] max-w-[500px] flex flex-col"
          style={{ borderColor: colors.family.light }}
        >
          <div className="p-6 flex flex-col justify-between text-center flex-1">
            <div className="flex flex-col items-center">
              <div
                className="px-4 py-2 rounded-xl font-semibold mb-3"
                style={{
                  background: colors.family.light,
                  color: colors.family.primary,
                }}
              >
                Famille
              </div>
              <div className="flex items-baseline justify-center gap-2 mb-2 transition-all duration-500 ease-in-out">
                <span
                  className="text-4xl sm:text-5xl font-extrabold transition-all duration-500"
                  style={{ color: colors.family.primary }}
                >
                  {annual ? prices.family.annual : prices.family.monthly}
                  <span
                    className="text-xl sm:text-2xl font-bold ml-1 align-top"
                    style={{ color: colors.family.primary }}
                  >
                    DH
                  </span>
                </span>
                <span
                  className="text-base opacity-80 font-medium"
                  style={{ color: colors.family.primary }}
                >
                  {annual ? "/an" : "/mois"}
                </span>
              </div>
              <div className="text-xs font-medium text-gray-500 mb-2">
                Jusqu'à 5 membres inclus
              </div>
              <ul className="space-y-2 text-sm mt-2 mb-4">
                {[
                  "Accès à tous les services partenaires",
                  "Réductions de 5% à 20%",
                  "Prendre rendez-vous en ligne",
                  "Jusqu'à 5 membres de famille",
                ].map((item, i) => (
                  <li
                    key={i}
                    className="flex items-center justify-center gap-2"
                  >
                    <svg
                      className="h-4 w-4"
                      style={{ color: colors.family.primary }}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2.5"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <button
              className="w-full py-3 mt-auto rounded-xl font-bold text-white text-base transition-all duration-300 hover:scale-[1.04] shadow-lg"
              style={{
                background: `linear-gradient(90deg, ${colors.family.primary} 0%, ${colors.family.primary}cc 100%)`,
              }}
            >
              Choisir Famille
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Acceuil() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCity, setSelectedCity] = useState("Toutes les villes");
  const [citySearchQuery, setCitySearchQuery] = useState("Toutes les villes");
  const [filteredCities, setFilteredCities] = useState([]);
  const [showCityDropdown, setShowCityDropdown] = useState(false);
  const [doctors, setDoctors] = useState([]);
  const [establishments, setEstablishments] = useState([]);
  const [navOpen, setNavOpen] = useState(false);
  const [showHeader, setShowHeader] = useState(true);
  const [user, setUser] = useState(null);
  const [isPatient, setIsPatient] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [userLocation, setUserLocation] = useState(null);
  const [searchSuggestions, setSearchSuggestions] = useState([]);
  const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const lastScrollY = useRef(0);
  const ticking = useRef(false);
  const orgCacheRef = useRef({});
  const [orgCacheTick, setOrgCacheTick] = useState(0);

  // Handle logout
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setIsPatient(false);
    navigate('/');
  };

  // Moroccan cities
  const cities = [
    "Casablanca", "Rabat", "Fès", "Marrakech", "Agadir", "Tanger",
    "Meknès", "Oujda", "Kenitra", "Tétouan", "Safi", "Mohammedia",
    "Khouribga", "Beni Mellal", "El Jadida", "Nador", "Settat",
    "Laâyoune", "Salé", "Temara", "Berrechid", "Khémisset", "Inezgane",
    "Ksar El Kebir", "Larache", "Guelmim", "Berkane", "Taourirt", "Nador",
    "Tiznit", "Tan-Tan", "Ouarzazate", "Errachidia", "Zagora", "Midelt"
  ];

  // Get user's current location and reverse geocode to get city name
  const getCurrentLocation = () => {
    setLocationLoading(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          setUserLocation({ lat: latitude, lng: longitude });

          try {
            // Use free OpenStreetMap Nominatim service for reverse geocoding
            const response = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&accept-language=fr`
            );

            if (response.ok) {
              const data = await response.json();
              const address = data.address;
              const city = address.city || address.town || address.village || address.county;
              const region = address.state || address.region;

              const locationName = city || "Proximité";
              setSelectedCity(locationName);
              setCitySearchQuery(locationName);
            } else {
              setSelectedCity("Proximité");
              setCitySearchQuery("Proximité");
            }
          } catch (error) {
            console.error("Error reverse geocoding:", error);
            setSelectedCity("Proximité");
            setCitySearchQuery("Proximité");
          }

          setShowCityDropdown(false);
          setLocationLoading(false);
        },
        (error) => {
          console.error("Error getting location:", error);
          alert("Impossible d'obtenir votre position. Veuillez vérifier vos paramètres de géolocalisation.");
          setLocationLoading(false);
        }
      );
    } else {
      alert("La géolocalisation n'est pas supportée par votre navigateur.");
      setLocationLoading(false);
    }
  };

  // Filter cities based on search
  useEffect(() => {
    if (citySearchQuery.length > 0 && citySearchQuery !== "Proximité" && citySearchQuery !== "Toutes les villes") {
      const filtered = cities.filter(city =>
        city.toLowerCase().includes(citySearchQuery.toLowerCase())
      );
      setFilteredCities(filtered);
    } else {
      setFilteredCities(cities);
    }
  }, [citySearchQuery]);

  // Check if user is logged in
  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');


    if (token && userData) {
      try {
        const parsedUser = JSON.parse(userData);

        const userRole = parsedUser.role?.name || parsedUser.role_name || parsedUser.role || '';

        // Set user for all authenticated users
        setUser(parsedUser);

        // Check if user is a patient
        if (userRole === 'patient') {
          setIsPatient(true);
        } else if (['medecin', 'kine', 'orthophoniste', 'psychologue'].includes(userRole)) {
          setIsPatient(false);
        } else {
          // Fallback: check patient_profiles table via API
          const checkPatientStatus = async () => {
            try {
              const response = await api.get(`/patient-profiles/${parsedUser.id}`);
              if (response.data) {
                setIsPatient(true);
              } else {
                setIsPatient(false);
              }
            } catch (error) {
              // Fallback: if user_id exists and no role fields are defined, assume patient
              if (parsedUser.id && !parsedUser.role_id && !parsedUser.role && !parsedUser.role_name) {
                setIsPatient(true);
              }
            }
          };

          checkPatientStatus();
        }
      } catch (error) {
      }
    } else {
    }
  }, []);

  // Fallback: if token exists but no cached user, fetch current user once
  useEffect(() => {
    const init = async () => {
      try {
        const token = localStorage.getItem('token');
        const raw = localStorage.getItem('user');
        if (!token || raw) return;
        const res = await api.get('/user', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const u = res.data;
        setUser(u);
        const roleName = u?.role?.name || u?.role || u?.role_name || '';
        setIsPatient(String(roleName).toLowerCase() === 'patient');
        try { localStorage.setItem('user', JSON.stringify(u)); } catch (_) { }
      } catch (e) {
        // Silently ignore
      }
    };
    init();
  }, []);

  // Fetch all searchable users (excluding patients) from visanteFinalNewProd database
  useEffect(() => {
    const fetchData = async () => {
      try {
        // Try multiple endpoint strategies to get data
        let medicalStaff = [];
        let allEstablishments = [];

        // Fetch all users from users table excluding patients and admins
        try {
          const usersRes = await api.get("/users");
          const allUsers = Array.isArray(usersRes.data?.data) ? usersRes.data.data :
            Array.isArray(usersRes.data) ? usersRes.data : [];

          // Log the structure of users to understand the data
          if (allUsers.length > 0) {
          }

          // Log all unique roles to see what's in the database
          const uniqueRoles = [...new Set(allUsers.map(user => user.role?.name || user.role).filter(Boolean))];

          // Also check role_id and role object structure
          const roleStructures = allUsers.slice(0, 3).map(user => ({
            role: user.role,
            role_id: user.role_id,
            name: user.name
          }));

          // More flexible filtering - include all users except patients and admins
          const searchableUsers = allUsers.filter(user => {
            if (!user) return false;

            // Check both role object and direct role field
            const roleName = user.role?.name || user.role || '';
            const roleId = user.role_id;

            // Role ID 1 is typically patient, 3 might be admin - adjust based on your database
            const isPatientById = roleId === 1;
            const isAdminById = roleId === 3;

            // Also check by role name
            const roleNameLower = roleName.toLowerCase();
            const isPatientByName = roleNameLower.includes('patient') || roleNameLower === 'patient';
            const isAdminByName = roleNameLower.includes('admin') || roleNameLower === 'admin';

            const shouldExclude = isPatientById || isAdminById || isPatientByName || isAdminByName;

            if (!shouldExclude) {
            }

            return !shouldExclude;
          });


          // Use ALL searchable users as both medical staff and establishments
          // We'll categorize them in the search results based on their actual roles
          medicalStaff = searchableUsers;
          allEstablishments = searchableUsers;


        } catch (usersError) {
          console.error("Failed to fetch /users:", usersError);
          console.error("Error details:", usersError.response?.data || usersError.message);
        }

        // Also fetch dedicated organizations endpoint to get proper nom_* fields
        try {
          const orgsRes = await api.get("/organizations", { params: { include_unverified: true } });
          const orgs = Array.isArray(orgsRes.data?.data) ? orgsRes.data.data :
            Array.isArray(orgsRes.data) ? orgsRes.data : [];
          if (Array.isArray(orgs) && orgs.length) {
            // Merge organizations; prefer org objects later in suggestions
            allEstablishments = orgs;
          }
        } catch (orgsError) {
          console.warn("/organisations not available or failed:", orgsError.response?.data || orgsError.message);
        }

        // Log if no data found - need to check backend endpoints
        if (medicalStaff.length === 0 && allEstablishments.length === 0) {
          console.error("No data found from any API endpoints. Check backend routes and database connection.");
        }


        setDoctors(medicalStaff);
        setEstablishments(allEstablishments);

      } catch (error) {
        console.error("Error in fetchData:", error);
        // Set empty arrays as fallback
        setDoctors([]);
        setEstablishments([]);
      }
    };

    fetchData();
  }, []);

  // Heuristic to detect personal names (not establishments)
  const looksLikePersonName = (s) => {
    if (!s || typeof s !== 'string') return false;
    const lower = s.toLowerCase();
    const orgMarkers = ['clinique', 'pharmacie', 'parapharmacie', 'laboratoire', 'labo', 'centre', 'hopital', 'hospital', 'cabinet'];
    if (orgMarkers.some((m) => lower.includes(m))) return false;
    const parts = s.trim().split(/\s+/);
    return parts.length >= 2; // 2+ words -> likely a person
  };

  // Opportunistically enrich organization display names for top candidates
  useEffect(() => {
    if (!searchQuery) return;
    const orgRoles = [
      'clinique', 'clinic', 'pharmacie', 'pharmacy', 'parapharmacie', 'centre', 'centre_radiologie',
      'hospital', 'hopital', 'laboratory', 'laboratoire', 'labo_analyse', 'organization'
    ];
    const allUsers = [...establishments, ...doctors];
    const uniqueUsers = allUsers.filter((user, index, self) =>
      user && self.findIndex((u) => u && u.id === user.id) === index
    );
    const candidates = uniqueUsers
      .filter((user) => {
        const roleName = user?.role?.name || user?.role || user?.type || user?.role_name || '';
        const roleStr = typeof roleName === 'string' ? roleName.toLowerCase() : '';
        const typeStr = typeof user?.type === 'string' ? user.type.toLowerCase() : '';
        const isOrg = orgRoles.includes(roleStr) || orgRoles.includes(typeStr);
        if (!isOrg) return false;
        const hasOrgName = !!(user.nom_clinique || user.nom_pharmacie || user.nom_parapharmacie || user.nom_centre || user.nom_labo || user.org_name || user.organization_name || user.organisation_name);
        if (hasOrgName) return false;
        const cached = orgCacheRef.current[user.id];
        if (cached && (cached.nom_clinique || cached.nom_pharmacie || cached.nom_parapharmacie || cached.nom_centre || cached.nom_labo || cached.org_name || cached.name)) return false;
        return looksLikePersonName(user.name || '');
      })
      .slice(0, 8);

    if (candidates.length === 0) return;

    const controller = new AbortController();
    Promise.allSettled(
      candidates.map((c) => api.get(`/organizations/${c.id}`, { signal: controller.signal, params: { include_unverified: true } }))
    ).then((results) => {
      results.forEach((res, idx) => {
        if (res.status === 'fulfilled' && res.value?.data) {
          orgCacheRef.current[candidates[idx].id] = res.value.data;
        }
      });
      setOrgCacheTick((t) => t + 1);
    }).catch(() => { })

    return () => controller.abort();
  }, [searchQuery, establishments, doctors]);

  // Enhanced search suggestions logic with comprehensive profile matching
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery.length > 0) {
        const query = searchQuery.toLowerCase();
        const suggestions = [];
        // Combine all users and remove duplicates by ID
        // Prefer organizations first so org-enriched objects (with nom_*) win
        const allUsers = [...establishments, ...doctors];
        const uniqueUsers = allUsers.filter((user, index, self) =>
          user && self.findIndex(u => u && u.id === user.id) === index
        );

        // Search all unique users by name
        const matchingUsers = uniqueUsers.filter(user => {
          if (!user) return false;

          // Primary search by name fields
          const firstName = (user.prenom && typeof user.prenom === 'string') ? user.prenom.toLowerCase() : '';
          const lastName = (user.nom && typeof user.nom === 'string') ? user.nom.toLowerCase() : '';
          const fullName = `${firstName} ${lastName}`.trim();
          const name = (user.name && typeof user.name === 'string') ? user.name.toLowerCase() : '';

          // Secondary search fields
          const userRoleName = user.role?.name || user.role || '';
          const role = (userRoleName && typeof userRoleName === 'string') ? userRoleName.toLowerCase() : '';
          const city = (user.ville && typeof user.ville === 'string') ? user.ville.toLowerCase() : '';

          const matches = firstName.includes(query) ||
            lastName.includes(query) ||
            fullName.includes(query) ||
            name.includes(query) ||
            role.includes(query) ||
            city.includes(query);

          return matches;
        }).slice(0, 40);

        matchingUsers.forEach(user => {
          let category = 'Professionnel';
          let icon = 'doctor';
          let title = '';

          // Determine category and icon based on role (fallback to type)
          const userRoleName = user.role?.name || user.role || user.type || user.role_name || '';
          const userRoleStr = typeof userRoleName === 'string' ? userRoleName.toLowerCase() : '';
          const userTypeStr = typeof user?.type === 'string' ? user.type.toLowerCase() : '';

          if (userRoleStr === 'doctor' || userRoleStr === 'medecin') {
            category = 'Médecin';
            icon = 'doctor';
            title = 'Dr.';
          } else if (userRoleStr === 'dentist' || userRoleStr === 'dentiste') {
            category = 'Dentiste';
            icon = 'dentist';
            title = 'Dr.';
          } else if (userRoleStr === 'specialist' || userRoleStr === 'specialiste') {
            category = 'Spécialiste';
            icon = 'specialist';
            title = 'Dr.';
          } else if (userRoleStr === 'nurse' || userRoleStr === 'infirmier') {
            category = 'Infirmier';
            icon = 'nurse';
            title = '';
          } else if (userRoleStr === 'pharmacy' || userRoleStr === 'pharmacie') {
            category = 'Pharmacie';
            icon = 'pharmacy';
          } else if (userRoleStr === 'clinic' || userRoleStr === 'clinique') {
            category = 'Clinique';
            icon = 'clinic';
          } else if (userRoleStr === 'hospital' || userRoleStr === 'hopital') {
            category = 'Hôpital';
            icon = 'hospital';
          } else if (
            userRoleStr === 'laboratory' ||
            userRoleStr === 'laboratoire' ||
            userRoleStr === 'labo_analyse'
          ) {
            category = 'Laboratoire';
            icon = 'lab';
          } else if (userRoleStr === 'centre_radiologie') {
            category = 'Centre de radiologie';
            icon = 'lab';
          } else {
            // Use role as category for other types
            const roleName = user.role?.name || user.role || 'Professionnel';
            category = typeof roleName === 'string' ? roleName.charAt(0).toUpperCase() + roleName.slice(1) : 'Professionnel';
            icon = 'doctor';
            title = '';
          }

          // Prefer establishment name for organizations
          const orgRoles = [
            'clinique',
            'clinic',
            'pharmacie',
            'pharmacy',
            'parapharmacie',
            'centre',
            'centre_radiologie',
            'hospital',
            'hopital',
            'laboratory',
            'laboratoire',
            'labo_analyse',
            'organization',
            'organisation',
          ];
          const isOrganization = orgRoles.includes(userRoleStr) || orgRoles.includes(userTypeStr);

          const fullName = `${user.prenom || user.first_name || ''} ${user.nom || user.last_name || ''}`.trim();
          const cachedOrg = orgCacheRef.current[user.id] || {};
          const orgName =
            user.nom_clinique ||
            user.nom_pharmacie ||
            user.nom_parapharmacie ||
            user.nom_centre ||
            user.nom_labo ||
            user.org_name ||
            user.organization_name ||
            user.organisation_name ||
            cachedOrg.nom_clinique ||
            cachedOrg.nom_pharmacie ||
            cachedOrg.nom_parapharmacie ||
            cachedOrg.nom_centre ||
            cachedOrg.nom_labo ||
            cachedOrg.org_name ||
            cachedOrg.name ||
            (isOrganization ? user.name : null);

          const baseName = isOrganization ? (orgName || user.name || category) : (fullName || user.name || category);
          const finalName = (!isOrganization && title) ? `${title} ${baseName}` : baseName;

          const usedOrgName = Boolean(isOrganization && orgName);
          // If this is an organization but we still only have a personal-looking name and no cached org data yet, skip for now
          if (isOrganization && !usedOrgName) {
            const hasCached = Boolean(cachedOrg && (cachedOrg.nom_clinique || cachedOrg.nom_pharmacie || cachedOrg.nom_parapharmacie || cachedOrg.nom_centre || cachedOrg.nom_labo || cachedOrg.org_name || cachedOrg.name));
            const personalLike = looksLikePersonName(user.name || '');
            if (!hasCached && personalLike) {
              return; // skip this suggestion until enrichment fills org name
            }
          }

          suggestions.push({
            name: finalName,
            specialty: user.specialite || user.specialty || category,
            location: user.ville || user.city || user.adresse || user.address || '',
            category: category,
            type: icon,
            id: user.id,
            profile: user,
            isOrganization,
            usedOrgName,
          });
        });
        // Sort: orgs with establishment names first, then orgs, then prefix match, then position, then alpha
        suggestions.sort((a, b) => {
          const aOrgName = a.usedOrgName ? 1 : 0;
          const bOrgName = b.usedOrgName ? 1 : 0;
          if (bOrgName - aOrgName !== 0) return bOrgName - aOrgName;
          const aOrg = a.isOrganization ? 1 : 0;
          const bOrg = b.isOrganization ? 1 : 0;
          if (bOrg - aOrg !== 0) return bOrg - aOrg;
          const q = (searchQuery || '').toLowerCase();
          const aName = (a.name || '').toLowerCase();
          const bName = (b.name || '').toLowerCase();
          const aStarts = aName.startsWith(q) ? 1 : 0;
          const bStarts = bName.startsWith(q) ? 1 : 0;
          if (bStarts - aStarts !== 0) return bStarts - aStarts;
          const aIdx = aName.indexOf(q);
          const bIdx = bName.indexOf(q);
          if (aIdx !== bIdx) return aIdx - bIdx;
          return a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' });
        });

        setSearchSuggestions(suggestions);
        setShowSearchSuggestions(suggestions.length > 0);
      } else {
        setShowSearchSuggestions(false);
        setSearchSuggestions([]);
      }
    }, 150); // Reduced debounce for faster response

    return () => clearTimeout(timeoutId);
  }, [searchQuery, doctors, establishments, orgCacheTick]);

  // Handle search functionality
  const handleSearch = (e) => {
    e.preventDefault();
    // If a city is selected, navigate to city search results
    if (selectedCity || citySearchQuery) {
      const cityToSearch = selectedCity || citySearchQuery;
      const params = new URLSearchParams();

      if (searchQuery.trim()) {
        params.set('q', searchQuery.trim());
      }

      // Add location data for proximity search
      if (cityToSearch === "Proximité" && userLocation) {
        params.set('lat', userLocation.lat.toString());
        params.set('lng', userLocation.lng.toString());
        params.set('radius', '5'); // 5km radius
      }

      // Handle "Toutes les villes" - redirect to /recherche without city parameter
      if (cityToSearch === "Toutes les villes") {
        const searchUrl = `/recherche${params.toString() ? '?' + params.toString() : ''}`;
        navigate(searchUrl);
      } else {
        const searchUrl = `/recherche/${encodeURIComponent(cityToSearch)}${params.toString() ? '?' + params.toString() : ''}`;
        navigate(searchUrl);
      }
    } else if (searchQuery.trim()) {
      // If only search query without city, redirect to general search
      const params = new URLSearchParams();
      params.set('q', searchQuery.trim());
      navigate(`/recherche?${params.toString()}`);
    } else {
      // Default to all cities search
      navigate('/recherche');
    }
  };

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest('.search-container')) {
        setShowSearchSuggestions(false);
      }
      if (!event.target.closest('.city-dropdown')) {
        setShowCityDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      if (!ticking.current) {
        window.requestAnimationFrame(() => {
          const currentScrollY = window.scrollY;

          // Set scroll state for navbar color change
          setIsScrolled(currentScrollY > 50);

          // Hide/show header logic
          if (currentScrollY > lastScrollY.current && currentScrollY > 80) {
            setShowHeader(false); // Hide on scroll down
          } else if (currentScrollY < lastScrollY.current) {
            setShowHeader(true); // Show on scroll up
          }
          lastScrollY.current = currentScrollY;
          ticking.current = false;
        });
        ticking.current = true;
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <>
      {/* Doctolib-style Header */}
      <header
        className={`border-b border-gray-200 bg-white sticky top-0 z-50 shadow-sm transition-transform duration-500 ${showHeader ? "translate-y-0" : "-translate-y-full"
          }`}
        style={{
          willChange: "transform",
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center">
              <div className="flex items-center gap-2 hover:opacity-80 transition-opacity cursor-pointer">
                <img
                  src="/visante.png"
                  alt="Vi-santé logo"
                  className="h-8 w-auto"
                />
                <span className="text-2xl font-bold text-blue-600">
                  Vi-santé
                </span>
              </div>
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center space-x-8">
              <a
                className="text-gray-700 hover:text-blue-600 font-medium text-sm transition-colors cursor-pointer"
                onClick={scrollToServices}
              >
                Services
              </a>
              <a
                className="text-gray-700 hover:text-blue-600 font-medium text-sm transition-colors cursor-pointer"
                onClick={scrollToHowItWorks}
              >
                Comment ça marche
              </a>
              <a
                className="text-gray-700 hover:text-blue-600 font-medium text-sm transition-colors cursor-pointer"
                onClick={scrollToContact}
              >
                Contact
              </a>
            </nav>

            {/* Desktop Auth Buttons / User Dashboard */}
            <div className="hidden md:flex items-center space-x-3">
              {user ? (
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => navigate(isPatient ? '/patient' : '/doc')}
                    className="flex items-center gap-2 text-gray-700 hover:text-blue-600 transition-colors p-2 rounded-lg hover:bg-blue-50"
                  >
                    <FaUser className="h-4 w-4" />
                    <span className="text-sm font-medium">Mon Espace</span>
                  </button>
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-2 text-gray-700 hover:text-red-600 transition-colors p-2 rounded-lg hover:bg-red-50"
                  >
                    <FaSignOutAlt className="h-4 w-4" />
                    <span className="text-sm font-medium">Déconnexion</span>
                  </button>
                  <div className="flex items-center gap-2 text-gray-700">
                    <span className="text-sm font-medium">
                      {user?.prenom} {user?.nom}
                    </span>
                  </div>
                </div>
              ) : (
                <>
                  <Link
                    to="/practitioner-connect"
                    className="px-4 py-2 text-blue-600 hover:text-blue-700 font-medium text-sm transition-colors"
                  >
                    Vous êtes praticien ?
                  </Link>
                  <Link
                    to="/patient-auth?sinscrire"
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm rounded-lg transition-colors"
                  >
                    Portail Patient
                  </Link>
                </>
              )}
            </div>

            {/* Mobile Menu Button */}
            <button
              className="md:hidden flex items-center justify-center p-2 rounded-lg hover:bg-gray-100 transition"
              onClick={() => setNavOpen(!navOpen)}
              aria-label="Ouvrir le menu"
            >
              {navOpen ? (
                <svg
                  className="w-6 h-6 text-gray-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              ) : (
                <RxHamburgerMenu className="w-6 h-6 text-gray-600" />
              )}
            </button>
          </div>
        </div>
        {/* Mobile Nav Dropdown */}
        {navOpen && (
          <div className="md:hidden bg-white shadow-lg border-t border-gray-100 px-4 py-3 animate-in fade-in duration-300">
            <nav className="flex flex-col gap-2">
              <a
                href="#services"
                className="px-3 py-2 rounded-lg text-gray-700 font-semibold hover:text-white hover:bg-gradient-to-r hover:from-blue-600 hover:to-green-400 transition-all duration-200 shadow-sm"
                onClick={() => {
                  setNavOpen(false);
                  scrollToServices();
                }}
              >
                Services
              </a>
              <a
                className="px-3 py-2 rounded-lg text-gray-700 font-semibold hover:text-white hover:bg-gradient-to-r hover:from-blue-600 hover:to-green-400 transition-all duration-200 shadow-sm"
                onClick={() => {
                  setNavOpen(false);
                  scrollToHowItWorks();
                }}
              >
                Comment ça marche
              </a>
              <a
                href="#contact"
                className="px-3 py-2 rounded-lg text-gray-700 font-semibold hover:text-white hover:bg-gradient-to-r hover:from-blue-600 hover:to-green-400 transition-all duration-200 shadow-sm"
                onClick={() => {
                  setNavOpen(false);
                  scrollToContact();
                }}
              >
                Contact
              </a>
              {user ? (
                <>
                  <div className="flex items-center gap-3 px-3 py-2 border-t border-gray-200 mt-2">
                    <span className="text-sm font-medium text-gray-700">
                      {user?.prenom} {user?.nom}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      setNavOpen(false);
                      navigate(isPatient ? '/patient' : '/doc');
                    }}
                    className="mt-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-green-500 text-white font-semibold hover:from-blue-700 hover:to-green-600 transition-all duration-200 shadow-lg flex items-center gap-2"
                  >
                    <FaUser className="h-4 w-4" />
                    Mon Espace
                  </button>
                  <button
                    onClick={() => {
                      setNavOpen(false);
                      handleLogout();
                    }}
                    className="mt-2 px-4 py-2 rounded-xl bg-gradient-to-r from-red-500 to-red-600 text-white font-semibold hover:from-red-600 hover:to-red-700 transition-all duration-200 shadow-lg flex items-center gap-2"
                  >
                    <FaSignOutAlt className="h-4 w-4" />
                    Déconnexion
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/practitioner-connect"
                    className="mt-2 px-4 py-2 rounded-xl border border-blue-600 bg-white text-blue-600 font-semibold transition-all duration-200 shadow-sm hover:bg-blue-600 hover:text-white"
                    onClick={() => setNavOpen(false)}
                  >
                    Vous êtes praticien ?
                  </Link>
                  <Link
                    to="/patient-auth"
                    className="mt-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-green-500 text-white font-semibold hover:from-blue-700 hover:to-green-600 transition-all duration-200 shadow-lg"
                    onClick={() => setNavOpen(false)}
                  >
                    Portail Patient
                  </Link>
                </>
              )}
            </nav>
          </div>
        )}
      </header>
      <div className="min-h-screen bg-gray-50">
        {/* Hero Section */}
        <section className="relative bg-gradient-to-br from-blue-600 via-blue-700 to-blue-800 text-white min-h-screen flex items-start justify-center" style={{ paddingTop: '120px' }}>
          {/* Background Pattern */}
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-0 left-0 w-full h-full" style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='4'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
            }} />
          </div>

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-8">
              <span className="inline-flex items-center bg-white/20 backdrop-blur-sm text-white px-4 py-2 rounded-full mb-6 font-semibold text-base">
                <FaStar className="h-4 w-4 mr-2" />
                Plateforme médicale N°1 au Maroc
              </span>
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold mb-6 leading-tight">
                Trouvez votre médecin et
                <br className="hidden sm:block" />
                <span className="text-blue-200"> prenez rendez-vous</span>
              </h1>
              <p className="text-xl text-blue-100 mb-8 max-w-3xl mx-auto">
                Votre Santé, Notre Priorité
              </p>
            </div>

            {/* Search Section */}
            <div className="max-w-6xl mx-auto px-4">
              <form onSubmit={handleSearch} className="relative">
                <div className="bg-white rounded-2xl lg:rounded-full shadow-xl p-3 lg:p-2 lg:pl-4 lg:pr-2 border border-gray-100 flex flex-col lg:flex-row items-stretch lg:items-center gap-3 lg:gap-2 focus-within:ring-2 focus-within:ring-blue-500">
                  {/* Search Input */}
                  <div className="relative lg:flex-[2] flex-1 min-w-0 lg:min-w-[280px] xl:min-w-[360px] search-container">
                    <div className="relative flex items-center">
                      <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                        <FaSearch className="h-5 w-5" />
                      </div>
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onFocus={() => setShowSearchSuggestions(true)}
                        placeholder="Médecin, spécialité, établissement..."
                        aria-label="Recherche (médecin, spécialité, établissement)"
                        autoComplete="off"
                        autoCorrect="off"
                        autoCapitalize="none"
                        className="w-full pl-10 pr-4 py-3 lg:py-3 min-h-[48px] lg:min-h-[44px] border-none rounded-2xl lg:rounded-full text-gray-800 placeholder-gray-500 focus:outline-none focus:ring-0 bg-transparent text-sm sm:text-base"
                      />
                    </div>
                    {showSearchSuggestions && searchSuggestions.length > 0 && (
                      <div className="absolute top-full left-0 right-0 sm:w-full bg-white border border-gray-200 rounded-lg shadow-lg z-50 mt-1 max-h-72 overflow-y-auto" style={{ zIndex: 100 }}>
                        {searchSuggestions.slice(0, 8).map((suggestion, index) => (
                          <div
                            key={index}
                            className="p-4 hover:bg-gray-50 active:bg-gray-100 cursor-pointer border-b border-gray-100 last:border-b-0 flex items-center gap-3 min-h-[60px]"
                            onClick={() => {
                              if (suggestion.id) {
                                const nameSlug = createSlug(suggestion.name);
                                const roleRaw = suggestion.profile?.type || suggestion.profile?.role_name || (typeof suggestion.profile?.role === 'string' ? suggestion.profile?.role : (suggestion.profile?.role?.name || ''));
                                const roleStr = (roleRaw || '').toString().toLowerCase();
                                try { localStorage.setItem(`profile_${nameSlug}`, JSON.stringify({ id: suggestion.id, name: suggestion.name, type: roleStr })); } catch (_) { }
                                const url = `/recherche/profil/${nameSlug}?id=${encodeURIComponent(suggestion.id)}${roleStr ? `&type=${encodeURIComponent(roleStr)}` : ''}`;
                                navigate(url);
                              } else {
                                setSearchQuery(suggestion.name);
                                setShowSearchSuggestions(false);
                              }
                            }}
                          >
                            {(() => {
                              const cachedOrg = orgCacheRef.current[suggestion.id] || {};
                              const imgSrc = pickProfileImageSrc({ ...(suggestion.profile || {}), ...(cachedOrg || {}) });
                              return imgSrc ? (
                                <img
                                  src={imgSrc}
                                  alt={suggestion.name}
                                  className="flex-shrink-0 w-10 h-10 rounded-full object-cover"
                                  onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/visante.png'; }}
                                />
                              ) : (
                                <div className="flex-shrink-0 w-10 h-10 bg-blue-50 rounded-full flex items-center justify-center">
                                  <FaUserMd className="h-5 w-5 text-blue-600" />
                                </div>
                              );
                            })()}
                            <div className="flex-grow min-w-0">
                              <div
                                className="font-medium text-gray-900 break-words"
                                style={{
                                  display: '-webkit-box',
                                  WebkitLineClamp: 2,
                                  WebkitBoxOrient: 'vertical',
                                  overflow: 'hidden',
                                }}
                              >
                                {suggestion.name}
                              </div>
                              {suggestion.specialty && (!suggestion.category || String(suggestion.specialty).toLowerCase().trim() !== String(suggestion.category).toLowerCase().trim()) && (
                                <div className="text-sm text-gray-500 truncate">{suggestion.specialty}</div>
                              )}
                              {suggestion.location && (
                                <div className="text-xs text-gray-400 flex items-center gap-1 truncate">
                                  <FaMapMarkerAlt className="h-3 w-3 flex-shrink-0" />
                                  <span className="truncate">{suggestion.location}</span>
                                </div>
                              )}
                            </div>
                            <div className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded-full flex-shrink-0">
                              {suggestion.category}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="lg:hidden h-px w-full bg-gray-200 mx-2"></div>
                  <div className="hidden lg:block h-8 w-px bg-gray-200"></div>

                  {/* City Dropdown */}
                  <div className="relative flex-1 min-w-0 lg:min-w-[160px] xl:min-w-[180px] city-dropdown">
                    <div className="relative flex items-center">
                      <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                        <FaMapMarkerAlt className="h-5 w-5" />
                      </div>
                      <input
                        type="text"
                        value={citySearchQuery}
                        onChange={(e) => {
                          setCitySearchQuery(e.target.value);
                          setShowCityDropdown(true);
                        }}
                        onFocus={() => setShowCityDropdown(true)}
                        placeholder={selectedCity || "Ville"}
                        aria-label="Ville"
                        autoComplete="off"
                        autoCorrect="off"
                        autoCapitalize="none"
                        className="w-full pl-10 pr-4 py-3 lg:py-3 min-h-[48px] lg:min-h-[44px] border-none rounded-2xl lg:rounded-full text-gray-800 placeholder-gray-500 focus:outline-none focus:ring-0 bg-transparent text-sm sm:text-base"
                      />
                    </div>
                    {showCityDropdown && (
                      <div className="absolute top-full left-0 right-0 sm:w-full bg-white border border-gray-200 rounded-lg shadow-lg z-50 mt-1" style={{ zIndex: 100, maxHeight: '220px', overflowY: 'hidden' }}>
                        <div
                          className="p-4 sm:p-3 hover:bg-gray-50 active:bg-gray-100 cursor-pointer border-b border-gray-100 text-gray-900 font-medium min-h-[48px] sm:min-h-auto flex items-center"
                          onClick={() => {
                            setSelectedCity("Toutes les villes");
                            setCitySearchQuery("Toutes les villes");
                            setUserLocation(null);
                            setShowCityDropdown(false);
                          }}
                        >
                          Toutes les villes
                        </div>
                        <div className="overflow-y-auto" style={{ maxHeight: '144px', overscrollBehavior: 'contain', WebkitOverflowScrolling: 'touch' }} onWheel={(e) => e.stopPropagation()}>
                          {filteredCities.length > 0 ? (
                            filteredCities.map((city, index) => (
                              <div
                                key={index}
                                className="p-4 sm:p-3 hover:bg-gray-50 active:bg-gray-100 cursor-pointer border-b border-gray-100 last:border-b-0 text-gray-900 min-h-[48px] sm:min-h-auto flex items-center"
                                onClick={() => {
                                  setSelectedCity(city);
                                  setCitySearchQuery(city);
                                  setUserLocation(null);
                                  setShowCityDropdown(false);
                                }}
                              >
                                {city}
                              </div>
                            ))
                          ) : (
                            <div className="p-4 sm:p-3 text-gray-500 text-center min-h-[48px] sm:min-h-auto flex items-center justify-center">
                              Aucune ville trouvée
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Buttons */}
                  <div className="flex flex-row items-center gap-2 w-full lg:w-auto">
                    <button
                      type="button"
                      onClick={getCurrentLocation}
                      disabled={locationLoading}
                      aria-label="Utiliser ma position"
                      className={`p-3 min-h-[48px] min-w-[48px] lg:min-h-[44px] lg:min-w-[44px] rounded-2xl lg:rounded-full transition-all duration-200 ${selectedCity === 'Proximité' ? 'bg-blue-700 text-white' : 'bg-gray-200 hover:bg-gray-300 text-gray-600'} ${locationLoading ? 'opacity-50' : ''} flex-shrink-0 justify-center flex items-center touch-manipulation`}
                      title="Rechercher à proximité"
                    >
                      {locationLoading ? (
                        <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        <FaLocationArrow className="h-5 w-5" />
                      )}
                    </button>
                    <button
                      type="submit"
                      aria-label="Rechercher"
                      className="bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold px-6 lg:px-5 py-3 min-h-[48px] lg:min-h-[44px] rounded-2xl lg:rounded-full transition-colors shadow-md flex-1 lg:flex-none lg:w-auto touch-manipulation"
                    >
                      <span className="sm:hidden">Rechercher</span>
                      <span className="hidden sm:inline">Rechercher</span>
                    </button>
                  </div>
                </div>
              </form>
            </div>

          </div>
        </section>

        {/* Services Section - Simplified */}
        <section className="py-12 bg-white" id="services">
          <div className="max-w-4xl mx-auto px-4 text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Nos Services
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 border border-gray-200 rounded-lg">
                <FaSearch className="h-8 w-8 text-blue-600 mx-auto mb-3" />
                <h3 className="font-semibold mb-2">Trouvez des professionnels</h3>
                <p className="text-gray-600 text-sm">Recherchez médecins, cliniques et pharmacies</p>
              </div>
              <div className="p-6 border border-gray-200 rounded-lg">
                <FaCalendarAlt className="h-8 w-8 text-green-600 mx-auto mb-3" />
                <h3 className="font-semibold mb-2">Prenez rendez-vous</h3>
                <p className="text-gray-600 text-sm">Connectez-vous directement aux professionnels</p>
              </div>
              <div className="p-6 border border-gray-200 rounded-lg">
                <FaClock className="h-8 w-8 text-purple-600 mx-auto mb-3" />
                <h3 className="font-semibold mb-2">Disponibilité 24h/7j</h3>
                <p className="text-gray-600 text-sm">Accès à la plateforme à tout moment</p>
              </div>
            </div>
          </div>
        </section>



        {/* Statistics Section */}
        <section className="py-12 sm:py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
              Vi-Santé en chiffres
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 sm:gap-8 text-center">
              <div className="bg-blue-50 rounded-xl p-6 sm:p-8 shadow hover:shadow-lg transition-all duration-300">
                <div className="text-3xl sm:text-5xl font-bold text-blue-600 mb-1 sm:mb-2 transition-all">
                  +<AnimatedPatientsCounter />
                </div>
                <div className="text-gray-700 font-semibold text-sm sm:text-base">
                  Patients inscrits
                </div>
              </div>

              <div className="bg-green-50 rounded-xl p-6 sm:p-8 shadow hover:shadow-lg transition">
                <div className="text-3xl sm:text-5xl font-bold text-green-600 mb-1 sm:mb-2">
                  +<AnimatedDoctorsCounter />
                </div>
                <div className="text-gray-700 font-semibold text-sm sm:text-base">
                  Médecins partenaires
                </div>
              </div>
              <div className="bg-pink-50 rounded-xl p-6 sm:p-8 shadow hover:shadow-lg transition">
                <div className="text-3xl sm:text-5xl font-bold text-pink-600 mb-1 sm:mb-2">
                  +<AnimatedPharmaciesCounter />
                </div>
                <div className="text-gray-700 font-semibold text-sm sm:text-base">
                  Pharmacies & parapharmacies
                </div>
              </div>
              <div className="bg-yellow-50 rounded-xl p-6 sm:p-8 shadow hover:shadow-lg transition">
                <div className="text-3xl sm:text-5xl font-bold text-yellow-600 mb-1 sm:mb-2">
                  4.8/5
                </div>
                <div className="text-gray-700 font-semibold text-sm sm:text-base">
                  Satisfaction client
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Testimonials Section */}
        <section className="py-16 bg-blue-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                Ce que disent nos patients
              </h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                Plus de 10 000 patients nous font confiance
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[
                {
                  name: "Sarah M.",
                  location: "Casablanca",
                  rating: 5,
                  text: "Excellent service ! J'ai pu prendre rendez-vous avec un cardiologue en quelques clics. L'interface est très intuitive.",
                  specialty: "Cardiologie"
                },
                {
                  name: "Ahmed K.",
                  location: "Rabat",
                  rating: 5,
                  text: "Vi-santé m'a fait économiser beaucoup d'argent sur mes consultations. Le système de réduction fonctionne parfaitement.",
                  specialty: "Médecine générale"
                },
                {
                  name: "Fatima L.",
                  location: "Marrakech",
                  rating: 5,
                  text: "Très pratique pour prendre des rendez-vous pour toute la famille. Les médecins sont professionnels et à l'écoute.",
                  specialty: "Pédiatrie"
                }
              ].map((testimonial, index) => (
                <div key={index} className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300">
                  <div className="flex items-center mb-4">
                    <div className="flex text-yellow-400">
                      {[...Array(testimonial.rating)].map((_, i) => (
                        <FaStar key={i} className="h-5 w-5" />
                      ))}
                    </div>
                    <span className="ml-2 text-sm text-gray-600">{testimonial.specialty}</span>
                  </div>
                  <FaQuoteLeft className="h-8 w-8 text-blue-200 mb-4" />
                  <p className="text-gray-700 mb-6 italic">"{testimonial.text}"</p>
                  <div className="flex items-center">
                    <div className="w-12 h-12 bg-gradient-to-r from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white font-bold">
                      {testimonial.name.charAt(0)}
                    </div>
                    <div className="ml-3">
                      <p className="font-semibold text-gray-900">{testimonial.name}</p>
                      <p className="text-sm text-gray-600">{testimonial.location}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section className="py-16 bg-white" id="howItWorks">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                Comment ça marche ?
              </h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                Prenez rendez-vous en 3 étapes simples
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
              {/* Step 1 */}
              <div className="border-2 rounded-xl bg-white p-6 shadow hover:shadow-lg transition-all duration-300">
                <div className="flex items-center mb-4">
                  <div className="rounded-full bg-blue-600 text-white w-12 h-12 flex items-center justify-center text-xl font-bold shadow flex-shrink-0">
                    1
                  </div>
                  <div className="ml-4 p-3 bg-blue-100 rounded-full flex items-center justify-center">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-8 w-8 text-blue-600"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                  </div>
                </div>
                <div className="text-center">
                  <h3 className="text-lg sm:text-xl font-bold mb-2">
                    Abonnez-vous
                  </h3>
                  <p className="text-sm sm:text-base text-gray-600">
                    Choisissez votre formule d'abonnement selon vos besoins.
                  </p>
                  <div className="mt-4 pt-4 border-t border-gray-100 w-full">
                    <span className="text-blue-600 font-medium text-sm">
                      Accès illimité à la plateforme
                    </span>
                  </div>
                </div>
              </div>

              {/* Step 2 */}
              <div className="border-2 rounded-xl bg-white p-6 shadow hover:shadow-lg transition-all duration-300">
                <div className="flex items-center mb-4">
                  <div className="rounded-full bg-green-600 text-white w-12 h-12 flex items-center justify-center text-xl font-bold shadow flex-shrink-0">
                    2
                  </div>
                  <div className="ml-4 p-3 bg-green-100 rounded-full flex items-center justify-center">
                    <FaUserMd className="h-8 w-8 text-green-600" />
                  </div>
                </div>
                <div className="text-center">
                  <h3 className="text-lg sm:text-xl font-bold mb-2">
                    Consultez nos partenaires
                  </h3>
                  <p className="text-sm sm:text-base text-gray-600">
                    Accédez à notre réseau de professionnels de santé et
                    établissements partenaires.
                  </p>
                  <div className="mt-4 pt-4 border-t border-gray-100 w-full">
                    <span className="text-green-600 font-medium text-sm">
                      Plus de 500 partenaires
                    </span>
                  </div>
                </div>
              </div>
              {/* Step 3 */}
              <div className="border-2 rounded-xl bg-white p-6 shadow hover:shadow-lg transition-all duration-300">
                <div className="flex items-center mb-4">
                  <div className="rounded-full bg-pink-600 text-white w-12 h-12 flex items-center justify-center text-xl font-bold shadow flex-shrink-0">
                    3
                  </div>
                  <div className="ml-4 p-3 bg-pink-100 rounded-full flex items-center justify-center">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-8 w-8 text-pink-600"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                      />
                    </svg>
                  </div>
                </div>
                <div className="text-center">
                  <h3 className="text-lg sm:text-xl font-bold mb-2">
                    Économisez
                  </h3>
                  <p className="text-sm sm:text-base text-gray-600">
                    Bénéficiez automatiquement de 5% à 20% de réduction sur tous
                    vos frais médicaux.
                  </p>
                  <div className="mt-4 pt-4 border-t border-gray-100 w-full">
                    <span className="text-pink-600 font-medium text-sm">
                      Sans démarche supplémentaire
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Data Protection Section */}
        <section className="py-12 sm:py-20 bg-gradient-to-br from-green-50 to-blue-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-10 sm:mb-16">
              <span className="inline-flex items-center bg-green-100 text-green-700 px-3 py-1 rounded-full mb-4 sm:mb-6 font-semibold text-xs sm:text-base">
                <FaShieldAlt className="h-4 w-4 mr-2" />
                Conformité CNDP - Loi 09-08
              </span>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-2 sm:mb-4 text-gray-900">
                Vos données personnelles sont protégées
              </h2>
              <p className="text-base sm:text-lg text-gray-600 max-w-3xl mx-auto">
                Vi-santé respecte scrupuleusement la loi marocaine 09-08 relative à la protection des personnes physiques
                à l'égard du traitement des données à caractère personnel et les directives de la CNDP.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {/* Conformité légale */}
              <div className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border border-green-100">
                <div className="flex items-center mb-4">
                  <div className="p-3 bg-green-100 rounded-full">
                    <svg className="h-8 w-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 ml-3">Conformité légale</h3>
                </div>
                <p className="text-gray-600 text-sm leading-relaxed">
                  Nos traitements de données sont déclarés auprès de la <strong>Commission Nationale de contrôle de la protection des Données à caractère Personnel (CNDP)</strong>
                  conformément à la loi 09-08.
                </p>
              </div>

              {/* Consentement éclairé */}
              <div className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border border-blue-100">
                <div className="flex items-center mb-4">
                  <div className="p-3 bg-blue-100 rounded-full">
                    <svg className="h-8 w-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 ml-3">Consentement éclairé</h3>
                </div>
                <p className="text-gray-600 text-sm leading-relaxed">
                  Vos données ne sont collectées qu'avec votre <strong>consentement explicite</strong> et utilisées uniquement
                  pour les finalités déclarées : gestion des rendez-vous, facturation et amélioration des services.
                </p>
              </div>

              {/* Protection des données */}
              <div className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border border-purple-100">
                <div className="flex items-center mb-4">
                  <div className="p-3 bg-purple-100 rounded-full">
                    <FaShieldAlt className="h-8 w-8 text-purple-600" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 ml-3">Protection avancée</h3>
                </div>
                <p className="text-gray-600 text-sm leading-relaxed">
                  Authentification à deux facteurs, sauvegarde automatique et accès sécurisé
                  garantissent la <strong>protection maximale</strong> de votre dossier médical personnel.
                </p>
              </div>

              {/* Droits des utilisateurs */}
              <div className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border border-orange-100">
                <div className="flex items-center mb-4">
                  <div className="p-3 bg-orange-100 rounded-full">
                    <svg className="h-8 w-8 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 ml-3">Vos droits</h3>
                </div>
                <p className="text-gray-600 text-sm leading-relaxed">
                  <strong>Accès, rectification, suppression</strong> de vos données à tout moment.
                  Contactez-nous pour exercer vos droits garantis par la loi marocaine.
                </p>
              </div>

              {/* Données de santé */}
              <div className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border border-red-100">
                <div className="flex items-center mb-4">
                  <div className="p-3 bg-red-100 rounded-full">
                    <svg className="h-8 w-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 ml-3">Données sensibles</h3>
                </div>
                <p className="text-gray-600 text-sm leading-relaxed">
                  Vos <strong>données de santé</strong> bénéficient d'une protection renforcée avec autorisation spéciale CNDP
                  et accès limité aux professionnels de santé habilités uniquement.
                </p>
              </div>

              {/* Transparence */}
              <div className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border border-teal-100">
                <div className="flex items-center mb-4">
                  <div className="p-3 bg-teal-100 rounded-full">
                    <svg className="h-8 w-8 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 ml-3">Transparence totale</h3>
                </div>
                <p className="text-gray-600 text-sm leading-relaxed">
                  Politique de confidentialité claire, durées de conservation définies,
                  et <strong>aucun transfert</strong> de données vers des pays tiers sans votre accord.
                </p>
              </div>
            </div>

          </div>
        </section>

        {/* Contact Section */}
        <section className="py-16 bg-white" id="contact">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <span className="inline-flex items-center bg-blue-100 text-blue-700 px-3 py-1 rounded-full mb-4 font-semibold text-xs sm:text-base">
                <FaEnvelope className="h-4 w-4 mr-2" />
                Contactez-nous
              </span>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                Besoin d'aide ?
              </h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                Notre équipe est à votre disposition pour répondre à toutes vos questions
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
              {/* Contact Info */}
              <div className="space-y-8">
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5 }}
                  className="flex items-start space-x-4"
                >
                  <div className="flex-shrink-0 w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600">
                    <FaMapPin className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">Notre Bureau</h3>
                    <p className="text-gray-600">
                      123 Boulevard Mohammed V<br />
                      Casablanca, Maroc
                    </p>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: 0.1 }}
                  className="flex items-start space-x-4"
                >
                  <div className="flex-shrink-0 w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center text-green-600">
                    <FaPhone className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">Téléphone</h3>
                    <p className="text-gray-600">
                      +212 5 22 00 00 00<br />
                      <span className="text-sm text-gray-500">Lundi - Vendredi, 9h - 18h</span>
                    </p>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                  className="flex items-start space-x-4"
                >
                  <div className="flex-shrink-0 w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center text-purple-600">
                    <FaEnvelope className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">Email</h3>
                    <p className="text-gray-600">
                      contact@vi-sante.ma<br />
                      support@vi-sante.ma
                    </p>
                  </div>
                </motion.div>
              </div>

              {/* Contact Form */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5 }}
                className="bg-gray-50 p-8 rounded-3xl"
              >
                <form className="space-y-6" onSubmit={(e) => e.preventDefault()}>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Nom complet</label>
                    <input type="text" className="w-full px-4 py-3 rounded-xl border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all" placeholder="Votre nom" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                    <input type="email" className="w-full px-4 py-3 rounded-xl border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all" placeholder="votre@email.com" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Message</label>
                    <textarea rows={4} className="w-full px-4 py-3 rounded-xl border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all" placeholder="Votre message..."></textarea>
                  </div>
                  <button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-xl transition-all duration-300 transform hover:scale-[1.02] shadow-lg hover:shadow-xl">
                    Envoyer le message
                  </button>
                </form>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Footer with Contact Section */}
        <footer className="bg-white border-t py-8" id="footer-contact">
          <div className="max-w-4xl mx-auto px-4 text-center">
            <div className="flex items-center justify-center gap-2 mb-4">
              <FaHeart className="h-5 w-5 text-blue-600" />
              <span className="text-xl font-bold text-blue-600">Vi-Santé</span>
            </div>
            <p className="text-sm text-gray-500">
              &copy; 2025 Vi-Santé. Tous droits réservés.
            </p>
          </div>
        </footer>
      </div>
    </>
  );
}

export default Acceuil;
