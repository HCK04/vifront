import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaCalendarAlt, FaMapMarkerAlt, FaMoneyBillWave, FaStethoscope, FaStar } from 'react-icons/fa';
import api from '../api';
import AppointmentBooking from './AppointmentBooking';

const parseSpecialties = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value === 'string') {
    const t = value.trim();
    if (!t) return [];
    try {
      if ((t.startsWith('[') && t.endsWith(']')) || (t.startsWith('{') && t.endsWith('}'))) {
        const json = JSON.parse(t.replace(/'/g, '"'));
        if (Array.isArray(json)) return json.filter(Boolean);
      }
    } catch {}
    return t.split(/[;,|]/).map(s => s.trim()).filter(Boolean);
  }
  return [];
};

const DoctorDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bookingDialog, setBookingDialog] = useState({ isOpen: false });

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        let doctorData = null;
        
        // Try the unified professionals endpoint first
        try {
          const res = await api.get(`/professionals/${id}`);
          doctorData = res.data;
        } catch (professionalError) {
          // Fallback chain for different profile types
          const endpoints = [`/medecins/${id}`, `/organizations/${id}`, `/profiles/${id}`];
          
          for (const endpoint of endpoints) {
            try {
              const res = await api.get(endpoint);
              doctorData = res.data;
              break;
            } catch (error) {
              continue;
            }
          }
        }
        
        setDoctor(doctorData);
      } catch (e) {
        setDoctor(null);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const specialties = useMemo(() => {
    if (!doctor) return [];
    return parseSpecialties(
      doctor?.specialties ??
      doctor?.speciality ??
      doctor?.specialites ??
      doctor?.profile?.specialties ??
      doctor?.specialty
    );
  }, [doctor]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-pulse text-gray-500">Chargement du profil médecin…</div>
      </div>
    );
  }

  if (!doctor) {
    return (
      <div className="max-w-5xl mx-auto p-6">
        <button onClick={() => navigate(-1)} className="mb-4 inline-flex items-center text-blue-600 hover:text-blue-800">
          <FaArrowLeft className="mr-2" /> Retour
        </button>
        <div className="p-8 bg-white rounded-2xl border text-center">Médecin introuvable.</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
      <div className="max-w-5xl w-full mx-auto p-6 space-y-6 flex flex-col items-center">
        <button onClick={() => navigate(-1)} className="inline-flex items-center text-blue-600 hover:text-blue-800 self-start">
          <FaArrowLeft className="mr-2" /> Retour
        </button>

        <div className="bg-white rounded-3xl shadow-xl border p-8 max-w-3xl w-full mx-auto flex flex-col items-center">
          {/* Avatar & Name */}
          <div className="flex flex-col items-center gap-3">
            <div className="w-28 h-28 rounded-full border-2 border-blue-100 flex items-center justify-center shadow-lg mb-2 overflow-hidden">
              {doctor.profile?.profile_image ? (
                <img
                  src={doctor.profile.profile_image}
                  alt={doctor.name}
                  className="w-full h-full object-cover rounded-full"
                />
              ) : (
                (doctor.name || 'D').charAt(0)
              )}
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-1">{doctor.name}</h1>
            <div className="flex items-center gap-2 text-gray-600">
              <FaStethoscope className="text-blue-600" />
              <span>{doctor.specialty || 'Médecine générale'}</span>
              <span className="inline-flex items-center bg-yellow-50 text-yellow-700 px-2 py-0.5 rounded-lg text-xs ml-2 shadow">
                <FaStar className="mr-1" /> {doctor.rating || '4.5'}
              </span>
            </div>
            {/* Hide RDV button for pharmacies and parapharmacies */}
            {!['pharmacie', 'parapharmacie'].includes(doctor?.type || doctor?.role_name) && (
              <button
                onClick={() => setBookingDialog({ isOpen: true })}
                className="mt-4 px-6 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold shadow hover:scale-105 transition-all"
              >
                Prendre RDV
              </button>
            )}
          </div>

          {/* Info Grid */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-5 rounded-2xl bg-gray-50 border text-center shadow-sm">
              <div className="text-sm text-gray-500 mb-1">Adresse</div>
              <div className="text-gray-800 flex items-center justify-center">
                <FaMapMarkerAlt className="text-red-500 mr-2" />
                <span>{doctor.location || 'Non spécifiée'}</span>
              </div>
            </div>
            <div className="p-5 rounded-2xl bg-gray-50 border text-center shadow-sm">
              <div className="text-sm text-gray-500 mb-1">Disponibilité</div>
              <div className={`mt-1 inline-flex items-center px-2 py-1 rounded-full text-xs ${
                doctor.available ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
              }`}>
                <span className={`w-2 h-2 rounded-full mr-2 ${doctor.available ? 'bg-green-500' : 'bg-gray-400'}`} />
                {doctor.available ? 'Disponible' : 'Indisponible'}
              </div>
            </div>
          </div>

          {/* Specialties */}
          {specialties.length > 0 && (
            <div className="mt-8">
              <h3 className="font-semibold text-gray-800 mb-2">Spécialités</h3>
              <div className="flex flex-wrap gap-2 justify-center">
                {specialties.map((s, i) => (
                  <span key={i} className="px-3 py-1 bg-blue-50 text-blue-700 text-xs rounded-full border border-blue-100 shadow-sm flex items-center">
                    <span className="w-2 h-2 rounded-full bg-blue-500 mr-2"></span>
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Bio */}
          {doctor.bio && (
            <div className="mt-8">
              <h3 className="font-semibold text-gray-800 mb-2">Présentation</h3>
              <p className="text-gray-700 leading-relaxed text-center">{doctor.bio}</p>
            </div>
          )}

          {/* Schedule */}
          {Array.isArray(doctor?.schedule) && doctor.schedule.length > 0 && (
            <div className="mt-8 flex flex-col items-center">
              <h3 className="font-semibold text-gray-800 mb-2 flex items-center justify-center">
                <FaCalendarAlt className="mr-2 text-blue-600" /> Horaires
              </h3>
              <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4 justify-center">
                {doctor.schedule.map((slot, idx) => {
                  // Helper to format time in military format (HH:MM)
                  const formatTime = (timeStr) => {
                    if (!timeStr) return "";
                    const [h, m] = timeStr.split(":");
                    const hour = h.padStart(2, "0");
                    const min = (m || "00").padStart(2, "0");
                    return `${hour}:${min}`;
                  };

                  let start, end;
                  if (slot && typeof slot === "object" && slot.start && slot.end) {
                    start = formatTime(slot.start);
                    end = formatTime(slot.end);
                  } else if (
                    typeof slot === "string" &&
                    slot.trim().startsWith("{") &&
                    slot.trim().endsWith("}")
                  ) {
                    try {
                      const parsed = JSON.parse(slot.replace(/'/g, '"'));
                      if (parsed.start && parsed.end) {
                        start = formatTime(parsed.start);
                        end = formatTime(parsed.end);
                      }
                    } catch {}
                  } else if (
                    typeof slot === "string" &&
                    slot.match(/^\d{2}:\d{2}\s*-\s*\d{2}:\d{2}$/)
                  ) {
                    const [s, e] = slot.split("-").map((t) => t.trim());
                    start = formatTime(s);
                    end = formatTime(e);
                  }

                  if (start && end) {
                    return (
                      <div
                        key={idx}
                        className="mx-auto px-5 py-3 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-100 text-base text-blue-900 font-medium shadow flex items-center justify-center gap-2"
                        style={{ justifySelf: "center" }}
                      >
                        <span className="inline-block px-2 py-1 bg-white rounded-md border border-blue-200 shadow-sm">{start}</span>
                        <span className="mx-1 text-blue-400 font-bold">→</span>
                        <span className="inline-block px-2 py-1 bg-white rounded-md border border-blue-200 shadow-sm">{end}</span>
                      </div>
                    );
                  }
                  // Otherwise, show as is
                  return (
                    <div
                      key={idx}
                      className="mx-auto px-5 py-3 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-100 text-base text-blue-900 font-medium shadow flex items-center justify-center"
                      style={{ justifySelf: "center" }}
                    >
                      {slot}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {bookingDialog.isOpen && (
          <AppointmentBooking
            isOpen={bookingDialog.isOpen}
            onClose={() => setBookingDialog({ isOpen: false })}
            doctorName={doctor.name}
            doctorId={doctor.id}
            specialty={doctor.specialty}
          />
        )}
      </div>
    </div>
  );
};

export default DoctorDetail;