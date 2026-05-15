import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Dimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import api from "../api/client";
import { getMyProfile } from "../api/patients";

const BLUE  = "#1976d2";
const GRAY  = "#616161";
const { height: SCREEN_H } = Dimensions.get("window");

/* ── Shared types ─────────────────────────────────────────── */
interface Doctor {
  id: number;
  name: string;
  specialization?: string;
  city?: string;
  consultation_fee?: number;
  online_status?: boolean;
}
interface Hospital {
  id: number;
  name: string;
  city?: string;
}
interface Department {
  id: number;
  name: string;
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

const MONTHS     = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const DAY_LABELS = ["S","M","T","W","T","F","S"];
const TYPE_TABS: { label: string; icon: any }[] = [
  { label: "DIRECT DOCTOR",       icon: "person-outline"   },
  { label: "VIA HOSPITAL & DEPT", icon: "business-outline" },
  { label: "VIDEO CONSULTATION",  icon: "videocam-outline" },
];
const STEP_LABELS = ["Select Doctor", "Pick Date & Time", "Confirm"];

/* ══════════════════════════════════════════════════════════ */
export default function BookAppointmentModal({ visible, onClose, onBooked }: Props) {
  const [step,    setStep]    = useState(1);
  const [typeIdx, setTypeIdx] = useState(0);

  /* ── Direct Doctor (tab 0) ── */
  const [allDocs,     setAllDocs]     = useState<Doctor[]>([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [search,      setSearch]      = useState("");
  const [selectedDoc, setSelectedDoc] = useState<Doctor | null>(null);

  /* ── Via Hospital (tab 1) ── */
  const [hospitals,     setHospitals]     = useState<Hospital[]>([]);
  const [hospsLoading,  setHospsLoading]  = useState(false);
  const [selectedHosp,  setSelectedHosp]  = useState<Hospital | null>(null);
  const [hospOpen,      setHospOpen]      = useState(false);

  const [departments,   setDepartments]   = useState<Department[]>([]);
  const [deptsLoading,  setDeptsLoading]  = useState(false);
  const [selectedDept,  setSelectedDept]  = useState<Department | null>(null);
  const [deptOpen,      setDeptOpen]      = useState(false);

  const [deptDocs,      setDeptDocs]      = useState<Doctor[]>([]);
  const [deptDocsLoad,  setDeptDocsLoad]  = useState(false);
  const [selectedDeptDoc, setSelectedDeptDoc] = useState<Doctor | null>(null);
  const [deptDocOpen,   setDeptDocOpen]   = useState(false);

  /* ── Video Consultation (tab 2) ── */
  const [onlineDocs,     setOnlineDocs]     = useState<Doctor[]>([]);
  const [onlineLoading,  setOnlineLoading]  = useState(false);
  const [videoSearch,    setVideoSearch]    = useState("");
  const [selectedVideo,  setSelectedVideo]  = useState<Doctor | null>(null);

  /* ── Step 2 ── */
  const [calMonth,     setCalMonth]     = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [slots,        setSlots]        = useState<TimeSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);

  /* ── Step 3 ── */
  const [reason,  setReason]  = useState("");
  const [booking, setBooking] = useState(false);

  /* ── Computed "active" doctor across tabs ─────────────── */
  const activeDoctor: Doctor | null =
    typeIdx === 0 ? selectedDoc :
    typeIdx === 1 ? selectedDeptDoc :
    selectedVideo;

  /* ── Load direct doctors ──────────────────────────────── */
  useEffect(() => {
    if (!visible || allDocs.length) return;
    setDocsLoading(true);
    api.get("/providers/public-doctors")
      .then((r: any) => setAllDocs(r.data.providers ?? []))
      .catch(() => setAllDocs([]))
      .finally(() => setDocsLoading(false));
  }, [visible]);

  /* ── Load hospitals ───────────────────────────────────── */
  useEffect(() => {
    if (!visible || hospitals.length) return;
    setHospsLoading(true);
    api.get("/providers/directory")
      .then((r: any) => {
        const all: any[] = r.data.providers ?? [];
        setHospitals(all.filter(p => p.type === "hospital"));
      })
      .catch(() => setHospitals([]))
      .finally(() => setHospsLoading(false));
  }, [visible]);

  /* ── Load departments when hospital selected ──────────── */
  useEffect(() => {
    if (!selectedHosp) return;
    setDepartments([]); setSelectedDept(null); setDeptDocs([]); setSelectedDeptDoc(null);
    setDeptsLoading(true);
    api.get(`/departments?hospitalId=${selectedHosp.id}`)
      .then((r: any) => setDepartments(r.data.departments ?? []))
      .catch(() => setDepartments([]))
      .finally(() => setDeptsLoading(false));
  }, [selectedHosp]);

  /* ── Load doctors when department selected ────────────── */
  useEffect(() => {
    if (!selectedDept) return;
    setDeptDocs([]); setSelectedDeptDoc(null);
    setDeptDocsLoad(true);
    api.get(`/providers?type=doctor&departmentId=${selectedDept.id}`)
      .then((r: any) => setDeptDocs(r.data.providers ?? []))
      .catch(() => setDeptDocs([]))
      .finally(() => setDeptDocsLoad(false));
  }, [selectedDept]);

  /* ── Load online doctors ──────────────────────────────── */
  useEffect(() => {
    if (!visible || typeIdx !== 2) return;
    setOnlineLoading(true);
    api.get("/providers/online?type=doctor")
      .then((r: any) => setOnlineDocs(r.data.providers ?? []))
      .catch(() => setOnlineDocs([]))
      .finally(() => setOnlineLoading(false));
  }, [visible, typeIdx]);

  /* ── Load time slots ──────────────────────────────────── */
  useEffect(() => {
    if (!activeDoctor || !selectedDate) return;
    setSlotsLoading(true);
    const y  = selectedDate.getFullYear();
    const mo = String(selectedDate.getMonth() + 1).padStart(2, "0");
    const d  = String(selectedDate.getDate()).padStart(2, "0");
    api.get(`/appointments/available-slots?providerId=${activeDoctor.id}&date=${y}-${mo}-${d}`)
      .then((r: any) => setSlots(r.data.slots ?? []))
      .catch(() => setSlots([]))
      .finally(() => setSlotsLoading(false));
  }, [activeDoctor, selectedDate]);

  /* ── Derived ──────────────────────────────────────────── */
  const filteredDocs = useMemo(() => {
    if (!search.trim()) return allDocs;
    const q = search.toLowerCase();
    return allDocs.filter(d =>
      d.name.toLowerCase().includes(q) ||
      (d.specialization ?? "").toLowerCase().includes(q)
    );
  }, [allDocs, search]);

  const filteredOnline = useMemo(() => {
    if (!videoSearch.trim()) return onlineDocs;
    const q = videoSearch.toLowerCase();
    return onlineDocs.filter(d =>
      d.name.toLowerCase().includes(q) ||
      (d.specialization ?? "").toLowerCase().includes(q)
    );
  }, [onlineDocs, videoSearch]);

  const today = useMemo(() => {
    const d = new Date(); d.setHours(0, 0, 0, 0); return d;
  }, []);

  const calDays = useMemo(() => {
    const y = calMonth.getFullYear(), m = calMonth.getMonth();
    const cells: (Date | null)[] = Array(new Date(y, m, 1).getDay()).fill(null);
    for (let i = 1; i <= new Date(y, m + 1, 0).getDate(); i++) cells.push(new Date(y, m, i));
    return cells;
  }, [calMonth]);

  /* ── Handlers ─────────────────────────────────────────── */
  const reset = useCallback(() => {
    setStep(1); setTypeIdx(0);
    setSearch(""); setSelectedDoc(null);
    setSelectedHosp(null); setSelectedDept(null); setSelectedDeptDoc(null);
    setHospOpen(false); setDeptOpen(false); setDeptDocOpen(false);
    setVideoSearch(""); setSelectedVideo(null);
    setSelectedDate(null); setSlots([]); setSelectedSlot(null); setReason("");
  }, []);

  const handleClose = useCallback(() => { reset(); onClose(); }, [reset, onClose]);

  const handleBook = useCallback(async () => {
    if (!activeDoctor || !selectedSlot) return;
    setBooking(true);
    try {
      const profile = await getMyProfile().catch(() => null);
      if (!profile?.id) throw new Error("Could not get patient ID. Please log in again.");
      const apptType = typeIdx === 2 ? "video" : "consultation";
      await api.post("/appointments", {
        patientId:       profile.id,
        doctorId:        activeDoctor.id,
        appointmentDate: selectedSlot.isoTime,
        type:            apptType,
        departmentId:    typeIdx === 1 ? selectedDept?.id : undefined,
        hospitalId:      typeIdx === 1 ? selectedHosp?.id : undefined,
        reason:          reason.trim() || undefined,
      });
      Alert.alert(
        "Appointment Booked!",
        `Your ${apptType} with ${activeDoctor.name} on ${MONTHS[selectedDate!.getMonth()]} ${selectedDate!.getDate()} at ${selectedSlot.time} has been confirmed.`,
        [{ text: "OK", onPress: () => { handleClose(); onBooked?.(); } }]
      );
    } catch (e: any) {
      Alert.alert("Booking Failed", e?.response?.data?.error || e.message || "Please try again.");
    } finally {
      setBooking(false);
    }
  }, [activeDoctor, selectedSlot, reason, typeIdx, selectedDate, selectedDept, selectedHosp, handleClose, onBooked]);

  /* ── Can advance ──────────────────────────────────────── */
  const canGoNext = step === 1 ? !!activeDoctor : step === 2 ? !!selectedSlot : true;

  if (!visible) return null;

  /* ════════════════════════════════════════════════════════ */
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <View style={s.overlay}>
        <View style={s.sheet}>

          {/* ── Fixed header ──────────────────────────── */}
          <View style={s.header}>
            <Text style={s.headerTitle}>Book Appointment</Text>
            <View style={s.stepsRow}>
              {[1, 2, 3].map((n, i) => (
                <React.Fragment key={n}>
                  {i > 0 && <View style={[s.stepLine, step >= n && s.stepLineActive]} />}
                  <View style={s.stepWrap}>
                    <View style={[s.stepDot, step >= n && s.stepDotActive]}>
                      <Text style={[s.stepDotTxt, step >= n && s.stepDotTxtActive]}>{n}</Text>
                    </View>
                    <Text style={[s.stepLabel, step === n && s.stepLabelActive]}>
                      {STEP_LABELS[i]}
                    </Text>
                  </View>
                </React.Fragment>
              ))}
            </View>
          </View>

          {/* ── Scrollable body ───────────────────────── */}
          <View style={s.body}>

            {/* ════ STEP 1 ════ */}
            {step === 1 && (
              <View style={s.stepContent}>

                {/* Booking type tabs */}
                <View style={s.typeTabs}>
                  {TYPE_TABS.map((t, i) => (
                    <TouchableOpacity
                      key={i}
                      style={[s.typeTab, typeIdx === i && s.typeTabActive]}
                      onPress={() => {
                        setTypeIdx(i);
                        setSelectedDoc(null);
                        setSelectedDeptDoc(null);
                        setSelectedVideo(null);
                      }}
                      activeOpacity={0.8}
                    >
                      <Ionicons name={t.icon} size={13} color={typeIdx === i ? BLUE : "#888"} />
                      <Text style={[s.typeTabTxt, typeIdx === i && s.typeTabTxtActive]}
                            numberOfLines={2}>{t.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* ─── Direct Doctor ─── */}
                {typeIdx === 0 && (
                  <>
                    <View style={s.searchBox}>
                      <Ionicons name="search" size={15} color="#aaa" />
                      <TextInput
                        style={s.searchInput}
                        placeholder="Search doctor by name or specialization..."
                        placeholderTextColor="#bbb"
                        value={search}
                        onChangeText={setSearch}
                      />
                      {!!search && (
                        <TouchableOpacity onPress={() => setSearch("")}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                          <Ionicons name="close-circle" size={16} color="#bbb" />
                        </TouchableOpacity>
                      )}
                    </View>

                    {docsLoading ? (
                      <View style={s.placeholder}>
                        <ActivityIndicator size="large" color={BLUE} />
                        <Text style={s.placeholderSub}>Loading doctors...</Text>
                      </View>
                    ) : (
                      <FlatList
                        data={filteredDocs}
                        keyExtractor={d => String(d.id)}
                        numColumns={2}
                        columnWrapperStyle={{ gap: 10 }}
                        contentContainerStyle={{ gap: 10, paddingBottom: 8 }}
                        showsVerticalScrollIndicator
                        ListEmptyComponent={<Text style={s.emptyTxt}>No doctors found</Text>}
                        renderItem={({ item: doc }) => {
                          const isSel = selectedDoc?.id === doc.id;
                          return (
                            <TouchableOpacity
                              style={[s.docCard, isSel && s.docCardSel]}
                              onPress={() => setSelectedDoc(doc)}
                              activeOpacity={0.8}
                            >
                              <View style={[s.docAvatar, isSel && s.docAvatarSel]}>
                                <Text style={[s.docInitial, isSel && s.docInitialSel]}>
                                  {doc.name.trim().charAt(0).toUpperCase()}
                                </Text>
                              </View>
                              <Text style={[s.docName, isSel && { color: BLUE }]} numberOfLines={2}>
                                {doc.name}
                              </Text>
                              {!!doc.specialization && (
                                <Text style={s.docSpec} numberOfLines={1}>{doc.specialization}</Text>
                              )}
                              {!!doc.city && (
                                <View style={s.docCityRow}>
                                  <Ionicons name="location" size={10} color="#e53935" />
                                  <Text style={s.docCity} numberOfLines={1}>{doc.city}</Text>
                                </View>
                              )}
                            </TouchableOpacity>
                          );
                        }}
                      />
                    )}
                  </>
                )}

                {/* ─── Via Hospital & Dept ─── */}
                {typeIdx === 1 && (
                  <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

                    {/* Hospital dropdown */}
                    <View style={s.dropdownWrap}>
                      <TouchableOpacity
                        style={[s.dropdown, !selectedHosp && s.dropdownDisabledBorder]}
                        onPress={() => { setHospOpen(o => !o); setDeptOpen(false); setDeptDocOpen(false); }}
                        activeOpacity={0.8}
                      >
                        <Ionicons name="business-outline" size={16} color={selectedHosp ? "#333" : "#aaa"} style={{ marginRight: 8 }} />
                        <Text style={[s.dropdownTxt, !selectedHosp && s.dropdownPlaceholder]}>
                          {selectedHosp ? selectedHosp.name : "Hospital"}
                        </Text>
                        <Ionicons name={hospOpen ? "chevron-up" : "chevron-down"} size={16} color="#aaa" />
                      </TouchableOpacity>
                      {!selectedHosp && (
                        <Text style={s.dropdownHint}>Select a hospital</Text>
                      )}
                    </View>

                    {hospOpen && (
                      <View style={s.dropdownList}>
                        {hospsLoading ? (
                          <ActivityIndicator color={BLUE} style={{ padding: 12 }} />
                        ) : hospitals.length === 0 ? (
                          <Text style={s.dropdownEmpty}>No hospitals found</Text>
                        ) : (
                          hospitals.map(h => (
                            <TouchableOpacity
                              key={h.id}
                              style={[s.dropdownItem, selectedHosp?.id === h.id && s.dropdownItemActive]}
                              onPress={() => { setSelectedHosp(h); setHospOpen(false); }}
                              activeOpacity={0.8}
                            >
                              <Text style={[s.dropdownItemTxt, selectedHosp?.id === h.id && { color: BLUE, fontWeight: "700" }]}>
                                {h.name}
                              </Text>
                              {!!h.city && <Text style={s.dropdownItemSub}>{h.city}</Text>}
                            </TouchableOpacity>
                          ))
                        )}
                      </View>
                    )}

                    {/* Department dropdown */}
                    <View style={s.dropdownWrap}>
                      <TouchableOpacity
                        style={[s.dropdown, !selectedHosp && s.dropdownDisabled]}
                        onPress={() => {
                          if (!selectedHosp) return;
                          setDeptOpen(o => !o); setHospOpen(false); setDeptDocOpen(false);
                        }}
                        activeOpacity={selectedHosp ? 0.8 : 1}
                      >
                        <Ionicons name="git-branch-outline" size={16} color={selectedDept ? "#333" : "#aaa"} style={{ marginRight: 8 }} />
                        <Text style={[s.dropdownTxt, !selectedDept && s.dropdownPlaceholder]}>
                          {selectedDept ? selectedDept.name : "Department"}
                        </Text>
                        <Ionicons name={deptOpen ? "chevron-up" : "chevron-down"} size={16} color="#aaa" />
                      </TouchableOpacity>
                      <Text style={s.dropdownHint}>
                        {!selectedHosp ? "Select hospital first" : deptsLoading ? "Loading..." : ""}
                      </Text>
                    </View>

                    {deptOpen && (
                      <View style={s.dropdownList}>
                        {deptsLoading ? (
                          <ActivityIndicator color={BLUE} style={{ padding: 12 }} />
                        ) : departments.length === 0 ? (
                          <Text style={s.dropdownEmpty}>No departments found</Text>
                        ) : (
                          departments.map(d => (
                            <TouchableOpacity
                              key={d.id}
                              style={[s.dropdownItem, selectedDept?.id === d.id && s.dropdownItemActive]}
                              onPress={() => { setSelectedDept(d); setDeptOpen(false); }}
                              activeOpacity={0.8}
                            >
                              <Text style={[s.dropdownItemTxt, selectedDept?.id === d.id && { color: BLUE, fontWeight: "700" }]}>
                                {d.name}
                              </Text>
                            </TouchableOpacity>
                          ))
                        )}
                      </View>
                    )}

                    {/* Attending Doctor dropdown */}
                    <View style={s.dropdownWrap}>
                      <TouchableOpacity
                        style={[s.dropdown, !selectedDept && s.dropdownDisabled]}
                        onPress={() => {
                          if (!selectedDept) return;
                          setDeptDocOpen(o => !o); setHospOpen(false); setDeptOpen(false);
                        }}
                        activeOpacity={selectedDept ? 0.8 : 1}
                      >
                        <Ionicons name="person-outline" size={16} color={selectedDeptDoc ? "#333" : "#aaa"} style={{ marginRight: 8 }} />
                        <Text style={[s.dropdownTxt, !selectedDeptDoc && s.dropdownPlaceholder]}>
                          {selectedDeptDoc ? selectedDeptDoc.name : "Attending Doctor"}
                        </Text>
                        <Ionicons name={deptDocOpen ? "chevron-up" : "chevron-down"} size={16} color="#aaa" />
                      </TouchableOpacity>
                      <Text style={s.dropdownHint}>
                        {!selectedDept ? "Select a department first" : deptDocsLoad ? "Loading doctors..." : ""}
                      </Text>
                    </View>

                    {deptDocOpen && (
                      <View style={s.dropdownList}>
                        {deptDocsLoad ? (
                          <ActivityIndicator color={BLUE} style={{ padding: 12 }} />
                        ) : deptDocs.length === 0 ? (
                          <Text style={s.dropdownEmpty}>No doctors in this department</Text>
                        ) : (
                          deptDocs.map(doc => (
                            <TouchableOpacity
                              key={doc.id}
                              style={[s.dropdownItem, selectedDeptDoc?.id === doc.id && s.dropdownItemActive]}
                              onPress={() => { setSelectedDeptDoc(doc); setDeptDocOpen(false); }}
                              activeOpacity={0.8}
                            >
                              <Text style={[s.dropdownItemTxt, selectedDeptDoc?.id === doc.id && { color: BLUE, fontWeight: "700" }]}>
                                {doc.name}
                              </Text>
                              {!!doc.specialization && (
                                <Text style={s.dropdownItemSub}>{doc.specialization}</Text>
                              )}
                            </TouchableOpacity>
                          ))
                        )}
                      </View>
                    )}
                  </ScrollView>
                )}

                {/* ─── Video Consultation ─── */}
                {typeIdx === 2 && (
                  <View style={{ flex: 1 }}>
                    {/* Info banner */}
                    <View style={s.videoBanner}>
                      <Ionicons name="videocam" size={16} color={BLUE} style={{ marginRight: 8, marginTop: 1 }} />
                      <Text style={s.videoBannerTxt}>
                        Only doctors <Text style={{ fontWeight: "800" }}>currently online</Text> are shown.
                        The appointment will be booked as a video consultation.
                        {onlineDocs.length === 0 && !onlineLoading
                          ? " No doctors are online right now — try again shortly."
                          : ""}
                      </Text>
                    </View>

                    {/* Search */}
                    <View style={[s.searchBox, { marginBottom: 10 }]}>
                      <Ionicons name="search" size={15} color="#aaa" />
                      <TextInput
                        style={s.searchInput}
                        placeholder="Search doctor by name or specialization..."
                        placeholderTextColor="#bbb"
                        value={videoSearch}
                        onChangeText={setVideoSearch}
                      />
                      {!!videoSearch && (
                        <TouchableOpacity onPress={() => setVideoSearch("")}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                          <Ionicons name="close-circle" size={16} color="#bbb" />
                        </TouchableOpacity>
                      )}
                    </View>

                    {onlineLoading ? (
                      <View style={s.placeholder}>
                        <ActivityIndicator size="large" color={BLUE} />
                        <Text style={s.placeholderSub}>Checking online doctors...</Text>
                      </View>
                    ) : filteredOnline.length === 0 ? (
                      <View style={s.placeholder}>
                        <Ionicons name="wifi-outline" size={44} color="#ddd" />
                        <Text style={s.placeholderTxt}>No doctors online right now</Text>
                        <Text style={s.placeholderSub}>Please check back in a few minutes.</Text>
                      </View>
                    ) : (
                      <FlatList
                        data={filteredOnline}
                        keyExtractor={d => String(d.id)}
                        numColumns={2}
                        columnWrapperStyle={{ gap: 10 }}
                        contentContainerStyle={{ gap: 10, paddingBottom: 8 }}
                        showsVerticalScrollIndicator
                        renderItem={({ item: doc }) => {
                          const isSel = selectedVideo?.id === doc.id;
                          return (
                            <TouchableOpacity
                              style={[s.docCard, isSel && s.docCardSel]}
                              onPress={() => setSelectedVideo(doc)}
                              activeOpacity={0.8}
                            >
                              <View style={[s.docAvatar, isSel && s.docAvatarSel]}>
                                <Text style={[s.docInitial, isSel && s.docInitialSel]}>
                                  {doc.name.trim().charAt(0).toUpperCase()}
                                </Text>
                              </View>
                              <View style={s.onlineDot} />
                              <Text style={[s.docName, isSel && { color: BLUE }]} numberOfLines={2}>
                                {doc.name}
                              </Text>
                              {!!doc.specialization && (
                                <Text style={s.docSpec} numberOfLines={1}>{doc.specialization}</Text>
                              )}
                              {!!doc.city && (
                                <View style={s.docCityRow}>
                                  <Ionicons name="location" size={10} color="#e53935" />
                                  <Text style={s.docCity} numberOfLines={1}>{doc.city}</Text>
                                </View>
                              )}
                            </TouchableOpacity>
                          );
                        }}
                      />
                    )}
                  </View>
                )}
              </View>
            )}

            {/* ════ STEP 2 ════ */}
            {step === 2 && (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 8 }}>
                <View style={s.calNav}>
                  <TouchableOpacity style={s.calNavBtn}
                    onPress={() => setCalMonth(d => new Date(d.getFullYear(), d.getMonth() - 1, 1))}>
                    <Ionicons name="chevron-back" size={22} color={BLUE} />
                  </TouchableOpacity>
                  <Text style={s.calMonthTxt}>{MONTHS[calMonth.getMonth()]} {calMonth.getFullYear()}</Text>
                  <TouchableOpacity style={s.calNavBtn}
                    onPress={() => setCalMonth(d => new Date(d.getFullYear(), d.getMonth() + 1, 1))}>
                    <Ionicons name="chevron-forward" size={22} color={BLUE} />
                  </TouchableOpacity>
                </View>

                <View style={s.calDaysRow}>
                  {DAY_LABELS.map((l, i) => <Text key={i} style={s.calDayLbl}>{l}</Text>)}
                </View>

                <View style={s.calGrid}>
                  {calDays.map((d, i) => {
                    if (!d) return <View key={i} style={s.calCell} />;
                    const isPast = d < today;
                    const isSel  = !!(selectedDate && d.toDateString() === selectedDate.toDateString());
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

                {selectedDate && (
                  <View style={s.slotsWrap}>
                    <Text style={s.slotsTitle}>
                      Available times — {MONTHS[selectedDate.getMonth()]} {selectedDate.getDate()}
                    </Text>
                    {slotsLoading ? (
                      <ActivityIndicator color={BLUE} style={{ marginTop: 10 }} />
                    ) : slots.filter(sl => sl.available).length === 0 ? (
                      <Text style={s.emptyTxt}>No slots available for this day</Text>
                    ) : (
                      <View style={s.slotsGrid}>
                        {slots.filter(sl => sl.available).map((sl, i) => {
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

            {/* ════ STEP 3 ════ */}
            {step === 3 && (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 8 }}>
                <View style={s.confirmCard}>
                  {[
                    { label: "Doctor",         value: activeDoctor?.name },
                    { label: "Specialization", value: activeDoctor?.specialization },
                    { label: "Hospital",       value: typeIdx === 1 ? selectedHosp?.name : undefined },
                    { label: "Department",     value: typeIdx === 1 ? selectedDept?.name : undefined },
                    { label: "Type",           value: typeIdx === 2 ? "Video Consultation" : "In-Clinic" },
                    { label: "Date",           value: selectedDate
                        ? `${MONTHS[selectedDate.getMonth()]} ${selectedDate.getDate()}, ${selectedDate.getFullYear()}`
                        : undefined },
                    { label: "Time",           value: selectedSlot?.time },
                  ].filter(r => !!r.value).map((r, i, arr) => (
                    <View key={i} style={[s.confirmRow, i === arr.length - 1 && { borderBottomWidth: 0 }]}>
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
                  textAlignVertical="top"
                />
              </ScrollView>
            )}
          </View>

          {/* ── Fixed footer ──────────────────────────── */}
          <View style={s.footer}>
            <TouchableOpacity
              style={s.cancelBtn}
              onPress={step === 1 ? handleClose : () => setStep(n => n - 1)}
              activeOpacity={0.8}
            >
              <Text style={s.cancelTxt}>{step === 1 ? "CANCEL" : "← BACK"}</Text>
            </TouchableOpacity>

            {step < 3 ? (
              <TouchableOpacity
                style={[s.nextBtn, !canGoNext && s.nextBtnDisabled]}
                disabled={!canGoNext}
                onPress={() => setStep(n => n + 1)}
                activeOpacity={0.8}
              >
                <Text style={s.nextTxt}>NEXT  →</Text>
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

/* ════════════════════════════════════════════════════════════ */
const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" },
  sheet:   { backgroundColor: "#fff", borderTopLeftRadius: 20, borderTopRightRadius: 20, height: SCREEN_H * 0.88, flexDirection: "column", overflow: "hidden" },

  /* Header */
  header:       { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: "#f0f0f0" },
  headerTitle:  { fontSize: 20, fontWeight: "800", color: "#222", marginBottom: 20 },

  /* Step wizard */
  stepsRow:         { flexDirection: "row", alignItems: "flex-start" },
  stepWrap:         { alignItems: "center" },
  stepDot:          { width: 30, height: 30, borderRadius: 15, backgroundColor: "#e0e0e0", alignItems: "center", justifyContent: "center" },
  stepDotActive:    { backgroundColor: BLUE },
  stepDotTxt:       { fontSize: 13, fontWeight: "700", color: "#aaa" },
  stepDotTxtActive: { color: "#fff" },
  stepLabel:        { fontSize: 10, color: "#aaa", marginTop: 4, textAlign: "center", width: 72 },
  stepLabelActive:  { color: BLUE, fontWeight: "700" },
  stepLine:         { flex: 1, height: 2, backgroundColor: "#e0e0e0", marginTop: 14 },
  stepLineActive:   { backgroundColor: BLUE },

  /* Body */
  body:        { flex: 1, overflow: "hidden" },
  stepContent: { flex: 1, paddingHorizontal: 16, paddingTop: 14 },

  /* Type tabs */
  typeTabs:         { flexDirection: "row", gap: 6, marginBottom: 14 },
  typeTab:          { flex: 1, flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4, paddingVertical: 10, paddingHorizontal: 4, borderRadius: 6, borderWidth: 1.5, borderColor: "#e0e0e0", backgroundColor: "#fafafa", minHeight: 52 },
  typeTabActive:    { borderColor: BLUE, backgroundColor: "#e8f0fe" },
  typeTabTxt:       { fontSize: 9, fontWeight: "700", color: "#888", textAlign: "center" },
  typeTabTxtActive: { color: BLUE },

  /* Placeholder */
  placeholder:    { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 40 },
  placeholderTxt: { fontSize: 16, color: "#bbb", marginTop: 10, fontWeight: "600" },
  placeholderSub: { fontSize: 12, color: "#ccc", marginTop: 6, textAlign: "center", paddingHorizontal: 20 },

  /* Search */
  searchBox:   { flexDirection: "row", alignItems: "center", borderWidth: 1.5, borderColor: "#ddd", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 9, marginBottom: 12, gap: 8, backgroundColor: "#fafafa" },
  searchInput: { flex: 1, fontSize: 13, color: "#333", padding: 0 },

  /* Doctor cards */
  docCard:      { flex: 1, borderWidth: 1.5, borderColor: "#e0e0e0", borderRadius: 10, padding: 12, backgroundColor: "#fff" },
  docCardSel:   { borderColor: BLUE, backgroundColor: "#e8f0fe" },
  docAvatar:    { width: 38, height: 38, borderRadius: 19, backgroundColor: "#e0e0e0", alignItems: "center", justifyContent: "center", marginBottom: 8 },
  docAvatarSel: { backgroundColor: BLUE },
  docInitial:   { fontSize: 17, fontWeight: "800", color: "#666" },
  docInitialSel:{ color: "#fff" },
  docName:      { fontSize: 12, fontWeight: "700", color: "#222", lineHeight: 17 },
  docSpec:      { fontSize: 11, color: "#888", marginTop: 2 },
  docCityRow:   { flexDirection: "row", alignItems: "center", marginTop: 4, gap: 2 },
  docCity:      { fontSize: 10, color: "#888" },
  emptyTxt:     { fontSize: 13, color: "#bbb", marginTop: 20, textAlign: "center" },

  /* Online dot for video cards */
  onlineDot: { position: "absolute", top: 10, right: 10, width: 9, height: 9, borderRadius: 5, backgroundColor: "#2e7d32", borderWidth: 1.5, borderColor: "#fff" },

  /* Video info banner */
  videoBanner:    { flexDirection: "row", alignItems: "flex-start", backgroundColor: "#e3f2fd", borderRadius: 8, padding: 12, marginBottom: 12 },
  videoBannerTxt: { flex: 1, fontSize: 12, color: "#1565c0", lineHeight: 18 },

  /* Dropdowns (Via Hospital tab) */
  dropdownWrap:        { marginBottom: 4 },
  dropdown:            { flexDirection: "row", alignItems: "center", borderWidth: 1.5, borderColor: "#d0d0d0", borderRadius: 8, paddingHorizontal: 14, paddingVertical: 13, backgroundColor: "#fff" },
  dropdownDisabled:    { backgroundColor: "#f5f5f5", borderColor: "#e0e0e0" },
  dropdownDisabledBorder: { borderColor: "#d0d0d0" },
  dropdownTxt:         { flex: 1, fontSize: 14, color: "#333" },
  dropdownPlaceholder: { color: "#aaa" },
  dropdownHint:        { fontSize: 11, color: "#aaa", marginLeft: 4, marginTop: 3, marginBottom: 10 },
  dropdownList:        { borderWidth: 1.5, borderColor: "#d0d0d0", borderRadius: 8, backgroundColor: "#fff", marginBottom: 6, overflow: "hidden" },
  dropdownItem:        { paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#f0f0f0" },
  dropdownItemActive:  { backgroundColor: "#e8f0fe" },
  dropdownItemTxt:     { fontSize: 13, color: "#333" },
  dropdownItemSub:     { fontSize: 11, color: "#888", marginTop: 2 },
  dropdownEmpty:       { fontSize: 13, color: "#bbb", padding: 14, textAlign: "center" },

  /* Calendar */
  calNav:        { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12 },
  calNavBtn:     { padding: 6 },
  calMonthTxt:   { fontSize: 15, fontWeight: "700", color: "#222" },
  calDaysRow:    { flexDirection: "row", paddingHorizontal: 12, marginBottom: 4 },
  calDayLbl:     { flex: 1, textAlign: "center", fontSize: 11, fontWeight: "700", color: "#888" },
  calGrid:       { flexDirection: "row", flexWrap: "wrap", paddingHorizontal: 12 },
  calCell:       { width: "14.285%", aspectRatio: 1, alignItems: "center", justifyContent: "center" },
  calCellSel:    { backgroundColor: BLUE, borderRadius: 20 },
  calCellPast:   { opacity: 0.35 },
  calCellTxt:    { fontSize: 13, color: "#333" },
  calCellTxtSel: { color: "#fff", fontWeight: "700" },

  /* Time slots */
  slotsWrap:  { paddingHorizontal: 16, marginTop: 18 },
  slotsTitle: { fontSize: 13, fontWeight: "700", color: "#333", marginBottom: 10 },
  slotsGrid:  { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  slotBtn:    { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 6, borderWidth: 1.5, borderColor: "#ddd", backgroundColor: "#fafafa" },
  slotBtnSel: { backgroundColor: BLUE, borderColor: BLUE },
  slotTxt:    { fontSize: 12, color: "#444", fontWeight: "600" },
  slotTxtSel: { color: "#fff" },

  /* Confirm */
  confirmCard:  { marginHorizontal: 16, marginTop: 16, borderRadius: 10, backgroundColor: "#f5f7fb", overflow: "hidden" },
  confirmRow:   { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: "#eaeaea" },
  confirmLabel: { fontSize: 13, color: "#888", fontWeight: "500" },
  confirmValue: { fontSize: 13, color: "#222", fontWeight: "700", maxWidth: "60%", textAlign: "right" },
  reasonLabel:  { fontSize: 13, fontWeight: "700", color: "#444", marginHorizontal: 16, marginTop: 16, marginBottom: 8 },
  reasonInput:  { marginHorizontal: 16, borderWidth: 1.5, borderColor: "#ddd", borderRadius: 8, padding: 12, fontSize: 13, color: "#333", minHeight: 80, backgroundColor: "#fafafa" },

  /* Footer */
  footer:          { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingVertical: 16, borderTopWidth: 1, borderTopColor: "#eee", backgroundColor: "#fff" },
  cancelBtn:       { paddingHorizontal: 8, paddingVertical: 10 },
  cancelTxt:       { fontSize: 14, fontWeight: "700", color: GRAY },
  nextBtn:         { backgroundColor: BLUE, borderRadius: 8, paddingHorizontal: 28, paddingVertical: 12, flexDirection: "row", alignItems: "center" },
  nextBtnDisabled: { backgroundColor: "#b0bec5" },
  nextTxt:         { fontSize: 14, fontWeight: "800", color: "#fff", letterSpacing: 0.5 },
});
