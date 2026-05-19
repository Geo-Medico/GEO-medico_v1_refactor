import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Modal,
  ActivityIndicator, RefreshControl, Linking, Alert, Image, Share,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { PatientStackParamList } from '../../navigation/AppNavigator';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from 'react-i18next';
import {
  getMyProfile, getMyAppointments, getMyPrescriptions, getMyVitals, getMyMedicalRecords, getMyLabs,
  getMyCardToken,
  PatientProfile, Appointment, Prescription, Vital,
} from '../../api/patients';
import BookAppointmentModal from '../../components/BookAppointmentModal';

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
  const hr   = v.hr   != null ? parseFloat(v.hr)   : NaN;
  const spo2 = v.spo2 != null ? parseFloat(v.spo2) : NaN;
  const temp = v.temp != null ? parseFloat(v.temp) : NaN;
  if (!isNaN(hr))   { total++; if (hr >= 60 && hr <= 100) ok++; }
  if (!isNaN(spo2)) { total++; if (spo2 >= 95) ok++; }
  if (!isNaN(temp)) { total++; if (temp >= 36.5 && temp <= 37.5) ok++; }
  if (v.bp) {
    const [sys, dia] = v.bp.replace(/[^0-9/]/g, '').split('/').map(Number);
    if (sys && dia) { total++; if (sys >= 90 && sys <= 130 && dia >= 60 && dia <= 85) ok++; }
  }
  const weight = v.weight != null ? parseFloat(v.weight) : NaN;
  const height = v.height != null ? parseFloat(v.height) : NaN;
  if (!isNaN(weight) && !isNaN(height) && height > 0) {
    const bmi = weight / Math.pow(height / 100, 2);
    total++; if (bmi >= 18.5 && bmi <= 24.9) ok++;
  }
  return total === 0 ? 0 : Math.round((ok / total) * 100);
}

