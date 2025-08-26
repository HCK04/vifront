import React, { useState } from 'react';
import { Calendar, Plus, Edit2, Trash2, Euro, Clock, Users, FileText } from 'lucide-react';

// Mock posts data
const mockPosts = [
  {
    id: 1,
    title: 'Consultation générale',
    description: 'Consultation médicale générale avec examen complet',
    price: 70,
    isActive: true,
    createdAt: '2024-01-10',
  },
  {
    id: 2,
    title: 'Promotion - Bilan cardiaque',
    description: 'Bilan cardiaque complet avec électrocardiogramme inclus',
    price: 120,
    availabilityStart: '2024-01-15',
    availabilityEnd: '2024-02-15',
    isActive: true,
    createdAt: '2024-01-12',
  },
];

// Mock RDV data
const mockAppointments = [
  {
    id: 1,
    patientName: 'Marie Dupont',
    date: '2024-01-15',
    time: '14:00',
    reason: 'Consultation générale',
    status: 'pending'
  },
  {
    id: 2,
    patientName: 'Pierre Martin',
    date: '2024-01-16',
    time: '10:30',
    reason: 'Bilan cardiaque',
    status: 'confirmed'
  },
  {
    id: 3,
    patientName: 'Sophie Bernard',
    date: '2024-01-14',
    time: '09:00',
    reason: 'Suivi',
    status: 'completed'
  }
];

