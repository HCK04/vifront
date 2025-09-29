import React, { useEffect, useMemo, useState } from 'react';
import api from '../api';
import { createSlug } from '../utils/slugUtils';

// Robust resolver copied from DoctorProfileDoctolib (kept in sync)
const resolveImageUrl = (path) => {
  if (!path) return '';
  let p = typeof path === 'string' ? path : String(path);
  p = p.trim().replace(/\\/g, '/');
  if (!p) return '';
  // Absolute URL or protocol-relative
  if (/^(https?:)?\/\//i.test(p)) return p.startsWith('//') ? `${window.location.protocol}${p}` : p;
  const baseURL = (api?.defaults?.baseURL || '').replace(/\/api\/?$/, '');
  const origin = baseURL || `${window.location.protocol}//${window.location.hostname}:8000`;
  if (!p.startsWith('/')) p = `/${p}`;
  // Map Laravel public disk segments to /storage
  if (/^\/public\//i.test(p)) {
    p = p.replace(/^\/public\//i, '/storage/');
  }
  if (/^\/storage\/public\//i.test(p)) {
    p = p.replace(/^\/storage\/public\//i, '/storage/');
  }
  // If path already mentions /storage anywhere, trust it as is
  if (/\/storage\//i.test(p)) {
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
    const cands = [val.url, val.path, val.src, val.image, val.file, val[0]];
    for (const c of cands) {
      const s = asStringPath(c);
      if (s) return s;
    }
    try { const str = String(val); if (str && str !== '[object Object]') return str; } catch (_) {}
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
  if (typeof val === 'object') {
    const cands = [val.url, val.path, val.src, val.image, val.file];
    return cands.filter(Boolean);
  }
  return [];
};

const pickProfileImage = (data) => {
  if (!data) return '';
  const candidates = [
    data?.profile_image,
    data?.etablissement_image,
    data?.clinic_image,
    data?.logo,
    data?.avatar,
    data?.photo,
    data?.carte_professionnelle,
    ...parseArrayish(data?.imgs),
    ...parseArrayish(data?.gallery),
    // Nested common containers
    data?.profile?.profile_image,
    data?.profile?.etablissement_image,
    ...parseArrayish(data?.profile?.imgs),
    ...parseArrayish(data?.profile?.gallery),
    // Aggregated container (public search)
    data?.profile_data?.profile_image,
    data?.profile_data?.etablissement_image,
    ...parseArrayish(data?.profile_data?.imgs),
    ...parseArrayish(data?.profile_data?.gallery),
  ]
    .map(asStringPath)
    .map((x) => (typeof x === 'string' ? x.trim() : ''))
    .filter(Boolean);
  return candidates.length ? resolveImageUrl(candidates[0]) : '';
};

const collectImages = (obj) => {
  const collect = (val) => parseArrayish(val).map(asStringPath).filter(Boolean);
  let imgs = [];
  imgs = imgs
    // top-level
    .concat(collect(obj?.imgs))
    .concat(collect(obj?.gallery))
    .concat(collect(obj?.etablissement_image))
    .concat(collect(obj?.profile_image))
    .concat(collect(obj?.carte_professionnelle))
    // nested profile
    .concat(collect(obj?.profile?.imgs))
    .concat(collect(obj?.profile?.gallery))
    .concat(collect(obj?.profile?.etablissement_image))
    .concat(collect(obj?.profile?.profile_image))
    .concat(collect(obj?.profile?.carte_professionnelle))
    // nested professional profiles
    .concat(collect(obj?.medecinProfile?.imgs))
    .concat(collect(obj?.kineProfile?.imgs))
    .concat(collect(obj?.orthophonisteProfile?.imgs))
    .concat(collect(obj?.psychologueProfile?.imgs))
    .concat(collect(obj?.medecinProfile?.gallery))
    .concat(collect(obj?.kineProfile?.gallery))
    .concat(collect(obj?.orthophonisteProfile?.gallery))
    .concat(collect(obj?.psychologueProfile?.gallery))
    // aggregated container
    .concat(collect(obj?.profile_data?.imgs))
    .concat(collect(obj?.profile_data?.gallery))
    .concat(collect(obj?.profile_data?.etablissement_image))
    .concat(collect(obj?.profile_data?.profile_image))
    .filter(Boolean);
  return Array.from(new Set(imgs)).map(resolveImageUrl);
};

const loadImage = (src, timeoutMs = 10000) => new Promise((resolve) => {
  if (!src) return resolve({ ok: false, src });
  const img = new Image();
  let done = false;
  const cleanup = () => { img.onload = null; img.onerror = null; };
  const timer = setTimeout(() => { if (!done) { done = true; cleanup(); resolve({ ok: false, src, timeout: true }); } }, timeoutMs);
  img.onload = () => { if (!done) { done = true; clearTimeout(timer); cleanup(); resolve({ ok: true, src }); } };
  img.onerror = () => { if (!done) { done = true; clearTimeout(timer); cleanup(); resolve({ ok: false, src }); } };
  img.referrerPolicy = 'no-referrer';
  img.decoding = 'async';
  img.loading = 'eager';
  img.src = src;
});

const nameFrom = (o) => (
  o?.nom_clinique || o?.nom_pharmacie || o?.nom_parapharmacie || o?.org_name || o?.name || 'Profil'
);

const typeParamFor = (o) => {
  const t = (o?.type || o?.role_name || '').toLowerCase();
  if (o?.nom_pharmacie || t === 'pharmacie') return 'pharmacie';
  if (o?.nom_parapharmacie || t === 'parapharmacie') return 'parapharmacie';
  return 'medecin';
};

export default function ProfileImageTest() {
  const [items, setItems] = useState([]);
  const [testing, setTesting] = useState(false);
  const [results, setResults] = useState({});
  const [summary, setSummary] = useState({ total: 0, pfpPass: 0, galleryAnyPass: 0 });

  useEffect(() => {
    const loadAll = async () => {
      try {
        const endpoints = [
          '/medecins',
          '/organizations',
          '/pharmacies',
          '/parapharmacies',
        ];
        const dataBatches = await Promise.allSettled(endpoints.map((u) => api.get(u)));
        const aggregate = [];
        dataBatches.forEach((res, idx) => {
          if (res.status === 'fulfilled') {
            const payload = res.value?.data?.data ?? res.value?.data;
            const arr = Array.isArray(payload) ? payload : (Array.isArray(payload?.items) ? payload.items : []);
            const source = endpoints[idx];
            arr.forEach((obj) => aggregate.push({ source, obj }));
          }
        });
        // Deduplicate by id + name
        const dedupMap = new Map();
        for (const { source, obj } of aggregate) {
          const id = obj?.id ?? obj?.user_id ?? Math.random();
          const name = nameFrom(obj);
          const key = `${id}::${name}`;
          if (!dedupMap.has(key)) dedupMap.set(key, { id, name, source, raw: obj });
        }
        const list = Array.from(dedupMap.values());
        setItems(list);
      } catch (e) {
        // eslint-disable-next-line no-console
        console.error('Failed loading profiles for image test', e);
        setItems([]);
      }
    };
    loadAll();
  }, []);

  const runTests = async () => {
    setTesting(true);
    try {
      const newResults = {};
      let pfpPass = 0, galleryAnyPass = 0;
      // Limit concurrent image loads to avoid flooding the browser
      const concurrency = 6;
      let i = 0;
      const queue = [];
      const runOne = async (item) => {
        const pfp = pickProfileImage(item.raw);
        const pfpRes = await loadImage(pfp);
        const gallery = collectImages(item.raw).slice(0, 6);
        const galleryRes = await Promise.all(gallery.map((g) => loadImage(g)));
        const anyGalleryOk = galleryRes.some((r) => r.ok);
        newResults[item.id] = {
          pfpSrc: pfp,
          pfpOk: !!pfp && pfpRes.ok,
          galleryCount: gallery.length,
          galleryOkCount: galleryRes.filter((r) => r.ok).length,
          galleryAnyOk: anyGalleryOk,
          profileLink: (() => {
            const nm = nameFrom(item.raw);
            const slug = createSlug(nm);
            const tp = typeParamFor(item.raw);
            const id = item.id;
            return `/recherche/profil/${slug}?id=${encodeURIComponent(String(id))}&type=${encodeURIComponent(tp)}`;
          })(),
        };
        if (newResults[item.id].pfpOk) pfpPass += 1;
        if (newResults[item.id].galleryAnyOk) galleryAnyPass += 1;
      };
      while (i < items.length || queue.length) {
        while (i < items.length && queue.length < concurrency) {
          const p = runOne(items[i++]).finally(() => {
            const idx = queue.indexOf(p);
            if (idx !== -1) queue.splice(idx, 1);
          });
          queue.push(p);
        }
        if (queue.length) await Promise.race(queue);
      }
      setResults(newResults);
      setSummary({ total: items.length, pfpPass, galleryAnyPass });
    } finally {
      setTesting(false);
    }
  };

  const rows = useMemo(() => items.map((item) => {
    const r = results[item.id] || {};
    const nm = item.name;
    return (
      <tr key={item.id} className="border-b last:border-0">
        <td className="p-2 text-sm text-gray-800">{nm}</td>
        <td className="p-2 text-sm">
          {r.pfpSrc ? (
            <a href={r.pfpSrc} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline break-all">image</a>
          ) : (
            <span className="text-gray-400">(none)</span>
          )}
        </td>
        <td className="p-2 text-sm">
          {r.pfpSrc ? (
            r.pfpOk ? <span className="text-green-700 font-semibold">PASS</span> : <span className="text-red-700 font-semibold">FAIL</span>
          ) : <span className="text-gray-500">N/A</span>}
        </td>
        <td className="p-2 text-sm">
          {typeof r.galleryCount === 'number' ? `${r.galleryOkCount}/${r.galleryCount}` : '-'}
        </td>
        <td className="p-2 text-sm">
          {typeof r.galleryAnyOk === 'boolean' ? (r.galleryAnyOk ? <span className="text-green-700 font-semibold">PASS</span> : <span className="text-red-700 font-semibold">FAIL</span>) : <span className="text-gray-500">N/A</span>}
        </td>
        <td className="p-2 text-sm">
          <a href={r.profileLink || '#'} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">Open profile</a>
        </td>
      </tr>
    );
  }), [items, results]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/20 to-indigo-50/20 p-4">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Profiles Image Test</h1>
        <p className="text-sm text-gray-600 mb-3">This tool checks whether profile pictures (PFP) and cabinet/gallery images resolve correctly for public profiles. Links open the exact profile route used by the site.</p>

        <div className="flex items-center gap-3 mb-4">
          <button
            type="button"
            onClick={runTests}
            disabled={testing || items.length === 0}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
          >
            {testing ? 'Testing…' : 'Run Image Tests'}
          </button>
          <div className="text-sm text-gray-700">
            Total: <span className="font-semibold">{summary.total}</span> ·
            PFP PASS: <span className="font-semibold text-green-700">{summary.pfpPass}</span> ·
            Gallery any PASS: <span className="font-semibold text-green-700">{summary.galleryAnyPass}</span>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow border border-slate-200 overflow-auto">
          <table className="min-w-full">
            <thead className="bg-slate-50 border-b">
              <tr>
                <th className="text-left p-2 text-xs font-semibold text-gray-600">Name</th>
                <th className="text-left p-2 text-xs font-semibold text-gray-600">PFP URL</th>
                <th className="text-left p-2 text-xs font-semibold text-gray-600">PFP Result</th>
                <th className="text-left p-2 text-xs font-semibold text-gray-600">Gallery OK/Total</th>
                <th className="text-left p-2 text-xs font-semibold text-gray-600">Gallery Result</th>
                <th className="text-left p-2 text-xs font-semibold text-gray-600">Profile Link</th>
              </tr>
            </thead>
            <tbody>
              {rows}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
