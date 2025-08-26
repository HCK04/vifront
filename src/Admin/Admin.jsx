import React, { useEffect, useState } from "react";
import { 
  FaUsers, 
  FaFileAlt, 
  FaSpinner, 
  FaSearch, 
  FaPlus, 
  FaTachometerAlt,
  FaUserMd,
  FaCalendarAlt,
  FaChartBar,
  FaEdit,
  FaTrash,
  FaEye
} from "react-icons/fa";
import api from "../api";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const PAGE_SIZE = 10;

export default function Admin() {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [filterRole, setFilterRole] = useState("");
  const [editingUser, setEditingUser] = useState(null);
  const [formUser, setFormUser] = useState({
    name: "",
    email: "",
    password: "",
    role_id: "",
    phone: "",
  });

  // Modal state
  const [showModal, setShowModal] = useState(false);

  // Pagination state for users
  const [userPage, setUserPage] = useState(1);

  // Annonces state
  const [annonces, setAnnonces] = useState([]);
  const [editingAnnonce, setEditingAnnonce] = useState(null);
  const [formAnnonce, setFormAnnonce] = useState({
    title: "",
    description: "",
    doctor_id: "",
    pourcentage_reduction: "",
  });

  // Modal state for annonces
  const [showAnnonceModal, setShowAnnonceModal] = useState(false);

  // Pagination state for annonces
  const [annoncePage, setAnnoncePage] = useState(1);

  // Add this state for navigation!
  const [activeSection, setActiveSection] = useState("users");
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddUserForm, setShowAddUserForm] = useState(false);

  useEffect(() => {
    // Loader animation until all data fetched
    const fetchAll = async () => {
      setLoading(true);
      await Promise.all([fetchUsers(), fetchRoles(), fetchAnnonces()]);
      setLoading(false);
    };
    fetchAll();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await api.get("/users"); // Removed extra /api prefix
      setUsers(res.data);
    } catch (e) {}
  };

  const fetchRoles = async () => {
    try {
      const res = await api.get("/roles"); // Removed extra /api prefix
      setRoles(res.data);
    } catch (e) {}
  };

  const fetchAnnonces = async () => {
    try {
      const res = await api.get("/annonces"); // Removed extra /api prefix
      setAnnonces(res.data);
    } catch (e) {}
  };

  // Helper for role display
  const formatRoleName = (roleName) => {
    if (!roleName) return "";
    return roleName
      .replace(/_/g, " ")
      .replace(/\b\w/g, (l) => l.toUpperCase());
  };

  // Filter users by role and search
  const filteredUsers = users
    .filter((u) =>
      filterRole ? String(u.role_id) === String(filterRole) : true
    )
    .filter((u) =>
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

  // Pagination for users
  const paginatedUsers = filteredUsers.slice(0, userPage * PAGE_SIZE);
  const hasMoreUsers = paginatedUsers.length < filteredUsers.length;

  // Pagination for annonces
  const paginatedAnnonces = annonces.slice(0, annoncePage * PAGE_SIZE);
  const hasMoreAnnonces = paginatedAnnonces.length < annonces.length;

  // Delete user
  const handleUserDelete = async (id) => {
    if (window.confirm("Supprimer cet utilisateur ?")) {
      try {
        console.log(`Attempting to delete user ${id}`);
        const response = await api.delete(`/users/${id}`); // Not /api/users/${id}
        console.log("Delete response:", response);
        toast.success("Utilisateur supprimé !");
        fetchUsers();
      } catch (error) {
        console.error("Delete error:", error);
        
        let errorMessage = "Erreur lors de la suppression de l'utilisateur";
        
        if (error.response) {
          // The request was made and the server responded with a status code
          // that falls out of the range of 2xx
          if (error.response.data && error.response.data.message) {
            errorMessage = error.response.data.message;
          } else if (error.response.status === 400) {
            errorMessage = "Cet utilisateur a des données associées et ne peut pas être supprimé";
          } else if (error.response.status === 403) {
            errorMessage = "Vous n'avez pas les permissions pour supprimer cet utilisateur";
          } else if (error.response.status === 500) {
            errorMessage = "Erreur serveur lors de la suppression de l'utilisateur";
          }
        } else if (error.request) {
          // The request was made but no response was received
          errorMessage = "Pas de réponse du serveur. Vérifiez votre connexion internet";
        }
        
        toast.error(errorMessage);
      }
    }
  };

  // Add or update user
  const handleUserSubmit = async (e) => {
    e.preventDefault();
    try {
      let payload = { ...formUser };
      if (editingUser && !formUser.password) {
        // Remove password if empty (don't send empty string)
        delete payload.password;
      }
      if (editingUser) {
        await api.put(`/users/${editingUser.id}`, payload);
        toast.success("Utilisateur mis à jour !");
      } else {
        await api.post("/users", payload);
        toast.success("Utilisateur ajouté !");
      }
      setFormUser({
        name: "",
        email: "",
        password: "",
        role_id: "",
        phone: "",
      });
      setEditingUser(null);
      setShowModal(false);
      setShowAddUserForm(false);
      fetchUsers();
    } catch (error) {
      let errorMessage = "Erreur lors de la sauvegarde";
      if (error.response && error.response.data && error.response.data.message) {
        errorMessage = error.response.data.message;
      } else if (error.response && error.response.status === 422) {
        errorMessage = "Données invalides. Vérifiez les champs du formulaire.";
      }
      toast.error(errorMessage);
    }
  };

  // Edit user
  const handleUserEdit = (user) => {
    setEditingUser(user);
    setFormUser({
      name: user.name,
      email: user.email,
      password: "",
      role_id: user.role_id,
      phone: user.phone || "",
    });
    setShowModal(true);
  };

  // Edit annonce
  const handleAnnonceEdit = (annonce) => {
    setEditingAnnonce(annonce);
    setFormAnnonce({
      title: annonce.title,
      description: annonce.description,
      doctor_id: String(annonce.doctor_id),
      pourcentage_reduction: annonce.pourcentage_reduction || "",
      is_active: annonce.is_active === undefined ? true : annonce.is_active,
    });
    setShowAnnonceModal(true);
  };

  // Delete annonce
  const handleAnnonceDelete = async (id) => {
    if (window.confirm("Supprimer cette annonce ?")) {
      await api.delete(`/annonces/${id}`);
      toast.success("Annonce supprimée !");
      fetchAnnonces();
    }
  };

  // Add or update annonce
  const handleAnnonceSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingAnnonce) {
        console.log(`Updating annonce ${editingAnnonce.id}`, formAnnonce);
        const response = await api.put(`/annonces/${editingAnnonce.id}`, formAnnonce); // Not /api/annonces/...

        console.log("Update annonce response:", response);
        toast.success("Annonce mise à jour !");
      } else {
        console.log("Creating new annonce", formAnnonce);
        const response = await api.post("/annonces", formAnnonce); // Not /api/annonces
        console.log("Create annonce response:", response);
        toast.success("Annonce ajoutée !");
      }
      
      setFormAnnonce({
        title: "",
        description: "",
        doctor_id: "",
        pourcentage_reduction: "",
      });
      setEditingAnnonce(null);
      setShowAnnonceModal(false);
      fetchAnnonces();
    } catch (error) {
      console.error("Annonce submit error:", error);
      
      let errorMessage = "Erreur lors de la sauvegarde de l'annonce";
      
      if (error.response && error.response.data && error.response.data.message) {
        errorMessage = error.response.data.message;
      } else if (error.response && error.response.status === 422) {
        errorMessage = "Données invalides. Vérifiez les champs du formulaire.";
      }
      
      toast.error(errorMessage);
    }
  };

  // Loader animation
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center bg-white p-8 rounded-2xl shadow-xl">
          <FaSpinner className="animate-spin text-5xl text-blue-600 mx-auto mb-4" />
          <p className="text-gray-700 text-lg font-medium">Chargement du tableau de bord...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <ToastContainer position="top-right" autoClose={3000} />
      
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-8">
          <div className="text-center">
            <FaTachometerAlt className="text-6xl text-blue-600 mx-auto mb-4" />
            <h1 className="text-4xl font-bold text-gray-800 mb-2">
              Tableau de Bord Administrateur
            </h1>
            <p className="text-gray-600 text-lg">Gérez les utilisateurs et les annonces de la plateforme</p>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-blue-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">Total Utilisateurs</p>
                <p className="text-3xl font-bold text-gray-800">{users.length}</p>
              </div>
              <FaUsers className="text-4xl text-blue-500" />
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-green-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">Total Annonces</p>
                <p className="text-3xl font-bold text-gray-800">{annonces.length}</p>
              </div>
              <FaFileAlt className="text-4xl text-green-500" />
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-purple-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">Médecins</p>
                <p className="text-3xl font-bold text-gray-800">
                  {users.filter(u => roles.find(r => r.id === u.role_id)?.name === 'medecin').length}
                </p>
              </div>
              <FaUserMd className="text-4xl text-purple-500" />
            </div>
          </div>
        </div>

        {/* Navigation */}
        <div className="mb-8">
          <div className="bg-white rounded-2xl shadow-lg p-2">
            <div className="flex gap-2 justify-center">
              <button
                className={`px-8 py-4 rounded-xl font-semibold transition-all duration-300 flex items-center gap-3 ${
                  activeSection === "users"
                    ? "bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg transform scale-105"
                    : "text-blue-600 hover:bg-blue-50 hover:scale-105"
                }`}
                onClick={() => setActiveSection("users")}
              >
                <FaUsers className="text-xl" />
                <span className="text-lg">Utilisateurs</span>
              </button>
              <button
                className={`px-8 py-4 rounded-xl font-semibold transition-all duration-300 flex items-center gap-3 ${
                  activeSection === "annonces"
                    ? "bg-gradient-to-r from-green-500 to-green-600 text-white shadow-lg transform scale-105"
                    : "text-green-600 hover:bg-green-50 hover:scale-105"
                }`}
                onClick={() => setActiveSection("annonces")}
              >
                <FaFileAlt className="text-xl" />
                <span className="text-lg">Annonces</span>
              </button>
            </div>
          </div>
        </div>
        {/* Users Section */}
        {activeSection === "users" && (
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-3xl font-bold text-gray-800 flex items-center">
                <FaUsers className="mr-3 text-blue-600" />
                Gestion des Utilisateurs
              </h2>
              <div className="flex items-center gap-4">
                <div className="relative">
                  <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Rechercher un utilisateur..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent w-64"
                  />
                </div>
                <button
                  className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white px-6 py-3 rounded-xl font-semibold transition-all duration-300 flex items-center gap-2 shadow-lg hover:shadow-xl"
                  onClick={() => {
                    setShowAddUserForm(true);
                    setEditingUser(null);
                    setFormUser({
                      name: "",
                      email: "",
                      password: "",
                      role_id: "",
                      phone: "",
                    });
                  }}
                >
                  <FaPlus className="text-sm" />
                  Nouvel Utilisateur
                </button>
              </div>
            </div>
            
            {/* Add User Form (inline or modal) */}
            {(showAddUserForm || editingUser) && (
                <form
                  onSubmit={handleUserSubmit}
                  className="mb-6 flex gap-2 flex-wrap items-end bg-white p-6 rounded-2xl shadow-lg border border-blue-100"
                >
                  <input
                    type="text"
                    placeholder="Nom"
                    value={formUser.name}
                    onChange={(e) =>
                      setFormUser({ ...formUser, name: e.target.value })
                    }
                    className="border rounded px-3 py-2"
                    required
                  />
                  <input
                    type="email"
                    placeholder="Email"
                    value={formUser.email}
                    onChange={(e) =>
                      setFormUser({ ...formUser, email: e.target.value })
                    }
                    className="border rounded px-3 py-2"
                    required
                  />
                  <input
                    type="password"
                    placeholder={
                      editingUser ? "Nouveau mot de passe (optionnel)" : "Mot de passe"
                    }
                    value={formUser.password}
                    onChange={(e) =>
                      setFormUser({ ...formUser, password: e.target.value })
                    }
                    className="border rounded px-3 py-2"
                    required={!editingUser}
                  />
                  <input
                    type="text"
                    placeholder="Téléphone"
                    value={formUser.phone}
                    onChange={(e) =>
                      setFormUser({ ...formUser, phone: e.target.value })
                    }
                    className="border rounded px-3 py-2"
                  />
                  <select
                    value={formUser.role_id}
                    onChange={(e) =>
                      setFormUser({ ...formUser, role_id: e.target.value })
                    }
                    className="border rounded px-3 py-2 bg-blue-50 font-semibold text-blue-700"
                    required
                  >
                    <option value="">Type de compte</option>
                    {roles.map((role) => (
                      <option key={role.id} value={role.id}>
                        {formatRoleName(role.name)}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded font-semibold transition"
                  >
                    {editingUser ? "Mettre à jour" : "Ajouter"}
                  </button>
                  {(editingUser || showAddUserForm) && (
                    <button
                      type="button"
                      className="bg-gray-400 hover:bg-gray-500 text-white px-4 py-2 rounded font-semibold transition"
                      onClick={() => {
                        setEditingUser(null);
                        setShowAddUserForm(false);
                        setFormUser({
                          name: "",
                          email: "",
                          password: "",
                          role_id: "",
                          phone: "",
                        });
                        setShowModal(false);
                      }}
                    >
                      Annuler
                    </button>
                  )}
                </form>
              )}
              {/* Filter by account type */}
              <div className="mb-4 flex gap-2 items-center">
                <label className="font-semibold">Filtrer par type:</label>
                <select
                  value={filterRole}
                  onChange={(e) => setFilterRole(e.target.value)}
                  className="border rounded-full px-4 py-2 bg-blue-50 font-semibold text-blue-700 shadow"
                >
                  <option value="">Tous</option>
                  {roles.map((role) => (
                    <option key={role.id} value={role.id}>
                      {formatRoleName(role.name)}
                    </option>
                  ))}
                </select>
              </div>
              {/* Users Table */}
              <div className="overflow-x-auto">
                <div className="w-full min-w-[400px]">
                  <table className="w-full border mb-4 rounded-2xl overflow-hidden shadow-lg bg-white">
                    <thead>
                      <tr className="bg-blue-200 text-blue-900">
                        <th className="p-3">Nom</th>
                        <th className="p-3">Email</th>
                        <th className="p-3">Téléphone</th>
                        <th className="p-3">Type</th>
                        <th className="p-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedUsers.map((u) => (
                        <tr
                          key={u.id}
                          className="border-t hover:bg-blue-50 transition"
                        >
                          <td className="p-3 font-semibold">{u.name}</td>
                          <td className="p-3">{u.email}</td>
                          <td className="p-3">{u.phone}</td>
                          <td className="p-3">
                            {formatRoleName(
                              roles.find(
                                (r) => String(r.id) === String(u.role_id)
                              )?.name
                            ) || u.role_id}
                          </td>
                          <td className="p-3">
                            <button
                              className="text-blue-600 hover:underline mr-2 font-semibold"
                              onClick={() => {
                                setEditingUser(u);
                                setShowAddUserForm(false);
                              }}
                            >
                              Modifier
                            </button>
                            <button
                              className="text-red-600 hover:underline font-semibold"
                              onClick={() => handleUserDelete(u.id)}
                            >
                              Supprimer
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {hasMoreUsers && (
                  <div className="flex justify-center mb-2">
                    <button
                      className="bg-blue-200 text-blue-700 px-4 py-2 rounded-full shadow hover:bg-blue-300 transition font-semibold"
                      onClick={() => setUserPage(userPage + 1)}
                    >
                      Charger plus d'utilisateurs
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

        {/* Annonces Section */}
        {activeSection === "annonces" && (
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-3xl font-bold text-gray-800 flex items-center">
                <FaFileAlt className="mr-3 text-green-600" />
                Gestion des Annonces
              </h2>
              <button
                className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white px-6 py-3 rounded-xl font-semibold transition-all duration-300 flex items-center gap-2 shadow-lg hover:shadow-xl"
                onClick={() => {
                  setEditingAnnonce(null);
                  setFormAnnonce({
                    title: "",
                    description: "",
                    doctor_id: "",
                    pourcentage_reduction: "",
                  });
                  setShowAnnonceModal(true);
                }}
              >
                <FaPlus className="text-sm" />
                Ajouter Annonce
              </button>
            </div>
            
            <div className="mb-4 flex items-center gap-2">
              <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm font-semibold shadow">
                Total: {annonces.length}
              </span>
            </div>
            
            {/* Modal for add/update annonce */}
            {showAnnonceModal && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
                <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-3xl font-bold text-green-700 flex items-center gap-3">
                      <FaFileAlt className="text-green-600" />
                      {editingAnnonce ? "Modifier l'annonce" : "Ajouter une nouvelle annonce"}
                    </h3>
                    <button
                      type="button"
                      className="text-gray-500 hover:text-gray-700 text-2xl"
                      onClick={() => {
                        setShowAnnonceModal(false);
                        setEditingAnnonce(null);
                        setFormAnnonce({
                          title: "",
                          description: "",
                          doctor_id: "",
                          pourcentage_reduction: "",
                        });
                      }}
                    >
                      ×
                    </button>
                  </div>
                  
                  <form onSubmit={handleAnnonceSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          Titre de l'annonce
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: Consultation générale"
                          value={formAnnonce.title}
                          onChange={(e) =>
                            setFormAnnonce({ ...formAnnonce, title: e.target.value })
                          }
                          className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                          required
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          Médecin
                        </label>
                        <select
                          value={formAnnonce.doctor_id}
                          onChange={(e) =>
                            setFormAnnonce({
                              ...formAnnonce,
                              doctor_id: e.target.value,
                            })
                          }
                          className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                          required
                        >
                          <option value="">Sélectionner un médecin</option>
                          {users
                            .filter((u) =>
                              roles.find(
                                (r) =>
                                  r.id === u.role_id &&
                                  (r.name.toLowerCase().includes("doctor") ||
                                   r.name.toLowerCase().includes("médecin") ||
                                   r.name.toLowerCase().includes("medecin"))
                              )
                            )
                            .map((u) => (
                              <option key={u.id} value={u.id}>
                                Dr. {u.name} - {u.email}
                              </option>
                            ))}
                        </select>
                      </div>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Description
                      </label>
                      <textarea
                        placeholder="Décrivez les services offerts..."
                        value={formAnnonce.description}
                        onChange={(e) =>
                          setFormAnnonce({
                            ...formAnnonce,
                            description: e.target.value,
                          })
                        }
                        rows="4"
                        className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                        required
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Pourcentage de réduction (optionnel)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        placeholder="Ex: 15"
                        value={formAnnonce.pourcentage_reduction}
                        onChange={(e) =>
                          setFormAnnonce({
                            ...formAnnonce,
                            pourcentage_reduction: e.target.value,
                          })
                        }
                        className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      />
                    </div>
                    
                    <div className="flex gap-4 pt-4">
                      <button
                        type="submit"
                        className="flex-1 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white px-6 py-3 rounded-xl font-semibold transition-all duration-300 shadow-lg hover:shadow-xl"
                      >
                        {editingAnnonce ? "Mettre à jour" : "Créer l'annonce"}
                      </button>
                      <button
                        type="button"
                        className="px-6 py-3 border border-gray-300 rounded-xl font-semibold text-gray-700 hover:bg-gray-50 transition-all duration-300"
                        onClick={() => {
                          setShowAnnonceModal(false);
                          setEditingAnnonce(null);
                          setFormAnnonce({
                            title: "",
                            description: "",
                            doctor_id: "",
                            pourcentage_reduction: "",
                          });
                        }}
                      >
                        Annuler
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
            
            {/* Annonces Table */}
            <div className="overflow-x-auto">
              <div className="w-full min-w-[400px]">
                <table className="w-full border mb-4 rounded-2xl overflow-hidden shadow-lg bg-white">
                  <thead>
                    <tr className="bg-green-200 text-green-900">
                      <th className="p-3">Titre</th>
                      <th className="p-3">Description</th>
                      <th className="p-3">Docteur</th>
                      <th className="p-3">Réduction (%)</th>
                      <th className="p-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedAnnonces.map((a) => (
                      <tr
                        key={a.id}
                        className="border-t hover:bg-green-50 transition"
                      >
                        <td className="p-3 font-semibold">{a.title}</td>
                        <td className="p-3">{a.description}</td>
                        <td className="p-3">
                          {users.find(
                            (u) => String(u.id) === String(a.doctor_id)
                          )?.name || a.doctor_id}
                        </td>
                        <td className="p-3">
                          {a.pourcentage_reduction || "-"}
                        </td>
                        <td className="p-3">
                          <button
                            className="text-green-600 hover:underline mr-2 font-semibold"
                            onClick={() => handleAnnonceEdit(a)}
                          >
                            <FaEdit className="inline mr-1" />
                            Modifier
                          </button>
                          <button
                            className="text-red-600 hover:underline font-semibold"
                            onClick={() => handleAnnonceDelete(a.id)}
                          >
                            <FaTrash className="inline mr-1" />
                            Supprimer
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {hasMoreAnnonces && (
                <div className="flex justify-center mb-2">
                  <button
                    className="bg-green-200 text-green-700 px-4 py-2 rounded-full shadow hover:bg-green-300 transition font-semibold"
                    onClick={() => setAnnoncePage(annoncePage + 1)}
                  >
                    Charger plus d'annonces
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
