import React, { useState, useEffect } from 'react';
import { FaBell, FaSpinner } from 'react-icons/fa';
import api from '../../api';

const NotificationsList = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const { data } = await api.get('/notifications');
        setNotifications(data || []);
      } catch (error) {
        console.error('Failed to load notifications:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchNotifications();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-40">
        <FaSpinner className="animate-spin text-blue-500 text-2xl" />
      </div>
    );
  }

  if (notifications.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-lg font-semibold mb-4 flex items-center">
          <FaBell className="mr-2 text-blue-500" />
          Notifications
        </h2>
        <div className="text-center py-8 text-gray-500">
          Vous n'avez pas de notifications.
        </div>
      </div>
    );
  }

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <h2 className="text-lg font-semibold mb-4 flex items-center">
        <FaBell className="mr-2 text-blue-500" />
        Notifications
      </h2>
      <div className="space-y-4">
        {notifications.map((notification) => (
          <div 
            key={notification.id} 
            className={`p-4 border rounded-lg ${notification.read ? 'bg-white' : 'bg-blue-50'}`}
          >
            <div className="flex justify-between">
              <h3 className="font-medium">{notification.title}</h3>
              <span className="text-xs text-gray-500">{formatDate(notification.date)}</span>
            </div>
            <p className="text-sm text-gray-600 mt-1">{notification.message}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default NotificationsList;