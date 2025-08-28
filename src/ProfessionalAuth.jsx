import React from 'react';
import Auth from './Auth';

const ProfessionalAuth = () => {
  return <Auth allowedCategories={['professionnel_sante', 'organisation']} />;
};

export default ProfessionalAuth;
