import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import api from "../api/client";
import { getMyProfile } from "../api/patients";

const BLUE  = "#1976d2";
const RED   = "#c62828";

interface Doctor {
  id: number;
  name: string;
  specialization?: string;
  city?: string;
  consultation_fee?: number;
}

interface TimeSlot {
  time: string;
  isoTime: string;
  available: boolean;
}

interface Props {
  visible: boolean;
  onClose: () => void;
  onBooked?: () => void;
}

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const DAY_LABELS = ["S","M","T","W","T","F","S"];
const TYPE_TABS = ["DIRECT DOCTOR","VIA HOSPITAL & DEPT","VIDEO CONSULTATION"];
const TYPE_ICONS = ["person-outline","business-outline","videocam-outline"];

export default function BookAppointmentModal({ visible, onClose, onBooked }: Props) {
  const [step, setStep] = useState(1);
  const [bookingTypeIdx, setBookingTypeIdx] = useState(0);

  // Step 1
  const [doctors, setDoctors]       = useState<Doctor[]>([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [search, setSearch]         = useState("");
  const [selectedDoc, setSelectedDoc] = useState<Doctor | null>(null);

  // Step 2
  const [calMonth, setCalMonth]         = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [slots, setSlots]               = useState<TimeSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);

  // Step 3
  const [reason, setReason]   = useState("");
  const [booking, setBooking] = useState(false);

  // Load doctors list
  useEffect(() => {
    if (!visible) return;
    setDocsLoading(true);
    api.get("/providers/public-doctors")
      .then((r: any) => setDoctors(r.data.providers ?? []))
      .catch(() => setDoctors([]))
      .finally(() => setDocsLoading(false));
  }, [visible]);

  // Load time slots when date chosen
  useEffect(() => {
    if (!selectedDoc || !selectedDate) return;
    setSlotsLoading(true);
    const y  = selectedDate.getFullYear();
    const mo = String(selectedDate.getMonth() + 1).padStart(2, "0");
    const d  = String(selectedDate.getDate()).padStart(2, "0");
    api.get(`/appointments/available-slots?providerId=${selectedDoc.id}&date=${y}-${mo}-${d}`)
      .then((r: any) => setSlots(r.data.slots ?? []))
      .catch(() => setSlots([]))
      .finally(() => setSlotsLoading(false));
  }, [selectedDoc, selectedDate]);

  const filteredDocs = useMemo(() => {
    if (!search.trim()) return doctors;
    const q = search.toLowerCase();
    return doctors.filter(
      (d) => d.name.toLowerCase().includes(q) || (d.specialization ?? "").toLowerCase().includes(q)
    );
  }, [doctors, search]);

  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const calDays = useMemo(() => {
    const y = calMonth.getFullYear();
    const m = calMonth.getMonth();
    const firstDay = new Date(y, m, 1).getDay();
    const lastDate = new Date(y, m + 1, 0).getDate();
    const cells: (Date | null)[] = Array(firstDay).fill(null);
    for (let i = 1; i <= lastDate; i++) cells.push(new Date(y, m, i));
    return cells;
  }, [calMonth]);

  const reset = useCallback(() => {
    setStep(1);
    setBookingTypeIdx(0);
    setSearch("");
    setSelectedDoc(null);
    setSelectedDate(null);
    setSlots([]);
    setSelectedSlot(null);
    setReason("");
  }, []);

  const handleClose = useCallback(() => {
    reset();
    onClose();
  }, [reset, onClose]);

  const handleBook = useCallback(async () => {
    if (!selectedDoc || !selectedSlot) return;
    setBooking(true);
    try {
      const profile = await getMyProfile().catch(() => null);
      if (!profile?.id) throw new Error("Could not get patient ID. Please log in again.");
      const apptType = bookingTypeIdx === 2 ? "video" : "consultation";
      await api.post("/appointments", {
        patientId: profile.id,
        doctorId:  selectedDoc.id,
        appointmentDate: selectedSlot.isoTime,
        type: apptType,
        reason: reason.trim() || undefined,
      });
      Alert.alert(
        "Appointment Booked!",
        `Your ${apptType} with ${selectedDoc.name} on ${MONTHS[selectedDate!.getMonth()]} ${selectedDate!.getDate()} at ${selectedSlot.time} has been requested.`,
        [{ text: "OK", onPress: () => { handleClose(); onBooked?.(); } }]
      );
    } catch (e: any) {
      Alert.alert("Booking Failed", e?.response?.data?.error || e.message || "Please try again.");
    } finally {
      setBooking(false);
    }
  }, [selectedDoc, selectedSlot, reason, bookingTypeIdx, selectedDate, handleClose, onBooked]);

  if (!visible) return null;

  const canNext1 = bookingTypeIdx === 0 && !!selectedDoc;
  const canNext2 = !!selectedSlot;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <View style={s.overlay}>
        <View style={s.modal}>

          {/* Title */}
          <Text style={s.title}>Book Appointment</Text>

          {/* Step indicator */}
          <View style={s.stepsRow}>
            {[1, 2, 3].map((n) => (
              <React.Fragment key={n}>
                {n > 1 && (
                  <View style={[s.stepLine, step >= n && s.stepLineActive]} />
                )}
                <View style={s.stepDotWrap}>
                  <View style={[s.stepDot, step >= n && s.stepDotActive]}>
                    <Text style={[s.stepDotTxt, step >= n && s.stepDotTxtActive]}>{n}</Text>
                  </View>
                  <Text style={s.stepLabel}>
                    {n === 1 ? "Select Doctor" : n === 2 ? "Pick Date & Time" : "Confirm"}
                  </Text>
                </View>
              </React.Fragment>
            ))}
          </View>

          {/* ---- STEP 1: Select Doctor ---- */}
          {step === 1 && (
            <View style={{ flex: 1 }}>
              {/* Booking type tabs */}
              <View style={s.typeTabs}>
                {TYPE_TABS.map((t, i) => (
                  <TouchableOpacity
                    key={i}
                    style={[s.typeTab, bookingTypeIdx === i && s.typeTabActive]}
                    onPress={() => { setBookingTypeIdx(i); setSelectedDoc(null); }}
                    activeOpacity={0.8}
                  >
                    <Ionicons name={TYPE_ICONS[i] as any} size={13} color={bookingTypeIdx === i ? BLUE : "#888"} />
                    <Text style={[s.typeTabTxt, bookingTypeIdx === i && s.typeTabTxtActive]}>{t}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {bookingTypeIdx !== 0 ? (
                <View style={s.centerBox}>
                  <Ionicons name="construct-outline" size={40} color="#ccc" />
                  <Text style={s.comingSoonTxt}>Coming soon</Text>
                </View>
              ) : (
                <>
                  {/* Search */}
                  <View style={s.searchRow}>
                    <Ionicons name="search" size={15} color="#aaa" />
                    <TextInput
                      style={s.searchInput}
                      placeholder="Search doctor by name or specialization..."
                      placeholderTextColor="#bbb"
                      value={search}
                      onChangeText={setSearch}
                    />
                  </View>

                  {/* Doctor grid */}
                  {docsLoading ? (
                    <View style={s.centerBox}>
                      <ActivityIndicator size="large" color={BLUE} />
                    </View>
                  ) : (
                    <ScrollView style={s.docScroll} showsVerticalScrollIndicator>
                      <View style={s.docGrid}>
                        {filteredDocs.map((doc) => {
                          const initial  = doc.name.charAt(0).toUpperCase();
                          const isSel    = selectedDoc?.id === doc.id;
                          return (
                            <TouchableOpacity
                              key={doc.id}
                              style={[s.docCard, isSel && s.docCardSelected]}
                              onPress={() => setSelectedDoc(doc)}
                              activeOpacity={0.8}
                            >
                              <View style={[s.docAvatar, isSel && { backgroundColor: BLUE }]}>
                                <Text style={[s.docInitial, isSel && { color: "#fff" }]}>{initial}</Text>
                              </View>
                              <Text style={[s.docName, isSel && { color: BLUE }]} numberOfLines={2}>{doc.name}</Text>
                              {!!doc.specialization && (
                                <Text style={s.docSpec} numberOfLines={1}>{doc.specialization}</Text>
                              )}
                              {!!doc.city && (
                                <View style={{ flexDirection: "row", alignItems: "center", marginTop: 3, gap: 2 }}>
                                  <Ionicons name="location" size={10} color="#e53935" />
                                  <Text style={s.docCity} numberOfLines={1}>{doc.city}</Text>
                                </View>
                              )}
                            </TouchableOpacity>
                          );
                        })}
                        {filteredDocs.length === 0 && (
                          <Text style={[s.noResults, { marginLeft: 8 }]}>No doctors found</Text>
                        )}
                      </View>
                    </ScrollView>
                  )}
                </>
              )}
            </View>
          )}

          {/* ---- STEP 2: Pick Date & Time ---- */}
          {step === 2 && (
            <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
              {/* Month nav */}
              <View style={s.calHeader}>
                <TouchableOpacity onPress={() => setCalMonth((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}>
                  <Ionicons name="chevron-back" size={20} color={BLUE} />
                </TouchableOpacity>
                <Text style={s.calMonthTxt}>{MONTHS[calMonth.getMonth()]} {calMonth.getFullYear()}</Text>
                <TouchableOpacity onPress={() => setCalMonth((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}>
                  <Ionicons name="chevron-forward" size={20} color={BLUE} />
                </TouchableOpacity>
              </View>

              {/* Day headers */}
              <View style={s.calWeek}>
                {DAY_LABELS.map((d, i) => (
                  <Text key={i} style={s.calDayLabel}>{d}</Text>
                ))}
              </View>

              {/* Calendar cells */}
              <View style={s.calGrid}>
                {calDays.map((d, i) => {
                  if (!d) return <View key={i} style={s.calCell} />;
                  const isPast = d < today;
                  const isSel  = selectedDate ? d.toDateString() === selectedDate.toDateString() : false;
                  return (
                    <TouchableOpacity
                      key={i}
                      style={[s.calCell, isSel && s.calCellSel, isPast && s.calCellPast]}
                      disabled={isPast}
                      onPress={() => { setSelectedDate(d); setSelectedSlot(null); }}
                      activeOpacity={0.7}
                    >
                      <Text style={[s.calCellTxt, isSel && s.calCellTxtSel, isPast && { color: "#ccc" }]}>
                        {d.getDate()}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Time slots */}
              {selectedDate && (
                <View style={s.slotsSection}>
                  <Text style={s.slotsSectionTitle}>
                    Available times - {MONTHS[selectedDate.getMonth()]} {selectedDate.getDate()}
                  </Text>
                  {slotsLoading ? (
                    <ActivityIndicator color={BLUE} style={{ marginTop: 10 }} />
                  ) : slots.filter((sl) => sl.available).length === 0 ? (
                    <Text style={s.noResults}>No slots available</Text>
                  ) : (
                    <View style={s.slotsGrid}>
                      {slots.filter((sl) => sl.available).map((sl, i) => {
                        const isSel = selectedSlot?.time === sl.time;
                        return (
                          <TouchableOpacity
                            key={i}
                            style={[s.slotBtn, isSel && s.slotBtnSel]}
                            onPress={() => setSelectedSlot(sl)}
                            activeOpacity={0.8}
                          >
                            <Text style={[s.slotTxt, isSel && s.slotTxtSel]}>{sl.time}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}
                </View>
              )}
            </ScrollView>
          )}

          {/* ---- STEP 3: Confirm ---- */}
          {step === 3 && (
            <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
              <View style={s.confirmCard}>
                {[
                  { label: "Doctor",         value: selectedDoc?.name ?? "" },
                  { label: "Specialization", value: selectedDoc?.specialization ?? "" },
                  { label: "Date",           value: selectedDate ? `${MONTHS[selectedDate.getMonth()]} ${selectedDate.getDate()}, ${selectedDate.getFullYear()}` : "" },
                  { label: "Time",           value: selectedSlot?.time ?? "" },
                  { label: "Type",           value: bookingTypeIdx === 2 ? "Video Consultation" : "Consultation" },
                ].filter((r) => !!r.value).map((r, i) => (
                  <View key={i} style={s.confirmRow}>
                    <Text style={s.confirmLabel}>{r.label}</Text>
                    <Text style={s.confirmValue}>{r.value}</Text>
                  </View>
                ))}
              </View>

              <Text style={s.reasonLabel}>Reason / Chief Complaint (optional)</Text>
              <TextInput
                style={s.reasonInput}
                multiline
                numberOfLines={3}
                placeholder="Describe your symptoms or reason for visit..."
                placeholderTextColor="#bbb"
                value={reason}
                onChangeText={setReason}
              />
            </ScrollView>
          )}

          {/* Footer */}
          <View style={s.footer}>
            <TouchableOpacity
              style={s.cancelBtn}
              onPress={step === 1 ? handleClose : () => setStep((n) => n - 1)}
              activeOpacity={0.8}
            >
              <Text style={s.cancelTxt}>{step === 1 ? "CANCEL" : "BACK"}</Text>
            </TouchableOpacity>

            {step < 3 ? (
              <TouchableOpacity
                style={[s.nextBtn, (step === 1 && !canNext1) || (step === 2 && !canNext2) ? s.nextBtnDisabled : null]}
                disabled={(step === 1 && !canNext1) || (step === 2 && !canNext2)}
                onPress={() => setStep((n) => n + 1)}
                activeOpacity={0.8}
              >
                <Text style={s.nextTxt}>NEXT  -&gt;</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[s.nextBtn, booking && s.nextBtnDisabled]}
                disabled={booking}
                onPress={handleBook}
                activeOpacity={0.8}
              >
                {booking
                  ? <ActivityIndicator size="small" color="#fff" />
                  : <Text style={s.nextTxt}>CONFIRM</Text>
                }
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay:          { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", alignItems: "center", padding: 12 },
  modal:            { width: "100%", maxWidth: 520, backgroundColor: "#fff", borderRadius: 12, padding: 20, maxHeight: "90%", flex: 0, flexShrink: 1 },

  title:            { fontSize: 18, fontWeight: "800", color: "#222", marginBottom: 16, textAlign: "center" },

  // Step indicator
  stepsRow:         { flexDirection: "row", alignItems: "flex-start", marginBottom: 18 },
  stepDotWrap:      { alignItems: "center", width: 70 },
  stepDot:          { width: 28, height: 28, borderRadius: 14, backgroundColor: "#e0e0e0", alignItems: "center", justifyContent: "center" },
  stepDotActive:    { backgroundColor: BLUE },
  stepDotTxt:       { fontSize: 13, fontWeight: "700", color: "#aaa" },
  stepDotTxtActive: { color: "#fff" },
  stepLabel:        { fontSize: 10, color: "#888", marginTop: 4, textAlign: "center" },
  stepLine:         { flex: 1, height: 2, backgroundColor: "#e0e0e0", marginTop: 13 },
  stepLineActive:   { backgroundColor: BLUE },

  // Type tabs
  typeTabs:         { flexDirection: "row", gap: 6, marginBottom: 12 },
  typeTab:          { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, paddingVertical: 8, borderRadius: 6, borderWidth: 1, borderColor: "#ddd", backgroundColor: "#fafafa" },
  typeTabActive:    { borderColor: BLUE, backgroundColor: "#e3f2fd" },
  typeTabTxt:       { fontSize: 9, fontWeight: "700", color: "#888", textAlign: "center" },
  typeTabTxtActive: { color: BLUE },

  centerBox:        { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 32 },
  comingSoonTxt:    { fontSize: 15, color: "#bbb", marginTop: 10, fontWeight: "600" },

  // Search
  searchRow:        { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "#ddd", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, marginBottom: 10, gap: 8 },
  searchInput:      { flex: 1, fontSize: 13, color: "#333", padding: 0 },

  // Doctor grid
  docScroll:        { maxHeight: 260 },
  docGrid:          { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  docCard:          { width: "47%", borderWidth: 1, borderColor: "#e0e0e0", borderRadius: 10, padding: 10, backgroundColor: "#fff" },
  docCardSelected:  { borderColor: BLUE, backgroundColor: "#e3f2fd" },
  docAvatar:        { width: 36, height: 36, borderRadius: 18, backgroundColor: "#e0e0e0", alignItems: "center", justifyContent: "center", marginBottom: 6 },
  docInitial:       { fontSize: 16, fontWeight: "800", color: "#555" },
  docName:          { fontSize: 12, fontWeight: "700", color: "#222", lineHeight: 16 },
  docSpec:          { fontSize: 11, color: "#888", marginTop: 2 },
  docCity:          { fontSize: 10, color: "#888" },
  noResults:        { fontSize: 13, color: "#aaa", marginTop: 12, marginBottom: 8 },

  // Calendar
  calHeader:        { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10, paddingHorizontal: 4 },
  calMonthTxt:      { fontSize: 14, fontWeight: "700", color: "#222" },
  calWeek:          { flexDirection: "row", marginBottom: 4 },
  calDayLabel:      { flex: 1, textAlign: "center", fontSize: 11, fontWeight: "700", color: "#888" },
  calGrid:          { flexDirection: "row", flexWrap: "wrap" },
  calCell:          { width: "14.28%", aspectRatio: 1, alignItems: "center", justifyContent: "center" },
  calCellSel:       { backgroundColor: BLUE, borderRadius: 20 },
  calCellPast:      { opacity: 0.4 },
  calCellTxt:       { fontSize: 12, color: "#333" },
  calCellTxtSel:    { color: "#fff", fontWeight: "700" },

  // Slots
  slotsSection:     { marginTop: 14 },
  slotsSectionTitle:{ fontSize: 13, fontWeight: "700", color: "#333", marginBottom: 8 },
  slotsGrid:        { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  slotBtn:          { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 6, borderWidth: 1, borderColor: "#ddd" },
  slotBtnSel:       { backgroundColor: BLUE, borderColor: BLUE },
  slotTxt:          { fontSize: 12, color: "#444", fontWeight: "600" },
  slotTxtSel:       { color: "#fff" },

  // Confirm
  confirmCard:      { backgroundColor: "#f5f5f5", borderRadius: 10, padding: 14, marginBottom: 14 },
  confirmRow:       { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: "#ebebeb" },
  confirmLabel:     { fontSize: 12, color: "#888", fontWeight: "600" },
  confirmValue:     { fontSize: 12, color: "#222", fontWeight: "700", maxWidth: "60%", textAlign: "right" },
  reasonLabel:      { fontSize: 13, fontWeight: "700", color: "#444", marginBottom: 6 },
  reasonInput:      { borderWidth: 1, borderColor: "#ddd", borderRadius: 8, padding: 10, fontSize: 13, color: "#333", textAlignVertical: "top", minHeight: 72 },

  // Footer
  footer:           { flexDirection: "row", justifyContent: "space-between", marginTop: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: "#eee" },
  cancelBtn:        { paddingHorizontal: 18, paddingVertical: 10 },
  cancelTxt:        { fontSize: 13, fontWeight: "700", color: "#888" },
  nextBtn:          { backgroundColor: BLUE, borderRadius: 8, paddingHorizontal: 22, paddingVertical: 10, flexDirection: "row", alignItems: "center" },
  nextBtnDisabled:  { backgroundColor: "#bdbdbd" },
  nextTxt:          { fontSize: 13, fontWeight: "800", color: "#fff" },
});