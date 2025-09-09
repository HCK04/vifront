import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { FaSearch, FaHospital, FaMapMarkerAlt, FaPhone, FaStar, FaArrowLeft, FaFilter, FaCalendarAlt, FaChevronDown, FaChevronLeft, FaChevronRight, FaClock, FaGraduationCap, FaBriefcase, FaCertificate, FaEuroSign, FaAccessibleIcon, FaTachometerAlt, FaUser, FaSignOutAlt, FaChevronUp } from 'react-icons/fa';
import api from '../api';
import { createSlug } from '../utils/slugUtils';
 
 

// Helper function to map organization types to role IDs
const getRoleIdFromType = (type) => {
  const typeToRoleId = {
    'clinique': 7,
    'pharmacie': 8,
    'parapharmacie': 9,
    'labo_analyse': 10,
    'centre_radiologie': 11
  };
  return typeToRoleId[type] || 7;
};

// ---- Doctolib-like calendar helpers ----
const dayOrder = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];

const normalizeDay = (d) => {
  if (!d) return '';
  const s = String(d)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
  if (dayOrder.includes(s)) return s;
  const map = { lun: 'lundi', mar: 'mardi', mer: 'mercredi', jeu: 'jeudi', ven: 'vendredi', sam: 'samedi', dim: 'dimanche' };
  if (map[s]) return map[s];
  const key = Object.keys(map).find((k) => s.startsWith(k));
  return key ? map[key] : s;
};

const parseArray = (val) => {
  if (!val) return [];
  if (Array.isArray(val)) return val.map(String);
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) return parsed.map(String);
    } catch (_) {
      // fall through to comma split
    }
    return val.split(',').map((s) => String(s).trim()).filter(Boolean);
  }
  return [];
};

const getWorkingDaysFromUser = (user) => {
  const pd = user?.profile_data || {};
  let jours = pd.jours_disponibles || user.jours_disponibles;
  if (!jours) {
    jours = user.medecinProfile?.jours_disponibles || user.kineProfile?.jours_disponibles || user.orthophonisteProfile?.jours_disponibles || user.psychologueProfile?.jours_disponibles;
  }
  const arr = parseArray(jours).map(normalizeDay).filter(Boolean);
  return Array.from(new Set(arr));
};

const getNextAppointmentDate = (user) => {
  const days = getWorkingDaysFromUser(user);
  if (days.length === 0) return null;
  const now = new Date();
  const maxLookAhead = 30;
  for (let i = 0; i < maxLookAhead; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() + i);
    const dow = normalizeDay(d.toLocaleDateString('fr-FR', { weekday: 'long' }));
    if (days.includes(dow)) return d;
  }
  return null;
};

// Map role/type to human label for badges and chips
const roleToLabel = (role) => {
  const r = (role || '').toLowerCase();
  if (r === 'medecin' || r === 'doctor') return 'Médecin';
  if (r === 'kine') return 'Kinésithérapeute';
  if (r === 'orthophoniste') return 'Orthophoniste';
  if (r === 'psychologue') return 'Psychologue';
  if (r === 'clinique') return 'Clinique';
  if (r === 'pharmacie') return 'Pharmacie';
  if (r === 'parapharmacie') return 'Parapharmacie';
  if (r === 'labo_analyse') return "Laboratoire d'analyses";
  if (r === 'centre_radiologie') return 'Centre de radiologie';
  return 'Autre';
};

// Extract up to two services for compact display
const getTopServices = (entity) => {
  const src = entity?.profile_data?.specialty ?? entity?.specialite;
  let list = [];
  if (Array.isArray(src)) {
    list = src;
  } else if (typeof src === 'string') {
    try {
      const parsed = JSON.parse(src);
      list = Array.isArray(parsed) ? parsed : src.split(',');
    } catch (e) {
      list = src.split(',');
    }
  }
  return list.map(s => String(s).trim()).filter(Boolean).slice(0, 2);
};

// Helper to choose the best human-readable name for slugs and profile/RDV routes
const getNameForSlug = (user) => {
  const fullName = `${user.prenom || user.first_name || ''} ${user.nom || user.last_name || ''}`.trim();
  const orgName = user.nom_clinique || user.nom_pharmacie || user.org_name || user.name;
  return orgName || fullName || user.name || 'profil';
};

// Resolve backend storage/image URLs to absolute URLs (robust handling for org/pharmacy images)
const resolveImageUrl = (path) => {
  if (!path) return '';
  let p = typeof path === 'string' ? path : String(path);
  p = p.trim().replace(/\\/g, '/');
  if (!p) return '';

  // Already absolute URL
  if (/^(https?:)?\/\//i.test(p)) return p.startsWith('//') ? `${window.location.protocol}${p}` : p;

  const baseURL = (api?.defaults?.baseURL || '').replace(/\/api\/?$/, '');
  const origin = baseURL || `${window.location.protocol}//${window.location.hostname}:8000`;

  // Normalize leading slash
  if (!p.startsWith('/')) p = `/${p}`;

  // If it already points to storage, return absolute
  if (/^\/storage\//i.test(p) || /\/storage\//i.test(p)) {
    return `${origin}${p}`;
  }

  // Common upload dirs we serve via /storage symlink
  const needsStoragePrefix = /^\/(imgs|images|uploads|upload|profiles|etablissements|clinic|clinique|clinics|parapharmacie|parapharmacies|parapharmacie_profiles|pharmacie|pharmacies|pharmacy|pharmacie_profiles|labo|laboratoire|radiologie|etablissement_images|gallery)\//i.test(p);
  if (needsStoragePrefix) {
    return `${origin}/storage${p}`;
  }

  // Fallback: assume the path is directly under backend public
  return `${origin}${p}`;
};

// Pick the best available profile picture path from user or profile_data
const pickProfileImage = (user) => {
  const pd = user?.profile_data || {};

  // Normalize various shapes (string, object with url/path/src/image/file, array) into a string path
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
      // Common keys that might hold the URL/path
      const candidates = [val.url, val.path, val.src, val.image, val.file, val[0]];
      for (const c of candidates) {
        const s = asStringPath(c);
        if (s) return s;
      }
      // JSON-stringifiable objects sometimes hide an array-ish string
      try {
        const str = String(val);
        if (str && str !== '[object Object]') return str;
      } catch (_) {}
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
      try {
        const parsed = JSON.parse(s);
        return Array.isArray(parsed) ? parsed : [];
      } catch (_) {
        // Comma-separated string fallback
        return s.includes(',') ? s.split(',').map((x) => x.trim()).filter(Boolean) : [s];
      }
    }
    return [];
  };

  const arrayCandidates = [
    user?.imgs,
    user?.gallery,
    pd?.imgs,
    pd?.gallery,
  ].flatMap(parseArrayish);

  const candidates = [
    user?.profile_image,
    user?.etablissement_image,
    user?.clinic_image,
    user?.logo,
    user?.avatar,
    user?.photo,
    pd?.profile_image,
    pd?.etablissement_image,
    pd?.clinic_image,
    pd?.logo,
    pd?.avatar,
    pd?.photo,
    ...arrayCandidates,
  ]
    .map(asStringPath)
    .map((x) => (typeof x === 'string' ? x.trim() : ''))
    .filter(Boolean);

  if (candidates.length === 0) return '';
  return resolveImageUrl(candidates[0]);
};

// Apply multi-select category filters client-side
const applyCategoryFilters = (items, categories) => {
  const active = (categories || []).filter(Boolean);
  if (active.length === 0 || active.includes('all') || active.includes('Tous les professionnels')) {
    return items;
  }
  const selected = new Set(active);
  return items.filter(u => {
    const raw = (u.type || u.role_name || (typeof u.role === 'string' ? u.role : (u.role?.name || '')));
    const label = roleToLabel(raw);
    return selected.has(label);
  });
};

// Moroccan cities list for dropdown (shared with Accueil pattern)
const cities = [
  "Casablanca", "Rabat", "Fès", "Marrakech", "Agadir", "Tanger",
  "Meknès", "Oujda", "Kenitra", "Tétouan", "Safi", "Mohammedia",
  "Khouribga", "Beni Mellal", "El Jadida", "Nador", "Settat",
  "Ksar El Kebir", "Larache", "Khemisset", "Guelmim", "Berrechid",
  "Taourirt", "Berkane", "Ouarzazate", "Al Hoceima", "Taza",
  "Taroudant", "Tiznit", "Errachidia", "Guercif", "Essaouira",
  "Sidi Kacem", "Ouezzane", "Youssoufia", "Midelt", "Ifrane",
  "Sidi Slimane", "Sidi Bennour", "Zagora", "Azrou", "Sefrou"
];

const CitySearchResults = () => {
  const { city } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [doctors, setDoctors] = useState([]);
  const [establishments, setEstablishments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalResults, setTotalResults] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const resultsPerPage = 20;
  const [sortBy, setSortBy] = useState(() => {
    try { return localStorage.getItem('search_sort') || 'relevance'; } catch (_) { return 'relevance'; }
  });
  const [selectedProfessional, setSelectedProfessional] = useState(null);
  const [activeTab, setActiveTab] = useState('essentiel');
  const [user, setUser] = useState(null);
  const [isPatient, setIsPatient] = useState(false);
  // Logout: clear session and return to home
  const handleLogout = useCallback(() => {
    try {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    } catch (_) {}
    setUser(null);
    setIsPatient(false);
    navigate('/');
  }, [navigate]);
  // Fallback session from localStorage for immediate header render
  const session = useMemo(() => {
    try {
      const t = localStorage.getItem('token');
      const raw = localStorage.getItem('user');
      if (t && raw) {
        const parsed = JSON.parse(raw);
        const role = parsed?.role?.name || parsed?.role || parsed?.role_name || '';
        const isPat = String(role).toLowerCase() === 'patient';
        return { u: parsed, isPat };
      }
    } catch (_) {}
    return { u: null, isPat: false };
  }, [user]);
  // Effective session values for immediate render
  const effectiveUser = user || session.u;
  const effectiveIsPatient = isPatient || session.isPat;
  // Load user session for header controls
  useEffect(() => {
    try {
      const token = localStorage.getItem('token');
      const raw = localStorage.getItem('user');
      if (token && raw) {
        const parsed = JSON.parse(raw);
        setUser(parsed);
        const role = parsed?.role?.name || parsed?.role || parsed?.role_name || '';
        setIsPatient(String(role).toLowerCase() === 'patient');
      }
    } catch (_) {}
  }, []);

  // Fallback: if token exists but no cached user, fetch current user
  useEffect(() => {
    const init = async () => {
      try {
        if (user) return;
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
        try { localStorage.setItem('user', JSON.stringify(u)); } catch (_) {}
      } catch (_) {}
    };
    init();
  }, [user]);
  const [baseResults, setBaseResults] = useState([]);
  const mapContainerRef = useRef(null); // DOM container for map
  const mapInstanceRef = useRef(null);  // window.L map instance
  const markersLayerRef = useRef(null); // simple marker layer (no clustering)
  const markersIndexRef = useRef(new Map()); // id -> Leaflet marker
  const [mapLoading, setMapLoading] = useState(false);
  const [geoTotal, setGeoTotal] = useState(0);
  const [geoDone, setGeoDone] = useState(0);
  const geocodeCacheRef = useRef({});
  const focusProfileRef = useRef(null);
  
  const [geocodeCache, setGeocodeCache] = useState({});
  const defaultCenter = { lat: 31.7917, lng: -7.0926 }; // Morocco approx center
  const cityCenters = useMemo(() => ({
    Casablanca: { lat: 33.5731, lng: -7.5898 },
    Rabat: { lat: 34.0209, lng: -6.8416 },
    Marrakech: { lat: 31.6295, lng: -7.9811 },
    'Fès': { lat: 34.0181, lng: -5.0078 },
    Agadir: { lat: 30.4278, lng: -9.5981 },
    Tanger: { lat: 35.7595, lng: -5.8340 },
  }), []);

  // Restore geocode cache
  useEffect(() => {
    try {
      const saved = localStorage.getItem('geocode_cache');
      if (saved) {
        const parsed = JSON.parse(saved);
        setGeocodeCache(parsed);
        geocodeCacheRef.current = parsed;
      }
    } catch (_) {}
  }, []);

  // Persist geocode cache
  useEffect(() => {
    geocodeCacheRef.current = geocodeCache;
    try {
      localStorage.setItem('geocode_cache', JSON.stringify(geocodeCache));
    } catch (_) {}
  }, [geocodeCache]);

  // Get search parameters from URL
  const urlSearchQuery = searchParams.get('q') || '';
  const urlSelectedRaw = searchParams.get('specialty') || '';
  const urlSelectedCategories = urlSelectedRaw
    ? urlSelectedRaw.split(',').map(decodeURIComponent).filter(Boolean)
    : [];
  const latitude = searchParams.get('lat');
  const longitude = searchParams.get('lng');
  const radius = searchParams.get('radius') || 5;
  
  // Local state for form inputs
  const [searchQuery, setSearchQuery] = useState(urlSearchQuery);
  const [cityInput, setCityInput] = useState(city || '');
  const [filteredCities, setFilteredCities] = useState(cities);
  const [cityQuery, setCityQuery] = useState('');
  const [showCityDropdown, setShowCityDropdown] = useState(false);
  const cityDropdownRef = useRef(null);
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const filterButtonRef = useRef(null);
  const filterPanelDesktopRef = useRef(null);
  const filterPanelMobileRef = useRef(null);
  const [selectedSpecialties, setSelectedSpecialties] = useState([]);
  const [selectedTimeSlots, setSelectedTimeSlots] = useState([]);
  const [selectedAvailability, setSelectedAvailability] = useState([]);
  const [isFiltering, setIsFiltering] = useState(false);
  const [animationKey, setAnimationKey] = useState(0);
  const [highlightId, setHighlightId] = useState(null);
  const [showScrollTop, setShowScrollTop] = useState(false);

  // Persist filter selections locally for back-navigation and direct visits
  useEffect(() => {
    try {
      const payload = {
        selectedSpecialties,
        selectedTimeSlots,
        selectedAvailability,
        searchQuery,
        cityInput,
      };
      localStorage.setItem('search_filters', JSON.stringify(payload));
    } catch (_) {}
  }, [selectedSpecialties, selectedTimeSlots, selectedAvailability, searchQuery, cityInput]);

  // A11y and animation helpers
  const mobilePanelTitleRef = useRef(null);
  const [isDesktop, setIsDesktop] = useState(false);
  const [mobilePanelEntering, setMobilePanelEntering] = useState(false);
  const [desktopPanelEntering, setDesktopPanelEntering] = useState(false);

  // Focus trap util for mobile off-canvas panel
  const getFocusableElements = (container) => {
    if (!container) return [];
    const selectors = [
      'a[href]',
      'area[href]',
      'input:not([disabled]):not([type="hidden"])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      'button:not([disabled])',
      '[tabindex]:not([tabindex="-1"])'
    ];
    return Array.from(container.querySelectorAll(selectors.join(','))).filter(
      (el) => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true'
    );
  };

  const handleMobileKeyDown = (e) => {
    if (e.key !== 'Tab') return;
    const focusables = getFocusableElements(filterPanelMobileRef.current);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first) {
        e.preventDefault();
        last.focus();
      }
    } else {
      if (document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  // Desktop breakpoint detection (Tailwind lg: 1024px)
  useEffect(() => {
    const mql = window.matchMedia('(min-width: 1024px)');
    const update = (e) => setIsDesktop(e.matches);
    setIsDesktop(mql.matches);
    mql.addEventListener('change', update);
    return () => mql.removeEventListener('change', update);
  }, []);

  // Animate panel enter on mount
  useEffect(() => {
    if (showFilterDropdown) {
      if (isDesktop) {
        requestAnimationFrame(() => setDesktopPanelEntering(true));
      } else {
        requestAnimationFrame(() => setMobilePanelEntering(true));
      }
    } else {
      setMobilePanelEntering(false);
      setDesktopPanelEntering(false);
    }
  }, [showFilterDropdown, isDesktop]);

  // Persist sort selection
  useEffect(() => {
    try { localStorage.setItem('search_sort', sortBy); } catch (_) {}
  }, [sortBy]);

  // Show scroll-to-top button
  useEffect(() => {
    const onScroll = () => {
      try { setShowScrollTop(window.scrollY > 400); } catch (_) {}
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close with animation depending on viewport
  const closeFilterPanel = useCallback(() => {
    if (!showFilterDropdown) return;
    if (!isDesktop) {
      setMobilePanelEntering(false);
      setTimeout(() => {
        setShowFilterDropdown(false);
        if (filterButtonRef.current) {
          filterButtonRef.current.querySelector('button')?.focus();
        }
      }, 300);
    } else {
      setDesktopPanelEntering(false);
      setTimeout(() => {
        setShowFilterDropdown(false);
        if (filterButtonRef.current) {
          filterButtonRef.current.querySelector('button')?.focus();
        }
      }, 200);
    }
  }, [showFilterDropdown, isDesktop]);

  // Auto-focus panel title on mobile open
  useEffect(() => {
    if (showFilterDropdown && !isDesktop) {
      if (mobilePanelTitleRef.current) {
        mobilePanelTitleRef.current.focus();
      }
    }
  }, [showFilterDropdown, isDesktop]);

  // Body scroll lock on mobile panel open
  useEffect(() => {
    if (showFilterDropdown && !isDesktop) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [showFilterDropdown, isDesktop]);

  // Update filtered cities based on typed query (not the selected city value)
  useEffect(() => {
    if (cityQuery && cityQuery.trim().length > 0) {
      setFilteredCities(cities.filter(c => c.toLowerCase().includes(cityQuery.toLowerCase())));
    } else {
      setFilteredCities(cities);
    }
  }, [cityQuery]);

  // When opening the city dropdown, always show the full unfiltered list initially
  useEffect(() => {
    if (showCityDropdown) {
      setCityQuery('');
      setFilteredCities(cities);
    }
  }, [showCityDropdown]);

  // Sync filters with URL parameters
  useEffect(() => {
    const specialtyRaw = searchParams.get('specialty') || '';
    const specialtyArr = specialtyRaw ? specialtyRaw.split(',').map(decodeURIComponent).filter(Boolean) : [];
    setSelectedSpecialties(specialtyArr);
    
    const timeRaw = searchParams.get('time') || '';
    const timeArr = timeRaw ? timeRaw.split(',').map(decodeURIComponent).filter(Boolean) : [];
    setSelectedTimeSlots(timeArr);
    
    const availRaw = searchParams.get('availability') || '';
    const availArr = availRaw ? availRaw.split(',').map(decodeURIComponent).filter(Boolean) : [];
    // Remove deprecated option if present in URL
    const cleanedAvail = availArr.filter(a => a !== 'Téléconsultation disponible');
    setSelectedAvailability(cleanedAvail);
  }, [searchParams]);

  // Rehydrate filters from localStorage if URL has no filters (keeps filters when returning from profile)
  useEffect(() => {
    const hasUrlFilters = !!(searchParams.get('specialty') || searchParams.get('time') || searchParams.get('availability'));
    if (hasUrlFilters) return;
    try {
      const raw = localStorage.getItem('search_filters');
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (!saved) return;
      if (Array.isArray(saved.selectedSpecialties)) setSelectedSpecialties(saved.selectedSpecialties);
      if (Array.isArray(saved.selectedTimeSlots)) setSelectedTimeSlots(saved.selectedTimeSlots);
      if (Array.isArray(saved.selectedAvailability)) setSelectedAvailability(saved.selectedAvailability);
      if (typeof saved.searchQuery === 'string') setSearchQuery(saved.searchQuery);
      if (typeof saved.cityInput === 'string') setCityInput(saved.cityInput);
      // Update URL to reflect restored filters so back/forward keeps state
      const params = new URLSearchParams();
      if (saved.searchQuery) params.set('q', saved.searchQuery);
      if (saved.selectedSpecialties?.length) params.set('specialty', saved.selectedSpecialties.join(','));
      if (saved.selectedTimeSlots?.length) params.set('time', saved.selectedTimeSlots.join(','));
      if (saved.selectedAvailability?.length) params.set('availability', saved.selectedAvailability.join(','));
      const savedCi = (saved.cityInput || '').trim();
      const hasCityParam = !!city;
      const nextCity = hasCityParam && savedCi && savedCi.toLowerCase() !== 'toutes les villes' ? savedCi : '';
      const qs = params.toString();
      const url = nextCity ? `/recherche/${encodeURIComponent(nextCity)}${qs ? `?${qs}` : ''}` : `/recherche${qs ? `?${qs}` : ''}`;
      navigate(url, { replace: true });
    } catch (_) {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Lazy initialize Leaflet map when the container enters viewport
  useEffect(() => {
    if (!mapContainerRef.current) return;
    let observer;
    let retryTimer;
    const initMap = () => {
      const L = window.L;
      if (!L || !mapContainerRef.current || mapInstanceRef.current) return;
      const map = L.map(mapContainerRef.current, { scrollWheelZoom: true, zoomControl: true, preferCanvas: true });
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        updateWhenIdle: true,
        keepBuffer: 2,
      }).addTo(map);
      // Use a simple LayerGroup to avoid grouping markers
      const group = L.layerGroup();
      map.addLayer(group);
      map.setView([defaultCenter.lat, defaultCenter.lng], 6);
      mapInstanceRef.current = map;
      markersLayerRef.current = group;
    };
    const onIntersect = (entries) => {
      if (entries[0]?.isIntersecting) {
        if (window.L) {
          initMap();
          if (observer) observer.disconnect();
        } else {
          // Retry until Leaflet script is ready
          retryTimer = setInterval(() => {
            if (window.L) {
              initMap();
              if (observer) observer.disconnect();
              clearInterval(retryTimer);
              retryTimer = null;
            }
          }, 150);
          // Safety stop after 10s
          setTimeout(() => { if (retryTimer) { clearInterval(retryTimer); retryTimer = null; } }, 10000);
        }
      }
    };
    observer = new IntersectionObserver(onIntersect, { root: null, threshold: 0.1 });
    observer.observe(mapContainerRef.current);
    return () => {
      if (observer) observer.disconnect();
      if (retryTimer) clearInterval(retryTimer);
    };
  }, [mapContainerRef.current]);

  // Geocode and render markers (free Nominatim) for ALL filtered results
  useEffect(() => {
    const L = window.L;
    if (!L || !mapInstanceRef.current || !markersLayerRef.current) return;
    let cancelled = false;
    const run = async () => {
      setMapLoading(true);
      const list = Array.isArray(doctors) ? doctors : [];
      const nextCache = { ...geocodeCacheRef.current };
      let cacheChanged = false;
      const group = markersLayerRef.current;
      group.clearLayers();
      markersIndexRef.current.clear();
      const bounds = L.latLngBounds([]);
      // Build unique addresses to minimize geocoding
      const items = list.map((item) => {
        const a = item.adresse || item.profile_data?.adresse || '';
        const v = item.ville || item.profile_data?.ville || '';
        const address = [a, v, 'Maroc'].filter(Boolean).join(', ');
        const title = getNameForSlug(item);
        const slug = createSlug(title);
        const latRaw = item.latitude ?? item.lat ?? item.profile_data?.latitude ?? item.profile_data?.lat;
        const lngRaw = item.longitude ?? item.lng ?? item.profile_data?.longitude ?? item.profile_data?.lng;
        const latNum = typeof latRaw === 'string' ? parseFloat(latRaw) : latRaw;
        const lngNum = typeof lngRaw === 'string' ? parseFloat(lngRaw) : lngRaw;
        const hasCoords = Number.isFinite(latNum) && Number.isFinite(lngNum);
        return { id: item.id, address, title, slug, cityName: v, coords: hasCoords ? { lat: latNum, lng: lngNum } : null };
      }).filter((x) => x.address || x.coords);

      // Direct items with precomputed coordinates (fast path)
      const directItems = items.filter((it) => !!it.coords);
      const toGeocodeItems = items.filter((it) => !it.coords && it.address);

      const addressMap = new Map();
      for (const it of toGeocodeItems) {
        if (!addressMap.has(it.address)) addressMap.set(it.address, []);
        addressMap.get(it.address).push(it);
      }
      setGeoTotal(items.length);
      setGeoDone(directItems.length);

      // Resolve all positions first (from cache or by geocoding), then add markers at once
      const resolved = [];
      const pushResolved = (pos, payloads) => {
        for (const p of payloads) {
          resolved.push({ pos, payload: p });
          bounds.extend([pos.lat, pos.lng]);
        }
      };

      // First add direct coordinate items (no geocoding)
      for (const p of directItems) {
        const pos = p.coords;
        const marker = L.marker([pos.lat, pos.lng], { title: p.title });
        marker.on('click', () => { if (focusProfileRef.current) focusProfileRef.current(p.id); });
        group.addLayer(marker);
        bounds.extend([pos.lat, pos.lng]);
        markersIndexRef.current.set(p.id, marker);
      }

      // From cache (add markers immediately for cached addresses)
      for (const [addr, listForAddr] of addressMap.entries()) {
        if (cancelled) return;
        const key = addr.toLowerCase();
        if (nextCache[key]) {
          // Add to map now for cached
          for (const p of listForAddr) {
            const pos = nextCache[key];
            const marker = L.marker([pos.lat, pos.lng], { title: p.title });
            marker.on('click', () => { if (focusProfileRef.current) focusProfileRef.current(p.id); });
            group.addLayer(marker);
            bounds.extend([pos.lat, pos.lng]);
            markersIndexRef.current.set(p.id, marker);
          }
          setGeoDone((d) => d + listForAddr.length);
        }
      }

      // Add quick fallback markers at city center for addresses not yet cached, to show something immediately
      for (const [addr, listForAddr] of addressMap.entries()) {
        if (cancelled) return;
        const key = addr.toLowerCase();
        if (nextCache[key]) continue;
        // pick city center if available
        const sample = listForAddr[0];
        const cityCenter = sample?.cityName && cityCenters[sample.cityName] ? cityCenters[sample.cityName] : null;
        const pos = cityCenter || defaultCenter;
        for (const p of listForAddr) {
          // if we already created a marker (shouldn't happen), skip
          if (markersIndexRef.current.has(p.id)) continue;
          const mk = L.marker([pos.lat, pos.lng], { title: p.title });
          mk.on('click', () => { if (focusProfileRef.current) focusProfileRef.current(p.id); });
          group.addLayer(mk);
          markersIndexRef.current.set(p.id, mk);
          bounds.extend([pos.lat, pos.lng]);
        }
      }

      // Initial fit to show cached + fallback markers quickly
      if (bounds.isValid()) {
        mapInstanceRef.current.fitBounds(bounds, { padding: [30, 30] });
      } else {
        const hasCity = city && city !== 'Proximité' && city !== 'Toutes les villes' && city !== 'undefined';
        const c = (hasCity && cityCenters[city]) ? cityCenters[city] : defaultCenter;
        mapInstanceRef.current.setView([c.lat, c.lng], hasCity ? 12 : 6);
      }

      // Geocode missing addresses concurrently and add markers as they resolve (progressive)
      const start = Math.max(0, (currentPage - 1) * resultsPerPage);
      const pageIds = new Set(list.slice(start, start + resultsPerPage).map((it) => it.id));
      const priorityTasks = [];
      const otherTasks = [];
      for (const [addr, listForAddr] of addressMap.entries()) {
        const key = addr.toLowerCase();
        if (!nextCache[key]) {
          const isPriority = listForAddr.some((p) => pageIds.has(p.id));
          (isPriority ? priorityTasks : otherTasks).push([addr, listForAddr]);
        }
      }
      const missingTasks = priorityTasks.concat(otherTasks);

      const CONCURRENCY = 5; // increased slightly for faster resolution while staying moderate
      const delay = (ms) => new Promise((r) => setTimeout(r, ms));
      let idx = 0;
      const worker = async () => {
        while (!cancelled && idx < missingTasks.length) {
          const myIndex = idx++;
          const [addr, listForAddr] = missingTasks[myIndex];
          const key = addr.toLowerCase();
          try {
            const paramsObj = { format: 'json', q: addr, limit: '1', addressdetails: '0', countrycodes: 'ma' };
            if (hasCitySelected && cityCenters[city]) {
              const c = cityCenters[city];
              const dLat = 0.25, dLng = 0.3; // approx bounding box around city
              const left = c.lng - dLng, right = c.lng + dLng, top = c.lat + dLat, bottom = c.lat - dLat;
              // viewbox is left,top,right,bottom (lon,lat)
              paramsObj.bounded = '1';
              paramsObj.viewbox = `${left},${top},${right},${bottom}`;
            }
            const params = new URLSearchParams(paramsObj);
            const url = `https://nominatim.openstreetmap.org/search?${params.toString()}`;
            const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
            if (res.ok) {
              const data = await res.json();
              if (Array.isArray(data) && data[0]) {
                const pos = { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
                nextCache[key] = pos;
                cacheChanged = true;
                for (const p of listForAddr) {
                  const existing = markersIndexRef.current.get(p.id);
                  if (existing) {
                    existing.setLatLng([pos.lat, pos.lng]);
                  } else {
                    const marker = L.marker([pos.lat, pos.lng], { title: p.title });
                    marker.on('click', () => { if (focusProfileRef.current) focusProfileRef.current(p.id); });
                    group.addLayer(marker);
                    markersIndexRef.current.set(p.id, marker);
                  }
                  bounds.extend([pos.lat, pos.lng]);
                }
                setGeoDone((d) => d + listForAddr.length);
              }
            }
          } catch (_) {}
          // small stagger to avoid burst
          await delay(80);
        }
      };

      const workers = Array.from({ length: Math.min(CONCURRENCY, missingTasks.length) }, () => worker());
      await Promise.all(workers);

      if (cancelled) return;
      if (cacheChanged) setGeocodeCache(nextCache);
      // Fit to markers if any
      if (bounds.isValid()) {
        mapInstanceRef.current.fitBounds(bounds, { padding: [30, 30] });
      } else {
        const hasCity = city && city !== 'Proximité' && city !== 'Toutes les villes' && city !== 'undefined';
        const c = (hasCity && cityCenters[city]) ? cityCenters[city] : defaultCenter;
        mapInstanceRef.current.setView([c.lat, c.lng], hasCity ? 12 : 6);
      }
      setMapLoading(false);
    };
    run();
    return () => { cancelled = true; };
  }, [doctors, city, cityCenters, currentPage, resultsPerPage, geocodeCache]);

  const hasCitySelected = city && city !== 'Proximité' && city !== 'Toutes les villes' && city !== 'undefined';
  const mapCenter = useMemo(() => {
    if (hasCitySelected && cityCenters[city]) return cityCenters[city];
    return defaultCenter;
  }, [hasCitySelected, city, cityCenters]);
  const defaultZoom = hasCitySelected ? 12 : 6;

  // removed old react-leaflet fit logic (now handled in geocoding effect)

  // Close dropdowns when clicking outside
  useEffect(() => {
    const onClickOutside = (e) => {
      if (cityDropdownRef.current && !cityDropdownRef.current.contains(e.target)) {
        setShowCityDropdown(false);
      }
      if (showFilterDropdown) {
        const clickedInsideButton = filterButtonRef.current && filterButtonRef.current.contains(e.target);
        const clickedInsideDesktop = filterPanelDesktopRef.current && filterPanelDesktopRef.current.contains(e.target);
        const clickedInsideMobile = filterPanelMobileRef.current && filterPanelMobileRef.current.contains(e.target);
        if (!clickedInsideButton && !clickedInsideDesktop && !clickedInsideMobile) {
          closeFilterPanel();
        }
      }
    };
    if (showCityDropdown || showFilterDropdown) {
      document.addEventListener('pointerdown', onClickOutside);
    }
    return () => document.removeEventListener('pointerdown', onClickOutside);
  }, [showCityDropdown, showFilterDropdown, closeFilterPanel]);

  // Close panels with Escape key
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeFilterPanel();
        setShowCityDropdown(false);
      }
    };
    if (showCityDropdown || showFilterDropdown) {
      document.addEventListener('keydown', onKeyDown);
    }
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [showCityDropdown, showFilterDropdown, closeFilterPanel]);

  const specialties = [
    'Tous les professionnels',
    'Médecin',
    'Kinésithérapeute',
    'Orthophoniste',
    'Psychologue',
    'Clinique',
    'Pharmacie',
    'Parapharmacie',
    'Laboratoire d\'analyses',
    'Centre de radiologie'
  ];

  // Keep city input synced with URL param when navigation changes
  useEffect(() => {
    setCityInput(city || '');
  }, [city]);

  // Canonicalize 'Toutes les villes' route segment to base /recherche
  useEffect(() => {
    if (!city) return;
    if (String(city).toLowerCase() === 'toutes les villes') {
      const qs = window.location.search || '';
      navigate(`/recherche${qs}`, { replace: true });
    }
  }, [city, navigate]);

  // Determine if logged-in user is a patient (avoid calling non-existent /patient-profiles/{id})
  useEffect(() => {
    try {
      const token = localStorage.getItem('token');
      const raw = localStorage.getItem('user');
      if (!token || !raw) return;
      const parsed = JSON.parse(raw);
      setUser(parsed);
      const roleName = parsed?.role?.name || parsed?.role || parsed?.role_name || '';
      setIsPatient(String(roleName).toLowerCase() === 'patient');
      // If role missing in cached user, fetch /user once to hydrate
      if (!roleName) {
        api.get('/user').then((res) => {
          const u = res?.data;
          if (!u) return;
          setUser(u);
          const rn = u?.role?.name || u?.role || u?.role_name || '';
          setIsPatient(String(rn).toLowerCase() === 'patient');
          try { localStorage.setItem('user', JSON.stringify(u)); } catch (_) {}
        }).catch(() => {});
      }
    } catch (_) {}
  }, []);

  // Fetch data based on city and search query
  useEffect(() => {
    // Don't fetch if we're on a profile route (city === "profil")
    if (city === "profil") {
      return;
    }
    
    const fetchResults = async () => {
      setLoading(true);
      try {
        // Fetch professionals and organizations separately
        let allUsers = [];
        
        // Fetch individual professionals
        try {
          let usersApiUrl = "/users";
          if (city === "Proximité" && latitude && longitude) {
            const params = new URLSearchParams({
              lat: latitude,
              lng: longitude,
              radius: radius
            });
            usersApiUrl = `/users?${params.toString()}`;
          }
          
          const usersResponse = await api.get(usersApiUrl);
          const users = Array.isArray(usersResponse.data?.data) ? usersResponse.data.data : 
                       Array.isArray(usersResponse.data) ? usersResponse.data : [];
          
          // Filter only individual professionals (not organizations)
          const individualProfessionals = users.filter(user => {
            const roleId = user.role_id;
            return roleId >= 2 && roleId <= 6; // medecin, kine, orthophoniste, psychologue
          });
          
          allUsers = [...individualProfessionals];
        } catch (error) {
          console.error('Error fetching individual professionals:', error);
        }
        
        // Fetch organizations using new API
        try {
          let orgApiUrl = "/organizations";
          let pharmacyApiUrl = "/pharmacies";
          let clinicApiUrl = "/clinics";
          
          if (city && city !== "Proximité" && city !== "Toutes les villes" && city !== 'undefined') {
            orgApiUrl = `/organizations/search?ville=${encodeURIComponent(city)}`;
            pharmacyApiUrl = `/pharmacies/search/city?ville=${encodeURIComponent(city)}`;
            clinicApiUrl = `/clinics/search?ville=${encodeURIComponent(city)}`;
          }

          // Always include unverified organizations so newly registered labs/radiology appear
          // during setup and testing. This ensures items with user.is_verified = 0 are returned.
          orgApiUrl += (orgApiUrl.includes('?') ? '&' : '?') + 'include_unverified=1';
          
          // Fetch clinics from dedicated API (with nom_clinique field)
          const clinicResponse = await api.get(clinicApiUrl);
          const clinicsData = clinicResponse.data;
          const clinics = Array.isArray(clinicsData?.data) ? clinicsData.data 
                             : Array.isArray(clinicsData) ? clinicsData 
                             : [];
          
          // Fetch general organizations (non-pharmacy, non-clinic)
          const orgResponse = await api.get(orgApiUrl);
          const organizations = Array.isArray(orgResponse.data) ? orgResponse.data.filter(org => org.type !== 'pharmacie' && org.type !== 'clinique') : [];
          
          // Fetch pharmacies from dedicated API
          const pharmacyResponse = await api.get(pharmacyApiUrl);
          const pharmacies = Array.isArray(pharmacyResponse.data) ? pharmacyResponse.data : [];
          
          // Transform organizations to match user structure
          const transformedOrgs = organizations.map(org => ({
            ...org,
            role_id: getRoleIdFromType(org.type),
            prenom: org.name,
            nom: '',
            name: org.name,
            // Set appropriate organization name field based on type
            nom_clinique: org.type === 'clinique' ? org.name : undefined,
            org_name: org.type !== 'clinique' && org.type !== 'pharmacie' ? org.name : undefined,
            specialite: Array.isArray(org.services)
              ? org.services.join(', ')
              : (typeof org.services === 'string' ? org.services : ''),
            adresse: org.adresse || org.location,
            ville: org.ville,
            type: org.type,
            role_name: org.type,
            profile_data: {
              specialty: org.services,
              ville: org.ville,
              adresse: org.adresse,
              org_presentation: org.org_presentation,
              services_description: org.services_description,
              description: org.description,
              presentation: org.presentation
            }
          }));

          // Debug logs to trace organization presence by type
          try {
            const orgCountsRaw = Array.isArray(orgResponse.data)
              ? orgResponse.data.reduce((acc, o) => {
                  const t = (o.type || '').toLowerCase();
                  acc[t] = (acc[t] || 0) + 1;
                  return acc;
                }, {})
              : {};
            console.log('[Search Debug] /organizations/search returned', {
              total: Array.isArray(orgResponse.data) ? orgResponse.data.length : 0,
              byType: orgCountsRaw,
              city,
              orgApiUrl,
            });

            const transformedCounts = transformedOrgs.reduce((acc, o) => {
              const t = (o.type || o.role_name || '').toLowerCase();
              acc[t] = (acc[t] || 0) + 1;
              return acc;
            }, {});
            console.log('[Search Debug] Transformed orgs counts', transformedCounts);
          } catch (e) {
            // no-op for debugging
          }
          
          // Transform pharmacies to match user structure
          const transformedPharmacies = pharmacies.map(pharmacy => ({
            ...pharmacy,
            role_id: getRoleIdFromType('pharmacie'),
            name: pharmacy.nom_pharmacie || pharmacy.name,
            prenom: pharmacy.nom_pharmacie,
            nom: '',
            specialite: Array.isArray(pharmacy.services) ? pharmacy.services.join(', ') : (pharmacy.services || ''),
            adresse: pharmacy.adresse,
            ville: pharmacy.ville,
            type: 'pharmacie',
            role_name: 'pharmacie',
            horaire_start: pharmacy.horaire_start,
            horaire_end: pharmacy.horaire_end,
            // Top-level image fields for pickProfileImage()
            etablissement_image: pharmacy.etablissement_image,
            profile_image: pharmacy.profile_image,
            gallery: pharmacy.gallery,
            imgs: pharmacy.imgs,
            disponible: typeof pharmacy.disponible !== 'undefined' ? pharmacy.disponible : true,
            vacation_mode: typeof pharmacy.vacation_mode !== 'undefined' ? pharmacy.vacation_mode : false,
            profile_data: {
              specialty: pharmacy.services,
              ville: pharmacy.ville,
              adresse: pharmacy.adresse,
              org_presentation: pharmacy.org_presentation,
              services_description: pharmacy.services_description,
              description: pharmacy.description,
              presentation: pharmacy.presentation,
              horaires: pharmacy.horaires,
              moyens_paiement: pharmacy.moyens_paiement,
              moyens_transport: pharmacy.moyens_transport,
              jours_disponibles: pharmacy.jours_disponibles,
              contact_urgence: pharmacy.contact_urgence,
              etablissement_image: pharmacy.etablissement_image,
              profile_image: pharmacy.profile_image,
              gallery: pharmacy.gallery,
              imgs: pharmacy.imgs,
              rating: pharmacy.rating,
              disponible: typeof pharmacy.disponible !== 'undefined' ? pharmacy.disponible : true
            }
          }));
          
          // Transform clinics to match user structure and DROP unnamed clinics
          const transformedClinics = clinics
            .map(clinic => {
              // Only keep clinics that have a valid name
              const clinicName = clinic.nom_clinique && String(clinic.nom_clinique).trim();
              if (!clinicName) return null;

              return {
                ...clinic,
                role_id: getRoleIdFromType('clinique'),
                name: clinicName,
                nom_clinique: clinicName, // Ensure this field is always set correctly
                prenom: clinicName,
                nom: '',
                specialite: Array.isArray(clinic.services) ? clinic.services.join(', ') : (clinic.services || ''),
                adresse: clinic.clinic_adresse || clinic.adresse,
                ville: clinic.clinic_ville || clinic.ville,
                type: 'clinique',
                role_name: 'clinique',
                profile_data: {
                  specialty: clinic.services,
                  ville: clinic.clinic_ville || clinic.ville,
                  adresse: clinic.clinic_adresse || clinic.adresse,
                  clinic_presentation: clinic.clinic_presentation,
                  services_description: clinic.services_description,
                  description: clinic.description,
                  presentation: clinic.presentation || clinic.clinic_presentation
                }
              };
            })
            .filter(Boolean);

          // Dedup strategy: if a professional entry is linked to a clinic (via nom_clinique/org_name)
          // and that clinic exists, keep the professional entry but rename it to the clinic name,
          // and remove the separate clinic card.
          const clinicSlugSet = new Set(
            transformedClinics
              .map((c) => createSlug(String(c.nom_clinique || c.name || '')))
              .filter(Boolean)
          );

          const mergedProfessionals = allUsers.map((u) => {
            const orgCandidate = u.nom_clinique || u.org_name || u.profile_data?.nom_clinique || u.profile_data?.org_name || '';
            const s = orgCandidate ? createSlug(String(orgCandidate)) : '';
            if (s && clinicSlugSet.has(s)) {
              return { ...u, asClinic: true, nom_clinique: orgCandidate };
            }
            return u;
          });

          const coveredSlugs = new Set(
            mergedProfessionals
              .filter((u) => u.asClinic)
              .map((u) => createSlug(String(u.nom_clinique || u.org_name || '')))
              .filter(Boolean)
          );

          const filteredClinics = transformedClinics.filter(
            (c) => !coveredSlugs.has(createSlug(String(c.nom_clinique || c.name || '')))
          );

          allUsers = [...mergedProfessionals, ...transformedOrgs, ...transformedPharmacies, ...filteredClinics];

          // Debug: composition before filtering
          try {
            const beforeCounts = allUsers.reduce((acc, u) => {
              const t = (u.type || u.role_name || '').toLowerCase();
              acc[t] = (acc[t] || 0) + 1;
              return acc;
            }, {});
            console.log('[Search Debug] Aggregated before filtering', {
              total: allUsers.length,
              byType: beforeCounts,
              city,
              selectedSpecialties,
              query: urlSearchQuery,
            });
          } catch (e) {
            // no-op
          }
        } catch (error) {
          console.error('Error fetching organizations:', error);
        }
        
        const filteredUsers = allUsers.filter(user => {
          if (!user) return false;
          
          // Exclude entities in vacation mode or marked unavailable (organizations/pharmacies)
          try {
            const vac = user.vacation_mode;
            const disp = user.disponible;
            const pdDisp = user.profile_data?.disponible;
            const isVacation = (typeof vac === 'boolean' && vac === true)
              || (typeof vac === 'number' && vac === 1)
              || (typeof vac === 'string' && ['1','true','oui','on'].includes(vac.toLowerCase()));
            const isUnavailableTop = (typeof disp === 'boolean' && disp === false)
              || (typeof disp === 'number' && disp === 0)
              || (typeof disp === 'string' && ['0','false','non','off'].includes(disp.toLowerCase()));
            const isUnavailablePD = (typeof pdDisp === 'boolean' && pdDisp === false)
              || (typeof pdDisp === 'number' && pdDisp === 0)
              || (typeof pdDisp === 'string' && ['0','false','non','off'].includes(pdDisp.toLowerCase()));
            if (isVacation || isUnavailableTop || isUnavailablePD) return false;
          } catch (_) {}

          const roleId = user.role_id;
          // Allow all individual professionals and all organization types (incl. centre_radiologie)
          const isValidProfessional = roleId >= 2 && roleId <= 11;
          
          if (!isValidProfessional) {
            return false;
          }
          
          const userCityFromUser = user.ville || '';
          const userCityFromMedecinProfile = user.medecinProfile?.ville || '';
          const userCityFromKineProfile = user.kineProfile?.ville || '';
          const userCityFromOrthophonisteProfile = user.orthophonisteProfile?.ville || '';
          const userCityFromPsychologueProfile = user.psychologueProfile?.ville || '';
          const userCityFromCliniqueProfile = user.cliniqueProfile?.ville || '';
          const userCityFromPharmacieProfile = user.pharmacieProfile?.ville || '';
          const userCityFromParapharmacieProfile = user.parapharmacieProfile?.ville || '';
          const userCityFromLaboProfile = user.laboAnalyseProfile?.ville || '';
          const userCityFromRadioProfile = user.centreRadiologieProfile?.ville || '';
          const userCityFromAddress = user.adresse || '';
          const userCityFromProfileData = user.profile_data?.ville || '';
          
          const userCity = userCityFromUser || userCityFromMedecinProfile || userCityFromKineProfile || 
                          userCityFromOrthophonisteProfile || userCityFromPsychologueProfile || 
                          userCityFromCliniqueProfile || userCityFromPharmacieProfile || 
                          userCityFromParapharmacieProfile || userCityFromLaboProfile || 
                          userCityFromRadioProfile || userCityFromAddress || userCityFromProfileData;
          
          let locationMatch = false;
          
          if (city === "Proximité" && latitude && longitude) {
            // For proximity search, we'll need coordinates from backend
            // For now, we'll include all users and let backend handle proximity filtering
            locationMatch = true;
          } else if (!city || city === 'undefined' || city === 'Toutes les villes') {
            // If no city specified or "Toutes les villes" selected, show all providers
            locationMatch = true;
          } else {
            // Regular city-based filtering - check all possible city fields
            if (userCity) {
              const userCityLower = userCity.toLowerCase();
              const searchCityLower = city.toLowerCase();
              locationMatch = userCityLower.includes(searchCityLower) || searchCityLower.includes(userCityLower);
            } else {
              locationMatch = false;
            }
          }
          
          // Filter by search query if provided - enhanced to search in profile data
          let searchMatch = true;
          if (urlSearchQuery) {
            const query = urlSearchQuery.toLowerCase();
            const nameCandidates = [
              user.nom_clinique,
              user.nom_pharmacie,
              user.org_name,
              user.name,
              `${user.prenom || user.first_name || ''} ${user.nom || user.last_name || ''}`.trim(),
            ].filter(Boolean).map(s => s.toLowerCase());
            const specialty = (user.specialite || '').toLowerCase();
            const address = (user.adresse || '').toLowerCase();
            
            // Also search in profile data if available
            let profileSpecialty = '';
            if (user.profile_data && user.profile_data.specialty) {
              if (Array.isArray(user.profile_data.specialty)) {
                profileSpecialty = user.profile_data.specialty[0].toLowerCase();
              } else if (typeof user.profile_data.specialty === 'string') {
                profileSpecialty = user.profile_data.specialty.toLowerCase();
              }
            }
            // Search within organization descriptive fields as well (presentation/description)
            const descriptionTexts = [
              user.profile_data?.org_presentation,
              user.profile_data?.presentation,
              user.profile_data?.description,
            ].filter(Boolean).map((s) => String(s).toLowerCase());

            searchMatch = nameCandidates.some(n => n.includes(query)) || 
                         specialty.includes(query) || 
                         address.includes(query) ||
                         profileSpecialty.includes(query) ||
                         descriptionTexts.some(d => d.includes(query)) ||
                         userCity.toLowerCase().includes(query);
          }
          
          // Specialty/category filters are applied later on top of base results
          const specialtyMatch = true;
          
          const finalMatch = locationMatch && searchMatch && specialtyMatch;
          if (!finalMatch) {
          }
          
          return finalMatch;
        });

        // Debug: composition after filtering
        try {
          const afterCounts = filteredUsers.reduce((acc, u) => {
            const t = (u.type || u.role_name || '').toLowerCase();
            acc[t] = (acc[t] || 0) + 1;
            return acc;
          }, {});
          console.log('[Search Debug] After filtering', {
            total: filteredUsers.length,
            byType: afterCounts,
          });
        } catch (e) {
          // no-op
        }
        
        // Base results (before category filters)
        setBaseResults(filteredUsers);
        
      } catch (error) {
        console.error("Error fetching search results:", error);
        setDoctors([]);
        setEstablishments([]);
        setTotalResults(0);
      } finally {
        setLoading(false);
      }
    };
    
    fetchResults();
  }, [city, urlSearchQuery, selectedSpecialties]);

  // Apply filters on top of base results and update displayed list
  useEffect(() => {
    let filtered = baseResults;
    
    // Apply specialty filters
    if (selectedSpecialties.length > 0) {
      filtered = applyCategoryFilters(filtered, selectedSpecialties);
    }
    
    // Apply time filters
    if (selectedTimeSlots.length > 0) {
      // Weekend availability: keep entities that work on Saturday or Sunday based on working days metadata
      if (selectedTimeSlots.includes('Weekend disponible')) {
        filtered = filtered.filter((u) => {
          try {
            const days = getWorkingDaysFromUser(u);
            return days.includes('samedi') || days.includes('dimanche');
          } catch (_) {
            return true; // if unknown, don't exclude
          }
        });
      }

      // 'Garde' availability: apply only to Pharmacie and Parapharmacie. Other categories are unaffected.
      if (selectedTimeSlots.includes('Garde')) {
        filtered = filtered.filter((u) => {
          const t = String(u.type || u.role_name || '').toLowerCase();
          if (t === 'pharmacie') {
            const val = u.guard;
            if (typeof val === 'boolean') return val;
            if (typeof val === 'number') return val === 1;
            if (typeof val === 'string') return ['1', 'true', 'oui', 'on'].includes(val.toLowerCase());
            return false; // explicit false/absent for pharmacies means not on guard
          }
          return true; // non-pharmacy types remain unaffected
        });
      }

      // Time-of-day filters (Matin/Après-midi/Soir) require explicit schedule slots which are not available yet.
      // Keep them as UI-only for now to maintain URL-sync and UX consistency.
    }
    
    // Apply availability filters (placeholder for now)
    if (selectedAvailability.length > 0) {
      // TODO: Implement availability filtering logic
    }
    
    setDoctors(filtered);
    setTotalResults(filtered.length);
    setCurrentPage(1);
  }, [baseResults, selectedSpecialties, selectedTimeSlots, selectedAvailability]);

  // Memoized sorting and counts for cleaner UI
  const sortedDoctors = useMemo(() => {
    const arr = [...doctors];
    try {
      if (sortBy === 'name_asc') {
        return arr.sort((a, b) => (getNameForSlug(a) || '').localeCompare(getNameForSlug(b) || '', 'fr', { sensitivity: 'base' }));
      }
      if (sortBy === 'name_desc') {
        return arr.sort((a, b) => (getNameForSlug(b) || '').localeCompare(getNameForSlug(a) || '', 'fr', { sensitivity: 'base' }));
      }
      return arr; // relevance (backend order)
    } catch (err) {
      console.error('[Search Debug] Sorting error:', err);
      return arr;
    }
  }, [doctors, sortBy]);

  const countsByLabel = useMemo(() => {
    const counts = baseResults.reduce((acc, u) => {
      const raw = (u.type || u.role_name || (typeof u.role === 'string' ? u.role : (u.role?.name || '')));
      const label = roleToLabel(raw);
      acc[label] = (acc[label] || 0) + 1;
      return acc;
    }, {});
    counts['Tous les professionnels'] = baseResults.length;
    return counts;
  }, [baseResults]);

  // Get paginated results - use sorted list
  const getAllResults = () => sortedDoctors;
  const paginatedResults = getAllResults().slice(
    (currentPage - 1) * resultsPerPage,
    currentPage * resultsPerPage
  );
  const totalPages = Math.ceil(sortedDoctors.length / resultsPerPage);
  
  // Map marker -> list card: focus and highlight
  const focusProfile = useCallback((targetId) => {
    try {
      const all = getAllResults();
      const idx = all.findIndex((u) => String(u.id) === String(targetId));
      if (idx === -1) return;
      const targetPage = Math.floor(idx / resultsPerPage) + 1;
      setHighlightId(targetId);
      if (targetPage !== currentPage) {
        setCurrentPage(targetPage);
      } else {
        requestAnimationFrame(() => {
          const el = document.getElementById(`result-card-${targetId}`);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            try { el.focus({ preventScroll: true }); } catch (_) {}
          }
        });
      }
    } catch (_) {}
  }, [getAllResults, resultsPerPage, currentPage]);

  // Expose focusProfile to map marker click handlers
  useEffect(() => {
    focusProfileRef.current = focusProfile;
  }, [focusProfile]);

  // When highlight is set or page changes, scroll to the card and clear highlight after a short delay
  useEffect(() => {
    if (!highlightId) return;
    const t = setTimeout(() => {
      const el = document.getElementById(`result-card-${highlightId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        try { el.focus({ preventScroll: true }); } catch (_) {}
      }
    }, 60);
    const clear = setTimeout(() => setHighlightId(null), 2200);
    return () => {
      clearTimeout(t);
      clearTimeout(clear);
    };
  }, [highlightId, currentPage]);

// Format user data for display
const formatUserForDisplay = (user) => {
const roleName = user.role?.name || user.role || user.role_name || user.type || '';
const fullName = `${user.prenom || user.first_name || ''} ${user.nom || user.last_name || ''}`.trim();
const orgName = user.nom_clinique || user.nom_pharmacie || user.org_name || user.name;
let displayName = orgName || fullName || 'Professionnel de santé';

let category = 'Professionnel';
let title = '';

const roleStr = (roleName || '').toLowerCase();
// Explicitly enforce clinic name display for clinic entities
if (roleStr === 'clinique' || (user.type || '').toLowerCase() === 'clinique' || (user.role_name || '').toLowerCase() === 'clinique') {
  displayName = user.nom_clinique || user.org_name || user.name || fullName || 'Clinique';
  title = '';
  category = 'Clinique';
}
if (roleStr === 'medecin' || roleStr === 'doctor') {
  category = 'Médecin';
  title = 'Dr.';
} else if (roleStr === 'kine') {
  category = 'Kinésithérapeute';
} else if (roleStr === 'orthophoniste') {
  category = 'Orthophoniste';
} else if (roleStr === 'psychologue') {
  category = 'Psychologue';
} else if (roleStr === 'pharmacie') {
  category = 'Pharmacie';
} else if (roleStr === 'parapharmacie') {
  category = 'Parapharmacie';
} else if (roleStr === 'labo_analyse') {
  category = "Laboratoire d'analyses";
} else if (roleStr === 'centre_radiologie') {
  category = 'Centre de radiologie';
}

// Handle specialty from profile data or user data
let displaySpecialty = user.specialite || user.specialty || category;
if (user.profile_data && user.profile_data.specialty) {
  if (Array.isArray(user.profile_data.specialty)) {
    displaySpecialty = user.profile_data.specialty[0] || category;
  } else if (typeof user.profile_data.specialty === 'string') {
    displaySpecialty = user.profile_data.specialty || category;
  }
} else if (Array.isArray(displaySpecialty)) {
  displaySpecialty = displaySpecialty[0] || category;
}
if (typeof displaySpecialty === 'string') {
  displaySpecialty = displaySpecialty.replace(/^\["?|"?\]$/g, '').replace(/"/g, '');
}

return {
  ...user,
  displayName,
  title,
  category,
  specialty: displaySpecialty,
  location: user.ville || user.profile_data?.ville || user.city || user.adresse || user.address || city,
  phone: user.telephone || user.phone || user.profile_data?.telephone || '',
  displayImage: pickProfileImage(user),
};
};

// ...

  // Build next URL with filters and optional city clear
  const navigateWithFilters = ({
    forcedCity,
    q = searchQuery,
    specialties = selectedSpecialties,
    times = selectedTimeSlots,
    availability = selectedAvailability,
    clearCity = false,
  } = {}) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (specialties.length > 0) params.set('specialty', specialties.join(','));
    if (times.length > 0) params.set('time', times.join(','));
    if (availability.length > 0) params.set('availability', availability.join(','));
    if (latitude && longitude) {
      params.set('lat', latitude);
      params.set('lng', longitude);
      if (radius) params.set('radius', radius);
    }
    // City resolution: allow explicit clearing via clearCity or forcedCity === 'Toutes les villes'
    let nextCity = '';
    const forced = (typeof forcedCity === 'string') ? forcedCity.trim() : '';
    const wantClear = clearCity || (forced && forced.toLowerCase() === 'toutes les villes');
    if (!wantClear) {
      const candidate = forced || (cityInput || '').trim();
      if (candidate && candidate.toLowerCase() !== 'toutes les villes') {
        nextCity = candidate;
      } else if (city && city !== 'undefined' && String(city).toLowerCase() !== 'toutes les villes') {
        nextCity = city;
      }
    }
    const qs = params.toString();
    const searchUrl = nextCity
      ? `/recherche/${encodeURIComponent(nextCity)}${qs ? `?${qs}` : ''}`
      : `/recherche${qs ? `?${qs}` : ''}`;
    navigate(searchUrl, { replace: true });
  };

  const handleSearch = (forcedCity) => navigateWithFilters({ forcedCity });

  // Apply filters and update URL
  const applyFilters = () => {
    setIsFiltering(true);
    setAnimationKey(prev => prev + 1);
    setShowFilterDropdown(false);
    navigateWithFilters({});
    // Reset filtering state after animation completes
    setTimeout(() => setIsFiltering(false), 600);
  };

  // Clear all filters including city
  const clearFilters = () => {
    setSelectedSpecialties([]);
    setSelectedTimeSlots([]);
    setSelectedAvailability([]);
    setSearchQuery('');
    setCityInput('Toutes les villes');
    setShowFilterDropdown(false);
    navigateWithFilters({ q: '', specialties: [], times: [], availability: [], clearCity: true });
  };

  // (Removed) Single specialty change handler in favor of multi-select chips


  // Quick filter chips (with counts)
  const chipDefs = [
    { label: 'Tous les professionnels', value: 'all' },
    { label: 'Médecin', value: 'Médecin' },
    { label: 'Kinésithérapeute', value: 'Kinésithérapeute' },
    { label: 'Orthophoniste', value: 'Orthophoniste' },
    { label: 'Psychologue', value: 'Psychologue' },
    { label: 'Clinique', value: 'Clinique' },
    { label: 'Pharmacie', value: 'Pharmacie' },
    { label: 'Parapharmacie', value: 'Parapharmacie' },
    { label: "Laboratoire d'analyses", value: "Laboratoire d'analyses" },
    { label: 'Centre de radiologie', value: 'Centre de radiologie' },
  ];

   const overlayEntering = mobilePanelEntering || desktopPanelEntering;

return (
  <>
    <style>{`
      @keyframes fadeInUp {
        from {
          opacity: 0;
          transform: translate3d(0, 30px, 0) scale(0.9);
        }
        to {
          opacity: 1;
          transform: translate3d(0, 0, 0) scale(1);
        }
      }
      
      @keyframes fadeOutDown {
        from {
          opacity: 1;
          transform: translate3d(0, 0, 0) scale(1);
        }
        to {
          opacity: 0;
          transform: translate3d(0, 30px, 0) scale(0.9);
        }
      }
    `}</style>
    <div className="min-h-screen bg-slate-50">
    {/* Doctolib-style Header */}
    <header className="fixed top-0 left-0 right-0 z-50 bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center">
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-2 hover:opacity-80 transition-opacity"
            >
              <img
                src="/visante.png"
                alt="Vi-santé logo"
                className="h-8 w-auto"
              />
              <span className="text-2xl font-bold text-blue-600">
                Vi-santé
              </span>
            </button>
          </div>
          
          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            {/* Navigation items removed as requested */}
          </nav>
          
          {/* Desktop Auth Buttons / User Space */}
          <div className="hidden md:flex items-center space-x-3">
            {effectiveUser ? (
              <>
                <button 
                  onClick={() => navigate(effectiveIsPatient ? '/patient' : '/doc')}
                  className="flex items-center gap-2 text-gray-700 hover:text-blue-600 transition-colors p-2 rounded-lg hover:bg-blue-50"
                >
                  <FaUser className="h-4 w-4" />
                  <span className="text-sm font-medium">Mon espace</span>
                </button>
                <button 
                  onClick={handleLogout}
                  className="flex items-center gap-2 text-gray-700 hover:text-red-600 transition-colors p-2 rounded-lg hover:bg-red-50"
                >
                  <FaSignOutAlt className="h-4 w-4" />
                  <span className="text-sm font-medium">Déconnexion</span>
                </button>
              </>
            ) : (
              <>
                <button 
                  onClick={() => navigate('/practitioner-connect')}
                  className="px-4 py-2 text-blue-600 hover:text-blue-700 font-medium text-sm transition-colors"
                >
                  Vous êtes praticien ?
                </button>
                <button 
                  onClick={() => navigate('/patient-auth')}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm rounded-lg transition-colors"
                >
                  Portail Patient
                </button>
              </>
            )}
          </div>
          
          {/* Mobile Menu Button */}
          <div className="md:hidden">
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-2 text-gray-600 hover:text-blue-600 transition-colors p-2"
            >
              <FaArrowLeft className="h-4 w-4" />
              <span className="font-medium text-sm">Retour</span>
            </button>
          </div>  
        </div>
      </div>
    </header>

    {/* Simple Header (hidden - Doctolib layout) */}
    <div className="hidden">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-gray-900">
              {city && city !== 'Toutes les villes' ? `Professionnels de santé à ${city}` : 'Tous les professionnels de santé'}
            </h1>
            <p className="text-sm text-gray-600">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-3 w-3" />
                    <input
                      type="text"
                      placeholder="Rechercher..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  
                  <button
                    onClick={handleSearch}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
                  >
                    Rechercher
                  </button>
                </div>
              </div>
            </p>
          </div>
        </div>
      </div>
    </div>

    {/* Doctolib-like Search & Filter Section */}
    <div className="bg-gradient-to-r from-blue-700 to-blue-600 pt-6 pb-8 mt-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-xl shadow-md" style={{ overflow: 'visible' }}>
          <div className="flex flex-col md:flex-row" style={{ overflow: 'visible' }}>
            <div className="flex-1 flex items-center gap-2 p-3 border-b md:border-b-0 md:border-r">
              <FaSearch className="text-gray-400 h-5 w-5 ml-1" />
              <input
                type="text"
                placeholder="Rechercher..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { navigateWithFilters({}); } }}
                className="w-full outline-none text-sm py-2"
              />
            </div>
            <div
              ref={cityDropdownRef}
              className="flex-1 flex items-center gap-2 p-3 border-b md:border-b-0 md:border-r relative city-dropdown"
              style={{ overflow: 'visible' }}
              onClick={() => { setShowCityDropdown(true); setCityQuery(''); setFilteredCities(cities); }}
            >
              <FaMapMarkerAlt className="text-gray-400 h-5 w-5 ml-1" />
              <input
                type="text"
                placeholder="Casablanca"
                value={cityInput}
                onChange={(e) => { setCityInput(e.target.value); setCityQuery(e.target.value); setShowCityDropdown(true); }}
                onFocus={() => { setShowCityDropdown(true); setCityQuery(''); setFilteredCities(cities); }}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSearch(cityInput); } }}
                className="w-full outline-none text-sm py-2"
              />
              <button
                type="button"
                className="ml-2 text-gray-500 hover:text-gray-700"
                aria-label="Ouvrir la liste des villes"
                onClick={() => { setShowCityDropdown(true); setCityQuery(''); setFilteredCities(cities); }}
              >
                <FaChevronDown className="h-4 w-4" />
              </button>
              {showCityDropdown && (
                <div className="absolute z-50 top-full left-0 right-0 bg-white border border-gray-200 rounded-lg shadow-lg mt-1" style={{ maxHeight: '220px', overflowY: 'hidden', minWidth: '200px' }}>
                  <div
                    className="p-3 hover:bg-gray-50 active:bg-gray-100 cursor-pointer border-b border-gray-100 text-gray-900 font-medium flex items-center"
                    onClick={() => {
                      const value = "Toutes les villes";
                      setCityInput(value);
                      setCityQuery('');
                      setShowCityDropdown(false);
                      handleSearch(value);
                    }}
                  >
                    Toutes les villes
                  </div>
                  <div className="overflow-y-auto" style={{ maxHeight: '144px', overscrollBehavior: 'contain', WebkitOverflowScrolling: 'touch' }} onWheel={(e) => e.stopPropagation()}>
                    {filteredCities.length > 0 ? (
                      filteredCities.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => {
                            setCityInput(c);
                            setCityQuery('');
                            setShowCityDropdown(false);
                            handleSearch(c);
                          }}
                          className="w-full text-left p-3 hover:bg-gray-50 active:bg-gray-100 border-b border-gray-100 last:border-b-0 text-gray-900 flex items-center"
                        >
                          {c}
                        </button>
                      ))
                    ) : (
                      <div className="p-3 text-sm text-gray-500">Aucune ville</div>
                    )}
                  </div>
                </div>
              )}
            </div>
            <button onClick={handleSearch} className="bg-blue-700 hover:bg-blue-800 text-white px-5 py-3 md:px-6 text-sm font-semibold">Rechercher</button>
          </div>
        </div>
        <div className="flex items-center gap-3 mt-4 text-sm">
          <div className="relative" ref={filterButtonRef}>
            <button 
              onClick={() => {
                if (showFilterDropdown) {
                  closeFilterPanel();
                } else {
                  setShowFilterDropdown(true);
                }
              }}
              aria-expanded={showFilterDropdown}
              aria-controls="filter-panel-overlay"
              aria-haspopup="dialog"
              className={`bg-white/10 text-white hover:bg-white/20 px-3 py-2 rounded-md flex items-center gap-2 transition-all duration-200 ease-out transform hover:scale-105 active:scale-95 ${
                showFilterDropdown ? 'bg-white/20 shadow-lg' : ''
              }`}
            >
              <FaFilter className={`h-4 w-4 transition-transform duration-200 ${
                showFilterDropdown ? 'rotate-180' : 'rotate-0'
              }`} /> 
              <span className="transition-all duration-200">Filtres</span>
              {(selectedSpecialties.length + selectedTimeSlots.length + selectedAvailability.length) > 0 && (
                <span className="bg-white text-gray-700 border border-gray-200 text-xs px-1.5 py-0.5 rounded-full ml-1 animate-pulse">
                  {selectedSpecialties.length + selectedTimeSlots.length + selectedAvailability.length}
                </span>
              )}
            </button>
            
            {/* Left-side filter panel is rendered within the main grid to push content. */}
          </div>
          <div className="ml-auto hidden md:flex items-center gap-2 bg-white rounded-md px-3 py-2 text-gray-700">
            <span className="text-xs text-gray-500">Trier</span>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="text-xs outline-none">
              <option value="relevance">Pertinence</option>
              <option value="name_asc">Nom A-Z</option>
              <option value="name_desc">Nom Z-A</option>
            </select>
          </div>
        </div>
        <div className="mt-3 text-white/90 text-sm">
          <span className="font-semibold">{totalResults}</span> résultat{totalResults !== 1 ? 's' : ''}{city && city !== 'undefined' && (<span> à <span className="font-semibold">{city}</span></span>)}
        </div>

        {/* Active filters chips */}
        {(searchQuery || selectedSpecialties.length > 0 || selectedTimeSlots.length > 0 || selectedAvailability.length > 0 || (city && String(city).toLowerCase() !== 'toutes les villes')) && (
          <div className="mt-2 flex flex-wrap gap-2">
            {city && String(city).toLowerCase() !== 'toutes les villes' && (
              <span className="inline-flex items-center bg-white text-gray-700 border border-gray-200 px-2 py-1 rounded-full text-xs shadow-sm">
                <span className="mr-1">{city}</span>
                <button
                  onClick={() => { setCityInput(''); navigateWithFilters({ clearCity: true }); }}
                  className="ml-1 rounded-full p-0.5 hover:bg-gray-100"
                  aria-label="Retirer la ville"
                >
                  ×
                </button>
              </span>
            )}
            {searchQuery && (
              <span className="inline-flex items-center bg-white text-gray-700 border border-gray-200 px-2 py-1 rounded-full text-xs shadow-sm">
                <span className="mr-1">Recherche: {searchQuery}</span>
                <button
                  onClick={() => { setSearchQuery(''); navigateWithFilters({ q: '' }); }}
                  className="ml-1 rounded-full p-0.5 hover:bg-gray-100"
                  aria-label="Effacer la recherche"
                >
                  ×
                </button>
              </span>
            )}
            {selectedSpecialties.map((s) => (
              <span key={s} className="inline-flex items-center bg-white text-gray-700 border border-gray-200 px-2 py-1 rounded-full text-xs shadow-sm">
                <span className="mr-1">{s}</span>
                <button
                  onClick={() => {
                    const next = selectedSpecialties.filter(x => x !== s);
                    setSelectedSpecialties(next);
                    navigateWithFilters({ specialties: next });
                  }}
                  className="ml-1 rounded-full p-0.5 hover:bg-gray-100"
                  aria-label={`Retirer ${s}`}
                >
                  ×
                </button>
              </span>
            ))}
            {selectedTimeSlots.map((t) => (
              <span key={t} className="inline-flex items-center bg-white text-gray-700 border border-gray-200 px-2 py-1 rounded-full text-xs shadow-sm">
                <span className="mr-1">{t}</span>
                <button
                  onClick={() => {
                    const next = selectedTimeSlots.filter(x => x !== t);
                    setSelectedTimeSlots(next);
                    navigateWithFilters({ times: next });
                  }}
                  className="ml-1 rounded-full p-0.5 hover:bg-gray-100"
                  aria-label={`Retirer ${t}`}
                >
                  ×
                </button>
              </span>
            ))}
            {selectedAvailability.map((a) => (
              <span key={a} className="inline-flex items-center bg-white text-gray-700 border border-gray-200 px-2 py-1 rounded-full text-xs shadow-sm">
                <span className="mr-1">{a}</span>
                <button
                  onClick={() => {
                    const next = selectedAvailability.filter(x => x !== a);
                    setSelectedAvailability(next);
                    navigateWithFilters({ availability: next });
                  }}
                  className="ml-1 rounded-full p-0.5 hover:bg-gray-100"
                  aria-label={`Retirer ${a}`}
                >
                  ×
                </button>
              </span>
            ))}
            <button
              onClick={clearFilters}
              className="text-white/90 underline text-xs ml-1 hover:text-white"
            >
              Effacer tout
            </button>
          </div>
        )}

      </div>
    </div>


    {/* Off-canvas Filter Panel (overlay, does not shift layout) */}
    {showFilterDropdown && (
      <div className="fixed inset-0 z-50">
        <div
          className={`absolute inset-0 bg-black/40 backdrop-blur-sm transition-all duration-300 ease-out ${overlayEntering ? 'opacity-100' : 'opacity-0'}`}
          aria-hidden="true"
        ></div>
        <aside
          id="filter-panel-overlay"
          ref={filterPanelMobileRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="filter-panel-overlay-title"
          className={`absolute inset-y-0 left-0 w-5/6 md:w-[420px] max-w-md bg-white shadow-2xl p-4 overflow-y-auto transform transition-all duration-300 ease-out ${overlayEntering ? 'translate-x-0 opacity-100' : '-translate-x-full opacity-0'}`}
          onKeyDown={handleMobileKeyDown}
        >
          <div className="flex items-center justify-between mb-4">
            <h3
              id="filter-panel-overlay-title"
              ref={mobilePanelTitleRef}
              tabIndex={-1}
              className="font-semibold text-gray-900"
            >
              Filtres
            </h3>
            <button onClick={clearFilters} className="text-xs text-gray-500 hover:text-gray-700">Effacer tout</button>
          </div>
          <div className="mb-4">
            <h4 className="text-sm font-medium text-gray-700 mb-2">Spécialité</h4>
            <div className="space-y-1 max-h-40 overflow-y-auto">
              {['Médecin','Kinésithérapeute','Orthophoniste','Psychologue','Clinique','Pharmacie','Parapharmacie',"Laboratoire d'analyses",'Centre de radiologie'].map((specialty) => (
                <label
                  key={specialty}
                  className="relative flex items-center space-x-2 text-sm hover:bg-gray-50 p-1 rounded"
                >
                  <input
                    type="checkbox"
                    checked={selectedSpecialties.includes(specialty)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedSpecialties([...selectedSpecialties, specialty]);
                      } else {
                        setSelectedSpecialties(selectedSpecialties.filter(s => s !== specialty));
                      }
                    }}
                    className="w-3 h-3 rounded border-gray-300 text-blue-600 focus:ring-blue-500 focus:ring-1"
                  />
                  <span className="text-gray-700">{specialty}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="mb-4">
            <h4 className="text-sm font-medium text-gray-700 mb-2">Horaires</h4>
            <div className="space-y-1">
              {['Matin (8h-12h)','Après-midi (12h-18h)','Soir (18h-20h)','Weekend disponible','Garde'].map((timeSlot) => (
                <label key={timeSlot} className="flex items-center space-x-2 text-sm hover:bg-gray-50 p-1 rounded">
                  <input type="checkbox" checked={selectedTimeSlots.includes(timeSlot)} onChange={(e) => { if (e.target.checked) { setSelectedTimeSlots([...selectedTimeSlots, timeSlot]); } else { setSelectedTimeSlots(selectedTimeSlots.filter(t => t !== timeSlot)); } }} className="w-3 h-3 rounded border-gray-300 text-blue-600 focus:ring-blue-500 focus:ring-1" />
                  <span className="text-gray-700">{timeSlot}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="mb-4">
            <h4 className="text-sm font-medium text-gray-700 mb-2">Disponibilité</h4>
            <div className="space-y-1">
              {['Disponible aujourd\'hui','Disponible cette semaine','Disponible ce mois'].map((availability) => (
                <label key={availability} className="flex items-center space-x-2 text-sm hover:bg-gray-50 p-1 rounded">
                  <input type="checkbox" checked={selectedAvailability.includes(availability)} onChange={(e) => { if (e.target.checked) { setSelectedAvailability([...selectedAvailability, availability]); } else { setSelectedAvailability(selectedAvailability.filter(a => a !== availability)); } }} className="w-3 h-3 rounded border-gray-300 text-blue-600 focus:ring-blue-500 focus:ring-1" />
                  <span className="text-gray-700">{availability}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex gap-2 pt-3 border-t">
                <button onClick={() => setShowFilterDropdown(false)} className="flex-1 px-3 py-2 text-sm text-gray-700 border border-gray-300 rounded hover:bg-gray-50 transition-all duration-200 hover:scale-105 active:scale-95">Annuler</button>
            <button onClick={applyFilters} className="flex-1 px-3 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-all duration-200 hover:scale-105 active:scale-95 hover:shadow-md">Appliquer</button>
          </div>
        </aside>
      </div>
    )}

    {/* Main Content */}
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Results list (left) */}
        <div className={`order-2 lg:order-1 lg:col-span-8`}>

        {loading ? (
          <div className="space-y-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white border border-gray-200 p-3 rounded-lg">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 flex-1">
                    <div className="w-10 h-10 bg-gray-100 rounded-full animate-pulse" />
                    <div className="flex-1">
                      <div className="h-3 w-40 bg-gray-100 rounded animate-pulse mb-2" />
                      <div className="h-2 w-56 bg-gray-100 rounded animate-pulse mb-1" />
                      <div className="h-2 w-32 bg-gray-100 rounded animate-pulse" />
                    </div>
                  </div>
                  <div className="w-28 h-8 bg-gray-100 rounded animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : paginatedResults.length > 0 ? (
          <div className="space-y-4">
            {paginatedResults.map((user, index) => {
              const formattedUser = formatUserForDisplay(user);
              const profileData = user.profile_data || {};
              const horaireStartRaw = (user.horaire_start || profileData.horaire_start || '08:00:00');
              const horaireEndRaw = (user.horaire_end || profileData.horaire_end || '18:00:00');
              const horaireStart = String(horaireStartRaw).substring(0, 5);
              const horaireEnd = String(horaireEndRaw).substring(0, 5);
              const hasExplicitHours = !!((user.horaire_start || profileData.horaire_start) && (user.horaire_end || profileData.horaire_end));
              const rawRole = String(user.type || user.role_name || (typeof user.role === 'string' ? user.role : (user.role?.name || ''))).toLowerCase();
              const actionsAllowed = rawRole !== 'pharmacie' && rawRole !== 'parapharmacie';
              const roleLabelValue = roleToLabel(user.type || user.role_name || (typeof user.role === 'string' ? user.role : (user.role?.name || '')));
              const openState = (() => {
                if (!hasExplicitHours) return null;
                try {
                  const [sh, sm] = String(horaireStart).split(':').map(n => parseInt(n, 10));
                  const [eh, em] = String(horaireEnd).split(':').map(n => parseInt(n, 10));
                  if ([sh, sm, eh, em].some(isNaN)) return null;
                  const now = new Date();
                  const nowMin = now.getHours() * 60 + now.getMinutes();
                  const startMin = sh * 60 + sm;
                  const endMin = eh * 60 + em;
                  if (endMin < startMin) {
                    return nowMin >= startMin || nowMin <= endMin;
                  }
                  return nowMin >= startMin && nowMin <= endMin;
                } catch (_) {
                  return null;
                }
              })();
              return (
                <div
                  id={`result-card-${user.id}`}
                  key={`${animationKey}-${user.id}`}
                  className={`bg-white ${highlightId === user.id ? 'border-2 border-blue-500 bg-blue-50' : 'border border-blue-200'} rounded-2xl p-5 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 ${isFiltering ? 'opacity-70' : 'opacity-100'} cursor-pointer outline-none`}
                  style={{ animation: 'fadeInUp 280ms ease-out', animationFillMode: 'both', animationDelay: `${Math.min(index, 10) * 30}ms` }}
                  onClick={() => {
                    const baseName = getNameForSlug(user);
                    const nameSlug = createSlug(baseName);
                    localStorage.setItem(`profile_${nameSlug}`, JSON.stringify({ id: user.id, name: baseName }));
                    navigate(`/recherche/profil/${nameSlug}?id=${user.id}`);
                  }}
                  role="link"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      const baseName = getNameForSlug(user);
                      const nameSlug = createSlug(baseName);
                      localStorage.setItem(`profile_${nameSlug}`, JSON.stringify({ id: user.id, name: baseName }));
                      navigate(`/recherche/profil/${nameSlug}?id=${user.id}`);
                    }
                  }}
                >
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left: minimal identity */}
                    <div className="lg:col-span-1 flex gap-4">
                      <img
                        src={formattedUser.displayImage || '/visante.png'}
                        alt={formattedUser.displayName}
                        className="h-16 w-16 rounded-full object-cover bg-gray-100 flex-shrink-0"
                        loading="lazy"
                        decoding="async"
                        width={64}
                        height={64}
                        referrerPolicy="no-referrer"
                        onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/visante.png'; }}
                        onClick={(e) => {
                          e.stopPropagation();
                          const baseName = getNameForSlug(user);
                          const nameSlug = createSlug(baseName);
                          localStorage.setItem(`profile_${nameSlug}`, JSON.stringify({ id: user.id, name: baseName }));
                          navigate(`/recherche/profil/${nameSlug}?id=${user.id}`);
                        }}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-col">
                          <button
                            className="text-blue-700 font-semibold hover:underline truncate"
                            onClick={(e) => {
                              e.stopPropagation();
                              const baseName = getNameForSlug(user);
                              const nameSlug = createSlug(baseName);
                              localStorage.setItem(`profile_${nameSlug}`, JSON.stringify({ id: user.id, name: baseName }));
                              navigate(`/recherche/profil/${nameSlug}?id=${user.id}`);
                            }}
                          >
                            {formattedUser.title ? `${formattedUser.title} ${formattedUser.displayName}` : formattedUser.displayName}
                          </button>
                          {!!roleLabelValue && (
                            <div className="mt-1">
                              <span className="inline-flex items-center justify-center rounded-full bg-blue-50 text-blue-700 text-[11px] px-2 py-0.5">
                                {roleLabelValue}
                              </span>
                            </div>
                          )}
                        </div>
                        {openState !== null && (
                          <div className={`mt-1 text-xs font-medium ${openState ? 'text-green-600' : 'text-red-600'}` }>
                            <span className={`inline-block w-2 h-2 rounded-full mr-1 ${openState ? 'bg-green-500' : 'bg-red-500'}`} />
                            {openState ? 'Ouvert' : 'Fermé'}
                          </div>
                        )}
                        {hasExplicitHours && (
                          <div className="mt-1 text-xs text-gray-500">
                            {horaireStart}–{horaireEnd}
                          </div>
                        )}
                        <div className="mt-4 flex flex-col gap-2">
                          <button
                            className="bg-gray-100 text-gray-700 px-3 py-1.5 rounded text-sm hover:bg-gray-200 border border-gray-300"
                            onClick={(e) => {
                              e.stopPropagation();
                              const baseName = getNameForSlug(user);
                              const nameSlug = createSlug(baseName);
                              localStorage.setItem(`profile_${nameSlug}`, JSON.stringify({ id: user.id, name: baseName }));
                              navigate(`/recherche/profil/${nameSlug}?id=${user.id}`);
                            }}
                            aria-label={`Voir le profil de ${formattedUser.displayName}`}
                          >
                            Voir profil
                          </button>
                          {actionsAllowed && (
                            <button
                              className="bg-blue-600 text-white px-3 py-1.5 rounded text-sm hover:bg-blue-700"
                              onClick={(e) => {
                                e.stopPropagation();
                                const baseName = getNameForSlug(user);
                                const nameSlug = createSlug(baseName);
                                localStorage.setItem(`profile_${nameSlug}`, JSON.stringify({ id: user.id, name: baseName }));
                                navigate(`/rendez-vous/${nameSlug}`);
                              }}
                              aria-label={`Prendre un rendez-vous avec ${formattedUser.displayName}`}
                            >
                              Prendre RDV
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right: 5-day grid with slots */}
                    <div className="lg:col-span-2">
                      <div className="grid grid-cols-5 gap-3">
                        {(() => {
                          const days = Array.from({ length: 5 }, (_, i) => {
                            const d = new Date();
                            d.setDate(d.getDate() + i);
                            const weekday = d.toLocaleDateString('fr-FR', { weekday: 'long' });
                            const dayShort = d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
                            return { d, weekday: normalizeDay(weekday), header: weekday, sub: dayShort };
                          });
                          const working = getWorkingDaysFromUser(user);
                          return days.map(({ d, weekday, header, sub }, colIdx) => {
                            const isPharmacyOrPara = rawRole === 'pharmacie' || rawRole === 'parapharmacie';
                            const isClinic = rawRole === 'clinique';
                            const active = (isPharmacyOrPara || isClinic) ? true : working.includes(weekday);
                            const times = active ? (() => {
                              try {
                                const [sh, sm] = String(horaireStart).split(':').map(n => parseInt(n, 10));
                                const [eh, em] = String(horaireEnd).split(':').map(n => parseInt(n, 10));
                                if ([sh, sm, eh, em].some(isNaN)) return [];
                                const out = [];
                                for (let h = sh; h <= eh; h++) {
                                  const hh = String(h).padStart(2, '0');
                                  // :00 always, respecting end boundary
                                  if (h < eh || 0 <= em) out.push(`${hh}:00`);
                                  // :30 only if before end hour
                                  if (h < eh) out.push(`${hh}:30`);
                                }
                                return out.slice(0, 4); // keep UI compact
                              } catch (_) {
                                return [];
                              }
                            })() : [];
                            return (
                              <div key={colIdx} className="text-center">
                                <div className="text-gray-700 font-medium capitalize">{header}</div>
                                <div className="text-gray-500 text-sm">{sub}</div>
                                <div className="mt-2 space-y-2">
                                  {times.length > 0 ? (
                                    times.map((t, idx) => (
                                      actionsAllowed ? (
                                        <button
                                          key={idx}
                                          className="w-full bg-blue-50 text-blue-700 px-3 py-2 rounded-md text-sm hover:bg-blue-100"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            const baseName = getNameForSlug(user);
                                            const nameSlug = createSlug(baseName);
                                            localStorage.setItem(`profile_${nameSlug}`, JSON.stringify({ id: user.id, name: baseName }));
                                            navigate(`/rendez-vous/${nameSlug}?time=${encodeURIComponent(t)}`);
                                          }}
                                          aria-label={`Prendre rendez-vous le ${header} à ${t}`}
                                          title={`Prendre rendez-vous le ${header} à ${t}`}
                                        >
                                          {t}
                                        </button>
                                      ) : (
                                        <div
                                          key={idx}
                                          className="w-full bg-blue-50 text-blue-700 px-3 py-2 rounded-md text-sm cursor-default select-none"
                                          aria-disabled="true"
                                          aria-label={`Créneau le ${header} à ${t} (réservation indisponible)`}
                                          title="Réservation indisponible"
                                          onClick={(e) => { e.stopPropagation(); }}
                                        >
                                          {t}
                                        </div>
                                      )
                                    ))
                                  ) : (
                                    <div className="h-10 flex items-center justify-center text-gray-400">—</div>
                                  )}
                                </div>
                              </div>
                            );
                          });
                        })()}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-16">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <FaSearch className="h-12 w-12 text-gray-400" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-3">Aucun praticien trouvé</h3>
            <p className="text-gray-600 mb-6 text-lg">Modifiez vos critères ou élargissez la zone de recherche.</p>
            <button
              onClick={() => {
                setSearchQuery('');
                clearFilters();
              }}
              className="bg-blue-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-blue-700 transition-colors"
            >
              Réinitialiser les filtres
            </button>
          </div>
        )}
        
        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex justify-center items-center mt-8 space-x-2">
            {/* Previous Button */}
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                currentPage === 1
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              Précédent
            </button>
            
            {/* Page Numbers */}
            <div className="flex space-x-1">
              {[...Array(totalPages)].map((_, index) => {
                const pageNumber = index + 1;
                const isCurrentPage = pageNumber === currentPage;
                
                // Show first page, last page, current page, and pages around current page
                if (
                  pageNumber === 1 ||
                  pageNumber === totalPages ||
                  (pageNumber >= currentPage - 1 && pageNumber <= currentPage + 1)
                ) {
                  return (
                    <button
                      key={pageNumber}
                      onClick={() => setCurrentPage(pageNumber)}
                      className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                        isCurrentPage
                          ? 'bg-blue-600 text-white'
                          : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      {pageNumber}
                    </button>
                  );
                } else if (
                  pageNumber === currentPage - 2 ||
                  pageNumber === currentPage + 2
                ) {
                  return (
                    <span key={pageNumber} className="px-2 py-2 text-gray-400">
                      ...
                    </span>
                  );
                }
                return null;
              })}
            </div>
            
            {/* Next Button */}
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                currentPage === totalPages
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              Suivant
            </button>
          </div>
        )}
        
        {/* Results Summary */}
        {doctors.length > 0 && (
          <div className="text-center mt-6 text-gray-600">
            Affichage de {((currentPage - 1) * resultsPerPage) + 1} à {Math.min(currentPage * resultsPerPage, doctors.length)} sur {doctors.length} résultats
          </div>
        )}
        </div>
        {/* Right: Carte OpenStreetMap (CDN) avec tous les résultats filtrés */}
        <div className="order-1 lg:order-2 lg:col-span-4 self-start" style={{ position: 'sticky', top: '6.5rem', zIndex: 20 }}>
          <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-lg" style={{ position: 'sticky', top: '6.5rem' }}>
            <div className="relative">
              <div
                ref={mapContainerRef}
                aria-label="Carte des résultats"
                style={{ width: '100%', height: 'min(520px, calc(100vh - 12rem))', borderRadius: '0.5rem' }}
              />
              {(mapLoading || geoDone < geoTotal) && (
                <div className="absolute top-2 left-2 z-[400] bg-white/90 backdrop-blur rounded px-2 py-1 text-xs shadow border border-gray-200 flex items-center gap-2" role="status" aria-live="polite">
                  <svg className="animate-spin h-4 w-4 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
                  </svg>
                  <span>{geoDone}/{geoTotal} chargés…</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      {showScrollTop && (
        <button
          type="button"
          onClick={() => { try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (_) { window.scrollTo(0, 0); } }}
          className="fixed bottom-6 right-6 z-50 rounded-full bg-blue-600 text-white shadow-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-white/60 p-3"
          aria-label="Revenir en haut de la page"
        >
          <FaChevronUp className="h-5 w-5" />
        </button>
      )}
    </div>
  </div>
  </>
);  
}

export default CitySearchResults;
