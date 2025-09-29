import {
  MdLocationOn,
  MdEmail,
  MdLock,
  MdPhone,
  MdAccessTime,
  MdMedicalServices,
} from "react-icons/md";
import {
  AiOutlineFileText,
  AiOutlinePlus,
  AiOutlineMinus,
  AiOutlineCheckCircle,
  AiOutlineDelete,
  AiOutlineUpload,
  AiOutlineIdcard,
} from "react-icons/ai";
import {
  BiLoaderAlt,
  BiBuildings,
  BiUserPlus,
  BiCalendar,
} from "react-icons/bi";
import {
  FaArrowLeft,
  FaUser,
  FaAllergies,
  FaUserPlus,
  FaStethoscope,
  FaHospital,
  FaUserMd,
  FaCheckCircle,
  FaArrowRight,
  FaNotesMedical,
  FaGraduationCap,
  FaBriefcase,
  FaIdCard,
  FaTrash,
  FaCreditCard,
  FaBus,
  FaInfoCircle,
  FaCalendarAlt,
  FaPhoneAlt,
  FaUserCheck,
} from "react-icons/fa";
import {
  BsInfoCircleFill,
  BsCheckCircleFill,
  BsExclamationCircleFill,
} from "react-icons/bs";
import { GiMedicalDrip, GiMedicines } from "react-icons/gi";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useLocation } from "react-router-dom";
import React, { useState, useEffect, useMemo, useRef } from "react";
import api from "./api";

const categoryInfo = {
  particulier: {
    title: "Particulier",
    description: "Pour les patients et particuliers",
    color: "from-blue-500 to-blue-600",
    icon: <FaUser className="text-xl" />,
  },
  professionnel_sante: {
    title: "Professionnel de santé",
    description: "Médecins, kinés, psychologues, etc.",
    color: "from-green-500 to-green-600",
    icon: <FaUserMd className="text-xl" />,
  },
  organisation: {
    title: "Organisation",
    description: "Cliniques, pharmacies, laboratoires, etc.",
    color: "from-purple-500 to-purple-600",
    icon: <FaHospital className="text-xl" />,
  },
};

const roleCategories = {
  professionnel_sante: [
    { id: 2, name: "medecin", title: "Médecin" },
    { id: 3, name: "kine", title: "Kinésithérapeute" },
    { id: 4, name: "orthophoniste", title: "Orthophoniste" },
    { id: 5, name: "psychologue", title: "Psychologue" },
  ],
  organisation: [
    { id: 6, name: "clinique", title: "Clinique" },
    { id: 7, name: "pharmacie", title: "Pharmacie" },
    { id: 8, name: "parapharmacie", title: "Parapharmacie" },
    { id: 9, name: "labo_analyse", title: "Laboratoire d'analyses" },
    { id: 10, name: "centre_radiologie", title: "Centre de radiologie" },
  ],
};