const ProfessionalDashboard = () => {
  // Remove useAuth/useToast if you don't have them, or replace with your own logic
  const user = { role_name: "Médecin" };
  const toast = ({ title, description }) =>
    window.Toastify
      ? window.Toastify({ text: `${title}\n${description}`, duration: 4000 }).showToast()
      : alert(`${title}\n${description}`);

  const [posts, setPosts] = useState(mockPosts);
  const [appointments, setAppointments] = useState(mockAppointments);
  const [isAddingPost, setIsAddingPost] = useState(false);
  const [isAvailable, setIsAvailable] = useState(true);

  // Form state
  const [newPost, setNewPost] = useState({
    title: '',
    description: '',
    price: '',
    availabilityStart: '',
    availabilityEnd: '',
  });

  const handleAddPost = () => {
    if (!newPost.title || !newPost.description) {
      toast({
        title: "Erreur",
        description: "Veuillez remplir tous les champs obligatoires",
      });
      return;
    }

    const post = {
      id: Date.now(),
      title: newPost.title,
      description: newPost.description,
      price: newPost.price ? parseFloat(newPost.price) : undefined,
      availabilityStart: newPost.availabilityStart || undefined,
      availabilityEnd: newPost.availabilityEnd || undefined,
      isActive: true,
      createdAt: new Date().toISOString().split('T')[0],
    };

    setPosts([...posts, post]);
    setNewPost({
      title: '',
      description: '',
      price: '',
      availabilityStart: '',
      availabilityEnd: '',
    });
    setIsAddingPost(false);

    toast({
      title: "Publication ajoutée",
      description: "Votre nouvelle publication a été créée avec succès",
    });
  };

  const handleDeletePost = (id) => {
    setPosts(posts.filter(post => post.id !== id));
    toast({
      title: "Publication supprimée",
      description: "La publication a été supprimée avec succès",
    });
  };

  const handleTogglePostStatus = (id) => {
    setPosts(posts.map(post =>
      post.id === id ? { ...post, isActive: !post.isActive } : post
    ));
  };

  const handleAppointmentAction = (id, action) => {
    setAppointments(appointments.map(apt =>
      apt.id === id ? { ...apt, status: action === 'accept' ? 'confirmed' : 'rejected' } : apt
    ));

    toast({
      title: action === 'accept' ? "RDV accepté" : "RDV refusé",
      description: `Le rendez-vous a été ${action === 'accept' ? 'accepté' : 'refusé'}`,
    });
  };

  const getStatusBadge = (status) => {
    const variants = {
      pending: 'bg-gray-200 text-gray-700',
      confirmed: 'bg-green-500 text-white',
      completed: 'bg-gray-300 text-gray-700',
      rejected: 'bg-red-500 text-white'
    };

    const labels = {
      pending: 'En attente',
      confirmed: 'Confirmé',
      completed: 'Terminé',
      rejected: 'Refusé'
    };

    return (
      <span className={`px-2 py-1 rounded text-xs font-semibold ${variants[status]}`}>
        {labels[status]}
      </span>
    );
  };

  return (
    <div className="space-y-6 p-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Tableau de bord - {user?.role_name}
          </h1>
          <p className="text-gray-500">Gérez vos publications et rendez-vous</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <span className="text-sm">Disponible</span>
            <input
              type="checkbox"
              checked={isAvailable}
              onChange={() => setIsAvailable(!isAvailable)}
              className="w-5 h-5"
            />
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg p-6 bg-blue-50 flex items-center">
          <FileText className="h-4 w-4 text-blue-600" />
          <div className="ml-4">
            <p className="text-sm text-gray-500">Publications</p>
            <div className="text-2xl font-bold">{posts.length}</div>
          </div>
        </div>
        <div className="rounded-lg p-6 bg-green-50 flex items-center">
          <Calendar className="h-4 w-4 text-green-600" />
          <div className="ml-4">
            <p className="text-sm text-gray-500">RDV ce mois</p>
            <div className="text-2xl font-bold">{appointments.length}</div>
          </div>
        </div>
        <div className="rounded-lg p-6 bg-yellow-50 flex items-center">
          <Clock className="h-4 w-4 text-yellow-600" />
          <div className="ml-4">
            <p className="text-sm text-gray-500">En attente</p>
            <div className="text-2xl font-bold">
              {appointments.filter(apt => apt.status === 'pending').length}
            </div>
          </div>
        </div>
        <div className="rounded-lg p-6 bg-teal-50 flex items-center">
          <Users className="h-4 w-4 text-teal-600" />
          <div className="ml-4">
            <p className="text-sm text-gray-500">Patients</p>
            <div className="text-2xl font-bold">
              {[...new Set(appointments.map(apt => apt.patientName))].length}
            </div>
          </div>
        </div>
      </div>

      {/* Posts Management Section */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-semibold text-gray-900">Mes publications</h2>
          <button
            onClick={() => setIsAddingPost(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 flex items-center"
          >
            <Plus className="w-4 h-4 mr-2" />
            Nouvelle publication
          </button>
        </div>

        {/* Add Post Form */}
        {isAddingPost && (
          <div className="mb-6 rounded-lg bg-white p-4 shadow">
            <h3 className="font-bold mb-2">Nouvelle publication</h3>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="block mb-1">Titre *</label>
                <input
                  value={newPost.title}
                  onChange={(e) => setNewPost({ ...newPost, title: e.target.value })}
                  placeholder="Ex: Consultation générale"
                  className="w-full border rounded px-3 py-2"
                />
              </div>
              <div>
                <label className="block mb-1">Prix (€)</label>
                <input
                  type="number"
                  value={newPost.price}
                  onChange={(e) => setNewPost({ ...newPost, price: e.target.value })}
                  placeholder="Ex: 70"
                  className="w-full border rounded px-3 py-2"
                />
              </div>
            </div>
            <div className="mt-2">
              <label className="block mb-1">Description *</label>
              <textarea
                value={newPost.description}
                onChange={(e) => setNewPost({ ...newPost, description: e.target.value })}
                placeholder="Décrivez votre service ou offre..."
                rows={3}
                className="w-full border rounded px-3 py-2"
              />
            </div>
            <div className="grid gap-4 md:grid-cols-2 mt-2">
              <div>
                <label className="block mb-1">Début de disponibilité</label>
                <input
                  type="date"
                  value={newPost.availabilityStart}
                  onChange={(e) => setNewPost({ ...newPost, availabilityStart: e.target.value })}
                  className="w-full border rounded px-3 py-2"
                />
              </div>
              <div>
                <label className="block mb-1">Fin de disponibilité</label>
                <input
                  type="date"
                  value={newPost.availabilityEnd}
                  onChange={(e) => setNewPost({ ...newPost, availabilityEnd: e.target.value })}
                  className="w-full border rounded px-3 py-2"
                />
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <button
                onClick={handleAddPost}
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
              >
                Publier
              </button>
              <button
                onClick={() => setIsAddingPost(false)}
                className="border px-4 py-2 rounded"
              >
                Annuler
              </button>
            </div>
          </div>
        )}

        {/* Posts List */}
        <div className="grid gap-4 md:grid-cols-2">
          {posts.map((post) => (
            <div key={post.id} className="rounded-lg bg-white p-4 shadow">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <div className="text-lg font-bold">{post.title}</div>
                  <div className="text-xs text-gray-400">Créé le {post.createdAt}</div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={post.isActive}
                    onChange={() => handleTogglePostStatus(post.id)}
                  />
                  <span className={`px-2 py-1 rounded text-xs font-semibold ${post.isActive ? "bg-green-500 text-white" : "bg-gray-300 text-gray-700"}`}>
                    {post.isActive ? 'Actif' : 'Inactif'}
                  </span>
                </div>
              </div>
              <div className="text-sm text-gray-500">{post.description}</div>
              {post.price && (
                <div className="flex items-center gap-1 text-sm font-medium mt-1">
                  <Euro className="w-4 h-4 text-blue-600" />
                  {post.price}€
                </div>
              )}
              {(post.availabilityStart || post.availabilityEnd) && (
                <div className="text-xs text-gray-400 mt-1">
                  Disponible du {post.availabilityStart} au {post.availabilityEnd}
                </div>
              )}
              <div className="flex gap-2 mt-2">
                <button className="border px-2 py-1 rounded flex items-center text-sm">
                  <Edit2 className="w-4 h-4 mr-1" />
                  Modifier
                </button>
                <button
                  className="border px-2 py-1 rounded flex items-center text-sm"
                  onClick={() => handleDeletePost(post.id)}
                >
                  <Trash2 className="w-4 h-4 mr-1" />
                  Supprimer
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Appointments Section */}
      <section>
        <h2 className="text-2xl font-semibold mb-4 text-gray-900">Demandes de rendez-vous</h2>
        <div className="space-y-4">
          {appointments.map((appointment) => (
            <div key={appointment.id} className="rounded-lg bg-white p-6 shadow">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold">{appointment.patientName}</h3>
                    {getStatusBadge(appointment.status)}
                  </div>
                  <p className="text-sm text-gray-500">{appointment.reason}</p>
                  <div className="flex items-center gap-4 text-sm text-gray-400">
                    <span>📅 {appointment.date}</span>
                    <span>🕐 {appointment.time}</span>
                  </div>
                </div>
                {appointment.status === 'pending' && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleAppointmentAction(appointment.id, 'accept')}
                      className="bg-green-500 text-white px-3 py-1 rounded"
                    >
                      Accepter
                    </button>
                    <button
                      onClick={() => handleAppointmentAction(appointment.id, 'reject')}
                      className="border px-3 py-1 rounded"
                    >
                      Refuser
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default ProfessionalDashboard;