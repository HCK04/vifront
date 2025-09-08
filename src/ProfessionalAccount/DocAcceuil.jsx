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

import placeholderNoImg from "../styles/placeholdernoimg.jpg";

// Resolve relative storage URLs to absolute backend URLs
function resolveImageUrl(path) {
  if (!path) return "";
  if (typeof path === "string") {
    path = path.replace(/\\/g, "/");
  }
  // Allow local previews
  if (/^(blob:|data:)/i.test(path)) return path;
  // Absolute URLs pass through
  if (/^https?:\/\//i.test(path)) return path;
  // Determine backend origin from env
  const baseFromEnv = (process.env.REACT_APP_API_URL || "").replace(/\/api\/?$/, "");
  const origin = baseFromEnv || `${window.location.protocol}//${window.location.hostname}:8000`;
  let p = path.startsWith("/") ? path : `/${path}`;
  // Map common public disk subdirs to /storage
  if (!p.startsWith("/storage/")) {
    if (/^\/(imgs|profiles|clinic|clinique|parapharmacie|pharmacie|labo|labo_analyse|radiologie|centre_radiologie|organizations|etablissements|etablissement)\//i.test(p)) {
      p = `/storage${p}`;
    }
    // Handle raw Laravel storage paths like /public/...
    if (p.startsWith('/public/')) {
      p = `/storage/${p.replace(/^\/public\//, '')}`;
    }
    // Heuristic: if path looks like an image file and isn't absolute, serve from /storage
    if (!p.startsWith('/storage/') && /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(p)) {
      p = `/storage${p}`;
    }
  }
  return encodeURI(`${origin}${p}`);
}

const DocAcceuil = () => {
  
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [doctor, setDoctor] = useState(null);
  const [avatarUrl, setAvatarUrl] = useState("");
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
          setDoctor(profileResponse.data);
        } catch (profileError) {
          console.error("Error fetching profile:", profileError);
          // Continue with other requests
        }

        // Also try to get user data directly
        try {
          const userResponse = await api.get("/user");
          if (!profileResponse?.data?.role && userResponse.data?.role) {
            setDoctor(prev => ({
              ...prev,
              ...userResponse.data
            }));
          }
        } catch (userError) {
          console.error("Error fetching user:", userError);
        }

        // Fetch professional profile with relations (medecin/kine/orthophoniste/psychologue)
        try {
          const proResponse = await api.get("/professional/profile");
          // Merge to ensure professional relations are present
          setDoctor(prev => ({
            ...(prev || {}),
            ...(proResponse?.data || {})
          }));
        } catch (proError) {
          console.error("Error fetching professional profile:", proError);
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
        try {
          const appointmentsResponse = await api.get("/doctor/appointments");
          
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
          
          if (notificationsResponse.data && Array.isArray(notificationsResponse.data)) {
            setNotifications(notificationsResponse.data);
          } else {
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

  // Derive avatar URL from loaded doctor data
  useEffect(() => {
    try {
      const prof = doctor?.medecinProfile || doctor?.kineProfile || doctor?.orthophonisteProfile || doctor?.psychologueProfile ||
                   doctor?.doctor_profile || doctor?.medecin_profile || doctor?.kine_profile || doctor?.orthophoniste_profile || doctor?.psychologue_profile || {};
      const org  = doctor?.cliniqueProfile || doctor?.pharmacieProfile || doctor?.parapharmacieProfile || doctor?.laboAnalyseProfile || doctor?.centreRadiologieProfile ||
                   doctor?.clinique_profile || doctor?.pharmacie_profile || doctor?.parapharmacie_profile || doctor?.labo_analyse_profile || doctor?.centre_radiologie_profile || {};
      const gen = doctor?.profile || doctor?.user?.profile || {};
      // Primary sources across roles
      let raw = prof.profile_image || org.profile_image || gen.profile_image ||
                org.etablissement_image || gen.etablissement_image ||
                prof.image || org.image || gen.image ||
                prof.photo || org.photo || gen.photo || "";

      const parseFirst = (v) => {
        if (!v) return "";
        if (Array.isArray(v)) return v[0] || "";
        if (typeof v === 'string') { try { const p = JSON.parse(v); return Array.isArray(p) ? (p[0] || "") : v; } catch { return v; } }
        return "";
      };

      if (!raw) {
        // Fallback to first gallery image from prof, then org, then gen
        let gi0 = parseFirst(prof.imgs) || parseFirst(prof.gallery);
        if (!gi0) gi0 = parseFirst(org.imgs) || parseFirst(org.gallery);
        if (!gi0) gi0 = parseFirst(gen.imgs) || parseFirst(gen.gallery);
        raw = gi0 || raw;
      }
      setAvatarUrl(raw ? resolveImageUrl(raw) : "");
    } catch (_) {
      setAvatarUrl("");
    }
  }, [doctor]);











  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top navigation */}
      <header className="bg-white shadow">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          {/* Logo and Brand */}
          <div
            className="flex items-center group cursor-pointer select-none"
            onClick={() => navigate('/')}
            title="Aller à l'accueil"
          >
            <img
              src="/visante.png"
              alt="Vi-santé"
              className="h-10 w-auto object-contain mr-3 rounded-none"
            />
            <h1 className="text-2xl font-bold text-blue-700 group-hover:text-blue-800">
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
                // Try multiple ways to get the role
                const userRole = doctor?.role?.name || doctor?.role_name || doctor?.user?.role?.name;
                
                const organizationRoles = ['clinique', 'pharmacie', 'parapharmacie', 'labo_analyse', 'centre_radiologie'];
                if (organizationRoles.includes(userRole)) {
                  navigate("/organization/profile");
                } else {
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
              <div className="w-10 h-10 rounded-full bg-gray-100 overflow-hidden mr-2">
                <img
                  src={avatarUrl || placeholderNoImg}
                  alt={doctor?.name || "Profil"}
                  className="w-full h-full object-cover"
                  onError={(e) => { e.currentTarget.src = placeholderNoImg; }}
                />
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

