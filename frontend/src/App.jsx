import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Box } from '@mui/material';
import Navigation from './components/Navigation';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Providers from './pages/Providers';
import Appointments from './pages/Appointments';
import MedicalRecords from './pages/MedicalRecords';
import Billing from './pages/Billing';
import Consents from './pages/Consents';
import PatientProfile from './pages/PatientProfile';
import AdminUsers from './pages/AdminUsers';
import HospitalAdmin from './pages/HospitalAdmin';
import HospitalDashboard from './pages/HospitalDashboard';
import AdminDashboard from './components/AdminDashboard';
import HospitalDepartment from './pages/HospitalDepartment';
import GeoAdmin from './pages/GeoAdmin';
import DepartmentLogin from './pages/DepartmentLogin';
import DepartmentDashboard from './pages/DepartmentDashboard';
import DepartmentAccess from './pages/DepartmentAccess';
import DepartmentAppointments from './pages/DepartmentAppointments';
import NurseDashboard from './pages/NurseDashboard';
import VirtualCareAdmin from './pages/VirtualCareAdmin';
import VirtualCareCenter from './pages/VirtualCareCenter';
import RequestDemo from './pages/RequestDemo';
import LabPartner from './pages/LabPartner';
import HospitalPartner from './pages/HospitalPartner';
import DoctorPartner from './pages/DoctorPartner';
import PatientPartner from './pages/PatientPartner';
import Labs from './pages/Labs';
import LabPortal from './pages/LabPortal';
import VideoCall from './pages/VideoCall';
import DoctorProfile from './pages/DoctorProfile';
import ChatbotWidget from './components/ChatbotWidget';
import { useAuth } from './context/AuthContext';
import Landing from './pages/Landing';
import { useTranslation } from 'react-i18next';

