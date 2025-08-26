import React, { useState, useEffect } from 'react';
import { 
  FaUsers, 
  FaBullhorn, 
  FaCog, 
  FaUserPlus, 
  FaPlus, 
  FaEdit, 
  FaTrash, 
  FaTimes, 
  FaSearch,
  FaUser,
  FaEye,
  FaExternalLinkAlt,
  FaCalendarAlt,
  FaCheckCircle,
  FaSignOutAlt,
  FaChartBar,
  FaFileAlt,
  FaCheck
} from 'react-icons/fa';
import api from '../api';

const AdminDashboard = () => {
  // State management
  const [activeTab, setActiveTab] = useState('dashboard');
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [annonces, setAnnonces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedAnnonce, setSelectedAnnonce] = useState(null);
  const [showUserProfile, setShowUserProfile] = useState(false);
  const [showAnnonceDetails, setShowAnnonceDetails] = useState(false);
  const [showUserModal, setShowUserModal] = useState(false);
  const [showAnnonceModal, setShowAnnonceModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [editingAnnonce, setEditingAnnonce] = useState(null);
  
  // Filter states
  const [userFilters, setUserFilters] = useState({
    role: 'all',
    status: 'all',
    search: ''
  });
  const [annonceFilters, setAnnonceFilters] = useState({
    type: 'all',
    category: 'all',
    status: 'all',
    search: ''
  });
  
  // Form states
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role_id: '',
    phone: ''
  });
  
  const [annonceForm, setAnnonceForm] = useState({
    title: '',
    content: '',
    description: '',
    type: 'general',
    category: '',
    price: '',
    duration: '',
    location: '',
    address: '',
    phone: '',
    email: '',
    pourcentage_reduction: 0,
    user_id: ''
  });

  // Load data on component mount
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [usersRes, rolesRes, annoncesRes] = await Promise.all([
        api.get('/users'),
        api.get('/roles'),
        api.get('/annonces')
      ]);
      
      setUsers(usersRes.data);
      setRoles(rolesRes.data);
      setAnnonces(annoncesRes.data);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAnnonces = async () => {
    try {
      const params = new URLSearchParams();
      if (annonceFilters.type !== 'all') params.append('type', annonceFilters.type);
      if (annonceFilters.category !== 'all') params.append('category', annonceFilters.category);
      if (annonceFilters.status !== 'all') params.append('status', annonceFilters.status);
      if (annonceFilters.search) params.append('search', annonceFilters.search);
      
      const response = await api.get(`/annonces?${params.toString()}`);
      setAnnonces(response.data);
    } catch (error) {
      console.error('Error fetching announcements:', error);
    }
  };

  // User management functions
  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      await api.post('/users', userForm);
      setShowUserModal(false);
      setUserForm({ name: '', email: '', password: '', role_id: '', phone: '' });
      loadData();
    } catch (error) {
      console.error('Error creating user:', error);
    }
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/users/${editingUser.id}`, userForm);
      setShowUserModal(false);
      setEditingUser(null);
      setUserForm({ name: '', email: '', password: '', role_id: '', phone: '' });
      loadData();
    } catch (error) {
      console.error('Error updating user:', error);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (window.confirm('Are you sure you want to delete this user?')) {
      try {
        await api.delete(`/users/${userId}`);
        loadData();
      } catch (error) {
        console.error('Error deleting user:', error);
      }
    }
  };

  // Announcement management functions
  const handleCreateAnnonce = async (e) => {
    e.preventDefault();
    try {
      await api.post('/annonces', annonceForm);
      setShowAnnonceModal(false);
      setAnnonceForm({ title: '', content: '', description: '', type: 'general', category: '', price: '', duration: '', location: '', address: '', phone: '', email: '', pourcentage_reduction: 0, user_id: '' });
      loadData();
    } catch (error) {
      console.error('Error creating announcement:', error);
    }
  };

  const handleUpdateAnnonce = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/annonces/${editingAnnonce.id}`, annonceForm);
      setShowAnnonceModal(false);
      setEditingAnnonce(null);
      setAnnonceForm({ title: '', content: '', description: '', type: 'general', category: '', price: '', duration: '', location: '', address: '', phone: '', email: '', pourcentage_reduction: 0, user_id: '' });
      loadData();
    } catch (error) {
      console.error('Error updating announcement:', error);
    }
  };

  const handleDeleteAnnonce = async (annonceId) => {
    if (window.confirm('Are you sure you want to delete this announcement?')) {
      try {
        await api.delete(`/annonces/${annonceId}`);
        loadData();
      } catch (error) {
        console.error('Error deleting announcement:', error);
      }
    }
  };

  // Modal handlers
  const openUserModal = (user = null) => {
    if (user) {
      setEditingUser(user);
      setUserForm({
        name: user.name,
        email: user.email,
        password: '',
        role_id: user.role_id,
        phone: user.phone || ''
      });
    } else {
      setEditingUser(null);
      setUserForm({ name: '', email: '', password: '', role_id: '', phone: '' });
    }
    setShowUserModal(true);
  };

  const openAnnonceModal = (annonce = null) => {
    if (annonce) {
      setEditingAnnonce(annonce);
      setAnnonceForm({
        title: annonce.title,
        content: annonce.content,
        user_id: annonce.user_id,
        type: annonce.type || 'general'
      });
    } else {
      setEditingAnnonce(null);
      setAnnonceForm({ title: '', content: '', user_id: '', type: 'general' });
    }
    setShowAnnonceModal(true);
  };

  // Filter functions
  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name.toLowerCase().includes(userFilters.search.toLowerCase()) ||
                         user.email.toLowerCase().includes(userFilters.search.toLowerCase());
    const matchesRole = userFilters.role === 'all' || user.role?.name === userFilters.role;
    const matchesStatus = userFilters.status === 'all' || 
                         (userFilters.status === 'active' && user.email_verified_at) ||
                         (userFilters.status === 'inactive' && !user.email_verified_at);
    return matchesSearch && matchesRole && matchesStatus;
  });

  const filteredAnnonces = annonces.filter(annonce => {
    const matchesSearch = annonce.title.toLowerCase().includes(annonceFilters.search.toLowerCase()) ||
                         (annonce.content && annonce.content.toLowerCase().includes(annonceFilters.search.toLowerCase())) ||
                         (annonce.description && annonce.description.toLowerCase().includes(annonceFilters.search.toLowerCase()));
    const matchesType = annonceFilters.type === 'all' || annonce.type === annonceFilters.type;
    const matchesCategory = annonceFilters.category === 'all' || annonce.category === annonceFilters.category;
    const matchesStatus = annonceFilters.status === 'all' ||
                         (annonceFilters.status === 'active' && annonce.is_active) ||
                         (annonceFilters.status === 'inactive' && !annonce.is_active);
    return matchesSearch && matchesType && matchesCategory && matchesStatus;
  });

  // View handlers
  const viewAnnonceDetails = (annonce) => {
    setSelectedAnnonce(annonce);
    setShowAnnonceDetails(true);
  };

  const viewUserProfile = (user) => {
    setSelectedUser(user);
    setShowUserProfile(true);
  };

  // Statistics
  const stats = {
    totalUsers: users.length,
    totalAnnonces: annonces.length,
    activeUsers: users.filter(u => u.created_at && new Date(u.created_at) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)).length, // Active in last 30 days
    recentUsers: users.filter(u => {
      const created = new Date(u.created_at);
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      return created > weekAgo;
    }).length
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-2xl text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">V</span>
              </div>
              <h1 className="text-2xl font-bold text-gray-900">Panneau d'Administration ViSante</h1>
            </div>
            <button
              onClick={() => {
                localStorage.removeItem('token');
                window.location.href = '/login';
              }}
              className="flex items-center space-x-2 text-red-600 hover:text-red-800"
            >
              <FaSignOutAlt />
              <span>Déconnexion</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Navigation Tabs */}
        <div className="mb-8">
          <nav className="flex space-x-8">
            {[
              { id: 'dashboard', label: 'Tableau de Bord', icon: FaChartBar },
              { id: 'users', label: 'Utilisateurs', icon: FaUsers },
              { id: 'annonces', label: 'Annonces', icon: FaFileAlt },
              { id: 'settings', label: 'Paramètres', icon: FaCog }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-blue-100 text-blue-700 border-2 border-blue-200'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                <tab.icon />
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-blue-500">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm font-medium">Total Utilisateurs</p>
                    <p className="text-3xl font-bold text-gray-800">{stats.totalUsers}</p>
                  </div>
                  <FaUsers className="text-4xl text-blue-500" />
                </div>
              </div>
              
              <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-green-500">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm font-medium">Total Annonces</p>
                    <p className="text-3xl font-bold text-gray-800">{stats.totalAnnonces}</p>
                  </div>
                  <FaFileAlt className="text-4xl text-green-500" />
                </div>
              </div>
              
              <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-yellow-500">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm font-medium">Utilisateurs Actifs (30j)</p>
                    <p className="text-3xl font-bold text-gray-800">{stats.activeUsers}</p>
                  </div>
                  <FaCheck className="text-4xl text-yellow-500" />
                </div>
              </div>
              
              <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-purple-500">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm font-medium">Nouveaux Cette Semaine</p>
                    <p className="text-3xl font-bold text-gray-800">{stats.recentUsers}</p>
                  </div>
                  <FaUserPlus className="text-4xl text-purple-500" />
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Actions Rapides</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <button
                  onClick={() => openUserModal()}
                  className="flex items-center space-x-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-3 rounded-lg transition-colors"
                >
                  <FaUserPlus />
                  <span>Ajouter Utilisateur</span>
                </button>
                
                <button
                  onClick={() => openAnnonceModal()}
                  className="flex items-center space-x-2 bg-green-500 hover:bg-green-600 text-white px-4 py-3 rounded-lg transition-colors"
                >
                  <FaPlus />
                  <span>Ajouter Annonce</span>
                </button>
                
                <button
                  onClick={() => setActiveTab('users')}
                  className="flex items-center space-x-2 bg-purple-500 hover:bg-purple-600 text-white px-4 py-3 rounded-lg transition-colors"
                >
                  <FaUsers />
                  <span>Gérer Utilisateurs</span>
                </button>
                
                <button
                  onClick={() => setActiveTab('annonces')}
                  className="flex items-center space-x-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-3 rounded-lg transition-colors"
                >
                  <FaFileAlt />
                  <span>Gérer Annonces</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <div className="space-y-6">
            {/* Users Header */}
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-800">Gestion des Utilisateurs</h2>
              <button
                onClick={() => openUserModal()}
                className="flex items-center space-x-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors"
              >
                <FaUserPlus />
                <span>Ajouter Utilisateur</span>
              </button>
            </div>

            {/* Search and Filters */}
            <div className="bg-white rounded-xl shadow-lg p-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="relative">
                  <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Rechercher des utilisateurs..."
                    value={userFilters.search}
                    onChange={(e) => setUserFilters({...userFilters, search: e.target.value})}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                
                <select
                  value={userFilters.role}
                  onChange={(e) => setUserFilters({...userFilters, role: e.target.value})}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">Tous les rôles</option>
                  {roles.map(role => (
                    <option key={role.id} value={role.name}>{role.name}</option>
                  ))}
                </select>
                
                <select
                  value={userFilters.status}
                  onChange={(e) => setUserFilters({...userFilters, status: e.target.value})}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">Tous les statuts</option>
                  <option value="active">Actif</option>
                  <option value="inactive">Inactif</option>
                </select>
                
                <button
                  onClick={() => setUserFilters({role: 'all', status: 'all', search: ''})}
                  className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg transition-colors"
                >
                  Réinitialiser
                </button>
              </div>
            </div>

            {/* Users Table */}
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Utilisateur</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rôle</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Téléphone</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Créé</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredUsers.map((user) => (
                      <tr key={user.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div 
                            className="cursor-pointer hover:text-blue-600"
                            onClick={() => viewUserProfile(user)}
                          >
                            <div className="text-sm font-medium text-gray-900 flex items-center">
                              <FaUser className="mr-2" />
                              {user.name}
                            </div>
                            <div className="text-sm text-gray-500">{user.email}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                            {user.role?.name || 'Aucun Rôle'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {user.phone || 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(user.created_at).toLocaleDateString('fr-FR')}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                          <button
                            onClick={() => viewUserProfile(user)}
                            className="text-green-600 hover:text-green-900"
                            title="Voir Profil"
                          >
                            <FaEye />
                          </button>
                          <button
                            onClick={() => openUserModal(user)}
                            className="text-blue-600 hover:text-blue-900"
                            title="Modifier"
                          >
                            <FaEdit />
                          </button>
                          <button
                            onClick={() => handleDeleteUser(user.id)}
                            className="text-red-600 hover:text-red-900"
                            title="Supprimer"
                          >
                            <FaTrash />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Announcements Tab */}
        {activeTab === 'annonces' && (
          <div className="space-y-6">
            {/* Announcements Header */}
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-800">Gestion des Annonces</h2>
              <button
                onClick={() => openAnnonceModal()}
                className="flex items-center space-x-2 bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg transition-colors"
              >
                <FaPlus />
                <span>Ajouter Annonce</span>
              </button>
            </div>

            {/* Search and Filters */}
            <div className="bg-white rounded-xl shadow-lg p-4">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="relative">
                  <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Rechercher des annonces..."
                    value={annonceFilters.search}
                    onChange={(e) => setAnnonceFilters({...annonceFilters, search: e.target.value})}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                
                <select
                  value={annonceFilters.type}
                  onChange={(e) => setAnnonceFilters({...annonceFilters, type: e.target.value})}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">Tous les types</option>
                  <option value="general">Général</option>
                  <option value="urgent">Urgent</option>
                  <option value="info">Information</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="service">Service</option>
                  <option value="consultation">Consultation</option>
                </select>
                
                <select
                  value={annonceFilters.category}
                  onChange={(e) => setAnnonceFilters({...annonceFilters, category: e.target.value})}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">Toutes catégories</option>
                  <option value="medecin">Médecin</option>
                  <option value="kine">Kinésithérapeute</option>
                  <option value="orthophoniste">Orthophoniste</option>
                  <option value="psychologue">Psychologue</option>
                  <option value="pharmacie">Pharmacie</option>
                </select>
                
                <select
                  value={annonceFilters.status}
                  onChange={(e) => setAnnonceFilters({...annonceFilters, status: e.target.value})}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">Tous les statuts</option>
                  <option value="active">Actif</option>
                  <option value="inactive">Inactif</option>
                </select>
                
                <button
                  onClick={() => setAnnonceFilters({type: 'all', category: 'all', status: 'all', search: ''})}
                  className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg transition-colors"
                >
                  Réinitialiser
                </button>
              </div>
            </div>

            {/* Announcements Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredAnnonces.map((annonce) => (
                <div key={annonce.id} className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow">
                  <div className="flex justify-between items-start mb-4">
                    <h3 
                      className="text-lg font-semibold text-gray-800 truncate cursor-pointer hover:text-blue-600 flex items-center"
                      onClick={() => viewAnnonceDetails(annonce)}
                    >
                      <FaExternalLinkAlt className="mr-2 text-sm" />
                      {annonce.title}
                    </h3>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => viewAnnonceDetails(annonce)}
                        className="text-green-600 hover:text-green-800"
                        title="Voir Détails"
                      >
                        <FaEye />
                      </button>
                      <button
                        onClick={() => openAnnonceModal(annonce)}
                        className="text-blue-600 hover:text-blue-800"
                        title="Modifier"
                      >
                        <FaEdit />
                      </button>
                      <button
                        onClick={() => handleDeleteAnnonce(annonce.id)}
                        className="text-red-600 hover:text-red-800"
                        title="Supprimer"
                      >
                        <FaTrash />
                      </button>
                    </div>
                  </div>
                  <p 
                    className="text-gray-600 text-sm mb-3 line-clamp-2 cursor-pointer hover:text-gray-800"
                    onClick={() => viewAnnonceDetails(annonce)}
                  >
                    {annonce.content || annonce.description}
                  </p>
                  
                  {/* Price and Discount */}
                  <div className="mb-3">
                    {annonce.price && (
                      <div className="flex items-center space-x-2">
                        <span className="text-lg font-bold text-green-600">
                          {annonce.pourcentage_reduction > 0 ? (
                            <>
                              <span className="line-through text-gray-400 text-sm mr-2">
                                {annonce.price}€
                              </span>
                              {(annonce.price * (1 - annonce.pourcentage_reduction / 100)).toFixed(2)}€
                            </>
                          ) : (
                            `${annonce.price}€`
                          )}
                        </span>
                        {annonce.pourcentage_reduction > 0 && (
                          <span className="bg-red-100 text-red-800 text-xs px-2 py-1 rounded-full">
                            -{annonce.pourcentage_reduction}%
                          </span>
                        )}
                      </div>
                    )}
                    {annonce.duration && (
                      <span className="text-sm text-gray-500">
                        Durée: {annonce.duration} min
                      </span>
                    )}
                  </div>

                  {/* RDV Statistics */}
                  <div className="mb-3 flex items-center space-x-4 text-sm">
                    <div className="flex items-center space-x-1">
                      <FaCalendarAlt className="text-blue-500" />
                      <span className="text-gray-600">
                        {annonce.rdv_count || 0} RDV
                      </span>
                    </div>
                    {annonce.confirmed_rdv_count > 0 && (
                      <div className="flex items-center space-x-1">
                        <FaCheckCircle className="text-green-500" />
                        <span className="text-gray-600">
                          {annonce.confirmed_rdv_count} confirmés
                        </span>
                      </div>
                    )}
                    {annonce.views_count > 0 && (
                      <div className="flex items-center space-x-1">
                        <FaEye className="text-purple-500" />
                        <span className="text-gray-600">
                          {annonce.views_count} vues
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-between items-center text-xs text-gray-500 border-t pt-2">
                    <div className="flex items-center space-x-2">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        annonce.type === 'urgent' ? 'bg-red-100 text-red-800' :
                        annonce.type === 'info' ? 'bg-blue-100 text-blue-800' :
                        annonce.type === 'service' ? 'bg-green-100 text-green-800' :
                        annonce.type === 'consultation' ? 'bg-purple-100 text-purple-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {annonce.type || 'Général'}
                      </span>
                      {annonce.category && (
                        <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded text-xs">
                          {annonce.category}
                        </span>
                      )}
                    </div>
                    <span>{new Date(annonce.created_at).toLocaleDateString('fr-FR')}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Settings Tab */}
        {activeTab === 'settings' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-gray-800">Paramètres Système</h2>
            <div className="bg-white rounded-xl shadow-lg p-6">
              <p className="text-gray-600">Panneau de paramètres bientôt disponible...</p>
            </div>
          </div>
        )}
      </div>

      {/* User Modal */}
      {showUserModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">
                {editingUser ? 'Modifier Utilisateur' : 'Ajouter Nouvel Utilisateur'}
              </h3>
              <button
                onClick={() => setShowUserModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <FaTimes />
              </button>
            </div>
            
            <form onSubmit={editingUser ? handleUpdateUser : handleCreateUser} className="space-y-4">
              <input
                type="text"
                placeholder="Nom"
                value={userForm.name}
                onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              />
              
              <input
                type="email"
                placeholder="Email"
                value={userForm.email}
                onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              />
              
              <input
                type="password"
                placeholder={editingUser ? "Nouveau mot de passe (laisser vide pour conserver)" : "Mot de passe"}
                value={userForm.password}
                onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required={!editingUser}
              />
              
              <select
                value={userForm.role_id}
                onChange={(e) => setUserForm({ ...userForm, role_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">Sélectionner un rôle</option>
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                  </option>
                ))}
              </select>
              
              <input
                type="tel"
                placeholder="Téléphone (optionnel)"
                value={userForm.phone}
                onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
              
              <div className="flex space-x-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-2 px-4 rounded-lg transition-colors"
                >
                  {editingUser ? 'Mettre à jour' : 'Créer'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowUserModal(false)}
                  className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-2 px-4 rounded-lg transition-colors"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Announcement Modal */}
      {showAnnonceModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">
                {editingAnnonce ? 'Modifier Annonce' : 'Ajouter Nouvelle Annonce'}
              </h3>
              <button
                onClick={() => setShowAnnonceModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <FaTimes />
              </button>
            </div>
            
            <form onSubmit={editingAnnonce ? handleUpdateAnnonce : handleCreateAnnonce} className="space-y-4 max-h-96 overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="Titre"
                  value={annonceForm.title}
                  onChange={(e) => setAnnonceForm({ ...annonceForm, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
                
                <select
                  value={annonceForm.type}
                  onChange={(e) => setAnnonceForm({ ...annonceForm, type: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="general">Général</option>
                  <option value="urgent">Urgent</option>
                  <option value="info">Information</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="service">Service</option>
                  <option value="consultation">Consultation</option>
                </select>
              </div>

              <textarea
                placeholder="Description courte"
                value={annonceForm.description}
                onChange={(e) => setAnnonceForm({ ...annonceForm, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 h-20 resize-none"
                required
              />
              
              <textarea
                placeholder="Contenu détaillé"
                value={annonceForm.content}
                onChange={(e) => setAnnonceForm({ ...annonceForm, content: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 h-24 resize-none"
              />

              <div className="grid grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="Catégorie"
                  value={annonceForm.category}
                  onChange={(e) => setAnnonceForm({ ...annonceForm, category: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
                
                <input
                  type="number"
                  placeholder="Prix (€)"
                  value={annonceForm.price}
                  onChange={(e) => setAnnonceForm({ ...annonceForm, price: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  min="0"
                  step="0.01"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <input
                  type="number"
                  placeholder="Durée (minutes)"
                  value={annonceForm.duration}
                  onChange={(e) => setAnnonceForm({ ...annonceForm, duration: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  min="1"
                />
                
                <input
                  type="number"
                  placeholder="Réduction (%)"
                  value={annonceForm.pourcentage_reduction}
                  onChange={(e) => setAnnonceForm({ ...annonceForm, pourcentage_reduction: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  min="0"
                  max="100"
                />
              </div>

              <input
                type="text"
                placeholder="Lieu/Localisation"
                value={annonceForm.location}
                onChange={(e) => setAnnonceForm({ ...annonceForm, location: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />

              <input
                type="text"
                placeholder="Adresse complète"
                value={annonceForm.address}
                onChange={(e) => setAnnonceForm({ ...annonceForm, address: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              />

              <div className="grid grid-cols-2 gap-4">
                <input
                  type="tel"
                  placeholder="Téléphone"
                  value={annonceForm.phone}
                  onChange={(e) => setAnnonceForm({ ...annonceForm, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
                
                <input
                  type="email"
                  placeholder="Email"
                  value={annonceForm.email}
                  onChange={(e) => setAnnonceForm({ ...annonceForm, email: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              
              <select
                value={annonceForm.user_id}
                onChange={(e) => setAnnonceForm({ ...annonceForm, user_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">Sélectionner un utilisateur</option>
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name} ({user.email}) - {user.role?.name}
                  </option>
                ))}
              </select>
              
              <div className="flex space-x-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 px-4 rounded-lg transition-colors"
                >
                  {editingAnnonce ? 'Mettre à jour' : 'Créer'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAnnonceModal(false)}
                  className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-2 px-4 rounded-lg transition-colors"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Announcement Details Modal */}
      {showAnnonceDetails && selectedAnnonce && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-2xl mx-4 max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-800">Détails de l'Annonce</h3>
              <button
                onClick={() => setShowAnnonceDetails(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <FaTimes />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Titre</label>
                <p className="text-lg font-semibold text-gray-900">{selectedAnnonce.title}</p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Contenu</label>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-gray-800 whitespace-pre-wrap">{selectedAnnonce.content}</p>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                  <span className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full ${
                    selectedAnnonce.type === 'urgent' ? 'bg-red-100 text-red-800' :
                    selectedAnnonce.type === 'info' ? 'bg-blue-100 text-blue-800' :
                    selectedAnnonce.type === 'maintenance' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {selectedAnnonce.type || 'Général'}
                  </span>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date de création</label>
                  <p className="text-gray-800">{new Date(selectedAnnonce.created_at).toLocaleDateString('fr-FR', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}</p>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Créé par</label>
                <p className="text-gray-800">
                  {users.find(u => u.id === selectedAnnonce.user_id)?.name || 'Utilisateur inconnu'}
                </p>
              </div>
              
              <div className="flex space-x-3 pt-4 border-t">
                <button
                  onClick={() => {
                    setShowAnnonceDetails(false);
                    openAnnonceModal(selectedAnnonce);
                  }}
                  className="flex items-center space-x-2 bg-blue-500 hover:bg-blue-600 text-white py-2 px-4 rounded-lg transition-colors"
                >
                  <FaEdit />
                  <span>Modifier</span>
                </button>
                <button
                  onClick={() => setShowAnnonceDetails(false)}
                  className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-2 px-4 rounded-lg transition-colors"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* User Profile Modal */}
      {showUserProfile && selectedUser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-2xl mx-4 max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-800">Profil Utilisateur</h3>
              <button
                onClick={() => setShowUserProfile(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <FaTimes />
              </button>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center space-x-4 pb-4 border-b">
                <div className="w-16 h-16 bg-blue-500 rounded-full flex items-center justify-center">
                  <FaUser className="text-2xl text-white" />
                </div>
                <div>
                  <h4 className="text-xl font-semibold text-gray-900">{selectedUser.name}</h4>
                  <p className="text-gray-600">{selectedUser.email}</p>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Rôle</label>
                  <span className="inline-flex px-3 py-1 text-sm font-semibold rounded-full bg-blue-100 text-blue-800">
                    {selectedUser.role?.name || 'Aucun rôle'}
                  </span>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Téléphone</label>
                  <p className="text-gray-800">{selectedUser.phone || 'Non renseigné'}</p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date d'inscription</label>
                  <p className="text-gray-800">{new Date(selectedUser.created_at).toLocaleDateString('fr-FR', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}</p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Dernière mise à jour</label>
                  <p className="text-gray-800">{new Date(selectedUser.updated_at).toLocaleDateString('fr-FR', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}</p>
                </div>
              </div>
              
              <div className="flex space-x-3 pt-4 border-t">
                <button
                  onClick={() => {
                    setShowUserProfile(false);
                    openUserModal(selectedUser);
                  }}
                  className="flex items-center space-x-2 bg-blue-500 hover:bg-blue-600 text-white py-2 px-4 rounded-lg transition-colors"
                >
                  <FaEdit />
                  <span>Modifier</span>
                </button>
                <button
                  onClick={() => setShowUserProfile(false)}
                  className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-2 px-4 rounded-lg transition-colors"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
