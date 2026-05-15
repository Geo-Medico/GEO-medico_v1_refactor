import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  TextInput, ActivityIndicator, Alert, KeyboardAvoidingView,
  Platform, Pressable, Linking, Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from 'react-i18next';
import api from '../../api/client';

// ─── constants ────────────────────────────────────────────────────────────────
const RED    = '#C62828';
const RED_LT = '#FFEBEE';
const GREEN  = '#2E7D32';

const STEPS = ['Patient Info', 'Find Provider', 'Book Appt', 'Ambulance', 'Tracking'];

const EMERGENCY_TYPES = [
  { value: 'CARDIAC',     label: '❤️  Heart Attack' },
  { value: 'STROKE',      label: '🧠  Stroke' },
  { value: 'TRAUMA',      label: '🤕  Accident / Trauma' },
  { value: 'RESPIRATORY', label: '🫁  Breathing Issue' },
  { value: 'OBSTETRIC',   label: '🤰  Pregnancy' },
  { value: 'PEDIATRIC',   label: '👶  Child Emergency' },
  { value: 'DIABETIC',    label: '💉  Diabetic Crisis' },
  { value: 'BURN',        label: '🔥  Burns' },
  { value: 'FRACTURE',    label: '🦴  Fracture' },
  { value: 'POISONING',   label: '☠️  Poisoning' },
  { value: 'GENERAL',     label: '🚨  Other Emergency' },
];

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

const SEVERITY = [
  { value: 'P1_CRITICAL', label: 'Critical', sub: 'Life threatening', color: '#C62828' },
  { value: 'P2_HIGH',     label: 'High',     sub: 'Urgent care',      color: '#E65100' },
  { value: 'P3_MEDIUM',   label: 'Medium',   sub: 'Needs attention',  color: '#F9A825' },
  { value: 'P4_LOW',      label: 'Low',      sub: 'Non-urgent',       color: '#2E7D32' },
];

const PROVIDER_TYPES = [
  { key: 'hospital', label: 'Hospital',  icon: 'medkit'          as const },
  { key: 'doctor',   label: 'Doctor',    icon: 'person'          as const },
  { key: 'lab',      label: 'Lab',       icon: 'flask'           as const },
  { key: 'pharmacy', label: 'Pharmacy',  icon: 'medical'         as const },
];

const RELATION_OPTIONS = ['self', 'family', 'bystander', 'caregiver'];

// ─── helpers ──────────────────────────────────────────────────────────────────
interface PatientInfo {
  name: string; phone: string; age: string; bloodGroup: string;
  allergies: string; emergencyType: string; severity: string;
  chiefComplaint: string; lat: number; lng: number; address: string;
  requestedByRelation: string; requestedBy: string; requestedByPhone: string;
}

interface Provider {
  id: number | string; name: string; address: string; phone: string;
  type: string; lat?: number | null; lng?: number | null; specialty: string; city: string;
}

