import React from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Appointment } from "../api/patients";

const BLUE   = "#1976d2";
const GREEN  = "#2e7d32";
const RED    = "#c62828";
const PURPLE = "#6a0dad";
const GRAY   = "#616161";
const ORANGE = "#e65100";

// Derive booking type tab from appointment data
function getTypeIdx(appt: Appointment): number {
  const t = (appt.type ?? "").toLowerCase();
  if (t === "video" || t === "telemedicine") return 2;
  if (appt.department_name || appt.hospital_name) return 1;
  return 0;
}

const TYPE_TABS  = ["DIRECT DOCTOR", "VIA HOSPITAL & DEPT", "VIDEO CONSULTATION"];
const TYPE_ICONS: any[] = ["person-outline", "business-outline", "videocam-outline"];

function fmtDateTime(ds: string): string {
  if (!ds) return "--";
  const d = new Date(ds);
  if (isNaN(d.getTime())) return "--";
  return d.toLocaleString("en-US", {
    weekday: "short", day: "numeric", month: "short", year: "numeric",
    hour: "numeric", minute: "2-digit", hour12: true,
  });
}

function statusCfg(status: string) {
  switch (status) {
    case "served":
    case "completed":  return { label: "Served",    color: GREEN,  bg: "#e8f5e9" };
    case "confirmed":  return { label: "Confirmed", color: BLUE,   bg: "#e3f2fd" };
    case "scheduled":  return { label: "Scheduled", color: BLUE,   bg: "#e3f2fd" };
    case "pending":
    case "proposed":   return { label: "Pending",   color: ORANGE, bg: "#fff3e0" };
    case "cancelled":  return { label: "Cancelled", color: GRAY,   bg: "#f5f5f5" };
    case "no_show":
    case "no-show":    return { label: "No-show",   color: GRAY,   bg: "#f5f5f5" };
    default:           return { label: status,      color: GRAY,   bg: "#f5f5f5" };
  }
}

function InfoRow({ icon, label, value }: { icon: string; label: string; value?: string }) {
  if (!value) return null;
  return (
    <View style={s.infoRow}>
      <Ionicons name={icon as any} size={15} color="#888" style={{ width: 22 }} />
      <Text style={s.infoLabel}>{label}</Text>
      <Text style={s.infoValue}>{value}</Text>
    </View>
  );
}

interface Props {
  visible: boolean;
  appointment: Appointment | null;
  onClose: () => void;
}