// â”€â”€ BMI calc â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function calcBMI(v: Vital | null): string {
  if (!v || !v.weight || !v.height) return '--';
  const w = parseFloat(v.weight), h = parseFloat(v.height);
  if (isNaN(w) || isNaN(h) || h === 0) return '--';
  return (w / Math.pow(h / 100, 2)).toFixed(1);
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
  const { t } = useTranslation();
  const navigation = useNavigation<NativeStackNavigationProp<PatientStackParamList>>();

  const [profile,       setProfile]       = useState<PatientProfile | null>(null);
  const [appointments,  setAppointments]  = useState<Appointment[]>([]);
  const [vitals,        setVitals]        = useState<Vital[]>([]);
  const [glucoseFromRec, setGlucoseFromRec] = useState<string | null>(null);
  const [loading,       setLoading]       = useState(true);
  const [refreshing,    setRefreshing]    = useState(false);
  const [selDay,        setSelDay]        = useState(new Date());
  const [showBookModal, setShowBookModal] = useState(false);
  const [showMedCard,   setShowMedCard]   = useState(false);
  const [cardToken,     setCardToken]     = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const p = await getMyProfile().catch(() => null);
      setProfile(p);
      const [appts, vit, labs, tok] = await Promise.allSettled([
        getMyAppointments(p?.id),
        getMyVitals(p?.id, p?.patientId ?? undefined),
        getMyLabs(p?.id, p?.patientId ?? undefined),
        getMyCardToken(),
      ]);
      if (appts.status === 'fulfilled') setAppointments(appts.value);
      if (vit.status  === 'fulfilled') setVitals(vit.value);
      if (tok.status  === 'fulfilled') setCardToken(tok.value);
      if (labs.status === 'fulfilled') {
        // Sort newest-first, find most recent glucose lab result
        const sorted = [...labs.value].sort(
          (a, b) => new Date(b.visit_date ?? b.created_at ?? '').getTime()
                  - new Date(a.visit_date ?? a.created_at ?? '').getTime()
        );
        const hit = sorted.find(l => {
          const n = (l.name ?? '').toLowerCase();
          return n.includes('glucose') || n.includes('fbg') || n.includes('blood sugar');
        });
        if (hit) {
          const val = hit.result_value != null
            ? String(hit.result_value)
            : (hit.result ?? '').trim();
          const unit = hit.units ?? 'mg/dL';
          // result entered → show value; test ordered but no result yet → show "Pending"
          setGlucoseFromRec(val ? `${val} ${unit}`.trim() : 'Pending');
        } else {
          setGlucoseFromRec(null);
        }
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const now      = new Date();
  const weekDays = useMemo(() => getWeekDays(now), []);
  const latest = useMemo(() => {
    if (!vitals.length) return null;
    const sorted = [...vitals].sort(
      (a, b) => new Date(b.visit_date ?? b.created_at ?? '').getTime()
              - new Date(a.visit_date ?? a.created_at ?? '').getTime()
    );
    // Build a merged vital: most-recent non-null value per field
    const merged: typeof sorted[0] = { ...sorted[0] };
    const fields = ['bp', 'hr', 'spo2', 'temp', 'weight', 'height', 'glucose'] as const;
    for (const f of fields) {
      if (merged[f] == null || merged[f] === '') {
        const found = sorted.find(v => v[f] != null && v[f] !== '');
        if (found) (merged as any)[f] = found[f];
      }
    }
    return merged;
  }, [vitals]);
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
  <View style={{ flex: 1 }}>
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
            <View style={s.patientBadge}><Text style={s.patientBadgeTxt}>{t('home.patient')}</Text></View>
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
          <TouchableOpacity style={s.myCardBtn} onPress={() => setShowMedCard(true)} activeOpacity={0.8}>
            <Ionicons name="card" size={13} color="#fff" />
            <Text style={s.myCardBtnTxt}>{t('home.myCard')}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* -- Action buttons -- */}
      <View style={s.actionRow}>
        <TouchableOpacity
          style={s.emergencyBtn}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Emergency')}
        >
          <Ionicons name="car-sport" size={17} color="#fff" />
          <Text style={s.emergencyBtnTxt}>{t('home.emergency')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={s.bookBtn}
          activeOpacity={0.85}
          onPress={() => setShowBookModal(true)}
        >
          <Ionicons name="calendar-outline" size={17} color="#fff" />
          <Text style={s.bookBtnTxt}>{t('home.bookAppt')}</Text>
        </TouchableOpacity>
      </View>

      {/* ── Medical ID Card Modal ───────────────────────────────────────── */}
      <MedicalCardModal
        visible={showMedCard}
        onClose={() => setShowMedCard(false)}
        profile={profile}
        fullName={fullName}
        initials={initials}
        avatarUri={avatarUri}
        cardToken={cardToken}
      />

      {/* â”€â”€ Health Records (vitals grid) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <View style={s.section}>
        <SectionHdr icon="pulse" title={t('home.healthRecords')} />
        <View style={s.vitalsGrid}>
          <VitalCard icon="heart" color={RED} bg="#fff0f0" label={t('vital.heartRate')}
            value={latest?.hr != null ? latest.hr : '--'} unit="Bpm" />
          <VitalCard icon="thermometer" color="#e65100" bg="#fff8f0" label={t('vital.bodyTemp')}
            value={latest?.temp != null ? latest.temp : '--'} unit="°C" />
          <VitalCard icon="water" color="#1565c0" bg="#f0f4ff" label={t('vital.glucose')}
            value={glucoseFromRec ?? (latest?.glucose != null ? latest.glucose : '--')}
            unit={glucoseFromRec === 'Pending' ? '' : 'mg/dL'} />
        </View>
        <View style={[s.vitalsGrid, { marginTop: 8 }]}>
          <VitalCard icon="cloud" color="#0288d1" bg="#e8f5ff" label={t('vital.spo2')}
            value={latest?.spo2 != null ? latest.spo2 : '--'} unit="%" />
          <VitalCard icon="fitness" color={PURPLE} bg="#f5f0ff" label={t('vital.bloodPressure')}
            value={latest?.bp ? latest.bp.replace(/\s?mmHg/i,'') : '--'} unit="mmHg" />
          <VitalCard icon="body" color={GREEN} bg="#f0faf0" label={t('vital.bmi')}
            value={calcBMI(latest)} unit="kg/m²" />
        </View>
      </View>

      {/* â”€â”€ Overall Health Report â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      {latest && (
        <View style={s.healthCard}>
          <View style={s.healthScoreBox}>
            <View style={[s.healthRing, { borderColor: healthScore >= 70 ? GREEN : healthScore >= 40 ? '#f57c00' : RED }]}>
              <Text style={[s.healthPct, { color: healthScore >= 70 ? GREEN : healthScore >= 40 ? '#f57c00' : RED }]}>
                {healthScore}%
              </Text>
            </View>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.healthTitle}>{t('home.overallReport')}</Text>
            {lastVisit && <Text style={s.healthSub}>{t('home.lastVisit', { date: lastVisit })}</Text>}
            <Text style={[s.healthStatus, { color: healthScore >= 70 ? GREEN : healthScore >= 40 ? '#f57c00' : RED }]}>
              {t('home.healthStatus', { score: healthScore, status: healthScore >= 70 ? t('home.healthNormal') : healthScore >= 40 ? t('home.healthFair') : t('home.healthPoor') })}
            </Text>
          </View>
        </View>
      )}

      {/* â”€â”€ Appointments calendar strip â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <View style={s.section}>
        <SectionHdr icon="calendar" title={t('nav.appointments')} />

        {/* Week strip */}
        <View style={s.weekStrip}>
          {weekDays.map(day => {
            const isToday   = sameDay(day, now);
            const isSelected = sameDay(day, selDay);
            const hasDot    = daysWithAppts.has(day.toDateString());
            return (
              <TouchableOpacity
                key={day.toISOString()}
                style={[s.weekDay, isSelected && s.weekDayActive]}
                onPress={() => setSelDay(day)}
                activeOpacity={0.7}
              >
                <Text style={[s.weekDayLabel, isSelected && s.weekDayLabelActive]}>
                  {DAYS_SHORT[day.getDay()]}
                </Text>
                <Text style={[s.weekDayNum, isSelected && s.weekDayNumActive, isToday && !isSelected && { color: PURPLE }]}>
                  {day.getDate()}
                </Text>
                {hasDot && <View style={[s.weekDot, isSelected && { backgroundColor: '#fff' }]} />}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Selected day appointments */}
        <View style={s.secRow}>
          <Text style={s.upcomingLabel}>
            {sameDay(selDay, now) ? t('home.today') : `${DAYS_SHORT[selDay.getDay()]} ${selDay.getDate()} ${MONTHS[selDay.getMonth()]}`}
          </Text>
        </View>
        {dayAppts.length === 0 ? (
          <View style={s.emptySmall}>
            <Text style={s.emptySmallTxt}>{t('home.noApptToday')}</Text>
          </View>
        ) : (
          dayAppts.map(a => <ApptRow key={a.id} a={a} />)
        )}

        {/* Upcoming */}
        {upcoming.length > 0 && (
          <>
            <Text style={[s.upcomingLabel, { marginTop: 14 }]}>{t('home.upcoming')}</Text>
            {upcoming.map(a => <ApptRow key={a.id} a={a} />)}
          </>
        )}
      </View>

      {/* â”€â”€ Notifications / Recent Activity â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      {recentActivity.length > 0 && (
        <View style={s.section}>
          <SectionHdr icon="notifications-outline" title={t('home.recentActivity')} />
          {recentActivity.map(a => {
            const color = STATUS_COLOR[a.status] ?? '#888';
            const bg    = STATUS_BG[a.status]    ?? '#f5f5f5';
            return (
              <View key={a.id} style={s.notifRow}>
                <View style={[s.notifDot, { backgroundColor: color }]} />
                <View style={{ flex: 1 }}>
                  <Text style={s.notifText}>
                    {t('home.apptWith', { doctor: a.doctor_name || t('appt.doctor') })}
                  </Text>
                  <Text style={s.notifSub}>
                    {fmtDate(a.appointment_date)}  ·  {t(`status.${a.status.toLowerCase()}` as any, a.status.replace('_', '-'))}
                  </Text>
                </View>
                <View style={[s.notifBadge, { backgroundColor: bg, borderColor: color }]}>
                  <Text style={[s.notifBadgeTxt, { color }]}>{t(`status.${a.status.toLowerCase()}` as any, a.status.replace('_', '-'))}</Text>
                </View>
              </View>
            );
          })}
        </View>
      )}

      {/* â”€â”€ Personal Information â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      {profile && (
        <View style={s.section}>
          <SectionHdr icon="person-outline" title={t('profile.personalInfo')} color={BLUE} />
          <View style={s.infoCard}>
            <PIRow icon="mail-outline"      label={t('home.email')}       value={profile.email ?? (user as any)?.email} />
            <PIRow icon="call-outline"      label={t('home.phone')}       value={profile.phone ?? profile.phoneNumber} />
            <PIRow icon="calendar-outline"  label={t('home.dob')}         value={profile.dateOfBirth ? fmtDate(profile.dateOfBirth) : undefined} />
            <PIRow icon="person-outline"    label={t('home.gender')}      value={profile.gender} />
            <PIRow icon="water-outline"     label={t('home.bloodGroup')}  value={profile.bloodGroup} />
            {(profile.city || profile.state) && (
              <PIRow icon="location-outline" label={t('home.location')}
                value={[profile.city, profile.state].filter(Boolean).join(', ')} />
            )}
          </View>
        </View>
      )}

      <View style={{ height: 28 }} />
    </ScrollView>

    <BookAppointmentModal
      visible={showBookModal}
      onClose={() => setShowBookModal(false)}
      onBooked={() => { setShowBookModal(false); load(); }}
    />
  </View>
  );
}

// â”€â”€ Appointment row component â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function ApptRow({ a }: { a: Appointment }) {
  const { t } = useTranslation();
  const d = new Date(a.appointment_date);
  const valid = !isNaN(d.getTime());
  const deptLabel = a.department_name
    ? t(('dept.' + a.department_name.toLowerCase().trim().replace(/[\s&,/]+/g, '_').replace(/_+/g, '_')) as any, a.department_name)
    : '';
  const color = STATUS_COLOR[a.status] ?? '#888';
  const bg    = STATUS_BG[a.status]    ?? '#f5f5f5';
  return (
    <View style={s.apptCard}>
      <View style={[s.apptDateBox, { backgroundColor: PURPLE + '15' }]}>
        <Text style={s.apptDay}>{valid ? d.getDate() : '—'}</Text>
        <Text style={s.apptMon}>{valid ? MONTHS[d.getMonth()] : ''}</Text>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={s.apptDoctor}>{a.doctor_name || t('appt.doctor')}</Text>
        {!!deptLabel && <Text style={s.apptDept}>{deptLabel}</Text>}
        {!!a.hospital_name && (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="business-outline" size={11} color="#999" />
            <Text style={s.apptSub}> {a.hospital_name}</Text>
          </View>
        )}
        {valid && (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="time-outline" size={11} color="#999" />
            <Text style={s.apptSub}> {timeStr(a.appointment_date)}</Text>
          </View>
        )}
      </View>
      <View style={[s.statusPill, { backgroundColor: bg, borderColor: color }]}>
        <Text style={[s.statusTxt, { color }]}>{t(`status.${a.status.toLowerCase()}` as any, a.status.replace('_',' '))}</Text>
      </View>
    </View>
  );
}

// ── Medical ID Card Modal ─────────────────────────────────────────────────────
function calcAge(dob?: string): number | null {
  if (!dob) return null;
  const b = new Date(dob);
  if (isNaN(b.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - b.getFullYear();
  const m = today.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < b.getDate())) age--;
  return age;
}

function MedicalCardModal({ visible, onClose, profile, fullName, initials, avatarUri, cardToken }: {
  visible: boolean; onClose: () => void;
  profile: any; fullName: string; initials: string; avatarUri?: string | null;
  cardToken?: string | null;
}) {
  if (!profile) return null;

  const rawId   = profile.patientId ?? profile.id ?? 0;
  const year2   = new Date().getFullYear().toString().slice(2);
  const formId  = `GEO${year2}PT${String(rawId).padStart(6, '0')}`;
  const age     = calcAge(profile.dateOfBirth);
  const sex     = profile.gender ? profile.gender.charAt(0).toUpperCase() : '';
  const ageSex  = [age != null ? `${age} YRS` : null, sex || null].filter(Boolean).join(' / ') || '—';
  const address = [profile.address, profile.city, profile.state].filter(Boolean).join(', ') || '—';
  const regDate = profile.abhaLinkedAt ? fmtDate(profile.abhaLinkedAt) : '—';

  // Match web app exactly: use cardToken for scan-to-login URL, fallback to login page
  const scanUrl = cardToken
    ? `https://geomedico.com/scan-login?token=${encodeURIComponent(cardToken)}`
    : 'https://geomedico.com/login';
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&format=png&data=${encodeURIComponent(scanUrl)}`;

  const handleDownload = async () => {
    const lines = [
      '╔══════════════════════════╗',
      '║  GeoMedico Patient Card  ║',
      '╚══════════════════════════╝',
      `ID        : ${formId}`,
      `NAME      : ${fullName.toUpperCase()}`,
      `AGE/SEX   : ${ageSex}`,
      `ADDRESS   : ${address}`,
      `BLOOD GRP : ${profile.bloodGroup || '—'}`,
      `REG DATE  : ${regDate}`,
      profile.abhaNumber ? `ABHA NO   : ${profile.abhaNumber}` : null,
      '',
      'geomedico.com | Medical SaaS Solutions – Global Reach',
      'Scan QR at any GeoMedico facility for instant login.',
    ].filter((l): l is string => l !== null);
    try {
      await Share.share({ message: lines.join('\n'), title: 'GeoMedico Registration Card' });
    } catch {}
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.overlay}>
        <View style={s.regCard}>

          {/* ── Blue header ── */}
          <View style={s.regCardHeader}>
            <Image source={require('../../../assets/logo.png')} style={s.regCardLogoImg} resizeMode="contain" />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={s.regCardTitle}>REGISTRATION</Text>
              <Text style={s.regCardTitle}>CARD</Text>
            </View>
            <Text style={s.regCardBrand}>GeoMedico</Text>
          </View>

          {/* ── Patient ID strip ── */}
          <View style={s.regIdStrip}>
            <Text style={s.regIdTxt}>{formId}</Text>
          </View>

          {/* ── Info rows ── */}
          <View style={s.regBody}>
            <RegRow label="NAME" value={fullName.toUpperCase()} bold />
            <RegRow label="AGE/SEX" value={ageSex} />
            <RegRow label="ADD" value={address} />
            <View style={s.regDivider} />
            <View style={s.regTwoCol}>
              <View style={{ flex: 1 }}>
                <Text style={s.regLbl}>Blood Group</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  {profile.bloodGroup
                    ? <>
                        <Ionicons name="water" size={13} color={RED} />
                        <Text style={[s.regVal, { color: RED }]}>{profile.bloodGroup}</Text>
                      </>
                    : <Text style={s.regVal}>—</Text>
                  }
                </View>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.regLbl}>RegDate</Text>
                <Text style={s.regVal}>{regDate}</Text>
              </View>
            </View>
          </View>

          {/* ── QR code ── */}
          <View style={s.regQRSection}>
            <Image source={{ uri: qrUrl }} style={s.regQR} resizeMode="contain" />
            <Text style={s.regQRHint}>Scan to login instantly · No password required</Text>
          </View>

          {/* ── Blue footer ── */}
          <View style={s.regFooterBar}>
            <Text style={s.regFooterTxt}>geomedico.com  |  Medical SaaS Solutions – Global Reach</Text>
          </View>

          {/* ── Action buttons ── */}
          <View style={s.regActions}>
            <TouchableOpacity style={s.regDownloadBtn} onPress={handleDownload} activeOpacity={0.85}>
              <Ionicons name="download-outline" size={16} color="#fff" />
              <Text style={s.regDownloadTxt}>DOWNLOAD CARD</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.regCloseBtn} onPress={onClose} activeOpacity={0.85}>
              <Ionicons name="close" size={16} color="#555" />
              <Text style={s.regCloseTxt}>CLOSE</Text>
            </TouchableOpacity>
          </View>

        </View>
      </View>
    </Modal>
  );
}