// ─── component ────────────────────────────────────────────────────────────────
export default function EmergencyScreen() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const navigation = useNavigation();

  const [step, setStep] = useState(0);
  const [locating, setLocating] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [searchingProviders, setSearchingProviders] = useState(false);
  const [bookingAppt, setBookingAppt] = useState(false);
  const [bookingAmbu, setBookingAmbu] = useState(false);

  const [info, setInfo] = useState<PatientInfo>({
    name: (user as any)?.name || (user as any)?.firstName || '',
    phone: (user as any)?.phone || '',
    age: '', bloodGroup: '', allergies: '',
    emergencyType: 'GENERAL', severity: 'P1_CRITICAL',
    chiefComplaint: '', lat: 0, lng: 0, address: '',
    requestedByRelation: 'self', requestedBy: '', requestedByPhone: '',
  });
  const set = (k: keyof PatientInfo, v: string | number) =>
    setInfo(p => ({ ...p, [k]: v }));

  const [providerType, setProviderType] = useState('hospital');
  const [searchQuery, setSearchQuery] = useState('');
  const [providers, setProviders] = useState<Provider[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<Provider | null>(null);

  const [apptSlot, setApptSlot] = useState('');
  const [apptNote, setApptNote] = useState('');
  const [appointment, setAppointment] = useState<any>(null);

  const [ambulanceRequest, setAmbulanceRequest] = useState<any>(null);

  // ── Geocode address text → lat/lng via Nominatim ───────────────────────
  const geocodeAddress = async () => {
    const q = info.address.trim();
    if (!q) return;
    setGeocoding(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`
      );
      const data = await res.json();
      if (data[0]) {
        const lat = parseFloat(data[0].lat);
        const lng = parseFloat(data[0].lon);
        set('lat', lat);
        set('lng', lng);
        const addr = data[0].address || {};
        const city = addr.city || addr.town || addr.village || addr.state_district || '';
        if (city) setSearchQuery(city);
      } else {
        Alert.alert('Location not found', 'Try a more specific address or city name.');
      }
    } catch {
      Alert.alert('Error', 'Could not geocode address. Check your connection.');
    } finally {
      setGeocoding(false);
    }
  };

  // ── Search providers ───────────────────────────────────────────────────
  const searchProviders = useCallback(async () => {
    setSearchingProviders(true);
    setProviders([]);
    try {
      const res = await api.get('/providers', {
        params: { type: providerType, city: searchQuery || undefined, limit: 30 },
      });
      const list: any[] = res.data?.providers || res.data?.data || [];
      setProviders(list.map(p => ({
        id: p._id || p.id,
        name: p.name || `${p.firstName || ''} ${p.lastName || ''}`.trim() || 'Unknown',
        address: [p.address, p.city, p.state].filter(Boolean).join(', '),
        phone: p.phone || p.mobile || '',
        type: providerType,
        lat: p.latitude || null,
        lng: p.longitude || null,
        specialty: p.specialization || '',
        city: p.city || '',
      })));
    } catch {
      setProviders([]);
    } finally {
      setSearchingProviders(false);
    }
  }, [providerType, searchQuery]);

  useEffect(() => {
    if (step === 1) searchProviders();
  }, [step, providerType]);

  // ── Book appointment ───────────────────────────────────────────────────
  const bookAppointment = async () => {
    if (!selectedProvider) return;
    setBookingAppt(true);
    try {
      const payload = {
        patientId: Number((user as any)?.id),
        providerId: Number(selectedProvider.id),
        appointmentDate: apptSlot || new Date().toISOString(),
        type: 'emergency',
        reason: info.chiefComplaint || 'Emergency',
        notes: [apptNote, `Patient: ${info.name}`, `Phone: ${info.phone}`].filter(Boolean).join(' | '),
        appointmentSource: 'emergency',
      };
      const res = await api.post('/appointments', payload);
      setAppointment(res.data?.appointment || res.data?.data || payload);
    } catch {
      // allow continuing even if appointment API fails
      setAppointment({ providerName: selectedProvider.name, providerAddress: selectedProvider.address });
    } finally {
      setBookingAppt(false);
      setStep(3);
    }
  };

  // ── Book ambulance ─────────────────────────────────────────────────────
  const bookAmbulance = async () => {
    if (!info.lat) {
      Alert.alert('Location needed', 'Please enter and geocode your pickup address first.');
      return;
    }
    setBookingAmbu(true);
    try {
      const payload = {
        patientId: (user as any)?.id ? String((user as any).id) : undefined,
        patientName: info.name,
        patientPhone: info.phone,
        patientAge: info.age ? parseInt(info.age) : undefined,
        patientBloodGroup: info.bloodGroup || undefined,
        patientAllergies: info.allergies || undefined,
        emergencyType: info.emergencyType,
        severity: info.severity,
        chiefComplaint: info.chiefComplaint || 'Emergency',
        pickupLatitude: info.lat,
        pickupLongitude: info.lng,
        pickupAddress: info.address,
        preferredHospitalId: selectedProvider?.type === 'hospital' ? String(selectedProvider.id) : undefined,
        preferredHospitalName: selectedProvider?.name,
        destinationAddress: selectedProvider?.address,
        destinationLatitude: selectedProvider?.lat ?? undefined,
        destinationLongitude: selectedProvider?.lng ?? undefined,
        requestedBy: info.requestedByRelation === 'self' ? info.name : info.requestedBy,
        requestedByPhone: info.requestedByRelation === 'self' ? info.phone : info.requestedByPhone,
        requestedByRelation: info.requestedByRelation,
        appointmentRef: appointment?.id || appointment?.appointmentId || undefined,
      };
      const res = await fetch('https://geomedico.com/ambulance/api/v1/emergency', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || 'Ambulance booking failed');
      setAmbulanceRequest(data.data);
      setStep(4);
    } catch (e: any) {
      Alert.alert('Ambulance Error', e.message || 'Could not dispatch ambulance. Please try again.');
    } finally {
      setBookingAmbu(false);
    }
  };

  const sev = SEVERITY.find(s => s.value === info.severity);

  // ── Stepper bar ────────────────────────────────────────────────────────
  const StepBar = () => (
    <View style={s.stepRow}>
      {STEPS.map((label, i) => (
        <React.Fragment key={label}>
          <View style={s.stepItem}>
            <View style={[s.stepCircle, i < step && s.stepDone, i === step && s.stepActive]}>
              {i < step
                ? <Ionicons name="checkmark" size={11} color="#fff" />
                : <Text style={[s.stepNum, i === step && { color: '#fff' }]}>{i + 1}</Text>}
            </View>
            <Text style={[s.stepLbl, i === step && { color: RED, fontWeight: '700' }]} numberOfLines={1}>{label}</Text>
          </View>
          {i < STEPS.length - 1 && (
            <View style={[s.stepLine, i < step && { backgroundColor: RED }]} />
          )}
        </React.Fragment>
      ))}
    </View>
  );

  // ── Step 0: Patient Info ───────────────────────────────────────────────
  const Step0 = () => (
    <View style={s.card}>
      <Text style={s.cardTitle}>Patient & Emergency Details</Text>

      <Row2
        left={<Field label="Patient Name *" value={info.name} onChangeText={v => set('name', v)} />}
        right={<Field label="Patient Phone *" value={info.phone} onChangeText={v => set('phone', v)} keyboardType="phone-pad" />}
      />
      <Row2
        left={<Field label="Age" value={info.age} onChangeText={v => set('age', v)} keyboardType="numeric" />}
        right={
          <PickerField
            label="Blood Group"
            value={info.bloodGroup}
            options={['', ...BLOOD_GROUPS]}
            onSelect={v => set('bloodGroup', v)}
          />
        }
      />
      <Field label="Known Allergies" value={info.allergies} onChangeText={v => set('allergies', v)} placeholder="penicillin, aspirin…" />

      <Divider label="Emergency Details" />

      <Row2
        left={
          <PickerField
            label="Emergency Type"
            value={info.emergencyType}
            options={EMERGENCY_TYPES.map(t => t.value)}
            labels={EMERGENCY_TYPES.map(t => t.label)}
            onSelect={v => set('emergencyType', v)}
          />
        }
        right={<Field label="Chief Complaint *" value={info.chiefComplaint} onChangeText={v => set('chiefComplaint', v)} placeholder="chest pain 30 min…" />}
      />

      {/* Severity */}
      <Text style={s.fieldLabel}>Severity</Text>
      <View style={s.severityRow}>
        {SEVERITY.map(sv => (
          <Pressable key={sv.value} style={s.severityItem} onPress={() => set('severity', sv.value)}>
            <View style={[s.radioOuter, { borderColor: sv.color }]}>
              {info.severity === sv.value && <View style={[s.radioInner, { backgroundColor: sv.color }]} />}
            </View>
            <Text style={[s.severityLabel, { color: sv.color }]} numberOfLines={1}>{sv.label}</Text>
            <Text style={[s.severitySub, { color: sv.color }]} numberOfLines={1}>{sv.sub}</Text>
          </Pressable>
        ))}
      </View>

      {/* Location */}
      <Text style={s.fieldLabel}>Pickup Address / City</Text>
      <View style={s.locationRow}>
        <TextInput
          style={[s.input, { flex: 1 }]}
          value={info.address}
          onChangeText={v => set('address', v)}
          placeholder="Enter city or full address…"
          returnKeyType="search"
          onSubmitEditing={geocodeAddress}
        />
        <TouchableOpacity style={s.locateBtn} onPress={geocodeAddress} disabled={geocoding}>
          {geocoding
            ? <ActivityIndicator size="small" color="#fff" />
            : <Ionicons name="search" size={16} color="#fff" />}
        </TouchableOpacity>
      </View>
      {info.lat !== 0 && (
        <Text style={s.coordText}>📍 {info.lat.toFixed(4)}, {info.lng.toFixed(4)}</Text>
      )}

      {/* Calling on behalf */}
      <Text style={s.fieldLabel}>Calling on behalf of</Text>
      <View style={s.relRow}>
        {RELATION_OPTIONS.map(r => (
          <Pressable key={r} style={s.relItem} onPress={() => set('requestedByRelation', r)}>
            <View style={[s.radioOuter, { borderColor: RED }]}>
              {info.requestedByRelation === r && <View style={[s.radioInner, { backgroundColor: RED }]} />}
            </View>
            <Text style={s.relLabel}>{r.charAt(0).toUpperCase() + r.slice(1)}</Text>
          </Pressable>
        ))}
      </View>

      {info.requestedByRelation !== 'self' && (
        <Row2
          left={<Field label="Caller Name" value={info.requestedBy} onChangeText={v => set('requestedBy', v)} />}
          right={<Field label="Caller Phone" value={info.requestedByPhone} onChangeText={v => set('requestedByPhone', v)} keyboardType="phone-pad" />}
        />
      )}

      <TouchableOpacity
        style={[s.primaryBtn, (!info.name || !info.phone || !info.chiefComplaint) && s.btnDisabled]}
        disabled={!info.name || !info.phone || !info.chiefComplaint}
        onPress={() => setStep(1)}
      >
        <Text style={s.primaryBtnTxt}>FIND NEARBY PROVIDERS →</Text>
      </TouchableOpacity>
    </View>
  );

  // ── Step 1: Find Provider ──────────────────────────────────────────────
  const Step1 = () => (
    <View style={s.card}>
      <Text style={s.cardTitle}>Search Nearby Provider</Text>

      {/* Provider type pills */}
      <View style={s.provTypeRow}>
        {PROVIDER_TYPES.map(pt => (
          <Pressable
            key={pt.key}
            style={[s.provTypePill, providerType === pt.key && s.provTypePillActive]}
            onPress={() => setProviderType(pt.key)}
          >
            <Ionicons name={pt.icon as any} size={14} color={providerType === pt.key ? '#fff' : RED} />
            <Text style={[s.provTypeTxt, providerType === pt.key && { color: '#fff' }]}>{pt.label}</Text>
          </Pressable>
        ))}
      </View>

      {/* Search bar */}
      <View style={s.locationRow}>
        <TextInput
          style={[s.input, { flex: 1 }]}
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search by name or city…"
          returnKeyType="search"
          onSubmitEditing={searchProviders}
        />
        <TouchableOpacity style={s.locateBtn} onPress={searchProviders} disabled={searchingProviders}>
          {searchingProviders
            ? <ActivityIndicator size="small" color="#fff" />
            : <Ionicons name="search" size={16} color="#fff" />}
        </TouchableOpacity>
      </View>

      {searchingProviders && <ActivityIndicator color={RED} style={{ marginVertical: 8 }} />}

      {/* Provider list */}
      <View style={s.providerList}>
        {providers.length === 0 && !searchingProviders && (
          <View style={s.emptyBox}>
            <Ionicons name="search-outline" size={28} color="#bbb" />
            <Text style={s.emptyTxt}>
              {searchQuery ? `No results for "${searchQuery}"` : 'Select a type and tap Search'}
            </Text>
          </View>
        )}
        {providers.map((p, i) => (
          <Pressable
            key={p.id ?? i}
            style={[s.providerRow, selectedProvider?.id === p.id && s.providerRowActive]}
            onPress={() => setSelectedProvider(p)}
          >
            <View style={s.providerAvatar}>
              <Text style={s.providerAvatarTxt}>{(p.name || '?')[0].toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.providerName} numberOfLines={1}>{p.name}</Text>
              {(p.specialty || p.city) ? (
                <Text style={s.providerSub} numberOfLines={1}>{[p.specialty, p.city].filter(Boolean).join(' · ')}</Text>
              ) : p.address ? (
                <Text style={s.providerSub} numberOfLines={1}>{p.address}</Text>
              ) : null}
            </View>
            {selectedProvider?.id === p.id && <Ionicons name="checkmark-circle" size={20} color={RED} />}
          </Pressable>
        ))}
      </View>

      <NavRow
        onBack={() => setStep(0)}
        onNext={() => setStep(2)}
        nextLabel="Book Appointment →"
        nextDisabled={!selectedProvider}
      />
    </View>
  );

  // ── Step 2: Book Appointment ───────────────────────────────────────────
  const Step2 = () => (
    <View style={s.card}>
      <Text style={s.cardTitle}>Emergency Appointment</Text>

      {selectedProvider && (
        <View style={s.summaryCard}>
          <View style={s.providerAvatar}><Text style={s.providerAvatarTxt}>{selectedProvider.name[0]}</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={s.providerName}>{selectedProvider.name}</Text>
            <Text style={s.providerSub} numberOfLines={2}>{selectedProvider.address}</Text>
          </View>
        </View>
      )}

      <View style={s.alertBox}>
        <Ionicons name="warning" size={14} color={RED} />
        <Text style={[s.alertTxt, { color: RED }]}>
          {'  '}Emergency: {info.chiefComplaint} — {sev?.label}
        </Text>
      </View>

      <Text style={s.fieldLabel}>Preferred Time Slot (optional)</Text>
      <TextInput
        style={s.input}
        value={apptSlot}
        onChangeText={setApptSlot}
        placeholder="e.g. 2026-05-15 14:00  (leave blank = immediate)"
      />

      <Text style={s.fieldLabel}>Notes for Doctor</Text>
      <TextInput
        style={[s.input, { height: 72, textAlignVertical: 'top' }]}
        value={apptNote}
        onChangeText={setApptNote}
        placeholder="Patient condition, medications, previous treatment…"
        multiline
      />

      <NavRow
        onBack={() => setStep(1)}
        onNext={bookAppointment}
        nextLabel={bookingAppt ? 'Booking…' : 'Confirm & Book Ambulance →'}
        nextDisabled={bookingAppt}
        nextLoading={bookingAppt}
      />
    </View>
  );

  // ── Step 3: Book Ambulance ─────────────────────────────────────────────
  const Step3 = () => (
    <View style={s.card}>
      <Text style={s.cardTitle}>Book Ambulance</Text>

      {appointment && (
        <View style={[s.alertBox, { backgroundColor: '#E8F5E9', borderColor: '#A5D6A7' }]}>
          <Ionicons name="checkmark-circle" size={14} color={GREEN} />
          <Text style={[s.alertTxt, { color: GREEN }]}>
            {'  '}Appointment confirmed at {appointment.providerName || selectedProvider?.name}
          </Text>
        </View>
      )}

      <Text style={s.fieldLabel}>Pickup (Source)</Text>
      <View style={[s.input, s.readonlyInput]}>
        <Text style={s.readonlyTxt} numberOfLines={2}>🟢  {info.address || 'Not set'}</Text>
      </View>

      <Text style={s.fieldLabel}>Destination</Text>
      <View style={[s.input, s.readonlyInput]}>
        <Text style={s.readonlyTxt} numberOfLines={2}>🔴  {selectedProvider?.address || 'Appointment destination'}</Text>
      </View>

      {/* Summary card */}
      <View style={[s.summaryCard, { flexDirection: 'column', gap: 4 }]}>
        <Text style={[s.providerName, { color: RED }]}>BOOKING SUMMARY</Text>
        <Text style={s.summaryLine}><Text style={s.summaryKey}>Patient: </Text>{info.name}{info.age ? `, ${info.age} yrs` : ''}{info.bloodGroup ? `, ${info.bloodGroup}` : ''}</Text>
        <Text style={s.summaryLine}><Text style={s.summaryKey}>Emergency: </Text>{EMERGENCY_TYPES.find(e => e.value === info.emergencyType)?.label}</Text>
        <Text style={[s.summaryLine, { color: sev?.color }]}><Text style={[s.summaryKey, { color: sev?.color }]}>Severity: </Text>{sev?.label} — {sev?.sub}</Text>
        <Text style={s.summaryLine}><Text style={s.summaryKey}>Hospital: </Text>{selectedProvider?.name}</Text>
      </View>

      {!info.lat && (
        <View style={[s.alertBox, { backgroundColor: '#FFF3E0', borderColor: '#FFE0B2' }]}>
          <Ionicons name="warning" size={14} color="#E65100" />
          <Text style={[s.alertTxt, { color: '#E65100' }]}>{'  '}Location not set — go back to Step 1 and geocode your address.</Text>
        </View>
      )}

      <NavRow
        onBack={() => setStep(2)}
        onNext={bookAmbulance}
        nextLabel={bookingAmbu ? 'Dispatching…' : '🚑 Dispatch Ambulance'}
        nextDisabled={bookingAmbu}
        nextLoading={bookingAmbu}
      />
    </View>
  );

  // ── Step 4: Tracking / Success ─────────────────────────────────────────
  const Step4 = () => {
    const trackingUrl = ambulanceRequest?.requestId
      ? `https://geomedico.com/ambulance/track/${ambulanceRequest.requestId}`
      : null;
    return (
      <View style={[s.card, { alignItems: 'center' }]}>
        <Ionicons name="checkmark-circle" size={64} color={GREEN} style={{ marginBottom: 8 }} />
        <Text style={s.successTitle}>Ambulance Dispatched!</Text>
        <Text style={s.successSub}>Help is on the way. Track your ambulance in real time.</Text>

        <View style={[s.summaryCard, { flexDirection: 'column', gap: 4, width: '100%' }]}>
          {ambulanceRequest?.requestId && (
            <Text style={s.summaryLine}><Text style={s.summaryKey}>Request ID: </Text>{ambulanceRequest.requestId}</Text>
          )}
          <Text style={s.summaryLine}><Text style={s.summaryKey}>Patient: </Text>{ambulanceRequest?.patientName || info.name}</Text>
          <Text style={s.summaryLine}><Text style={s.summaryKey}>Destination: </Text>{selectedProvider?.name}</Text>
          <Text style={s.summaryLine}><Text style={s.summaryKey}>Status: </Text>Finding Ambulance…</Text>
        </View>

        {trackingUrl && (
          <>
            <TouchableOpacity style={s.trackBtn} onPress={() => Linking.openURL(trackingUrl)}>
              <Ionicons name="navigate" size={16} color="#fff" />
              <Text style={s.trackBtnTxt}>Open Live Tracking</Text>
            </TouchableOpacity>
            <Text style={s.trackLink} numberOfLines={2}>{trackingUrl}</Text>
          </>
        )}

        {info.phone && (
          <TouchableOpacity style={s.callBtn} onPress={() => Linking.openURL(`tel:${info.phone}`)}>
            <Ionicons name="call" size={16} color={RED} />
            <Text style={[s.trackBtnTxt, { color: RED }]}>  Call Patient: {info.phone}</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity style={s.doneBtn} onPress={() => navigation.goBack()}>
          <Text style={s.doneBtnTxt}>← Back to Home</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => step > 0 ? setStep(step - 1) : navigation.goBack()} style={s.backBtn}>
          <Ionicons name="arrow-back" size={20} color="#fff" />
        </TouchableOpacity>
        <View style={s.headerTitleWrap}>
          <Ionicons name="car-sport" size={18} color="#fff" />
          <View style={{ marginLeft: 8 }}>
            <Text style={s.headerTitle}>{t('emergency.title')}</Text>
            <Text style={s.headerSub}>Book provider + ambulance in one flow</Text>
          </View>
        </View>
        <Image
          source={require('../../../assets/logo.png')}
          style={{ width: 80, height: 32, borderRadius: 0, marginLeft: 'auto' }}
          resizeMode="contain"
        />
      </View>

      <ScrollView style={s.root} contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <StepBar />
        {step === 0 && <Step0 />}
        {step === 1 && <Step1 />}
        {step === 2 && <Step2 />}
        {step === 3 && <Step3 />}
        {step === 4 && <Step4 />}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ─── small helpers ────────────────────────────────────────────────────────────

function Field({ label, value, onChangeText, placeholder, keyboardType, multiline }: {
  label: string; value: string; onChangeText: (v: string) => void;
  placeholder?: string; keyboardType?: any; multiline?: boolean;
}) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={s.fieldLabel}>{label}</Text>
      <TextInput
        style={[s.input, multiline && { height: 72, textAlignVertical: 'top' }]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder || label.replace(' *', '')}
        keyboardType={keyboardType}
        multiline={multiline}
      />
    </View>
  );
}

function PickerField({ label, value, options, labels, onSelect }: {
  label: string; value: string; options: string[]; labels?: string[]; onSelect: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const display = labels ? (labels[options.indexOf(value)] ?? value) : value;
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={s.fieldLabel}>{label}</Text>
      <Pressable style={[s.input, s.pickerRow]} onPress={() => setOpen(o => !o)}>
        <Text style={{ flex: 1, color: value ? '#111' : '#aaa', fontSize: 13 }} numberOfLines={1}>
          {display || `Select ${label}`}
        </Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={14} color="#666" />
      </Pressable>
      {open && (
        <View style={s.dropdown}>
          <ScrollView style={{ maxHeight: 200 }} nestedScrollEnabled>
            {options.map((opt, i) => (
              <Pressable key={opt} style={s.dropdownItem} onPress={() => { onSelect(opt); setOpen(false); }}>
                <Text style={[s.dropdownItemTxt, opt === value && { color: RED, fontWeight: '700' }]}>
                  {labels ? labels[i] : opt}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

function Row2({ left, right }: { left: React.ReactNode; right: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <View style={{ flex: 1 }}>{left}</View>
      <View style={{ flex: 1 }}>{right}</View>
    </View>
  );
}

function Divider({ label }: { label?: string }) {
  return (
    <View style={s.dividerRow}>
      <View style={s.dividerLine} />
      {label && <Text style={s.dividerTxt}>{label}</Text>}
      <View style={s.dividerLine} />
    </View>
  );
}

function NavRow({ onBack, onNext, nextLabel, nextDisabled, nextLoading }: {
  onBack: () => void; onNext: () => void; nextLabel: string;
  nextDisabled?: boolean; nextLoading?: boolean;
}) {
  return (
    <View style={s.navRow}>
      <TouchableOpacity style={s.backNavBtn} onPress={onBack}>
        <Ionicons name="arrow-back" size={14} color="#555" />
        <Text style={s.backNavTxt}> Back</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[s.primaryBtn, { flex: 1, maxWidth: 220 }, nextDisabled && s.btnDisabled]}
        disabled={nextDisabled}
        onPress={onNext}
      >
        {nextLoading
          ? <ActivityIndicator size="small" color="#fff" />
          : <Text style={s.primaryBtnTxt}>{nextLabel}</Text>}
      </TouchableOpacity>
    </View>
  );
}

// ─── styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root:           { flex: 1, backgroundColor: '#F7F9FC' },
  header:         { backgroundColor: RED, paddingTop: Platform.OS === 'ios' ? 54 : 36, paddingBottom: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10 },
  backBtn:        { padding: 4, marginRight: 4 },
  headerTitleWrap:{ flexDirection: 'row', alignItems: 'center' },
  headerTitle:    { color: '#fff', fontSize: 15, fontWeight: '800', lineHeight: 18 },
  headerSub:      { color: '#ffcdd2', fontSize: 10 },

  stepRow:        { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 14, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee' },
  stepItem:       { alignItems: 'center', width: 52 },
  stepCircle:     { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: '#ccc', alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  stepActive:     { borderColor: RED, backgroundColor: RED },
  stepDone:       { borderColor: RED, backgroundColor: RED },
  stepNum:        { fontSize: 10, fontWeight: '700', color: '#888' },
  stepLbl:        { fontSize: 8, color: '#999', textAlign: 'center', lineHeight: 11 },
  stepLine:       { flex: 1, height: 2, backgroundColor: '#e0e0e0', marginBottom: 14 },

  card:           { margin: 12, padding: 16, backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#E8ECF0', elevation: 1, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
  cardTitle:      { fontSize: 15, fontWeight: '800', color: '#1a1a1a', marginBottom: 14 },

  fieldLabel:     { fontSize: 11, fontWeight: '600', color: '#555', marginBottom: 4 },
  input:          { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, paddingHorizontal: 10, paddingVertical: Platform.OS === 'ios' ? 10 : 8, fontSize: 13, color: '#111', backgroundColor: '#fafafa', marginBottom: 0 },
  pickerRow:      { flexDirection: 'row', alignItems: 'center' },
  readonlyInput:  { backgroundColor: '#f4f4f4', justifyContent: 'center' },
  readonlyTxt:    { fontSize: 12, color: '#555' },

  dropdown:       { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, backgroundColor: '#fff', marginTop: 2, zIndex: 99, elevation: 4 },
  dropdownItem:   { paddingHorizontal: 12, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  dropdownItemTxt:{ fontSize: 13, color: '#333' },

  locationRow:    { flexDirection: 'row', gap: 8, marginBottom: 4 },
  locateBtn:      { backgroundColor: RED, borderRadius: 8, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center', minWidth: 44 },
  coordText:      { fontSize: 10, color: '#888', marginBottom: 10 },

  severityRow:    { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 14 },
  severityItem:   { flexDirection: 'row', alignItems: 'center', gap: 4, paddingRight: 6 },
  severityLabel:  { fontSize: 10, fontWeight: '700' },
  severitySub:    { fontSize: 9, opacity: 0.8 },

  relRow:         { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
  relItem:        { flexDirection: 'row', alignItems: 'center', gap: 4 },
  relLabel:       { fontSize: 12, color: '#444' },

  radioOuter:     { width: 16, height: 16, borderRadius: 8, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  radioInner:     { width: 8, height: 8, borderRadius: 4 },

  dividerRow:     { flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 10 },
  dividerLine:    { flex: 1, height: 1, backgroundColor: '#e8e8e8' },
  dividerTxt:     { fontSize: 10, color: '#999', fontWeight: '600' },

  provTypeRow:    { flexDirection: 'row', gap: 6, marginBottom: 12, flexWrap: 'wrap' },
  provTypePill:   { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, borderWidth: 1.5, borderColor: RED },
  provTypePillActive: { backgroundColor: RED },
  provTypeTxt:    { fontSize: 11, fontWeight: '700', color: RED },

  providerList:   { marginTop: 8, gap: 6 },
  providerRow:    { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 8, borderWidth: 1.5, borderColor: '#E8ECF0', backgroundColor: '#fff' },
  providerRowActive: { borderColor: RED, backgroundColor: '#FFF8F8' },
  providerAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: RED, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  providerAvatarTxt: { color: '#fff', fontWeight: '800', fontSize: 14 },
  providerName:   { fontSize: 13, fontWeight: '700', color: '#1a1a1a' },
  providerSub:    { fontSize: 11, color: '#888', marginTop: 1 },

  emptyBox:       { alignItems: 'center', paddingVertical: 24, gap: 8 },
  emptyTxt:       { fontSize: 12, color: '#aaa', textAlign: 'center' },

  summaryCard:    { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 8, backgroundColor: '#FFF8F8', borderWidth: 1, borderColor: '#FFCDD2', marginBottom: 12 },
  summaryLine:    { fontSize: 12, color: '#333', lineHeight: 18 },
  summaryKey:     { fontWeight: '700' },

  alertBox:       { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 8, backgroundColor: RED_LT, borderWidth: 1, borderColor: '#FFCDD2', marginBottom: 12 },
  alertTxt:       { fontSize: 12, fontWeight: '600', flex: 1 },

  primaryBtn:     { backgroundColor: RED, borderRadius: 8, paddingVertical: 13, alignItems: 'center', marginTop: 16 },
  btnDisabled:    { opacity: 0.4 },
  primaryBtnTxt:  { color: '#fff', fontWeight: '900', fontSize: 13, letterSpacing: 0.3 },

  navRow:         { flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 16 },
  backNavBtn:     { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, borderColor: '#ddd' },
  backNavTxt:     { fontSize: 13, color: '#555' },

  successTitle:   { fontSize: 22, fontWeight: '800', color: GREEN, marginBottom: 6 },
  successSub:     { fontSize: 13, color: '#666', textAlign: 'center', marginBottom: 16 },
  trackBtn:       { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: RED, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 8, marginTop: 12 },
  trackBtnTxt:    { color: '#fff', fontWeight: '800', fontSize: 13 },
  trackLink:      { fontSize: 10, color: '#888', textAlign: 'center', marginTop: 6, paddingHorizontal: 20 },
  callBtn:        { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 10, paddingHorizontal: 16, borderRadius: 8, borderWidth: 1.5, borderColor: RED, marginTop: 10 },
  doneBtn:        { marginTop: 20, paddingVertical: 10 },
  doneBtnTxt:     { fontSize: 13, color: '#888' },
});
