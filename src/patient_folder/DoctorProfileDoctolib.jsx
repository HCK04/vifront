import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { 
  FaUser, 
  FaMapMarkerAlt, 
  FaPhone, 
  FaCheckCircle,
  FaArrowLeft,
  FaStar,
  FaGraduationCap,
  FaBriefcase,
  FaClock,
  FaCalendarAlt,
  FaBus,
  FaShieldAlt,
  FaExternalLinkAlt,
  FaCopy,
  FaChevronLeft,
  FaChevronRight
} from 'react-icons/fa';
import { MdPayments } from 'react-icons/md';
import api from '../api';
import AppointmentBooking from './AppointmentBooking';
import { Slide } from 'react-slideshow-image';
import { createSlug } from '../utils/slugUtils';
import 'react-slideshow-image/dist/styles.css';
import placeholderNoImg from '../styles/placeholdernoimg.jpg';

// Helper to resolve image URLs to backend origin
const resolveImageUrl = (path) => {
  if (!path) return '';
  if (typeof path === 'string') path = path.replace(/\\/g, '/');
  if (/^https?:\/\//i.test(path)) return path;
  const baseURL = (api?.defaults?.baseURL || '').replace(/\/api\/?$/, '');
  const origin = baseURL || `${window.location.protocol}//${window.location.hostname}:8000`;
  let p = path.startsWith('/') ? path : `/${path}`;
  // Map any 'public/' segments to '/storage/'
  if (/^\/public\//i.test(p)) {
    p = `/storage/${p.replace(/^\/public\//i, '')}`;
  }
  if (/^\/storage\/public\//i.test(p)) {
    p = `/storage/${p.replace(/^\/storage\/public\//i, '')}`;
  }
  if (!p.startsWith('/storage/')) {
    const needsStoragePrefix = /^\/(imgs|images|uploads|upload|profiles|etablissements|clinic|clinique|clinics|parapharmacie|parapharmacies|parapharmacie_profiles|pharmacie|pharmacies|pharmacy|pharmacie_profiles|labo|laboratoire|radiologie|etablissement_images|gallery)\//i.test(p);
    if (needsStoragePrefix) {
      p = `/storage${p}`;
    }
  }
  return `${origin}${p}`;
};

// Clean label for display: strip wrapping quotes and unescape common sequences
const cleanLabel = (v) => {
  try {
    if (v == null) return '';
    let s = String(v);
    // Remove wrapping quotes
    s = s.replace(/^"([\s\S]*)"$/g, '$1');
    // Unescape quotes and backslashes
    s = s.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
    return s.trim();
  } catch (_) {
    return String(v || '').trim();
  }
};

// Choose the best available profile picture (single path or first from arrays)
const pickProfileImage = (data) => {
  if (!data) return '';
  const firstFromArrayish = (val) => {
    if (!val) return '';
    if (Array.isArray(val)) return val.find(Boolean) || '';
    if (typeof val === 'string') {
      const s = val.trim();
      if (!s) return '';
      try {
        const parsed = JSON.parse(s);
        if (Array.isArray(parsed)) return parsed.find(Boolean) || '';
      } catch (_) {}
      return s;
    }
    return '';
  };

  const candidates = [
    data.profile_image,
    data.etablissement_image,
    data.clinic_image,
    data.logo,
    data.avatar,
    data.photo,
    data.carte_professionnelle,
    firstFromArrayish(data.imgs),
    firstFromArrayish(data.gallery),
  ].map((x) => (typeof x === 'string' ? x.trim() : x)).filter(Boolean);
  if (candidates.length === 0) return '';
  return resolveImageUrl(candidates[0]);
};

const DoctorProfile = () => {
  const { nameSlug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bookingDialog, setBookingDialog] = useState({ isOpen: false });
  const [activeSection, setActiveSection] = useState('essentiel');
  const [copied, setCopied] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState(0);
  
  // Refs for scroll sections
  const essentielRef = useRef(null);
  const carteRef = useRef(null);
  const presentationRef = useRef(null);
  const horairesRef = useRef(null);

  useEffect(() => {
    const fetchDoctor = async () => {
      setLoading(true);
      try {
        // Slug-only fetching using universal resolver, then specific fallbacks
        const safeSlug = encodeURIComponent(nameSlug || '');
        const endpoints = [
          `/profiles/slug/${safeSlug}`,
          `/pharmacies/slug/${safeSlug}`,
          `/parapharmacies/slug/${safeSlug}`,
        ];

        // Try each endpoint until one succeeds
        let response;
        for (const path of endpoints) {
          try {
            response = await api.get(path);
            const payload = response?.data?.data ?? response?.data;
            if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
              setDoctor(payload);
              return;
            }
          } catch (e) {
            // continue to next endpoint
          }
        }
        // If all endpoints fail
        setDoctor(null);
      } catch (error) {
        console.error('Error fetching doctor:', error);
        setDoctor(null);
      } finally {
        setLoading(false);
      }
    };
    fetchDoctor();
  }, [nameSlug]);

  // Scroll spy effect to update active section
  useEffect(() => {
    const handleScroll = () => {
      const sections = [
        { id: 'essentiel', ref: essentielRef },
        { id: 'presentation', ref: presentationRef },
        { id: 'carte', ref: carteRef },
        { id: 'horaires', ref: horairesRef }
      ];

      const scrollPosition = window.scrollY + 200;

      for (let i = sections.length - 1; i >= 0; i--) {
        const section = sections[i];
        if (section.ref.current && section.ref.current.offsetTop <= scrollPosition) {
          setActiveSection(section.id);
          break;
        }
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Smooth scroll to section
  const scrollToSection = (sectionId) => {
    const refs = {
      essentiel: essentielRef,
      carte: carteRef,
      presentation: presentationRef,
      horaires: horairesRef
    };
    
    const targetRef = refs[sectionId];
    if (targetRef.current) {
      const headerHeight = 120;
      const targetPosition = targetRef.current.offsetTop - headerHeight;
      window.scrollTo({
        top: targetPosition,
        behavior: 'smooth'
      });
    }
  };

  const profile = doctor;
  const isPsy = (() => {
    const t = (doctor?.type || doctor?.role || doctor?.role_name || '').toLowerCase();
    return t === 'psychologue';
  })();

  // Helper: robustly parse array fields that may be JSON strings, arrays, or comma-separated strings
  const parseArray = (value) => {
    if (value == null) return [];
    if (Array.isArray(value)) return value.filter((x) => x !== null && x !== undefined && String(x).trim() !== '');
    if (typeof value === 'string') {
      const s = value.trim();
      if (!s) return [];
      try { const parsed = JSON.parse(s); if (Array.isArray(parsed)) return parsed.filter(Boolean); } catch (_) {}
      if (s.includes(',')) return s.split(',').map((x) => x.trim()).filter(Boolean);
      return [s];
    }
    return [];
  };

  // Helper: even more tolerant parser (psychologue-only use) for strings like
  // "[\"Métro\"\n\"Bus\" ...]" and for arrays of segmented JSON chunks.
  const parseArrayLoose = (value) => {
    if (value == null) return [];
    if (Array.isArray(value)) {
      const arr = value.filter((x) => x !== null && x !== undefined && String(x).trim() !== '');
      if (arr.length && arr.every((x) => typeof x === 'string')) {
        // Attempt to reconstruct and decode
        try {
          const p = JSON.parse(arr.join(','));
          if (Array.isArray(p)) return p.filter(Boolean);
          if (typeof p === 'string') { try { const p2 = JSON.parse(p); if (Array.isArray(p2)) return p2.filter(Boolean); } catch (_) {} }
        } catch (_) {}
        try {
          let joined2 = arr.join('');
          joined2 = joined2.trim();
          if (joined2.startsWith('"') && joined2.endsWith('"')) joined2 = joined2.slice(1, -1);
          const p3 = JSON.parse(joined2.replace(/\r/g, '\\r').replace(/\n/g, '\\n'));
          if (Array.isArray(p3)) return p3.filter(Boolean);
        } catch (_) {}
        const m = arr.join(' ').match(/"(?:\\.|[^"\\])*"/g);
        if (m && m.length) {
          const items = m.map((q) => { try { const v = JSON.parse(q); return typeof v === 'string' ? v : null; } catch (_) { return q.replace(/^"|"$/g, '').replace(/\\"/g, '"'); } }).filter(Boolean);
          if (items.length) return items;
        }
        return arr.map((s) => s.replace(/^\s*"+/, '').replace(/"+\s*$/, '').replace(/\\"/g, '"')).filter(Boolean);
      }
      return arr;
    }
    if (typeof value === 'string') {
      let s = value.trim();
      if (!s) return [];
      try { const parsed = JSON.parse(s); if (Array.isArray(parsed)) return parsed.filter(Boolean); } catch (_) {}
      try {
        const s2 = s.replace(/\r/g, '\\r').replace(/\n/g, '\\n');
        const parsed2 = JSON.parse(s2);
        if (Array.isArray(parsed2)) return parsed2.filter(Boolean);
      } catch (_) {}
      const m = s.match(/"(?:\\.|[^"\\])*"/g);
      if (m && m.length) {
        const items = m.map((q) => { try { const v = JSON.parse(q); return typeof v === 'string' ? v : null; } catch (_) { return q.replace(/^"|"$/g, '').replace(/\\"/g, '"'); } }).filter(Boolean);
        if (items.length) return items;
      }
      if (s.includes('\n')) return s.split(/\n+/).map((x) => x.replace(/^\[?\s*"?/, '').replace(/"?\s*\]?$/, '').trim()).filter(Boolean);
      if (s.includes(';')) return s.split(';').map((x) => x.trim()).filter(Boolean);
      if (s.includes(',')) return s.split(',').map((x) => x.trim()).filter(Boolean);
      return [s];
    }
    return [];
  };

  // Day helpers
  const normalizeDay = (d) => {
    if (!d) return null;
    const lower = d.toString().trim().toLowerCase();
    const map = {
      lundi: 'Lundi',
      mardi: 'Mardi',
      mercredi: 'Mercredi',
      jeudi: 'Jeudi',
      vendredi: 'Vendredi',
      samedi: 'Samedi',
      dimanche: 'Dimanche',
    };
    return map[lower] || null;
  };
  const dayOrder = ['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];

  // Phone helpers
  const formatPhoneForTel = (phone) => {
    if (!phone) return '';
    return phone.toString().replace(/[^\d+]/g, '');
  };

  // Time formatting helper (HH:mm)
  const formatTime = (t) => {
    if (!t) return '';
    const s = t.toString().trim();
    // Match H, HH, H:mm, HH:mm, H:mm:ss, HH:mm:ss
    const m = s.match(/^(\d{1,2})(?::(\d{1,2}))?(?::\d{1,2})?$/);
    if (m) {
      const hh = String(Math.min(23, parseInt(m[1], 10))).padStart(2, '0');
      const mm = String(Math.min(59, parseInt(m[2] ?? '0', 10))).padStart(2, '0');
      return `${hh}:${mm}`;
    }
    return s;
  };

  // Address helpers for map embed and actions (robust address + city)
  const street = [
    profile?.adresse,
    profile?.clinic_adresse,
    profile?.org_adresse,
    profile?.address,
    doctor?.adresse,
    doctor?.address,
  ].find(v => v && String(v).trim());
  const cityName = [
    profile?.ville,
    profile?.clinic_ville,
    profile?.org_ville,
    profile?.city,
    doctor?.ville,
    doctor?.city,
  ].find(v => v && String(v).trim());
  const fullAddress = [street, cityName].filter(Boolean).join(', ');
  const mapEmbedUrl = fullAddress ? `https://www.google.com/maps?q=${encodeURIComponent(fullAddress)}&output=embed` : null;

  const handleCopyAddress = async () => {
    try {
      if (!fullAddress) return;
      await navigator.clipboard.writeText(fullAddress);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (e) {
      // best effort; ignore
    }
  };

  const tabs = [
    { id: 'essentiel', label: "L'essentiel" },
    { id: 'presentation', label: 'Présentation' },
    { id: 'carte', label: 'Carte' },
    { id: 'horaires', label: 'Horaires' }
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-pulse text-gray-500">Chargement du profil...</div>
      </div>
    );
  }

  if (!doctor) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <button onClick={() => navigate(-1)} className="mb-4 inline-flex items-center text-blue-600 hover:text-blue-800">
          <FaArrowLeft className="mr-2" /> Retour
        </button>
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <p className="text-gray-600">Professionnel de santé introuvable.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Doctolib-style Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            {/* Back Button and Logo */}
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate(-1)}
                className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
              >
                <FaArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Retour</span>
              </button>
              
              <div className="h-6 w-px bg-gray-300 hidden sm:block" />
              
              <button
                onClick={() => navigate('/')}
                className="flex items-center gap-2 hover:opacity-80 transition-opacity"
              >
                <img
                  src="/visante.png"
                  alt="Vi-santé logo"
                  className="h-8 w-auto"
                />
                <span className="text-xl font-bold text-blue-600 hidden sm:inline">
                  Vi-santé
                </span>
              </button>
            </div>

            {/* Navigation Tabs - Flat Design */}
            <nav className="hidden md:flex space-x-6">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => scrollToSection(tab.id)}
                  className={`py-3 px-4 font-medium text-sm transition-colors ${
                    activeSection === tab.id
                      ? 'bg-blue-50 text-blue-600'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>

            {/* Book Appointment Button */}
            {/* Hide RDV button for pharmacies and parapharmacies */}
            {!['pharmacie', 'parapharmacie'].includes(profile?.role_name || profile?.type) && (
              <button
                onClick={() => {
                  const doctorName = doctor?.nom_clinique || doctor?.nom_pharmacie || doctor?.org_name || profile?.nom_pharmacie || doctor?.name;
                  const nameSlug = createSlug(doctorName);
                  localStorage.setItem(`profile_${nameSlug}`, JSON.stringify({id: doctor?.id, name: doctorName}));
                  navigate(`/rendez-vous/${nameSlug}`);
                }}
                disabled={profile?.disponible === false}
                className={`px-6 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 ${
                  profile?.disponible === false
                    ? 'bg-gradient-to-r from-gray-400 to-gray-500 text-gray-300 cursor-not-allowed border-2 border-gray-300 opacity-60'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                <FaCalendarAlt className="w-4 h-4" />
                {profile?.disponible === false ? '🚫 Indisponible (Vacances)' : 'Prendre RDV'}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Vacation Mode Warning */}
      {profile?.disponible === false && (
        <div className="bg-gradient-to-r from-red-50 to-orange-50 border-b-4 border-red-400">
          <div className="max-w-6xl mx-auto px-4 py-6">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-orange-500 rounded-full flex items-center justify-center mr-4 flex-shrink-0">
                <FaCalendarAlt className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <h2 className="text-red-800 font-bold text-xl mb-1">⚠️ Professionnel en vacances</h2>
                <p className="text-red-700 font-medium">
                  Ce professionnel n'accepte pas de nouveaux rendez-vous actuellement.
                  {profile?.absence_end_date && (
                    <span className="block mt-1 font-semibold">
                      📅 Retour prévu le {new Date(profile.absence_end_date).toLocaleDateString('fr-FR', {
                        weekday: 'long',
                        year: 'numeric', 
                        month: 'long',
                        day: 'numeric'
                      })}
                    </span>
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Doctolib-style Hero Section */}
      <div className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex items-start gap-6">
            {/* Profile Image */}
            <div className="w-32 h-32 bg-gradient-to-br from-blue-100 to-blue-200 rounded-full flex items-center justify-center flex-shrink-0 border-2 border-blue-200 overflow-hidden shadow-md ring-1 ring-blue-100">
              {(() => {
                // Choose raw candidate then resolve; keep raw for fallback
                const firstFromArrayish = (val) => {
                  if (!val) return '';
                  if (Array.isArray(val)) return val.find(Boolean) || '';
                  if (typeof val === 'string') {
                    const s = val.trim();
                    if (!s) return '';
                    try { const parsed = JSON.parse(s); if (Array.isArray(parsed)) return parsed.find(Boolean) || ''; } catch (_) {}
                    return s;
                  }
                  return '';
                };
                const rawCandidates = [
                  // top-level
                  profile?.profile_image,
                  profile?.etablissement_image,
                  profile?.clinic_image,
                  profile?.logo,
                  profile?.avatar,
                  profile?.photo,
                  firstFromArrayish(profile?.imgs),
                  firstFromArrayish(profile?.gallery),
                  firstFromArrayish(profile?.imgs),
                  firstFromArrayish(profile?.gallery),
                  // nested profile (when payload comes from /users or different serializers)
                  profile?.profile?.profile_image,
                  profile?.profile?.etablissement_image,
                ].map((x) => (typeof x === 'string' ? x.trim() : x)).filter(Boolean);
                const raw = rawCandidates[0] || '';
                const imgSrc = raw ? resolveImageUrl(raw) : placeholderNoImg;
                const altName = profile?.nom_clinique || profile?.nom_pharmacie || profile?.org_name || profile?.name || 'Profil';
                const base = (api?.defaults?.baseURL || '').replace(/\/api\/?$/, '') || `${window.location.protocol}//${window.location.hostname}:8000`;
                return (
                  <img
                    src={imgSrc}
                    alt={altName}
                    className="w-full h-full object-cover"
                    loading="eager"
                    fetchpriority="high"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    data-raw={raw}
                    onError={(e) => {
                      try {
                        const attempted = e.currentTarget.getAttribute('data-fallback');
                        if (!attempted) {
                          const r = e.currentTarget.getAttribute('data-raw') || '';
                          const s = String(r).replace(/\\/g, '/');
                          if (s) {
                            const withSlash = s.startsWith('/') ? s : `/${s}`;
                            e.currentTarget.setAttribute('data-fallback', '1');
                            e.currentTarget.src = `${base}${withSlash}`;
                            return;
                          }
                        }
                      } catch (_) {}
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = placeholderNoImg;
                    }}
                  />
                );
              })()}
            </div>

            {/* Doctor Info */}
            <div className="flex-1">
              <div className="flex items-start justify-between">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">
                    {doctor.nom_clinique || doctor.nom_pharmacie || doctor.org_name || profile?.nom_pharmacie || doctor.name}
                  </h1>
                  <p className="text-xl text-blue-600 font-semibold mb-3">
                    {doctor.nom_clinique ? 'Clinique' : 
                     doctor.nom_pharmacie || doctor.type === 'pharmacie' ? 'Pharmacie' :
                     doctor.org_name ? 'Organisation' : (() => {
                      let specialty = profile?.specialty || doctor.role || 'Professionnel de santé';
                      if (typeof specialty === 'string') {
                        // Remove brackets and quotes if present
                        if (specialty.startsWith('["') && specialty.endsWith('"]')) {
                          specialty = specialty.slice(2, -2);
                        } else if (specialty.startsWith('[') && specialty.endsWith(']')) {
                          try {
                            const parsed = JSON.parse(specialty);
                            specialty = Array.isArray(parsed) ? parsed[0] : specialty;
                          } catch (e) {
                            specialty = specialty.replace(/^\["/, '').replace(/"\]$/, '');
                          }
                        }
                      }
                      return specialty;
                    })()}
                  </p>
                  
                  {/* Address */}
                  <div className="flex items-center text-gray-700 mb-4">
                    <FaMapMarkerAlt className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="font-medium">
                      {fullAddress}
                    </span>
                  </div>
                  
                  {/* Rating */}
                  <div className="flex items-center bg-yellow-50 px-4 py-2 rounded-full w-fit">
                    <FaStar className="w-5 h-5 text-yellow-500 mr-2" />
                    <span className="font-bold text-lg text-gray-900">
                      {profile?.rating || '4.8'}
                    </span>
                  </div>
                </div>
              </div>
              
              {/* Quick Info Bar */}
              <div className="flex items-center gap-8 mt-6 text-sm text-gray-600">
                {profile?.experience_years && (
                  <div className="flex items-center">
                    <FaBriefcase className="w-4 h-4 mr-2" />
                    <span>{profile.experience_years} ans d'expérience</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Tabs */}
      <div className="md:hidden bg-white border-b">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => scrollToSection(tab.id)}
                className={`flex-shrink-0 px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 ${
                  activeSection === tab.id
                    ? 'text-blue-600 border-blue-600'
                    : 'text-gray-600 border-transparent'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content - Doctolib Style */}
      <main className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        
        {/* L'essentiel Section - Doctolib Style */}
        <section ref={essentielRef} id="essentiel" className="scroll-mt-24">
          <div className="space-y-6">
            {/* Resume Section */}
            <div className="bg-gray-50 border border-gray-200 p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Résumé</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="space-y-3">
                  <div className="flex items-center">
                    <FaClock className="w-4 h-4 mr-3 text-gray-500" />
                    <div>
                      <div className="font-medium text-gray-900">Horaires</div>
                      <div className="text-gray-600">
                        {profile?.horaire_start && profile?.horaire_end ? (
                          <span className="inline-flex items-center bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full font-medium">
                            {formatTime(profile.horaire_start)} - {formatTime(profile.horaire_end)}
                          </span>
                        ) : (
                          'Non spécifiés'
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center">
                    <FaMapMarkerAlt className="w-4 h-4 mr-3 text-gray-500" />
                    <div>
                      <div className="font-medium text-gray-900">Adresse</div>
                      <div className="text-gray-600">{fullAddress}</div>
                    </div>
                  </div>
                </div>
                <div className="space-y-3">
                  {profile?.experience_years && (
                    <div className="flex items-center">
                      <FaBriefcase className="w-4 h-4 mr-3 text-gray-500" />
                      <div>
                        <div className="font-medium text-gray-900">Expérience</div>
                        <div className="text-gray-600">{profile.experience_years} ans</div>
                      </div>
                    </div>
                  )}
                  {profile?.phone && (
                    <div className="flex items-center">
                      <FaPhone className="w-4 h-4 mr-3 text-gray-500" />
                      <div>
                        <div className="font-medium text-gray-900">Téléphone</div>
                        <div className="text-gray-600"><a href={`tel:${formatPhoneForTel(profile.phone)}`} className="hover:underline">{profile.phone}</a></div>
                      </div>
                    </div>
                  )}
                  {(doctor.nom_pharmacie || doctor.type === 'pharmacie') && typeof doctor.guard !== 'undefined' && (
                    <div className="flex items-center">
                      <FaShieldAlt className="w-4 h-4 mr-3 text-gray-500" />
                      <div>
                        <div className="font-medium text-gray-900">Pharmacie de garde</div>
                        <div className={`text-sm font-medium ${
                          doctor.guard ? 'text-green-600' : 'text-gray-600'
                        }`}>
                          {doctor.guard ? 'Oui' : 'Non'}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Presentation Section - Doctolib Style */}
        <section ref={presentationRef} id="presentation" className="scroll-mt-24">
          <div className="space-y-6">
            {/* Présentation text */}
            {(doctor.org_presentation || doctor.clinic_presentation || doctor.presentation) && (
              <div className="bg-white border border-gray-200 p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-4">Présentation</h3>
                <p className="text-gray-700 leading-relaxed break-words whitespace-pre-wrap overflow-x-hidden">
                  {doctor.org_presentation || doctor.clinic_presentation || doctor.presentation}
                </p>
              </div>
            )}

            {/* Description */}
            {doctor.description && (
              <div className="bg-white border border-gray-200 p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-4">Description</h3>
                <p className="text-gray-700 leading-relaxed break-words whitespace-pre-wrap overflow-x-hidden">{doctor.description}</p>
              </div>
            )}

            {/* Services description (clinic or general) */}
            {doctor.clinic_services_description && (
              <div className="bg-white border border-gray-200 p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-4">Services de la clinique</h3>
                <p className="text-gray-700 leading-relaxed break-words whitespace-pre-wrap overflow-x-hidden">{doctor.clinic_services_description}</p>
              </div>
            )}
            {!doctor.clinic_services_description && doctor.services_description && (
              <div className="bg-white border border-gray-200 p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-4">Description des services</h3>
                <p className="text-gray-700 leading-relaxed break-words whitespace-pre-wrap overflow-x-hidden">{doctor.services_description}</p>
              </div>
            )}

            {/* Services list (robust) */}
            {(() => {
              // Build from multiple possible fields and formats
              const toArray = (val) => {
                if (!val) return [];
                if (Array.isArray(val)) return val.filter(Boolean);
                if (typeof val === 'string') {
                  const s = val.trim();
                  if (!s) return [];
                  try {
                    const parsed = JSON.parse(s);
                    return Array.isArray(parsed) ? parsed.filter(Boolean) : [s];
                  } catch (_) {
                    return s.includes(',') ? s.split(',').map((x) => x.trim()).filter(Boolean) : [s];
                  }
                }
                return [];
              };
              let servicesList = toArray(doctor?.services);
              if (servicesList.length === 0) servicesList = toArray(doctor?.profile?.services);
              if (servicesList.length === 0) servicesList = toArray(doctor?.profile_data?.specialty);
              if (servicesList.length === 0) servicesList = toArray(doctor?.specialite);
              servicesList = Array.from(new Set(servicesList.map((s) => String(s).trim()).filter(Boolean)));

              if (servicesList.length === 0) return null;
              return (
                <div className="bg-white border border-gray-200 p-6">
                  <h3 className="text-xl font-bold text-gray-900 mb-4">Services disponibles</h3>
                  <div className="flex flex-wrap gap-3">
                    {servicesList.map((service, index) => (
                      <span key={index} className="bg-green-100 text-green-800 px-4 py-2 rounded-full text-sm font-medium border border-green-200">
                        {service}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* (Removed duplicate Galerie du cabinet block to avoid duplication with the main Galerie section) */}

            {/* Vacation mode info */}
            {doctor.vacation_mode === 1 && (
              <div className="bg-white border border-red-200 p-6">
                <h3 className="text-xl font-bold text-red-700 mb-4">Mode vacances</h3>
                <p className="text-red-600">Cet établissement est actuellement en mode vacances.</p>
                {doctor.vacation_auto_reactivate_date && (
                  <p className="text-gray-700 mt-2">Réouverture prévue le: {new Date(doctor.vacation_auto_reactivate_date).toLocaleDateString('fr-FR')}</p>
                )}
              </div>
            )}

            {/* Informations complémentaires */}
            {doctor.additional_info && (
              <div className="bg-white border border-gray-200 p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-4">Informations complémentaires</h3>
                <p className="text-gray-700 leading-relaxed">{doctor.additional_info}</p>
              </div>
            )}

            {/* Diplomas */}
            {(() => {
              const parseDiplomes = (val) => {
                if (!val) return [];
                if (Array.isArray(val)) {
                  // If already array of objects
                  if (val.every((x) => x && typeof x === 'object' && !Array.isArray(x))) return val;
                  // Attempt reconstruct from segmented strings
                  const strs = val.filter((x) => typeof x === 'string').map((x) => x.trim()).filter(Boolean);
                  if (strs.length) {
                    const joined = strs.join(',');
                    try {
                      const p = JSON.parse(joined);
                      if (Array.isArray(p)) return p;
                      if (typeof p === 'string') { try { const p2 = JSON.parse(p); if (Array.isArray(p2)) return p2; } catch (_) {} }
                    } catch (_) {}
                    try {
                      const j2 = joined.replace(/\r/g, '\\r').replace(/\n/g, '\\n');
                      const p3 = JSON.parse(j2);
                      if (Array.isArray(p3)) return p3;
                      if (typeof p3 === 'string') { try { const p4 = JSON.parse(p3); if (Array.isArray(p4)) return p4; } catch (_) {} }
                    } catch (_) {}
                  }
                  return val;
                }
                if (typeof val === 'string') {
                  let s = val.trim();
                  if (!s) return [];
                  try {
                    const p = JSON.parse(s);
                    if (Array.isArray(p)) return p;
                    if (typeof p === 'string') {
                      try { const p2 = JSON.parse(p); if (Array.isArray(p2)) return p2; } catch (_) {}
                    }
                  } catch (_) {}
                  // Try unescaped JSON
                  try {
                    const s2 = s.replace(/\r/g, '\\r').replace(/\n/g, '\\n');
                    const p3 = JSON.parse(s2);
                    if (Array.isArray(p3)) return p3;
                    if (typeof p3 === 'string') { try { const p4 = JSON.parse(p3); if (Array.isArray(p4)) return p4; } catch (_) {} }
                  } catch (_) {}
                  return [];
                }
                return [];
              };
              const diplomas = isPsy
                ? [
                    ...parseDiplomes(doctor?.diplomes),
                    ...parseDiplomes(doctor?.profile?.diplomes),
                    ...parseDiplomes(doctor?.psychologueProfile?.diplomes),
                    ...parseDiplomes(doctor?.profile_data?.diplomes),
                  ]
                : parseDiplomes(profile?.diplomes);
              if (!diplomas || diplomas.length === 0) return null;
              return (
                <div className="bg-white border border-gray-200 p-6">
                  <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
                    <FaGraduationCap className="mr-3 text-blue-600 w-5 h-5" />
                    Études et diplômes
                  </h3>
                  <div className="space-y-4">
                    {diplomas.map((item, index) => {
                      let diplome = item;
                      if (typeof diplome === 'string') {
                        try { diplome = JSON.parse(diplome); } catch (_) {}
                      }
                      if (!diplome || typeof diplome !== 'object') return null;
                      return (
                        <div key={index} className="border-l-4 border-blue-500 pl-4">
                          <div className="font-semibold text-gray-900">{diplome?.nom || diplome?.title}</div>
                          <div className="text-gray-600">{diplome?.etablissement || diplome?.institution || diplome?.universite}</div>
                          {(diplome?.annee || diplome?.year) && <div className="text-gray-500 text-sm">{diplome?.annee || diplome?.year}</div>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Experience */}
            {(() => {
              const parseExperiences = (val) => {
                if (!val) return [];
                if (Array.isArray(val)) {
                  if (val.every((x) => x && typeof x === 'object' && !Array.isArray(x))) return val;
                  const strs = val.filter((x) => typeof x === 'string').map((x) => x.trim()).filter(Boolean);
                  if (strs.length) {
                    const joined = strs.join(',');
                    try {
                      const p = JSON.parse(joined);
                      if (Array.isArray(p)) return p;
                      if (typeof p === 'string') { try { const p2 = JSON.parse(p); if (Array.isArray(p2)) return p2; } catch (_) {} }
                    } catch (_) {}
                    try {
                      const j2 = joined.replace(/\r/g, '\\r').replace(/\n/g, '\\n');
                      const p3 = JSON.parse(j2);
                      if (Array.isArray(p3)) return p3;
                      if (typeof p3 === 'string') { try { const p4 = JSON.parse(p3); if (Array.isArray(p4)) return p4; } catch (_) {} }
                    } catch (_) {}
                  }
                  return val;
                }
                if (typeof val === 'string') {
                  let s = val.trim();
                  if (!s) return [];
                  try {
                    const p = JSON.parse(s);
                    if (Array.isArray(p)) return p;
                    if (typeof p === 'string') {
                      try { const p2 = JSON.parse(p); if (Array.isArray(p2)) return p2; } catch (_) {}
                    }
                  } catch (_) {}
                  // Try unescaped JSON
                  try {
                    const s2 = s.replace(/\r/g, '\\r').replace(/\n/g, '\\n');
                    const p3 = JSON.parse(s2);
                    if (Array.isArray(p3)) return p3;
                    if (typeof p3 === 'string') { try { const p4 = JSON.parse(p3); if (Array.isArray(p4)) return p4; } catch (_) {} }
                  } catch (_) {}
                  return [];
                }
                return [];
              };
              const experiences = isPsy
                ? [
                    ...parseExperiences(doctor?.experiences),
                    ...parseExperiences(doctor?.profile?.experiences),
                    ...parseExperiences(doctor?.psychologueProfile?.experiences),
                    ...parseExperiences(doctor?.profile_data?.experiences),
                  ]
                : parseExperiences(profile?.experiences);
              if (!experiences || experiences.length === 0) return null;
              return (
                <div className="bg-white border border-gray-200 p-6">
                  <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
                    <FaBriefcase className="mr-3 text-green-600 w-5 h-5" />
                    Expériences
                  </h3>
                  <div className="space-y-4">
                    {experiences.map((exp, index) => {
                      // Parse experience data if it's a nested string
                      let experienceData = exp;
                      if (typeof exp === 'string') {
                        try {
                          experienceData = JSON.parse(exp);
                        } catch (e) {
                          console.error('Error parsing experience:', e);
                          return null;
                        }
                      }
                      
                      // Format date period
                      let periode = '';
                      if (experienceData.dateDebut) {
                        const startYear = new Date(experienceData.dateDebut).getFullYear();
                        if (experienceData.dateFin) {
                          const endYear = new Date(experienceData.dateFin).getFullYear();
                          periode = `${startYear} - ${endYear}`;
                        } else {
                          periode = `${startYear} - Présent`;
                        }
                      } else if (experienceData.periode && experienceData.periode !== '111111111111111111') {
                        periode = experienceData.periode;
                      } else if (experienceData.period) {
                        periode = experienceData.period;
                      }
                      
                      return (
                        <div key={index} className="border-l-4 border-green-500 pl-4">
                          <div className="font-semibold text-gray-900">{experienceData.poste || experienceData.position}</div>
                          <div className="text-gray-600">{experienceData.etablissement || experienceData.institution}</div>
                          {experienceData.description && (
                            <div className="text-gray-600 text-sm mt-1">{experienceData.description}</div>
                          )}
                          {periode && <div className="text-gray-500 text-sm mt-1">{periode}</div>}
                        </div>
                      );
                    }).filter(Boolean)}
                  </div>
                </div>
              );
            })()}

            {/* Galerie - Slider */}
            <div className="bg-white border border-gray-200 p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Galerie</h3>
              {(() => {
                // Build images list from multiple possible sources (imgs preferred)
                const API_ORIGIN = (api?.defaults?.baseURL || '').replace(/\/api$/, '');
                const pathOnly = (u) => {
                  if (!u) return '';
                  try {
                    const m = String(u).match(/^https?:\/\/[^/]+(\/.*)$/i);
                    return m ? m[1] : String(u);
                  } catch (_) { return String(u); }
                };
                const normalize = (p) => resolveImageUrl(p);

                const collect = (val) => {
                  if (!val) return [];
                  if (Array.isArray(val)) return val;
                  if (typeof val === 'string') {
                    try { const parsed = JSON.parse(val); return Array.isArray(parsed) ? parsed : [val]; } catch (_) { return [val]; }
                  }
                  return [];
                };

                let imgs = [];
                imgs = imgs
                  // top-level (from /medecins publicShow or our enhanced /medecins/{id})
                  .concat(collect(doctor?.imgs))
                  .concat(collect(doctor?.gallery))
                  .concat(collect(doctor?.etablissement_image))
                  .concat(collect(doctor?.profile_image))
                  .concat(collect(doctor?.carte_professionnelle))
                  // nested profile from /users/{id} (patient profile object)
                  .concat(collect(doctor?.profile?.imgs))
                  .concat(collect(doctor?.profile?.gallery))
                  .concat(collect(doctor?.profile?.etablissement_image))
                  .concat(collect(doctor?.profile?.profile_image))
                  .concat(collect(doctor?.profile?.carte_professionnelle))
                  // nested professional profiles when using /users/{id}
                  .concat(collect(doctor?.medecinProfile?.imgs))
                  .concat(collect(doctor?.kineProfile?.imgs))
                  .concat(collect(doctor?.orthophonisteProfile?.imgs))
                  .concat(collect(doctor?.psychologueProfile?.imgs))
                  .concat(collect(doctor?.medecinProfile?.gallery))
                  .concat(collect(doctor?.kineProfile?.gallery))
                  .concat(collect(doctor?.orthophonisteProfile?.gallery))
                  .concat(collect(doctor?.psychologueProfile?.gallery))
                  .concat(collect(doctor?.psychologueProfile?.carte_professionnelle))
                  .filter(Boolean);

                if (!imgs || imgs.length === 0) {
                  return (
                    <div className="col-span-full w-full max-w-xl mx-auto bg-gray-100 rounded-xl overflow-hidden shadow-sm border border-gray-200">
                      <div className="w-full h-64">
                        <img
                          src={placeholderNoImg}
                          alt="Placeholder"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            try { e.currentTarget.src = placeholderNoImg; } catch (_) {}
                          }}
                        />
                      </div>
                    </div>
                  );
                }

                return (
                  <div className="w-full max-w-xl mx-auto">
                    <Slide
                      arrows
                      indicators
                      canSwipe
                      autoplay
                      duration={3200}
                      transitionDuration={500}
                      slidesToShow={1}
                      pauseOnHover
                      prevArrow={
                        <button type="button" className="!bg-white/95 hover:!bg-white text-gray-700 rounded-full p-2.5 shadow ring-1 ring-gray-200">
                          <FaChevronLeft className="w-4 h-4" />
                        </button>
                      }
                      nextArrow={
                        <button type="button" className="!bg-white/95 hover:!bg-white text-gray-700 rounded-full p-2.5 shadow ring-1 ring-gray-200">
                          <FaChevronRight className="w-4 h-4" />
                        </button>
                      }
                    >
                      {imgs.map((item, i) => {
                        const src = normalize(item);
                        return (
                          <div key={i} className="flex items-center justify-center bg-gray-100 p-1.5 select-none">
                            <div className="w-full h-64 rounded-xl overflow-hidden shadow-md">
                              <img
                                src={src}
                                alt={`Photo ${i + 1}`}
                                className="object-cover w-full h-full"
                                loading="lazy"
                                decoding="async"
                                draggable={false}
                                onDragStart={(e) => { try { e.preventDefault(); } catch (_) {} }}
                                data-raw={item}
                                onError={(e) => {
                                  try {
                                    const attempted = e.currentTarget.getAttribute('data-fallback');
                                    if (!attempted) {
                                      const raw = e.currentTarget.getAttribute('data-raw') || '';
                                      const base = (api?.defaults?.baseURL || '').replace(/\/api\/?$/, '') || `${window.location.protocol}//${window.location.hostname}:8000`;
                                      const s = String(raw).replace(/\\/g, '/');
                                      const withSlash = s.startsWith('/') ? s : `/${s}`;
                                      e.currentTarget.setAttribute('data-fallback', '1');
                                      e.currentTarget.src = `${base}${withSlash}`;
                                      return;
                                    }
                                  } catch (_) {}
                                  try { e.currentTarget.src = placeholderNoImg; } catch (_) {}
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </Slide>
                  </div>
                );
              })()}
            </div>

            {/* Fallback if no presentation content at all */}
            {!doctor?.clinic_presentation && !doctor?.presentation && !doctor?.org_presentation && !doctor?.description && !profile?.diplomes && !profile?.experiences && (
              <div className="bg-white border border-gray-200 p-8 text-center">
                <p className="text-gray-500">Aucune information de présentation disponible</p>
              </div>
            )}
          </div>
        </section>

        {/* Carte Section - Doctolib Style */}
        <section ref={carteRef} id="carte" className="scroll-mt-24">
          <div className="bg-white border border-gray-200 overflow-hidden">
            {/* Map */}
            <div className="relative h-80 bg-gray-100">
              {mapEmbedUrl ? (
                <iframe
                  src={mapEmbedUrl}
                  title="Carte de l'adresse"
                  className="w-full h-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              ) : (
                <div className="h-full flex items-center justify-center text-center text-gray-500">
                  <div>
                    <FaMapMarkerAlt className="w-12 h-12 mx-auto mb-3" />
                    <p className="text-lg font-medium">Adresse indisponible</p>
                  </div>
                </div>
              )}
              {fullAddress && (
                <div className="absolute top-3 right-3 z-10">
                  <a
                    href={`https://www.google.com/maps?q=${encodeURIComponent(fullAddress)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center px-2 py-1.5 bg-white/90 hover:bg-white border border-gray-200 rounded-md text-xs font-medium shadow-sm transition-colors"
                  >
                    <FaExternalLinkAlt className="w-3 h-3 mr-1.5" />
                    Ouvrir dans Google Maps
                  </a>
                </div>
              )}
            </div>
            
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
                {/* Moyens de transport - Real Data */}
                {(() => {
                  const list = isPsy
                    ? [
                        ...parseArrayLoose(doctor?.moyens_transport),
                        ...parseArrayLoose(doctor?.profile?.moyens_transport),
                        ...parseArrayLoose(doctor?.psychologueProfile?.moyens_transport),
                        ...parseArrayLoose(doctor?.profile_data?.moyens_transport),
                      ].filter(Boolean)
                    : parseArray(profile?.moyens_transport);
                  if (!list || list.length === 0) return null;
                  return (
                    <div>
                      <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center">
                        <FaBus className="w-5 h-5 mr-3 text-blue-600" />
                        Moyens de transport
                      </h3>
                      <div className="space-y-1">
                        {list.map((transport, index) => (
                        <div key={index} className="text-gray-700">
                          {cleanLabel(transport)}
                        </div>
                      ))}
                      </div>
                    </div>
                  );
                })()}

                {/* Moyens de paiement - Real Data */}
                {(() => {
                  const list = isPsy
                    ? [
                        ...parseArrayLoose(doctor?.moyens_paiement),
                        ...parseArrayLoose(doctor?.profile?.moyens_paiement),
                        ...parseArrayLoose(doctor?.psychologueProfile?.moyens_paiement),
                        ...parseArrayLoose(doctor?.profile_data?.moyens_paiement),
                      ].filter(Boolean)
                    : parseArray(profile?.moyens_paiement);
                  if (!list || list.length === 0) return null;
                  return (
                    <div>
                      <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center">
                        <MdPayments className="w-5 h-5 mr-3 text-green-600" />
                        Moyens de paiement
                      </h3>
                      <div className="space-y-1">
                        {list.map((paiement, index) => (
                        <div key={index} className="text-gray-700">
                          {cleanLabel(paiement)}
                        </div>
                      ))}
                      </div>
                    </div>
                  );
                })()}

                {/* Informations pratiques - Real Data */}
                {profile?.informations_pratiques && (
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 mb-3">Informations pratiques</h3>
                    <div className="text-gray-700">
                      <p>{profile.informations_pratiques}</p>
                    </div>
                  </div>
                )}

                {/* Contact d'urgence - Real Data */}
                {profile?.contact_urgence && (
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 mb-3">Contact d'urgence</h3>
                    <div className="flex items-center text-gray-700">
                      <FaPhone className="w-4 h-4 mr-3 text-red-600" />
                      <a href={`tel:${formatPhoneForTel(profile.contact_urgence)}`} className="text-blue-600 hover:underline">
                        {profile.contact_urgence}
                      </a>
                    </div>
                  </div>
                )}
              </div>
              <div className="flex items-center text-gray-700 mt-6">
                <FaCheckCircle className={`w-4 h-4 mr-3 ${profile?.rdv_patients_suivis_uniquement ? 'text-orange-600' : 'text-green-600'}`} />
                <span>
                  {profile?.rdv_patients_suivis_uniquement 
                    ? 'Rendez-vous réservés aux patients déjà suivis'
                    : 'Accepte de nouveaux patients'
                  }
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Horaires Section - Doctolib Style */}
        <section ref={horairesRef} id="horaires" className="scroll-mt-24">
          <div className="bg-white border border-gray-200 p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
              <FaClock className="mr-3 text-purple-600 w-5 h-5" />
              Horaires d'ouverture
            </h3>
            <div className="space-y-4">
              {/* Horaires généraux */}
              {(profile?.horaires || (profile?.horaire_start && profile?.horaire_end)) && (
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">Horaires généraux</h4>
                  {profile?.horaire_start && profile?.horaire_end && (
                    <p className="text-gray-700">
                      <span className="inline-flex items-center bg-purple-50 text-purple-700 px-2.5 py-1 rounded-full font-medium">
                        {formatTime(profile.horaire_start)} - {formatTime(profile.horaire_end)}
                      </span>
                    </p>
                  )}
                </div>
              )}
              
              {/* Jours disponibles - Real Data */}
              {(() => {
                const raw = isPsy
                  ? [
                      ...parseArrayLoose(doctor?.jours_disponibles),
                      ...parseArrayLoose(doctor?.profile?.jours_disponibles),
                      ...parseArrayLoose(doctor?.psychologueProfile?.jours_disponibles),
                      ...parseArrayLoose(doctor?.profile_data?.jours_disponibles),
                    ]
                  : parseArray(profile?.jours_disponibles);
                const jours = (raw || []).map(normalizeDay).filter(Boolean);
                if (!jours || jours.length === 0) return null;
                const uniqJours = Array.from(new Set(jours));
                const sortedJours = uniqJours.sort((a, b) => dayOrder.indexOf(a) - dayOrder.indexOf(b));
                return (
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">Jours de consultation</h4>
                    <div className="flex flex-wrap gap-2">
                      {sortedJours.map((jour, index) => (
                        <span key={index} className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium">
                          {jour}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })()}
              
              {/* Planning hebdomadaire */}
              {(() => {
                const rawDays = isPsy
                  ? [
                      ...parseArrayLoose(doctor?.jours_disponibles),
                      ...parseArrayLoose(doctor?.profile?.jours_disponibles),
                      ...parseArrayLoose(doctor?.psychologueProfile?.jours_disponibles),
                      ...parseArrayLoose(doctor?.profile_data?.jours_disponibles),
                    ]
                  : parseArray(profile?.jours_disponibles);
                const hasDays = Array.isArray(rawDays) && rawDays.length > 0;
                if (!(hasDays || (profile?.horaire_start && profile?.horaire_end))) return null;
                return (
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">Planning hebdomadaire</h4>
                  {(() => {
                    const joursSet = new Set((rawDays || []).map(normalizeDay).filter(Boolean));
                    return (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-2">
                        {dayOrder.map((day) => {
                          const isOpen = joursSet.has(day);
                          return (
                            <div key={day} className={`border rounded-md p-2 text-sm ${isOpen ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'}`}>
                              <div className="font-medium text-gray-900">{day}</div>
                              <div className={`${isOpen ? 'text-green-700' : 'text-gray-500'} text-xs`}>
                                {isOpen
                                  ? (profile?.horaire_start && profile?.horaire_end
                                      ? `${formatTime(profile.horaire_start)} - ${formatTime(profile.horaire_end)}`
                                      : 'Ouvert')
                                  : 'Fermé'}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              );
              })()}
              
              {/* Absence periods - Real Data */}
              {(profile?.absence_start_date || profile?.absence_end_date) && (
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">Période d'absence</h4>
                  <div className="bg-orange-50 border border-orange-200 p-3 rounded">
                    <p className="text-orange-800 text-sm">
                      {profile.absence_start_date && profile.absence_end_date 
                        ? `Du ${profile.absence_start_date} au ${profile.absence_end_date}`
                        : profile.absence_start_date 
                          ? `À partir du ${profile.absence_start_date}`
                          : `Jusqu'au ${profile.absence_end_date}`
                      }
                    </p>
                  </div>
                </div>
              )}
              
              {!profile?.horaires && !profile?.horaire_start && !profile?.horaire_end && !profile?.jours_disponibles && (
                <p className="text-gray-500">Horaires non spécifiés</p>
              )}
            </div>
          </div>
        </section>
        </main>

      {/* Appointment Booking Modal */}
      {bookingDialog.isOpen && (
        <AppointmentBooking
          isOpen={bookingDialog.isOpen}
          onClose={() => setBookingDialog({ isOpen: false })}
          doctorName={doctor.name}
          doctorId={doctor.id}
          specialty={profile?.specialty}
        />
      )}
    </div>
  );
};

export default DoctorProfile;
