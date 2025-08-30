import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaCalendarAlt,
  FaUsers,
  FaCloudUploadAlt,
  FaPlus,
  FaEdit,
  FaTrashAlt,
  FaTimes,
  FaRegBell,
  FaCog,
  FaSignOutAlt,
  FaSpinner,
  FaUserPlus,
  FaChartLine,
  FaUserMd,
} from "react-icons/fa";
import { toast } from "react-toastify";
import { Switch } from "@mui/material";
import api from "../api";
import DoctorNotifications from "./components/DoctorNotifications";
import QRScanner from "./components/QRScanner";

const DocAcceuil = () => {
  console.log("DocAcceuil component rendering");
  
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [doctor, setDoctor] = useState(null);
  const [stats, setStats] = useState({
    appointmentsUpcoming: 0,
    totalPatients: 0,
    totalAppointments: 0,
    revenue: 0,
  });
  const [appointments, setAppointments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [previewImages, setPreviewImages] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");

  // Logout handler
  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/professional-auth");
  };

  // Fetch doctor data on component mount
  useEffect(() => {
    const fetchDoctorData = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem("token");
        if (!token) {
          navigate("/professional-auth");
          return;
        }

        // Fetch doctor profile
        let profileResponse = null;
        try {
          profileResponse = await api.get("/user/profile");
          console.log("Profile response:", profileResponse.data);
          setDoctor(profileResponse.data);
        } catch (profileError) {
          console.error("Error fetching profile:", profileError);
          // Continue with other requests
        }

        // Also try to get user data directly
        try {
          const userResponse = await api.get("/user");
          console.log("User response:", userResponse.data);
          if (!profileResponse?.data?.role && userResponse.data?.role) {
            setDoctor(prev => ({
              ...prev,
              ...userResponse.data
            }));
          }
        } catch (userError) {
          console.error("Error fetching user:", userError);
        }

        // Fetch stats
        try {
          const statsResponse = await api.get("/doctor/stats");
          setStats(statsResponse.data || {
            appointmentsUpcoming: 0,
            totalPatients: 0,
            totalAppointments: 0,
            revenue: 0,
          });
        } catch (statsError) {
          console.error("Error fetching stats:", statsError);
          setStats({
            appointmentsUpcoming: 0,
            totalPatients: 0,
            totalAppointments: 0,
            revenue: 0,
          });
        }

        // Fetch appointments
        console.log("API Request: get /doctor/appointments");
        try {
          const appointmentsResponse = await api.get("/doctor/appointments");
          console.log("Appointments response:", appointmentsResponse.data);
          
          if (appointmentsResponse.data && Array.isArray(appointmentsResponse.data)) {
            setAppointments(appointmentsResponse.data);
          } else {
            console.warn("Appointments response is not an array:", appointmentsResponse.data);
            setAppointments([]);
          }
        } catch (appointmentError) {
          console.error("Error fetching appointments:", appointmentError);
          setAppointments([]);
        }

        // Fetch notifications
        try {
          const notificationsResponse = await api.get("/notifications");
          console.log("Notifications response:", notificationsResponse.data);
          
          if (notificationsResponse.data && Array.isArray(notificationsResponse.data)) {
            setNotifications(notificationsResponse.data);
          } else {
            console.log("No notifications or invalid format");
            setNotifications([]);
          }
        } catch (notifError) {
          console.error("Error fetching notifications:", notifError);
          setNotifications([]);
        }

      } catch (error) {
        console.error("Error in fetchDoctorData:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDoctorData();
  }, [navigate]);











  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top navigation */}
      <header className="bg-white shadow">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          {/* Logo and Brand */}
          <div className="flex items-center">
            <img
              src="/visante.png"
              alt="Vi-santé"
              className="w-10 h-10 rounded-full shadow-lg object-cover mr-3"
            />
            <h1 className="text-2xl font-bold text-blue-700">
              Vi-santé
            </h1>
          </div>
          
          <div className="flex items-center space-x-4">
            {/* Notifications */}
            <div className="relative">
              <button 
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  console.log("Notification button clicked, current state:", showNotifications);
                  setShowNotifications(!showNotifications);
                }}
                className="p-2 rounded-full hover:bg-gray-100 relative"
              >
                <FaRegBell className="text-gray-600" />
              </button>
              
              {/* Notifications Dropdown */}
              {showNotifications && (
                <div className="absolute right-0 top-12 bg-white rounded-lg shadow-lg border z-50" style={{width: '600px'}}>
                  <div className="p-4 border-b">
                    <h3 className="font-semibold text-gray-800">Notifications</h3>
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-center text-gray-500">
                        No notifications
                      </div>
                    ) : (
                      notifications.map((notif, index) => (
                        <div key={index} className="p-4 border-b hover:bg-gray-50">
                          <div className="flex items-start space-x-3">
                            <div className="flex-shrink-0 mt-1">
                              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="text-sm font-medium text-gray-900 mb-1">
                                {notif.data?.title || 'Notification'}
                              </h4>
                              <p className="text-sm text-gray-700 leading-relaxed">
                                {notif.message || notif.data?.message || 'New notification received'}
                              </p>
                              <p className="text-xs text-gray-500 mt-2">
                                {notif.time || notif.created_at || 'Just now'}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
            {/* Paramètres/Profile */}
            <button
              onClick={() => {
                console.log("Profile button clicked");
                console.log("Doctor data:", doctor);
                console.log("User role:", doctor?.role?.name);
                console.log("Role name direct:", doctor?.role_name);
                
                // Try multiple ways to get the role
                const userRole = doctor?.role?.name || doctor?.role_name || doctor?.user?.role?.name;
                console.log("Detected user role:", userRole);
                
                const organizationRoles = ['clinique', 'pharmacie', 'parapharmacie', 'labo_analyse', 'centre_radiologie'];
                if (organizationRoles.includes(userRole)) {
                  console.log("Navigating to organization profile");
                  navigate("/organization/profile");
                } else {
                  console.log("Navigating to doctor profile");
                  navigate("/doctor/profile");
                }
              }}
              className="p-2 rounded-full hover:bg-blue-100 text-blue-600 hover:text-blue-800 transition"
              title="Paramètres du profil"
            >
              <FaCog className="text-xl" />
            </button>
            {/* Doctor avatar/name */}
            <div className="flex items-center">
              <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center mr-2 text-blue-600 font-bold">
                {doctor?.name?.charAt(0) || "D"}
              </div>
              <div className="hidden md:block">
                <p className="font-medium text-gray-800">{doctor?.name || "Médecin"}</p>
                <p className="text-sm text-gray-500">{doctor?.email || ""}</p>
              </div>
            </div>
            {/* Logout */}
            <button
              onClick={handleLogout}
              className="p-2 rounded-full hover:bg-gray-100 text-gray-600 hover:text-red-500"
              title="Déconnexion"
            >
              <FaSignOutAlt />
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="container mx-auto px-4 py-8">
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <FaSpinner className="text-blue-500 text-4xl animate-spin" />
          </div>
        ) : (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <div className="bg-white rounded-xl shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">Rendez-vous à venir</p>
                    <p className="text-2xl font-bold text-gray-800">
                      {appointments.filter(apt => {
                        const now = new Date();
                        const appointmentDate = new Date(apt.date_time || apt.date);
                        return appointmentDate >= now && (apt.status === 'confirmed' || apt.status === 'scheduled' || apt.status === 'pending');
                      }).length || 0}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <FaCalendarAlt className="text-blue-600 text-xl" />
                  </div>
                </div>
              </div>
              
              <div className="bg-white rounded-xl shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">Total Patients</p>
                    <p className="text-2xl font-bold text-gray-800">
                      {stats.totalPatients || 0}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <FaUserPlus className="text-green-600 text-xl" />
                  </div>
                </div>
              </div>
            </div>

            {/* QR Scanner and Today's Appointments - Side by Side */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
              {/* QR Code Scanner Section */}
              <div>
                <QRScanner />
              </div>

              {/* Today's Appointments Section */}
              <div className="bg-white rounded-xl shadow">
                <div className="p-6 border-b border-gray-100">
                  <h2 className="text-xl font-semibold text-gray-800 flex items-center">
                    <FaCalendarAlt className="mr-2 text-blue-600" />
                    Rendez-vous à venir
                  </h2>
                </div>
                <div className="p-6">
                  {appointments.filter(apt => {
                    const now = new Date();
                    const appointmentDate = new Date(apt.date);
                    return appointmentDate >= now && apt.status !== 'canceled';
                  }).length === 0 ? (
                    <div className="text-center py-8">
                      <FaCalendarAlt className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-gray-500">Aucun rendez-vous à venir</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {appointments.filter(apt => {
                        const now = new Date();
                        const appointmentDate = new Date(apt.date);
                        return appointmentDate >= now && apt.status !== 'canceled';
                      }).map((appointment) => (
                        <div 
                          key={appointment.id} 
                          onClick={() => navigate(`/doctor/appointments/${appointment.id}`)}
                          className="flex items-center justify-between p-4 bg-blue-50 rounded-lg border border-blue-100 cursor-pointer hover:bg-blue-100 transition-colors"
                        >
                          <div className="flex items-center space-x-4">
                            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                              <FaUserMd className="w-6 h-6 text-blue-600" />
                            </div>
                            <div>
                              <h3 className="font-semibold text-gray-800">
                                {appointment.patient_name || `Patient #${appointment.patient_id}`}
                              </h3>
                              <p className="text-sm text-gray-600">
                                {appointment.time_start} • {appointment.reason || 'Consultation'}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                              appointment.status === 'confirmed' 
                                ? 'bg-green-100 text-green-800' 
                                : appointment.status === 'pending'
                                ? 'bg-yellow-100 text-yellow-800'
                                : 'bg-gray-100 text-gray-800'
                            }`}>
                              {appointment.status === 'confirmed' ? 'Confirmé' : 
                               appointment.status === 'pending' ? 'En attente' : 
                               appointment.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

          </>
        )}
      </main>
    </div>
  );
};

export default DocAcceuil;

