import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { FaSearch, FaHospital, FaMapMarkerAlt, FaPhone, FaStar, FaArrowLeft, FaFilter, FaCalendarAlt, FaChevronDown, FaChevronLeft, FaChevronRight, FaClock, FaGraduationCap, FaBriefcase, FaCertificate, FaEuroSign, FaAccessibleIcon, FaTachometerAlt, FaUser } from 'react-icons/fa';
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
  const [sortBy, setSortBy] = useState('relevance');
  const [selectedProfessional, setSelectedProfessional] = useState(null);
  const [activeTab, setActiveTab] = useState('essentiel');
  const [user, setUser] = useState(null);
  const [isPatient, setIsPatient] = useState(false);
  const [baseResults, setBaseResults] = useState([]);
  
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
  // Removed pharmacy/parapharmacy info popovers per request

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

  // Update filtered cities as user types
  useEffect(() => {
    if (cityInput && cityInput.trim().length > 0) {
      setFilteredCities(cities.filter(c => c.toLowerCase().includes(cityInput.toLowerCase())));
    } else {
      setFilteredCities(cities);
    }
  }, [cityInput]);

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

  // Check if user is logged in patient
  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    
    if (token && userData) {
      try {
        const parsedUser = JSON.parse(userData);
        
        
        const userRole = parsedUser.role || parsedUser.role_name || '';
        
        // Check if user is a patient by checking patient_profiles table via API
        const checkPatientStatus = async () => {
          try {
            const response = await api.get(`/patient-profiles/${parsedUser.id}`);
            if (response.data) {
              setUser(parsedUser);
              setIsPatient(true);
            } else {
            }
          } catch (error) {
            // Fallback: if user_id exists and no role fields are defined, assume patient
            if (parsedUser.id && !parsedUser.role_id && !parsedUser.role && !parsedUser.role_name) {
              setUser(parsedUser);
              setIsPatient(true);
            }
          }
        };
        
        checkPatientStatus();
      } catch (error) {
      }
    } else {
    }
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
              rating: pharmacy.rating
            }
          }));
          
          // Transform clinics to match user structure (already have nom_clinique from database)
          const transformedClinics = clinics.map(clinic => {
            // Always prioritize nom_clinique for clinics, never use users.name
            const clinicName = clinic.nom_clinique || 'Clinique sans nom';
            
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
          });
          
          allUsers = [...allUsers, ...transformedOrgs, ...transformedPharmacies, ...transformedClinics];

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
          if (t === 'pharmacie' || t === 'parapharmacie') {
            const val = u.guard;
            if (typeof val === 'boolean') return val;
            if (typeof val === 'number') return val === 1;
            if (typeof val === 'string') return ['1', 'true', 'oui', 'on'].includes(val.toLowerCase());
            return false; // explicit false/absent for relevant types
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
    } else if (roleStr === 'clinique') {
      category = 'Clinique';
    } else if (roleStr === 'pharmacie') {
      category = 'Pharmacie';
    } else if (roleStr === 'parapharmacie') {
      category = 'Parapharmacie';
    } else if (roleStr === 'labo_analyse') {
      category = 'Laboratoire d\'analyses';
    } else if (roleStr === 'centre_radiologie') {
      category = 'Centre de radiologie';
    }
    
    // Handle specialty from profile data or user data
    let displaySpecialty = user.specialite || user.specialty || category;
    
    // Check profile_data for specialty information
    if (user.profile_data && user.profile_data.specialty) {
      if (Array.isArray(user.profile_data.specialty)) {
        displaySpecialty = user.profile_data.specialty[0] || category;
      } else if (typeof user.profile_data.specialty === 'string') {
        displaySpecialty = user.profile_data.specialty || category;
      }
    } else if (Array.isArray(displaySpecialty)) {
      displaySpecialty = displaySpecialty[0] || category;
    }
    
    // Clean up any remaining array formatting
    if (typeof displaySpecialty === 'string') {
      displaySpecialty = displaySpecialty.replace(/^\["?|"?\]$/g, '').replace(/"/g, '');
    }
    
    return {
      ...user,
      displayName: displayName,
      title: title,
      category,
      specialty: displaySpecialty,
      location: user.ville || user.profile_data?.ville || user.city || user.adresse || user.address || city,
      phone: user.telephone || user.phone || user.profile_data?.telephone || '',
      rating: 4.5 + Math.random() * 0.5, // Mock rating
    };
  };

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (searchQuery) params.set('q', searchQuery);
    if (selectedSpecialties.length > 0) {
      params.set('specialty', selectedSpecialties.join(','));
    }
    if (selectedTimeSlots.length > 0) {
      params.set('time', selectedTimeSlots.join(','));
    }
    if (selectedAvailability.length > 0) {
      params.set('availability', selectedAvailability.join(','));
    }
    if (latitude && longitude) {
      params.set('lat', latitude);
      params.set('lng', longitude);
      if (radius) params.set('radius', radius);
    }
    const nextCity = (cityInput && cityInput.trim()) ? cityInput.trim() : (city && city !== 'undefined' ? city : '');
    const qs = params.toString();
    const searchUrl = nextCity
      ? `/recherche/${encodeURIComponent(nextCity)}${qs ? `?${qs}` : ''}`
      : `/recherche${qs ? `?${qs}` : ''}`;
    navigate(searchUrl, { replace: true });
  };
  
  // Apply filters and update URL
  const applyFilters = () => {
    setIsFiltering(true);
    setAnimationKey(prev => prev + 1);
    setShowFilterDropdown(false);
    handleSearch();
    // Reset filtering state after animation completes
    setTimeout(() => setIsFiltering(false), 600);
  };
  
  // Clear all filters
  const clearFilters = () => {
    setSelectedSpecialties([]);
    setSelectedTimeSlots([]);
    setSelectedAvailability([]);
    setShowFilterDropdown(false);
    const basePath = city && city !== 'undefined' ? `/recherche/${encodeURIComponent(city)}` : '/recherche';
    const params = new URLSearchParams();
    if (searchQuery) params.set('q', searchQuery);
    const qs = params.toString();
    navigate(`${basePath}${qs ? `?${qs}` : ''}`, { replace: true });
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
          
          {/* Desktop Auth Buttons / Patient Dashboard */}
          <div className="hidden md:flex items-center space-x-3">
            {isPatient ? (
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => navigate('/patient')}
                  className="flex items-center gap-2 text-gray-700 hover:text-blue-600 transition-colors p-2 rounded-lg hover:bg-blue-50"
                >
                  <FaTachometerAlt className="h-4 w-4" />
                  <span className="text-sm font-medium">Dashboard</span>
                </button>
                <div className="flex items-center gap-2 text-gray-700">
                  <div className="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-medium text-sm">
                    {user?.prenom?.charAt(0)?.toUpperCase()}{user?.nom?.charAt(0)?.toUpperCase()}
                  </div>
                  <span className="text-sm font-medium">
                    {user?.prenom} {user?.nom}
                  </span>
                </div>
              </div>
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
    <div className="bg-blue-700 pt-6 pb-8 mt-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-xl shadow-md" style={{ overflow: 'visible' }}>
          <div className="flex flex-col md:flex-row" style={{ overflow: 'visible' }}>
            <div className="flex-1 flex items-center gap-2 p-3 border-b md:border-b-0 md:border-r">
              <FaSearch className="text-gray-400 h-5 w-5 ml-1" />
              <input type="text" placeholder="Médecin généraliste" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full outline-none text-sm py-2" />
            </div>
            <div ref={cityDropdownRef} className="flex-1 flex items-center gap-2 p-3 border-b md:border-b-0 md:border-r relative city-dropdown" style={{ overflow: 'visible' }}>
              <FaMapMarkerAlt className="text-gray-400 h-5 w-5 ml-1" />
              <input
                type="text"
                placeholder="Casablanca"
                value={cityInput}
                onChange={(e) => { setCityInput(e.target.value); setShowCityDropdown(true); }}
                onFocus={() => setShowCityDropdown(true)}
                className="w-full outline-none text-sm py-2"
              />
              {showCityDropdown && (
                <div className="absolute z-50 top-full left-0 right-0 bg-white border border-gray-200 rounded-lg shadow-lg mt-1" style={{ maxHeight: '220px', overflowY: 'hidden', minWidth: '200px' }}>
                  <div
                    className="p-3 hover:bg-gray-50 active:bg-gray-100 cursor-pointer border-b border-gray-100 text-gray-900 font-medium flex items-center"
                    onClick={() => {
                      setCityInput("Toutes les villes");
                      setShowCityDropdown(false);
                    }}
                  >
                    Toutes les villes
                  </div>
                  <div className="overflow-y-auto" style={{ maxHeight: '144px', overscrollBehavior: 'contain', WebkitOverflowScrolling: 'touch' }} onWheel={(e) => e.stopPropagation()}>
                    {filteredCities.length > 0 ? (
                      filteredCities.slice(0, 5).map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => { setCityInput(c); setShowCityDropdown(false); }}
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
              aria-controls="filter-panel-desktop filter-panel-mobile"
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
                <span className="bg-white text-blue-700 text-xs px-1.5 py-0.5 rounded-full ml-1 animate-pulse">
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

      </div>
    </div>


    {/* Mobile Off-canvas Filter Panel */}
    {showFilterDropdown && (
      <div className="lg:hidden fixed inset-0 z-50">
        <div
          className={`absolute inset-0 bg-black/40 backdrop-blur-sm transition-all duration-300 ease-out ${mobilePanelEntering ? 'opacity-100' : 'opacity-0'}`}
          aria-hidden="true"
        ></div>
        <aside
          id="filter-panel-mobile"
          ref={filterPanelMobileRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="filter-panel-mobile-title"
          className={`absolute inset-y-0 left-0 w-5/6 max-w-sm bg-white shadow-2xl p-4 overflow-y-auto transform transition-all duration-300 ease-out ${mobilePanelEntering ? 'translate-x-0 opacity-100' : '-translate-x-full opacity-0'}`}
          onKeyDown={handleMobileKeyDown}
        >
          <div className="flex items-center justify-between mb-4">
            <h3
              id="filter-panel-mobile-title"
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
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {showFilterDropdown && (
          <div className="hidden lg:block lg:col-span-3">
            <aside
              id="filter-panel-desktop"
              ref={filterPanelDesktopRef}
              role="region"
              aria-labelledby="filter-panel-desktop-title"
              className={`bg-white border border-gray-200 rounded-lg shadow-xl p-4 max-h-[75vh] overflow-y-auto sticky top-24 transform transition-all duration-300 ease-out ${desktopPanelEntering ? 'translate-x-0 opacity-100 scale-100' : '-translate-x-4 opacity-0 scale-95'}`}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 id="filter-panel-desktop-title" className="font-semibold text-gray-900">Filtres</h3>
                <button onClick={clearFilters} className="text-xs text-gray-500 hover:text-gray-700">Effacer tout</button>
              </div>
              <div className="mb-4">
                <h4 className="text-sm font-medium text-gray-700 mb-2">Spécialité</h4>
                <div className="space-y-1 max-h-32 overflow-y-auto">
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
        {/* Results list (left) */}
        <div className={`${showFilterDropdown ? 'lg:col-span-5' : 'lg:col-span-8'}`}>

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
                  key={`${animationKey}-${user.id}`}
                  className={`bg-white border border-blue-200 rounded-2xl p-5 hover:shadow-md transition-all ${isFiltering ? 'opacity-70' : 'opacity-100'} cursor-pointer`}
                  onClick={() => {
                    const baseName = getNameForSlug(user);
                    const nameSlug = createSlug(baseName);
                    localStorage.setItem(`profile_${nameSlug}`, JSON.stringify({ id: user.id, name: baseName }));
                    navigate(`/recherche/profil/${nameSlug}`);
                  }}
                  role="link"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      const baseName = getNameForSlug(user);
                      const nameSlug = createSlug(baseName);
                      localStorage.setItem(`profile_${nameSlug}`, JSON.stringify({ id: user.id, name: baseName }));
                      navigate(`/recherche/profil/${nameSlug}`);
                    }
                  }}
                >
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left: minimal identity */}
                    <div className="lg:col-span-1 flex gap-4">
                      <div className="h-16 w-16 rounded-full bg-blue-50 flex items-center justify-center text-blue-700">
                        <FaUser className="h-7 w-7" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-col">
                          <button
                            className="text-blue-700 font-semibold hover:underline truncate"
                            onClick={(e) => {
                              e.stopPropagation();
                              const baseName = getNameForSlug(user);
                              const nameSlug = createSlug(baseName);
                              localStorage.setItem(`profile_${nameSlug}`, JSON.stringify({ id: user.id, name: baseName }));
                              navigate(`/recherche/profil/${nameSlug}`);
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
                              navigate(`/recherche/profil/${nameSlug}`);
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
                            const active = working.includes(weekday);
                            const times = actionsAllowed && active ? (() => {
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
            <p className="text-gray-600 mb-6 text-lg">Essayez de modifier vos critères de recherche ou élargissez votre zone géographique</p>
            <button
              onClick={() => {
                setSearchQuery('');
                clearFilters();
              }}
              className="bg-blue-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-blue-700 transition-colors"
            >
              🔄 Réinitialiser les filtres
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
        {/* Map consent / info (right) */}
        <div className="lg:col-span-4">
          <div className="sticky top-24">
            <div className="bg-white border border-gray-200 rounded-lg p-5 text-sm text-gray-700">
              <div className="flex items-center gap-3 mb-3">
                <div className="h-10 w-10 rounded-md bg-blue-50 text-blue-600 flex items-center justify-center">
                  <FaMapMarkerAlt className="h-5 w-5" />
                </div>
                <div className="font-medium text-gray-800">
                  J’autorise le traitement d’informations (dont mon adresse IP) et leur transfert hors UE par Google Maps (USA) afin d’afficher la carte.
                </div>
              </div>
              <p className="text-gray-600 text-sm">
                En activant la carte, des données pourront être transmises à des pays n’assurant pas un niveau de protection adéquat au sens du RGPD.
                <span className="text-blue-600 ml-1 cursor-pointer">En savoir plus</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
  </>
);  
}

export default CitySearchResults;
