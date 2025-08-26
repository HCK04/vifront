import React, { useState, useEffect, useRef } from "react";
import {
  FaMapMarkerAlt,
  FaPhone,
  FaEnvelope,
  FaCalendarAlt,
  FaTag,
  FaMoneyBillWave,
  FaStethoscope,
  FaUserMd,
  FaSpinner,
  FaSearch,
  FaPercentage,
  FaChevronLeft,
  FaChevronRight,
  FaCrown,
  FaLock,
  FaClock,
} from "react-icons/fa";
import api from "../../api";

function AnnouncementsFeed() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  // Add state to track current image for each announcement
  const [currentImages, setCurrentImages] = useState({});
  // Store interval IDs in a ref to maintain them between renders
  const intervalIdsRef = useRef({});
  const [userProfile, setUserProfile] = useState(null);
  const [bookingLoading, setBookingLoading] = useState({});

  useEffect(() => {
    const fetchData = async () => {
      try {
        console.log("Fetching announcements and user profile...");
        setLoading(true);

        // Fetch both announcements and user profile
        const [annoncesResponse, profileResponse] = await Promise.allSettled([
          api.get("/annonces"),
          api.get("/user/profile")
        ]);

        // Handle announcements
        if (annoncesResponse.status === "fulfilled" && annoncesResponse.value.data) {
          setAnnouncements(annoncesResponse.value.data.length > 0 ? annoncesResponse.value.data : []);
        } else {
          setAnnouncements([]);
        }

        // Handle user profile
        if (profileResponse.status === "fulfilled" && profileResponse.value.data) {
          setUserProfile(profileResponse.value.data);
        }

      } catch (err) {
        console.error("Error fetching data:", err);
        setError("Impossible de charger les annonces");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const filteredAnnouncements = announcements.filter(
    (announcement) =>
      announcement.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      announcement.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Function to format date
  const formatDate = (dateString) => {
    const options = { year: "numeric", month: "long", day: "numeric" };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  // Function to resolve image URL
  const resolveImageUrl = (path) => {
    if (!path) return "";
    if (/^https?:\/\//i.test(path)) return path;
    const base = (process.env.REACT_APP_API_BASE || "").replace(/\/+$/, "");
    const origin = base || window.location.origin.replace(/(:\d+)?$/, ":8000");
    return `${origin}${path.startsWith("/") ? "" : "/"}${path}`;
  };

  // Add this useEffect for auto-sliding images
  useEffect(() => {
    // Clear any existing intervals first
    Object.values(intervalIdsRef.current).forEach((id) => clearInterval(id));
    intervalIdsRef.current = {};

    // Set up auto-sliding for announcements with multiple images
    announcements.forEach((announcement) => {
      let images = [];
      try {
        images = announcement.images
          ? typeof announcement.images === "string"
            ? JSON.parse(announcement.images)
            : announcement.images
          : [];
      } catch (error) {
        console.error("Error parsing images:", error);
        images = [];
      }

      // Initialize currentImages for this announcement if not already set
      if (typeof currentImages[announcement.id] === 'undefined') {
        setCurrentImages(prev => ({
          ...prev,
          [announcement.id]: 0
        }));
      }

      if (images.length > 1) {
        intervalIdsRef.current[announcement.id] = setInterval(() => {
          setCurrentImages((prev) => ({
            ...prev,
            [announcement.id]: ((prev[announcement.id] || 0) + 1) % images.length,
          }));
        }, 5000); // Change image every 5 seconds
      }
    });

    // Clean up intervals on component unmount
    return () => {
      Object.values(intervalIdsRef.current).forEach((id) => clearInterval(id));
      intervalIdsRef.current = {};
    };
  }, [announcements, currentImages]);

  // Function to navigate to next image
  const nextImage = (announcementId, imagesArray, e) => {
    if (e) e.stopPropagation();
    if (!imagesArray || !imagesArray.length) return;

    // Clear existing interval
    if (intervalIdsRef.current[announcementId]) {
      clearInterval(intervalIdsRef.current[announcementId]);
      delete intervalIdsRef.current[announcementId];
    }

    setCurrentImages((prev) => ({
      ...prev,
      [announcementId]: ((prev[announcementId] || 0) + 1) % imagesArray.length,
    }));

    // Reset the interval only if there are multiple images
    if (imagesArray.length > 1) {
      intervalIdsRef.current[announcementId] = setInterval(() => {
        setCurrentImages((prev) => ({
          ...prev,
          [announcementId]: ((prev[announcementId] || 0) + 1) % imagesArray.length,
        }));
      }, 5000);
    }
  };

  // Function to navigate to previous image
  const prevImage = (announcementId, imagesArray, e) => {
    if (e) e.stopPropagation();
    if (!imagesArray || !imagesArray.length) return;

    // Clear existing interval
    if (intervalIdsRef.current[announcementId]) {
      clearInterval(intervalIdsRef.current[announcementId]);
      delete intervalIdsRef.current[announcementId];
    }

    setCurrentImages((prev) => ({
      ...prev,
      [announcementId]:
        ((prev[announcementId] || 0) - 1 + imagesArray.length) % imagesArray.length,
    }));

    // Reset the interval only if there are multiple images
    if (imagesArray.length > 1) {
      intervalIdsRef.current[announcementId] = setInterval(() => {
        setCurrentImages((prev) => ({
          ...prev,
          [announcementId]: ((prev[announcementId] || 0) + 1) % imagesArray.length,
        }));
      }, 5000);
    }
  };

  // Function to book appointment for announcement
  const bookAppointment = async (announcement) => {
    try {
      setBookingLoading(prev => ({ ...prev, [announcement.id]: true }));
      
      // Use user_id as the doctor ID since announcements are created by doctors
      const doctorId = announcement.user_id || announcement.user?.id;
      if (doctorId) {
        // Navigate to booking page with doctor and price info
        const price = isSubscribed && announcement.pourcentage_reduction > 0 
          ? (announcement.price * (1 - announcement.pourcentage_reduction / 100)).toFixed(2)
          : announcement.price;
        
        // Store booking data securely in sessionStorage instead of URL params
        sessionStorage.setItem('bookingData', JSON.stringify({
          doctorId: doctorId,
          price: price,
          announcementId: announcement.id,
          timestamp: Date.now()
        }));
        window.location.href = `/rendezvous`;
      } else {
        alert("Impossible de réserver - informations du médecin manquantes");
      }
    } catch (error) {
      console.error("Error booking appointment:", error);
      alert("Erreur lors de la réservation du rendez-vous");
    } finally {
      setBookingLoading(prev => ({ ...prev, [announcement.id]: false }));
    }
  };

  // Check if user is subscribed
  const isSubscribed = userProfile?.is_subscribed || userProfile?.subscription_type;

  if (loading) {
    return (
      <div className="bg-white p-6 rounded-xl shadow border border-gray-100 flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-2 border-t-blue-600 border-blue-200 rounded-full animate-spin mb-4"></div>
        <p className="text-gray-500">Chargement des annonces...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white p-6 rounded-xl shadow border border-gray-100">
        <p className="text-red-500 text-center">{error}</p>
      </div>
    );
  }

  if (!announcements || announcements.length === 0) {
    return (
      <div className="bg-white p-6 rounded-xl shadow border border-gray-100 text-center">
        <FaTag className="w-10 h-10 text-gray-300 mx-auto mb-3" />
        <h3 className="text-lg font-semibold text-gray-700 mb-2">Aucune annonce</h3>
        <p className="text-gray-500">Il n'y a pas d'annonces à afficher pour le moment.</p>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 rounded-xl shadow border border-gray-100">
      <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
        <FaTag className="mr-2 text-indigo-600" />
        Annonces et promotions
      </h2>

      <div className="grid gap-4 md:grid-cols-2">
        {announcements.map((announcement) => {
          // Parse images
          let images = [];
          try {
            images = announcement.images
              ? typeof announcement.images === "string"
                ? JSON.parse(announcement.images)
                : announcement.images
              : [];
          } catch (error) {
            console.error("Error parsing images:", error);
            images = [];
          }

          const currentImageIndex = currentImages[announcement.id] || 0;

          return (
            <div
              key={announcement.id}
              className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-all bg-gradient-to-br from-white to-blue-50"
            >
              {/* Images Section - Show all images in a small grid */}
              {images && images.length > 0 && (
                <div className="mb-3">
                  {images.length === 1 ? (
                    <div className="rounded-lg overflow-hidden">
                      <img
                        src={resolveImageUrl(images[0])}
                        alt={`${announcement.title} - Image`}
                        className="w-full h-32 object-cover"
                        onError={(e) => {
                          e.target.src = "/placeholder-image.png";
                          e.target.onerror = null;
                        }}
                      />
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-1 rounded-lg overflow-hidden">
                      {images.slice(0, 6).map((image, index) => (
                        <div key={index} className="relative">
                          <img
                            src={resolveImageUrl(image)}
                            alt={`${announcement.title} - Image ${index + 1}`}
                            className="w-full h-20 object-cover"
                            onError={(e) => {
                              e.target.src = "/placeholder-image.png";
                              e.target.onerror = null;
                            }}
                          />
                          {index === 5 && images.length > 6 && (
                            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                              <span className="text-white text-xs font-medium">
                                +{images.length - 6}
                              </span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-between items-start">
                <h3 className="font-semibold text-blue-800">{announcement.title}</h3>
                {announcement.pourcentage_reduction > 0 && (
                  <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-medium flex items-center">
                    <FaPercentage className="mr-1" />
                    -{announcement.pourcentage_reduction}%
                  </span>
                )}
              </div>
              
              <p className="text-sm text-gray-600 mt-2">{announcement.description}</p>
              
              {/* Price Section */}
              {announcement.price && (
                <div className="mt-3">
                  <div className="flex items-center mb-2">
                    <FaMoneyBillWave className="mr-2 text-green-600" />
                    <span className="text-lg font-bold text-gray-800">
                      {announcement.price} MAD
                    </span>
                  </div>
                  
                  {!isSubscribed && announcement.pourcentage_reduction > 0 && (
                    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-2">
                      <div className="flex items-center">
                        <FaCrown className="mr-2 text-blue-600" />
                        <span className="text-xs text-blue-800 font-medium">
                          Abonnez-vous pour bénéficier de {announcement.pourcentage_reduction}% de réduction
                        </span>
                      </div>
                    </div>
                  )}
                  
                  {isSubscribed && announcement.pourcentage_reduction > 0 && (
                    <div className="flex items-center space-x-2">
                      <span className="text-lg font-bold text-green-600">
                        {(announcement.price * (1 - announcement.pourcentage_reduction / 100)).toFixed(2)} MAD
                      </span>
                      <span className="text-sm text-gray-500 line-through">
                        {announcement.price} MAD
                      </span>
                      <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-medium">
                        -{announcement.pourcentage_reduction}% abonné
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Contact Information */}
              <div className="mt-3 space-y-1">
                {announcement.phone && (
                  <div className="flex items-center text-xs text-gray-600">
                    <FaPhone className="mr-2 text-blue-500" />
                    <span>{announcement.phone}</span>
                  </div>
                )}
                {announcement.email && (
                  <div className="flex items-center text-xs text-gray-600">
                    <FaEnvelope className="mr-2 text-blue-500" />
                    <span>{announcement.email}</span>
                  </div>
                )}
                {announcement.address && (
                  <div className="flex items-center text-xs text-gray-600">
                    <FaMapMarkerAlt className="mr-2 text-blue-500" />
                    <span>{announcement.address}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between mt-3">
                <div className="flex items-center text-xs text-gray-500">
                  <FaStethoscope className="mr-1" />
                  <span>Dr. {announcement.doctor?.name || announcement.doctor_id}</span>
                </div>
                {announcement.created_at && (
                  <div className="text-xs text-gray-400 flex items-center">
                    <FaCalendarAlt className="mr-1" />
                    {new Date(announcement.created_at).toLocaleDateString("fr-FR")}
                  </div>
                )}
              </div>

              {/* Book Appointment Button */}
              <div className="mt-4 pt-3 border-t border-gray-200">
                {/* QR Code Message */}
                {isSubscribed && announcement.pourcentage_reduction > 0 && (
                  <div className="mb-3 p-3 bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                        <svg className="w-4 h-4 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M3 4a1 1 0 011-1h3a1 1 0 011 1v3a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 13a1 1 0 011-1h3a1 1 0 011 1v3a1 1 0 01-1 1H4a1 1 0 01-1-1v-3zM13 3a1 1 0 00-1 1v3a1 1 0 001 1h3a1 1 0 001-1V4a1 1 0 00-1-1h-3zM11 13a1 1 0 011-1h3a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-3z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-green-800">
                          Présentez votre QR code au médecin
                        </p>
                        <p className="text-xs text-green-600">
                          Pour bénéficier de votre réduction de {announcement.pourcentage_reduction}%
                        </p>
                      </div>
                    </div>
                  </div>
                )}
                
                <button
                  onClick={() => bookAppointment(announcement)}
                  disabled={bookingLoading[announcement.id]}
                  className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 py-3 rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg"
                >
                  {bookingLoading[announcement.id] ? (
                    <>
                      <FaSpinner className="animate-spin" />
                      <span>Réservation...</span>
                    </>
                  ) : (
                    <>
                      <FaClock />
                      <span>Prendre RDV</span>
                      {announcement.price && (
                        <span className="ml-2 bg-white/20 px-2 py-1 rounded text-xs">
                          {isSubscribed && announcement.pourcentage_reduction > 0 
                            ? `${(announcement.price * (1 - announcement.pourcentage_reduction / 100)).toFixed(2)} MAD`
                            : `${announcement.price} MAD`
                          }
                        </span>
                      )}
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default AnnouncementsFeed;
