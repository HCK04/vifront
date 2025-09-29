import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaEnvelope, FaPhone, FaUser, FaSpinner } from 'react-icons/fa';
import { toast } from 'react-toastify';
import api from '../api';
import SantePanel from './components/SantePanel';

function resolveImageUrl(path) {
  if (!path) return '';
  let raw = String(path).replace(/\\/g, '/').trim();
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

export default function PatientProfile() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/user/profile');
        setUser(data);
      } catch (e) {
        console.error('Failed to load profile', e);
        toast.error('Impossible de charger le profil');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <FaSpinner className="animate-spin text-blue-600 w-8 h-8" />
      </div>
    );
  }

  const profile = user?.profile || {};
  const avatarUrl = resolveImageUrl(profile?.profile_image || '');

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto p-4">
        <button
          onClick={() => navigate(-1)}
          className="mb-4 flex items-center text-gray-600 hover:text-blue-600 transition-colors"
        >
          <FaArrowLeft className="mr-2" />
          Retour
        </button>

        <div className="bg-white rounded-xl shadow-sm p-6">
          {/* Header */}
          <div className="flex items-center gap-6 mb-6 pb-6 border-b">
            <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center overflow-hidden border-2 border-gray-200">
              {avatarUrl ? (
                <img src={avatarUrl} alt={user?.name || 'Profil'} className="w-full h-full object-cover rounded-full" />
              ) : (
                <span className="text-xl font-bold text-gray-400">
                  {(user?.name || 'U').charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-semibold text-gray-800">{user?.name || 'Nom non renseigné'}</h2>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-sm mt-2">
                <div className="flex items-center text-gray-600">
                  <FaEnvelope className="mr-2 text-blue-500 text-xs" />
                  <span className="truncate">{user?.email || 'Email non renseigné'}</span>
                </div>
                {user?.phone && (
                  <div className="flex items-center text-gray-600">
                    <FaPhone className="mr-2 text-green-500 text-xs" />
                    {user.phone}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Santé Section */}
          <SantePanel />
        </div>
      </div>
    </div>
  );
}
