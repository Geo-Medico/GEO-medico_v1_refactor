import React, { useState, useEffect, useRef } from 'react';
import CountryStateCitySelect from '../components/CountryStateCitySelect';
import {
  Box,
  Container,
  TextField,
  Button,
  IconButton,
  Typography,
  Alert,
  MenuItem,
  Stack,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Chip,
  Divider,
  InputAdornment,
  Checkbox,
  Tooltip,
  Tabs,
  Tab,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Avatar,
  Card,
  CardContent,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import PeopleRoundedIcon from '@mui/icons-material/PeopleRounded';
import PersonAddRoundedIcon from '@mui/icons-material/PersonAddRounded';
import ManageAccountsRoundedIcon from '@mui/icons-material/ManageAccountsRounded';
import HowToRegRoundedIcon from '@mui/icons-material/HowToRegRounded';
import LocalHospitalRoundedIcon from '@mui/icons-material/LocalHospitalRounded';
import MedicalServicesRoundedIcon from '@mui/icons-material/MedicalServicesRounded';
import VpnKeyRoundedIcon from '@mui/icons-material/VpnKeyRounded';
import AirportShuttleIcon from '@mui/icons-material/AirportShuttle';
import BadgeRoundedIcon from '@mui/icons-material/BadgeRounded';
import CreditCardIcon from '@mui/icons-material/CreditCard';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import QrCodeIcon from '@mui/icons-material/QrCode';
import SendIcon from '@mui/icons-material/Send';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import LockResetIcon from '@mui/icons-material/LockReset';
import HowToRegIcon from '@mui/icons-material/HowToReg';
import PersonOffIcon from '@mui/icons-material/PersonOff';
import AddBoxIcon from '@mui/icons-material/AddBox';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import IdCardModal from '../components/IdCardModal';

const AdminUsers = () => {
  const { user } = useAuth();
  const [cardUser, setCardUser] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const [providers, setProviders] = useState([]);
  const [nurses, setNurses] = useState([]);
  const [pendingUsers, setPendingUsers] = useState([]);
  const [pendingProviders, setPendingProviders] = useState([]);
  const [approvalStatus, setApprovalStatus] = useState({ type: '', message: '' });
  const [rejectReason, setRejectReason] = useState({});
  const [providerApprovalStatus, setProviderApprovalStatus] = useState({ type: '', message: '' });
  const [nurseEditForm, setNurseEditForm] = useState(null);
  const [nurseStatus, setNurseStatus] = useState({ type: '', message: '' });
  const [providerForm, setProviderForm] = useState(null);
  const [providerStatus, setProviderStatus] = useState({ type: '', message: '' });
  const providerEditRef = useRef(null);
  const [patientEditForm, setPatientEditForm] = useState(null);
  const [patientStatus, setPatientStatus] = useState({ type: '', message: '' });
  const [providerSearch, setProviderSearch] = useState('');
  const [providerTypeFilter, setProviderTypeFilter] = useState('');
  const [departments, setDepartments] = useState([]);
  const [selectedProviderIds, setSelectedProviderIds] = useState(new Set());
  const [bulkApproving, setBulkApproving] = useState(false);

  // Manage-existing tab (0 = Edit Provider, 1 = Reset Credentials)
  const [manageTab, setManageTab] = useState(0);

  // Reset credentials state
  const [resetCreds, setResetCreds] = useState({ identifier: '', newEmail: '', newPassword: '' });
  const [resetCredsStatus, setResetCredsStatus] = useState({ type: '', message: '' });
  const [resetCredsLoading, setResetCredsLoading] = useState(false);
  const [resetCredsShowPw, setResetCredsShowPw] = useState(false);
  const [driverStatus, setDriverStatus] = useState({ type: '', message: '' });

  // All Registered Users — search/filter
  const [allUsersSearch, setAllUsersSearch] = useState('');
  const [allUsersRoleFilter, setAllUsersRoleFilter] = useState('');

  // Quick reset-password dialog (per-row in All Registered Users)
  const [resetPwTarget, setResetPwTarget] = useState(null); // user object
  const [resetPwForm, setResetPwForm] = useState({ newEmail: '', newPassword: '' });
  const [resetPwLoading, setResetPwLoading] = useState(false);
  const [resetPwStatus, setResetPwStatus] = useState({ type: '', message: '' });
  const [resetPwShowPw, setResetPwShowPw] = useState(false);

  // QR card send state: { [userId]: 'sending' | 'sent' | 'error' }
  const [qrSending, setQrSending] = useState({});

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    name: '',
    role: 'patient',
    phone: '',
    specialization: '',
    city: '',
    state: '',
    address: '',
    registrationNumber: '',
    yearsOfService: '',
    services: [],
    departmentIds: [],
  });
  const [status, setStatus] = useState({ type: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [syncingId, setSyncingId] = useState(null);
  const [singletonRoleTaken, setSingletonRoleTaken] = useState({});

  const SINGLETON_ROLES = ['admin', 'virtualcare_admin', 'virtualhome_admin'];

  const MEDICAL_SPECIALIZATIONS = [
    'General Practice', 'Family Medicine', 'Internal Medicine', 'Emergency Medicine',
    'Cardiology', 'Dermatology', 'Endocrinology', 'Gastroenterology',
    'Hematology', 'Infectious Disease', 'Nephrology', 'Neurology',
    'Oncology', 'Ophthalmology', 'Orthopedics', 'Otolaryngology (ENT)',
    'Pediatrics', 'Psychiatry', 'Pulmonology', 'Radiology',
    'Rheumatology', 'Surgery (General)', 'Urology', 'Obstetrics & Gynecology',
    'Anesthesiology', 'Geriatrics', 'Sports Medicine', 'Palliative Care',
    'Physiotherapy', 'Dentistry', 'Dietetics & Nutrition', 'Pathology',
  ];

  useEffect(() => {
    if (['admin','superadmin'].includes(user?.role)) {
      loadDoctorsAndProviders();
      loadDepartments();
      loadNurses();
      loadPendingUsers();
      loadPendingProviders();
    }
  }, [user?.role]);

  // Whenever allUsers changes recompute which singleton roles are already taken
  useEffect(() => {
    const taken = {};
    SINGLETON_ROLES.forEach((role) => {
      taken[role] = allUsers.some((u) => u.role === role);
    });
    setSingletonRoleTaken(taken);
  }, [allUsers]);

  const loadPendingUsers = async () => {
    try {
      const res = await api.get('/users/pending');
      setPendingUsers(res.data?.users || []);
    } catch (error) {
      console.error('Failed to load pending users', error);
    }
  };

  const loadPendingProviders = async () => {
    try {
      const res = await api.get('/providers/pending');
      setPendingProviders(res.data?.providers || []);
    } catch (error) {
      console.error('Failed to load pending providers', error);
    }
  };

  const handleApproveProvider = async (providerId) => {
    setProviderApprovalStatus({ type: '', message: '' });
    try {
      await api.patch(`/providers/${providerId}/approve`);
      setProviderApprovalStatus({ type: 'success', message: 'Provider approved successfully.' });
      await loadPendingProviders();
      await loadDoctorsAndProviders();
    } catch (error) {
      setProviderApprovalStatus({ type: 'error', message: error.response?.data?.error || 'Failed to approve provider' });
    }
  };

  const handleRejectProvider = async (providerId) => {
    setProviderApprovalStatus({ type: '', message: '' });
    try {
      await api.patch(`/providers/${providerId}/reject`);
      setProviderApprovalStatus({ type: 'success', message: 'Provider request rejected.' });
      setSelectedProviderIds((prev) => { const n = new Set(prev); n.delete(providerId); return n; });
      await loadPendingProviders();
    } catch (error) {
      setProviderApprovalStatus({ type: 'error', message: error.response?.data?.error || 'Failed to reject provider' });
    }
  };

  const handleBulkApproveProviders = async () => {
    if (selectedProviderIds.size === 0) return;
    setBulkApproving(true);
    setProviderApprovalStatus({ type: '', message: '' });
    const ids = [...selectedProviderIds];
    const results = await Promise.allSettled(ids.map((id) => api.patch(`/providers/${id}/approve`)));
    const failed = results.filter((r) => r.status === 'rejected').length;
    const succeeded = ids.length - failed;
    setSelectedProviderIds(new Set());
    await loadPendingProviders();
    await loadDoctorsAndProviders();
    setBulkApproving(false);
    if (failed === 0) {
      setProviderApprovalStatus({ type: 'success', message: `${succeeded} provider${succeeded !== 1 ? 's' : ''} approved successfully.` });
    } else {
      setProviderApprovalStatus({ type: 'error', message: `${succeeded} approved, ${failed} failed.` });
    }
  };

  const handleApprove = async (userId) => {
    setApprovalStatus({ type: '', message: '' });
    try {
      await api.patch(`/users/${userId}/approve`);
      setApprovalStatus({ type: 'success', message: 'User approved successfully.' });
      await Promise.all([loadPendingUsers(), loadDoctorsAndProviders()]);
    } catch (error) {
      setApprovalStatus({ type: 'error', message: error.response?.data?.error || 'Failed to approve user' });
    }
  };

  const handleReject = async (userId) => {
    setApprovalStatus({ type: '', message: '' });
    try {
      await api.patch(`/users/${userId}/reject`, { reason: rejectReason[userId] || '' });
      setApprovalStatus({ type: 'success', message: 'User rejected.' });
      setRejectReason((prev) => { const n = { ...prev }; delete n[userId]; return n; });
      await Promise.all([loadPendingUsers(), loadDoctorsAndProviders()]);
    } catch (error) {
      setApprovalStatus({ type: 'error', message: error.response?.data?.error || 'Failed to reject user' });
    }
  };

  const handleSendQrCard = async (u) => {
    setQrSending((prev) => ({ ...prev, [u.id]: 'sending' }));
    try {
      const res = await api.post(`/users/${u.id}/send-qr-card`);
      // Update allUsers with new counts
      setAllUsers((prev) => prev.map((usr) =>
        usr.id === u.id
          ? { ...usr, qr_card_sent_count: res.data.qrCardSentCount, qr_card_last_sent: res.data.qrCardLastSent }
          : usr
      ));
      setQrSending((prev) => ({ ...prev, [u.id]: 'sent' }));
      setTimeout(() => setQrSending((prev) => { const n = { ...prev }; delete n[u.id]; return n; }), 3000);
    } catch {
      setQrSending((prev) => ({ ...prev, [u.id]: 'error' }));
      setTimeout(() => setQrSending((prev) => { const n = { ...prev }; delete n[u.id]; return n; }), 3000);
    }
  };

  const loadDepartments = async () => {
    try {
      const res = await api.get('/departments');
      setDepartments(res.data?.departments || []);
    } catch (error) {
      console.error('Failed to load departments', error);
    }
  };

  const loadNurses = async () => {
    try {
      const res = await api.get('/nurses');
      setNurses(res.data?.nurses || []);
    } catch (error) {
      console.error('Failed to load nurses', error);
    }
  };

  const loadDoctorsAndProviders = async () => {
    try {
      const [userRes, providerRes] = await Promise.all([
        api.get('/users'),
        api.get('/providers', { params: { showAll: true } }),
      ]);
      setAllUsers(userRes.data?.users || []);
      setProviders(providerRes.data?.providers || []);
    } catch (error) {
      console.error('Failed to load users/providers', error);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleServicesChange = (e) => {
    const value = e.target.value;
    setFormData((prev) => ({ ...prev, services: typeof value === 'string' ? value.split(',') : value }));
  };

  const handleDepartmentChange = (e) => {
    const value = e.target.value;
    setFormData((prev) => ({ ...prev, departmentIds: typeof value === 'string' ? value.split(',') : value }));
  };

  const handleEditServicesChange = (e) => {
    const value = e.target.value;
    setProviderForm((prev) => ({ ...prev, services: typeof value === 'string' ? value.split(',') : value }));
  };

  const openNurseEdit = (nurse) => {
    setNurseStatus({ type: '', message: '' });
    setNurseEditForm({
      nurse_id: nurse.nurse_id,
      registrationNumber: nurse.registration_number || '',
      nursingCouncilRegistration: nurse.nursing_council_registration || '',
      qualification: nurse.qualification || '',
      specialization: nurse.specialization || '',
      experienceYears: nurse.experience_years ?? '',
      licenseNumber: nurse.license_number || '',
      licenseIssuingAuthority: nurse.license_issuing_authority || '',
      licenseValidFrom: nurse.license_valid_from ? nurse.license_valid_from.split('T')[0] : '',
      licenseValidUntil: nurse.license_valid_until ? nurse.license_valid_until.split('T')[0] : '',
      licenseVerified: nurse.license_verified ?? false,
      employmentType: nurse.employment_type || '',
      preferredShift: nurse.preferred_shift || '',
      maxHoursPerWeek: nurse.max_hours_per_week ?? 40,
      isActive: nurse.is_active ?? true,
      isVerified: nurse.is_verified ?? false,
      availabilityStatus: nurse.availability_status || 'AVAILABLE',
      email: nurse.email || '',
      firstName: nurse.first_name || '',
      lastName: nurse.last_name || '',
      phone: nurse.user_phone || '',
      userIntId: nurse.user_int_id || null,
    });
  };

  const saveNurse = async () => {
    if (!nurseEditForm?.nurse_id) return;
    setNurseStatus({ type: '', message: '' });
    try {
      await api.put(`/nurses/${nurseEditForm.nurse_id}`, {
        registrationNumber: nurseEditForm.registrationNumber || null,
        nursingCouncilRegistration: nurseEditForm.nursingCouncilRegistration || null,
        qualification: nurseEditForm.qualification || null,
        specialization: nurseEditForm.specialization || null,
        experienceYears: nurseEditForm.experienceYears === '' ? null : nurseEditForm.experienceYears,
        licenseNumber: nurseEditForm.licenseNumber || null,
        licenseIssuingAuthority: nurseEditForm.licenseIssuingAuthority || null,
        licenseValidFrom: nurseEditForm.licenseValidFrom || null,
        licenseValidUntil: nurseEditForm.licenseValidUntil || null,
        licenseVerified: nurseEditForm.licenseVerified,
        employmentType: nurseEditForm.employmentType || null,
        preferredShift: nurseEditForm.preferredShift || null,
        maxHoursPerWeek: nurseEditForm.maxHoursPerWeek === '' ? null : nurseEditForm.maxHoursPerWeek,
        isActive: nurseEditForm.isActive,
        isVerified: nurseEditForm.isVerified,
        availabilityStatus: nurseEditForm.availabilityStatus || null,
      });
      if (nurseEditForm.userIntId) {
        await api.put(`/users/${nurseEditForm.userIntId}`, {
          email: nurseEditForm.email || null,
          firstName: nurseEditForm.firstName || null,
          lastName: nurseEditForm.lastName || null,
          phone: nurseEditForm.phone || null,
        });
      }
      await loadNurses();
      setNurseStatus({ type: 'success', message: 'Nurse profile updated.' });
    } catch (error) {
      setNurseStatus({ type: 'error', message: error.response?.data?.error || 'Failed to update nurse' });
    }
  };

  const toggleDriverActive = async (driver) => {
    setDriverStatus({ type: '', message: '' });
    try {
      await api.put(`/users/${driver.id}`, { isActive: !driver.is_active });
      setAllUsers((prev) => prev.map((u) => u.id === driver.id ? { ...u, is_active: !driver.is_active } : u));
      setDriverStatus({ type: 'success', message: `Driver ${!driver.is_active ? 'activated' : 'deactivated'} successfully.` });
    } catch (err) {
      setDriverStatus({ type: 'error', message: err.response?.data?.error || 'Failed to update driver status' });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: '', message: '' });
    setSubmitting(true);

    try {
      const registerPayload = { ...formData };
      if (formData.role === 'hospital') {
        registerPayload.firstName = formData.name || 'Hospital';
        registerPayload.lastName = '';
      }

      await api.post('/users/admin-create', registerPayload);

      // If the new user is a doctor, also register them as a provider so patients can see them
      if (formData.role === 'doctor') {
        const providerPayload = {
          name: `${formData.firstName} ${formData.lastName}`.trim(),
          type: 'doctor',
          specialization: formData.specialization || undefined,
          city: formData.city || undefined,
          state: formData.state || undefined,
          phone: formData.phone || undefined,
          email: formData.email,
          is_active: true,
        };
        await api.post('/providers', providerPayload);
      } else if (formData.role === 'hospital') {
        const providerPayload = {
          name: formData.name || formData.email,
          type: 'hospital',
          address: formData.address || undefined,
          phone: formData.phone || undefined,
          email: formData.email,
          licenseNumber: formData.registrationNumber || undefined,
          experienceYears:
            formData.yearsOfService === '' ? undefined : Number(formData.yearsOfService) || undefined,
          services: formData.services && formData.services.length ? formData.services : undefined,
          departmentIds:
            formData.departmentIds && formData.departmentIds.length
              ? formData.departmentIds.map((d) => Number(d))
              : undefined,
          is_active: true,
        };
        await api.post('/providers', providerPayload);
      }

      setStatus({ type: 'success', message: 'User onboarded successfully.' });
      setFormData({
        email: '',
        password: '',
        firstName: '',
        lastName: '',
        name: '',
        role: 'patient',
        phone: '',
        specialization: '',
        city: '',
        state: '',
        address: '',
        registrationNumber: '',
        yearsOfService: '',
        services: [],
        departmentIds: [],
      });
    } catch (error) {
      const message = error.response?.data?.error || 'Unable to onboard user';
      setStatus({ type: 'error', message });
    } finally {
      setSubmitting(false);
    }
  };

  const filteredProviders = providers.filter((p) => {
    const q = providerSearch.toLowerCase();
    const matchesSearch =
      !q ||
      (p.name || '').toLowerCase().includes(q) ||
      (p.email || '').toLowerCase().includes(q) ||
      (p.specialization || '-').toLowerCase().includes(q) ||
      (p.city || '').toLowerCase().includes(q) ||
      (p.type || '').toLowerCase().includes(q);
    const matchesType = !providerTypeFilter || p.type === providerTypeFilter;
    return matchesSearch && matchesType;
  });

  const doctorHasProvider = (u) => {
    if (!u?.email) return false;
    return providers.some((p) => (p.email || '').toLowerCase() === u.email.toLowerCase());
  };

  const openProviderEdit = async (provider) => {
    setProviderStatus({ type: '', message: '' });
    setProviderForm({
      id: provider.id,
      name: provider.name || '',
      type: provider.type || 'doctor',
      specialization: provider.specialization || '',
      licenseNumber: provider.license_number || '',
      experienceYears: provider.experience_years || '',
      consultationFee: provider.consultation_fee || '',
      subscriptionTier: provider.subscription_tier || '',
      city: provider.city || '',
      state: provider.state || '',
      country: provider.country || '',
      phone: provider.phone || '',
      email: provider.email || '',
      bio: provider.bio || '',
      is_active: provider.is_active !== false,
      services: (() => {
        const s = provider.services;
        if (!s) return [];
        if (Array.isArray(s)) return s.filter(Boolean);
        if (typeof s === 'string') {
          try { const p = JSON.parse(s); return Array.isArray(p) ? p.filter(Boolean) : []; } catch { return []; }
        }
        return [];
      })(),
      departmentIds: provider.departmentIds
        ? provider.departmentIds
        : provider.department_id
        ? [provider.department_id].filter(Boolean)
        : [],
    });

    // Preselect departments already linked to a hospital provider
    if (provider.type === 'hospital' && provider.id) {
      try {
        const res = await api.get('/hospital-admin/departments', { params: { hospitalProviderId: provider.id } });
        const ids = Array.isArray(res.data) ? res.data.map((d) => d.id) : [];
        setProviderForm((prev) => (prev ? { ...prev, departmentIds: ids } : prev));
      } catch (err) {
        console.error('Failed to load hospital departments for provider', err);
      }
    }
  };

  const deleteProvider = async (id) => {
    if (!id) return;
    const ok = window.confirm('Delete this provider? This cannot be undone.');
    if (!ok) return;
    setProviderStatus({ type: '', message: '' });
    try {
      // Find the provider record so we can also remove the linked user account
      const providerRecord = providers.find((p) => p.id === id);
      await api.delete(`/providers/${id}`);
      // If this is a hospital/lab provider, also delete the linked user account
      if (providerRecord?.email) {
        const linkedUser = allUsers.find(
          (u) => (u.email || '').toLowerCase() === (providerRecord.email || '').toLowerCase()
        );
        if (linkedUser) {
          await api.delete(`/users/${linkedUser.id}`).catch(() => {/* non-fatal */});
        }
      }
      await loadDoctorsAndProviders();
      setProviderForm(null);
      setProviderStatus({ type: 'success', message: 'Provider deleted.' });
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to delete provider';
      setProviderStatus({ type: 'error', message });
    }
  };

  const saveProvider = async () => {
    if (!providerForm?.id) return;
    setProviderStatus({ type: '', message: '' });
    try {
      const payload = {
        name: providerForm.name,
        type: providerForm.type,
        specialization: providerForm.specialization || null,
        licenseNumber: providerForm.licenseNumber || null,
        experienceYears: providerForm.experienceYears === '' ? null : Number(providerForm.experienceYears),
        consultationFee: providerForm.consultationFee === '' ? null : Number(providerForm.consultationFee),
        subscriptionTier: providerForm.subscriptionTier || null,
        city: providerForm.city || null,
        state: providerForm.state || null,
        country: providerForm.country || null,
        phone: providerForm.phone || null,
        email: providerForm.email || null,
        bio: providerForm.bio || null,
        services: providerForm.services && providerForm.services.length ? providerForm.services : null,
        departmentIds:
          providerForm.departmentIds && providerForm.departmentIds.length
            ? providerForm.departmentIds.map((d) => Number(d))
            : null,
        is_active: providerForm.is_active,
      };
      await api.put(`/providers/${providerForm.id}`, payload);

      // Also sync email/phone back to the users table for the linked user account
      if (providerForm.email) {
        const linkedUser = allUsers.find(
          (u) => u.role === 'doctor' && (u.email || '').toLowerCase() === (providers.find((p) => p.id === providerForm.id)?.email || '').toLowerCase()
        ) || allUsers.find((u) => u.role === 'doctor' && u.id === providerForm.userId);
        if (linkedUser) {
          await api.put(`/users/${linkedUser.id}`, {
            email: providerForm.email,
            phone: providerForm.phone || null,
          }).catch(() => {/* non-fatal */});
        }
      }

      await loadDoctorsAndProviders();
      setProviderStatus({ type: 'success', message: 'Provider updated' });
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to update provider';
      setProviderStatus({ type: 'error', message });
    }
  };

  const createProviderForDoctor = async (doctor) => {
    setSyncingId(doctor.id);
    setStatus({ type: '', message: '' });
    try {
      const payload = {
        name: `${doctor.first_name || doctor.firstName || ''} ${doctor.last_name || doctor.lastName || ''}`.trim() || doctor.email,
        type: 'doctor',
        email: doctor.email,
        phone: doctor.phone || undefined,
        specialization: doctor.specialization || undefined,
        city: doctor.city || undefined,
        state: doctor.state || undefined,
        is_active: true,
      };
      await api.post('/providers', payload);
      await loadDoctorsAndProviders();
      setStatus({ type: 'success', message: `Provider created for ${doctor.email}` });
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to create provider record';
      setStatus({ type: 'error', message });
    } finally {
      setSyncingId(null);
    }
  };

  const openPatientEdit = (u) => {
    setPatientStatus({ type: '', message: '' });
    setPatientEditForm({
      id: u.id,
      email: u.email,
      firstName: u.first_name || '',
      lastName: u.last_name || '',
      phone: u.phone || '',
      address: u.address || '',
      city: u.city || '',
      state: u.state || '',
      country: u.country || '',
      dateOfBirth: u.date_of_birth ? u.date_of_birth.split('T')[0] : '',
      gender: u.gender || '',
      bloodGroup: u.blood_group || '',
      abhaNumber: u.abha_number || '',
      isActive: u.is_active ?? true,
      role: u.role,
    });
  };

  const savePatient = async () => {
    if (!patientEditForm?.id) return;
    setPatientStatus({ type: '', message: '' });
    try {
      await api.put(`/users/${patientEditForm.id}`, {
        email: patientEditForm.email,
        firstName: patientEditForm.firstName,
        lastName: patientEditForm.lastName,
        phone: patientEditForm.phone || null,
        address: patientEditForm.address || null,
        city: patientEditForm.city || null,
        state: patientEditForm.state || null,
        country: patientEditForm.country || null,
        dateOfBirth: patientEditForm.dateOfBirth || null,
        gender: patientEditForm.gender || null,
        bloodGroup: patientEditForm.bloodGroup || null,
        abhaNumber: patientEditForm.abhaNumber || null,
        is_active: patientEditForm.isActive,
      });
      await loadDoctorsAndProviders();
      setPatientStatus({ type: 'success', message: 'Patient updated successfully.' });
    } catch (error) {
      setPatientStatus({ type: 'error', message: error.response?.data?.error || 'Failed to update patient' });
    }
  };

  const handleDeleteUser = async (u) => {
    if (!window.confirm(`Delete user account for ${u.email}? This cannot be undone.`)) return;
    try {
      // Delete all linked provider records (match by email OR explicit userId field)
      const linkedProviders = providers.filter(
        (p) =>
          (p.email || '').toLowerCase() === (u.email || '').toLowerCase() ||
          p.userId === u.id ||
          p.user_id === u.id
      );
      for (const lp of linkedProviders) {
        await api.delete(`/providers/${lp.id}`).catch(() => {/* non-fatal */});
      }
      await api.delete(`/users/${u.id}`);
      await loadDoctorsAndProviders();
      setStatus({ type: 'success', message: `User ${u.email} deleted.` });
    } catch (error) {
      setStatus({ type: 'error', message: error.response?.data?.error || 'Failed to delete user' });
    }
  };

  const handleResetPwDirect = async () => {
    if (!resetPwTarget) return;
    if (!resetPwForm.newEmail && !resetPwForm.newPassword) {
      setResetPwStatus({ type: 'error', message: 'Provide a new email or new password (or both).' });
      return;
    }
    setResetPwLoading(true);
    setResetPwStatus({ type: '', message: '' });
    try {
      const payload = { identifier: resetPwTarget.email };
      if (resetPwForm.newEmail.trim()) payload.newEmail = resetPwForm.newEmail.trim();
      if (resetPwForm.newPassword) payload.newPassword = resetPwForm.newPassword;
      const res = await api.post('/users/admin-reset-credentials', payload);
      const u = res.data?.user;
      setResetPwStatus({ type: 'success', message: `Credentials updated for ${u?.name || u?.email}.` });
      await loadDoctorsAndProviders();
    } catch (error) {
      setResetPwStatus({ type: 'error', message: error.response?.data?.error || error.response?.data?.errors?.[0]?.msg || 'Failed to update credentials.' });
    } finally {
      setResetPwLoading(false);
    }
  };

  const handleResetCredentials = async (e) => {
    e.preventDefault();
    if (!resetCreds.identifier.trim()) return;
    if (!resetCreds.newEmail && !resetCreds.newPassword) {
      setResetCredsStatus({ type: 'error', message: 'Provide a new email or new password (or both).' });
      return;
    }
    setResetCredsLoading(true);
    setResetCredsStatus({ type: '', message: '' });
    try {
      const payload = { identifier: resetCreds.identifier.trim() };
      if (resetCreds.newEmail.trim()) payload.newEmail = resetCreds.newEmail.trim();
      if (resetCreds.newPassword) payload.newPassword = resetCreds.newPassword;
      const res = await api.post('/users/admin-reset-credentials', payload);
      const u = res.data?.user;
      setResetCredsStatus({ type: 'success', message: `Updated credentials for ${u?.name || u?.email} (${u?.role}).` });
      setResetCreds({ identifier: '', newEmail: '', newPassword: '' });
      await loadDoctorsAndProviders();
    } catch (error) {
      setResetCredsStatus({ type: 'error', message: error.response?.data?.error || error.response?.data?.errors?.[0]?.msg || 'Failed to update credentials.' });
    } finally {
      setResetCredsLoading(false);
    }
  };

  const getRoleColor = (role) => {
    const map = {
      doctor:            { bgcolor: '#E3F2FD', color: '#1565C0' },
      patient:           { bgcolor: '#E8F5E9', color: '#2E7D32' },
      hospital:          { bgcolor: '#F3E5F5', color: '#6A1B9A' },
      nurse:             { bgcolor: '#E0F2F1', color: '#00695C' },
      lab:               { bgcolor: '#FFF3E0', color: '#E65100' },
      lab_admin:         { bgcolor: '#FBE9E7', color: '#BF360C' },
      admin:             { bgcolor: '#FFEBEE', color: '#B71C1C' },
      staff:             { bgcolor: '#ECEFF1', color: '#37474F' },
      virtualcare_admin: { bgcolor: '#FCE4EC', color: '#880E4F' },
      virtualhome_admin: { bgcolor: '#E8EAF6', color: '#283593' },
      pharmacy:          { bgcolor: '#F9FBE7', color: '#558B2F' },
    };
    return map[role] || { bgcolor: '#ECEFF1', color: '#37474F' };
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#F0F4F8' }}>
      {/* â”€â”€ Page Header â”€â”€ */}
      <Box sx={{
        background: 'linear-gradient(135deg, #1A237E 0%, #3949AB 100%)',
        color: 'white',
        px: { xs: 3, md: 5 },
        py: { xs: 2.5, md: 3 },
        boxShadow: '0 4px 24px rgba(26,35,126,0.3)',
      }}>
        <Typography variant="h4" fontWeight={800} letterSpacing={-0.5}>
          User Management
        </Typography>
        <Typography variant="body2" sx={{ opacity: 0.7, mt: 0.5 }}>
          Signed in as {user?.email}&nbsp;Â·&nbsp;{user?.role}
        </Typography>
      </Box>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        {/* â”€â”€ Stat Cards â”€â”€ */}
        <Box sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' },
          gap: 2,
          mb: 4,
        }}>
          <Card elevation={0} sx={{ borderRadius: 3, background: 'linear-gradient(135deg, #E3F2FD, #BBDEFB)', border: '1px solid #90CAF9' }}>
            <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
              <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
                <Avatar sx={{ width: 32, height: 32, bgcolor: '#1565C0' }}>
                  <PeopleRoundedIcon sx={{ fontSize: 18 }} />
                </Avatar>
                <Typography variant="caption" color="#1565C0" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>Total Users</Typography>
              </Stack>
              <Typography variant="h4" fontWeight={800} color="#0D47A1">{allUsers.length}</Typography>
            </CardContent>
          </Card>

          <Card elevation={0} sx={{ borderRadius: 3, background: 'linear-gradient(135deg, #E8F5E9, #C8E6C9)', border: '1px solid #A5D6A7' }}>
            <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
              <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
                <Avatar sx={{ width: 32, height: 32, bgcolor: '#2E7D32' }}>
                  <MedicalServicesRoundedIcon sx={{ fontSize: 18 }} />
                </Avatar>
                <Typography variant="caption" color="#2E7D32" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>Providers</Typography>
              </Stack>
              <Typography variant="h4" fontWeight={800} color="#1B5E20">{providers.length}</Typography>
            </CardContent>
          </Card>

          <Card elevation={0} sx={{ borderRadius: 3, background: pendingUsers.length > 0 ? 'linear-gradient(135deg, #FFF8E1, #FFECB3)' : 'linear-gradient(135deg, #F5F5F5, #EEEEEE)', border: `1px solid ${pendingUsers.length > 0 ? '#FFD54F' : '#E0E0E0'}` }}>
            <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
              <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
                <Avatar sx={{ width: 32, height: 32, bgcolor: pendingUsers.length > 0 ? '#F57F17' : '#9E9E9E' }}>
                  <HowToRegRoundedIcon sx={{ fontSize: 18 }} />
                </Avatar>
                <Typography variant="caption" color={pendingUsers.length > 0 ? '#F57F17' : '#9E9E9E'} fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>Pending Users</Typography>
              </Stack>
              <Typography variant="h4" fontWeight={800} color={pendingUsers.length > 0 ? '#E65100' : '#9E9E9E'}>{pendingUsers.length}</Typography>
            </CardContent>
          </Card>

          <Card elevation={0} sx={{ borderRadius: 3, background: pendingProviders.length > 0 ? 'linear-gradient(135deg, #FBE9E7, #FFCCBC)' : 'linear-gradient(135deg, #F5F5F5, #EEEEEE)', border: `1px solid ${pendingProviders.length > 0 ? '#FF8A65' : '#E0E0E0'}` }}>
            <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
              <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
                <Avatar sx={{ width: 32, height: 32, bgcolor: pendingProviders.length > 0 ? '#BF360C' : '#9E9E9E' }}>
                  <BadgeRoundedIcon sx={{ fontSize: 18 }} />
                </Avatar>
                <Typography variant="caption" color={pendingProviders.length > 0 ? '#BF360C' : '#9E9E9E'} fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>Pending Providers</Typography>
              </Stack>
              <Typography variant="h4" fontWeight={800} color={pendingProviders.length > 0 ? '#BF360C' : '#9E9E9E'}>{pendingProviders.length}</Typography>
            </CardContent>
          </Card>
        </Box>

        {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
        {/* 1 Â· CREATE NEW USER                                             */}
        {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
        <Accordion defaultExpanded disableGutters elevation={0} sx={{
          mb: 2, borderRadius: '12px !important', overflow: 'hidden',
          border: '1px solid #C5CAE9', '&:before': { display: 'none' },
          boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
        }}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{
            px: 3, py: 1.5,
            background: 'linear-gradient(135deg, #E8EAF6 0%, #EDE7F6 100%)',
            '& .MuiAccordionSummary-content': { alignItems: 'center', gap: 1.5, my: 0.5 },
          }}>
            <Avatar sx={{ width: 36, height: 36, bgcolor: '#3949AB' }}>
              <PersonAddRoundedIcon sx={{ fontSize: 20 }} />
            </Avatar>
            <Box>
              <Typography fontWeight={700} color="#1A237E" fontSize={15}>Create New User</Typography>
              <Typography variant="caption" color="text.secondary">Onboard patients, doctors, hospitals, labs and more</Typography>
            </Box>
          </AccordionSummary>
          <AccordionDetails sx={{ px: 3, py: 3, bgcolor: 'white' }}>
            {status.message && (
              <Alert severity={status.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>{status.message}</Alert>
            )}

            <Box component="form" onSubmit={handleSubmit}>
              <Stack spacing={2}>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  {formData.role === 'hospital' ? (
                    <TextField required fullWidth label="Hospital Name" name="name" value={formData.name} onChange={handleChange} />
                  ) : (
                    <>
                      <TextField required fullWidth label="First Name" name="firstName" value={formData.firstName} onChange={handleChange} />
                      <TextField required fullWidth label="Last Name" name="lastName" value={formData.lastName} onChange={handleChange} />
                    </>
                  )}
                </Stack>
                <TextField required fullWidth label="Email" name="email" type="email" value={formData.email} onChange={handleChange} />
                <TextField required fullWidth label="Password" name="password" type="password" autoComplete="current-password" value={formData.password} onChange={handleChange} />
                <TextField fullWidth label="Phone" name="phone" value={formData.phone} onChange={handleChange} />
                {formData.role === 'doctor' && (
                  <>
                    <TextField fullWidth label="Specialization" name="specialization" value={formData.specialization} onChange={handleChange} />
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                      <TextField fullWidth label="City" name="city" value={formData.city} onChange={handleChange} />
                      <TextField fullWidth label="State" name="state" value={formData.state} onChange={handleChange} />
                    </Stack>
                  </>
                )}
                <TextField required fullWidth select label="Role" name="role" value={formData.role} onChange={handleChange}>
                  <MenuItem value="patient">Patient</MenuItem>
                  <MenuItem value="doctor">Doctor</MenuItem>
                  <MenuItem value="nurse">Nurse</MenuItem>
                  <MenuItem value="hospital">Hospital</MenuItem>
                  <MenuItem value="staff">Staff</MenuItem>
                  <MenuItem value="lab">Diagnostic Lab</MenuItem>
                  <MenuItem value="lab_admin">Lab Admin</MenuItem>
                  <MenuItem value="admin">Admin</MenuItem>
                  <MenuItem value="virtualcare_admin">Virtual Care Admin</MenuItem>
                  <MenuItem value="virtualhome_admin">Virtual Home Admin</MenuItem>
                </TextField>
                {SINGLETON_ROLES.includes(formData.role) && singletonRoleTaken[formData.role] && (
                  <Alert severity="warning">
                    {formData.role === 'admin' ? 'Super Admin' : formData.role === 'virtualcare_admin' ? 'Virtual Care Admin' : 'Virtual Home Admin'} already exists. Only one account is allowed for this role.
                  </Alert>
                )}
                {formData.role === 'hospital' && (
                  <>
                    <TextField fullWidth label="Address" name="address" value={formData.address} onChange={handleChange} />
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                      <TextField fullWidth label="Registration Number" name="registrationNumber" value={formData.registrationNumber} onChange={handleChange} />
                      <TextField fullWidth label="Years of Service" name="yearsOfService" type="number" value={formData.yearsOfService} onChange={handleChange} />
                    </Stack>
                    <TextField select fullWidth label="Service Lines / Departments"
                      SelectProps={{ multiple: true, value: formData.departmentIds, onChange: handleDepartmentChange }}
                      helperText="Choose all that apply">
                      {departments.map((d) => (
                        <MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>
                      ))}
                    </TextField>
                  </>
                )}
                <Button type="submit" variant="contained" sx={{ alignSelf: 'flex-start', px: 4, borderRadius: 2 }}
                  disabled={submitting || (SINGLETON_ROLES.includes(formData.role) && singletonRoleTaken[formData.role])}>
                  {submitting ? 'Creating...' : 'Create User'}
                </Button>
              </Stack>
            </Box>
          </AccordionDetails>
        </Accordion>

        {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
        {/* 2 Â· PENDING PROVIDER APPROVALS                                  */}
        {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
        <Accordion defaultExpanded={pendingProviders.length > 0} disableGutters elevation={0} sx={{
          mb: 2, borderRadius: '12px !important', overflow: 'hidden',
          border: `1px solid ${pendingProviders.length > 0 ? '#FFAB91' : '#CFD8DC'}`,
          '&:before': { display: 'none' },
          boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
        }}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{
            px: 3, py: 1.5,
            background: pendingProviders.length > 0
              ? 'linear-gradient(135deg, #FBE9E7 0%, #FFCCBC 100%)'
              : 'linear-gradient(135deg, #FAFAFA 0%, #F5F5F5 100%)',
            '& .MuiAccordionSummary-content': { alignItems: 'center', gap: 1.5, my: 0.5 },
          }}>
            <Avatar sx={{ width: 36, height: 36, bgcolor: pendingProviders.length > 0 ? '#BF360C' : '#9E9E9E' }}>
              <BadgeRoundedIcon sx={{ fontSize: 20 }} />
            </Avatar>
            <Box sx={{ flex: 1 }}>
              <Stack direction="row" alignItems="center" spacing={1}>
                <Typography fontWeight={700} color={pendingProviders.length > 0 ? '#BF360C' : 'text.primary'} fontSize={15}>
                  Pending Provider Approvals
                </Typography>
                {pendingProviders.length > 0 && (
                  <Chip label={pendingProviders.length} size="small" color="error" sx={{ height: 20, fontSize: 11 }} />
                )}
              </Stack>
              <Typography variant="caption" color="text.secondary">Doctors and hospitals awaiting activation</Typography>
            </Box>
            {selectedProviderIds.size > 0 && (
              <Tooltip title={`Approve all ${selectedProviderIds.size} selected providers`}>
                <Button variant="contained" color="success" size="small"
                  disabled={bulkApproving}
                  onClick={(e) => { e.stopPropagation(); handleBulkApproveProviders(); }}
                  sx={{ mr: 1, borderRadius: 2 }}>
                  {bulkApproving ? 'Approving...' : `Approve Selected (${selectedProviderIds.size})`}
                </Button>
              </Tooltip>
            )}
          </AccordionSummary>
          <AccordionDetails sx={{ px: 3, py: 2, bgcolor: 'white' }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Approve to make providers visible to patients.
            </Typography>
            {providerApprovalStatus.message && (
              <Alert severity={providerApprovalStatus.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>
                {providerApprovalStatus.message}
              </Alert>
            )}
            <Table size="small">
              <TableHead>
                <TableRow sx={{ '& th': { fontWeight: 700, bgcolor: '#F8F9FA', fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5 } }}>
                  <TableCell padding="checkbox">
                    <Tooltip title={selectedProviderIds.size === pendingProviders.length && pendingProviders.length > 0 ? 'Deselect all' : 'Select all'}>
                      <Checkbox size="small" disabled={pendingProviders.length === 0}
                        checked={pendingProviders.length > 0 && selectedProviderIds.size === pendingProviders.length}
                        indeterminate={selectedProviderIds.size > 0 && selectedProviderIds.size < pendingProviders.length}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedProviderIds(new Set(pendingProviders.map((p) => p.id)));
                          else setSelectedProviderIds(new Set());
                        }}
                      />
                    </Tooltip>
                  </TableCell>
                  <TableCell>Name</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Specialization</TableCell>
                  <TableCell>Submitted</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {pendingProviders.map((p, idx) => (
                  <TableRow key={p.id} hover selected={selectedProviderIds.has(p.id)}
                    onClick={() => setSelectedProviderIds((prev) => { const n = new Set(prev); n.has(p.id) ? n.delete(p.id) : n.add(p.id); return n; })}
                    sx={{ cursor: 'pointer', bgcolor: idx % 2 === 0 ? 'white' : '#FAFAFA' }}>
                    <TableCell padding="checkbox" onClick={(e) => e.stopPropagation()}>
                      <Checkbox size="small" checked={selectedProviderIds.has(p.id)}
                        onChange={() => setSelectedProviderIds((prev) => { const n = new Set(prev); n.has(p.id) ? n.delete(p.id) : n.add(p.id); return n; })}
                      />
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{p.name}</TableCell>
                    <TableCell>
                      <Chip label={p.type} size="small" sx={{ ...getRoleColor(p.type), fontWeight: 600, fontSize: 11 }} />
                    </TableCell>
                    <TableCell>{p.email || 'â€”'}</TableCell>
                    <TableCell>{p.specialization || '-'}</TableCell>
                    <TableCell>{p.created_at ? new Date(p.created_at).toLocaleDateString() : 'â€”'}</TableCell>
                    <TableCell align="right" onClick={(e) => e.stopPropagation()}>
                      <Button size="small" variant="contained" color="success" sx={{ mr: 1, borderRadius: 2 }} onClick={() => handleApproveProvider(p.id)}>Approve</Button>
                      <Button size="small" variant="outlined" color="error" sx={{ borderRadius: 2 }} onClick={() => handleRejectProvider(p.id)}>Reject</Button>
                    </TableCell>
                  </TableRow>
                ))}
                {pendingProviders.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 3 }}>
                      <Typography variant="body2" color="text.secondary">No pending provider applications.</Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </AccordionDetails>
        </Accordion>

        {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
        {/* 3 Â· PENDING REGISTRATION APPROVALS                              */}
        {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
        <Accordion defaultExpanded={pendingUsers.length > 0} disableGutters elevation={0} sx={{
          mb: 2, borderRadius: '12px !important', overflow: 'hidden',
          border: `1px solid ${pendingUsers.length > 0 ? '#FFD54F' : '#CFD8DC'}`,
          '&:before': { display: 'none' },
          boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
        }}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{
            px: 3, py: 1.5,
            background: pendingUsers.length > 0
              ? 'linear-gradient(135deg, #FFF8E1 0%, #FFECB3 100%)'
              : 'linear-gradient(135deg, #FAFAFA 0%, #F5F5F5 100%)',
            '& .MuiAccordionSummary-content': { alignItems: 'center', gap: 1.5, my: 0.5 },
          }}>
            <Avatar sx={{ width: 36, height: 36, bgcolor: pendingUsers.length > 0 ? '#F57F17' : '#9E9E9E' }}>
              <HowToRegRoundedIcon sx={{ fontSize: 20 }} />
            </Avatar>
            <Box>
              <Stack direction="row" alignItems="center" spacing={1}>
                <Typography fontWeight={700} color={pendingUsers.length > 0 ? '#E65100' : 'text.primary'} fontSize={15}>
                  Pending Registration Approvals
                </Typography>
                {pendingUsers.length > 0 && (
                  <Chip label={pendingUsers.length} size="small" color="warning" sx={{ height: 20, fontSize: 11 }} />
                )}
              </Stack>
              <Typography variant="caption" color="text.secondary">Self-registered users awaiting activation</Typography>
            </Box>
          </AccordionSummary>
          <AccordionDetails sx={{ px: 3, py: 2, bgcolor: 'white' }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              New self-registered users cannot log in until approved here.
            </Typography>
            {approvalStatus.message && (
              <Alert severity={approvalStatus.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>
                {approvalStatus.message}
              </Alert>
            )}
            <Table size="small">
              <TableHead>
                <TableRow sx={{ '& th': { fontWeight: 700, bgcolor: '#F8F9FA', fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5 } }}>
                  <TableCell>Name</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Role</TableCell>
                  <TableCell>Registered</TableCell>
                  <TableCell>Rejection Reason</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {pendingUsers.map((u, idx) => (
                  <TableRow key={u.id} hover sx={{ bgcolor: idx % 2 === 0 ? 'white' : '#FAFAFA' }}>
                    <TableCell sx={{ fontWeight: 600 }}>{`${u.first_name || ''} ${u.last_name || ''}`.trim() || 'â€”'}</TableCell>
                    <TableCell>{u.email}</TableCell>
                    <TableCell>
                      <Chip label={u.role} size="small" sx={{ ...getRoleColor(u.role), fontWeight: 600, fontSize: 11 }} />
                    </TableCell>
                    <TableCell>{u.created_at ? new Date(u.created_at).toLocaleDateString() : 'â€”'}</TableCell>
                    <TableCell>
                      <TextField size="small" placeholder="Optional reason" value={rejectReason[u.id] || ''}
                        onChange={(e) => setRejectReason((prev) => ({ ...prev, [u.id]: e.target.value }))}
                        sx={{ width: 180 }}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Button size="small" variant="contained" color="success" sx={{ mr: 1, borderRadius: 2 }} onClick={() => handleApprove(u.id)}>Approve</Button>
                      <Button size="small" variant="outlined" color="error" sx={{ borderRadius: 2 }} onClick={() => handleReject(u.id)}>Reject</Button>
                    </TableCell>
                  </TableRow>
                ))}
                {pendingUsers.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 3 }}>
                      <Typography variant="body2" color="text.secondary">No pending registrations.</Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </AccordionDetails>
        </Accordion>

        {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
        {/* 4 Â· MANAGE PROVIDERS                                            */}
        {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
        <Accordion defaultExpanded disableGutters elevation={0} sx={{
          mb: 2, borderRadius: '12px !important', overflow: 'hidden',
          border: '1px solid #B2DFDB',
          '&:before': { display: 'none' },
          boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
        }}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{
            px: 3, py: 1.5,
            background: 'linear-gradient(135deg, #E0F2F1 0%, #B2EBF2 100%)',
            '& .MuiAccordionSummary-content': { alignItems: 'center', gap: 1.5, my: 0.5 },
          }}>
            <Avatar sx={{ width: 36, height: 36, bgcolor: '#00695C' }}>
              <ManageAccountsRoundedIcon sx={{ fontSize: 20 }} />
            </Avatar>
            <Box>
              <Stack direction="row" alignItems="center" spacing={1}>
                <Typography fontWeight={700} color="#00695C" fontSize={15}>Manage Providers</Typography>
                <Chip label={`${providers.length} total`} size="small" sx={{ bgcolor: '#00695C', color: 'white', height: 20, fontSize: 11 }} />
              </Stack>
              <Typography variant="caption" color="text.secondary">Edit, activate, delete, and reset credentials</Typography>
            </Box>
          </AccordionSummary>
          <AccordionDetails sx={{ px: 3, py: 3, bgcolor: 'white' }}>
            {/* Search / filter */}
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }} alignItems="center">
              <TextField
                size="small"
                placeholder="Search by name, email, specialty, cityâ€¦"
                value={providerSearch}
                onChange={(e) => setProviderSearch(e.target.value)}
                InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }}
                sx={{ flexGrow: 1 }}
              />
              <TextField select size="small" label="Filter by type" value={providerTypeFilter}
                onChange={(e) => setProviderTypeFilter(e.target.value)} sx={{ minWidth: 160 }}>
                <MenuItem value="">All types</MenuItem>
                <MenuItem value="doctor">Doctor</MenuItem>
                <MenuItem value="hospital">Hospital</MenuItem>
                <MenuItem value="lab">Lab</MenuItem>
                <MenuItem value="pharmacy">Pharmacy</MenuItem>
              </TextField>
              <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
                {filteredProviders.length} of {providers.length} shown
              </Typography>
            </Stack>
            {providerStatus.message && (
              <Alert severity={providerStatus.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>
                {providerStatus.message}
              </Alert>
            )}
            <Table size="small">
              <TableHead>
                <TableRow sx={{ '& th': { fontWeight: 700, bgcolor: '#F8F9FA', fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5 } }}>
                  <TableCell>Name</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>License</TableCell>
                  <TableCell>Specialty</TableCell>
                  <TableCell>Fee</TableCell>
                  <TableCell>Tier</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredProviders.map((p, idx) => (
                  <TableRow key={p.id} hover sx={{ bgcolor: idx % 2 === 0 ? 'white' : '#FAFAFA' }}>
                    <TableCell sx={{ fontWeight: 600 }}>{p.name}</TableCell>
                    <TableCell>
                      <Chip label={p.type} size="small" sx={{ ...getRoleColor(p.type), fontWeight: 600, fontSize: 11 }} />
                    </TableCell>
                    <TableCell>{p.license_number || '-'}</TableCell>
                    <TableCell>{p.specialization || '-'}</TableCell>
                    <TableCell>{p.consultation_fee ? 'Rs. ' + p.consultation_fee : '-'}</TableCell>
                    <TableCell>{p.subscription_tier || '-'}</TableCell>
                    <TableCell>
                      <Chip label={p.is_active ? 'Active' : 'Inactive'} size="small"
                        color={p.is_active ? 'success' : 'warning'} />
                    </TableCell>
                    <TableCell align="right">
                      <Button size="small" variant="outlined" sx={{ borderRadius: 2, mr: 1 }} onClick={() => { openProviderEdit(p); setManageTab(0); setTimeout(() => providerEditRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100); }}>Edit</Button>
                      {p.email !== '2025bidip@gmail.com' && (
                        <Button size="small" color="error" sx={{ borderRadius: 2 }} onClick={() => deleteProvider(p.id)}>Delete</Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {filteredProviders.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 3 }}>
                      <Typography variant="body2" color="text.secondary">
                        {providers.length === 0 ? 'No providers found.' : 'No providers match your search.'}
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>

            {/* â”€â”€ Tabs: Edit Provider / Reset Credentials â”€â”€ */}
            <Divider sx={{ mt: 3, mb: 0 }} />
            <div ref={providerEditRef} />
            <Tabs value={manageTab} onChange={(_, v) => setManageTab(v)} sx={{ mb: 2 }}>
              <Tab label={providerForm ? `Editing: ${providerForm.name}` : 'Edit Provider'} />
              <Tab label="Reset Credentials" icon={<VpnKeyRoundedIcon sx={{ fontSize: 16 }} />} iconPosition="start" />
            </Tabs>

            {/* Tab 0 â€” Edit Provider */}
            {manageTab === 0 && (
              <>
                {!providerForm && (
                  <Typography variant="body2" color="text.secondary">
                    Click <strong>Edit</strong> on any provider in the table above to open the edit form here.
                  </Typography>
                )}
                {providerForm && (
                  <Box>
                    {providerStatus.message && (
                      <Alert severity={providerStatus.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>
                        {providerStatus.message}
                      </Alert>
                    )}
                    <Stack spacing={2}>
                      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                        <TextField label="Name" value={providerForm.name} onChange={(e) => setProviderForm({ ...providerForm, name: e.target.value })} fullWidth />
                        <TextField select label="Type" value={providerForm.type} onChange={(e) => setProviderForm({ ...providerForm, type: e.target.value })} fullWidth>
                          <MenuItem value="doctor">Doctor</MenuItem>
                          <MenuItem value="hospital">Hospital</MenuItem>
                          <MenuItem value="lab">Lab</MenuItem>
                          <MenuItem value="pharmacy">Pharmacy</MenuItem>
                        </TextField>
                      </Stack>
                      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                        <TextField label="License number" value={providerForm.licenseNumber} onChange={(e) => setProviderForm({ ...providerForm, licenseNumber: e.target.value })} fullWidth />
                        <TextField label="Primary Specialty" value={providerForm.specialization} onChange={(e) => setProviderForm({ ...providerForm, specialization: e.target.value })} fullWidth helperText="Main specialization shown on public profile" />
                      </Stack>
                      <TextField
                        select
                        label="Practice Areas / Service Lines"
                        SelectProps={{
                          multiple: true,
                          value: Array.isArray(providerForm.services) ? providerForm.services : [],
                          onChange: handleEditServicesChange,
                          renderValue: (selected) => selected.join(', '),
                        }}
                        helperText="Select all specializations this provider practices"
                        fullWidth
                      >
                        {MEDICAL_SPECIALIZATIONS.map((s) => (
                          <MenuItem key={s} value={s}
                            sx={{ fontWeight: (Array.isArray(providerForm.services) && providerForm.services.includes(s)) ? 700 : 400 }}>
                            {s}
                          </MenuItem>
                        ))}
                      </TextField>
                      <TextField
                        select
                        label="Service Lines / Departments"
                        SelectProps={{ multiple: true, value: providerForm.departmentIds || [], onChange: (e) => setProviderForm({ ...providerForm, departmentIds: typeof e.target.value === 'string' ? e.target.value.split(',') : e.target.value }) }}
                        helperText="Choose all that apply (saved to hospital_departments)"
                        fullWidth
                      >
                        {departments.map((d) => (
                          <MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>
                        ))}
                      </TextField>
                      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                        <TextField label="Years of experience" type="number" value={providerForm.experienceYears} onChange={(e) => setProviderForm({ ...providerForm, experienceYears: e.target.value })} fullWidth />
                        <TextField label="Consultation fee" type="number" value={providerForm.consultationFee} onChange={(e) => setProviderForm({ ...providerForm, consultationFee: e.target.value })} fullWidth />
                        <TextField label="Subscription tier" value={providerForm.subscriptionTier} onChange={(e) => setProviderForm({ ...providerForm, subscriptionTier: e.target.value })} fullWidth />
                      </Stack>
                      <TextField label="Bio / Profile" multiline minRows={2} value={providerForm.bio} onChange={(e) => setProviderForm({ ...providerForm, bio: e.target.value })} fullWidth />
                      <CountryStateCitySelect
                        country={providerForm.country || ''}
                        state={providerForm.state || ''}
                        city={providerForm.city || ''}
                        onChange={(update) => setProviderForm((prev) => ({ ...prev, ...update }))}
                      />
                      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                        <TextField label="Phone" value={providerForm.phone} onChange={(e) => setProviderForm({ ...providerForm, phone: e.target.value })} fullWidth />
                        <TextField label="Email" value={providerForm.email} onChange={(e) => setProviderForm({ ...providerForm, email: e.target.value })} fullWidth />
                      </Stack>
                      <Stack direction="row" spacing={2} alignItems="center">
                        <Button variant="contained" sx={{ borderRadius: 2 }} onClick={saveProvider}>Save provider</Button>
                        <Button variant="text" onClick={() => setProviderForm(null)}>Cancel</Button>
                        <Typography variant="body2" color="text.secondary">Status: {providerForm.is_active ? 'Active' : 'Inactive'}</Typography>
                        <Button variant="outlined" size="small" sx={{ borderRadius: 2 }} onClick={() => setProviderForm({ ...providerForm, is_active: !providerForm.is_active })}>Toggle active</Button>
                      </Stack>
                    </Stack>
                  </Box>
                )}
              </>
            )}

            {/* Tab 1 â€” Reset Credentials */}
            {manageTab === 1 && (
              <Box>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Look up any user by their current email or phone number and update their login email and/or password.
                </Typography>
                {resetCredsStatus.message && (
                  <Alert severity={resetCredsStatus.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }} onClose={() => setResetCredsStatus({ type: '', message: '' })}>
                    {resetCredsStatus.message}
                  </Alert>
                )}
                <Box component="form" onSubmit={handleResetCredentials}>
                  <Stack spacing={2}>
                    <TextField
                      required
                      fullWidth
                      label="Find user by Email or Phone"
                      placeholder="e.g. user@example.com  or  +919876543210"
                      value={resetCreds.identifier}
                      onChange={(e) => setResetCreds((p) => ({ ...p, identifier: e.target.value }))}
                      InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }}
                    />
                    <Divider>New values (fill one or both)</Divider>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                      <TextField fullWidth label="New Email (optional)" type="email"
                        value={resetCreds.newEmail} onChange={(e) => setResetCreds((p) => ({ ...p, newEmail: e.target.value }))} />
                      <TextField fullWidth label="New Password (optional, min 6 chars)"
                        type={resetCredsShowPw ? 'text' : 'password'}
                        value={resetCreds.newPassword} onChange={(e) => setResetCreds((p) => ({ ...p, newPassword: e.target.value }))}
                        InputProps={{
                          endAdornment: (
                            <InputAdornment position="end">
                              <Button size="small" onClick={() => setResetCredsShowPw((s) => !s)} sx={{ minWidth: 0, fontSize: 11, textTransform: 'none' }}>
                                {resetCredsShowPw ? 'Hide' : 'Show'}
                              </Button>
                            </InputAdornment>
                          ),
                        }}
                      />
                    </Stack>
                    <Box>
                      <Button type="submit" variant="contained" color="warning" sx={{ borderRadius: 2 }}
                        disabled={resetCredsLoading || !resetCreds.identifier.trim()}>
                        {resetCredsLoading ? 'Updatingâ€¦' : 'Reset Credentials'}
                      </Button>
                    </Box>
                  </Stack>
                </Box>
              </Box>
            )}
          </AccordionDetails>
        </Accordion>

        {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
        {/* 5 Â· MANAGE NURSES                                               */}
        {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
        <Accordion disableGutters elevation={0} sx={{
          mb: 2, borderRadius: '12px !important', overflow: 'hidden',
          border: '1px solid #D1C4E9',
          '&:before': { display: 'none' },
          boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
        }}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{
            px: 3, py: 1.5,
            background: 'linear-gradient(135deg, #EDE7F6 0%, #D1C4E9 100%)',
            '& .MuiAccordionSummary-content': { alignItems: 'center', gap: 1.5, my: 0.5 },
          }}>
            <Avatar sx={{ width: 36, height: 36, bgcolor: '#6A1B9A' }}>
              <LocalHospitalRoundedIcon sx={{ fontSize: 20 }} />
            </Avatar>
            <Box>
              <Stack direction="row" alignItems="center" spacing={1}>
                <Typography fontWeight={700} color="#6A1B9A" fontSize={15}>Manage Nurses</Typography>
                <Chip label={nurses.length} size="small" sx={{ bgcolor: '#6A1B9A', color: 'white', height: 20, fontSize: 11 }} />
              </Stack>
              <Typography variant="caption" color="text.secondary">View and edit nurse profiles, licenses, availability</Typography>
            </Box>
          </AccordionSummary>
          <AccordionDetails sx={{ px: 3, py: 2, bgcolor: 'white' }}>
            {nurseStatus.message && (
              <Alert severity={nurseStatus.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>
                {nurseStatus.message}
              </Alert>
            )}
            <Table size="small">
              <TableHead>
                <TableRow sx={{ '& th': { fontWeight: 700, bgcolor: '#F8F9FA', fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5 } }}>
                  <TableCell>Name</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Reg. Number</TableCell>
                  <TableCell>Qualification</TableCell>
                  <TableCell>Specialization</TableCell>
                  <TableCell>License Verified</TableCell>
                  <TableCell>Active</TableCell>
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {nurses.map((n, idx) => (
                  <TableRow key={n.nurse_id} hover sx={{ bgcolor: idx % 2 === 0 ? 'white' : '#FAFAFA' }}>
                    <TableCell sx={{ fontWeight: 600 }}>{`${n.first_name || ''} ${n.last_name || ''}`.trim() || 'â€”'}</TableCell>
                    <TableCell>{n.email}</TableCell>
                    <TableCell>{n.registration_number || 'â€”'}</TableCell>
                    <TableCell>{n.qualification || 'â€”'}</TableCell>
                    <TableCell>{n.specialization || 'â€”'}</TableCell>
                    <TableCell>
                      <Chip size="small" label={n.license_verified ? 'Verified' : 'Pending'} color={n.license_verified ? 'success' : 'warning'} />
                    </TableCell>
                    <TableCell>{n.is_active ? 'Yes' : 'No'}</TableCell>
                    <TableCell align="right">
                      <Button size="small" variant="outlined" sx={{ borderRadius: 2 }} onClick={() => openNurseEdit(n)}>Edit</Button>
                    </TableCell>
                  </TableRow>
                ))}
                {nurses.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 3 }}>
                      <Typography variant="body2" color="text.secondary">No nurses registered yet.</Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>

            {nurseEditForm && (
              <Box sx={{ mt: 3 }}>
                <Divider sx={{ mb: 2 }} />
                <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                  Edit nurse â€” {nurseEditForm.firstName} {nurseEditForm.lastName} ({nurseEditForm.email})
                </Typography>
                <Stack spacing={2}>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField label="First Name" value={nurseEditForm.firstName} onChange={(e) => setNurseEditForm({ ...nurseEditForm, firstName: e.target.value })} fullWidth />
                    <TextField label="Last Name" value={nurseEditForm.lastName} onChange={(e) => setNurseEditForm({ ...nurseEditForm, lastName: e.target.value })} fullWidth />
                  </Stack>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField label="Email" type="email" value={nurseEditForm.email} onChange={(e) => setNurseEditForm({ ...nurseEditForm, email: e.target.value })} fullWidth />
                    <TextField label="Phone" value={nurseEditForm.phone} onChange={(e) => setNurseEditForm({ ...nurseEditForm, phone: e.target.value })} fullWidth />
                  </Stack>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField label="Registration Number" value={nurseEditForm.registrationNumber} onChange={(e) => setNurseEditForm({ ...nurseEditForm, registrationNumber: e.target.value })} fullWidth helperText="e.g. MH/2020/12345" />
                    <TextField label="Nursing Council" value={nurseEditForm.nursingCouncilRegistration} onChange={(e) => setNurseEditForm({ ...nurseEditForm, nursingCouncilRegistration: e.target.value })} fullWidth />
                  </Stack>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField label="Qualification" value={nurseEditForm.qualification} onChange={(e) => setNurseEditForm({ ...nurseEditForm, qualification: e.target.value })} fullWidth placeholder="B.Sc Nursing, GNM, ANM" />
                    <TextField label="Specialization" value={nurseEditForm.specialization} onChange={(e) => setNurseEditForm({ ...nurseEditForm, specialization: e.target.value })} fullWidth />
                  </Stack>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField label="License Number" value={nurseEditForm.licenseNumber} onChange={(e) => setNurseEditForm({ ...nurseEditForm, licenseNumber: e.target.value })} fullWidth />
                    <TextField label="License Issuing Authority" value={nurseEditForm.licenseIssuingAuthority} onChange={(e) => setNurseEditForm({ ...nurseEditForm, licenseIssuingAuthority: e.target.value })} fullWidth />
                  </Stack>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField label="License Valid From" type="date" value={nurseEditForm.licenseValidFrom} onChange={(e) => setNurseEditForm({ ...nurseEditForm, licenseValidFrom: e.target.value })} fullWidth InputLabelProps={{ shrink: true }} />
                    <TextField label="License Valid Until" type="date" value={nurseEditForm.licenseValidUntil} onChange={(e) => setNurseEditForm({ ...nurseEditForm, licenseValidUntil: e.target.value })} fullWidth InputLabelProps={{ shrink: true }} />
                    <TextField label="Years of Experience" type="number" value={nurseEditForm.experienceYears} onChange={(e) => setNurseEditForm({ ...nurseEditForm, experienceYears: e.target.value })} fullWidth inputProps={{ min: 0 }} />
                  </Stack>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField select label="Employment Type" value={nurseEditForm.employmentType} onChange={(e) => setNurseEditForm({ ...nurseEditForm, employmentType: e.target.value })} fullWidth>
                      {['FULL_TIME','PART_TIME','CONTRACT','VISITING','TRAINEE','VOLUNTEER'].map((v) => (
                        <MenuItem key={v} value={v}>{v.replace('_',' ')}</MenuItem>
                      ))}
                    </TextField>
                    <TextField select label="Preferred Shift" value={nurseEditForm.preferredShift} onChange={(e) => setNurseEditForm({ ...nurseEditForm, preferredShift: e.target.value })} fullWidth>
                      {['DAY','NIGHT','ROTATING','FLEXIBLE'].map((v) => (
                        <MenuItem key={v} value={v}>{v}</MenuItem>
                      ))}
                    </TextField>
                    <TextField label="Max Hours/Week" type="number" value={nurseEditForm.maxHoursPerWeek} onChange={(e) => setNurseEditForm({ ...nurseEditForm, maxHoursPerWeek: e.target.value })} fullWidth inputProps={{ min: 0, max: 80 }} />
                  </Stack>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField select label="Availability Status" value={nurseEditForm.availabilityStatus} onChange={(e) => setNurseEditForm({ ...nurseEditForm, availabilityStatus: e.target.value })} fullWidth>
                      {['AVAILABLE','ON_DUTY','ON_BREAK','OFF_DUTY','ON_LEAVE','UNAVAILABLE'].map((v) => (
                        <MenuItem key={v} value={v}>{v.replace(/_/g,' ')}</MenuItem>
                      ))}
                    </TextField>
                  </Stack>
                  <Stack direction="row" spacing={2} flexWrap="wrap">
                    <Button variant={nurseEditForm.licenseVerified ? 'contained' : 'outlined'} color={nurseEditForm.licenseVerified ? 'success' : 'inherit'}
                      onClick={() => setNurseEditForm({ ...nurseEditForm, licenseVerified: !nurseEditForm.licenseVerified })}>
                      License {nurseEditForm.licenseVerified ? 'Verified âœ“' : 'Unverified'}
                    </Button>
                    <Button variant={nurseEditForm.isVerified ? 'contained' : 'outlined'} color={nurseEditForm.isVerified ? 'success' : 'inherit'}
                      onClick={() => setNurseEditForm({ ...nurseEditForm, isVerified: !nurseEditForm.isVerified })}>
                      Profile {nurseEditForm.isVerified ? 'Verified âœ“' : 'Unverified'}
                    </Button>
                    <Button variant={nurseEditForm.isActive ? 'contained' : 'outlined'} color={nurseEditForm.isActive ? 'primary' : 'error'}
                      onClick={() => setNurseEditForm({ ...nurseEditForm, isActive: !nurseEditForm.isActive })}>
                      {nurseEditForm.isActive ? 'Active' : 'Inactive'}
                    </Button>
                  </Stack>
                  <Stack direction="row" spacing={2}>
                    <Button variant="contained" sx={{ borderRadius: 2 }} onClick={saveNurse}>Save Nurse</Button>
                    <Button variant="text" onClick={() => setNurseEditForm(null)}>Cancel</Button>
                  </Stack>
                </Stack>
              </Box>
            )}
          </AccordionDetails>
        </Accordion>

        {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
        {/* 6 Â· ALL REGISTERED USERS                                        */}
        {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
        <Accordion defaultExpanded disableGutters elevation={0} sx={{
          mb: 4, borderRadius: '12px !important', overflow: 'hidden',
          border: '1px solid #CFD8DC',
          '&:before': { display: 'none' },
          boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
        }}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{
            px: 3, py: 1.5,
            background: 'linear-gradient(135deg, #ECEFF1 0%, #CFD8DC 100%)',
            '& .MuiAccordionSummary-content': { alignItems: 'center', gap: 1.5, my: 0.5 },
          }}>
            <Avatar sx={{ width: 36, height: 36, bgcolor: '#455A64' }}>
              <PeopleRoundedIcon sx={{ fontSize: 20 }} />
            </Avatar>
            <Box>
              <Stack direction="row" alignItems="center" spacing={1}>
                <Typography fontWeight={700} color="#37474F" fontSize={15}>All Registered Users</Typography>
                <Chip label={allUsers.length} size="small" sx={{ bgcolor: '#455A64', color: 'white', height: 20, fontSize: 11 }} />
              </Stack>
              <Typography variant="caption" color="text.secondary">Full user directory with approve, edit and delete actions</Typography>
            </Box>
          </AccordionSummary>
          <AccordionDetails sx={{ px: 3, py: 2, bgcolor: 'white' }}>
            {/* Search + role filter */}
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }} alignItems="center">
              <TextField
                size="small"
                placeholder="Search by name, email or phone…"
                value={allUsersSearch}
                onChange={(e) => setAllUsersSearch(e.target.value)}
                InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }}
                sx={{ flexGrow: 1 }}
              />
              <TextField select size="small" label="Filter by role" value={allUsersRoleFilter}
                onChange={(e) => setAllUsersRoleFilter(e.target.value)} sx={{ minWidth: 160 }}>
                <MenuItem value="">All roles</MenuItem>
                {['patient','doctor','nurse','hospital','staff','lab','lab_admin','admin','virtualcare_admin','virtualhome_admin','pharmacy'].map((r) => (
                  <MenuItem key={r} value={r}>{r}</MenuItem>
                ))}
              </TextField>
              <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
                {allUsers.filter((u) => {
                  const q = allUsersSearch.toLowerCase();
                  return (!q || (u.email||'').toLowerCase().includes(q) || (`${u.first_name||''} ${u.last_name||''}`).toLowerCase().includes(q) || (u.phone||'').includes(q))
                    && (!allUsersRoleFilter || u.role === allUsersRoleFilter);
                }).length} of {allUsers.length} shown
              </Typography>
            </Stack>
            <Box sx={{ overflowX: 'auto', width: '100%' }}>
            <Table size="small" sx={{ minWidth: 820 }}>
              <TableHead>
                <TableRow sx={{ '& th': { fontWeight: 700, bgcolor: '#F8F9FA', fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.4, whiteSpace: 'nowrap', py: 1 } }}>
                  <TableCell sx={{ minWidth: 130 }}>Name</TableCell>
                  <TableCell sx={{ minWidth: 160 }}>Email</TableCell>
                  <TableCell sx={{ minWidth: 70 }}>Role</TableCell>
                  <TableCell sx={{ minWidth: 75 }}>Status</TableCell>
                  <TableCell sx={{ minWidth: 70 }}>Joined</TableCell>
                  <TableCell align="center" sx={{ minWidth: 190 }}>Actions</TableCell>
                  <TableCell align="center" sx={{ minWidth: 75, whiteSpace: 'nowrap' }}>QR Sent</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {allUsers.filter((u) => {
                  const q = allUsersSearch.toLowerCase();
                  return (!q || (u.email||'').toLowerCase().includes(q) || (`${u.first_name||''} ${u.last_name||''}`).toLowerCase().includes(q) || (u.phone||'').includes(q))
                    && (!allUsersRoleFilter || u.role === allUsersRoleFilter);
                }).map((u, idx) => (
                  <TableRow key={u.id} hover sx={{ bgcolor: idx % 2 === 0 ? 'white' : '#FAFAFA' }}>
                    <TableCell sx={{ fontWeight: 600 }}>{`${u.first_name || ''} ${u.last_name || ''}`.trim() || '\u2014'}</TableCell>
                    <TableCell>{u.email}</TableCell>
                    <TableCell>
                      <Chip label={u.role} size="small" sx={{ ...getRoleColor(u.role), fontWeight: 600, fontSize: 11 }} />
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={u.approval_status || 'approved'}
                        size="small"
                        color={
                          u.approval_status === 'pending' ? 'warning'
                          : u.approval_status === 'rejected' ? 'error'
                          : 'success'
                        }
                      />
                    </TableCell>
                    <TableCell>{u.created_at ? new Date(u.created_at).toLocaleDateString() : '\u2014'}</TableCell>
                    <TableCell align="center">
                      <Stack direction="row" spacing={0.25} justifyContent="center">
                        {u.role === 'doctor' && !doctorHasProvider(u) && (
                          <Tooltip title={syncingId === u.id ? 'Creating\u2026' : 'Create Provider'}>
                            <span>
                              <IconButton size="small" color="primary" disabled={syncingId === u.id} onClick={() => createProviderForDoctor(u)}>
                                <AddBoxIcon sx={{ fontSize: 18 }} />
                              </IconButton>
                            </span>
                          </Tooltip>
                        )}
                        {(u.approval_status === 'pending' || u.approval_status === 'rejected') && (
                          <Tooltip title="Approve">
                            <IconButton size="small" color="success" onClick={() => handleApprove(u.id)}>
                              <HowToRegIcon sx={{ fontSize: 18 }} />
                            </IconButton>
                          </Tooltip>
                        )}
                        {u.approval_status === 'pending' && (
                          <Tooltip title="Reject">
                            <IconButton size="small" color="warning" onClick={() => handleReject(u.id)}>
                              <PersonOffIcon sx={{ fontSize: 18 }} />
                            </IconButton>
                          </Tooltip>
                        )}
                        {(u.role === 'patient' || u.role === 'staff') && (
                          <Tooltip title="Edit">
                            <IconButton size="small" onClick={() => openPatientEdit(u)}>
                              <EditIcon sx={{ fontSize: 18 }} />
                            </IconButton>
                          </Tooltip>
                        )}
                        <Tooltip title="Reset Password / Email">
                          <IconButton size="small" color="warning" onClick={() => { setResetPwTarget(u); setResetPwForm({ newEmail: '', newPassword: '' }); setResetPwStatus({ type: '', message: '' }); setResetPwShowPw(false); }}>
                            <LockResetIcon sx={{ fontSize: 18 }} />
                          </IconButton>
                        </Tooltip>
                        {u.role !== 'admin' && (
                          <Tooltip title="Delete User">
                            <IconButton size="small" color="error" onClick={() => handleDeleteUser(u)}>
                              <DeleteIcon sx={{ fontSize: 18 }} />
                            </IconButton>
                          </Tooltip>
                        )}
                        <Tooltip title="Registration Card">
                          <IconButton size="small" color="primary" onClick={() => setCardUser(u)}>
                            <CreditCardIcon sx={{ fontSize: 18 }} />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                    <TableCell align="center" sx={{ whiteSpace: 'nowrap' }}>
                      <Stack direction="row" alignItems="center" justifyContent="center" spacing={0.5}>
                        {(u.qr_card_sent_count > 0) && (
                          <Tooltip title={`Last sent: ${u.qr_card_last_sent ? new Date(u.qr_card_last_sent).toLocaleString() : 'unknown'}`}>
                            <Stack direction="row" alignItems="center" spacing={0.25}>
                              <CheckCircleIcon sx={{ fontSize: 15, color: '#43a047' }} />
                              <Typography variant="caption" sx={{ color: '#43a047', fontWeight: 700 }}>
                                {u.qr_card_sent_count}\u00d7
                              </Typography>
                            </Stack>
                          </Tooltip>
                        )}
                        <Tooltip title={qrSending[u.id] === 'sent' ? 'Sent!' : qrSending[u.id] === 'error' ? 'Failed' : 'Send QR card to email'}>
                          <span>
                            <IconButton
                              size="small"
                              color={qrSending[u.id] === 'error' ? 'error' : qrSending[u.id] === 'sent' ? 'success' : 'secondary'}
                              disabled={qrSending[u.id] === 'sending' || !u.email}
                              onClick={() => handleSendQrCard(u)}
                            >
                              {qrSending[u.id] === 'sending'
                                ? <QrCodeIcon sx={{ fontSize: 14, animation: 'spin 1s linear infinite' }} />
                                : <SendIcon sx={{ fontSize: 14 }} />
                              }
                            </IconButton>
                          </span>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
                {allUsers.filter((u) => {
                  const q = allUsersSearch.toLowerCase();
                  return (!q || (u.email||'').toLowerCase().includes(q) || (`${u.first_name||''} ${u.last_name||''}`).toLowerCase().includes(q) || (u.phone||'').includes(q))
                    && (!allUsersRoleFilter || u.role === allUsersRoleFilter);
                }).length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 3 }}>
                      <Typography variant="body2" color="text.secondary">
                        {allUsers.length === 0 ? 'No users found.' : 'No users match your search.'}
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            </Box>

            {patientEditForm && (
              <Box sx={{ mt: 3 }}>
                <Divider sx={{ mb: 2 }} />
                <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                  Edit User â€” {patientEditForm.firstName} {patientEditForm.lastName} ({patientEditForm.email})
                </Typography>
                {patientStatus.message && (
                  <Alert severity={patientStatus.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }}>
                    {patientStatus.message}
                  </Alert>
                )}
                <Stack spacing={2}>
                  <TextField
                    label="Email Address"
                    type="email"
                    value={patientEditForm.email}
                    onChange={(e) => setPatientEditForm({ ...patientEditForm, email: e.target.value })}
                    fullWidth
                  />
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField label="First Name" value={patientEditForm.firstName} onChange={(e) => setPatientEditForm({ ...patientEditForm, firstName: e.target.value })} fullWidth />
                    <TextField label="Last Name" value={patientEditForm.lastName} onChange={(e) => setPatientEditForm({ ...patientEditForm, lastName: e.target.value })} fullWidth />
                  </Stack>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField label="Phone" value={patientEditForm.phone} onChange={(e) => setPatientEditForm({ ...patientEditForm, phone: e.target.value })} fullWidth />
                    <TextField label="Date of Birth" type="date" value={patientEditForm.dateOfBirth}
                      onChange={(e) => setPatientEditForm({ ...patientEditForm, dateOfBirth: e.target.value })} fullWidth InputLabelProps={{ shrink: true }} />
                  </Stack>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField
                      select
                      label="Gender"
                      value={patientEditForm.gender}
                      onChange={(e) => setPatientEditForm({ ...patientEditForm, gender: e.target.value })}
                      fullWidth
                    >
                      {['Male','Female','Other','Prefer not to say'].map((g) => (
                        <MenuItem key={g} value={g}>{g}</MenuItem>
                      ))}
                    </TextField>
                    <TextField
                      select
                      label="Blood Group"
                      value={patientEditForm.bloodGroup}
                      onChange={(e) => setPatientEditForm({ ...patientEditForm, bloodGroup: e.target.value })}
                      fullWidth
                    >
                      {['A+','A-','B+','B-','AB+','AB-','O+','O-'].map((b) => (
                        <MenuItem key={b} value={b}>{b}</MenuItem>
                      ))}
                    </TextField>
                    <TextField
                      label="ABHA Number"
                      value={patientEditForm.abhaNumber}
                      onChange={(e) => setPatientEditForm({ ...patientEditForm, abhaNumber: e.target.value })}
                      fullWidth
                      helperText="14-digit ABHA / Health ID"
                    />
                  </Stack>
                  <TextField
                    label="Address"
                    value={patientEditForm.address}
                    onChange={(e) => setPatientEditForm({ ...patientEditForm, address: e.target.value })}
                    fullWidth
                    multiline
                    rows={2}
                  />
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField label="City" value={patientEditForm.city} onChange={(e) => setPatientEditForm({ ...patientEditForm, city: e.target.value })} fullWidth />
                    <TextField label="State" value={patientEditForm.state} onChange={(e) => setPatientEditForm({ ...patientEditForm, state: e.target.value })} fullWidth />
                    <TextField label="Country" value={patientEditForm.country} onChange={(e) => setPatientEditForm({ ...patientEditForm, country: e.target.value })} fullWidth />
                  </Stack>
                  <Stack direction="row" spacing={2}>
                    <Button
                      variant={patientEditForm.isActive ? 'contained' : 'outlined'}
                      color={patientEditForm.isActive ? 'primary' : 'error'}
                      onClick={() => setPatientEditForm({ ...patientEditForm, isActive: !patientEditForm.isActive })}
                    >
                      {patientEditForm.isActive ? 'Active' : 'Inactive'}
                    </Button>
                  </Stack>
                  <Stack direction="row" spacing={2}>
                    <Button variant="contained" sx={{ borderRadius: 2 }} onClick={savePatient}>Save Changes</Button>
                    <Button variant="text" onClick={() => { setPatientEditForm(null); setPatientStatus({ type: '', message: '' }); }}>Cancel</Button>
                  </Stack>
                </Stack>
              </Box>
            )}
          </AccordionDetails>
        </Accordion>

      </Container>
      <IdCardModal
        open={!!cardUser}
        onClose={() => setCardUser(null)}
        userId={cardUser?.id}
      />

      {/* ── Quick Reset Password Dialog ── */}
      <Dialog open={!!resetPwTarget} onClose={() => { setResetPwTarget(null); setResetPwStatus({ type: '', message: '' }); }} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>
          Reset Credentials
          {resetPwTarget && (
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 400, mt: 0.5 }}>
              {`${resetPwTarget.first_name || ''} ${resetPwTarget.last_name || ''}`.trim() || resetPwTarget.email}
              {' — '}<Chip label={resetPwTarget.role} size="small" sx={{ ...getRoleColor(resetPwTarget.role), fontWeight: 600, fontSize: 11, verticalAlign: 'middle' }} />
            </Typography>
          )}
        </DialogTitle>
        <DialogContent>
          {resetPwStatus.message && (
            <Alert severity={resetPwStatus.type === 'error' ? 'error' : 'success'} sx={{ mb: 2 }} onClose={() => setResetPwStatus({ type: '', message: '' })}>
              {resetPwStatus.message}
            </Alert>
          )}
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              fullWidth
              label="New Email (optional)"
              type="email"
              value={resetPwForm.newEmail}
              onChange={(e) => setResetPwForm((p) => ({ ...p, newEmail: e.target.value }))}
              helperText={resetPwTarget ? `Current: ${resetPwTarget.email}` : ''}
            />
            <TextField
              fullWidth
              label="New Password (optional, min 6 chars)"
              type={resetPwShowPw ? 'text' : 'password'}
              value={resetPwForm.newPassword}
              onChange={(e) => setResetPwForm((p) => ({ ...p, newPassword: e.target.value }))}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <Button size="small" onClick={() => setResetPwShowPw((s) => !s)} sx={{ minWidth: 0, fontSize: 11, textTransform: 'none' }}>
                      {resetPwShowPw ? 'Hide' : 'Show'}
                    </Button>
                  </InputAdornment>
                ),
              }}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => { setResetPwTarget(null); setResetPwStatus({ type: '', message: '' }); }}>Cancel</Button>
          <Button
            variant="contained"
            color="warning"
            disabled={resetPwLoading || (!resetPwForm.newEmail.trim() && !resetPwForm.newPassword)}
            onClick={handleResetPwDirect}
          >
            {resetPwLoading ? 'Saving…' : 'Save Changes'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AdminUsers;
