import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FaPlus, FaTrash, FaSearch, FaFileUpload } from 'react-icons/fa';
import { 
  LuShield as Shield,
  LuChevronRight as ChevronRight,
  LuSyringe as Syringe,
  LuFileText as FileText,
  LuActivity as Activity,
  LuPill as Pill,
  LuAlertCircle as AlertCircle,
  LuHeartPulse as HeartPulse
} from 'react-icons/lu';
import api from '../../api';
import { toast } from 'react-toastify';
import { motion, AnimatePresence } from 'framer-motion';

const SECTIONS = [
  { key: 'documents', label: 'Documents', noneLabel: "Je n'ai pas de documents" },
  { key: 'antecedents_medicaux', label: 'Antécédents médicaux', noneLabel: "Je n'ai pas d'antécédent" },
  { key: 'traitements_reguliers', label: 'Traitements réguliers', noneLabel: "Je n'ai pas de traitement régulier" },
  { key: 'allergies', label: 'Allergies', noneLabel: "Je n'ai pas d'allergie" },
  { key: 'antecedents_familiaux', label: 'Antécédents familiaux', noneLabel: "Je n'ai pas d'antécédent familial" },
  { key: 'operations_chirurgicales', label: 'Opérations chirurgicales', noneLabel: "Je n'ai pas été opéré" },
  { key: 'vaccins', label: 'Vaccins', noneLabel: "Je n'ai pas été vacciné" },
  { key: 'mesures', label: 'Mesures', noneLabel: "Je n'ai pas de mesure" },
];

const GROUPS = [
  { title: 'Informations médicales', keys: ['medical_info'] },
  { title: 'Dossier médical', keys: ['antecedents_medicaux', 'antecedents_familiaux', 'operations_chirurgicales'] },
  { title: 'Traitements', keys: ['traitements_reguliers'] },
  { title: 'Suivi & vaccinations', keys: ['vaccins', 'mesures'] },
  { title: 'Documents', keys: ['documents'] },
];

const ICONS = {
  documents: FileText,
  antecedents_medicaux: FileText,
  traitements_reguliers: Pill,
  allergies: AlertCircle,
  antecedents_familiaux: HeartPulse,
  operations_chirurgicales: FileText,
  vaccins: Syringe,
  mesures: Activity,
  medical_info: AlertCircle,
};

function SectionIcon({ iconKey }) {
  const Icon = ICONS[iconKey] || FileText;
  return <Icon className="w-6 h-6 text-slate-500" strokeWidth={1.5} />;
}

function StatusBadge({ status }) {
  // Only two states are displayed to satisfy the requirement: no 'Non vérifié'
  const map = {
    active: { text: 'Assigné', cn: 'bg-blue-50 text-blue-700 border border-blue-100' },
    inactive: { text: 'Non assigné', cn: 'bg-slate-100 text-slate-700 border border-slate-200' },
  };
  const cfg = map[status] || map.inactive;
  return <span className={`inline-flex items-center rounded-md px-3 py-1 text-xs font-normal ${cfg.cn}`}>{cfg.text}</span>;
}

function SectionHeader({ label, count, open, onToggle, none, iconKey }) {
  const status = (!none && count > 0) ? 'active' : 'inactive';
  const value = count > 0 ? `${count} ${count === 1 ? 'élément' : 'éléments'}` : '';
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`w-full text-left p-4 border border-slate-200 rounded-xl bg-white shadow-sm transition-colors duration-150 ${open ? 'bg-slate-50' : 'hover:bg-slate-50'}`}
      aria-expanded={open}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex-shrink-0"><SectionIcon iconKey={iconKey} /></div>
          <div className="flex-1">
            <h3 className="font-medium text-slate-900 text-sm">{label}</h3>
            {value && <p className="text-xs text-slate-600 mt-1">{value}</p>}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={status} />
          <ChevronRight className={`w-4 h-4 text-slate-400 transition-transform ${open ? 'rotate-90' : ''}`} />
        </div>
      </div>
    </button>
  );
}

