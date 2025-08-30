import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import api from '../api';

const ProtectedRoute = ({ children, allowedRoles, redirectTo = "/" }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('token');
      
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        // Get user info from backend
        const response = await api.get('/user', {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        
        const userData = response.data;
        setUser(userData);
        
        // Check if user's role is in allowed roles
        const userRole = userData.role?.name || userData.role_name;
        const hasAccess = allowedRoles.includes(userRole);
        
        setIsAuthorized(hasAccess);
        
      } catch (error) {
        console.error('Auth check failed:', error);
        // Invalid token, remove it
        localStorage.removeItem('token');
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, [allowedRoles]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!user) {
    // Not authenticated, redirect to login based on allowed roles
    const isProfessionalRoute = allowedRoles.includes('medecin') || allowedRoles.includes('kine') || allowedRoles.includes('orthophoniste') || allowedRoles.includes('psychologue') || allowedRoles.includes('clinique') || allowedRoles.includes('pharmacie') || allowedRoles.includes('parapharmacie') || allowedRoles.includes('labo_analyse') || allowedRoles.includes('centre_radiologie');
    const redirectPath = isProfessionalRoute ? '/professional-auth' : '/patient-auth';
    return <Navigate to={redirectPath} replace />;
  }

  if (!isAuthorized) {
    // Authenticated but not authorized for this route
    const userRole = user.role?.name || user.role_name;
    
    // Redirect based on user's actual role
    if (['medecin', 'kine', 'orthophoniste', 'psychologue', 'clinique', 'pharmacie', 'parapharmacie', 'labo_analyse', 'centre_radiologie'].includes(userRole)) {
      return <Navigate to="/doc" replace />;
    } else if (userRole === 'patient') {
      return <Navigate to="/patient" replace />;
    } else if (user.id === 11) {
      return <Navigate to="/admin" replace />;
    } else {
      return <Navigate to={redirectTo} replace />;
    }
  }

  return children;
};

export default ProtectedRoute;