export default function AppointmentDetailModal({ visible, appointment: appt, onClose }: Props) {
  if (!appt) return null;

  const typeIdx  = getTypeIdx(appt);
  const sc       = statusCfg(appt.status);
  const initials = (appt.doctor_name ?? "D").trim().split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
  const ref      = appt.appointment_ref ?? ("APMT" + String(appt.id).padStart(10, "0"));

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.overlay}>
        <View style={s.modal}>

          {/* ── Header ─────────────────────────────── */}
          <View style={s.titleRow}>
            <Text style={s.title}>Appointment Details</Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Ionicons name="close" size={22} color="#666" />
            </TouchableOpacity>
          </View>

          {/* ── Ref + Status ────────────────────────── */}
          <View style={s.refRow}>
            <Text style={s.refTxt}>{ref}</Text>
            <View style={[s.badge, { backgroundColor: sc.bg }]}>
              <Text style={[s.badgeTxt, { color: sc.color }]}>{sc.label}</Text>
            </View>
          </View>

          {/* ── Booking type tabs (non-interactive, showing which type) ── */}
          <View style={s.typeTabs}>
            {TYPE_TABS.map((t, i) => (
              <View
                key={i}
                style={[s.typeTab, i === typeIdx && s.typeTabActive]}
              >
                <Ionicons name={TYPE_ICONS[i]} size={13} color={i === typeIdx ? BLUE : "#aaa"} />
                <Text style={[s.typeTabTxt, i === typeIdx && s.typeTabTxtActive]}>{t}</Text>
              </View>
            ))}
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>

            {/* ── Doctor card ─────────────────────────── */}
            <View style={s.docCard}>
              <View style={s.docAvatar}>
                <Text style={s.docAvatarTxt}>{initials}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.docName}>{appt.doctor_name ?? "Doctor"}</Text>
                {!!appt.department_name && (
                  <Text style={s.docSub}>{appt.department_name}</Text>
                )}
                {!!appt.hospital_name && (
                  <View style={s.locRow}>
                    <Ionicons name="business-outline" size={12} color="#888" />
                    <Text style={s.locTxt}>{appt.hospital_name}</Text>
                  </View>
                )}
                <View style={[s.typePill, { backgroundColor: typeIdx === 2 ? "#e3f2fd" : "#f3e8ff" }]}>
                  <Ionicons name={TYPE_ICONS[typeIdx]} size={11} color={typeIdx === 2 ? BLUE : PURPLE} />
                  <Text style={[s.typePillTxt, { color: typeIdx === 2 ? BLUE : PURPLE }]}>
                    {typeIdx === 0 ? "Direct Doctor" : typeIdx === 1 ? "Via Hospital" : "Video Consultation"}
                  </Text>
                </View>
              </View>
            </View>

            {/* ── Date & Time ─────────────────────────── */}
            <View style={s.sectionCard}>
              <View style={s.sectionHdr}>
                <Ionicons name="calendar-outline" size={16} color={BLUE} />
                <Text style={s.sectionTitle}>Date & Time</Text>
              </View>
              <Text style={s.dateVal}>{fmtDateTime(appt.appointment_date)}</Text>
            </View>

            {/* ── Details ─────────────────────────────── */}
            <View style={s.sectionCard}>
              <View style={s.sectionHdr}>
                <Ionicons name="information-circle-outline" size={16} color={BLUE} />
                <Text style={s.sectionTitle}>Details</Text>
              </View>
              <InfoRow icon="medical-outline"   label="Type"       value={appt.type ?? "Consultation"} />
              <InfoRow icon="chatbox-outline"   label="Reason"     value={appt.reason} />
              <InfoRow icon="document-outline"  label="Notes"      value={appt.notes} />
              <InfoRow icon="id-card-outline"   label="Ref"        value={ref} />
            </View>

          </ScrollView>

          {/* ── Footer ──────────────────────────────── */}
          <View style={s.footer}>
            <TouchableOpacity style={s.closeBtn} onPress={onClose} activeOpacity={0.8}>
              <Text style={s.closeBtnTxt}>CLOSE</Text>
            </TouchableOpacity>
          </View>

        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay:       { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "center", alignItems: "center" },
  modal:         { width: "92%", maxWidth: 500, maxHeight: "85%", backgroundColor: "#fff", borderRadius: 12, overflow: "hidden", flexDirection: "column" },

  titleRow:      { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 18, paddingTop: 18, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: "#f0f0f0" },
  title:         { fontSize: 18, fontWeight: "700", color: "#222" },

  refRow:        { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 18, paddingVertical: 10 },
  refTxt:        { fontSize: 13, color: "#555", fontFamily: "monospace" },
  badge:         { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3 },
  badgeTxt:      { fontSize: 12, fontWeight: "700" },

  // Type tabs — row of 3, non-interactive
  typeTabs:      { flexDirection: "row", borderTopWidth: 1, borderBottomWidth: 1, borderColor: "#e8e8e8" },
  typeTab:       { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 10, gap: 4, borderRightWidth: 1, borderRightColor: "#e8e8e8" },
  typeTabActive: { backgroundColor: "#e8f0fe" },
  typeTabTxt:    { fontSize: 9, fontWeight: "600", color: "#aaa", textTransform: "uppercase" },
  typeTabTxtActive: { color: BLUE },

  // Doctor card
  docCard:       { flexDirection: "row", alignItems: "flex-start", margin: 12, padding: 14, backgroundColor: "#fff", borderRadius: 10, borderWidth: 2, borderColor: BLUE, gap: 12 },
  docAvatar:     { width: 48, height: 48, borderRadius: 24, backgroundColor: "#d0d5dd", alignItems: "center", justifyContent: "center" },
  docAvatarTxt:  { fontSize: 18, fontWeight: "700", color: "#555" },
  docName:       { fontSize: 15, fontWeight: "700", color: "#222", marginBottom: 2 },
  docSub:        { fontSize: 12, color: "#888", marginBottom: 4 },
  locRow:        { flexDirection: "row", alignItems: "center", gap: 3, marginBottom: 6 },
  locTxt:        { fontSize: 11, color: "#888" },
  typePill:      { flexDirection: "row", alignItems: "center", gap: 3, alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  typePillTxt:   { fontSize: 10, fontWeight: "600" },

  // Section cards
  sectionCard:   { marginHorizontal: 12, marginBottom: 10, padding: 14, backgroundColor: "#f9f9fb", borderRadius: 10 },
  sectionHdr:    { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 10 },
  sectionTitle:  { fontSize: 13, fontWeight: "700", color: "#333" },
  dateVal:       { fontSize: 15, fontWeight: "600", color: "#222" },

  infoRow:       { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  infoLabel:     { fontSize: 12, color: "#888", width: 60 },
  infoValue:     { fontSize: 12, color: "#333", flex: 1, fontWeight: "500" },

  footer:        { paddingHorizontal: 18, paddingVertical: 14, borderTopWidth: 1, borderTopColor: "#f0f0f0" },
  closeBtn:      { backgroundColor: "#f0f0f0", borderRadius: 8, paddingVertical: 11, alignItems: "center" },
  closeBtnTxt:   { fontSize: 13, fontWeight: "700", color: "#555" },
});
