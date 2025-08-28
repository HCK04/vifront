import React from 'react';
import Auth from './Auth';

const PatientAuth = () => {
  return <Auth allowedCategories={['particulier']} />;
};

export default PatientAuth;
