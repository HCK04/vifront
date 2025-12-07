import React, { useState } from "react";
import { FaTimes, FaUserMd, FaCalendarAlt, FaClock, FaCheck } from "react-icons/fa";
import api from "../../api";

const DoctorAppointmentModal = ({ doctor, onClose, onSuccess }) => {
  const [appointmentData, setAppointmentData] = useState({
    date: '',
    time: '',
    reason: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setAppointmentData(prev => ({
      ...prev,
      [name]: value
    }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!appointmentData.date || !appointmentData.time || !appointmentData.reason) {
      setError('Veuillez remplir tous les champs obligatoires');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const response = await api.post('/appointments', {
        target_user_id: doctor.id,
        target_role: 'doctor',
        date_time: `${appointmentData.date} ${appointmentData.time}`,
        reason: appointmentData.reason,
        status: 'confirmed'
      });

      if (response.data.success) {
        onSuccess && onSuccess();
        onClose();
      } else {
        setError(response.data.message || 'Erreur lors de la réservation');
      }
    } catch (err) {
      console.error('Error booking appointment:', err);
      setError(err.response?.data?.message || 'Erreur lors de la réservation du rendez-vous');
    } finally {
      setSubmitting(false);
    }
  };

  // Generate time slots based on doctor's availability
  const generateTimeSlots = () => {
    const slots = [];

    if (!doctor) {
      console.warn('No doctor information found');
      return slots;
    }

    let startTime, endTime;

    // Check if horaires exists and parse it
    if (doctor.horaires) {
      // Check if horaires is JSON format
      if (typeof doctor.horaires === 'string' && doctor.horaires.startsWith('{')) {
        try {
          const horairesParsed = JSON.parse(doctor.horaires);
          startTime = horairesParsed.start;
          endTime = horairesParsed.end;
        } catch (e) {
          console.error('Error parsing JSON horaires:', e);
        }
      } else if (typeof doctor.horaires === 'string') {
        // Parse doctor's horaires (format: "08:00-17:00")
        const horaires = doctor.horaires.split('-');
        if (horaires.length === 2) {
          startTime = horaires[0].trim();
          endTime = horaires[1].trim();
        }
      }
    }

    // Fallback to start_time and end_time fields if horaires parsing failed
    if (!startTime || !endTime) {
      if (doctor.start_time && doctor.end_time) {
        startTime = doctor.start_time;
        endTime = doctor.end_time;
      }
    }

    // If still no times found, provide default business hours
    if (!startTime || !endTime) {
      console.warn('No valid horaires found for doctor:', doctor.name, 'using default hours');
      // Provide reasonable default business hours
      startTime = '09:00';
      endTime = '17:00';
    }

    // Parse time components
    const startTimeParts = startTime.split(':');
    const endTimeParts = endTime.split(':');

    if (startTimeParts.length !== 2 || endTimeParts.length !== 2) {
      console.warn('Invalid time format');
      return slots;
    }

    const startHour = parseInt(startTimeParts[0]);
    const startMin = parseInt(startTimeParts[1]) || 0;
    const endHour = parseInt(endTimeParts[0]);
    const endMin = parseInt(endTimeParts[1]) || 0;

    // Validate parsed values
    if (isNaN(startHour) || isNaN(startMin) || isNaN(endHour) || isNaN(endMin)) {
      console.warn('Invalid time values');
      return slots;
    }

    let currentHour = startHour;
    let currentMin = startMin;

    // Generate hourly slots - include the end hour if minutes are 00
    while (currentHour < endHour || (currentHour === endHour && currentMin <= endMin)) {
      const timeString = `${currentHour.toString().padStart(2, '0')}:${currentMin.toString().padStart(2, '0')}`;

      // Add all slots (both available and booked) - assuming bookedSlots is available in this context
      slots.push({
        time: timeString,
        isBooked: false // This would need to be updated if modal also needs booked slot checking
      });

      // Increment by 1 hour
      currentHour += 1;

      // Handle overflow to next day for late night schedules
      if (currentHour >= 24) {
        currentHour = 0; // Reset to midnight and continue
      }

      // Prevent infinite loop - max 24 slots
      if (slots.length >= 24) {
        break;
      }
    }

    console.log('Generated time slots for', doctor.name, ':', slots);
    return slots;
  };

  const timeSlots = generateTimeSlots();

  // Get minimum date (today)
  const today = new Date().toISOString().split('T')[0];

  // Get current time for disabling past slots
  const now = new Date();
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();

  // Check if a time slot is in the past for today
  const isTimeSlotDisabled = (timeSlot) => {
    if (appointmentData.date !== today) return false; // Only disable for today

    const [slotHour, slotMinute] = timeSlot.split(':').map(Number);
    const slotTotalMinutes = slotHour * 60 + slotMinute;
    const currentTotalMinutes = currentHour * 60 + currentMinute;

    return slotTotalMinutes <= currentTotalMinutes;
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
              <FaUserMd className="text-blue-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Prendre RDV</h2>
              <p className="text-sm text-gray-600">{doctor.name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <FaTimes className="text-gray-400" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          {/* Doctor Info */}
          <div className="bg-blue-50 rounded-lg p-4">
            <h3 className="font-medium text-gray-900">{doctor.name}</h3>
            <p className="text-sm text-blue-600">{doctor.specialty}</p>
          </div>

          {/* Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <FaCalendarAlt className="inline mr-2" />
              Date du rendez-vous *
            </label>
            <input
              type="date"
              name="date"
              value={appointmentData.date}
              onChange={handleInputChange}
              min={today}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* Time */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              <FaClock className="inline mr-2" />
              Heure du rendez-vous *
            </label>
            <div className="grid grid-cols-3 gap-2 max-h-40 overflow-y-auto">
              {timeSlots.map(time => {
                const isDisabled = isTimeSlotDisabled(time);
                return (
                  <button
                    key={time}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => !isDisabled && setAppointmentData(prev => ({ ...prev, time }))}
                    className={`px-3 py-2 text-sm rounded-lg border transition-all duration-200 ${isDisabled
                        ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                        : appointmentData.time === time
                          ? 'bg-blue-600 text-white border-blue-600 shadow-md'
                          : 'bg-white text-gray-700 border-gray-300 hover:border-blue-400 hover:bg-blue-50'
                      }`}
                  >
                    {time}
                  </button>
                );
              })}
            </div>
            {timeSlots.length === 0 && (
              <p className="text-sm text-gray-500 mt-2">Aucun créneau disponible</p>
            )}
          </div>

          {/* Reason */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Motif de consultation *
            </label>
            <textarea
              name="reason"
              value={appointmentData.reason}
              onChange={handleInputChange}
              required
              rows={3}
              placeholder="Décrivez brièvement le motif de votre consultation..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
            />
          </div>

          {/* Submit Button */}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 py-2 rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  Réservation...
                </>
              ) : (
                <>
                  <FaCheck />
                  Confirmer RDV
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default DoctorAppointmentModal;