function Auth({ allowedCategories = null }) {
  const location = useLocation();
  const [step, setStep] = useState("login");
  const [tab, setTab] = useState("login");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedRole, setSelectedRole] = useState(null);
  const [loading, setLoading] = useState(false);
  const [medicalInfoOpen, setMedicalInfoOpen] = useState({
    allergies: false,
    chronic: false,
  });

  // Ensure default hours are present when entering profile step for pros and orgs
  useEffect(() => {
    if (step === "profile" && (selectedCategory === "professionnel_sante" || selectedCategory === "organisation")) {
      setRegisterForm((prev) => {
        const updates = {};
        if (!prev.horaire_start) updates.horaire_start = "08:00";
        if (!prev.horaire_end) updates.horaire_end = "18:00";
        return Object.keys(updates).length ? { ...prev, ...updates } : prev;
      });
    }
  }, [step, selectedCategory]);
  const [selectedTimeSlots, setSelectedTimeSlots] = useState([]);
  const [loginForm, setLoginForm] = useState({
    email: "",
    password: "",
  });
  const [registerForm, setRegisterForm] = useState({
    email: "",
    password: "",
    password_confirmation: "",
    name: "",
    phone: "",
    role_id: null,
    age: "",
    gender: "",
    blood_type: "",
    allergies: [],
    chronic_diseases: [],
    specialty: [],
    other_specialty: "",
    horaire_start: "08:00",
    horaire_end: "18:00",
    adresse: "",
    ville: "",
    nom_etablissement: "",
    responsable_name: "",
    services: [],
    other_service: "",
    // CV fields for healthcare professionals
    presentation: "",
    carte_professionnelle: null,
    diplomes: [],
    experiences: [],
    imgs: [],
    // Organization profile fields
    org_presentation: "",
    services_description: "",
    additional_info: "",
    clinic_presentation: "",
    clinic_services_description: "",
    // New profile fields
    moyens_paiement: [],
    moyens_transport: [],
    informations_pratiques: "",
    jours_disponibles: [],
    contact_urgence: "",
    rdv_patients_suivis_uniquement: false,
    numero_carte_professionnelle: ""
  });

  // Validation states - only shown after form submission attempt
  const [formErrors, setFormErrors] = useState({});
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  
  // Development mode - disabled for production
  const isDevelopment = false;

  const bloodTypes = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

  const allergyOptions = [
    "Aucune",
    "Pollens",
    "Acariens",
    "Moisissures",
    "Animaux",
    "Aliments",
    "Autres",
  ];

  const chronicDiseaseOptions = [
    "Aucune",
    "Diabète",
    "Hypertension",
    "Asthme",
    "Maladie cardiaque",
    "Cancer",
    "Thyroïde", // Add this option
    "Autres",
  ];

  const specialtyOptions = {
    medecin: [
      "Médecine générale",
      "Pédiatrie",
      "Gynécologie",
      "Dermatologie",
      "Psychiatrie",
      "Autres",
    ],
    kine: [
      "Kinésithérapie respiratoire",
      "Kinésithérapie orthopédique",
      "Kinésithérapie neurologique",
      "Autres",
    ],
    orthophoniste: ["Orthophonie", "Autres"],
    psychologue: ["Psychologie clinique", "Psychologie du travail", "Autres"],
  };

  const serviceOptions = {
    clinique: [
      "Consultations médicales",
      "Chirurgie ambulatoire",
      "Imagerie médicale",
      "Analyses biologiques",
      "Urgences",
      "Hospitalisation",
      "Autres",
    ],
    pharmacie: [
      "Médicaments sur ordonnance",
      "Médicaments sans ordonnance",
      "Parapharmacie",
      "Conseil pharmaceutique",
      "Préparations magistrales",
      "Matériel médical",
      "Autres",
    ],
    parapharmacie: [
      "Produits de beauté",
      "Compléments alimentaires",
      "Produits d'hygiène",
      "Matériel médical",
      "Produits bébé",
      "Cosmétiques",
      "Autres",
    ],
    labo_analyse: [
      "Analyses sanguines",
      "Analyses urinaires",
      "Microbiologie",
      "Biochimie",
      "Hématologie",
      "Immunologie",
      "Autres",
    ],
    centre_radiologie: [
      "Radiographie",
      "Échographie",
      "Scanner (CT)",
      "IRM",
      "Mammographie",
      "Doppler",
      "Autres",
    ],
  };

  const timeSlots = [
    "08:00-09:00",
    "09:00-10:00",
    "10:00-11:00",
    "11:00-12:00",
    "14:00-15:00",
    "15:00-16:00",
    "16:00-17:00",
    "17:00-18:00",
  ];

  // Derive a human-friendly role title for the header
  const roleTitle = useMemo(() => {
    try {
      if (selectedRole?.title) return selectedRole.title;
      const name = selectedRole?.name;
      if (!name) return '';
      const lookup = {
        medecin: 'Médecin',
        kine: 'Kinésithérapeute',
        orthophoniste: 'Orthophoniste',
        psychologue: 'Psychologue',
        clinique: 'Clinique',
        pharmacie: 'Pharmacie',
        parapharmacie: 'Parapharmacie',
        labo_analyse: "Laboratoire d'analyses",
        centre_radiologie: 'Centre de radiologie',
        patient: 'Patient',
      };
      if (lookup[name]) return lookup[name];
      const arr = roleCategories[selectedCategory] || [];
      const found = arr.find((r) => r.name === name);
      if (found?.title) return found.title;
      return name.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    } catch (_) {
      return '';
    }
  }, [selectedRole, selectedCategory]);

  // Validation functions
  const validateEmail = (email) => {
    const re =
      /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
    return re.test(String(email).toLowerCase());
  };

  const validatePassword = (password) => {
    // Check minimum length
    if (password.length < 8) return false;
    
    // Check for at least one lowercase letter
    if (!/[a-z]/.test(password)) return false;
    
    // Check for at least one uppercase letter
    if (!/[A-Z]/.test(password)) return false;
    
    // Check for at least one digit
    if (!/\d/.test(password)) return false;
    
    // Check for at least one special character
    if (!/[@$!%*?&]/.test(password)) return false;
    
    return true;
  };

  const validatePasswordMatch = (password, confirmation) => {
    return password === confirmation;
  };

  const validatePhone = (phone) => {
    const re = /^[0-9]{10,15}$/;
    return re.test(String(phone));
  };

  const validateForm = (isLogin = false) => {
    const errors = {};

    if (isLogin) {
      if (!loginForm.email) errors.email = "L'email est requis";
      else if (!validateEmail(loginForm.email))
        errors.email = "Format d'email invalide";

      if (!loginForm.password) errors.password = "Le mot de passe est requis";

      return errors;
    } else {
      // Registration validation
      if (!registerForm.email) errors.email = "L'email est requis";
      else if (!validateEmail(registerForm.email))
        errors.email = "Format d'email invalide";

      if (!registerForm.password)
        errors.password = "Le mot de passe est requis";
      else if (!validatePassword(registerForm.password))
        errors.password = "Le mot de passe doit contenir au moins 8 caractères, une lettre majuscule, une lettre minuscule, un chiffre et un caractère spécial (@$!%*?&)";

      if (!registerForm.password_confirmation)
        errors.password_confirmation =
          "La confirmation du mot de passe est requise";
      else if (
        !validatePasswordMatch(
          registerForm.password,
          registerForm.password_confirmation
        )
      ) {
        errors.password_confirmation = "Les mots de passe ne correspondent pas";
      }

      if (!registerForm.phone)
        errors.phone = "Le numéro de téléphone est requis";
      else if (!validatePhone(registerForm.phone))
        errors.phone = "Format de téléphone invalide";

      if (!selectedCategory)
        errors.category = "Veuillez sélectionner une catégorie";

      return errors;
    }
  };

  const validateProfileForm = () => {
    const errors = {};

    if (selectedRole?.name === "patient") {
      if (!registerForm.name) errors.name = "Le nom est requis";
      if (!registerForm.age) errors.age = "L'âge est requis";
      if (!registerForm.gender) errors.gender = "Le genre est requis";
    } else if (selectedCategory === "professionnel_sante") {
      if (!registerForm.name) errors.name = "Le nom est requis";
      if (!registerForm.specialty || registerForm.specialty.length === 0) {
        errors.specialty = "Veuillez sélectionner au moins une spécialité";
      }
      // Require professional card number (upload is optional)
      if (!registerForm.numero_carte_professionnelle || String(registerForm.numero_carte_professionnelle).trim() === "") {
        errors.numero_carte_professionnelle = "Le numéro de carte professionnelle est obligatoire";
      }
      if (
        registerForm.specialty?.includes("Autres") &&
        !registerForm.other_specialty
      ) {
        errors.other_specialty = "Veuillez préciser votre spécialité";
      }
      if (!registerForm.experience_years)
        errors.experience_years = "Les années d'expérience sont requises";
      if (!registerForm.adresse) errors.adresse = "L'adresse est requise";
      if (!registerForm.ville) errors.ville = "La ville est requise";
      if (!registerForm.horaire_start || !registerForm.horaire_end)
        errors.horaire_start = "Les horaires sont requis";
    } else if (selectedCategory === "organisation") {
      if (!registerForm.nom_etablissement)
        errors.nom_etablissement = "Le nom de l'établissement est requis";
      if (!registerForm.responsable_name)
        errors.responsable_name = "Le nom du responsable est requis";
      if (!registerForm.adresse) errors.adresse = "L'adresse est requise";
      if (!registerForm.ville) errors.ville = "La ville est requise";

      // Add services validation for specific organization types
      if (
        ["clinique", "labo_analyse", "centre_radiologie"].includes(
          selectedRole?.name
        )
      ) {
        if (!registerForm.services || registerForm.services.length === 0) {
          errors.services = "Veuillez sélectionner au moins un service";
        }
        if (
          registerForm.services?.includes("Autres") &&
          !registerForm.other_service
        ) {
          errors.other_service = "Veuillez préciser le service personnalisé";
        }
      }

      // Horaires validation
      if (!registerForm.horaire_start)
        errors.horaire_start = "L'heure d'ouverture est requise";
      if (!registerForm.horaire_end)
        errors.horaire_end = "L'heure de fermeture est requise";
    }

    return errors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setRegisterForm((prev) => {
      const newState = { ...prev, [name]: value };

      // Auto-update name when responsable_name changes for organisations
      if (name === "responsable_name" && selectedCategory === "organisation") {
        newState.name = value;
      }

      return newState;
    });

    // If form was previously submitted with errors, update validation in real-time
    if (attemptedSubmit && formErrors[name]) {
      const updatedErrors = { ...formErrors };
      delete updatedErrors[name];
      setFormErrors(updatedErrors);
    }
  };

  const handleSelectChange = (name, value) => {
    setRegisterForm((prev) => ({ ...prev, [name]: value }));

    // Clear error if exists
    if (attemptedSubmit && formErrors[name]) {
      const updatedErrors = { ...formErrors };
      delete updatedErrors[name];
      setFormErrors(updatedErrors);
    }
  };

  const handleMultipleSelect = (name, value) => {
    setRegisterForm((prev) => {
      // Initialize as empty array if field doesn't exist or is not an array
      const currentValues = Array.isArray(prev[name]) ? prev[name] : [];
      
      // If "Aucune" is selected
      if (value === "Aucune") {
        // If it's already selected, clear it
        if (currentValues.includes("Aucune") && currentValues.length === 1) {
          return { ...prev, [name]: [] };
        }
        // Otherwise, select ONLY "Aucune" and clear all others
        return { ...prev, [name]: ["Aucune"] };
      }

      // If any other option is selected
      const newValues = [...currentValues].filter((v) => v !== "Aucune"); // Remove "Aucune"

      // Toggle the selected value
      const index = newValues.indexOf(value);
      if (index === -1) {
        newValues.push(value);
      } else {
        newValues.splice(index, 1);
      }

      // If nothing is selected, default back to "Aucune"
      if (newValues.length === 0) {
        return { ...prev, [name]: ["Aucune"] };
      }

      return { ...prev, [name]: newValues };
    });
  };

  const handleTimeSlotToggle = (slot) => {
    // This function is no longer needed since we use horaire_start/horaire_end directly
    // Keeping for backward compatibility but not used
  };


  const handleEmailPasswordSubmit = async (e, isLogin) => {
    e.preventDefault();

    // Validate form first
    const errors = validateForm(isLogin);
    setFormErrors(errors);
    setAttemptedSubmit(true);

    // If there are errors, don't proceed
    if (Object.keys(errors).length > 0) {
      // Show toast for the first error
      const firstError = Object.values(errors)[0];
      toast.error(firstError, {
        icon: <BsExclamationCircleFill className="text-red-500" />,
      });
      return;
    }

    setLoading(true);

    try {
      if (isLogin) {
        // LOGIN
        const res = await api.post("/login", {
          email: loginForm.email,
          password: loginForm.password,
        });

        localStorage.setItem("token", res.data.token);
        // Persist full user object for headers/navbars across pages
        try {
          localStorage.setItem("user", JSON.stringify(res.data.user));
        } catch (_) {}

        toast.success("Connexion réussie !", {
          icon: <BsCheckCircleFill className="text-green-500" />,
        });

        // Redirect after successful login
        setTimeout(() => {
          // Get role from backend response
          const roleName =
            res.data.user.role?.name || res.data.user.role_name || "";

          // If a safe 'next' parameter is present and user is a patient, honor it
          try {
            const params = new URLSearchParams(location.search || "");
            const nextParam = params.get("next");
            const isSafe = typeof nextParam === 'string' && nextParam.startsWith('/') && !nextParam.startsWith('//');
            if (roleName === 'patient' && isSafe) {
              window.location.href = nextParam;
              return;
            }
          } catch (_) {}

          if (res.data.user.id === 11) {
            window.location.href = "/admin";
          } else if (
            ["medecin", "kine", "orthophoniste", "psychologue"].includes(
              roleName
            )
          ) {
            window.location.href = "/doc";
          } else if (roleName === "patient") {
            window.location.href = "/recherche";
          } else if (
            ["clinique", "pharmacie", "parapharmacie", "labo_analyse", "centre_radiologie"].includes(
              roleName
            )
          ) {
            window.location.href = "/doc";
          } else {
            window.location.href = "/";
          }
        }, 1500);
      } else {
        // For registration, check email and phone availability first
        try {
          await api.post("/check-availability", {
            email: registerForm.email,
            phone: registerForm.phone,
          });

          // If validation passes, proceed to next step
          if (selectedCategory === "particulier") {
            setSelectedRole({ id: 1, name: "patient", title: "Patient" });
            setStep("profile");
          } else {
            setStep("role");
          }
        } catch (validationError) {
          if (validationError.response && validationError.response.status === 422) {
            const validationErrors = validationError.response.data.errors;
            setFormErrors(validationErrors);
            
            // Show the first validation error
            const firstError = Object.values(validationErrors)[0];
            toast.error(firstError, {
              icon: <BsExclamationCircleFill className="text-red-500" />,
            });
          } else {
            toast.error("Erreur lors de la vérification des données", {
              icon: <BsExclamationCircleFill className="text-red-500" />,
            });
          }
          return;
        }
      }
    } catch (error) {
      console.error("Authentication error:", error);

      if (error.response) {
        if (error.response.status === 401) {
          toast.error("Email ou mot de passe incorrect", {
            icon: <BsExclamationCircleFill className="text-red-500" />,
          });
        } else if (error.response.status === 422) {
          // Validation errors from backend
          const errorMsg =
            error.response.data.message ||
            (error.response.data.errors
              ? Object.values(error.response.data.errors).flat().join(" ")
              : "Erreur de validation");

          toast.error(errorMsg, {
            icon: <BsExclamationCircleFill className="text-red-500" />,
          });
        } else {
          toast.error("Une erreur est survenue", {
            icon: <BsExclamationCircleFill className="text-red-500" />,
          });
        }
      } else {
        toast.error("Problème de connexion au serveur", {
          icon: <BsExclamationCircleFill className="text-red-500" />,
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (newTab) => {
    setTab(newTab);
    // Reset form errors when switching tabs
    setFormErrors({});
    setAttemptedSubmit(false);
  };

  const handleCategorySelect = (category) => {
    setSelectedCategory(category);
    if (category === "particulier") {
      setSelectedRole({ id: 1, name: "patient", title: "Patient" });
    }

    // Clear category error if exists
    if (attemptedSubmit && formErrors.category) {
      const updatedErrors = { ...formErrors };
      delete updatedErrors.category;
      setFormErrors(updatedErrors);
    }
  };

  const handleRoleSelect = (role) => {
    setSelectedRole(role);
    setStep("profile");
  };

  const handleBackFromRole = () => {
    setStep("login");
    setTab("register");
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();

    // Validate profile form
    const errors = validateProfileForm();
    setFormErrors(errors);
    setAttemptedSubmit(true);

    // If there are errors, don't proceed
    if (Object.keys(errors).length > 0) {
      // Show toast for the first error
      const firstError = Object.values(errors)[0];
      toast.error(firstError, {
        icon: <BsExclamationCircleFill className="text-red-500" />,
      });
      return;
    }

    setLoading(true);

    // Display loading toast with auto-dismiss after 10 seconds
    const loadingToastId = toast.loading(
      "Création de votre compte en cours...",
      {
        autoClose: 10000, // 10 seconds
      }
    );

    // Auto-dismiss loading toast after 10 seconds as backup
    let timeoutId = setTimeout(() => {
      toast.dismiss(loadingToastId);
      if (loading) {
        setLoading(false);
        toast.error("La requête a pris trop de temps. Veuillez réessayer.", {
          icon: <BsExclamationCircleFill className="text-red-500" />,
        });
      }
    }, 10000);

    try {
      const formData = new FormData();

      // Add common fields
      // For clinics, set name to be the same as responsable_name if not provided
      if (
        selectedRole.name === "clinique" &&
        !registerForm.name &&
        registerForm.responsable_name
      ) {
        formData.append("name", registerForm.responsable_name);
      } else {
        formData.append("name", registerForm.name);
      }

      formData.append("email", registerForm.email);
      formData.append("password", registerForm.password);
      formData.append(
        "password_confirmation",
        registerForm.password_confirmation || registerForm.password
      );
      formData.append("phone", registerForm.phone);
      formData.append("role_id", selectedRole.id);

      // Add role specific data
      if (selectedRole.name === "patient") {
        // Patient specific fields remain unchanged
        formData.append("age", registerForm.age);
        formData.append("gender", (registerForm.gender || "").toLowerCase());
        formData.append("blood_type", registerForm.blood_type || "");
        formData.append(
          "allergies",
          JSON.stringify(registerForm.allergies || [])
        );
        formData.append(
          "chronic_diseases",
          JSON.stringify(registerForm.chronic_diseases || [])
        );
      } else if (
        ["medecin", "kine", "orthophoniste", "psychologue"].includes(
          selectedRole.name
        )
      ) {
        // Handle specialty with "Autres" option
        let specialties = [...(registerForm.specialty || [])];

        if (specialties.includes("Autres") && registerForm.other_specialty) {
          // Remove "Autres" and add the custom specialty instead
          specialties = specialties.filter((s) => s !== "Autres");
          specialties.push(registerForm.other_specialty);
        }

        // For all healthcare professionals, use the same field name for consistency
        formData.append("specialty", JSON.stringify(specialties));

        formData.append(
          "experience_years",
          registerForm.experience_years || ""
        );
        formData.append("horaire_start", registerForm.horaire_start || "");
        formData.append("horaire_end", registerForm.horaire_end || "");
        
        // Ensure presentation and CV fields are persisted for professionals
        formData.append("presentation", registerForm.presentation || "");
        // Diplômes and experiences must be JSON strings (arrays)
        try {
          const diplList = Array.isArray(registerForm.diplomes) ? registerForm.diplomes : [];
          formData.append("diplomes", JSON.stringify(diplList));
        } catch (_) {
          formData.append("diplomes", JSON.stringify([]));
        }
        try {
          const expList = Array.isArray(registerForm.experiences) ? registerForm.experiences : [];
          formData.append("experiences", JSON.stringify(expList));
        } catch (_) {
          formData.append("experiences", JSON.stringify([]));
        }
        // Professional card number (required by validation UI)
        formData.append("numero_carte_professionnelle", registerForm.numero_carte_professionnelle || "");
        // Optional: upload professional card file if provided
        if (registerForm.carte_professionnelle) {
          try { formData.append("carte_professionnelle", registerForm.carte_professionnelle); } catch (_) {}
        }

        // Organization profile fields for healthcare professionals
        formData.append("org_presentation", registerForm.org_presentation || "");
        formData.append("services_description", registerForm.services_description || "");
        formData.append("additional_info", registerForm.additional_info || "");
        formData.append("adresse", registerForm.adresse || "");
        formData.append("ville", registerForm.ville || "");

      } else if (
        [
          "clinique",
          "pharmacie",
          "parapharmacie",
          "labo_analyse",
          "centre_radiologie",
        ].includes(selectedRole.name)
      ) {
        // Organization specific fields
        formData.append("nom_etablissement", registerForm.nom_etablissement || "");
        formData.append("responsable_name", registerForm.responsable_name || "");
        formData.append("adresse", registerForm.adresse || "");
        formData.append("ville", registerForm.ville || "");

        // Handle services with "Autres" option
        let services = [...(registerForm.services || [])];

        if (services.includes("Autres") && registerForm.other_service) {
          // Remove "Autres" and add the custom service instead
          services = services.filter((s) => s !== "Autres");
          services.push(registerForm.other_service);
        }

        formData.append("services", JSON.stringify(services));

        // Include other_service as a separate field
        if (registerForm.other_service) {
          formData.append("other_service", registerForm.other_service);
        }

        // Organization profile fields
        formData.append("services_description", registerForm.services_description || "");
        formData.append("additional_info", registerForm.additional_info || "");
        formData.append("description", registerForm.description || "");
        
        // Add horaires for organizations
        formData.append("horaire_start", registerForm.horaire_start || "");
        formData.append("horaire_end", registerForm.horaire_end || "");
        
        // Add organization-specific fields based on database schema
        if (selectedRole.name === "clinique") {
          // Debug logging for clinic registration
          console.log("=== CLINIC REGISTRATION DATA ===");
          console.log("Selected Role:", selectedRole);
          console.log("Register Form State:", registerForm);
          console.log("Specific fields being sent:");
          console.log("- nom_clinique:", registerForm.nom_etablissement || registerForm.name || "");
          console.log("- responsable_name:", registerForm.responsable_name || "");
          console.log("- clinic_presentation:", registerForm.clinic_presentation || "");
          console.log("- clinic_services_description:", registerForm.clinic_services_description || "");
          console.log("- services_description:", registerForm.services_description || "");
          console.log("================================");
          
          formData.append("nom_clinique", registerForm.nom_etablissement || registerForm.name || "");
          formData.append("responsable_name", registerForm.responsable_name || "");
          
          // Add all clinic profile fields
          formData.append("services_description", registerForm.services_description || "");
          formData.append("additional_info", registerForm.additional_info || "");
          formData.append("informations_pratiques", registerForm.informations_pratiques || "");
          formData.append("contact_urgence", registerForm.contact_urgence || "");
          // Map common fields as fallback so clinics always receive values
          formData.append(
            "clinic_presentation",
            registerForm.clinic_presentation || registerForm.org_presentation || ""
          );
          formData.append(
            "clinic_services_description",
            registerForm.clinic_services_description || registerForm.services_description || ""
          );
          
          // Add array fields for clinic
          if (registerForm.moyens_paiement && registerForm.moyens_paiement.length > 0) {
            registerForm.moyens_paiement.forEach((payment, index) => {
              formData.append(`moyens_paiement[${index}]`, payment);
            });
          }
          
          if (registerForm.moyens_transport && registerForm.moyens_transport.length > 0) {
            registerForm.moyens_transport.forEach((transport, index) => {
              formData.append(`moyens_transport[${index}]`, transport);
            });
          }
          
          if (registerForm.jours_disponibles && registerForm.jours_disponibles.length > 0) {
            registerForm.jours_disponibles.forEach((jour, index) => {
              formData.append(`jours_disponibles[${index}]`, jour);
            });
          }
        } else if (selectedRole.name === "pharmacie") {
          formData.append("nom_pharmacie", registerForm.nom_etablissement || registerForm.name || "");
          formData.append("gerant_name", registerForm.responsable_name || "");
          
          // Add all pharmacie profile fields
          formData.append("description", registerForm.description || "");
          formData.append("org_presentation", registerForm.org_presentation || "");
          formData.append("services_description", registerForm.services_description || "");
          formData.append("additional_info", registerForm.additional_info || "");
          formData.append("informations_pratiques", registerForm.informations_pratiques || "");
          formData.append("contact_urgence", registerForm.contact_urgence || "");
          formData.append("guard", registerForm.guard ? "1" : "0");
          
          // Add array fields for pharmacie
          if (registerForm.moyens_paiement && registerForm.moyens_paiement.length > 0) {
            registerForm.moyens_paiement.forEach((payment, index) => {
              formData.append(`moyens_paiement[${index}]`, payment);
            });
          }
          if (registerForm.moyens_transport && registerForm.moyens_transport.length > 0) {
            registerForm.moyens_transport.forEach((transport, index) => {
              formData.append(`moyens_transport[${index}]`, transport);
            });
          }
          if (registerForm.jours_disponibles && registerForm.jours_disponibles.length > 0) {
            registerForm.jours_disponibles.forEach((jour, index) => {
              formData.append(`jours_disponibles[${index}]`, jour);
            });
          }
        } else if (selectedRole.name === "parapharmacie") {
          formData.append("nom_parapharmacie", registerForm.nom_etablissement || registerForm.name || "");
          formData.append("gerant_name", registerForm.responsable_name || "");
          
          // Add all parapharmacie profile fields
          formData.append("description", registerForm.description || "");
          formData.append("org_presentation", registerForm.org_presentation || "");
          formData.append("services_description", registerForm.services_description || "");
          formData.append("additional_info", registerForm.additional_info || "");
          formData.append("informations_pratiques", registerForm.informations_pratiques || "");
          formData.append("contact_urgence", registerForm.contact_urgence || "");
          formData.append("guard", registerForm.guard ? "1" : "0");
          
          // Add array fields for parapharmacie
          if (registerForm.moyens_paiement && registerForm.moyens_paiement.length > 0) {
            registerForm.moyens_paiement.forEach((payment, index) => {
              formData.append(`moyens_paiement[${index}]`, payment);
            });
          }
          if (registerForm.moyens_transport && registerForm.moyens_transport.length > 0) {
            registerForm.moyens_transport.forEach((transport, index) => {
              formData.append(`moyens_transport[${index}]`, transport);
            });
          }
          if (registerForm.jours_disponibles && registerForm.jours_disponibles.length > 0) {
            registerForm.jours_disponibles.forEach((jour, index) => {
              formData.append(`jours_disponibles[${index}]`, jour);
            });
          }
        } else if (selectedRole.name === "labo_analyse") {
          formData.append("nom_labo", registerForm.nom_etablissement || registerForm.name || "");
          formData.append("gerant_name", registerForm.responsable_name || "");
          
          // Add all labo_analyse profile fields
          formData.append("org_presentation", registerForm.org_presentation || "");
          formData.append("services_description", registerForm.services_description || "");
          formData.append("additional_info", registerForm.additional_info || "");
          formData.append("informations_pratiques", registerForm.informations_pratiques || "");
          formData.append("contact_urgence", registerForm.contact_urgence || "");
          
          // Add array fields for labo_analyse
          if (registerForm.moyens_paiement && registerForm.moyens_paiement.length > 0) {
            registerForm.moyens_paiement.forEach((payment, index) => {
              formData.append(`moyens_paiement[${index}]`, payment);
            });
          }
          if (registerForm.moyens_transport && registerForm.moyens_transport.length > 0) {
            registerForm.moyens_transport.forEach((transport, index) => {
              formData.append(`moyens_transport[${index}]`, transport);
            });
          }
          if (registerForm.jours_disponibles && registerForm.jours_disponibles.length > 0) {
            registerForm.jours_disponibles.forEach((jour, index) => {
              formData.append(`jours_disponibles[${index}]`, jour);
            });
          }
        } else if (selectedRole.name === "centre_radiologie") {
          formData.append("nom_centre", registerForm.nom_etablissement || registerForm.name || "");
          formData.append("gerant_name", registerForm.responsable_name || "");
          
          // Add all centre_radiologie profile fields
          formData.append("org_presentation", registerForm.org_presentation || "");
          formData.append("services_description", registerForm.services_description || "");
          formData.append("additional_info", registerForm.additional_info || "");
          formData.append("informations_pratiques", registerForm.informations_pratiques || "");
          formData.append("contact_urgence", registerForm.contact_urgence || "");
          
          // Add array fields for centre_radiologie
          if (registerForm.moyens_paiement && registerForm.moyens_paiement.length > 0) {
            registerForm.moyens_paiement.forEach((payment, index) => {
              formData.append(`moyens_paiement[${index}]`, payment);
            });
          }
          if (registerForm.moyens_transport && registerForm.moyens_transport.length > 0) {
            registerForm.moyens_transport.forEach((transport, index) => {
              formData.append(`moyens_transport[${index}]`, transport);
            });
          }
          if (registerForm.jours_disponibles && registerForm.jours_disponibles.length > 0) {
            registerForm.jours_disponibles.forEach((jour, index) => {
              formData.append(`jours_disponibles[${index}]`, jour);
            });
          }
        }
        
        // Add common organization fields
        formData.append("disponible", "1");
        formData.append("rating", "0");
        
        // Add additional organization fields that might be in the form
        if (registerForm.moyens_paiement && registerForm.moyens_paiement.length > 0) {
          registerForm.moyens_paiement.forEach((payment, index) => {
            formData.append(`moyens_paiement[${index}]`, payment);
          });
        }
        
        if (registerForm.moyens_transport && registerForm.moyens_transport.length > 0) {
          registerForm.moyens_transport.forEach((transport, index) => {
            formData.append(`moyens_transport[${index}]`, transport);
          });
        }
        
        formData.append("contact_urgence", registerForm.contact_urgence || "");
        
        if (registerForm.jours_disponibles && registerForm.jours_disponibles.length > 0) {
          registerForm.jours_disponibles.forEach((jour, index) => {
            formData.append(`jours_disponibles[${index}]`, jour);
          });
        }
        
        // Add establishment image if provided
        if (registerForm.etablissement_image) {
          formData.append("etablissement_image", registerForm.etablissement_image);
        }

      }

      // Add CV data for healthcare professionals
      if (["medecin", "kine", "orthophoniste", "psychologue"].includes(selectedRole.name)) {
        formData.append("presentation", registerForm.presentation || "");
        
        // Add carte professionnelle file
        if (registerForm.carte_professionnelle) {
          formData.append("carte_professionnelle", registerForm.carte_professionnelle);
        }
        
        // Add diplomes as JSON (without files for now)
        const diplomesData = registerForm.diplomes.map(diplome => ({
          annee: diplome.annee,
          universite: diplome.universite,
          nom: diplome.nom,
          fichier: diplome.fichier ? diplome.fichier.name : null
        }));
        formData.append("diplomes", JSON.stringify(diplomesData));
        
        // Add experiences as JSON
        formData.append("experiences", JSON.stringify(registerForm.experiences));

        // Add NEW PROFILE FIELDS for healthcare professionals
        formData.append("numero_carte_professionnelle", registerForm.numero_carte_professionnelle || "");

        // Send arrays directly, not as JSON strings
        if (registerForm.moyens_paiement && registerForm.moyens_paiement.length > 0) {
          registerForm.moyens_paiement.forEach((payment, index) => {
            formData.append(`moyens_paiement[${index}]`, payment);
          });
        }
        
        if (registerForm.moyens_transport && registerForm.moyens_transport.length > 0) {
          registerForm.moyens_transport.forEach((transport, index) => {
            formData.append(`moyens_transport[${index}]`, transport);
          });
        }
        
        formData.append("informations_pratiques", registerForm.informations_pratiques || "");
        
        if (registerForm.jours_disponibles && registerForm.jours_disponibles.length > 0) {
          registerForm.jours_disponibles.forEach((jour, index) => {
            formData.append(`jours_disponibles[${index}]`, jour);
          });
        }
        
        formData.append("contact_urgence", registerForm.contact_urgence || "");
        formData.append("rdv_patients_suivis_uniquement", registerForm.rdv_patients_suivis_uniquement ? "1" : "0");
      }

      

      // Add adresse for all organizations if available
      if (registerForm.adresse) {
        formData.append("adresse", registerForm.adresse);
      }

      // Add gallery images (up to 6) for all roles
      if (Array.isArray(registerForm.imgs) && registerForm.imgs.length > 0) {
        registerForm.imgs.slice(0, 6).forEach((file, idx) => {
          if (file) formData.append(`imgs[${idx}]`, file);
        });
      }


      // API request - use new organization API for organizations
      let apiEndpoint = "/register";
      if (selectedCategory === "organisation") {
        apiEndpoint = "/organizations/register";
      }
      
      const response = await api.post(apiEndpoint, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
          Accept: "application/json",
        },
      });

      if (response.status === 201 || response.status === 200) {
        // Clear timeout since request completed successfully
        clearTimeout(timeoutId);
      
        // Update loading toast to success
        toast.update(loadingToastId, {
          render: "Inscription réussie ! Redirection...",
          type: "success",
          isLoading: false,
          autoClose: 3000,
          icon: <FaCheckCircle className="text-green-500 text-xl" />,
        });

        localStorage.setItem("token", response.data.token);

        // Redirect after a short delay to show the success message
        setTimeout(() => {
          // Redirect based on role
          if (
            ["medecin", "kine", "orthophoniste", "psychologue"].includes(
              selectedRole.name
            )
          ) {
            window.location.href = "/doc";
          } else if (selectedRole.name === "patient") {
            window.location.href = "/recherche";
          } else if (
            ["clinique", "pharmacie", "parapharmacie", "labo_analyse", "centre_radiologie"].includes(
              selectedRole.name
            )
          ) {
            window.location.href = "/doc";
          } else {
            window.location.href = "/";
          }
        }, 2000);
      } else {
        throw new Error(response.data.message || "Registration failed");
      }
    } catch (error) {
      // Clear timeout since request completed (with error)
      clearTimeout(timeoutId);
      console.error("🔴 === FRONTEND ERROR DEBUG ===");
      console.error("🔴 Registration error:", error);
      console.error("🔴 Error response data:", error.response?.data);
      console.error("🔴 Error response status:", error.response?.status);
      console.error("🔴 Error response headers:", error.response?.headers);

      let errorMessage = "Une erreur est survenue lors de l'inscription";

      if (error.response) {
        console.error("🔴 Full error response:", error.response.data);
        console.error("🔴 Response data type:", typeof error.response.data);
        console.error("🔴 Response data keys:", Object.keys(error.response.data || {}));
        
        if (error.response.data.error) {
          errorMessage = error.response.data.error;
          console.error("🔴 Specific error:", error.response.data.error);
          console.error("🔴 Error line:", error.response.data.line);
          console.error("🔴 Error file:", error.response.data.file);
        } else if (error.response.data.message) {
          errorMessage = error.response.data.message;
          console.error("🔴 Error message:", error.response.data.message);
        } else if (error.response.data.errors) {
          // Format validation errors for better readability
          const errors = Object.values(error.response.data.errors).flat();
          errorMessage = errors.join("\n");
          console.error("🔴 Validation errors:", error.response.data.errors);
        }
      } else if (error.request) {
        console.error("🔴 Network error - no response received:", error.request);
      } else {
        console.error("🔴 Other error:", error.message);
      }
      console.error("🔴 === END FRONTEND ERROR DEBUG ===");

      // Update loading toast to error
      toast.update(loadingToastId, {
        render: errorMessage,
        type: "error",
        isLoading: false,
        autoClose: 5000,
        icon: <BsExclamationCircleFill className="text-red-500" />,
      });

    } finally {
      setLoading(false);
    }
  };

  const BackButton = ({ onClick }) => (
    <button
      type="button"
      onClick={onClick}
      className="absolute top-6 left-6 text-gray-500 hover:text-gray-700 flex items-center transition-colors duration-200 bg-white/80 px-3 py-2 rounded-full shadow-sm hover:shadow-md"
    >
      <FaArrowLeft className="mr-2" />
      <span className="text-sm font-medium">Retour</span>
    </button>
  );

  useEffect(() => {
    if (location.search.includes("sinscrire")) {
      setTab("register");
    }
  }, [location.search]);

  // Add this effect to automatically set name based on responsable_name for organisations
  useEffect(() => {
    if (
      selectedCategory === "organisation" &&
      registerForm.responsable_name &&
      !registerForm.name
    ) {
      setRegisterForm((prev) => ({ ...prev, name: prev.responsable_name }));
    }
  }, [selectedCategory, registerForm.responsable_name]);

  // Helper for single specialty selection
  const handleSingleSpecialtySelect = (option) => {
    setRegisterForm((prev) => ({
      ...prev,
      specialty: [option],
      other_specialty: option === "Autres" ? prev.other_specialty : "",
    }));
  };

  const profileChecklist = useMemo(() => {
    // Only count: descriptions, presentations, additional info, moyens_transport, and practical/complimentary info
    const items = [];
    const roleName = selectedRole?.name;
    if (!roleName) return items;

    // Common informational fields
    items.push({ key: 'additional_info', done: !!registerForm.additional_info });
    items.push({ key: 'informations_pratiques', done: !!registerForm.informations_pratiques });
    const mt = registerForm.moyens_transport;
    items.push({ key: 'moyens_transport', done: Array.isArray(mt) ? mt.length > 0 : !!mt });

    // Presentation/Description fields by role
    if (["medecin","kine","orthophoniste","psychologue","patient"].includes(roleName)) {
      items.push({ key: 'presentation', done: !!registerForm.presentation });
    }
    if (["clinique","pharmacie","parapharmacie","labo_analyse","centre_radiologie"].includes(roleName)) {
      if (roleName === 'clinique') {
        // Clinics don't use generic description in the registration UI; use clinic_services_description or services_description
        items.push({ key: 'services_description', done: !!(registerForm.clinic_services_description || registerForm.services_description) });
        // Presentation is satisfied by either clinic_presentation or org_presentation (UI may only show clinic_presentation)
        items.push({ key: 'presentation_org', done: !!(registerForm.clinic_presentation || registerForm.org_presentation) });
      } else {
        // Other organizations: accept either description or services_description for the "description" bucket
        items.push({ key: 'description', done: !!(registerForm.description || registerForm.services_description) });
        items.push({ key: 'org_presentation', done: !!registerForm.org_presentation });
      }
    }
    return items;
  }, [selectedRole, registerForm]);

  const profileCompletion = useMemo(() => {
    const total = profileChecklist.length;
    const complete = profileChecklist.reduce((acc, it) => acc + (it.done ? 1 : 0), 0);
    const pct = total ? Math.round((complete / total) * 100) : 0;
    return { complete, total, pct };
  }, [profileChecklist]);

  const progressCircle = useMemo(() => {
    const r = 20; // radius
    const c = 2 * Math.PI * r; // circumference
    const o = c * (1 - (profileCompletion.pct || 0) / 100); // stroke offset
    return { r, c, o };
  }, [profileCompletion]);

  const prevPctRef = useRef(0);
  const [spin, setSpin] = useState(false);
  useEffect(() => {
    const prev = prevPctRef.current || 0;
    if (profileCompletion.pct > prev) {
      setSpin(true);
      const t = setTimeout(() => setSpin(false), 600);
      prevPctRef.current = profileCompletion.pct;
      return () => clearTimeout(t);
    }
    prevPctRef.current = profileCompletion.pct;
  }, [profileCompletion.pct]);

  return (
 
    <React.Fragment>
      <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Background elements */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 via-transparent to-purple-50/50" />
      <div className="absolute top-10 left-2 w-40 h-40 sm:top-20 sm:left-20 sm:w-72 sm:h-72 bg-blue-200/20 rounded-full blur-3xl animate-pulse" />
      <div
        className="absolute bottom-10 right-2 w-56 h-56 sm:bottom-20 sm:right-20 sm:w-96 sm:h-96 bg-purple-200/20 rounded-full blur-3xl animate-pulse"
        style={{ animationDelay: "2s" }}
      />
      {/* Score widget - right side (only for professionals and organizations) */}
      {step === "profile" && selectedRole && (selectedCategory === "professionnel_sante" || selectedCategory === "organisation") && (
        <div style={{
          position: 'fixed',
          top: '80px',
          right: '32px',
          zIndex: 999999,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: '8px'
        }}>
          <div
            style={{
              position: 'relative',
              width: '64px',
              height: '64px',
              backgroundColor: 'rgba(255, 255, 255, 0.95)',
              border: '1px solid #e5e7eb',
              borderRadius: '50%',
              boxShadow: spin ? '0 12px 30px rgba(34, 197, 94, 0.4)' : '0 4px 6px rgba(0, 0, 0, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transform: spin ? 'scale(1.15)' : 'scale(1)',
              transition: 'transform 0.8s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.4s ease'
            }}
          >
            <svg viewBox="0 0 48 48" style={{ position: 'absolute', inset: '0', width: '100%', height: '100%' }}>
              <circle cx="24" cy="24" r={progressCircle.r} stroke="#e5e7eb" strokeWidth="4" fill="none" />
              <circle 
                cx="24" 
                cy="24" 
                r={progressCircle.r} 
                stroke="#16a34a" 
                strokeWidth="4" 
                fill="none" 
                strokeLinecap="round" 
                strokeDasharray={`${progressCircle.c} ${progressCircle.c}`} 
                strokeDashoffset={progressCircle.o}
                style={{ 
                  transition: 'stroke-dashoffset 0.7s ease-out, transform 2s ease-in-out',
                  transform: spin ? 'rotate(360deg)' : 'rotate(0deg)',
                  transformOrigin: 'center'
                }}
              />
            </svg>
            <span style={{ fontSize: '12px', fontWeight: '600', color: '#374151' }}>{profileCompletion.pct}%</span>
          </div>
          <div style={{
            backgroundColor: 'rgba(255, 255, 255, 0.9)',
            border: '1px solid #e5e7eb',
            borderRadius: '6px',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
            padding: '4px 8px',
            fontSize: '10px',
            lineHeight: '1.4',
            color: '#374151',
            maxWidth: '180px',
            textAlign: 'right'
          }}>
            <div>Plus vous remplissez,</div>
            <div>plus votre visibilité augmente</div>
          </div>
        </div>
      )}
      <div className="w-full max-w-lg sm:max-w-4xl relative z-10">
        {/* Login/Register Form */}
        {step === "login" && (
          <div className="bg-white/80 backdrop-blur-xl border border-white/20 rounded-2xl sm:rounded-3xl shadow-2xl p-4 sm:p-6">
            <div className="text-center mb-6">
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-1">
                Bienvenue
              </h1>
              <p className="text-gray-600 text-xs sm:text-sm">
                Connectez-vous ou créez votre compte
              </p>
            </div>

            <div className="relative mb-6 rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
              <div
                className={`absolute top-0 h-full bg-white shadow-sm transition-all duration-300 ease-out ${
                  tab === "login" ? "left-0 w-1/2" : "left-1/2 w-1/2"
                }`}
              />

              <div className="relative flex">
                <button
                  className={`flex-1 py-2 text-xs sm:py-2.5 sm:text-sm font-medium transition-all duration-300 relative z-10 ${
                    tab === "login"
                      ? "text-gray-900"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                  onClick={() => handleTabChange("login")}
                  disabled={tab === "login"}
                >
                  Se connecter
                </button>
                <button
                  className={`flex-1 py-2 text-xs sm:py-2.5 sm:text-sm font-medium transition-all duration-300 relative z-10 ${
                    tab === "register"
                      ? "text-gray-900"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                  onClick={() => handleTabChange("register")}
                  disabled={tab === "register"}
                >
                  S'inscrire
                </button>
              </div>
            </div>

            <div className="relative overflow-hidden">
              {/* Login Form */}
              <div
                className={`transition-all duration-300 ease-out ${
                  tab === "login"
                    ? "opacity-100 transform translate-x-0"
                    : "opacity-0 transform -translate-x-full absolute inset-0"
                }`}
              >
                <form
                  onSubmit={(e) => handleEmailPasswordSubmit(e, true)}
                  className="space-y-4"
                >
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center">
                      <MdEmail className="mr-2 text-blue-500" />
                      Email
                    </label>
                  <input
                    name="email"
                    type="email"
                    required
                    value={loginForm.email}
                    onChange={(e) =>
                      setLoginForm({ ...loginForm, email: e.target.value })
                    }
                    className={`w-full px-4 py-3 border ${
                      formErrors.email
                        ? "border-red-300 bg-red-50"
                        : "border-gray-200 bg-white"
                    } rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 hover:border-blue-300`}
                    placeholder="Votre email"
                  />
                  {formErrors.email && (
                    <p className="mt-1 text-sm text-red-600 flex items-center">
                      <BsExclamationCircleFill className="mr-1" />
                      {formErrors.email}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center">
                    <MdLock className="mr-2 text-blue-500" />
                    Mot de passe
                  </label>
                  <input
                    name="password"
                    type="password"
                    required
                    value={loginForm.password}
                    onChange={(e) =>
                      setLoginForm({ ...loginForm, password: e.target.value })
                    }
                    className={`w-full px-4 py-3 border ${
                      formErrors.password
                        ? "border-red-300 bg-red-50"
                        : "border-gray-200 bg-white"
                    } rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 hover:border-blue-300`}
                    placeholder="Votre mot de passe"
                  />
                  {formErrors.password && (
                    <p className="mt-1 text-sm text-red-600 flex items-center">
                      <BsExclamationCircleFill className="mr-1" />
                      {formErrors.password}
                    </p>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white font-medium rounded-xl hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <div className="flex items-center justify-center">
                      <div className="animate-spin -ml-1 mr-3 h-5 w-5 text-white">
                        {/* Removed problematic SVG */}
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full"></div>
                      </div>
                      Connexion en cours...
                    </div>
                  ) : (
                    <span className="flex items-center justify-center">
                      <FaArrowRight className="mr-2" />
                      Se connecter
                    </span>
                  )}
                </button>
              </form>
            </div>

            {/* Register Form */}
            <div
              className={`transition-all duration-300 ease-out ${
                tab === "register"
                  ? "opacity-100 transform translate-x-0"
                  : "opacity-0 transform translate-x-full absolute inset-0"
              }`}
            >
              <form
                onSubmit={(e) => handleEmailPasswordSubmit(e, false)}
                className="space-y-4"
              >
                {/* Email */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center">
                    <MdEmail className="mr-2 text-green-500" />
                    Email
                  </label>
                  <input
                    name="email"
                    type="email"
                    required
                    value={registerForm.email}
                    onChange={handleChange}
                    className={`w-full px-4 py-3 border ${
                      formErrors.email
                        ? "border-red-300 bg-red-50"
                        : "border-gray-200 bg-white"
                    } rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 hover:border-blue-300`}
                    placeholder="Votre email"
                  />
                  {formErrors.email && (
                    <p className="mt-1 text-sm text-red-600 flex items-center">
                      <BsExclamationCircleFill className="mr-1" />
                      {formErrors.email}
                    </p>
                  )}
                </div>
                {/* Phone */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center">
                    <MdPhone className="mr-2 text-green-500" />
                    Numéro de téléphone
                  </label>
                  <input
                    name="phone"
                    type="tel"
                    required
                    value={registerForm.phone}
                    onChange={handleChange}
                    className={`w-full px-4 py-3 border ${
                      formErrors.phone
                        ? "border-red-300 bg-red-50"
                        : "border-gray-200 bg-white"
                    } rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 hover:border-green-300`}
                    placeholder="Numéro de téléphone"
                  />
                  {formErrors.phone && (
                    <p className="mt-1 text-sm text-red-600 flex items-center">
                      <BsExclamationCircleFill className="mr-1" />
                      {formErrors.phone}
                    </p>
                  )}
                </div>
                {/* Password */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center">
                    <MdLock className="mr-2 text-green-500" />
                    Mot de passe
                  </label>
                  <input
                    name="password"
                    type="password"
                    required
                    value={registerForm.password}
                    onChange={handleChange}
                    className={`w-full px-4 py-3 border ${
                      formErrors.password
                        ? "border-red-300 bg-red-50"
                        : "border-gray-200 bg-white"
                    } rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 hover:border-blue-300`}
                    placeholder="Votre mot de passe (min 8 caractères)"
                  />
                  {formErrors.password && (
                    <p className="mt-1 text-sm text-red-600 flex items-center">
                      <BsExclamationCircleFill className="mr-1" />
                      {formErrors.password}
                    </p>
                  )}
                </div>
                {/* Confirm Password */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center">
                    <MdLock className="mr-2 text-green-500" />
                    Confirmation du mot de passe
                  </label>
                  <input
                    name="password_confirmation"
                    type="password"
                    required
                    value={registerForm.password_confirmation || ""}
                    onChange={handleChange}
                    className={`w-full px-4 py-3 border ${
                      formErrors.password_confirmation
                        ? "border-red-300 bg-red-50"
                        : "border-gray-200 bg-white"
                    } rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 hover:border-green-300`}
                    placeholder="Confirmez le mot de passe"
                  />
                  {formErrors.password_confirmation && (
                    <p className="mt-1 text-sm text-red-600 flex items-center">
                      <BsExclamationCircleFill className="mr-1" />
                      {formErrors.password_confirmation}
                    </p>
                  )}
                </div>
                
                <div className="space-y-3">
                  <label className="block text-sm font-medium text-gray-700">
                    Qu'est-ce qui vous décrit le mieux ?
                  </label>
                  <div className="space-y-2">
                    {Object.entries(categoryInfo)
                      .filter(([category]) => !allowedCategories || allowedCategories.includes(category))
                      .map(([category, info]) => (
                      <button
                        key={category}
                        type="button"
                        onClick={() => handleCategorySelect(category)}
                        className={`w-full p-4 sm:p-5 rounded-xl sm:rounded-2xl border ${
                          selectedCategory === category
                            ? "bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200 shadow-md"
                            : "bg-white border-gray-200 hover:border-blue-300 hover:shadow-md"
                        } transition-all duration-300 group`}
                      >
                        <div className="flex items-center space-x-3 sm:space-x-4">
                          <div
                            className={`p-2 sm:p-3 rounded-xl bg-gradient-to-r ${info.color} text-white`}
                          >
                            {info.icon}
                          </div>
                          <div className="flex-1 text-left">
                            <h3 className="font-semibold text-gray-900 text-sm sm:text-base group-hover:text-blue-600 transition-colors">
                              {info.title}
                            </h3>
                            <p className="text-gray-500 text-xs mt-1 group-hover:text-blue-400 transition-colors">
                              {info.description}
                            </p>
                          </div>
                          <div>
                            {selectedCategory === category ? (
                              <BsCheckCircleFill className="text-blue-500 text-lg" />
                            ) : (
                              <div className="w-5 h-5 rounded-full border-2 border-gray-300 group-hover:border-blue-400 transition-colors" />
                            )}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                  {formErrors.category && (
                    <p className="mt-1 text-sm text-red-600 flex items-center">
                      <BsExclamationCircleFill className="mr-1" />
                      {formErrors.category}
                    </p>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white font-medium rounded-xl hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <div className="flex items-center justify-center">
                      <div className="animate-spin -ml-1 mr-3 h-5 w-5 text-white">
                        {/* Removed problematic SVG */}
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full"></div>
                      </div>
                      Création du compte...
                    </div>
                  ) : (
                    <span className="flex items-center justify-center">
                      <FaArrowRight className="mr-2" />
                      Continuer
                    </span>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>  
        )}

        {/* Category Selection */}
        {step === "category" && (
          <div className="bg-white/80 backdrop-blur-xl border border-white/20 rounded-2xl sm:rounded-3xl shadow-2xl p-4 sm:p-8 relative">
            <BackButton onClick={() => setStep("login")} />

            <div className="text-center mb-8">
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">
                Type de compte
              </h1>
              <p className="text-gray-600 text-xs sm:text-sm">
                Choisissez le type de compte qui vous correspond le mieux
              </p>
            </div>

            <div className="space-y-2 sm:space-y-4">
              {Object.entries(categoryInfo).map(([category, info]) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => handleCategorySelect(category)}
                  className="w-full p-3 sm:p-6 bg-white border border-gray-200 rounded-xl sm:rounded-2xl hover:border-gray-300 hover:shadow-lg transition-all duration-200 text-left group hover:bg-gray-50"
                >
                  <div className="flex items-center space-x-2 sm:space-x-4">
                    <div
                      className={`p-2 sm:p-3 rounded-full bg-gradient-to-r ${info.color} text-white`}
                    >
                      {info.icon}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 text-base sm:text-lg">
                        {info.title}
                      </h3>
                      <p className="text-gray-600 text-xs sm:text-sm mt-1">
                        {info.description}
                      </p>
                    </div>
                    <div className="text-gray-400 group-hover:text-gray-600 transition-colors">
                      <FaArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                  </div>
                </button>
              ))}
            </div>

            <div className="mt-6 sm:mt-8 p-3 sm:p-4 bg-blue-50 rounded-lg sm:rounded-xl border border-blue-200">
              <div className="flex items-start space-x-2 sm:space-x-3">
                <BsInfoCircleFill className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="font-medium text-blue-900 text-xs sm:text-sm">
                    Information
                  </h4>
                  <p className="text-blue-700 text-xs mt-1">
                    Le type de compte détermine les fonctionnalités et les
                    options disponibles dans votre profil.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Role Selection */}
        {step === "role" && selectedCategory && (
          <div className="bg-white/80 backdrop-blur-xl border border-white/20 rounded-2xl sm:rounded-3xl shadow-2xl p-4 sm:p-8 relative">
            <BackButton onClick={() => handleBackFromRole()} />

            <div className="text-center mb-8">
              <div className="mb-4">
                <div
                  className={`inline-flex p-2 sm:p-3 rounded-full bg-gradient-to-r ${categoryInfo[selectedCategory].color} text-white mb-3`}
                >
                  {categoryInfo[selectedCategory].icon}
                </div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">
                  Votre rôle
                </h1>
                <p className="text-gray-600 text-xs sm:text-sm">
                  Sélectionnez votre rôle spécifique dans{" "}
                  {categoryInfo[selectedCategory].title.toLowerCase()}
                </p>
              </div>
            </div>

            <div className="space-y-2 sm:space-y-4">
              {roleCategories[selectedCategory].map((role) => (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => handleRoleSelect(role)}
                  className="w-full p-3 sm:p-6 bg-white border border-gray-200 rounded-xl sm:rounded-2xl hover:border-gray-300 hover:shadow-lg transition-all duration-200 text-left group hover:bg-gray-50"
                >
                  <div className="flex items-center space-x-2 sm:space-x-4">
                    <div
                      className={`p-2 sm:p-3 rounded-xl bg-gradient-to-r ${categoryInfo[selectedCategory].color} text-white`}
                    >
                      <AiOutlineCheckCircle className="w-5 h-5 sm:w-6 sm:h-6" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 text-base sm:text-lg">
                        {role.title}
                      </h3>
                      <p className="text-gray-600 text-xs sm:text-sm mt-1">
                        {role.description || `Rôle de ${role.title}`}
                      </p>
                    </div>
                    <div className="text-gray-400 group-hover:text-gray-600 transition-colors">
                      <FaArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                  </div>
                </button>
              ))}
            </div>

            <div className="mt-6 sm:mt-8 p-3 sm:p-4 bg-blue-50 rounded-lg sm:rounded-xl border border-blue-200">
              <div className="flex items-start space-x-2 sm:space-x-3">
                <BsInfoCircleFill className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="font-medium text-blue-900 text-xs sm:text-sm">
                    Information
                  </h4>
                  <p className="text-blue-700 text-xs mt-1">
                    Votre rôle détermine les fonctionnalités et les options
                    disponibles dans votre compte.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Patient Profile Form */}
        {step === "profile" && selectedRole && (
          <div className="bg-white/80 backdrop-blur-xl border border-white/20 rounded-2xl sm:rounded-3xl shadow-2xl p-4 sm:p-8 relative max-h-[90vh] overflow-y-auto animate-in slide-in-from-bottom-4 duration-500">
            <BackButton
              onClick={() =>
                selectedCategory === "particulier"
                  ? setStep("login")
                  : setStep("role")
              }
            />
            {/* Score widget rendered at top-level for consistent fixed positioning */}
            <div className="text-center mb-8 animate-in fade-in duration-700 delay-200">
              <div className="mb-4">
                <div
                  className={`inline-flex p-2 sm:p-3 rounded-full bg-gradient-to-r ${categoryInfo[selectedCategory].color} text-white mb-3 animate-in zoom-in duration-500 delay-300`}
                >
                  {categoryInfo[selectedCategory].icon}
                </div>
                {roleTitle && (
                  <div className="text-sm sm:text-base font-semibold text-gray-800 mb-1">
                    {roleTitle}
                  </div>
                )}
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2 animate-in slide-in-from-top-4 duration-500 delay-400">
                  Complétez votre profil
                </h1>
                <p className="text-gray-600 text-xs sm:text-sm animate-in fade-in duration-500 delay-500">
                  Renseignez vos informations{" "}
                  {selectedRole.name === "patient"
                    ? "personnelles"
                    : "professionnelles"}
                </p>
              </div>
            </div>

            <form
              onSubmit={handleProfileSubmit}
              className="space-y-6 sm:space-y-8"
            >
              {/* Patient specific fields */}
              {selectedRole.name === "patient" && (
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl sm:rounded-2xl p-4 sm:p-6 border border-green-100 shadow-lg hover:shadow-xl transition-all duration-300 animate-in slide-in-from-left-4 duration-500 delay-600 space-y-4 sm:space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center">
                        <FaUser className="mr-2 text-green-600" />
                        Nom complet
                      </label>
                      <input
                        name="name"
                        type="text"
                        required
                        value={registerForm.name}
                        onChange={handleChange}
                        className={`w-full px-4 py-3 border ${
                          formErrors.name
                            ? "border-red-300 bg-red-50"
                            : "border-gray-200 bg-white"
                        } rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 hover:border-green-300`}
                        placeholder="Nom complet"
                      />
                      {formErrors.name && (
                        <p className="mt-1 text-sm text-red-600 flex items-center">
                          <BsExclamationCircleFill className="mr-1" />
                          {formErrors.name}
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center">
                        <BiCalendar className="mr-2 text-green-600" />
                        Âge
                      </label>
                      <input
                        name="age"
                        type="number"
                        required
                        value={registerForm.age}
                        onChange={handleChange}
                        className={`w-full px-4 py-3 border ${
                          formErrors.age
                            ? "border-red-300 bg-red-50"
                            : "border-gray-200 bg-white"
                        } rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 hover:border-green-300`}
                        placeholder="Âge"
                      />
                      {formErrors.age && (
                        <p className="mt-1 text-sm text-red-600 flex items-center">
                          <BsExclamationCircleFill className="mr-1" />
                          {formErrors.age}
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center">
                        <FaUser className="mr-2 text-green-600" />
                        Genre
                      </label>
                      <select
                        name="gender"
                        required
                        value={registerForm.gender}
                        onChange={handleChange}
                        className={`w-full px-4 py-3 border ${
                          formErrors.gender
                            ? "border-red-300 bg-red-50"
                            : "border-gray-200 bg-white"
                        } rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 hover:border-green-300`}
                      >
                        <option value="">Sélectionner...</option>
                        <option value="homme">Homme</option>
                        <option value="femme">Femme</option>
                      </select>
                      {formErrors.gender && (
                        <p className="mt-1 text-sm text-red-600 flex items-center">
                          <BsExclamationCircleFill className="mr-1" />
                          {formErrors.gender}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setMedicalInfoOpen((v) => ({
                        ...v,
                        allergies: !v.allergies,
                      }))
                    }
                    className="flex items-center text-base sm:text-lg font-semibold text-gray-900 mb-2 hover:text-green-700 transition-all duration-300 group"
                  >
                    <GiMedicines className="w-5 h-5 mr-2 text-green-600 group-hover:scale-110 transition-transform duration-200" />
                    Allergies (optionnel)
                    {medicalInfoOpen?.allergies ? (
                      <AiOutlineMinus className="w-4 h-4 ml-auto group-hover:scale-110 transition-transform duration-200" />
                    ) : (
                      <AiOutlinePlus className="w-4 h-4 ml-auto group-hover:scale-110 transition-transform duration-200" />
                    )}
                  </button>
                  <div
                    className={`transition-all duration-500 ease-in-out ${
                      medicalInfoOpen?.allergies
                        ? "max-h-[1000px] opacity-100"
                        : "max-h-0 opacity-0 overflow-hidden"
                    }`}
                  >
                    {medicalInfoOpen?.allergies && (
                      <div className="mt-2">
                        <div className="space-y-3">
                          <label className="block text-sm font-medium text-gray-700">
                            Allergies
                          </label>
                          <div className="grid grid-cols-1 gap-2">
                            {allergyOptions.map((option) => {
                              const checked =
                                registerForm.allergies?.includes(option);
                              const isAucune =
                                registerForm.allergies?.includes("Aucune");
                              const isDisabled =
                                isAucune && option !== "Aucune";
                              return (
                                <label
                                  key={option}
                                  className={`flex items-center p-3 bg-white border border-gray-200 rounded-lg hover:border-blue-400 hover:bg-blue-50 transition-all duration-200 cursor-pointer group ${
                                    isDisabled
                                      ? "opacity-50 pointer-events-none"
                                      : ""
                                  }`}
                                >
                                  <span className="relative flex items-center">
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      disabled={isDisabled}
                                      onChange={() =>
                                        handleMultipleSelect(
                                          "allergies",
                                          option
                                        )
                                      }
                                      className="w-5 h-5 rounded-lg border border-gray-300 bg-gray-100 transition-all duration-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 checked:bg-blue-600 checked:border-blue-600"
                                      style={{ appearance: "none" }}
                                    />
                                    {checked && (
                                      <span className="pointer-events-none absolute left-0 top-0 w-5 h-5 flex items-center justify-center">
                                        <svg
                                          width="20"
                                          height="20"
                                          viewBox="0 0 20 20"
                                          fill="none"
                                        >
                                          <circle
                                            cx="10"
                                            cy="10"
                                            r="10"
                                            fill="#2563eb"
                                          />
                                          <path
                                            d="M6 10.5L9 13.5L14 8.5"
                                            stroke="white"
                                            strokeWidth="2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                          />
                                        </svg>
                                      </span>
                                    )}
                                  </span>
                                  <span className="ml-3 text-sm text-gray-700 group-hover:text-blue-700 transition-colors duration-200 font-medium">
                                    {option}
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setMedicalInfoOpen((v) => ({ ...v, chronic: !v.chronic }))
                    }
                    className="flex items-center text-base sm:text-lg font-semibold text-gray-900 mb-2 hover:text-green-700 transition-all duration-300 group"
                  >
                    <GiMedicalDrip className="w-5 h-5 mr-2 text-green-600 group-hover:scale-110 transition-transform duration-200" />
                    Maladies chroniques (optionnel)
                    {medicalInfoOpen?.chronic ? (
                      <AiOutlineMinus className="w-4 h-4 ml-auto group-hover:scale-110 transition-transform duration-200" />
                    ) : (
                      <AiOutlinePlus className="w-4 h-4 ml-auto group-hover:scale-110 transition-transform duration-200" />
                    )}
                  </button>
                  <div
                    className={`transition-all duration-500 ease-in-out ${
                      medicalInfoOpen?.chronic
                        ? "max-h-[1000px] opacity-100"
                        : "max-h-0 opacity-0 overflow-hidden"
                    }`}
                  >
                    {medicalInfoOpen?.chronic && (
                      <div className="mt-2">
                        <div className="space-y-3">
                          <label className="block text-sm font-medium text-gray-700">
                            Maladies chroniques
                          </label>
                          <div className="grid grid-cols-1 gap-2">
                            {chronicDiseaseOptions.map((option) => {
                              const checked =
                                registerForm.chronic_diseases?.includes(option);
                              const isAucune =
                                registerForm.chronic_diseases?.includes(
                                  "Aucune"
                                );
                              const isDisabled =
                                isAucune && option !== "Aucune";
                              return (
                                <label
                                  key={option}
                                  className={`flex items-center p-3 bg-white border border-gray-200 rounded-lg hover:border-purple-400 hover:bg-purple-50 transition-all duration-200 cursor-pointer group ${
                                    isDisabled
                                      ? "opacity-50 pointer-events-none"
                                      : ""
                                  }`}
                                >
                                  <span className="relative flex items-center">
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      disabled={isDisabled}
                                      onChange={() =>
                                        handleMultipleSelect(
                                          "chronic_diseases",
                                          option
                                        )
                                      }
                                      className="w-5 h-5 rounded-lg border border-gray-300 bg-gray-100 transition-all duration-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-500 checked:bg-purple-600 checked:border-purple-600"
                                      style={{ appearance: "none" }}
                                    />
                                    {checked && (
                                      <span className="pointer-events-none absolute left-0 top-0 w-5 h-5 flex items-center justify-center">
                                        <svg
                                          width="20"
                                          height="20"
                                          viewBox="0 0 20 20"
                                          fill="none"
                                        >
                                          <circle
                                            cx="10"
                                            cy="10"
                                            r="10"
                                            fill="#9333ea"
                                          />
                                          <path
                                            d="M6 10.5L9 13.5L14 8.5"
                                            stroke="white"
                                            strokeWidth="2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                          />
                                        </svg>
                                      </span>
                                    )}
                                  </span>
                                  <span className="ml-3 text-sm text-gray-700 group-hover:text-purple-700 transition-colors duration-200 font-medium">
                                    {option}
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center">
                      <AiOutlineFileText className="mr-2 text-green-600" />
                      Groupe sanguin
                    </label>
                    <select
                      name="blood_type"
                      value={registerForm.blood_type}
                      onChange={handleChange}
                      className={`w-full px-4 py-3 border ${
                        formErrors.blood_type
                          ? "border-red-300 bg-red-50"
                          : "border-gray-200 bg-white"
                      } rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 hover:border-green-300`}
                    >
                      <option value="">Je ne sais pas</option>
                      {bloodTypes.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                    {formErrors.blood_type && (
                      <p className="mt-1 text-sm text-red-600 flex items-center">
                        <BsExclamationCircleFill className="mr-1" />
                        {formErrors.blood_type}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Professional specific fields */}
              {selectedCategory === "professionnel_sante" && (
                <div className="space-y-6">
                  {/* Informations personnelles */}
                  <div className="rounded-xl border border-blue-100 bg-white p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-blue-700 mb-4">
                      Informations personnelles
                    </h3>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nom complet
                    </label>
                    <input
                      name="name"
                      type="text"
                      required
                      value={registerForm.name}
                      onChange={handleChange}
                      className={`w-full px-4 py-3 border ${
                        formErrors.name
                          ? "border-red-300 bg-red-50"
                          : "border-gray-200 bg-white"
                      } rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all`}
                      placeholder="Votre nom complet"
                    />
                    {formErrors.name && (
                      <p className="mt-1 text-xs text-red-600">
                        {formErrors.name}
                      </p>
                    )}
                  </div>

                  {/* Informations professionnelles */}
                  <div className="rounded-xl border border-blue-100 bg-white p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-blue-700 mb-4">
                      Informations professionnelles
                    </h3>
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Spécialité
                      </label>
                      <select
                        name="specialty"
                        value={registerForm.specialty[0] || ""}
                        onChange={(e) =>
                          handleSingleSpecialtySelect(e.target.value)
                        }
                        required
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-blue-50 font-semibold text-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                      >
                        <option value="">Choisissez une spécialité</option>
                        {specialtyOptions[selectedRole.name].map((spec) => (
                          <option key={spec} value={spec}>
                            {spec}
                          </option>
                        ))}
                      </select>
                      {registerForm.specialty[0] === "Autres" && (
                        <input
                          type="text"
                          name="other_specialty"
                          value={registerForm.other_specialty || ""}
                          onChange={handleChange}
                          className="mt-2 w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                          placeholder="Votre spécialité"
                        />
                      )}
                      {formErrors.specialty && (
                        <p className="mt-1 text-xs text-red-600">
                          {formErrors.specialty}
                        </p>
                      )}
                    </div>
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Années d'expérience
                      </label>
                      <input
                        name="experience_years"
                        type="number"
                        required
                        value={registerForm.experience_years}
                        onChange={handleChange}
                        className={`w-full px-4 py-3 border ${
                          formErrors.experience_years
                            ? "border-red-300 bg-red-50"
                            : "border-gray-200 bg-white"
                        } rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all`}
                        placeholder="Années d'expérience"
                      />
                      {formErrors.experience_years && (
                        <p className="mt-1 text-xs text-red-600">
                          {formErrors.experience_years}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Horaires de travail */}
                  <div className="rounded-xl border border-blue-100 bg-white p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-blue-700 mb-4">
                      Horaires de travail
                    </h3>
                    <div className="space-y-4">
                      <div className="relative">
                        <label className="block text-sm font-medium text-gray-700 mb-3">
                          Sélectionnez vos heures de travail
                        </label>
                        
                        {/* Simple Time Inputs */}
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Heure d'ouverture
                            </label>
                            <select
                              name="horaire_start"
                              value={registerForm.horaire_start || "08:00"}
                              onChange={handleChange}
                              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                            >
                              {Array.from({ length: 24 }, (_, i) => {
                                const hour = i.toString().padStart(2, '0');
                                return (
                                  <option key={hour} value={`${hour}:00`}>
                                    {hour}:00
                                  </option>
                                );
                              })}
                            </select>
                          </div>
                          
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Heure de fermeture
                            </label>
                            <select
                              name="horaire_end"
                              value={registerForm.horaire_end || "18:00"}
                              onChange={handleChange}
                              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                            >
                              {Array.from({ length: 24 }, (_, i) => {
                                const hour = i.toString().padStart(2, '0');
                                return (
                                  <option key={hour} value={`${hour}:00`}>
                                    {hour}:00
                                  </option>
                                );
                              })}
                            </select>
                          </div>
                        </div>
                        
                        {/* Time preview */}
                        <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                          <div className="flex items-center justify-center space-x-4">
                            <div className="text-center">
                              <p className="text-sm text-blue-600">Ouverture</p>
                              <p className="text-lg font-bold text-blue-800">
                                {registerForm.horaire_start || '08:00'}
                              </p>
                            </div>
                            <div className="text-blue-400">→</div>
                            <div className="text-center">
                              <p className="text-sm text-blue-600">Fermeture</p>
                              <p className="text-lg font-bold text-blue-800">
                                {registerForm.horaire_end || '18:00'}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    {formErrors.horaire_start && (
                      <p className="mt-1 text-xs text-red-600">
                        {formErrors.horaire_start}
                      </p>
                    )}
                  </div>

                  {/* Numéro carte professionnelle */}
                  <div className="rounded-xl border border-blue-100 bg-white p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-blue-700 mb-4 flex items-center">
                      <AiOutlineIdcard className="mr-2" />
                      Numéro de carte professionnelle
                    </h3>
                    <input
                      name="numero_carte_professionnelle"
                      type="text"
                      required
                      value={registerForm.numero_carte_professionnelle || ""}
                      onChange={handleChange}
                      className={`w-full px-4 py-3 border ${
                        formErrors.numero_carte_professionnelle
                          ? "border-red-300 bg-red-50"
                          : "border-gray-200 bg-white"
                      } rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all`}
                      placeholder="Numéro de votre carte professionnelle"
                    />
                    {formErrors.numero_carte_professionnelle && (
                      <p className="mt-1 text-xs text-red-600">
                        {formErrors.numero_carte_professionnelle}
                      </p>
                    )}
                    <p className="text-xs text-gray-500 mt-1">Requis - Numéro officiel de votre carte professionnelle</p>
                  </div>

                  {/* Carte professionnelle */}
                  <div className="rounded-xl border border-blue-100 bg-white p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-blue-700 mb-4 flex items-center">
                      <AiOutlineUpload className="mr-2" />
                      Carte professionnelle (optionnel)
                    </h3>
                    <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:border-blue-400 transition-colors">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files[0];
                          setRegisterForm(prev => ({
                            ...prev,
                            carte_professionnelle: file
                          }));
                        }}
                        className="hidden"
                        id="carte-professionnelle"
                      />
                      <label htmlFor="carte-professionnelle" className="cursor-pointer">
                        <AiOutlineUpload className="mx-auto h-12 w-12 text-gray-400 mb-2" />
                        <p className="text-sm text-gray-600">
                          {registerForm.carte_professionnelle 
                            ? registerForm.carte_professionnelle.name 
                            : "Cliquez pour télécharger votre carte professionnelle"}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">PNG, JPG jusqu'à 10MB - Optionnel</p>
                      </label>
                    </div>
                    {formErrors.carte_professionnelle && (
                      <p className="mt-1 text-xs text-red-600">
                        {formErrors.carte_professionnelle}
                      </p>
                    )}
                  </div>

                  {/* Présentation */}
                  <div className="rounded-xl border border-blue-100 bg-white p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-blue-700 mb-4 flex items-center">
                      <FaNotesMedical className="mr-2" />
                      Présentation
                    </h3>
                    <textarea
                      name="presentation"
                      value={registerForm.presentation}
                      onChange={(e) => setRegisterForm(prev => ({
                        ...prev,
                        presentation: e.target.value
                      }))}
                      rows={4}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all resize-none"
                      placeholder="Présentez-vous brièvement, votre approche médicale, vos domaines d'expertise..."
                    />
                    <p className="text-xs text-gray-500 mt-1">Optionnel - Améliore votre visibilité</p>
                  </div>

                  {/* Photos du cabinet (professionnels) */}
                  <div className="rounded-xl border border-blue-100 bg-white p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-blue-700 mb-4 flex items-center">
                      <AiOutlineUpload className="mr-2" />
                      Photos du cabinet (jusqu'à 6)
                    </h3>
                    <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:border-blue-400 transition-colors">
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => {
                          const picked = Array.from(e.target.files || []);
                          setRegisterForm(prev => {
                            const existing = Array.isArray(prev.imgs) ? prev.imgs : [];
                            const combined = [...existing, ...picked].slice(0, 6);
                            return { ...prev, imgs: combined };
                          });
                          // reset input so the same files can be re-selected if removed
                          e.target.value = null;
                        }}
                        className="hidden"
                        id="imgs-pro"
                      />
                      <label htmlFor="imgs-pro" className="cursor-pointer">
                        <AiOutlineUpload className="mx-auto h-12 w-12 text-gray-400 mb-2" />
                        <p className="text-sm text-gray-600">
                          Cliquez pour ajouter jusqu'à 6 photos de votre cabinet
                        </p>
                        <p className="text-xs text-gray-500 mt-1">PNG, JPG jusqu'à 5MB chacun</p>
                      </label>
                    </div>
                    {Array.isArray(registerForm.imgs) && registerForm.imgs.length > 0 && (
                      <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {registerForm.imgs.map((file, idx) => (
                          <div key={idx} className="relative border border-gray-200 rounded-lg p-2 text-left">
                            <div className="text-xs text-gray-700 truncate" title={file.name}>{file.name}</div>
                            <button
                              type="button"
                              onClick={() => setRegisterForm(prev => ({ ...prev, imgs: prev.imgs.filter((_, i) => i !== idx) }))}
                              className="absolute top-1 right-1 text-red-500 hover:text-red-700"
                              aria-label={`Supprimer l'image ${idx + 1}`}
                            >
                              <FaTrash />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Diplômes */}
                  <div className="rounded-xl border border-purple-100 bg-white p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-purple-700 mb-4 flex items-center">
                      <FaGraduationCap className="mr-2" />
                      Diplômes nationaux et universitaires
                    </h3>
                    
                    {registerForm.diplomes.map((diplome, index) => (
                      <div key={index} className="mb-4 p-4 border border-gray-200 rounded-lg bg-gray-50">
                        <div className="flex justify-between items-start mb-3">
                          <h4 className="font-medium text-gray-800">Diplôme {index + 1}</h4>
                          <button
                            type="button"
                            onClick={() => {
                              const newDiplomes = registerForm.diplomes.filter((_, i) => i !== index);
                              setRegisterForm(prev => ({
                                ...prev,
                                diplomes: newDiplomes
                              }));
                            }}
                            className="text-red-500 hover:text-red-700 transition-colors"
                          >
                            <FaTrash className="h-4 w-4" />
                          </button>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Année
                            </label>
                            <input
                              type="number"
                              min="1950"
                              max={new Date().getFullYear()}
                              value={diplome.annee || ''}
                              onChange={(e) => {
                                const newDiplomes = [...registerForm.diplomes];
                                newDiplomes[index] = { ...newDiplomes[index], annee: e.target.value };
                                setRegisterForm(prev => ({
                                  ...prev,
                                  diplomes: newDiplomes
                                }));
                              }}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                              placeholder="2020"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Université/École
                            </label>
                            <input
                              type="text"
                              value={diplome.universite || ''}
                              onChange={(e) => {
                                const newDiplomes = [...registerForm.diplomes];
                                newDiplomes[index] = { ...newDiplomes[index], universite: e.target.value };
                                setRegisterForm(prev => ({
                                  ...prev,
                                  diplomes: newDiplomes
                                }));
                              }}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                              placeholder="Université Mohammed V"
                            />
                          </div>
                        </div>
                        
                        <div className="mb-3">
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Diplôme obtenu
                          </label>
                          <input
                            type="text"
                            value={diplome.nom || ''}
                            onChange={(e) => {
                              const newDiplomes = [...registerForm.diplomes];
                              newDiplomes[index] = { ...newDiplomes[index], nom: e.target.value };
                              setRegisterForm(prev => ({
                                ...prev,
                                diplomes: newDiplomes
                              }));
                            }}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                            placeholder="Diplôme d'État de docteur en médecine"
                          />
                        </div>
                        
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Document du diplôme
                          </label>
                          <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-purple-400 transition-colors">
                            <input
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png"
                              onChange={(e) => {
                                const file = e.target.files[0];
                                const newDiplomes = [...registerForm.diplomes];
                                newDiplomes[index] = { ...newDiplomes[index], fichier: file };
                                setRegisterForm(prev => ({
                                  ...prev,
                                  diplomes: newDiplomes
                                }));
                              }}
                              className="hidden"
                              id={`diplome-file-${index}`}
                            />
                            <label htmlFor={`diplome-file-${index}`} className="cursor-pointer">
                              <AiOutlineUpload className="mx-auto h-8 w-8 text-gray-400 mb-1" />
                              <p className="text-sm text-gray-600">
                                {diplome.fichier 
                                  ? diplome.fichier.name 
                                  : "Télécharger le document"}
                              </p>
                              <p className="text-xs text-gray-500">PDF, JPG, PNG jusqu'à 5MB</p>
                            </label>
                          </div>
                        </div>
                      </div>
                    ))}
                    
                    <button
                      type="button"
                      onClick={() => {
                        setRegisterForm(prev => ({
                          ...prev,
                          diplomes: [...prev.diplomes, { annee: '', universite: '', nom: '', fichier: null }]
                        }));
                      }}
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-purple-300 rounded-lg text-purple-600 hover:border-purple-400 hover:bg-purple-50 transition-colors"
                    >
                      <AiOutlinePlus className="h-5 w-5" />
                      Ajouter un diplôme
                    </button>
                    <p className="text-xs text-gray-500 mt-2">Optionnel - Améliore votre crédibilité</p>
                  </div>

                  {/* Expériences */}
                  <div className="rounded-xl border border-orange-100 bg-white p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-orange-700 mb-4 flex items-center">
                      <FaBriefcase className="mr-2" />
                      Expérience professionnelle
                    </h3>
                    
                    {registerForm.experiences.map((experience, index) => (
                      <div key={index} className="mb-4 p-4 border border-gray-200 rounded-lg bg-gray-50">
                        <div className="flex justify-between items-start mb-3">
                          <h4 className="font-medium text-gray-800">Expérience {index + 1}</h4>
                          <button
                            type="button"
                            onClick={() => {
                              const newExperiences = registerForm.experiences.filter((_, i) => i !== index);
                              setRegisterForm(prev => ({
                                ...prev,
                                experiences: newExperiences
                              }));
                            }}
                            className="text-red-500 hover:text-red-700 transition-colors"
                          >
                            <FaTrash className="h-4 w-4" />
                          </button>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Période (ex: "Depuis 2019" ou "2017 - 2019")
                            </label>
                            <input
                              type="text"
                              value={experience.periode || ''}
                              onChange={(e) => {
                                const newExperiences = [...registerForm.experiences];
                                newExperiences[index] = { ...newExperiences[index], periode: e.target.value };
                                setRegisterForm(prev => ({
                                  ...prev,
                                  experiences: newExperiences
                                }));
                              }}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                              placeholder="Depuis 2019"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Poste
                            </label>
                            <input
                              type="text"
                              value={experience.poste || ''}
                              onChange={(e) => {
                                const newExperiences = [...registerForm.experiences];
                                newExperiences[index] = { ...newExperiences[index], poste: e.target.value };
                                setRegisterForm(prev => ({
                                  ...prev,
                                  experiences: newExperiences
                                }));
                              }}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                              placeholder="Praticien attaché"
                            />
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Établissement
                            </label>
                            <input
                              type="text"
                              value={experience.etablissement || ''}
                              onChange={(e) => {
                                const newExperiences = [...registerForm.experiences];
                                newExperiences[index] = { ...newExperiences[index], etablissement: e.target.value };
                                setRegisterForm(prev => ({
                                  ...prev,
                                  experiences: newExperiences
                                }));
                              }}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                              placeholder="Hôpital Cochin APHP"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Ville
                            </label>
                            <input
                              type="text"
                              value={experience.ville || ''}
                              onChange={(e) => {
                                const newExperiences = [...registerForm.experiences];
                                newExperiences[index] = { ...newExperiences[index], ville: e.target.value };
                                setRegisterForm(prev => ({
                                  ...prev,
                                  experiences: newExperiences
                                }));
                              }}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                              placeholder="Casablanca"
                            />
                          </div>
                        </div>
                        
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Spécialité/Service
                          </label>
                          <input
                            type="text"
                            value={experience.specialite || ''}
                            onChange={(e) => {
                              const newExperiences = [...registerForm.experiences];
                              newExperiences[index] = { ...newExperiences[index], specialite: e.target.value };
                              setRegisterForm(prev => ({
                                ...prev,
                                experiences: newExperiences
                              }));
                            }}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                            placeholder="Pneumologie - Allergologie"
                          />
                        </div>
                      </div>
                    ))}
                    
                    <button
                      type="button"
                      onClick={() => {
                        setRegisterForm(prev => ({
                          ...prev,
                          experiences: [...prev.experiences, { periode: '', poste: '', etablissement: '', ville: '', specialite: '' }]
                        }));
                      }}
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-orange-300 rounded-lg text-orange-600 hover:border-orange-400 hover:bg-orange-50 transition-colors"
                    >
                      <AiOutlinePlus className="h-5 w-5" />
                      Ajouter une expérience
                    </button>
                    <p className="text-xs text-gray-500 mt-2">Optionnel - Améliore votre visibilité</p>
                  </div>

                  {/* Localisation */}
                  <div className="rounded-xl border border-blue-100 bg-white p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-blue-700 mb-4">
                      Localisation
                    </h3>
                    <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center">
                      <MdLocationOn className="mr-2 text-blue-500" />
                      Adresse
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        name="adresse"
                        value={registerForm.adresse}
                        onChange={handleChange}
                        required
                        className="w-full px-4 py-3 pr-12 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                        placeholder="Cliquez sur l'icône pour détecter votre adresse"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (navigator.geolocation) {
                            navigator.geolocation.getCurrentPosition(
                              (position) => {
                                const { latitude, longitude } = position.coords;
                                // Use reverse geocoding to get address
                                fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`)
                                  .then(response => response.json())
                                  .then(data => {
                                    if (data.display_name) {
                                      setRegisterForm(prev => ({ ...prev, adresse: data.display_name }));
                                      toast.success("Adresse détectée automatiquement!");
                                    }
                                  })
                                  .catch(() => {
                                    // Fallback: just set coordinates
                                    const location = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
                                    setRegisterForm(prev => ({ ...prev, adresse: location }));
                                    toast.success("Coordonnées GPS obtenues!");
                                  });
                              },
                              (error) => {
                                toast.error("Impossible d'obtenir votre localisation. Veuillez saisir manuellement.");
                                console.error("Geolocation error:", error);
                              }
                            );
                          } else {
                            toast.error("La géolocalisation n'est pas supportée par votre navigateur.");
                          }
                        }}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-blue-500 hover:text-blue-700 transition-colors p-1 rounded-full hover:bg-blue-50"
                        title="Détecter ma position actuelle"
                      >
                        <MdLocationOn className="w-5 h-5" />
                      </button>
                    </div>
                    {formErrors.adresse && (
                      <p className="mt-1 text-xs text-red-600">
                        {formErrors.adresse}
                      </p>
                    )}
                  </div>

                  {/* Ville */}
                  <div className="rounded-xl border border-blue-100 bg-white p-6 shadow-sm">
                    <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center">
                      <MdLocationOn className="mr-2 text-blue-500" />
                      Ville
                    </label>
                    <select
                      name="ville"
                      value={registerForm.ville}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                    >
                      <option value="">Sélectionnez votre ville</option>
                      <option value="Casablanca">Casablanca</option>
                      <option value="Rabat">Rabat</option>
                      <option value="Fès">Fès</option>
                      <option value="Marrakech">Marrakech</option>
                      <option value="Agadir">Agadir</option>
                      <option value="Tanger">Tanger</option>
                      <option value="Meknès">Meknès</option>
                      <option value="Oujda">Oujda</option>
                      <option value="Kenitra">Kenitra</option>
                      <option value="Tétouan">Tétouan</option>
                      <option value="Safi">Safi</option>
                      <option value="Mohammedia">Mohammedia</option>
                      <option value="Khouribga">Khouribga</option>
                      <option value="Beni Mellal">Beni Mellal</option>
                      <option value="El Jadida">El Jadida</option>
                      <option value="Nador">Nador</option>
                      <option value="Settat">Settat</option>
                      <option value="Laâyoune">Laâyoune</option>
                      <option value="Salé">Salé</option>
                      <option value="Temara">Temara</option>
                    </select>
                    {formErrors.ville && (
                      <p className="mt-1 text-xs text-red-600">
                        {formErrors.ville}
                      </p>
                    )}
                  </div>

                  {/* Additional Information for Healthcare Professionals */}
                  <div className="rounded-xl border border-blue-100 bg-white p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-blue-700 mb-4 flex items-center">
                      <AiOutlinePlus className="mr-2" />
                      Informations complémentaires
                    </h3>
                    <textarea
                      name="additional_info"
                      value={registerForm.additional_info || ""}
                      onChange={handleChange}
                      rows={3}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all resize-none"
                      placeholder="Certifications, formations spécialisées, distinctions, informations pratiques..."
                    />
                    <p className="text-xs text-gray-500 mt-2">Ajoutez toute information utile pour valoriser votre profil professionnel</p>
                  </div>

                  {/* Moyens de paiement */}
                  <div className="rounded-xl border border-blue-100 bg-white p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-blue-700 mb-4 flex items-center">
                      <FaCreditCard className="mr-2" />
                      Moyens de paiement acceptés
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      {["Espèces", "Cartes bancaires", "Chèques", "Virements", "Paiement mobile"].map((payment) => {
                        const checked = registerForm.moyens_paiement?.includes(payment);
                        return (
                          <label key={payment} className="flex items-center p-3 bg-white border border-gray-200 rounded-lg hover:border-blue-400 hover:bg-blue-50 transition-all duration-200 cursor-pointer group">
                            <span className="relative flex items-center">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => handleMultipleSelect("moyens_paiement", payment)}
                                className="w-5 h-5 rounded-lg border border-gray-300 bg-gray-100 transition-all duration-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 checked:bg-blue-600 checked:border-blue-600"
                                style={{ appearance: "none" }}
                              />
                              {checked && (
                                <span className="pointer-events-none absolute left-0 top-0 w-5 h-5 flex items-center justify-center">
                                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                                    <circle cx="10" cy="10" r="10" fill="#2563eb" />
                                    <path d="M6 10.5L9 13.5L14 8.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                  </svg>
                                </span>
                              )}
                            </span>
                            <span className="ml-3 text-sm font-medium text-gray-700 group-hover:text-blue-600 transition-colors">
                              {payment}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Moyens de transport */}
                  <div className="rounded-xl border border-green-100 bg-white p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-green-700 mb-4 flex items-center">
                      <FaBus className="mr-2" />
                      Moyens de transport à proximité
                    </h3>
                    <div className="grid grid-cols-1 gap-3">
                      {["Métro", "Bus", "Tramway", "Parking public", "Parking privé", "Station de taxi", "Vélib/Vélos en libre-service"].map((transport) => {
                        const checked = registerForm.moyens_transport?.includes(transport);
                        return (
                          <label key={transport} className="flex items-center p-3 bg-white border border-gray-200 rounded-lg hover:border-green-400 hover:bg-green-50 transition-all duration-200 cursor-pointer group">
                            <span className="relative flex items-center">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => handleMultipleSelect("moyens_transport", transport)}
                                className="w-5 h-5 rounded-lg border border-gray-300 bg-gray-100 transition-all duration-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500 checked:bg-green-600 checked:border-green-600"
                                style={{ appearance: "none" }}
                              />
                              {checked && (
                                <span className="pointer-events-none absolute left-0 top-0 w-5 h-5 flex items-center justify-center">
                                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                                    <circle cx="10" cy="10" r="10" fill="#16a34a" />
                                    <path d="M6 10.5L9 13.5L14 8.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                  </svg>
                                </span>
                              )}
                            </span>
                            <span className="ml-3 text-sm font-medium text-gray-700 group-hover:text-green-600 transition-colors">
                              {transport}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Informations pratiques */}
                  <div className="rounded-xl border border-orange-100 bg-white p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-orange-700 mb-4 flex items-center">
                      <FaInfoCircle className="mr-2" />
                      Informations pratiques
                    </h3>
                    <textarea
                      name="informations_pratiques"
                      value={registerForm.informations_pratiques || ""}
                      onChange={handleChange}
                      rows={3}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 transition-all resize-none"
                      placeholder="Étage, accessibilité, entrée spécifique, code d'accès, instructions particulières..."
                    />
                    <p className="text-xs text-gray-500 mt-2">Informations utiles pour faciliter l'accès à votre cabinet</p>
                  </div>

                  {/* Jours disponibles */}
                  <div className="rounded-xl border border-indigo-100 bg-white p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-indigo-700 mb-4 flex items-center">
                      <FaCalendarAlt className="mr-2" />
                      Jours disponibles pour consultation
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      {["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"].map((day) => {
                        const checked = registerForm.jours_disponibles?.includes(day);
                        return (
                          <label key={day} className="flex items-center p-3 bg-white border border-gray-200 rounded-lg hover:border-indigo-400 hover:bg-indigo-50 transition-all duration-200 cursor-pointer group">
                            <span className="relative flex items-center">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => handleMultipleSelect("jours_disponibles", day)}
                                className="w-5 h-5 rounded-lg border border-gray-300 bg-gray-100 transition-all duration-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 checked:bg-indigo-600 checked:border-indigo-600"
                                style={{ appearance: "none" }}
                              />
                              {checked && (
                                <span className="pointer-events-none absolute left-0 top-0 w-5 h-5 flex items-center justify-center">
                                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                                    <circle cx="10" cy="10" r="10" fill="#4f46e5" />
                                    <path d="M6 10.5L9 13.5L14 8.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                  </svg>
                                </span>
                              )}
                            </span>
                            <span className="ml-3 text-sm font-medium text-gray-700 group-hover:text-indigo-600 transition-colors">
                              {day}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Contact d'urgence */}
                  <div className="rounded-xl border border-red-100 bg-white p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-red-700 mb-4 flex items-center">
                      <FaPhoneAlt className="mr-2" />
                      Contact d'urgence
                    </h3>
                    <input
                      name="contact_urgence"
                      type="text"
                      value={registerForm.contact_urgence || ""}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 transition-all"
                      placeholder="Numéro de téléphone d'urgence ou contact alternatif..."
                    />
                    <p className="text-xs text-gray-500 mt-2">Contact à joindre en cas d'urgence ou d'indisponibilité</p>
                  </div>

                  {/* Rendez-vous patients suivis uniquement (hide for pharmacie/parapharmacie) */}
                  {(!['pharmacie','parapharmacie'].includes(selectedRole?.name)) && (
                  <div className="rounded-xl border border-yellow-100 bg-white p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-yellow-700 mb-4 flex items-center">
                      <FaUserCheck className="mr-2" />
                      Politique de rendez-vous
                    </h3>
                    <label className="flex items-center p-3 bg-white border border-gray-200 rounded-lg hover:border-yellow-400 hover:bg-yellow-50 transition-all duration-200 cursor-pointer group">
                      <span className="relative flex items-center">
                        <input
                          type="checkbox"
                          name="rdv_patients_suivis_uniquement"
                          checked={registerForm.rdv_patients_suivis_uniquement || false}
                          onChange={(e) => {
                            setRegisterForm(prev => ({
                              ...prev,
                              rdv_patients_suivis_uniquement: e.target.checked
                            }));
                          }}
                          className="w-5 h-5 rounded-lg border border-gray-300 bg-gray-100 transition-all duration-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-yellow-500 checked:bg-yellow-600 checked:border-yellow-600"
                          style={{ appearance: "none" }}
                        />
                        {registerForm.rdv_patients_suivis_uniquement && (
                          <span className="pointer-events-none absolute left-0 top-0 w-5 h-5 flex items-center justify-center">
                            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                              <circle cx="10" cy="10" r="10" fill="#d97706" />
                              <path d="M6 10.5L9 13.5L14 8.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </span>
                        )}
                      </span>
                      <span className="ml-3 text-sm font-medium text-gray-700 group-hover:text-yellow-600 transition-colors">
                        Rendez-vous uniquement pour les patients déjà suivis
                      </span>
                    </label>
                    <p className="text-xs text-gray-500 mt-2">Cochez si vous ne prenez que les patients que vous suivez déjà</p>
                  </div>
                  )}

                </div>
              )}

              {/* Organisation specific fields */}
              {selectedCategory === "organisation" && (
                <div className="space-y-6">
                  <div className="rounded-xl border border-purple-100 bg-white p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-purple-700 mb-4">
                      Informations sur l'organisation
                    </h3>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nom de l'établissement
                    </label>
                    <input
                      name="nom_etablissement"
                      type="text"
                      required
                      value={registerForm.nom_etablissement}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
                      placeholder="Nom de l'établissement"
                    />
                    <label className="block text-sm font-medium text-gray-700 mb-1 mt-4">
                      Nom du responsable
                    </label>
                    <input
                      name="responsable_name"
                      type="text"
                      required
                      value={registerForm.responsable_name}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
                      placeholder="Nom du responsable"
                    />
                    
                    {/* Services Section for Organizations */}
                    <div className="mt-6">
                      <label className="block text-sm font-medium text-gray-700 mb-3">
                        Services proposés
                      </label>
                      <div className="grid grid-cols-1 gap-2">
                        {serviceOptions[selectedRole.name]?.map((service) => {
                          const checked = registerForm.services?.includes(service);
                          const isAutres = registerForm.services?.includes("Autres");
                          const isDisabled = isAutres && service !== "Autres";
                          return (
                            <label
                              key={service}
                              className={`flex items-center p-3 bg-white border border-gray-200 rounded-lg hover:border-purple-400 hover:bg-purple-50 transition-all duration-200 cursor-pointer group ${
                                isDisabled ? "opacity-50 pointer-events-none" : ""
                              }`}
                            >
                              <span className="relative flex items-center">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  disabled={isDisabled}
                                  onChange={() => handleMultipleSelect("services", service)}
                                  className="w-5 h-5 rounded-lg border border-gray-300 bg-gray-100 transition-all duration-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-500 checked:bg-purple-600 checked:border-purple-600"
                                  style={{ appearance: "none" }}
                                />
                                {checked && (
                                  <span className="pointer-events-none absolute left-0 top-0 w-5 h-5 flex items-center justify-center">
                                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                                      <circle cx="10" cy="10" r="10" fill="#7c3aed" />
                                      <path
                                        d="M6 10.5L9 13.5L14 8.5"
                                        stroke="white"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                      />
                                    </svg>
                                  </span>
                                )}
                              </span>
                              <span className="ml-3 text-sm font-medium text-gray-700 group-hover:text-purple-600 transition-colors">
                                {service}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                      
                      {/* Custom service input */}
                      {registerForm.services?.includes("Autres") && (
                        <div className="mt-3">
                          <input
                            type="text"
                            name="other_service"
                            value={registerForm.other_service || ""}
                            onChange={handleChange}
                            placeholder="Précisez le service..."
                            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
                          />
                        </div>
                      )}
                      
                      {formErrors.services && (
                        <p className="mt-1 text-sm text-red-600 flex items-center">
                          <BsExclamationCircleFill className="mr-1" />
                          {formErrors.services}
                        </p>
                      )}
                    </div>

                    <label className="block text-sm font-medium text-gray-700 mb-1 mt-4 flex items-center">
                      <MdLocationOn className="mr-2 text-purple-500" />
                      Adresse
                    </label>
                    <div className="relative">
                      <input
                        name="adresse"
                        type="text"
                        required
                        value={registerForm.adresse}
                        onChange={handleChange}
                        className="w-full px-4 py-3 pr-12 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
                        placeholder="Cliquez sur l'icône pour détecter votre adresse"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (navigator.geolocation) {
                            navigator.geolocation.getCurrentPosition(
                              (position) => {
                                const { latitude, longitude } = position.coords;
                                // Use reverse geocoding to get address
                                fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`)
                                  .then(response => response.json())
                                  .then(data => {
                                    if (data.display_name) {
                                      setRegisterForm(prev => ({ ...prev, adresse: data.display_name }));
                                      toast.success("Adresse détectée automatiquement!");
                                    }
                                  })
                                  .catch(() => {
                                    // Fallback: just set coordinates
                                    const location = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
                                    setRegisterForm(prev => ({ ...prev, adresse: location }));
                                    toast.success("Coordonnées GPS obtenues!");
                                  });
                              },
                              (error) => {
                                toast.error("Impossible d'obtenir votre localisation. Veuillez saisir manuellement.");
                                console.error("Geolocation error:", error);
                              }
                            );
                          } else {
                            toast.error("La géolocalisation n'est pas supportée par votre navigateur.");
                          }
                        }}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-purple-500 hover:text-purple-700 transition-colors p-1 rounded-full hover:bg-purple-50"
                        title="Détecter ma position actuelle"
                      >
                        <MdLocationOn className="w-5 h-5" />
                      </button>
                    </div>
                    {formErrors.adresse && (
                      <p className="mt-1 text-xs text-red-600">
                        {formErrors.adresse}
                      </p>
                    )}

                    {/* Ville */}
                    <label className="block text-sm font-medium text-gray-700 mb-1 mt-4 flex items-center">
                      <MdLocationOn className="mr-2 text-purple-500" />
                      Ville
                    </label>
                    <select
                      name="ville"
                      value={registerForm.ville}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
                    >
                      <option value="">Sélectionnez votre ville</option>
                      <option value="Casablanca">Casablanca</option>
                      <option value="Rabat">Rabat</option>
                      <option value="Fès">Fès</option>
                      <option value="Marrakech">Marrakech</option>
                      <option value="Agadir">Agadir</option>
                      <option value="Tanger">Tanger</option>
                      <option value="Meknès">Meknès</option>
                      <option value="Oujda">Oujda</option>
                      <option value="Kenitra">Kenitra</option>
                      <option value="Tétouan">Tétouan</option>
                      <option value="Safi">Safi</option>
                      <option value="Mohammedia">Mohammedia</option>
                      <option value="Khouribga">Khouribga</option>
                      <option value="Beni Mellal">Beni Mellal</option>
                      <option value="El Jadida">El Jadida</option>
                      <option value="Nador">Nador</option>
                      <option value="Settat">Settat</option>
                      <option value="Laâyoune">Laâyoune</option>
                      <option value="Salé">Salé</option>
                      <option value="Temara">Temara</option>
                    </select>
                    {formErrors.ville && (
                      <p className="mt-1 text-xs text-red-600">
                        {formErrors.ville}
                      </p>
                    )}

                    {/* Organization Profile Section */}
                    <div className="mt-6 space-y-6">
                      {/* Presentation */}
                      <div className="rounded-xl border border-purple-100 bg-white p-6 shadow-sm">
                        <h3 className="text-lg font-semibold text-purple-700 mb-4 flex items-center">
                          <AiOutlineFileText className="mr-2" />
                          Présentation de l'établissement
                        </h3>
                        <textarea
                          name="org_presentation"
                          value={registerForm.org_presentation || ""}
                          onChange={handleChange}
                          rows={4}
                          className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all resize-none"
                          placeholder="Présentez votre établissement, votre histoire, vos valeurs, votre équipe..."
                        />
                        <p className="text-xs text-gray-500 mt-2">Décrivez votre établissement pour rassurer et attirer les patients</p>
                      </div>

                      {/* Description générale */}
                      <div className="rounded-xl border border-purple-100 bg-white p-6 shadow-sm">
                        <h3 className="text-lg font-semibold text-purple-700 mb-4 flex items-center">
                          <AiOutlineFileText className="mr-2" />
                          Description générale
                        </h3>
                        <textarea
                          name="description"
                          value={registerForm.description || ""}
                          onChange={handleChange}
                          rows={3}
                          className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all resize-none"
                          placeholder="Description courte de votre établissement..."
                        />
                        <p className="text-xs text-gray-500 mt-2">Description générale qui apparaîtra dans les résultats de recherche</p>
                      </div>

                      {/* Guard Field - Pharmacie only */}
                      {(selectedRole?.name === "pharmacie") && (
                        <div className="rounded-xl border border-purple-100 bg-white p-6 shadow-sm">
                          <h3 className="text-lg font-semibold text-purple-700 mb-4 flex items-center">
                            <FaUserCheck className="mr-2" />
                            Service de garde
                          </h3>
                          <label className="flex items-center space-x-3 cursor-pointer">
                            <input
                              type="checkbox"
                              name="guard"
                              checked={registerForm.guard || false}
                              onChange={(e) => setRegisterForm(prev => ({ ...prev, guard: e.target.checked }))}
                              className="w-5 h-5 text-purple-600 border-2 border-gray-300 rounded focus:ring-purple-500 focus:ring-2"
                            />
                            <span className="text-gray-700 font-medium">
                              Cette pharmacie assure un service de garde
                            </span>
                          </label>
                          <p className="text-xs text-gray-500 mt-2">
                            Cochez si votre établissement assure des services de garde (nuits, weekends, jours fériés)
                          </p>
                        </div>
                      )}

                      {/* Services Description */}
                      <div className="rounded-xl border border-purple-100 bg-white p-6 shadow-sm">
                        <h3 className="text-lg font-semibold text-purple-700 mb-4 flex items-center">
                          <MdMedicalServices className="mr-2" />
                          Description des services
                        </h3>
                        <textarea
                          name="services_description"
                          value={registerForm.services_description || ""}
                          onChange={handleChange}
                          rows={5}
                          className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all resize-none"
                          placeholder="Décrivez en détail vos services, procédures, équipements, spécialités..."
                        />
                        <p className="text-xs text-gray-500 mt-2">Expliquez vos services pour informer les patients sur ce que vous proposez</p>
                      </div>

                      {/* Additional Information */}
                      <div className="rounded-xl border border-purple-100 bg-white p-6 shadow-sm">
                        <h3 className="text-lg font-semibold text-purple-700 mb-4 flex items-center">
                          <AiOutlinePlus className="mr-2" />
                          Informations complémentaires
                        </h3>
                        <textarea
                          name="additional_info"
                          value={registerForm.additional_info || ""}
                          onChange={handleChange}
                          rows={3}
                          className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all resize-none"
                          placeholder="Certifications, partenariats, prix, distinctions, informations pratiques..."
                        />
                        <p className="text-xs text-gray-500 mt-2">Ajoutez toute information utile pour valoriser votre établissement</p>
                      </div>

                      {/* Photos de l'établissement (organisations) */}
                      <div className="rounded-xl border border-purple-100 bg-white p-6 shadow-sm">
                        <h3 className="text-lg font-semibold text-purple-700 mb-4 flex items-center">
                          <AiOutlineUpload className="mr-2" />
                          Photos de l'établissement (jusqu'à 6)
                        </h3>
                        <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:border-purple-400 transition-colors">
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={(e) => {
                              const picked = Array.from(e.target.files || []);
                              setRegisterForm(prev => {
                                const existing = Array.isArray(prev.imgs) ? prev.imgs : [];
                                const combined = [...existing, ...picked].slice(0, 6);
                                return { ...prev, imgs: combined };
                              });
                              e.target.value = null;
                            }}
                            className="hidden"
                            id="imgs-org"
                          />
                          <label htmlFor="imgs-org" className="cursor-pointer">
                            <AiOutlineUpload className="mx-auto h-12 w-12 text-gray-400 mb-2" />
                            <p className="text-sm text-gray-600">
                              Cliquez pour ajouter jusqu'à 6 photos de votre établissement
                            </p>
                            <p className="text-xs text-gray-500 mt-1">PNG, JPG jusqu'à 5MB chacun</p>
                          </label>
                        </div>
                        {Array.isArray(registerForm.imgs) && registerForm.imgs.length > 0 && (
                          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {registerForm.imgs.map((file, idx) => (
                              <div key={idx} className="relative border border-gray-200 rounded-lg p-2 text-left">
                                <div className="text-xs text-gray-700 truncate" title={file.name}>{file.name}</div>
                                <button
                                  type="button"
                                  onClick={() => setRegisterForm(prev => ({ ...prev, imgs: prev.imgs.filter((_, i) => i !== idx) }))}
                                  className="absolute top-1 right-1 text-red-500 hover:text-red-700"
                                  aria-label={`Supprimer l'image ${idx + 1}`}
                                >
                                  <FaTrash />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Moyens de paiement */}
                      <div className="rounded-xl border border-blue-100 bg-white p-6 shadow-sm">
                        <h3 className="text-lg font-semibold text-blue-700 mb-4 flex items-center">
                          <FaCreditCard className="mr-2" />
                          Moyens de paiement acceptés
                        </h3>
                        <div className="grid grid-cols-2 gap-3">
                          {["Espèces", "Cartes bancaires", "Chèques", "Virements", "Paiement mobile"].map((payment) => {
                            const checked = registerForm.moyens_paiement?.includes(payment);
                            return (
                              <label key={payment} className="flex items-center p-3 bg-white border border-gray-200 rounded-lg hover:border-blue-400 hover:bg-blue-50 transition-all duration-200 cursor-pointer group">
                                <span className="relative flex items-center">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => handleMultipleSelect("moyens_paiement", payment)}
                                    className="w-5 h-5 rounded-lg border border-gray-300 bg-gray-100 transition-all duration-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 checked:bg-blue-600 checked:border-blue-600"
                                    style={{ appearance: "none" }}
                                  />
                                  {checked && (
                                    <span className="pointer-events-none absolute left-0 top-0 w-5 h-5 flex items-center justify-center">
                                      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                                        <circle cx="10" cy="10" r="10" fill="#2563eb" />
                                        <path d="M6 10.5L9 13.5L14 8.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                      </svg>
                                    </span>
                                  )}
                                </span>
                                <span className="ml-3 text-sm font-medium text-gray-700 group-hover:text-blue-600 transition-colors">
                                  {payment}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>

                      {/* Moyens de transport */}
                      <div className="rounded-xl border border-green-100 bg-white p-6 shadow-sm">
                        <h3 className="text-lg font-semibold text-green-700 mb-4 flex items-center">
                          <FaBus className="mr-2" />
                          Moyens de transport à proximité
                        </h3>
                        <div className="grid grid-cols-1 gap-3">
                          {["Métro", "Bus", "Tramway", "Parking public", "Parking privé", "Station de taxi", "Vélib/Vélos en libre-service"].map((transport) => {
                            const checked = registerForm.moyens_transport?.includes(transport);
                            return (
                              <label key={transport} className="flex items-center p-3 bg-white border border-gray-200 rounded-lg hover:border-green-400 hover:bg-green-50 transition-all duration-200 cursor-pointer group">
                                <span className="relative flex items-center">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => handleMultipleSelect("moyens_transport", transport)}
                                    className="w-5 h-5 rounded-lg border border-gray-300 bg-gray-100 transition-all duration-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500 checked:bg-green-600 checked:border-green-600"
                                    style={{ appearance: "none" }}
                                  />
                                  {checked && (
                                    <span className="pointer-events-none absolute left-0 top-0 w-5 h-5 flex items-center justify-center">
                                      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                                        <circle cx="10" cy="10" r="10" fill="#16a34a" />
                                        <path d="M6 10.5L9 13.5L14 8.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                      </svg>
                                    </span>
                                  )}
                                </span>
                                <span className="ml-3 text-sm font-medium text-gray-700 group-hover:text-green-600 transition-colors">
                                  {transport}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>

                      {/* Informations pratiques */}
                      <div className="rounded-xl border border-orange-100 bg-white p-6 shadow-sm">
                        <h3 className="text-lg font-semibold text-orange-700 mb-4 flex items-center">
                          <FaInfoCircle className="mr-2" />
                          Informations pratiques
                        </h3>
                        <textarea
                          name="informations_pratiques"
                          value={registerForm.informations_pratiques || ""}
                          onChange={handleChange}
                          rows={3}
                          className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 transition-all resize-none"
                          placeholder="Étage, accessibilité, entrée spécifique, code d'accès, instructions particulières..."
                        />
                        <p className="text-xs text-gray-500 mt-2">Informations utiles pour faciliter l'accès à votre cabinet</p>
                      </div>

                      {/* Jours disponibles */}
                      <div className="rounded-xl border border-indigo-100 bg-white p-6 shadow-sm">
                        <h3 className="text-lg font-semibold text-indigo-700 mb-4 flex items-center">
                          <FaCalendarAlt className="mr-2" />
                          Jours de consultation
                        </h3>
                        <div className="grid grid-cols-2 gap-3">
                          {["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"].map((jour) => {
                            const checked = registerForm.jours_disponibles?.includes(jour);
                            return (
                              <label key={jour} className="flex items-center p-3 bg-white border border-gray-200 rounded-lg hover:border-indigo-400 hover:bg-indigo-50 transition-all duration-200 cursor-pointer group">
                                <span className="relative flex items-center">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => handleMultipleSelect("jours_disponibles", jour)}
                                    className="w-5 h-5 rounded-lg border border-gray-300 bg-gray-100 transition-all duration-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 checked:bg-indigo-600 checked:border-indigo-600"
                                    style={{ appearance: "none" }}
                                  />
                                  {checked && (
                                    <span className="pointer-events-none absolute left-0 top-0 w-5 h-5 flex items-center justify-center">
                                      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                                        <circle cx="10" cy="10" r="10" fill="#4f46e5" />
                                        <path d="M6 10.5L9 13.5L14 8.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                      </svg>
                                    </span>
                                  )}
                                </span>
                                <span className="ml-3 text-sm font-medium text-gray-700 group-hover:text-indigo-600 transition-colors">
                                  {jour}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>

                      {/* Contact d'urgence */}
                      <div className="rounded-xl border border-red-100 bg-white p-6 shadow-sm">
                        <h3 className="text-lg font-semibold text-red-700 mb-4 flex items-center">
                          <FaPhoneAlt className="mr-2" />
                          Contact d'urgence
                        </h3>
                        <input
                          name="contact_urgence"
                          type="text"
                          value={registerForm.contact_urgence || ""}
                          onChange={handleChange}
                          className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 transition-all"
                          placeholder="Numéro ou instructions en cas d'urgence (ex: 15 - Samu, SOS Médecins...)"
                        />
                        <p className="text-xs text-gray-500 mt-2">Informations de contact en cas d'urgence médicale</p>
                      </div>

                      {/* RDV patients suivis uniquement (hide for pharmacie/parapharmacie) */}
                      {(!['pharmacie','parapharmacie'].includes(selectedRole?.name)) && (
                      <div className="rounded-xl border border-yellow-100 bg-white p-6 shadow-sm">
                        <h3 className="text-lg font-semibold text-yellow-700 mb-4 flex items-center">
                          <FaUserCheck className="mr-2" />
                          Politique de rendez-vous
                        </h3>
                        <label className="flex items-center p-3 bg-white border border-gray-200 rounded-lg hover:border-yellow-400 hover:bg-yellow-50 transition-all duration-200 cursor-pointer group">
                          <span className="relative flex items-center">
                            <input
                              type="checkbox"
                              name="rdv_patients_suivis_uniquement"
                              checked={registerForm.rdv_patients_suivis_uniquement || false}
                              onChange={(e) => setRegisterForm(prev => ({ ...prev, rdv_patients_suivis_uniquement: e.target.checked }))}
                              className="w-5 h-5 rounded-lg border border-gray-300 bg-gray-100 transition-all duration-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-yellow-500 checked:bg-yellow-600 checked:border-yellow-600"
                              style={{ appearance: "none" }}
                            />
                            {registerForm.rdv_patients_suivis_uniquement && (
                              <span className="pointer-events-none absolute left-0 top-0 w-5 h-5 flex items-center justify-center">
                                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                                  <circle cx="10" cy="10" r="10" fill="#d97706" />
                                  <path d="M6 10.5L9 13.5L14 8.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                              </span>
                            )}
                          </span>
                          <span className="ml-3 text-sm font-medium text-gray-700 group-hover:text-yellow-600 transition-colors">
                            Réserver la prise de rendez-vous en ligne aux patients déjà suivis
                          </span>
                        </label>
                      </div>
                      )}
                    </div>

                    {/* Horaires de travail - Dropdown Selectors */}
                    <div className="rounded-xl border border-purple-100 bg-white p-6 shadow-sm">
                      <h3 className="text-lg font-semibold text-purple-700 mb-4">
                        Horaires d'ouverture
                      </h3>
                      <div className="space-y-4">
                        <div className="relative">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                Heure d'ouverture
                              </label>
                              <select
                                name="horaire_start"
                                value={registerForm.horaire_start || "08:00"}
                                onChange={handleChange}
                                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
                              >
                                {Array.from({ length: 24 }, (_, i) => {
                                  const hour = i.toString().padStart(2, '0');
                                  return (
                                    <option key={hour} value={`${hour}:00`}>
                                      {hour}:00
                                    </option>
                                  );
                                })}
                              </select>
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                Heure de fermeture
                              </label>
                              <select
                                name="horaire_end"
                                value={registerForm.horaire_end || "18:00"}
                                onChange={handleChange}
                                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
                              >
                                {Array.from({ length: 24 }, (_, i) => {
                                  const hour = i.toString().padStart(2, '0');
                                  return (
                                    <option key={hour} value={`${hour}:00`}>
                                      {hour}:00
                                    </option>
                                  );
                                })}
                              </select>
                            </div>
                          </div>
                          <div className="flex items-center justify-center mt-4 p-4 bg-purple-50 rounded-lg">
                            <div className="text-center">
                              <p className="text-sm text-purple-600">Ouverture</p>
                              <p className="text-lg font-bold text-purple-800">
                                {registerForm.horaire_start || '08:00'}
                              </p>
                            </div>
                            <div className="text-purple-400 mx-4">→</div>
                            <div className="text-center">
                              <p className="text-sm text-purple-600">Fermeture</p>
                              <p className="text-lg font-bold text-purple-800">
                                {registerForm.horaire_end || '18:00'}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                      {formErrors.horaire_start && (
                        <p className="mt-1 text-xs text-red-600">
                          {formErrors.horaire_start}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}


              {/* Submit button */}
              <div className="pt-2 sm:pt-4 animate-in slide-in-from-bottom-4 duration-500 delay-1200">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 sm:py-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white font-semibold rounded-xl hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl hover:scale-[1.02] transform"
                >
                  {loading ? (
                    <div className="flex items-center justify-center">
                      <div className="animate-spin -ml-1 mr-3 h-5 w-5 text-white">
                        {/* Removed problematic SVG */}
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full"></div>
                      </div>
                      Création du compte...
                    </div>
                  ) : (
                    <span className="flex items-center justify-center">
                      <FaCheckCircle className="mr-2" />
                      Créer mon compte
                    </span>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
    </React.Fragment>
  );
}

export default Auth;