import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { 
  FaUser, 
  FaMapMarkerAlt, 
  FaPhone, 
  FaCreditCard, 
  FaParking, 
  FaSubway,
  FaBus,
  FaCheckCircle,
  FaStethoscope,
  FaGraduationCap,
  FaBriefcase,
} from 'react-icons/fa';

const DoctolibProfile = () => {
  const [activeTab, setActiveTab] = useState('essentiel');
  const [searchParams] = useSearchParams();
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Data (defaults retained until API loads)
  const [doctorData, setDoctorData] = useState({
    name: "",
    specialty: "",
    address: "",
    transport: {
      metro: "",
      bus: ""
    },
    parking: "",
    tariffs: "",
    payments: "",
    expertise: "",
    profileImage: null,
    diplomas: [],
    experiences: [],
  });

  // Helpers
  const getApiOrigin = () => {
    const base = (api?.defaults?.baseURL || '').replace(/\/api\/?$/, '');
    return base || `${window.location.protocol}//${window.location.hostname}:8000`;
  };

  // Parsing helpers for diplomas and experiences
  const parseDiplomes = (val) => {
    if (!val) return [];
    if (Array.isArray(val)) {
      if (val.every((x) => x && typeof x === 'object' && !Array.isArray(x))) return val;
      const strs = val.filter((x) => typeof x === 'string').map((x) => x.trim()).filter(Boolean);
      if (strs.length) {
        const joined = strs.join(',');
        try { const p = JSON.parse(joined); if (Array.isArray(p)) return p; if (typeof p === 'string') { const p2 = JSON.parse(p); if (Array.isArray(p2)) return p2; } } catch (_) {}
        try { const j2 = joined.replace(/\r/g, '\\r').replace(/\n/g, '\\n'); const p3 = JSON.parse(j2); if (Array.isArray(p3)) return p3; if (typeof p3 === 'string') { const p4 = JSON.parse(p3); if (Array.isArray(p4)) return p4; } } catch (_) {}
      }
      return val;
    }
    if (typeof val === 'string') {
      const s = val.trim();
      if (!s) return [];
      try { const p = JSON.parse(s); if (Array.isArray(p)) return p; if (typeof p === 'string') { const p2 = JSON.parse(p); if (Array.isArray(p2)) return p2; } } catch (_) {}
      try { const s2 = s.replace(/\r/g, '\\r').replace(/\n/g, '\\n'); const p3 = JSON.parse(s2); if (Array.isArray(p3)) return p3; if (typeof p3 === 'string') { const p4 = JSON.parse(p3); if (Array.isArray(p4)) return p4; } } catch (_) {}
      return [s];
    }
    return [];
  };
  const parseExperiences = (val) => {
    if (!val) return [];
    if (Array.isArray(val)) {
      if (val.every((x) => x && typeof x === 'object' && !Array.isArray(x))) return val;
      const strs = val.filter((x) => typeof x === 'string').map((x) => x.trim()).filter(Boolean);
      if (strs.length) {
        const joined = strs.join(',');
        try { const p = JSON.parse(joined); if (Array.isArray(p)) return p; if (typeof p === 'string') { const p2 = JSON.parse(p); if (Array.isArray(p2)) return p2; } } catch (_) {}
        try { const j2 = joined.replace(/\r/g, '\\r').replace(/\n/g, '\\n'); const p3 = JSON.parse(j2); if (Array.isArray(p3)) return p3; if (typeof p3 === 'string') { const p4 = JSON.parse(p3); if (Array.isArray(p4)) return p4; } } catch (_) {}
      }
      return val;
    }
    if (typeof val === 'string') {
      const s = val.trim();
      if (!s) return [];
      try { const p = JSON.parse(s); if (Array.isArray(p)) return p; if (typeof p === 'string') { const p2 = JSON.parse(p); if (Array.isArray(p2)) return p2; } } catch (_) {}
      try { const s2 = s.replace(/\r/g, '\\r').replace(/\n/g, '\\n'); const p3 = JSON.parse(s2); if (Array.isArray(p3)) return p3; if (typeof p3 === 'string') { const p4 = JSON.parse(p3); if (Array.isArray(p4)) return p4; } } catch (_) {}
      return [s];
    }
    return [];
  };
  const basename = (p) => {
    try {
      const s = String(p || '').replace(/\\/g, '/');
      const clean = s.split('#')[0].split('?')[0];
      const parts = clean.split('/').filter(Boolean);
      let bn = parts[parts.length - 1] || '';
      bn = bn.replace(/^["']+/, '').replace(/["']+$/, '');
      return bn;
    } catch (_) { return ''; }
  };
  const pickFirstImage = (data) => {
    if (!data || typeof data !== 'object') return '';
    const tryStr = (v) => {
      if (!v) return '';
      if (typeof v === 'string') {
        let s = v.trim();
        if (!s) return '';
        if (s[0] === '[') {
          try { const arr = JSON.parse(s); if (Array.isArray(arr) && arr.length) s = String(arr.find(Boolean) || '').trim(); } catch (_) {}
        }
        if (s.includes(',')) s = s.split(',')[0].trim();
        s = s.replace(/^["'\[]+/, '').replace(/["'\]]+$/, '');
        return s;
      }
      if (Array.isArray(v)) {
        for (const it of v) { const s = tryStr(it); if (s) return s; }
        return '';
      }
      if (typeof v === 'object') {
        const cands = [v.url, v.path, v.src, v.image, v.file, v[0]];
        for (const c of cands) { const s = tryStr(c); if (s) return s; }
        try { const str = String(v); if (str && str !== '[object Object]') return str; } catch (_) {}
        return '';
      }
      return '';
    };
    const pd = data?.profile || data?.profile_data || {};
    const arrish = (v) => {
      if (!v) return [];
      if (Array.isArray(v)) return v;
      if (typeof v === 'string') {
        const s = v.trim(); if (!s) return [];
        try { const parsed = JSON.parse(s); return Array.isArray(parsed) ? parsed : []; } catch (_) {
          return s.includes(',') ? s.split(',').map((x) => x.trim()).filter(Boolean) : [s];
        }
      }
      return [];
    };
    const candidates = [
      data.photo, data.image, data.profile_image, data.etablissement_image,
      pd.photo, pd.image, pd.profile_image, pd.etablissement_image,
      ...arrish(data.imgs), ...arrish(data.gallery),
      ...arrish(pd.imgs), ...arrish(pd.gallery)
    ].map(tryStr).map((x) => (typeof x === 'string' ? x.trim() : '')).filter(Boolean);
    return candidates[0] || '';
  };
  const buildImageUrl = (raw, type) => {
    const origin = getApiOrigin();
    if (!raw) return '';
    // Normalize/clean raw input
    let p = String(raw).trim().replace(/\\/g, '/');
    // If JSON array or CSV string is passed, use the first entry
    if (p[0] === '[') {
      try { const arr = JSON.parse(p); if (Array.isArray(arr) && arr.length) p = String(arr.find(Boolean) || '').trim(); } catch (_) {}
    }
    if (p.includes(',')) p = p.split(',')[0].trim();
    // Strip stray wrapping quotes/brackets
    p = p.replace(/^["'\[]+/, '').replace(/["'\]]+$/, '');
    if (!p) return '';
    // Allow local previews
    if (/^(blob:|data:)/i.test(p)) return p;
    // Absolute HTTP(S) or protocol-relative
    if (/^(https?:)?\/\//i.test(p)) return p.startsWith('//') ? `${window.location.protocol}${p}` : p;
    if (!p.startsWith('/')) p = `/${p}`;
    // Map Laravel public to storage
    if (/^\/public\//i.test(p)) p = p.replace(/^\/public\//i, '/storage/');
    if (/^\/storage\/public\//i.test(p)) p = p.replace(/^\/storage\/public\//i, '/storage/');
    // Collapse duplicate storage prefixes and slashes
    p = p.replace(/^(?:\/storage\/)+/i, '/storage/').replace(/\/{2,}/g, '/');
    // If already /storage path, return absolute
    if (/^\/storage\//i.test(p)) return `${origin}${p}`;
    // Known upload dirs -> serve via /storage
    if (/^\/(imgs|images|uploads|upload|profiles|professional|etablissements|clinic|clinique|clinics|parapharmacie|parapharmacies|parapharmacie_profiles|pharmacie|pharmacies|pharmacy|pharmacie_profiles|labo|labo_analyse|laboratoire|radiologie|centre_radiologie|etablissement_images|gallery)\//i.test(p)) {
      return `${origin}${(`/storage${p}`).replace(/\/{2,}/g, '/')}`;
    }
    // Fallback: force by type and basename
    const t = String(type || '').toLowerCase();
    const orgTypes = new Set(['clinique','pharmacie','parapharmacie','labo_analyse','centre_radiologie','pharmacy']);
    const bn = basename(p);
    if (bn) {
      const dir = orgTypes.has(t) ? 'etablissements' : 'imgs';
      return `${origin}/storage/${dir}/${encodeURIComponent(bn)}`.replace(/\/{2,}/g, '/').replace(':/', '://');
    }
    return `${origin}${p}`;
  };

  // Fetch by id & type from query params
  useEffect(() => {
    const id = searchParams.get('id');
    const type = searchParams.get('type');
    if (!id) return;
    let cancelled = false;
    (async () => {
      try {
        let payload = null;
        // Try singular profile first with type
        try {
          const res = await api.get(`/profile/${encodeURIComponent(id)}`, { params: type ? { type } : undefined });
          payload = res?.data?.data ?? res?.data;
        } catch (_) { /* continue */ }
        // Fallback to /profiles/{id}
        if (!payload) {
          const res2 = await api.get(`/profiles/${encodeURIComponent(id)}`);
          payload = res2?.data?.data ?? res2?.data;
        }
        if (!payload || cancelled) return;
        const rawImg = pickFirstImage(payload);
        const imgUrl = buildImageUrl(rawImg, type);
        const name = payload.org_name || payload.nom_pharmacie || payload.nom_clinique || payload.nom_parapharmacie || payload.nom_centre || payload.nom_labo || payload.name || '';
        const specialty = (String(type || '') || payload.type || payload.role_name || '').toString();
        const address = payload.adresse || payload.org_adresse || payload.clinic_adresse || payload.address || '';
        // Aggregate diplomas and experiences from multiple potential fields
        const diplomas = [
          ...parseDiplomes(payload?.diplomes),
          ...parseDiplomes(payload?.profile?.diplomes),
          ...parseDiplomes(payload?.medecinProfile?.diplomes),
          ...parseDiplomes(payload?.kineProfile?.diplomes),
          ...parseDiplomes(payload?.orthophonisteProfile?.diplomes),
          ...parseDiplomes(payload?.psychologueProfile?.diplomes),
          ...parseDiplomes(payload?.profile_data?.diplomes),
        ].filter(Boolean);
        const experiences = [
          ...parseExperiences(payload?.experiences),
          ...parseExperiences(payload?.profile?.experiences),
          ...parseExperiences(payload?.medecinProfile?.experiences),
          ...parseExperiences(payload?.kineProfile?.experiences),
          ...parseExperiences(payload?.orthophonisteProfile?.experiences),
          ...parseExperiences(payload?.psychologueProfile?.experiences),
          ...parseExperiences(payload?.profile_data?.experiences),
        ].filter(Boolean);
        setDoctorData(prev => ({
          ...prev,
          name: name || prev.name,
          specialty: specialty || prev.specialty,
          address: address || prev.address,
          profileImage: imgUrl || null,
          diplomas,
          experiences,
        }));
      } catch (_) {
        // keep defaults
      }
    })();
    return () => { cancelled = true; };
  }, [searchParams]);

  const tabs = [
    { id: 'essentiel', label: "L'essentiel" },
    { id: 'carte', label: 'Carte' },
    { id: 'presentation', label: 'Présentation' },
    { id: 'horaires', label: 'Horaires' },
    { id: 'tarifs', label: 'Tarifs' }
  ];

  // Delete current authenticated user's profile (pro/org)
  const handleDeleteProfile = async () => {
    try {
      const proceed = window.confirm("Êtes-vous sûr de vouloir supprimer votre profil ? Cette action supprime votre fiche profil (pas votre compte).\n\nConfirmer la suppression ?");
      if (!proceed) return;
      setDeleteLoading(true);
      await api.deleteProfessionalProfile();
      toast.success('Profil supprimé avec succès.');
      setTimeout(() => {
        try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (_) {}
        window.location.href = '/';
      }, 1000);
    } catch (e) {
      const msg = e?.response?.data?.message || e?.response?.data?.error || 'Échec de la suppression du profil';
      toast.error(msg);
    } finally {
      setDeleteLoading(false);
    }
  };

  const canDeleteProfile = Boolean(localStorage.getItem('token'));

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <div className="flex items-center">
              <div className="w-32 h-8 bg-blue-600 rounded flex items-center justify-center">
                <span className="text-white font-bold text-lg">Doctolib</span>
              </div>
            </div>

            {/* Navigation */}
            <nav className="hidden md:flex space-x-8">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-2 text-sm font-medium transition-colors ${
                    activeTab === tab.id
                      ? 'text-blue-600 border-b-2 border-blue-600'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>

            {/* Login & Help */}
            <div className="flex items-center space-x-4">
              <button className="text-sm text-gray-600 hover:text-gray-900">
                Aide
              </button>
              <button className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700">
                Se connecter
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center space-x-6">
            {/* Profile Image */}
            <div className="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
              {doctorData.profileImage ? (
                <img
                  src={doctorData.profileImage}
                  alt={doctorData.name}
                  className="w-full h-full object-cover rounded-full"
                />
              ) : (
                <FaUser className="w-12 h-12 text-blue-600" />
              )}
            </div>

            {/* Doctor Info */}
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {doctorData.name}
              </h1>
              <p className="text-lg text-gray-600">
                {doctorData.specialty}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Tabs */}
      <div className="md:hidden bg-white border-b border-gray-200">
        <div className="flex overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-shrink-0 px-4 py-3 text-sm font-medium whitespace-nowrap ${
                activeTab === tab.id
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'essentiel' && (
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Left Column - Main Info */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* Tarifs et remboursement */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Tarifs et remboursement
                </h3>
                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <FaCheckCircle className="w-4 h-4 text-green-500" />
                    <span className="text-gray-700">{doctorData.tariffs}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <FaCheckCircle className="w-4 h-4 text-green-500" />
                    <span className="text-gray-700">Carte Vitale acceptée</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <FaCheckCircle className="w-4 h-4 text-green-500" />
                    <span className="text-gray-700">Tiers payant : Sécurité sociale</span>
                  </div>
                </div>
                <button className="mt-4 text-blue-600 text-sm hover:text-blue-800">
                  Voir les tarifs
                </button>
              </div>

              {/* Moyens de paiement */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Moyens de paiement
                </h3>
                <div className="flex items-center space-x-2">
                  <FaCreditCard className="w-4 h-4 text-gray-500" />
                  <span className="text-gray-700">{doctorData.payments}</span>
                </div>
              </div>

              {/* Expertises et actes */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Expertises et actes
                </h3>
                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center px-3 py-2 rounded-full text-sm font-medium bg-blue-50 text-blue-700 border border-blue-200">
                    <FaStethoscope className="w-3 h-3 mr-2" />
                    {doctorData.expertise}
                  </span>
                </div>
              </div>

              {/* Études et diplômes */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <FaGraduationCap className="w-4 h-4 text-blue-600 mr-2" />
                  Études et diplômes
                </h3>
                <div className="space-y-3">
                  {Array.isArray(doctorData.diplomas) && doctorData.diplomas.length > 0 ? (
                    doctorData.diplomas.map((item, idx) => {
                      let d = item;
                      if (typeof d === 'string') {
                        const s = d.trim();
                        try { d = JSON.parse(s); } catch (_) { d = { nom: s }; }
                      }
                      if (!d || typeof d !== 'object') return null;
                      const title = d.nom || d.title || '';
                      const inst = d.etablissement || d.institution || d.universite || '';
                      const year = d.annee || d.year || '';
                      if (!title && !inst && !year) return null;
                      return (
                        <div key={idx} className="border-l-4 border-blue-500 pl-3">
                          {title ? <div className="font-semibold text-gray-900">{title}</div> : null}
                          {inst ? <div className="text-gray-600">{inst}</div> : null}
                          {year ? <div className="text-gray-500 text-sm">{year}</div> : null}
                        </div>
                      );
                    }).filter(Boolean)
                  ) : (
                    <div className="text-gray-600">Aucun diplôme renseigné.</div>
                  )}
                </div>
              </div>

              {/* Expériences */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <FaBriefcase className="w-4 h-4 text-green-600 mr-2" />
                  Expériences
                </h3>
                <div className="space-y-3">
                  {Array.isArray(doctorData.experiences) && doctorData.experiences.length > 0 ? (
                    doctorData.experiences.map((item, idx) => {
                      let e = item;
                      if (typeof e === 'string') {
                        const s = e.trim();
                        try { e = JSON.parse(s); } catch (_) { e = { description: s }; }
                      }
                      if (!e || typeof e !== 'object') return null;
                      let periode = '';
                      if (e.dateDebut) {
                        const startYear = new Date(e.dateDebut).getFullYear();
                        if (e.dateFin) {
                          const endYear = new Date(e.dateFin).getFullYear();
                          periode = `${startYear} - ${endYear}`;
                        } else {
                          periode = `${startYear} - Présent`;
                        }
                      } else if (e.periode && e.periode !== '111111111111111111') {
                        periode = e.periode;
                      } else if (e.period) {
                        periode = e.period;
                      }
                      const title = e.poste || e.position || '';
                      const inst = e.etablissement || e.institution || '';
                      const desc = e.description || '';
                      if (!title && !inst && !desc && !periode) return null;
                      return (
                        <div key={idx} className="border-l-4 border-green-500 pl-3">
                          {title ? <div className="font-semibold text-gray-900">{title}</div> : null}
                          {inst ? <div className="text-gray-600">{inst}</div> : null}
                          {desc ? <div className="text-gray-600 text-sm mt-1">{desc}</div> : null}
                          {periode ? <div className="text-gray-500 text-sm mt-1">{periode}</div> : null}
                        </div>
                      );
                    }).filter(Boolean)
                  ) : (
                    <div className="text-gray-600">Aucune expérience renseignée.</div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column - Summary Card */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 sticky top-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  En résumé
                </h3>
                
                <div className="space-y-4 mb-6">
                  <div className="flex items-center space-x-2">
                    <FaCheckCircle className="w-4 h-4 text-green-500" />
                    <span className="text-sm text-gray-700">Accepte de nouveaux patients</span>
                  </div>
                  
                  <div className="flex items-start space-x-2">
                    <FaMapMarkerAlt className="w-4 h-4 text-gray-500 mt-0.5" />
                    <span className="text-sm text-gray-700">{doctorData.address}</span>
                  </div>
                </div>

                <button className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-semibold text-sm hover:bg-blue-700 transition-colors">
                  PRENDRE RENDEZ-VOUS
                </button>

                {canDeleteProfile && (
                  <div className="mt-6 pt-4 border-t border-gray-200">
                    <button
                      onClick={handleDeleteProfile}
                      disabled={deleteLoading}
                      className={`w-full py-2.5 px-4 rounded-lg font-medium text-sm transition-colors ${deleteLoading ? 'bg-red-400 cursor-not-allowed' : 'bg-red-600 hover:bg-red-700'} text-white`}
                    >
                      {deleteLoading ? 'Suppression...' : 'Supprimer mon profil'}
                    </button>
                    <p className="text-xs text-gray-500 mt-2">Supprime votre fiche profil publique (pas votre compte).</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Map & Access Info (Full Width) */}
        {activeTab === 'essentiel' && (
          <div className="mt-8 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">
              Carte et informations d'accès
            </h3>
            
            <div className="grid md:grid-cols-2 gap-8">
              {/* Access Info */}
              <div className="space-y-4">
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Adresse</h4>
                  <p className="text-gray-700">{doctorData.address}</p>
                </div>

                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Transports en commun</h4>
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <FaSubway className="w-4 h-4 text-blue-600" />
                      <span className="text-sm text-gray-700">{doctorData.transport.metro}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <FaBus className="w-4 h-4 text-green-600" />
                      <span className="text-sm text-gray-700">{doctorData.transport.bus}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Parking</h4>
                  <div className="flex items-center space-x-2">
                    <FaParking className="w-4 h-4 text-gray-600" />
                    <span className="text-sm text-gray-700">{doctorData.parking}</span>
                  </div>
                </div>
              </div>

              {/* Map Placeholder */}
              <div className="bg-gray-100 rounded-lg h-64 flex items-center justify-center">
                <div className="text-center">
                  <FaMapMarkerAlt className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-gray-500 text-sm">Carte interactive</p>
                  <p className="text-gray-400 text-xs">Google Maps intégré</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Other Tab Content Placeholders */}
        {activeTab === 'carte' && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Carte</h2>
            <p className="text-gray-600">Contenu de la section Carte</p>
          </div>
        )}

        {activeTab === 'presentation' && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Présentation</h2>
            <p className="text-gray-600">Contenu de la section Présentation</p>
          </div>
        )}

        {activeTab === 'horaires' && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Horaires</h2>
            <p className="text-gray-600">Contenu de la section Horaires</p>
          </div>
        )}

        {activeTab === 'tarifs' && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Tarifs</h2>
            <p className="text-gray-600">Contenu de la section Tarifs</p>
          </div>
        )}
      </main>
    </div>
  );
};

export default DoctolibProfile;
