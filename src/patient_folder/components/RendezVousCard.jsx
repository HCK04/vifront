import React, { useState } from "react";
import { FaCalendarAlt, FaUserMd, FaMapMarkerAlt, FaStar } from "react-icons/fa";

export default function RendezVousCard({ doctor }) {
  const [showForm, setShowForm] = useState(false);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  // Helper for doctor image
  const imageUrl =
    doctor?.profile?.profile_image ||
    doctor?.image ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(
      doctor?.name || "Medecin"
    )}&background=0D8ABC&color=fff`;

  const specialty =
    doctor?.specialties?.length
      ? doctor.specialties.join(" • ")
      : doctor?.specialty || "Médecine générale";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    // Simulate API call
    setTimeout(() => {
      setSubmitting(false);
      setSuccess(true);
      setShowForm(false);
      setDate("");
      setTime("");
      setReason("");
    }, 1200);
  };

  return (
    <div className="w-full max-w-xs bg-white rounded-xl shadow border border-gray-100 p-4 flex flex-col items-center transition-all duration-200 hover:scale-105 hover:shadow-lg">
      <div className="w-16 h-16 rounded-full overflow-hidden mb-2 mx-auto bg-gray-100 flex items-center justify-center relative">
        {doctor?.profile?.profile_image || doctor?.image ? (
          <img
            className="w-full h-full object-cover rounded-full"
            src={imageUrl}
            alt={doctor?.name}
          />
        ) : (
          <div className="w-full h-full rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-xl font-semibold">
            {doctor?.name?.charAt(0).toUpperCase() || "D"}
          </div>
        )}
      </div>
      <h3 className="text-center text-gray-900 font-semibold text-xs mb-0.5 truncate w-full">
        {doctor?.name || "Médecin inconnu"}
      </h3>
      <p className="text-center text-[11px] text-gray-500 mb-1 truncate w-full flex items-center justify-center gap-1">
        <FaUserMd className="text-blue-500 mr-1" />
        {specialty}
      </p>
      <div className="flex items-center justify-center mb-1">
        <FaStar className="text-yellow-400 mr-1 h-3 w-3" />
        <span className="text-xs font-medium text-gray-700">
          {doctor?.rating || "4.5"}
        </span>
      </div>
      <p className="text-center text-[10px] text-gray-400 mb-2 truncate w-full flex items-center justify-center gap-1">
        <FaMapMarkerAlt className="text-red-400 mr-1" />
        {doctor?.location || "Adresse non spécifiée"}
      </p>
      <button
        onClick={() => setShowForm(true)}
        className="px-3 py-1 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs rounded-lg hover:shadow-lg transition-all transform hover:-translate-y-0.5"
        style={{ minWidth: 90 }}
      >
        Prendre RDV
      </button>

      {/* Smooth modal form */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-sm bg-white rounded-2xl shadow-lg p-6 relative">
            <button
              onClick={() => setShowForm(false)}
              className="absolute top-2 right-2 text-gray-400 hover:text-gray-700 text-xl"
              aria-label="Fermer"
            >
              &times;
            </button>
            <h3 className="text-lg font-semibold flex items-center mb-4">
              <FaCalendarAlt className="text-blue-600 mr-2" />
              Prendre rendez-vous
            </h3>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-sm text-gray-600 mb-1">
                  Spécialité
                </label>
                <div className="text-sm px-3 py-2 rounded bg-gray-50 border">
                  {specialty}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-gray-600 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">
                    Heure
                  </label>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">
                  Motif
                </label>
                <input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="Ex: Consultation"
                  required
                />
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 rounded-lg border text-sm"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 text-sm transition ${
                    submitting ? "opacity-50 cursor-not-allowed" : ""
                  }`}
                >
                  {submitting ? "Envoi..." : "Confirmer"}
                </button>
              </div>
            </form>
            {success && (
              <div className="mt-4 text-green-600 text-sm text-center">
                Rendez-vous enregistré !
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// Add this animation to your global CSS (index.css or flowstyles.css):
/*
@keyframes fade-in {
  from { opacity: 0; transform: scale(0.98);}
  to { opacity: 1; transform: scale(1);}
}
.animate-fade-in {
  animation: fade-in 0.3s cubic-bezier(.4,0,.2,1);
}
*/