function App() {
  const { user, loading } = useAuth();
  const { t } = useTranslation();

  if (loading) {
    return <Box>{t('common.loading')}</Box>;
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navigation />
      {/* Global AI Chatbot — only shown when logged in */}
      {user && <ChatbotWidget user={user} />}
      <Box component="main" sx={{ flexGrow: 1, p: { xs: 1, sm: 2, md: 3 }, mt: { xs: 7, sm: 8 } }}>
        <Routes>
          <Route index element={user ? <Navigate to="/dashboard" /> : <Landing />} />
          <Route path="/" element={user ? <Navigate to="/dashboard" /> : <Landing />} />
          <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <Login />} />
          <Route path="/register" element={user ? <Navigate to="/dashboard" /> : <Register />} />
          <Route path="/request-demo" element={<RequestDemo />} />
          <Route path="/lab-partner" element={<LabPartner />} />
          <Route path="/hospital-partner" element={<HospitalPartner />} />
          <Route path="/doctor-partner" element={<DoctorPartner />} />
          <Route path="/patient-partner" element={<PatientPartner />} />
          <Route path="/labs" element={user ? <Labs /> : <Navigate to="/login" />} />
          <Route path="/dashboard" element={user ? (user.role === 'hospital' ? <Navigate to={localStorage.getItem('hospitalSlug') ? `/hospital/${localStorage.getItem('hospitalSlug')}/dashboard` : '/hospital/dashboard'} replace /> : user.role === 'admin' ? <Navigate to="/admin/dashboard" replace /> : <Dashboard />) : <Navigate to="/login" />} />
          <Route path="/hospital/dashboard" element={user ? (user.role === 'hospital' ? <HospitalDashboard /> : <Navigate to="/" />) : <Navigate to="/login" />} />
          <Route path="/hospital/:hospitalSlug/dashboard" element={user ? (user.role === 'hospital' ? <HospitalDashboard /> : <Navigate to="/" />) : <Navigate to="/login" />} />
          <Route path="/admin/dashboard" element={user ? (user.role === 'admin' ? <AdminDashboard user={user} /> : <Navigate to="/" />) : <Navigate to="/login" />} />
          {/* Hospital-scoped routes: /hospital/<slug>/appointments|providers|records|billing */}
          <Route path="/hospital/:hospitalSlug/appointments" element={user ? (user.role === 'hospital' ? <Appointments /> : <Navigate to="/" />) : <Navigate to="/login" />} />
          <Route path="/hospital/:hospitalSlug/providers" element={user ? (user.role === 'hospital' ? <Providers /> : <Navigate to="/" />) : <Navigate to="/login" />} />
          <Route path="/hospital/:hospitalSlug/records" element={user ? (user.role === 'hospital' ? <MedicalRecords /> : <Navigate to="/" />) : <Navigate to="/login" />} />
          <Route path="/hospital/:hospitalSlug/billing" element={user ? (user.role === 'hospital' ? <Billing /> : <Navigate to="/" />) : <Navigate to="/login" />} />
          <Route path="/hospital/:hospitalSlug/labs" element={user ? (user.role === 'hospital' ? <Labs /> : <Navigate to="/" />) : <Navigate to="/login" />} />
          <Route path="/providers" element={user ? (user.role === 'hospital' ? <Navigate to={`/hospital/${localStorage.getItem('hospitalSlug') || 'hospital'}/providers`} replace /> : <Providers />) : <Navigate to="/login" />} />
          <Route path="/appointments" element={user ? (user.role === 'hospital' ? <Navigate to={`/hospital/${localStorage.getItem('hospitalSlug') || 'hospital'}/appointments`} replace /> : <Appointments />) : <Navigate to="/login" />} />
          <Route path="/records" element={user ? (user.role === 'hospital' ? <Navigate to={`/hospital/${localStorage.getItem('hospitalSlug') || 'hospital'}/records`} replace /> : <MedicalRecords />) : <Navigate to="/login" />} />
          <Route
            path="/profile"
            element={
              user ? (user.role === 'patient' ? <PatientProfile /> : (user.role === 'doctor' || user.role === 'provider') ? <DoctorProfile /> : <Navigate to="/dashboard" />) : <Navigate to="/login" />
            }
          />
          <Route path="/billing" element={user ? (user.role === 'hospital' ? <Navigate to={`/hospital/${localStorage.getItem('hospitalSlug') || 'hospital'}/billing`} replace /> : <Billing />) : <Navigate to="/login" />} />
          <Route path="/labs" element={user ? (user.role === 'hospital' ? <Navigate to={`/hospital/${localStorage.getItem('hospitalSlug') || 'hospital'}/labs`} replace /> : <Labs />) : <Navigate to="/login" />} />
          <Route path="/consents" element={user ? <Consents /> : <Navigate to="/login" />} />
          <Route
            path="/admin/users"
            element={user ? (user.role === 'admin' ? <AdminUsers /> : <Navigate to="/" />) : <Navigate to="/login" />}
          />
          <Route
            path="/geo-admin"
            element={user ? (user.role === 'admin' ? <GeoAdmin /> : <Navigate to="/" />) : <Navigate to="/login" />}
          />
          <Route
            path="/hospital/admin"
            element={user ? (user.role === 'hospital' ? <HospitalAdmin /> : <Navigate to="/" />) : <Navigate to="/login" />}
          />
          <Route
            path="/hospital/departments/:departmentId"
            element={user ? (user.role === 'hospital' ? <HospitalDepartment /> : <Navigate to="/" />) : <Navigate to="/login" />}
          />
          <Route path="/department/access" element={<DepartmentAccess />} />
          <Route path="/department/:departmentSlug/login" element={<DepartmentLogin />} />
          <Route path="/department/:departmentSlug/dashboard" element={<DepartmentDashboard />} />
          <Route path="/department/:departmentSlug/appointments" element={<DepartmentAppointments />} />
          <Route path="/hospital/dashboard/department/:departmentSlug" element={user ? (user.role === 'hospital' ? <DepartmentDashboard /> : <Navigate to="/" />) : <Navigate to="/login" />} />
          <Route path="/hospital/:hospitalSlug/dashboard/department/:departmentSlug" element={user ? (user.role === 'hospital' ? <DepartmentDashboard /> : <Navigate to="/" />) : <Navigate to="/login" />} />
          <Route
            path="/nurse/dashboard"
            element={user ? (user.role === 'nurse' ? <NurseDashboard /> : <Navigate to="/dashboard" />) : <Navigate to="/login" />}
          />
          <Route
            path="/lab/portal"
            element={user ? (user.role === 'lab' ? <LabPortal /> : <Navigate to="/dashboard" />) : <Navigate to="/login" />}
          />
          <Route
            path="/virtual-care/admin"
            element={user ? (['admin','virtualcare_admin','virtualhome_admin'].includes(user.role) ? <VirtualCareAdmin /> : <Navigate to="/" />) : <Navigate to="/login" />}
          />
          <Route
            path="/virtual-care/center/:id"
            element={user ? <VirtualCareCenter /> : <Navigate to="/login" />}
          />
          <Route path="/video-call" element={<VideoCall />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Box>
    </Box>
  );
}

export default App;
