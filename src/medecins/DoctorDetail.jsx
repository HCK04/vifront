import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api";

import {
  FaStar,
  FaMapMarkerAlt,
  FaCalendarAlt,
  FaPhone,
  FaStethoscope,
  FaArrowLeft,
  FaClinicMedical,
  FaEnvelope,
} from "react-icons/fa";

function resolveImageUrl(path) {
  if (!path) return "";
  // Allow absolute and local preview URLs
  if (/^(https?:|blob:|data:)/i.test(String(path))) return String(path);
  const baseFromEnv = (process.env.REACT_APP_API_URL || "").replace(/\/api\/?$/, "");
  const origin = baseFromEnv || `${window.location.protocol}//${window.location.hostname}:8000`;
  let p = (typeof path === 'string' ? path : String(path)).replace(/\\/g, '/');
  p = p.startsWith('/') ? p : `/${p}`;
  // Map Laravel public disk segments to /storage
  if (/^\/public\//i.test(p)) {
    p = `/storage/${p.replace(/^\/public\//i, '')}`;
  }
  if (/^\/storage\/public\//i.test(p)) {
    p = `/storage/${p.replace(/^\/storage\/public\//i, '')}`;
  }
  // If path points to known storage subfolders but lacks '/storage', prefix it
  if (!p.startsWith('/storage/')) {
    const needsStoragePrefix = /^\/(imgs|images|uploads|upload|profiles|etablissements|clinic|clinique|clinics|parapharmacie|parapharmacies|parapharmacie_profiles|pharmacie|pharmacies|pharmacy|pharmacie_profiles|labo|labo_analyse|laboratoire|radiologie|centre_radiologie|etablissement_images|gallery)\//i.test(p);
    if (needsStoragePrefix) {
      p = `/storage${p}`;
    }
  }
  return `${origin}${p}`;
}

const DoctorDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setNotFound(false);
      try {
        const res = await api.get(`/medecins/${id}`);
        setDoctor(res.data);
      } catch (err) {
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-b from-blue-50 to-white">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-t-blue-600 border-blue-200 rounded-full animate-spin mx-auto mb-6"></div>
          <h3 className="text-xl font-semibold text-gray-700 mb-2">Chargement du profil...</h3>
        </div>
      </div>
    );
  }

  if (notFound || !doctor) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-b from-blue-50 to-white">
        <div className="text-center max-w-md p-8 bg-white rounded-2xl shadow-xl">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-100 text-red-600 mb-6">
            <FaClinicMedical className="h-8 w-8" />
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-3">Médecin introuvable</h2>
          <p className="text-gray-600 mb-6">Ce profil n'existe pas ou a été supprimé.</p>
          <button
            onClick={() => navigate(-1)}
            className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors shadow-md hover:shadow-lg"
          >
            <FaArrowLeft className="inline mr-2" />
            Retour
          </button>
        </div>
      </div>
    );
  }

  // Format specialties
  const specialties =
    doctor.specialties && Array.isArray(doctor.specialties)
      ? doctor.specialties.join(" • ")
      : doctor.specialty || "Médecine générale";

  const imageUrl = resolveImageUrl(
    doctor?.profile?.profile_image || doctor?.image || ""
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-100 via-white to-indigo-100 flex items-center justify-center py-12 px-4">
      <div className="max-w-xl w-full bg-white rounded-2xl shadow-2xl border border-blue-100 p-8">
        <button
          onClick={() => navigate(-1)}
          className="mb-4 text-blue-600 hover:text-blue-800 flex items-center font-medium"
        >
          <FaArrowLeft className="mr-2" /> Retour
        </button>
        <div className="flex flex-col items-center">
          <div className="relative">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={doctor.name}
                className="w-32 h-32 rounded-full object-cover border-4 border-blue-200 shadow-lg"
              />
            ) : (
              <div className="w-32 h-32 rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 flex items-center justify-center text-white text-5xl font-bold shadow">
                {doctor.name ? doctor.name.charAt(0).toUpperCase() : "?"}
              </div>
            )}
            <span className="absolute bottom-2 right-2 bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-sm font-semibold shadow flex items-center">
              <FaStar className="mr-1" /> {doctor.rating || "4.5"}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-blue-700 mt-4">{doctor.name}</h1>
          <div className="mt-2 text-gray-700 flex items-center gap-2">
            <FaStethoscope className="text-blue-600" />
            <span>{specialties}</span>
          </div>
          <div className="mt-2 text-gray-600 flex items-center gap-2">
            <FaMapMarkerAlt className="text-red-500" />
            <span>{doctor.location || "Adresse non spécifiée"}</span>
          </div>
          <div className="mt-2 text-gray-600 flex items-center gap-2">
            <FaPhone className="text-green-500" />
            <span>{doctor.phone || "Téléphone non spécifié"}</span>
          </div>
          <div className="mt-2 text-gray-600 flex items-center gap-2">
            <FaEnvelope className="text-indigo-500" />
            <span>{doctor.email || "Email non spécifié"}</span>
          </div>
          <div className="mt-4 flex gap-4">
            <button
              className="px-5 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-semibold shadow hover:bg-blue-700 transition-all flex items-center"
              onClick={() => {
                // Store booking data securely in sessionStorage
                sessionStorage.setItem('bookingData', JSON.stringify({
                  doctorId: doctor.id,
                  timestamp: Date.now()
                }));
                navigate('/rendezvous');
              }}
            >
              <FaCalendarAlt className="mr-2" />
              Prendre rendez-vous
            </button>
            <button
              className="px-5 py-2 bg-blue-50 text-blue-700 rounded-xl font-semibold shadow hover:bg-blue-100 transition-all flex items-center"
              onClick={() => window.open(`tel:${doctor.phone}`, "_self")}
            >
              <FaPhone className="mr-2" />
              Appeler
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorDetail;