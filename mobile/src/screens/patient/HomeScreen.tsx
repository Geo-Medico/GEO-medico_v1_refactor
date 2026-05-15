import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  ActivityIndicator, RefreshControl, Linking, Alert, Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import {
  getMyProfile, getMyAppointments, getMyPrescriptions, getMyVitals,
  PatientProfile, Appointment, Prescription, Vital,
} from '../../api/patients';

const PURPLE = '#6a0dad';
const BLUE   = '#1565c0';
const GREEN  = '#2e7d32';
const RED    = '#c62828';
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DAYS_SHORT = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

function fmtDate(raw?: string) {
  if (!raw) return '';
  const parts = raw.split('T')[0].split('-').map(Number);
  if (parts.length < 3) return raw;
  return `${String(parts[2]).padStart(2,'0')} ${MONTHS[parts[1]-1]} ${parts[0]}`;
}

function timeStr(raw?: string) {
  if (!raw) return '';
  const d = new Date(raw);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

// â”€â”€ Health score from most-recent vitals â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function calcHealthScore(v: Vital | null): number {
  if (!v) return 0;
  let ok = 0, total = 0;
  if (v.hr)   { total++; if (v.hr >= 60 && v.hr <= 100) ok++; }
  if (v.spo2) { total++; if (v.spo2 >= 95) ok++; }
  if (v.temp) { total++; if (v.temp >= 36.5 && v.temp <= 37.5) ok++; }
  if (v.bp) {
    const [sys, dia] = v.bp.replace(/[^0-9/]/g, '').split('/').map(Number);
    if (sys && dia) { total++; if (sys >= 90 && sys <= 130 && dia >= 60 && dia <= 85) ok++; }
  }
  if (v.weight && v.height && v.height > 0) {
    const bmi = v.weight / Math.pow(v.height / 100, 2);
    total++; if (bmi >= 18.5 && bmi <= 24.9) ok++;
  }
  return total === 0 ? 0 : Math.round((ok / total) * 100);
}

// â”€â”€ BMI calc â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function calcBMI(v: Vital | null): string {
  if (!v || !v.weight || !v.height || v.height === 0) return 'â€”';
  return (v.weight / Math.pow(v.height / 100, 2)).toFixed(1);
}

const STATUS_COLOR: Record<string, string> = {
  pending: '#f57c00', confirmed: GREEN, completed: BLUE,
  cancelled: RED, no_show: '#6d4c41', served: GREEN,
};
const STATUS_BG: Record<string, string> = {
  pending: '#fff3e0', confirmed: '#e8f5e9', completed: '#e3f2fd',
  cancelled: '#ffebee', no_show: '#efebe9', served: '#e8f5e9',
};

// â”€â”€ Week strip helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function getWeekDays(anchor: Date): Date[] {
  const dow = anchor.getDay(); // 0=Sun
  const monday = new Date(anchor);
  monday.setDate(anchor.getDate() - ((dow + 6) % 7)); // Mon of this week
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });
}

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
}

// â”€â”€ Vitals grid card â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function VitalCard({ icon, color, bg, label, value, unit }: {
  icon: string; color: string; bg: string;
  label: string; value: string; unit: string;
}) {
  return (
    <View style={[vs.card, { backgroundColor: bg }]}>
      <View style={[vs.iconBox, { backgroundColor: color + '22' }]}>
        <Ionicons name={icon as any} size={18} color={color} />
      </View>
      <Text style={vs.label}>{label}</Text>
      <Text style={[vs.value, { color }]}>{value}</Text>
      <Text style={vs.unit}>{unit}</Text>
    </View>
  );
}
const vs = StyleSheet.create({
  card:    { flex: 1, minWidth: '30%', borderRadius: 12, padding: 10, alignItems: 'center', gap: 4, elevation: 1, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } },
  iconBox: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  label:   { fontSize: 10, color: '#888', fontWeight: '600', textAlign: 'center' },
  value:   { fontSize: 17, fontWeight: '800', textAlign: 'center' },
  unit:    { fontSize: 9, color: '#aaa', textAlign: 'center' },
});