// Component version of the previous renderSimpleListSection helper to comply with React hooks rules
function SimpleListSection({
  sectionKey,
  placeholder,
  suggestions = [],
  items = [],
  none = false,
  onReplaceItems,
  onToggleNone,
  saving = false,
}) {
  const [input, setInput] = useState('');

  const add = async () => {
    const value = input.trim();
    if (!value) return;
    // prevent duplicates
    const exists = (items || []).some((it) => (it.label || it.name) === value);
    const next = exists ? items : [...(items || []), { id: `${sectionKey}_${Date.now()}`, label: value }];
    await onReplaceItems(sectionKey, next);
    setInput('');
  };

  const remove = async (item) => {
    const next = (items || []).filter(
      (it) => (it.id || it.label) !== (item.id || item.label)
    );
    await onReplaceItems(sectionKey, next);
  };

  const addSuggestion = async (value) => {
    if (!value) return;
    const exists = (items || []).some((it) => (it.label || it.name) === value);
    if (exists) return;
    const next = [...(items || []), { id: `${sectionKey}_${Date.now()}`, label: value }];
    await onReplaceItems(sectionKey, next);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={placeholder}
          className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm"
        />
        <button onClick={add} disabled={saving} className="px-3 py-2 text-sm bg-blue-600 text-white rounded-lg flex items-center gap-2 disabled:opacity-50">
          <FaPlus /> Ajouter
        </button>
      </div>
      {suggestions?.length > 0 && (
        <div className="space-y-2">
          {suggestions.map((s) => (
            <div key={s} className="flex items-center justify-between px-3 py-2 text-xs border rounded-lg bg-white">
              <span className="text-gray-700">{s}</span>
              <button
                type="button"
                onClick={() => addSuggestion(s)}
                disabled={saving}
                className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-700 disabled:opacity-50"
              >
                <FaPlus className="w-3 h-3" />
                Ajouter
              </button>
            </div>
          ))}
        </div>
      )}
      <ul className="divide-y rounded-lg border">
        {(items || []).map((item) => (
          <li key={item.id || item.label} className="flex items-center justify-between px-3 py-2 text-sm">
            <span>{item.label || item.name || JSON.stringify(item)}</span>
            <button
              className="text-red-500 hover:text-red-600 text-xs flex items-center gap-1"
              onClick={() => remove(item)}
              disabled={saving}
            >
              <FaTrash /> Supprimer
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => onToggleNone(sectionKey, !none)}
        disabled={saving}
        className="text-xs text-gray-600 underline disabled:opacity-50"
      >
        {none ? 'Annuler: ' : ''}{SECTIONS.find((s) => s.key === sectionKey)?.noneLabel}
      </button>
    </div>
  );
}

export default function SantePanel() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [data, setData] = useState({});
  const [openKey, setOpenKey] = useState('vaccins');

  // Medical info (moved from Informations tab)
  const [medical, setMedical] = useState({ allergies: [], chronic: [] });
  const [medicalSaving, setMedicalSaving] = useState(false);
  const [userMeta, setUserMeta] = useState({ name: '', email: '', phone: '', age: '', gender: '', blood_type: '' });

  // Vaccines helpers
  const [vaccinCatalog, setVaccinCatalog] = useState([]);
  const [vaccinSearch, setVaccinSearch] = useState('');
  const filteredVaccins = useMemo(() => {
    if (!vaccinSearch) return vaccinCatalog;
    const q = vaccinSearch.toLowerCase();
    return vaccinCatalog.filter(v => v.toLowerCase().includes(q));
  }, [vaccinCatalog, vaccinSearch]);

  // helpers to parse arrays from string/json
  const parseStringToArray = (str) => {
    if (!str) return [];
    if (Array.isArray(str)) return str;
    try {
      const arr = JSON.parse(str);
      if (Array.isArray(arr)) return arr;
    } catch {}
    return String(str)
      .replace(/^\[|\]$/g, '')
      .replace(/\\/g, '')
      .replace(/"/g, '')
      .replace(/'/g, '')
      .split(/[,;]/)
      .map((s) => s.trim())
      .filter(Boolean);
  };

  // Options copied from Profile.jsx
  const allergiesOptions = useMemo(() => ([
    'Aucune', 'Pollens', 'Acariens', 'Moisissures', 'Animaux', 'Aliments', 'Médicaments', 'Autres'
  ]), []);
  const chronicDiseasesOptions = useMemo(() => ([
    'Aucune', 'Diabète', 'Hypertension', 'Asthme', 'Maladie cardiaque', 'Arthrite', 'Autres'
  ]), []);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [{ data: santeResp }, { data: catalogResp }, { data: userResp }] = await Promise.all([
          api.get('/patient/sante'),
          api.get('/patient/sante/vaccins/catalog'),
          api.get('/user/profile'),
        ]);
        setData(santeResp?.sante || {});
        setVaccinCatalog(catalogResp?.catalog || []);

        // Load current medical info (allergies, chronic) and name/email for save
        const profile = userResp?.profile || {};
        const patientProfile = userResp?.patient_profile || {};
        const name = userResp?.name || '';
        const email = userResp?.email || '';
        const phone = userResp?.phone || '';
        const age = (userResp?.patient_profile?.age ?? userResp?.profile?.age ?? '') || '';
        const gender = userResp?.patient_profile?.gender || userResp?.profile?.gender || '';
        const blood_type = userResp?.patient_profile?.blood_type || userResp?.profile?.blood_type || '';
        setUserMeta({ name, email, phone, age: String(age ?? ''), gender, blood_type });
        // Fallback: if phone missing, fetch /user for a definitive value
        if (!phone) {
          try {
            const { data: userOnly } = await api.get('/user');
            if (userOnly?.phone) {
              setUserMeta(prev => ({ ...prev, phone: userOnly.phone }));
            }
          } catch (_) {
            // ignore
          }
        }
        const allergiesSrc = patientProfile.allergies || profile.allergies || 'Aucune';
        const chronicSrc = patientProfile.chronic_diseases || profile.chronic_diseases || 'Aucune';
        const allergiesArr = parseStringToArray(allergiesSrc);
        const chronicArr = parseStringToArray(chronicSrc);
        setMedical({
          allergies: allergiesArr.length ? allergiesArr : ['Aucune'],
          chronic: chronicArr.length ? chronicArr : ['Aucune'],
        });
      } catch (e) {
        console.error('Failed to load santé', e);
        toast.error("Impossible de charger la section Santé");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const saveMedicalInfo = async () => {
    // Build payload reusing existing name/email (required by backend validator)
    const payload = {
      name: (userMeta.name || '').trim(),
      email: (userMeta.email || '').trim(),
      phone: (userMeta.phone || '').trim() || null,
      age: userMeta.age === '' ? null : Number(userMeta.age),
      gender: userMeta.gender || '',
      blood_type: userMeta.blood_type || '',
      // Update medical fields
      allergies: medical.allergies.includes('Aucune') || medical.allergies.length === 0 ? 'Aucune' : medical.allergies.join(', '),
      chronic_diseases: medical.chronic.includes('Aucune') || medical.chronic.length === 0 ? 'Aucune' : medical.chronic.join(', '),
    };
    setMedicalSaving(true);
    try {
      await api.post('/user/profile/update', payload);
      toast.success('Informations médicales enregistrées');
    } catch (e) {
      console.error('Save medical info failed', e);
      const msg = e?.response?.data?.error || e?.response?.data?.message || "Échec de l'enregistrement";
      toast.error(msg);
    } finally {
      setMedicalSaving(false);
    }
  };

  const sectionData = (key) => data?.[key] || { items: [], none: false };
  const setSectionData = (key, updater) => {
    setData(prev => ({ ...prev, [key]: typeof updater === 'function' ? updater(prev[key] || { items: [], none: false }) : updater }));
  };

  // Generic update a section list via API (replace items)
  const replaceSectionItems = async (key, items) => {
    setSaving(true);
    try {
      await api.post(`/patient/sante/section/${key}`, { items });
      setSectionData(key, (prev) => ({ ...(prev || { none: false }), items }));
      toast.success('Enregistré');
    } catch (e) {
      console.error('Update section failed', e);
      toast.error('Échec de la mise à jour');
    } finally {
      setSaving(false);
    }
  };

  const toggleNoneGeneric = async (key, value) => {
    setSaving(true);
    try {
      await api.post(`/patient/sante/section/${key}`, { none: !!value });
      setSectionData(key, (prev) => ({ ...(prev || { items: [] }), none: !!value, items: value ? [] : (prev?.items || []) }));
      toast.success('Enregistré');
    } catch (e) {
      console.error('Toggle none failed', e);
      toast.error('Échec de la mise à jour');
    } finally {
      setSaving(false);
    }
  };

  // Vaccines actions
  const addVaccine = async (name, date) => {
    setSaving(true);
    try {
      const { data: resp } = await api.post('/patient/sante/vaccins/add', { name, date });
      setSectionData('vaccins', (prev) => ({ ...(prev || {}), none: false, items: resp?.vaccins || [] }));
      toast.success('Vaccin ajouté');
    } catch (e) {
      console.error('Add vaccine failed', e);
      toast.error('Échec de l\'ajout');
    } finally {
      setSaving(false);
    }
  };

  const deleteVaccine = async (id) => {
    setSaving(true);
    try {
      const { data: resp } = await api.delete(`/patient/sante/vaccins/${id}`);
      setSectionData('vaccins', (prev) => ({ ...(prev || {}), items: resp?.vaccins || [] }));
      toast.success('Supprimé');
    } catch (e) {
      console.error('Delete vaccine failed', e);
      toast.error('Échec de la suppression');
    } finally {
      setSaving(false);
    }
  };

  const toggleVaccinesNone = async (value) => {
    setSaving(true);
    try {
      await api.post('/patient/sante/vaccins/none', { none: !!value });
      setSectionData('vaccins', { items: value ? [] : sectionData('vaccins').items, none: !!value });
      toast.success('Enregistré');
    } catch (e) {
      console.error('Toggle vaccines none failed', e);
      toast.error('Échec de la mise à jour');
    } finally {
      setSaving(false);
    }
  };

  // Documents
  const uploadDocument = async (file) => {
    if (!file) return;
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const { data: resp } = await api.post('/patient/sante/documents/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setSectionData('documents', (prev) => ({ ...(prev || {}), none: false, items: resp?.documents || [] }));
      toast.success('Document téléchargé');
    } catch (e) {
      console.error('Upload failed', e);
      toast.error('Échec du téléchargement');
    } finally {
      setSaving(false);
    }
  };

  const deleteDocument = async (id) => {
    setSaving(true);
    try {
      const { data: resp } = await api.delete(`/patient/sante/documents/${id}`);
      setSectionData('documents', (prev) => ({ ...(prev || {}), items: resp?.documents || [] }));
      toast.success('Supprimé');
    } catch (e) {
      console.error('Delete doc failed', e);
      toast.error('Échec de la suppression');
    } finally {
      setSaving(false);
    }
  };


  const VaccinsSection = () => {
    const sec = sectionData('vaccins');
    const [selected, setSelected] = useState(null);
    const [date, setDate] = useState('');

    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelected('pick')}
            disabled={saving}
            className="px-3 py-2 text-sm bg-blue-600 text-white rounded-lg flex items-center gap-2 disabled:opacity-50"
          >
            <FaPlus /> Ajouter un vaccin
          </button>
          <button
            type="button"
            onClick={() => toggleVaccinesNone(!sec.none)}
            disabled={saving}
            className="text-sm underline text-slate-700 disabled:opacity-50"
          >
            {sec.none ? 'Annuler: ' : ''}Je n'ai pas été vacciné
          </button>
        </div>

        {selected === 'pick' && (
          <div className="p-3 border rounded-lg space-y-3">
            <div className="flex items-center gap-2">
              <FaSearch className="text-slate-500" />
              <input
                type="text"
                value={vaccinSearch}
                onChange={(e) => setVaccinSearch(e.target.value)}
                placeholder="Rechercher un vaccin"
                className="flex-1 border border-slate-300 rounded px-3 py-2 text-sm"
              />
            </div>
            <div className="max-h-48 overflow-y-auto grid grid-cols-2 gap-2">
              {filteredVaccins.map(v => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setSelected({ name: v })}
                  className="px-2 py-1 text-xs bg-slate-100 hover:bg-slate-200 rounded text-left"
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
        )}

        {selected && selected !== 'pick' && (
          <div className="p-3 border rounded-lg space-y-3">
            <div className="text-sm">Vaccin: <span className="font-medium">{selected.name}</span></div>
            <div className="flex items-center gap-2 flex-wrap">
              <label className="text-sm text-slate-700 w-56">Ajouter la date de vaccination</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="border border-slate-300 rounded px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={async () => { if (!date) { toast.error('Choisissez une date'); return; } await addVaccine(selected.name, date); setSelected(null); setDate(''); }}
                disabled={saving}
                className="px-3 py-2 text-sm bg-blue-600 text-white rounded disabled:opacity-50"
              >
                Enregistrer
              </button>
              <button type="button" onClick={() => { setSelected(null); setDate(''); }} disabled={saving} className="px-3 py-2 text-sm border rounded disabled:opacity-50">Annuler</button>
            </div>
          </div>
        )}

        <div className="rounded-lg border divide-y">
          {(sec.items || []).map((v) => (
            <div key={v.id} className="flex items-center justify-between px-3 py-2 text-sm">
              <div>
                <div className="font-medium">{v.name}</div>
                <div className="text-xs text-slate-500">Date: {v.date}</div>
              </div>
              <button className="text-red-600 hover:text-red-700 text-xs flex items-center gap-1 disabled:opacity-50" disabled={saving} onClick={() => deleteVaccine(v.id)}>
                <FaTrash /> Supprimer
              </button>
            </div>
          ))}
          {(!sec.items || sec.items.length === 0) && (
            <div className="px-3 py-4 text-sm text-slate-500">Aucun vaccin ajouté</div>
          )}
        </div>
      </div>
    );
  };

  const MesuresSection = () => {
    const sec = sectionData('mesures');
    const [poids, setPoids] = useState('');
    const [taille, setTaille] = useState('');
    const [tour, setTour] = useState('');

    const addMeasure = async (type, value) => {
      const v = String(value || '').trim();
      if (!v) return;
      let label = '';
      if (type === 'poids') label = `Poids: ${v} kg`;
      if (type === 'taille') label = `Taille: ${v} cm`;
      if (type === 'tour') label = `Tour de taille: ${v} cm`;
      const exists = (sec.items || []).some((it) => (it.label || it.name) === label);
      const next = exists ? (sec.items || []) : ([...(sec.items || []), { id: `mesures_${Date.now()}_${type}`, label }]);
      await replaceSectionItems('mesures', next);
      if (type === 'poids') setPoids('');
      if (type === 'taille') setTaille('');
      if (type === 'tour') setTour('');
    };

    const remove = async (item) => {
      const next = (sec.items || []).filter((it) => (it.id || it.label) !== (item.id || item.label));
      await replaceSectionItems('mesures', next);
    };

    return (
      <div className="space-y-4">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <label className="w-28 text-sm text-slate-700">Poids</label>
            <input
              type="number"
              step="0.1"
              value={poids}
              onChange={(e) => setPoids(e.target.value)}
              placeholder="kg"
              className="flex-1 border border-slate-300 rounded-md px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() => addMeasure('poids', poids)}
              className="px-3 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
              disabled={saving}
            >
              Ajouter
            </button>
          </div>
          <div className="flex items-center gap-2">
            <label className="w-28 text-sm text-slate-700">Taille</label>
            <input
              type="number"
              value={taille}
              onChange={(e) => setTaille(e.target.value)}
              placeholder="cm"
              className="flex-1 border border-slate-300 rounded-md px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() => addMeasure('taille', taille)}
              className="px-3 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
              disabled={saving}
            >
              Ajouter
            </button>
          </div>
          <div className="flex items-center gap-2">
            <label className="w-28 text-sm text-slate-700">Tour de taille</label>
            <input
              type="number"
              value={tour}
              onChange={(e) => setTour(e.target.value)}
              placeholder="cm"
              className="flex-1 border border-slate-300 rounded-md px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() => addMeasure('tour', tour)}
              className="px-3 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
              disabled={saving}
            >
              Ajouter
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 divide-y">
          {(sec.items || []).map((item) => (
            <div key={item.id || item.label} className="flex items-center justify-between px-3 py-2 text-sm">
              <span>{item.label || item.name}</span>
              <button
                type="button"
                className="text-red-500 hover:text-red-600 text-xs flex items-center gap-1"
                onClick={() => remove(item)}
                disabled={saving}
              >
                <FaTrash /> Supprimer
              </button>
            </div>
          ))}
          {(!sec.items || sec.items.length === 0) && (
            <div className="px-3 py-4 text-sm text-slate-500">Aucune mesure</div>
          )}
        </div>

        <button
          type="button"
          onClick={() => toggleNoneGeneric('mesures', !sec.none)}
          className="text-xs text-gray-600 underline disabled:opacity-50"
          disabled={saving}
        >
          {sec.none ? 'Annuler: ' : ''}Je n'ai pas de mesure
        </button>
      </div>
    );
  };

  const DocumentsSection = () => {
    const sec = sectionData('documents');
    const [staged, setStaged] = useState([]); // File[]
    const [showMeta, setShowMeta] = useState(false);
    const [docName, setDocName] = useState('');
    const [docType, setDocType] = useState('');
    const fileRef = useRef(null);
    const getBackendBase = () => {
      try {
        let base = api?.defaults?.baseURL || '';
        if (base.endsWith('/api')) base = base.slice(0, -4);
        return base || '';
      } catch (_) {
        return '';
      }
    };
    const toPublicUrl = (p) => {
      if (!p) return '';
      if (/^https?:/i.test(p)) return p;
      const base = getBackendBase();
      if (!base) return p; // fallback
      return p.startsWith('/') ? `${base}${p}` : `${base}/${p}`;
    };

    const handleAddFiles = (files) => {
      if (!files || files.length === 0) return;
      const list = Array.from(files);
      setStaged((prev) => [...prev, ...list]);
      setShowMeta(true);
    };

    const removeStagedAt = (idx) => {
      setStaged((prev) => prev.filter((_, i) => i !== idx));
    };

    const uploadStaged = async () => {
      if (staged.length === 0) return;
      setSaving(true);
      try {
        // Upload sequentially to reuse the existing endpoint
        for (const f of staged) {
          const fd = new FormData();
          fd.append('file', f);
          // Attempt to pass optional metadata (backend may ignore if unsupported)
          if (docName) fd.append('name', docName);
          if (docType) fd.append('doc_type', docType);
          const { data: resp } = await api.post('/patient/sante/documents/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
          setSectionData('documents', (prev) => ({ ...(prev || {}), none: false, items: resp?.documents || [] }));
        }
        toast.success('Document(s) importé(s)');
        setStaged([]);
        setShowMeta(false);
        setDocName('');
        setDocType('');
      } catch (e) {
        console.error('Upload staged failed', e);
        toast.error("Échec du téléchargement");
      } finally {
        setSaving(false);
      }
    };

    const canPreviewImage = (name = '', type = '') => {
      const n = String(name);
      const t = String(type);
      // Exclude HEIC/HEIF which most browsers can't render inline
      if (/heic|heif/i.test(n) || /heic|heif/i.test(t)) return false;
      return (
        (t.startsWith('image/')) ||
        /\.(png|jpe?g|gif|webp|bmp|svg|tiff?|ico)$/i.test(n)
      );
    };
    const isPdf = (name = '', type = '') => type === 'application/pdf' || /\.pdf$/i.test(name);

    const docTypes = [
      'compte rendu',
      'resultats analyse',
      'imagerie medicale',
      'ordonence medicaments',
      'ordonance biologie',
      'ordonance imageie',
      'ordonance soin medicaus',
      'piece identite',
      'mituelle',
      'autre',
    ];

    return (
      <div className="space-y-4">
        {/* Upload area */}
        <div className="border-2 border-dashed border-slate-300 rounded-xl p-4 bg-slate-50/60">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center">
                <FaFileUpload className="text-slate-500" />
              </div>
              <div>
                <div className="text-sm font-medium text-slate-900">Importer des documents</div>
                <div className="text-xs text-slate-600">Images (PNG, JPG) ou PDF</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                className="hidden"
                accept="image/*,application/pdf"
                multiple
                onChange={(e) => { handleAddFiles(e.target.files); if (e?.target) e.target.value = ''; }}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                disabled={saving}
              >
                Choisir des fichiers
              </button>
              {staged.length > 0 && !showMeta && (
                <button
                  type="button"
                  onClick={() => setShowMeta(true)}
                  className="px-3 py-2 text-sm bg-slate-900 text-white rounded-lg hover:bg-black disabled:opacity-50"
                  disabled={saving}
                >
                  Continuer
                </button>
              )}
              <button
                type="button"
                onClick={() => toggleNoneGeneric('documents', !sec.none)}
                className="text-sm underline text-slate-700 disabled:opacity-50"
                disabled={saving}
              >
                {sec.none ? 'Annuler: ' : ''}Je n'ai pas de documents
              </button>
            </div>
          </div>

          {/* Staged previews */}
          {staged.length > 0 && (
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {staged.map((f, idx) => (
                <div key={idx} className="border border-slate-200 rounded-lg overflow-hidden bg-white">
                  <div className="h-40 bg-slate-100 flex items-center justify-center">
                    {canPreviewImage(f.name, f.type) ? (
                      <img src={URL.createObjectURL(f)} alt={f.name} className="w-full h-40 object-contain" />
                    ) : isPdf(f.name, f.type) ? (
                      <div className="text-xs text-slate-600">Prévisualisation PDF</div>
                    ) : (
                      <div className="text-xs text-slate-600">Aperçu non disponible</div>
                    )}
                  </div>
                  <div className="p-3">
                    <div className="text-xs text-slate-700 truncate mb-2">{f.name}</div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        className="text-xs px-2 py-1 rounded border border-slate-200 hover:bg-slate-50"
                        disabled={saving}
                      >
                        Ajouter une page
                      </button>
                      <button
                        type="button"
                        onClick={() => removeStagedAt(idx)}
                        className="text-xs px-2 py-1 rounded border border-slate-200 hover:bg-slate-50 text-red-600"
                        disabled={saving}
                      >
                        Supprimer cette page
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}


          {staged.length > 0 && !showMeta && (
            <div className="mt-3 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setShowMeta(true)}
                className="px-3 py-2 text-sm bg-slate-900 text-white rounded-lg hover:bg-black disabled:opacity-50"
                disabled={saving}
              >
                Continuer
              </button>
            </div>
          )}

          {staged.length > 0 && showMeta && (
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-1">
                <label className="text-xs text-slate-600">Nom du document</label>
                <input
                  type="text"
                  value={docName}
                  onChange={(e) => setDocName(e.target.value)}
                  placeholder="Ex: Compte rendu consultation"
                  className="mt-1 w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-1">
                <label className="text-xs text-slate-600">Type de document</label>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="mt-1 w-full border border-slate-300 rounded-md px-3 py-2 text-sm bg-white"
                >
                  <option value="">Sélectionner un type</option>
                  {docTypes.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-1 flex items-end gap-2">
                <button
                  type="button"
                  onClick={() => { setShowMeta(false); }}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-md hover:bg-slate-50"
                  disabled={saving}
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={uploadStaged}
                  className="px-3 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                  disabled={saving}
                >
                  Enregistrer
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Existing documents */}
        <div className="rounded-lg border border-slate-200">
          {(sec.items || []).length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3">
              {(sec.items || []).map((doc) => (
                <div key={doc.id} className="border border-slate-200 rounded-lg overflow-hidden bg-white">
                  <div className="h-40 bg-slate-100 flex items-center justify-center">
                    {canPreviewImage(doc.name || doc.path) ? (
                      <img src={toPublicUrl(doc.path)} alt={doc.name || 'document'} className="w-full h-40 object-contain" />
                    ) : isPdf(doc.name || doc.path) ? (
                      <div className="text-xs text-slate-600">Document PDF</div>
                    ) : (
                      <div className="text-xs text-slate-600">Aperçu non disponible</div>
                    )}
                  </div>
                  <div className="p-3">
                    <div className="text-xs text-slate-700 truncate mb-2">
                      <a href={toPublicUrl(doc.path)} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">
                        {doc.name || 'Ouvrir le document'}
                      </a>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        className="text-xs px-2 py-1 rounded border border-slate-200 hover:bg-slate-50"
                        disabled={saving}
                      >
                        Ajouter une page
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteDocument(doc.id)}
                        className="text-xs px-2 py-1 rounded border border-slate-200 hover:bg-slate-50 text-red-600"
                        disabled={saving}
                      >
                        Supprimer cette page
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="px-3 py-4 text-sm text-slate-500">Aucun document</div>
          )}
        </div>
      </div>
    );
  };

  const MedicalInfoSection = () => {
    const toggleSelect = (type, value) => {
      setMedical((prev) => {
        const current = type === 'allergies' ? prev.allergies : prev.chronic;
        let next = [...current];
        if (value === 'Aucune') {
          if (next.length === 1 && next[0] === 'Aucune') {
            next = [];
          } else {
            next = ['Aucune'];
          }
        } else {
          next = next.filter((v) => v !== 'Aucune');
          const idx = next.indexOf(value);
          if (idx === -1) next.push(value); else next.splice(idx, 1);
          if (next.length === 0) next = ['Aucune'];
        }
        return type === 'allergies' ? { ...prev, allergies: next } : { ...prev, chronic: next };
      });
    };

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Allergies */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <AlertCircle className="w-4 h-4 text-red-500" />
              <div className="text-xs font-semibold text-slate-800">Allergies</div>
            </div>
            <div className="flex flex-wrap gap-3">
              {allergiesOptions.map((opt) => {
                const selected = (medical.allergies || []).includes(opt);
                const isNone = opt === 'Aucune';
                return (
                  <motion.button
                    key={opt}
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    aria-pressed={selected}
                    onClick={() => toggleSelect('allergies', opt)}
                    className={`px-4 py-2 rounded-full text-xs border transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-offset-0 ${
                      selected
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    } ${isNone ? 'ring-0' : ''}`}
                  >
                    {opt}
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Maladies chroniques */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <HeartPulse className="w-4 h-4 text-orange-500" />
              <div className="text-xs font-semibold text-slate-800">Maladies chroniques</div>
            </div>
            <div className="flex flex-wrap gap-3">
              {chronicDiseasesOptions.map((opt) => {
                const selected = (medical.chronic || []).includes(opt);
                const isNone = opt === 'Aucune';
                return (
                  <motion.button
                    key={opt}
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    aria-pressed={selected}
                    onClick={() => toggleSelect('chronic', opt)}
                    className={`px-4 py-2 rounded-full text-xs border transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-offset-0 ${
                      selected
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    } ${isNone ? 'ring-0' : ''}`}
                  >
                    {opt}
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3">
          <button
            type="button"
            onClick={saveMedicalInfo}
            disabled={medicalSaving}
            className="px-3 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
          >
            {medicalSaving ? 'Enregistrement...' : 'Enregistrer'}
          </button>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="py-6 text-center text-sm text-slate-500">Chargement de la section Santé...</div>
    );
  }

  return (
    <div className="mt-6">
      <div className="bg-slate-50 text-slate-800 p-6 mb-6 rounded-xl">
        <div className="flex items-start justify-between">
          <div className="flex-1 pr-6">
            <h2 className="text-base font-semibold text-slate-900 mb-2">Votre santé et vos données sont notre priorité</h2>
            <p className="text-slate-700 text-sm leading-relaxed">Nous nous engageons à protéger vos informations personnelles avec les plus hauts standards de sécurité et de confidentialité.</p>
          </div>
          <div className="flex-shrink-0">
            <Shield className="w-10 h-10 text-slate-500" strokeWidth={1.5} />
          </div>
        </div>
      </div>

      <h3 className="text-sm font-semibold text-gray-800 mb-3">Mon dossier santé</h3>

      {GROUPS.map((group) => (
        <div key={group.title} className="mb-6">
          <div className="text-xs uppercase tracking-wide text-slate-500 mb-2 pl-1">{group.title}</div>
          <div className="space-y-3">
            {group.keys.map((key) => {
              // Special section: medical_info
              if (key === 'medical_info') {
                const count = (medical.allergies || []).filter((v) => v !== 'Aucune').length + (medical.chronic || []).filter((v) => v !== 'Aucune').length;
                const open = openKey === key;
                return (
                  <div key={key}>
                    <SectionHeader
                      label={`Informations médicales`}
                      count={count}
                      open={open}
                      onToggle={() => setOpenKey(open ? '' : key)}
                      none={false}
                      iconKey={'medical_info'}
                    />
                    <AnimatePresence initial={false}>
                      {open && (
                        <motion.div
                          key={`${key}-content`}
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="px-1 pt-2 pb-1 overflow-hidden"
                        >
                          <div className="p-4 border rounded-xl bg-white shadow-sm">
                            <MedicalInfoSection />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              }

              const sec = SECTIONS.find((s) => s.key === key);
              const items = sectionData(key).items || [];
              const open = openKey === key;
              const none = sectionData(key).none || false;
              return (
                <div key={key}>
                  <SectionHeader
                    label={`${sec.label}`}
                    count={items.length}
                    open={open}
                    onToggle={() => setOpenKey(open ? '' : key)}
                    none={none}
                    iconKey={key}
                  />
                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div
                        key={`${key}-content`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="px-1 pt-2 pb-1 overflow-hidden"
                      >
                        {key === 'vaccins' && (
                          <div className="p-4 border rounded-xl bg-white shadow-sm">
                            <VaccinsSection />
                          </div>
                        )}
                        {key === 'documents' && (
                          <div className="p-4 border rounded-xl bg-white shadow-sm">
                            <DocumentsSection />
                          </div>
                        )}
                        {key === 'mesures' && (
                          <div className="p-4 border rounded-xl bg-white shadow-sm">
                            <MesuresSection />
                          </div>
                        )}
                        {key === 'antecedents_medicaux' && (
                          <div className="p-4 border rounded-xl bg-white shadow-sm">
                            <SimpleListSection
                              sectionKey="antecedents_medicaux"
                              placeholder="Ex: Asthme, Diabète"
                              suggestions={["Diabète", "Hypertension", "Asthme"]}
                              items={sectionData('antecedents_medicaux').items}
                              none={sectionData('antecedents_medicaux').none}
                              onReplaceItems={replaceSectionItems}
                              onToggleNone={toggleNoneGeneric}
                              saving={saving}
                            />
                          </div>
                        )}
                        {key === 'traitements_reguliers' && (
                          <div className="p-4 border rounded-xl bg-white shadow-sm">
                            <SimpleListSection
                              sectionKey="traitements_reguliers"
                              placeholder="Ex: Metformine 500mg"
                              suggestions={["Metformine", "Atorvastatine", "Amlodipine"]}
                              items={sectionData('traitements_reguliers').items}
                              none={sectionData('traitements_reguliers').none}
                              onReplaceItems={replaceSectionItems}
                              onToggleNone={toggleNoneGeneric}
                              saving={saving}
                            />
                          </div>
                        )}
                        {key === 'antecedents_familiaux' && (
                          <div className="p-4 border rounded-xl bg-white shadow-sm">
                            <SimpleListSection
                              sectionKey="antecedents_familiaux"
                              placeholder="Ex: Diabète (mère)"
                              suggestions={["Diabète (parent)", "Hypertension (parent)"]}
                              items={sectionData('antecedents_familiaux').items}
                              none={sectionData('antecedents_familiaux').none}
                              onReplaceItems={replaceSectionItems}
                              onToggleNone={toggleNoneGeneric}
                              saving={saving}
                            />
                          </div>
                        )}
                        {key === 'operations_chirurgicales' && (
                          <div className="p-4 border rounded-xl bg-white shadow-sm">
                            <SimpleListSection
                              sectionKey="operations_chirurgicales"
                              placeholder="Ex: Appendicectomie 2019"
                              suggestions={["Appendicectomie", "Césarienne", "Cholécystectomie"]}
                              items={sectionData('operations_chirurgicales').items}
                              none={sectionData('operations_chirurgicales').none}
                              onReplaceItems={replaceSectionItems}
                              onToggleNone={toggleNoneGeneric}
                              saving={saving}
                            />
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
