import {
  MdLocationOn,
  MdEmail,
  MdLock,
  MdPhone,
  MdAccessTime,
} from "react-icons/md";
import {
  AiOutlineFileText,
  AiOutlinePlus,
  AiOutlineMinus,
  AiOutlineCheckCircle,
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
import React, { useState, useEffect } from "react";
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

function Auth() {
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
  const [selectedTimeSlots, setSelectedTimeSlots] = useState([]);
  const [diplomaFile, setDiplomaFile] = useState(null);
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
    horaire_start: "",
    horaire_end: "",
    diplomas: [],
    adresse: "",
    ville: "",
    nom_etablissement: "",
    gerant_name: "",
    nbr_personnel: "",
    localisation: "",
    services: [],
    other_service: "",
  });

  // Validation states - only shown after form submission attempt
  const [formErrors, setFormErrors] = useState({});
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);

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
        errors.horaires = "Les horaires sont requis";
    } else if (selectedCategory === "organisation") {
      if (!registerForm.nom_etablissement)
        errors.nom_etablissement = "Le nom de l'établissement est requis";
      if (!registerForm.gerant_name)
        errors.gerant_name = "Le nom du gérant est requis";
      if (!registerForm.nbr_personnel)
        errors.nbr_personnel = "Le nombre de personnel est requis";
      if (!registerForm.localisation)
        errors.localisation = "La localisation est requise";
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

      // Auto-update name when gerant_name changes for organisations
      if (name === "gerant_name" && selectedCategory === "organisation") {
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
      // If "Aucune" is selected
      if (value === "Aucune") {
        // If it's already selected, clear it
        if (prev[name].includes("Aucune") && prev[name].length === 1) {
          return { ...prev, [name]: [] };
        }
        // Otherwise, select ONLY "Aucune" and clear all others
        return { ...prev, [name]: ["Aucune"] };
      }

      // If any other option is selected
      const newValues = [...prev[name]].filter((v) => v !== "Aucune"); // Remove "Aucune"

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
    const currentSlots = registerForm.horaires || [];
    let newSlots;

    if (currentSlots.includes(slot)) {
      newSlots = currentSlots.filter((s) => s !== slot);
    } else {
      newSlots = [...currentSlots, slot];
    }

    setRegisterForm((prev) => ({ ...prev, horaires: newSlots }));

    // Clear error if exists
    if (attemptedSubmit && formErrors.horaires) {
      const updatedErrors = { ...formErrors };
      delete updatedErrors.horaires;
      setFormErrors(updatedErrors);
    }
  };

  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files);
    const validFiles = files.filter(
      (file) =>
        file.type === "image/jpeg" ||
        file.type === "image/jpg" ||
        file.type === "application/pdf"
    );

    if (registerForm.diplomas.length + validFiles.length > 5) {
      toast.warning("Vous ne pouvez pas ajouter plus de 5 fichiers", {
        icon: <BsExclamationCircleFill className="text-yellow-500" />,
      });
      return;
    }

    setRegisterForm((prev) => ({
      ...prev,
      diplomas: [...prev.diplomas, ...validFiles],
    }));

    // Clear error if exists
    if (attemptedSubmit && formErrors.diplomas) {
      const updatedErrors = { ...formErrors };
      delete updatedErrors.diplomas;
      setFormErrors(updatedErrors);
    }
  };

  const removeFile = (index) => {
    const newFiles = registerForm.diplomas.filter((_, i) => i !== index);
    setRegisterForm((prev) => ({ ...prev, diplomas: newFiles }));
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

        toast.success("Connexion réussie !", {
          icon: <BsCheckCircleFill className="text-green-500" />,
        });

        // Redirect after successful login
        setTimeout(() => {
          // Get role from backend response
          const roleName =
            res.data.user.role?.name || res.data.user.role_name || "";
          if (res.data.user.id === 11) {
            window.location.href = "/admin";
          } else if (
            ["medecin", "kine", "orthophoniste", "psychologue"].includes(
              roleName
            )
          ) {
            window.location.href = "/doc";
          } else if (roleName === "patient") {
            window.location.href = "/patient";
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

    try {
      const formData = new FormData();

      // Add common fields
      // For clinics, set name to be the same as gerant_name if not provided
      if (
        selectedRole.name === "clinique" &&
        !registerForm.name &&
        registerForm.gerant_name
      ) {
        formData.append("name", registerForm.gerant_name);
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
        formData.append("adresse", registerForm.adresse || "");
        formData.append("ville", registerForm.ville || "");

        // Add diplomas - each file needs to be appended separately
        if (registerForm.diplomas && registerForm.diplomas.length > 0) {
          registerForm.diplomas.forEach((file, index) => {
            formData.append(`diplomas[${index}]`, file);
          });
        }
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
        formData.append("nom_etablissement", registerForm.nom_etablissement);
        formData.append("gerant_name", registerForm.gerant_name);
        formData.append("nbr_personnel", registerForm.nbr_personnel);
        formData.append("localisation", registerForm.localisation);
        formData.append("adresse", registerForm.adresse || ""); // Make sure adresse is always included
        formData.append("ville", registerForm.ville || "");

        // Handle services with "Autres" option
        let services = [...(registerForm.services || [])];

        if (services.includes("Autres") && registerForm.other_service) {
          // Remove "Autres" and add the custom service instead
          services = services.filter((s) => s !== "Autres");
          services.push(registerForm.other_service);
        }

        formData.append("services", JSON.stringify(services));

        // Include other_service as a separate field to ensure it's available on the backend
        if (registerForm.other_service) {
          formData.append("other_service", registerForm.other_service);
        }

        // Add opening hours for organisations if available
        if (registerForm.horaire_start) {
          formData.append("horaire_start", registerForm.horaire_start);
        }

        if (registerForm.horaire_end) {
          formData.append("horaire_end", registerForm.horaire_end);
        }

        // Add adresse for all organizations if available
        if (registerForm.adresse) {
          formData.append("adresse", registerForm.adresse);
        }
      }

      // Display loading toast
      const loadingToastId = toast.loading(
        "Création de votre compte en cours..."
      );

      // Debug code to see what's being sent to the server
      console.log("Form data being sent:");
      for (let pair of formData.entries()) {
        console.log(pair[0] + ": " + pair[1]);
      }

      // API request
      const response = await api.post("/register", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
          Accept: "application/json",
        },
      });

      if (response.status === 201 || response.status === 200) {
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
            window.location.href = "/patient";
          } else {
            window.location.href = "/";
          }
        }, 2000);
      } else {
        throw new Error(response.data.message || "Registration failed");
      }
    } catch (error) {
      console.error("Registration error:", error);

      let errorMessage = "Une erreur est survenue lors de l'inscription";

      if (error.response) {
        if (error.response.data.message) {
          errorMessage = error.response.data.message;
        } else if (error.response.data.errors) {
          // Format validation errors for better readability
          const errors = Object.values(error.response.data.errors).flat();
          errorMessage = errors.join("\n");
        }
      }

      toast.error(errorMessage, {
        icon: <BsExclamationCircleFill className="text-red-500" />,
        autoClose: 5000,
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

  // Add this effect to automatically set name based on gerant_name for organisations
  useEffect(() => {
    if (
      selectedCategory === "organisation" &&
      registerForm.gerant_name &&
      !registerForm.name
    ) {
      setRegisterForm((prev) => ({ ...prev, name: prev.gerant_name }));
    }
  }, [selectedCategory, registerForm.gerant_name]);

  // Helper for single specialty selection
  const handleSingleSpecialtySelect = (option) => {
    setRegisterForm((prev) => ({
      ...prev,
      specialty: [option],
      other_specialty: option === "Autres" ? prev.other_specialty : "",
    }));
  };

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Background elements */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 via-transparent to-purple-50/50" />
      <div className="absolute top-10 left-2 w-40 h-40 sm:top-20 sm:left-20 sm:w-72 sm:h-72 bg-blue-200/20 rounded-full blur-3xl animate-pulse" />
      <div
        className="absolute bottom-10 right-2 w-56 h-56 sm:bottom-20 sm:right-20 sm:w-96 sm:h-96 bg-purple-200/20 rounded-full blur-3xl animate-pulse"
        style={{ animationDelay: "2s" }}
      />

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
                      {Object.entries(categoryInfo).map(([category, info]) => (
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
                        Se connecter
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

            <div className="text-center mb-8 animate-in fade-in duration-700 delay-200">
              <div className="mb-4">
                <div
                  className={`inline-flex p-2 sm:p-3 rounded-full bg-gradient-to-r ${categoryInfo[selectedCategory].color} text-white mb-3 animate-in zoom-in duration-500 delay-300`}
                >
                  {categoryInfo[selectedCategory].icon}
                </div>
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
                        
                        {/* Time Range Slider */}
                        <div className="px-4 py-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl">
                          <div className="relative">
                            {/* Hour markers */}
                            <div className="flex justify-between text-xs text-gray-500 mb-2">
                              <span>00:00</span>
                              <span>04:00</span>
                              <span>08:00</span>
                              <span>12:00</span>
                              <span>16:00</span>
                              <span>20:00</span>
                              <span>23:59</span>
                            </div>
                            
                            {/* Range slider track */}
                            <div className="relative h-3 bg-gray-200 rounded-full mb-4">
                              <div 
                                className="absolute h-3 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full"
                                style={{
                                  left: `${(parseInt(registerForm.horaire_start?.split(':')[0] || '8') / 24) * 100}%`,
                                  width: `${((parseInt(registerForm.horaire_end?.split(':')[0] || '18') - parseInt(registerForm.horaire_start?.split(':')[0] || '8')) / 24) * 100}%`
                                }}
                              />
                              
                              {/* Start time handle */}
                              <div 
                                className="absolute w-6 h-6 bg-blue-600 border-3 border-white rounded-full shadow-lg cursor-grab active:cursor-grabbing transform -translate-y-1.5 hover:scale-110 transition-transform"
                                style={{
                                  left: `calc(${(parseInt(registerForm.horaire_start?.split(':')[0] || '8') / 24) * 100}% - 12px)`
                                }}
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  const trackElement = e.currentTarget.parentElement;
                                  const handleMouseMove = (moveEvent) => {
                                    const rect = trackElement.getBoundingClientRect();
                                    const x = moveEvent.clientX - rect.left;
                                    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
                                    const hour = Math.round((percentage / 100) * 24);
                                    const timeString = `${hour.toString().padStart(2, '0')}:00`;
                                    setRegisterForm((prev) => ({
                                      ...prev,
                                      horaire_start: timeString,
                                      horaire_end: parseInt(prev.horaire_end?.split(':')[0] || '18') <= hour 
                                        ? `${Math.min(23, hour + 1).toString().padStart(2, '0')}:00` 
                                        : prev.horaire_end
                                    }));
                                  };
                                  const handleMouseUp = () => {
                                    document.removeEventListener('mousemove', handleMouseMove);
                                    document.removeEventListener('mouseup', handleMouseUp);
                                  };
                                  document.addEventListener('mousemove', handleMouseMove);
                                  document.addEventListener('mouseup', handleMouseUp);
                                }}
                              />
                              
                              {/* End time handle */}
                              <div 
                                className="absolute w-6 h-6 bg-indigo-600 border-3 border-white rounded-full shadow-lg cursor-grab active:cursor-grabbing transform -translate-y-1.5 hover:scale-110 transition-transform"
                                style={{
                                  left: `calc(${(parseInt(registerForm.horaire_end?.split(':')[0] || '18') / 24) * 100}% - 12px)`
                                }}
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  const trackElement = e.currentTarget.parentElement;
                                  const handleMouseMove = (moveEvent) => {
                                    const rect = trackElement.getBoundingClientRect();
                                    const x = moveEvent.clientX - rect.left;
                                    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
                                    const hour = Math.round((percentage / 100) * 24);
                                    const timeString = `${hour.toString().padStart(2, '0')}:00`;
                                    setRegisterForm((prev) => ({
                                      ...prev,
                                      horaire_end: timeString,
                                      horaire_start: parseInt(prev.horaire_start?.split(':')[0] || '8') >= hour 
                                        ? `${Math.max(0, hour - 1).toString().padStart(2, '0')}:00` 
                                        : prev.horaire_start
                                    }));
                                  };
                                  const handleMouseUp = () => {
                                    document.removeEventListener('mousemove', handleMouseMove);
                                    document.removeEventListener('mouseup', handleMouseUp);
                                  };
                                  document.addEventListener('mousemove', handleMouseMove);
                                  document.addEventListener('mouseup', handleMouseUp);
                                }}
                              />
                            </div>
                            
                            {/* Hidden range inputs for fallback */}
                            <input
                              type="range"
                              min="0"
                              max="23"
                              value={parseInt(registerForm.horaire_start?.split(':')[0] || '8')}
                              onChange={(e) => {
                                const hour = parseInt(e.target.value);
                                const timeString = `${hour.toString().padStart(2, '0')}:00`;
                                setRegisterForm((prev) => ({
                                  ...prev,
                                  horaire_start: timeString,
                                  horaire_end: parseInt(prev.horaire_end?.split(':')[0] || '18') <= hour 
                                    ? `${Math.min(23, hour + 1).toString().padStart(2, '0')}:00` 
                                    : prev.horaire_end
                                }));
                              }}
                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            />
                            
                            <input
                              type="range"
                              min="1"
                              max="23"
                              value={parseInt(registerForm.horaire_end?.split(':')[0] || '18')}
                              onChange={(e) => {
                                const hour = parseInt(e.target.value);
                                const timeString = `${hour.toString().padStart(2, '0')}:00`;
                                setRegisterForm((prev) => ({
                                  ...prev,
                                  horaire_end: timeString,
                                  horaire_start: parseInt(prev.horaire_start?.split(':')[0] || '8') >= hour 
                                    ? `${Math.max(0, hour - 1).toString().padStart(2, '0')}:00` 
                                    : prev.horaire_start
                                }));
                              }}
                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            />
                          </div>
                          
                          {/* Selected time display */}
                          <div className="flex items-center justify-center space-x-4 mt-4">
                            <div className="flex items-center space-x-2 bg-white px-4 py-2 rounded-lg shadow-sm">
                              <MdAccessTime className="text-blue-500" />
                              <span className="font-medium text-gray-700">
                                {registerForm.horaire_start || '08:00'}
                              </span>
                            </div>
                            <div className="text-gray-400">à</div>
                            <div className="flex items-center space-x-2 bg-white px-4 py-2 rounded-lg shadow-sm">
                              <MdAccessTime className="text-indigo-500" />
                              <span className="font-medium text-gray-700">
                                {registerForm.horaire_end || '18:00'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    {formErrors.horaires && (
                      <p className="mt-1 text-xs text-red-600">
                        {formErrors.horaires}
                      </p>
                    )}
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

                  {/* Diplômes et certificats */}
                  <div className="rounded-xl border border-blue-100 bg-white p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-blue-700 mb-4">
                      Diplômes et certificats
                    </h3>
                    <input
                      type="file"
                      multiple
                      accept=".jpg,.jpeg,.pdf"
                      onChange={handleFileUpload}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                    />

                    {registerForm.diplomas.length > 0 && (
                      <div className="space-y-2 mt-2">
                        {registerForm.diplomas.map((file, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between p-2 bg-gray-50 rounded-lg border border-gray-200"
                          >
                            <span className="text-xs text-gray-700">
                              {file.name}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeFile(index)}
                              className="text-red-500 hover:text-red-700 text-xs font-medium"
                            >
                              Supprimer
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <p className="text-xs text-gray-500 mt-2">
                      Maximum 5 fichiers (JPG ou PDF)
                    </p>
                  </div>
                </div>
              )}

              {/* Organisation specific fields */}
              {["clinique", "pharmacie", "parapharmacie", "labo_analyse", "centre_radiologie"].includes(selectedRole.name) && (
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
                      Nom du gérant
                    </label>
                    <input
                      name="gerant_name"
                      type="text"
                      required
                      value={registerForm.gerant_name}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
                      placeholder="Nom du gérant"
                    />
                    <label className="block text-sm font-medium text-gray-700 mb-1 mt-4">
                      Nombre de personnel
                    </label>
                    <input
                      name="nbr_personnel"
                      type="number"
                      required
                      value={registerForm.nbr_personnel}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
                      placeholder="Nombre de personnel"
                    />
                    <label className="block text-sm font-medium text-gray-700 mb-1 mt-4 flex items-center">
                      <MdLocationOn className="mr-2 text-purple-500" />
                      Localisation
                    </label>
                    <div className="relative">
                      <input
                        name="localisation"
                        type="text"
                        required
                        value={registerForm.localisation}
                        onChange={handleChange}
                        className="w-full px-4 py-3 pr-12 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
                        placeholder="Cliquez sur l'icône pour choisir votre localisation"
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
                                      setRegisterForm(prev => ({ ...prev, localisation: data.display_name }));
                                      toast.success("Localisation détectée automatiquement!");
                                    }
                                  })
                                  .catch(() => {
                                    // Fallback: just set coordinates
                                    const location = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
                                    setRegisterForm(prev => ({ ...prev, localisation: location }));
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

                    {/* Horaires de travail - Range Slider */}
                    <div className="mt-4">
                      <label className="block text-sm font-medium text-gray-700 mb-3">
                        Horaires d'ouverture
                      </label>
                      
                      {/* Time Range Slider */}
                      <div className="px-4 py-6 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl">
                        <div className="relative">
                          {/* Hour markers */}
                          <div className="flex justify-between text-xs text-gray-500 mb-2">
                            <span>00:00</span>
                            <span>04:00</span>
                            <span>08:00</span>
                            <span>12:00</span>
                            <span>16:00</span>
                            <span>20:00</span>
                            <span>23:59</span>
                          </div>
                          
                          {/* Range slider track */}
                          <div className="relative h-3 bg-gray-200 rounded-full mb-4">
                            <div 
                              className="absolute h-3 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full"
                              style={{
                                left: `${(parseInt(registerForm.horaire_start?.split(':')[0] || '8') / 24) * 100}%`,
                                width: `${((parseInt(registerForm.horaire_end?.split(':')[0] || '18') - parseInt(registerForm.horaire_start?.split(':')[0] || '8')) / 24) * 100}%`
                              }}
                            />
                            
                            {/* Start time handle */}
                            <div 
                              className="absolute w-6 h-6 bg-purple-600 border-3 border-white rounded-full shadow-lg cursor-grab active:cursor-grabbing transform -translate-y-1.5 hover:scale-110 transition-transform"
                              style={{
                                left: `calc(${(parseInt(registerForm.horaire_start?.split(':')[0] || '8') / 24) * 100}% - 12px)`
                              }}
                              onMouseDown={(e) => {
                                e.preventDefault();
                                const trackElement = e.currentTarget.parentElement;
                                const handleMouseMove = (moveEvent) => {
                                  const rect = trackElement.getBoundingClientRect();
                                  const x = moveEvent.clientX - rect.left;
                                  const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
                                  const hour = Math.round((percentage / 100) * 24);
                                  const timeString = `${hour.toString().padStart(2, '0')}:00`;
                                  setRegisterForm((prev) => ({
                                    ...prev,
                                    horaire_start: timeString,
                                    horaire_end: parseInt(prev.horaire_end?.split(':')[0] || '18') <= hour 
                                      ? `${Math.min(23, hour + 1).toString().padStart(2, '0')}:00` 
                                      : prev.horaire_end
                                  }));
                                };
                                const handleMouseUp = () => {
                                  document.removeEventListener('mousemove', handleMouseMove);
                                  document.removeEventListener('mouseup', handleMouseUp);
                                };
                                document.addEventListener('mousemove', handleMouseMove);
                                document.addEventListener('mouseup', handleMouseUp);
                              }}
                            />
                            
                            {/* End time handle */}
                            <div 
                              className="absolute w-6 h-6 bg-pink-600 border-3 border-white rounded-full shadow-lg cursor-grab active:cursor-grabbing transform -translate-y-1.5 hover:scale-110 transition-transform"
                              style={{
                                left: `calc(${(parseInt(registerForm.horaire_end?.split(':')[0] || '18') / 24) * 100}% - 12px)`
                              }}
                              onMouseDown={(e) => {
                                e.preventDefault();
                                const trackElement = e.currentTarget.parentElement;
                                const handleMouseMove = (moveEvent) => {
                                  const rect = trackElement.getBoundingClientRect();
                                  const x = moveEvent.clientX - rect.left;
                                  const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
                                  const hour = Math.round((percentage / 100) * 24);
                                  const timeString = `${hour.toString().padStart(2, '0')}:00`;
                                  setRegisterForm((prev) => ({
                                    ...prev,
                                    horaire_end: timeString,
                                    horaire_start: parseInt(prev.horaire_start?.split(':')[0] || '8') >= hour 
                                      ? `${Math.max(0, hour - 1).toString().padStart(2, '0')}:00` 
                                      : prev.horaire_start
                                  }));
                                };
                                const handleMouseUp = () => {
                                  document.removeEventListener('mousemove', handleMouseMove);
                                  document.removeEventListener('mouseup', handleMouseUp);
                                };
                                document.addEventListener('mousemove', handleMouseMove);
                                document.addEventListener('mouseup', handleMouseUp);
                              }}
                            />
                          </div>
                          
                          {/* Hidden range inputs for fallback */}
                          <input
                            type="range"
                            min="0"
                            max="23"
                            value={parseInt(registerForm.horaire_start?.split(':')[0] || '8')}
                            onChange={(e) => {
                              const hour = parseInt(e.target.value);
                              const timeString = `${hour.toString().padStart(2, '0')}:00`;
                              setRegisterForm((prev) => ({
                                ...prev,
                                horaire_start: timeString,
                                horaire_end: parseInt(prev.horaire_end?.split(':')[0] || '18') <= hour 
                                  ? `${Math.min(23, hour + 1).toString().padStart(2, '0')}:00` 
                                  : prev.horaire_end
                              }));
                            }}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          />
                          
                          <input
                            type="range"
                            min="1"
                            max="23"
                            value={parseInt(registerForm.horaire_end?.split(':')[0] || '18')}
                            onChange={(e) => {
                              const hour = parseInt(e.target.value);
                              const timeString = `${hour.toString().padStart(2, '0')}:00`;
                              setRegisterForm((prev) => ({
                                ...prev,
                                horaire_end: timeString,
                                horaire_start: parseInt(prev.horaire_start?.split(':')[0] || '8') >= hour 
                                  ? `${Math.max(0, hour - 1).toString().padStart(2, '0')}:00` 
                                  : prev.horaire_start
                              }));
                            }}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          />
                        </div>
                        
                        {/* Selected time display */}
                        <div className="flex items-center justify-center space-x-4 mt-4">
                          <div className="flex items-center space-x-2 bg-white px-4 py-2 rounded-lg shadow-sm">
                            <MdAccessTime className="text-purple-500" />
                            <span className="font-medium text-gray-700">
                              {registerForm.horaire_start || '08:00'}
                            </span>
                          </div>
                          <div className="text-gray-400">à</div>
                          <div className="flex items-center space-x-2 bg-white px-4 py-2 rounded-lg shadow-sm">
                            <MdAccessTime className="text-pink-500" />
                            <span className="font-medium text-gray-700">
                              {registerForm.horaire_end || '18:00'}
                            </span>
                          </div>
                        </div>
                      </div>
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
  );
}

export default Auth;