// â”€â”€ Section header â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function SectionHdr({ icon, title, color = PURPLE, action, onAction }: {
  icon: string; title: string; color?: string;
  action?: string; onAction?: () => void;
}) {
  return (
    <View style={s.secHdr}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Ionicons name={icon as any} size={15} color={color} />
        <Text style={[s.secTitle, { color }]}>{title}</Text>
      </View>
      {action && onAction && (
        <TouchableOpacity onPress={onAction}>
          <Text style={[s.secAction, { color }]}>{action} â†’</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// â”€â”€ Main Screen â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export default function HomeScreen() {
  const { user } = useAuth();

  const [profile,       setProfile]       = useState<PatientProfile | null>(null);
  const [appointments,  setAppointments]  = useState<Appointment[]>([]);
  const [vitals,        setVitals]        = useState<Vital[]>([]);
  const [loading,       setLoading]       = useState(true);
  const [refreshing,    setRefreshing]    = useState(false);
  const [selDay,        setSelDay]        = useState(new Date());

  const load = useCallback(async () => {
    try {
      const p = await getMyProfile().catch(() => null);
      setProfile(p);
      const [appts, vit] = await Promise.allSettled([
        getMyAppointments(p?.id),
        getMyVitals(p?.id),
      ]);
      if (appts.status === 'fulfilled') setAppointments(appts.value);
      if (vit.status  === 'fulfilled') setVitals(vit.value);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const now      = new Date();
  const weekDays = useMemo(() => getWeekDays(now), []);
  const latest   = vitals.length > 0
    ? vitals.sort((a, b) => new Date(b.visit_date ?? b.created_at ?? '').getTime()
                          - new Date(a.visit_date ?? a.created_at ?? '').getTime())[0]
    : null;
  const healthScore = calcHealthScore(latest);

  // Appointments for the selected day
  const dayAppts = useMemo(
    () => appointments.filter(a => sameDay(new Date(a.appointment_date), selDay)),
    [appointments, selDay],
  );

  // Upcoming (from now)
  const upcoming = useMemo(
    () => appointments
      .filter(a => ['pending','confirmed'].includes(a.status) && new Date(a.appointment_date).getTime() >= Date.now() - 86400000)
      .sort((a, b) => new Date(a.appointment_date).getTime() - new Date(b.appointment_date).getTime())
      .slice(0, 5),
    [appointments],
  );

  // Past/recent notifications
  const recentActivity = useMemo(
    () => appointments
      .filter(a => ['completed','no_show','cancelled'].includes(a.status))
      .sort((a, b) => new Date(b.appointment_date).getTime() - new Date(a.appointment_date).getTime())
      .slice(0, 5),
    [appointments],
  );

  // Days in the week that have appointments
  const daysWithAppts = useMemo(
    () => new Set(appointments.map(a => new Date(a.appointment_date).toDateString())),
    [appointments],
  );

  const fullName = profile
    ? `${profile.firstName ?? ''} ${profile.lastName ?? ''}`.trim()
    : user?.firstName ?? 'Patient';
  const initials = fullName.split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase() || 'P';
  const avatarUri = profile?.avatarUrl ?? profile?.avatar ?? (user as any)?.avatarUrl;
  const lastVisit = latest?.visit_date ? fmtDate(latest.visit_date) : (latest?.created_at ? fmtDate(latest.created_at) : null);

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={PURPLE} />
      </View>
    );
  }

  return (
    <ScrollView
      style={s.scroll}
      contentContainerStyle={s.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={PURPLE} />}
      showsVerticalScrollIndicator={false}
    >

      {/* â”€â”€ Profile banner â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <View style={s.banner}>
        <View style={s.bannerLeft}>
          {avatarUri
            ? <Image source={{ uri: avatarUri }} style={s.avatarImg} />
            : <View style={s.avatarCircle}><Text style={s.avatarTxt}>{initials}</Text></View>
          }
          <View style={{ flex: 1 }}>
            <Text style={s.bannerName}>{fullName}</Text>
            <Text style={s.patientId}>Patient ID #{profile?.patientId ?? profile?.id ?? 'â€”'}</Text>
            <View style={s.patientBadge}><Text style={s.patientBadgeTxt}>Patient</Text></View>
          </View>
        </View>
        <View style={s.bannerRight}>
          {profile?.bloodGroup && (
            <View style={s.bloodBadge}>
              <Ionicons name="water" size={12} color={RED} />
              <Text style={s.bloodTxt}>{profile.bloodGroup.toUpperCase()}</Text>
            </View>
          )}
          {profile?.abhaNumber && (
            <View style={s.abhaBadge}>
              <Ionicons name="shield-checkmark" size={12} color={GREEN} />
              <Text style={s.abhaTxt}>ABHA</Text>
            </View>
          )}
        </View>
      </View>

      {/* -- Action buttons -- */}
      <View style={s.actionRow}>
        <TouchableOpacity
          style={s.emergencyBtn}
          activeOpacity={0.85}
          onPress={() => Linking.openURL('https://geomedico.com/emergency-flow')}
        >
          <Ionicons name="car-sport" size={17} color="#fff" />
          <Text style={s.emergencyBtnTxt}>EMERGENCY CARE</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={s.bookBtn}
          activeOpacity={0.85}
          onPress={() => Alert.alert('Book Appointment', 'Use the Appointments tab or visit geomedico.com to book a new appointment.')}
        >
          <Ionicons name="calendar-outline" size={17} color="#fff" />
          <Text style={s.bookBtnTxt}>Book a new Appointment</Text>
        </TouchableOpacity>
      </View>
