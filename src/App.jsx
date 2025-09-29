import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Acceuil from "./Acceuil";
import AcceuilPatient from "./patient_folder/components/AcceuilPatient";
import DoctorDetail from "./patient_folder/DoctorDetail";
import DoctorProfile from './patient_folder/DoctorProfileDoctolib';
import DoctolibDemo from './pages/DoctolibDemo';
import RendezVous from './patient_folder/RendezVous';
import APITest from './pages/APITest';
import ProfileImageTest from './pages/ProfileImageTest';
import OrganizationDetail from "./patient_folder/OrganizationDetail";
import Profile from "./patient_folder/Profile";
import DocAcceuil from "./ProfessionalAccount/DocAcceuil";
import GlobalLogin from "./GlobalLogin";
import AdminDashboard from "./Admin/AdminDashboard";
import ProfessionalDoctorProfile from "./ProfessionalAccount/DoctorProfile";
import OrganizationProfile from "./ProfessionalAccount/OrganizationProfile";
import AppointmentBooking from "./patient_folder/AppointmentBooking";
import DoctorAppointmentBooking from "./patient_folder/DoctorAppointmentBooking";
import AppointmentsList from "./patient_folder/components/AppointmentsList";
import AppointmentDetails from "./patient_folder/AppointmentDetails";
import DoctorAppointmentDetails from "./ProfessionalAccount/AppointmentDetails";
import CitySearchResults from "./patient_folder/CitySearchResults";
import PractitionerConnect from './PractitionerConnect';
import PatientAuth from './PatientAuth';
import ProfessionalAuth from './ProfessionalAuth';
import ProtectedRoute from "./components/ProtectedRoute";
import NotFound from "./components/NotFound";
import SubscriptionPage from "./pages/SubscriptionPage";
import SubscriptionSuccess from "./pages/SubscriptionSuccess";
import SubscriptionCancel from "./pages/SubscriptionCancel";
import CookieConsent from "./components/CookieConsent";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Acceuil />} />
        
        {/* Separate auth pages */}
        <Route path="/patient-auth" element={<PatientAuth />} />
        <Route path="/professional-auth" element={<ProfessionalAuth />} />
        
        {/* Practitioner connect page - accessible to all */}
        <Route path="/practitioner-connect" element={<PractitionerConnect />} />
        
        {/* Healthcare professional profile - accessible to all */}
        <Route path="/recherche/profil/:nameSlug" element={<DoctorProfile />} />
        <Route path="/recherche/profil" element={<DoctorProfile />} />
        
        {/* City search results - accessible to all */}
        <Route path="/recherche/:city" element={<CitySearchResults />} />
        <Route path="/recherche" element={<CitySearchResults />} />
        
        {/* API Test page - accessible to all */}
        <Route path="/api-test" element={<APITest />} />
        <Route path="/image-test" element={<ProfileImageTest />} />
        
        {/* Rendez-vous booking page - accessible to all */}
        <Route path="/rendez-vous/:doctorSlug" element={<RendezVous />} />
        
        {/* Appointment confirmation page - patient only */}
        
        
        {/* Patient-only routes */}
        <Route 
          path="/patient" 
          element={
            <ProtectedRoute allowedRoles={['patient']}>
              <AcceuilPatient />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/medecins/:id" 
          element={
            <ProtectedRoute allowedRoles={['patient']}>
              <DoctorDetail />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/patient/organization/:id" 
          element={
            <ProtectedRoute allowedRoles={['patient']}>
              <OrganizationDetail />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/etablissement/:id" 
          element={
            <ProtectedRoute allowedRoles={['patient']}>
              <OrganizationDetail />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/patient/appointment/:id" 
          element={
            <ProtectedRoute allowedRoles={['patient']}>
              <AppointmentDetails />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/organization/:id" 
          element={
            <ProtectedRoute allowedRoles={['patient']}>
              <AppointmentBooking />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/profile" 
          element={
            <ProtectedRoute allowedRoles={['patient']}>
              <Profile />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/rendezvous" 
          element={
            <ProtectedRoute allowedRoles={['patient']}>
              <DoctorAppointmentBooking />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/patient/mes-rdv" 
          element={
            <ProtectedRoute allowedRoles={['patient']}>
              <AppointmentsList />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/patient/appointment/:id" 
          element={
            <ProtectedRoute allowedRoles={['patient']}>
              <AppointmentDetails />
            </ProtectedRoute>
          } 
        />
        
        {/* Subscription routes */}
        <Route 
          path="/subscription" 
          element={
            <ProtectedRoute allowedRoles={['patient']}>
              <SubscriptionPage />
            </ProtectedRoute>
          } 
        />
        <Route path="/subscription/success" element={<SubscriptionSuccess />} />
        <Route path="/subscription/cancel" element={<SubscriptionCancel />} />
        
        {/* Doctor/Healthcare professional routes */}
        <Route 
          path="/doc" 
          element={
            <ProtectedRoute allowedRoles={['medecin', 'kine', 'orthophoniste', 'psychologue', 'clinique', 'pharmacie', 'parapharmacie', 'labo_analyse', 'centre_radiologie']}>
              <DocAcceuil />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/doctor/dashboard" 
          element={
            <ProtectedRoute allowedRoles={['medecin', 'kine', 'orthophoniste', 'psychologue', 'clinique', 'pharmacie', 'parapharmacie', 'labo_analyse', 'centre_radiologie']}>
              <DocAcceuil />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/doctor/profile" 
          element={
            <ProtectedRoute allowedRoles={['medecin', 'kine', 'orthophoniste', 'psychologue']}>
              <ProfessionalDoctorProfile />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/organization/profile" 
          element={
            <ProtectedRoute allowedRoles={['clinique', 'pharmacie', 'parapharmacie', 'labo_analyse', 'centre_radiologie']}>
              <OrganizationProfile />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/doctor/appointments/:id" 
          element={
            <ProtectedRoute allowedRoles={['medecin', 'kine', 'orthophoniste', 'psychologue', 'clinique', 'pharmacie', 'parapharmacie', 'labo_analyse', 'centre_radiologie']}>
              <DoctorAppointmentDetails />
            </ProtectedRoute>
          } 
        />
        
        {/* Admin-only routes */}
        <Route 
          path="/admin" 
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDashboard />
            </ProtectedRoute>
          } 
        />
        
        {/* Demo route for Doctolib-style profile */}
        <Route path="/doctolib-demo" element={<DoctolibDemo />} />
        
        {/* Catch-all route for 404 */}
        <Route path="*" element={<NotFound />} />
      </Routes>
      <ToastContainer
        position="top-right"
        autoClose={5000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
      />
      <CookieConsent />
    </BrowserRouter>
  );
}

export default App;
