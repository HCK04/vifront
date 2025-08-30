import React, { useState, useEffect } from 'react';
import { FaCalendarAlt, FaSpinner, FaDownload, FaQrcode, FaExclamationTriangle } from 'react-icons/fa';
import api from '../../api';

const AppointmentsList = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAppointments = async () => {
      try {
        const { data } = await api.get('/appointments');
        setAppointments(data || []);
      } catch (error) {
        console.error('Failed to load appointments:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAppointments();
  }, []);

  const getStatusBadge = (status) => {
    // Show as confirmed unless it's cancelled/canceled
    const displayStatus = ['cancelled', 'canceled'].includes(status) ? status : 'confirmed';
    
    const statusStyles = {
      pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      scheduled: 'bg-blue-100 text-blue-800 border-blue-200',
      confirmed: 'bg-green-100 text-green-800 border-green-200',
      cancelled: 'bg-red-100 text-red-800 border-red-200',
      canceled: 'bg-red-100 text-red-800 border-red-200',
      completed: 'bg-blue-100 text-blue-800 border-blue-200',
      missed: 'bg-gray-100 text-gray-800 border-gray-200',
    };
    
    const statusLabels = {
      pending: 'Confirmé',
      scheduled: 'Confirmé',
      confirmed: 'Confirmé',
      cancelled: 'Annulé',
      canceled: 'Annulé',
      completed: 'Terminé',
      missed: 'Manqué'
    };

    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full border ${statusStyles[displayStatus] || statusStyles.confirmed}`}>
        {statusLabels[status] === 'Annulé' ? 'Annulé' : 'Confirmé'}
      </span>
    );
  };

  const cancelAppointment = async (id) => {
    if (window.confirm('Êtes-vous sûr de vouloir annuler ce rendez-vous ?')) {
      try {
        await api.patch(`/appointments/${id}/cancel`);
        setAppointments(appointments.map(a => 
          a.id === id ? {...a, status: 'cancelled'} : a
        ));
      } catch (error) {
        console.error('Failed to cancel appointment:', error);
      }
    }
  };

  // Generate QR code for appointment
  const generateAppointmentQR = (appointment) => {
    const qrData = {
      id: appointment.id,
      patient: appointment.patient_name || 'Patient',
      doctor: appointment.doctor_name,
      date: appointment.date,
      time: appointment.time,
      reason: appointment.reason,
      status: appointment.status
    };

    // Create a simple text representation for now
    const qrText = `RDV-${appointment.id}\nPatient: ${qrData.patient}\nMédecin: ${qrData.doctor}\nDate: ${qrData.date}\nHeure: ${qrData.time}\nMotif: ${qrData.reason}`;
    
    // Create a downloadable text file as QR code placeholder
    const blob = new Blob([qrText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `QR-RDV-${appointment.id}-${appointment.date}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-40">
        <FaSpinner className="animate-spin text-blue-500 text-2xl" />
      </div>
    );
  }

  if (appointments.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4 flex items-center">
          <FaCalendarAlt className="mr-2 text-blue-500" />
          Mes rendez-vous
        </h2>
        <div className="text-center py-8 text-gray-500">
          Vous n'avez pas encore de rendez-vous programmés.
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
      <h2 className="text-lg font-semibold mb-4 flex items-center">
        <FaCalendarAlt className="mr-2 text-blue-500" />
        Mes rendez-vous
      </h2>
      
      {/* Warning message */}
      <div className="bg-orange-50 border-l-4 border-orange-400 p-4 mb-6">
        <div className="flex items-center">
          <FaExclamationTriangle className="text-orange-400 mr-3" />
          <div>
            <p className="text-sm text-orange-700">
              <strong>Important:</strong> Veuillez présenter votre code QR lors de votre arrivée au rendez-vous.
            </p>
          </div>
        </div>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="text-xs text-gray-700 uppercase bg-gray-50">
            <tr>
              <th className="px-4 py-3">Médecin</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Heure</th>
              <th className="px-4 py-3">Motif</th>
              <th className="px-4 py-3">Statut</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {appointments.map((appointment) => (
              <tr key={appointment.id} className="border-b hover:bg-gray-50">
                <td className="px-4 py-3">
                  <div className="flex flex-col">
                    <span className="font-medium">{appointment.doctor_name}</span>
                    {appointment.is_organization_appointment && (
                      <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded-full inline-block w-fit mt-1">
                        Organisation
                      </span>
                    )}
                    {appointment.provider_type && appointment.provider_type !== 'organization' && (
                      <span className="text-xs text-gray-500 capitalize">{appointment.provider_type}</span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">{appointment.date}</td>
                <td className="px-4 py-3">{appointment.time}</td>
                <td className="px-4 py-3">{appointment.reason}</td>
                <td className="px-4 py-3">{getStatusBadge(appointment.status)}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => generateAppointmentQR(appointment)}
                      className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-2 py-1 rounded transition-colors"
                      title="Télécharger le code QR"
                    >
                      <FaQrcode className="text-xs" />
                      QR
                    </button>
                    {['pending', 'confirmed', 'scheduled'].includes(appointment.status) && (
                      <button
                        onClick={() => cancelAppointment(appointment.id)}
                        className="text-sm text-red-600 hover:text-red-800"
                      >
                        Annuler
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AppointmentsList;