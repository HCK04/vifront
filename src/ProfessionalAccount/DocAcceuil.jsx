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
  const [annonces, setAnnonces] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    price: "",
    address: "",
    phone: "",
    email: "",
    images: [],
    is_active: true,
    pourcentage_reduction: 0,
  });
  const [formErrors, setFormErrors] = useState({});
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [previewImages, setPreviewImages] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterActive, setFilterActive] = useState("all");

  // Logout handler
  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/auth");
  };

  // Fetch doctor data on component mount
  useEffect(() => {
    const fetchDoctorData = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem("token");
        if (!token) {
          navigate("/auth");
          return;
        }

        // Fetch doctor profile
        try {
          const profileResponse = await api.get("/user/profile");
          setDoctor(profileResponse.data);
        } catch (profileError) {
          console.error("Error fetching profile:", profileError);
          // Continue with other requests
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

        // Fetch announcements
        await fetchAnnonces();
      } catch (error) {
        console.error("Error in fetchDoctorData:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDoctorData();
  }, [navigate]);

  // Add this function outside of useEffect but inside the component
  const fetchAnnonces = async (retryCount = 0) => {
    try {
      console.log("Fetching announcements (attempt " + (retryCount + 1) + ")...");
      const annoncesResponse = await api.get("/doctor/annonces");
      console.log("Raw announcements response:", annoncesResponse);
      
      if (annoncesResponse.data && (Array.isArray(annoncesResponse.data) || typeof annoncesResponse.data === 'object')) {
        // If data is an object with a data property that's an array, use that
        const annonceData = Array.isArray(annoncesResponse.data) 
          ? annoncesResponse.data 
          : (annoncesResponse.data.data && Array.isArray(annoncesResponse.data.data) 
              ? annoncesResponse.data.data 
              : []);
        
        console.log("Processed announcements data:", annonceData);
        setAnnonces(annonceData);
        
        // Log for debugging
        if (annonceData.length === 0) {
          console.log("No announcements found. Check if user has any announcements in the database.");
        }
      } else {
        console.warn("Announcements response is not valid:", annoncesResponse.data);
        setAnnonces([]);
      }
    } catch (annonceError) {
      console.error("Error fetching announcements:", annonceError);
      
      // Retry up to 2 times with a delay if it's a network error
      if (retryCount < 2) {
        console.log(`Retrying announcement fetch in ${(retryCount + 1) * 1000}ms...`);
        setTimeout(() => fetchAnnonces(retryCount + 1), (retryCount + 1) * 1000);
        return;
      }
      
      toast.error("Erreur lors du chargement des annonces");
      setAnnonces([]);
    }
  };

  // Handle form input change
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  // Handle image upload
  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files);
    setFormData({
      ...formData,
      images: [...formData.images, ...files],
    });

    // Create preview URLs
    const newPreviewImages = files.map((file) => URL.createObjectURL(file));
    setPreviewImages([...previewImages, ...newPreviewImages]);
  };

  // Remove image from preview and form data
  const removeImage = (index) => {
    const newImages = [...formData.images];
    newImages.splice(index, 1);
    
    const newPreviews = [...previewImages];
    URL.revokeObjectURL(newPreviews[index]); // Clean up the URL
    newPreviews.splice(index, 1);
    
    setFormData({
      ...formData,
      images: newImages,
    });
    setPreviewImages(newPreviews);
  };

  // Validate form
  const validateForm = () => {
    const errors = {};
    if (!formData.title.trim()) errors.title = "Le titre est requis";
    if (!formData.description.trim()) errors.description = "La description est requise";
    if (!formData.price) errors.price = "Le prix est requis";
    if (!formData.address.trim()) errors.address = "L'adresse est requise";
    if (!formData.phone.trim()) errors.phone = "Le numéro de téléphone est requis";
    if (!formData.email.trim()) errors.email = "L'email est requis";
    else if (!/\S+@\S+\.\S+/.test(formData.email))
      errors.email = "Format d'email invalide";
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };


  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setLoading(true);
      const formDataObj = new FormData();
      
      // Append text fields
      Object.keys(formData).forEach((key) => {
        if (key !== "images") {
          if (key === "is_active") {
            // Convert boolean to string "1" or "0" for the backend
            formDataObj.append(key, formData[key] ? "1" : "0");
          } else if (key === "pourcentage_reduction") {
            // Ensure it's an integer
            formDataObj.append(key, parseInt(formData[key], 10));
          } else {
            formDataObj.append(key, formData[key]);
          }
        }
      });
      
      // Append images
      formData.images.forEach((image) => {
        formDataObj.append("images[]", image);
      });

      // Display toast about submission in progress
      const toastId = toast.loading("Envoi de l'annonce en cours...");

      let response;
      
      try {
        if (isEditing) {
          response = await api.post(`/doctor/annonces/${editingId}`, formDataObj, {
            headers: { "Content-Type": "multipart/form-data" },
          });
          
          toast.update(toastId, { 
            render: "Annonce mise à jour avec succès!", 
            type: "success", 
            isLoading: false,
            autoClose: 5000
          });
        } else {
          console.log('Submitting announcement with form data:', Object.fromEntries(formDataObj));
          
          response = await api.post("/doctor/annonces", formDataObj, {
            headers: { "Content-Type": "multipart/form-data" },
          });
          
          toast.update(toastId, { 
            render: "Annonce publiée avec succès!", 
            type: "success", 
            isLoading: false,
            autoClose: 5000
          });
        }

        console.log('Server response:', response.data);

        // Update annonces list
        if (isEditing) {
          setAnnonces(
            annonces.map((a) => (a.id === editingId ? response.data : a))
          );
        } else {
          setAnnonces([response.data, ...annonces]);
        }

        // Reset form
        setFormData({
          title: "",
          description: "",
          price: "",
          address: "",
          phone: "",
          email: "",
          images: [],
          is_active: true,
          pourcentage_reduction: 0,
        });
        setPreviewImages([]);
        setShowAddForm(false);
        setIsEditing(false);
        setEditingId(null);
      } catch (apiError) {
        console.error("API Error:", apiError);
        console.log('Response data:', apiError.response?.data);
        
        // Update the loading toast to an error toast
        if (apiError.response?.status === 500) {
          toast.update(toastId, { 
            render: "Erreur du serveur: " + (apiError.response?.data?.details || "Vérifiez les logs du serveur"), 
            type: "error", 
            isLoading: false,
            autoClose: 5000
          });
        } else if (apiError.response?.status === 422) {
          const errors = apiError.response.data.errors || {};
          setFormErrors(errors);
          
          // Show validation errors in toast
          const errorMessages = Object.values(errors).flat();
          toast.update(toastId, { 
            render: 
              <div>
                <p className="font-bold">Erreur de validation:</p>
                <ul className="list-disc pl-4 mt-1">
                  {errorMessages.map((msg, i) => (
                    <li key={i}>{msg}</li>
                  ))}
                </ul>
              </div>, 
            type: "error", 
            isLoading: false,
            autoClose: 5000
          });
        } else {
          toast.update(toastId, { 
            render: "Erreur lors de la publication: " + (apiError.message || "Erreur inconnue"), 
            type: "error", 
            isLoading: false,
            autoClose: 5000
          });
        }
        
        throw apiError;
      }
    } catch (error) {
      console.error("Error submitting annonce:", error);
      // We already handled the toast in the inner try/catch
    } finally {
      setLoading(false);
    }
  };

  // Toggle announcement status
  const toggleAnnonceStatus = async (id, currentStatus) => {
    try {
      const newStatus = !currentStatus;
      await api.put(`/doctor/annonces/${id}/toggle-status`, { is_active: newStatus });
      
      setAnnonces(prev => prev.map(annonce => 
        annonce.id === id ? { ...annonce, is_active: newStatus } : annonce
      ));
      
      toast.success(`Annonce ${newStatus ? 'activée' : 'désactivée'} avec succès`);
    } catch (error) {
      toast.error("Erreur lors de la modification du statut");
      console.error("Toggle error:", error);
    }
  };

  // Toggle all announcements
  const toggleAllAnnonces = async (activate) => {
    try {
      const endpoint = activate ? '/doctor/annonces/activate-all' : '/doctor/annonces/deactivate-all';
      await api.post(endpoint);
      
      setAnnonces(prev => prev.map(annonce => ({ ...annonce, is_active: activate })));
      
      toast.success(`Toutes les annonces ont été ${activate ? 'activées' : 'désactivées'}`);
    } catch (error) {
      toast.error("Erreur lors de la modification des annonces");
      console.error("Toggle all error:", error);
    }
  };

  // Delete announcement
  const deleteAnnonce = async (id) => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer cette annonce ?")) {
      return;
    }
    
    try {
      await api.delete(`/doctor/annonces/${id}`);
      setAnnonces(annonces.filter((a) => a.id !== id));
      toast.success("Annonce supprimée avec succès");
    } catch (error) {
      console.error("Error deleting annonce:", error);
      toast.error("Erreur lors de la suppression de l'annonce");
    }
  };

  // Edit announcement
  const editAnnonce = (annonce) => {
    setIsEditing(true);
    setEditingId(annonce.id);
    
    // Convert image URLs to preview URLs
    const imageUrls = annonce.images ? 
      (typeof annonce.images === 'string' ? 
        JSON.parse(annonce.images) : 
        annonce.images
      ) : [];
    
    setPreviewImages(imageUrls);
    
    setFormData({
      title: annonce.title || "",
      description: annonce.description || "",
      price: annonce.price || "",
      address: annonce.address || "",
      phone: annonce.phone || "",
      email: annonce.email || "",
      images: [], // We'll keep the existing images on the server
      is_active: annonce.is_active,
      pourcentage_reduction: annonce.pourcentage_reduction || 0,
    });
    
    setShowAddForm(true);
  };

  // Filter announcements
  const filteredAnnonces = annonces.filter((annonce) => {
    // Filter by active status
    if (filterActive !== "all") {
      if (filterActive === "active" && !annonce.is_active) return false;
      if (filterActive === "inactive" && annonce.is_active) return false;
    }
    
    // Filter by search term
    if (searchTerm) {
      return (
        annonce.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        annonce.description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    return true;
  });

  // Add this function inside your DocAcceuil component to render loading skeletons
  const renderLoadingSkeletons = () => {
    return Array(3).fill(0).map((_, index) => (
      <tr key={`skeleton-${index}`} className="animate-pulse border-b">
        <td className="px-6 py-4 whitespace-nowrap">
          <div className="h-4 w-48 bg-gray-200 rounded"></div>
        </td>
        <td className="px-6 py-4 whitespace-nowrap">
          <div className="h-4 w-24 bg-gray-200 rounded"></div>
        </td>
        <td className="px-6 py-4 whitespace-nowrap">
          <div className="h-4 w-24 bg-gray-200 rounded"></div>
        </td>
        <td className="px-6 py-4 whitespace-nowrap">
          <div className="h-4 w-20 bg-gray-200 rounded"></div>
        </td>
        <td className="px-6 py-4 whitespace-nowrap">
          <div className="h-6 w-20 bg-gray-200 rounded-full"></div>
        </td>
        <td className="px-6 py-4 whitespace-nowrap">
          <div className="flex space-x-2">
            <div className="h-8 w-8 bg-gray-200 rounded-md"></div>
            <div className="h-8 w-8 bg-gray-200 rounded-md"></div>
            <div className="h-8 w-8 bg-gray-200 rounded-md"></div>
          </div>
        </td>
      </tr>
    ));
  };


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
              onClick={() => navigate("/doctor/profile")}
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
                      {stats.appointmentsUpcoming || 0}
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

            {/* Announcements Section */}
            <div className="bg-white rounded-xl shadow mb-8">
              <div className="p-6 border-b border-gray-100">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-semibold text-gray-800 flex items-center">
                    <FaCloudUploadAlt className="mr-2 text-blue-600" />
                    Mes Annonces
                  </h2>
                  <button
                    onClick={() => setShowAddForm(!showAddForm)}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
                  >
                    <FaPlus />
                    Nouvelle Annonce
                  </button>
                </div>
                
                {/* Master Toggle for All Announcements */}
                {annonces.length > 0 && (
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border">
                    <div className="flex items-center">
                      <h3 className="font-medium text-gray-800 mr-4">Gestion globale des annonces</h3>
                      <span className="text-sm text-gray-600">
                        {annonces.filter(a => a.is_active).length} sur {annonces.length} annonces actives
                      </span>
                    </div>
                    <div className="flex items-center gap-4">
                      <button
                        onClick={() => toggleAllAnnonces(true)}
                        className="bg-green-100 hover:bg-green-200 text-green-700 px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                      >
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        Activer tout
                      </button>
                      <button
                        onClick={() => toggleAllAnnonces(false)}
                        className="bg-red-100 hover:bg-red-200 text-red-700 px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                      >
                        <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                        Désactiver tout
                      </button>
                    </div>
                  </div>
                )}
              </div>
               
              {/* Annonce Form */}
              {showAddForm && (
                <div className="p-6 bg-gray-50 border-b border-gray-100">
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <h3 className="text-lg font-semibold text-gray-800 mb-4">
                      {isEditing ? "Modifier l'annonce" : "Nouvelle annonce"}
                    </h3>
                    
                    {/* Title */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Titre
                      </label>
                      <input
                        type="text"
                        name="title"
                        value={formData.title}
                        onChange={handleInputChange}
                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                          formErrors.title ? "border-red-500" : "border-gray-300"
                        }`}
                        placeholder="Titre de l'annonce"
                      />
                      {formErrors.title && (
                        <p className="text-red-500 text-xs mt-1">{formErrors.title}</p>
                      )}
                    </div>
                    
                    {/* Description */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Description
                      </label>
                      <textarea
                        name="description"
                        value={formData.description}
                        onChange={handleInputChange}
                        rows="4"
                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                          formErrors.description ? "border-red-500" : "border-gray-300"
                        }`}
                        placeholder="Description détaillée de l'annonce"
                      ></textarea>
                      {formErrors.description && (
                        <p className="text-red-500 text-xs mt-1">{formErrors.description}</p>
                      )}
                    </div>
                    
                    {/* Price and Address */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Prix (MAD)
                        </label>
                        <input
                          type="number"
                          name="price"
                          value={formData.price}
                          onChange={handleInputChange}
                          className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                            formErrors.price ? "border-red-500" : "border-gray-300"
                          }`}
                          placeholder="Prix en dirhams"
                        />
                        {formErrors.price && (
                          <p className="text-red-500 text-xs mt-1">{formErrors.price}</p>
                        )}
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Adresse
                        </label>
                        <input
                          type="text"
                          name="address"
                          value={formData.address}
                          onChange={handleInputChange}
                          className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                            formErrors.address ? "border-red-500" : "border-gray-300"
                          }`}
                          placeholder="Adresse complète"
                        />
                        {formErrors.address && (
                          <p className="text-red-500 text-xs mt-1">{formErrors.address}</p>
                        )}
                      </div>
                    </div>
                    
                    {/* Phone and Email */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Téléphone
                        </label>
                        <input
                          type="tel"
                          name="phone"
                          value={formData.phone}
                          onChange={handleInputChange}
                          className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                            formErrors.phone ? "border-red-500" : "border-gray-300"
                          }`}
                          placeholder="Numéro de téléphone"
                        />
                        {formErrors.phone && (
                          <p className="text-red-500 text-xs mt-1">{formErrors.phone}</p>
                        )}
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Email
                        </label>
                        <input
                          type="email"
                          name="email"
                          value={formData.email}
                          onChange={handleInputChange}
                          className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                            formErrors.email ? "border-red-500" : "border-gray-300"
                          }`}
                          placeholder="Adresse email"
                        />
                        {formErrors.email && (
                          <p className="text-red-500 text-xs mt-1">{formErrors.email}</p>
                        )}
                      </div>
                    </div>
                    
                    {/* Image Upload */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Images (optionnel)
                      </label>
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                      {formData.images.length > 0 && (
                        <div className="mt-2 grid grid-cols-3 gap-2">
                          {formData.images.map((image, index) => (
                            <div key={index} className="relative">
                              <img
                                src={image}
                                alt={`Preview ${index + 1}`}
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() => removeImage(index)}
                                className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 text-xs"
                                title="Supprimer"
                              >
                                <FaTimes />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    
                    {/* Active status toggle */}
                    <div className="flex items-center mb-4">
                      <Switch
                        checked={formData.is_active}
                        onChange={(e) => setFormData({...formData, is_active: e.target.checked})}
                        slotProps={{ input: { 'aria-label': 'controlled' } }}
                        sx={{
                          '& .MuiSwitch-switchBase.Mui-checked': {
                            color: '#22c55e',
                          },
                          '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {
                            backgroundColor: '#22c55e',
                          },
                          '& .MuiSwitch-switchBase': {
                            color: '#ef4444',
                          },
                          '& .MuiSwitch-track': {
                            backgroundColor: '#ef4444',
                          },
                        }}
                      />
                      <div className="ms-3">
                        <span className="text-sm font-medium text-gray-900 dark:text-gray-300">
                          {formData.is_active ? "Annonce active" : "Annonce inactive"}
                        </span>
                        <div className="text-xs text-gray-500">
                          {formData.is_active ? "Visible par les patients" : "Invisible pour les patients"}
                        </div>
                      </div>
                    </div>

                    {/* Reduction percentage slider */}
                    <div className="space-y-2 mb-4">
                      <div className="flex items-center justify-between">
                        <label className="block text-sm font-medium text-gray-700">
                          Réduction (%)
                        </label>
                        <span className="text-sm font-medium">
                          {formData.pourcentage_reduction}%
                        </span>
                      </div>
                      <input
                        type="range"
                        name="pourcentage_reduction"
                        min="0"
                        max="20"
                        step="1"
                        value={formData.pourcentage_reduction}
                        onChange={handleInputChange}
                        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                      />
                      <div className="flex justify-between text-xs text-gray-500">
                        <span>0%</span>
                        <span>5%</span>
                        <span>10%</span>
                        <span>15%</span>
                        <span>20%</span>
                      </div>
                      {formData.pourcentage_reduction > 0 && formData.price && (
                        <div className="mt-2 text-sm">
                          <span className="text-gray-600">Prix après réduction: </span>
                          <span className="font-semibold text-green-600">
                            {(formData.price * (1 - formData.pourcentage_reduction / 100)).toFixed(2)} MAD
                          </span>
                          <span className="ml-2 line-through text-gray-400">{formData.price} MAD</span>
                        </div>
                      )}
                    </div>
                    
                    {/* Submit buttons */}
                    <div className="flex justify-end space-x-4 pt-4">
                      <button
                        type="button"
                        onClick={() => setShowAddForm(false)}
                        className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100"
                      >
                        Annuler
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                        disabled={loading}
                      >
                        {loading ? (
                          "Enregistrement..."
                        ) : isEditing ? (
                          "Mettre à jour"
                        ) : (
                          "Publier l'annonce"
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* Annonces List - Table Layout */}
              <div className="p-6">
                {annonces.length === 0 ? (
                  <div className="text-center py-12">
                    <FaCloudUploadAlt className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500 mb-4">Aucune annonce créée</p>
                    <button
                      onClick={() => setShowAddForm(true)}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg flex items-center gap-2 mx-auto transition-colors"
                    >
                      <FaPlus />
                      Créer ma première annonce
                    </button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full bg-white border border-gray-200 rounded-lg">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Titre
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Description
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Prix
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Contact
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Statut
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {annonces.map((annonce) => (
                          <tr key={annonce.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm font-medium text-gray-900 max-w-xs truncate">
                                {annonce.title}
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="text-sm text-gray-600 max-w-md truncate">
                                {annonce.description}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-900">
                                {annonce.pourcentage_reduction > 0 ? (
                                  <div className="flex flex-col">
                                    <span className="font-bold text-green-600">
                                      {(annonce.price * (1 - annonce.pourcentage_reduction / 100)).toFixed(0)} MAD
                                    </span>
                                    <span className="text-xs line-through text-gray-400">
                                      {annonce.price} MAD (-{annonce.pourcentage_reduction}%)
                                    </span>
                                  </div>
                                ) : (
                                  <span className="font-bold">{annonce.price} MAD</span>
                                )}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-600">
                                <div className="flex items-center gap-1 mb-1">
                                  <span>📞</span>
                                  <span>{annonce.phone}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <span>📍</span>
                                  <span className="truncate max-w-xs">{annonce.address}</span>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex flex-col items-center gap-2">
                                <Switch
                                  checked={annonce.is_active}
                                  onChange={() => toggleAnnonceStatus(annonce.id, annonce.is_active)}
                                  slotProps={{ input: { 'aria-label': 'controlled' } }}
                                  sx={{
                                    '& .MuiSwitch-switchBase.Mui-checked': {
                                      color: '#22c55e',
                                    },
                                    '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {
                                      backgroundColor: '#22c55e',
                                    },
                                    '& .MuiSwitch-switchBase': {
                                      color: '#ef4444',
                                    },
                                    '& .MuiSwitch-track': {
                                      backgroundColor: '#ef4444',
                                    },
                                  }}
                                />
                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                  annonce.is_active 
                                    ? 'bg-green-100 text-green-800' 
                                    : 'bg-red-100 text-red-800'
                                }`}>
                                  <div className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                                    annonce.is_active ? 'bg-green-400' : 'bg-red-400'
                                  }`}></div>
                                  {annonce.is_active ? 'Actif' : 'Inactif'}
                                </span>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                              <div className="flex gap-2">
                                <button
                                  onClick={() => editAnnonce(annonce)}
                                  className="text-blue-600 hover:text-blue-900 p-2 rounded-lg hover:bg-blue-50 transition-colors"
                                  title="Modifier"
                                >
                                  <FaEdit />
                                </button>
                                <button
                                  onClick={() => deleteAnnonce(annonce.id)}
                                  className="text-red-600 hover:text-red-900 p-2 rounded-lg hover:bg-red-50 transition-colors"
                                  title="Supprimer"
                                >
                                  <FaTrashAlt />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default DocAcceuil;