function RegRow({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View style={s.regRow}>
      <Text style={s.regLbl}>{label}:</Text>
      <Text style={[s.regVal, bold && { fontWeight: '800', color: '#111' }]} numberOfLines={2}>{value}</Text>
    </View>
  );
}

// â”€â”€ Personal info row â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function PIRow({ icon, label, value }: { icon: string; label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <View style={s.piRow}>
      <Ionicons name={icon as any} size={14} color="#bbb" style={{ width: 18 }} />
      <Text style={s.piLabel}>{label}</Text>
      <Text style={s.piValue}>{value}</Text>
    </View>
  );
}

// â”€â”€ Styles â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const s = StyleSheet.create({
  scroll:   { flex: 1, backgroundColor: '#f0f0f5' },
  content:  { paddingBottom: 32 },
  center:   { flex: 1, alignItems: 'center', justifyContent: 'center' },

  // Banner
  banner:        { backgroundColor: PURPLE, paddingTop: 20, paddingBottom: 20, paddingHorizontal: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  bannerLeft:    { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  avatarCircle:  { width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.5)' },
  avatarImg:     { width: 64, height: 64, borderRadius: 32, borderWidth: 2, borderColor: 'rgba(255,255,255,0.5)' },
  avatarTxt:     { color: '#fff', fontSize: 22, fontWeight: '800' },
  bannerName:    { color: '#fff', fontSize: 17, fontWeight: '800' },
  patientId:     { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 2 },
  patientBadge:  { marginTop: 5, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
  patientBadgeTxt: { color: '#fff', fontSize: 11, fontWeight: '600' },
  bannerRight:   { alignItems: 'flex-end', gap: 6 },
  bloodBadge:    { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 4, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  bloodTxt:      { color: '#fff', fontSize: 12, fontWeight: '700' },
  abhaBadge:     { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#e8f5e9', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 4 },
  abhaTxt:       { color: GREEN, fontSize: 11, fontWeight: '700' },

  // Action row (top buttons)
  actionRow:      { flexDirection: 'row', gap: 10, marginHorizontal: 16, marginTop: 14, marginBottom: 4 },
  emergencyBtn:   { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, backgroundColor: RED, borderRadius: 10, paddingVertical: 13, elevation: 3, shadowColor: RED, shadowOpacity: 0.35, shadowRadius: 5, shadowOffset: { width: 0, height: 2 } },
  emergencyBtnTxt:{ color: '#fff', fontWeight: '900', fontSize: 13, letterSpacing: 0.3 },
  bookBtn:        { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, backgroundColor: BLUE, borderRadius: 10, paddingVertical: 13, elevation: 3, shadowColor: BLUE, shadowOpacity: 0.3, shadowRadius: 5, shadowOffset: { width: 0, height: 2 } },
  bookBtnTxt:     { color: '#fff', fontWeight: '700', fontSize: 13 },

  // Section wrapper
  section:   { marginHorizontal: 16, marginTop: 16 },
  secHdr:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  secTitle:  { fontSize: 13, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.6 },
  secAction: { fontSize: 12, fontWeight: '600' },
  secRow:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  upcomingLabel: { fontSize: 13, fontWeight: '700', color: '#444' },

  // Vitals grid
  vitalsGrid: { flexDirection: 'row', gap: 8 },

  // Health report
  healthCard:     { marginHorizontal: 16, marginTop: 14, backgroundColor: '#fff', borderRadius: 14, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14, elevation: 2, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  healthScoreBox: { alignItems: 'center', justifyContent: 'center' },
  healthRing:     { width: 72, height: 72, borderRadius: 36, borderWidth: 5, alignItems: 'center', justifyContent: 'center' },
  healthPct:      { fontSize: 18, fontWeight: '900' },
  healthTitle:    { fontSize: 14, fontWeight: '800', color: '#222' },
  healthSub:      { fontSize: 11, color: '#aaa', marginTop: 2 },
  healthStatus:   { fontSize: 12, fontWeight: '600', marginTop: 4 },

  // Week strip
  weekStrip:        { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 12, padding: 8, gap: 2, justifyContent: 'space-between', elevation: 1, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, marginBottom: 12 },
  weekDay:          { flex: 1, alignItems: 'center', paddingVertical: 6, borderRadius: 8 },
  weekDayActive:    { backgroundColor: PURPLE },
  weekDayLabel:     { fontSize: 10, fontWeight: '600', color: '#aaa' },
  weekDayLabelActive:{ color: 'rgba(255,255,255,0.8)' },
  weekDayNum:       { fontSize: 15, fontWeight: '800', color: '#333', marginTop: 2 },
  weekDayNumActive: { color: '#fff' },
  weekDot:          { width: 5, height: 5, borderRadius: 3, backgroundColor: PURPLE, marginTop: 3 },

  // Appointment card
  apptCard:    { backgroundColor: '#fff', borderRadius: 12, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8, elevation: 1, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } },
  apptDateBox: { width: 40, borderRadius: 8, alignItems: 'center', paddingVertical: 6 },
  apptDay:     { fontSize: 17, fontWeight: '800', color: PURPLE },
  apptMon:     { fontSize: 9, fontWeight: '700', color: PURPLE },
  apptDoctor:  { fontSize: 14, fontWeight: '700', color: '#222' },
  apptDept:    { fontSize: 11, color: PURPLE },
  apptSub:     { fontSize: 11, color: '#999' },
  statusPill:  { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, borderWidth: 1, alignSelf: 'flex-start' },
  statusTxt:   { fontSize: 10, fontWeight: '700', textTransform: 'capitalize' },

  // Notifications
  notifRow:      { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  notifDot:      { width: 9, height: 9, borderRadius: 5 },
  notifText:     { fontSize: 13, color: '#333', fontWeight: '600' },
  notifSub:      { fontSize: 11, color: '#aaa', marginTop: 1 },
  notifBadge:    { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, borderWidth: 1, alignSelf: 'flex-start' },
  notifBadgeTxt: { fontSize: 10, fontWeight: '700' },

  // Empty small
  emptySmall:    { backgroundColor: '#fff', borderRadius: 10, paddingVertical: 14, alignItems: 'center' },
  emptySmallTxt: { color: '#bbb', fontSize: 13 },

  // Personal info
  infoCard:  { backgroundColor: '#fff', borderRadius: 12, padding: 14, elevation: 1, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } },
  piRow:     { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f5f5f5' },
  piLabel:   { flex: 1, fontSize: 13, color: '#888' },
  piValue:   { fontSize: 13, color: '#333', fontWeight: '600', textAlign: 'right', maxWidth: '55%' },

  // MY CARD button in banner
  myCardBtn:     { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: 12, paddingHorizontal: 9, paddingVertical: 5, borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)', marginTop: 4 },
  myCardBtnTxt:  { color: '#fff', fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },

  // Registration Card Modal
  overlay:        { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  regCard:        { width: '100%', maxWidth: 360, backgroundColor: '#fff', borderRadius: 12, overflow: 'hidden', elevation: 8, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  regCardHeader:  { flexDirection: 'row', alignItems: 'center', backgroundColor: BLUE, paddingHorizontal: 14, paddingVertical: 12 },
  regCardLogoImg: { width: 60, height: 40, borderRadius: 0 },
  regCardTitle:   { color: '#fff', fontSize: 13, fontWeight: '900', lineHeight: 16, letterSpacing: 0.5 },
  regCardBrand:   { color: '#fff', fontSize: 14, fontWeight: '800', letterSpacing: 0.3 },
  regIdStrip:     { backgroundColor: '#e8f0fe', paddingVertical: 9, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#c5d5f8' },
  regIdTxt:       { fontSize: 17, fontWeight: '900', color: '#1a237e', letterSpacing: 2 },
  regBody:        { padding: 14, gap: 8 },
  regRow:         { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  regLbl:         { fontSize: 11, color: '#888', fontWeight: '600', minWidth: 60 },
  regVal:         { fontSize: 13, color: '#333', fontWeight: '600', flex: 1 },
  regDivider:     { height: 1, backgroundColor: '#f0f0f0', marginVertical: 4 },
  regTwoCol:      { flexDirection: 'row', gap: 12 },
  regQRSection:   { alignItems: 'center', paddingVertical: 16, backgroundColor: '#fafafa', borderTopWidth: 1, borderTopColor: '#f0f0f0' },
  regQR:          { width: 160, height: 160 },
  regQRHint:      { fontSize: 11, color: '#999', marginTop: 8 },
  regFooterBar:   { backgroundColor: BLUE, paddingVertical: 10, alignItems: 'center' },
  regFooterTxt:   { color: '#fff', fontSize: 11, fontWeight: '600', textAlign: 'center' },
  regActions:     { flexDirection: 'row', padding: 12, gap: 10 },
  regDownloadBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, backgroundColor: BLUE, borderRadius: 8, paddingVertical: 12 },
  regDownloadTxt: { color: '#fff', fontWeight: '800', fontSize: 13, letterSpacing: 0.3 },
  regCloseBtn:    { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderRadius: 8, paddingVertical: 12, borderWidth: 1.5, borderColor: '#ddd' },
  regCloseTxt:    { color: '#555', fontWeight: '700', fontSize: 13 },
});
