import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { FaCalendarAlt, FaClock, FaCheck, FaTimes, FaNotesMedical } from 'react-icons/fa';

const EditAppointmentForm = ({ appointment, availableHours, onUpdate, onCancel }) => {
  const [formData, setFormData] = useState({
    date: appointment.date,
    time: appointment.time,
    reason: appointment.reason || '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate that selected time is available
    const selectedHour = availableHours.find(h => h.time === formData.time);
    if (!selectedHour || !selectedHour.available) {
      toast.error("Ce créneau n'est pas disponible");
      return;
    }

    setSubmitting(true);
    try {
      await onUpdate(formData);
    } catch (error) {
      console.error('Error updating appointment:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleTimeChange = (time) => {
    setFormData(prev => ({ ...prev, time }));
  };

  const handleDateChange = (e) => {
    const newDate = e.target.value;
    setFormData(prev => ({ ...prev, date: newDate }));
    // Note: In a real implementation, you'd fetch new available hours for the new date
  };

  return (
    <div className="h-full flex flex-col">
      <form onSubmit={handleSubmit} className="flex-1 flex flex-col">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 flex-1">
          {/* Left Column */}
          <div className="space-y-4">
            {/* Date Input */}
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-4 rounded-xl border border-blue-100">
              <label className="block text-sm font-semibold text-gray-800 mb-3">
                <div className="flex items-center space-x-2">
                  <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center">
                    <FaCalendarAlt className="text-white w-3 h-3" />
                  </div>
                  <span>Nouvelle date</span>
                </div>
              </label>
              <input
                type="date"
                value={formData.date}
                onChange={handleDateChange}
                min={new Date().toISOString().split('T')[0]}
                className="w-full px-3 py-2 border-2 border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                required
              />
            </div>

            {/* Reason Input */}
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-4 rounded-xl border border-green-100 flex-1">
              <label className="block text-sm font-semibold text-gray-800 mb-3">
                <div className="flex items-center space-x-2">
                  <div className="w-6 h-6 bg-green-600 rounded-full flex items-center justify-center">
                    <FaNotesMedical className="text-white w-3 h-3" />
                  </div>
                  <span>Motif de consultation</span>
                </div>
              </label>
              <textarea
                value={formData.reason}
                onChange={(e) => setFormData(prev => ({ ...prev, reason: e.target.value }))}
                className="w-full h-32 px-3 py-2 border-2 border-green-200 rounded-lg focus:ring-2 focus:ring-green-500/20 focus:border-green-500 transition-all resize-none"
                placeholder="Décrivez brièvement le motif de votre consultation..."
                required
              />
            </div>
          </div>

          {/* Right Column - Time Selection */}
          <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-4 rounded-xl border border-purple-100 flex flex-col">
            <label className="block text-sm font-semibold text-gray-800 mb-3">
              <div className="flex items-center space-x-2">
                <div className="w-6 h-6 bg-purple-600 rounded-full flex items-center justify-center">
                  <FaClock className="text-white w-3 h-3" />
                </div>
                <span>Nouvel horaire</span>
              </div>
            </label>
            
            <div className="grid grid-cols-4 gap-2 flex-1 overflow-y-auto pr-1" style={{scrollbarWidth: 'thin', scrollbarColor: '#a855f7 #f3f4f6'}}>
              {availableHours.map((hour) => (
                <button
                  key={hour.time}
                  type="button"
                  onClick={() => handleTimeChange(hour.time)}
                  disabled={!hour.available}
                  className={`p-2 text-xs font-medium rounded-lg border transition-all ${
                    formData.time === hour.time
                      ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white border-purple-600 shadow-md'
                      : hour.available
                      ? 'bg-white text-gray-700 border-purple-200 hover:bg-purple-50 hover:border-purple-300'
                      : 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed opacity-50'
                  }`}
                  title={
                    !hour.available
                      ? hour.booked
                        ? 'Créneau déjà réservé'
                        : 'Créneau passé'
                      : 'Créneau disponible'
                  }
                >
                  {hour.time}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 pt-4 mt-4 border-t border-gray-200 flex-shrink-0">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-all font-medium flex items-center justify-center space-x-2"
          >
            <FaTimes className="w-4 h-4" />
            <span>Annuler</span>
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all font-medium flex items-center justify-center space-x-2 disabled:opacity-50 shadow-lg"
          >
            <FaCheck className="w-4 h-4" />
            <span>{submitting ? 'Modification...' : 'Confirmer'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default EditAppointmentForm;
