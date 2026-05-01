import i18n from 'i18next';

import { initReactI18next } from 'react-i18next';



const supportedLanguages = ['en', 'hi', 'or', 'ta', 'te', 'kn', 'ml', 'bn', 'gu', 'pa', 'mr', 'ur'];



const getInitialLanguage = () => {

  if (typeof window !== 'undefined') {

    const stored = localStorage.getItem('lang');

    if (stored && supportedLanguages.includes(stored)) return stored;

    const browser = (navigator.language || navigator.userLanguage || '').split('-')[0];

    if (supportedLanguages.includes(browser)) return browser;

  }

  return 'en';

};



const resources = {

  en: {

    translation: {

      'common.loading': 'Loading...',

      'nav.home': 'Home',

      'common.close': 'Close',

      'nav.departmentAccess': 'Department Access',

      'nav.dashboard': 'Dashboard',

      'nav.providers': 'Providers',

      'nav.appointments': 'Appointments',

      'nav.records': 'Records',

      'nav.profile': 'Profile',

      'nav.consents': 'Consents',

      'nav.billing': 'Billing',

      'nav.admin': 'Admin',

      'nav.hospitalAdmin': 'Hospital Admin',

      'nav.login': 'Login',

      'nav.register': 'Register',

      'nav.logout': 'Logout',

      'nav.language': 'Language',

      'auth.login.title': 'Sign in to GEO',

      'auth.login.email': 'Email Address',

      'auth.login.password': 'Password',

      'auth.login.submit': 'Sign In',

      'auth.login.signupCta': "Don't have an account? Sign Up",

      'auth.login.selectedPersona': 'You selected: {{persona}} portal',

      'auth.register.title': 'Create Account',

      'auth.register.hospitalName': 'Hospital Name',

      'auth.register.firstName': 'First Name',

      'auth.register.lastName': 'Last Name',

      'auth.register.email': 'Email Address',

      'auth.register.password': 'Password',

      'auth.register.phone': 'Phone',

      'auth.register.role': 'Role',

      'auth.register.address': 'Address',

      'auth.register.registrationNumber': 'Registration Number',

      'auth.register.yearsOfService': 'Years of Service',

      'auth.register.services': 'Service Lines / Departments',

      'auth.register.servicesHelper': 'Choose all that apply',

      'auth.register.submit': 'Sign Up',

      'auth.register.loginCta': 'Already have an account? Sign In',

      'roles.patient': 'Patient',

      'roles.doctor': 'Doctor',

      'roles.nurse': 'Nurse',

      'roles.hospital': 'Hospital',

      'roles.staff': 'Staff',

      'roles.admin': 'Admin',

      'roles.pharmacy': 'Pharmacy',

      'landing.badge': 'Healthcare Ecosystem',

      'landing.title': 'GEO-Medico Healthcare ERP',

      'landing.subtitle': 'Comprehensive healthcare management platform with AI-powered diagnosis, multi-role dashboards, and seamless integration across all healthcare providers.',

      'landing.cta.primary': 'Go to dashboard',

      'landing.cta.primary.anon': 'Login to continue',

      'landing.cta.register': 'New user? Register',

      'landing.cta.department': 'Department access',

      'landing.sections.user.title': 'User Management',

      'landing.sections.user.subtitle': 'Patients, Doctors, Nurses',

      'landing.sections.user.desc': 'Onboard and manage patients, doctors, nurses, and staff with secure access and role-aware workflows.',

      'landing.sections.user.chips': ['Patients', 'Doctors', 'Nurses'],

      'landing.sections.hospital.title': 'Hospital Management',

      'landing.sections.hospital.subtitle': 'Hospitals & Departments',

      'landing.sections.hospital.desc': 'Manage hospitals, departments, and rosters. Admins oversee all onboarded locations in one place.',

      'landing.sections.hospital.chips': ['Hospitals', 'Departments', 'Rosters'],

      'landing.sections.pharmacy.title': 'Pharmacy Management',

      'landing.sections.pharmacy.subtitle': 'Inventory, Purchase, Orders, Shipment',

      'landing.sections.pharmacy.desc': 'Track inventory, handle purchase orders, and manage fulfillment and shipments with audit trails.',

      'landing.sections.pharmacy.chips': ['Inventory', 'Purchasing', 'Shipments'],

      'landing.sections.lab.title': 'Lab Management',

      'landing.sections.lab.subtitle': 'Tests, Samples, Reports',

      'landing.sections.lab.desc': 'Placeholder for laboratory workflows including test ordering, sample tracking, and report delivery.',

      'landing.sections.lab.chips': ['Tests', 'Samples', 'Reports'],

      'landing.sections.homeCare.title': 'Home Based Care Management',

      'landing.sections.homeCare.subtitle': 'Visits, Care Plans, Monitoring',

      'landing.sections.homeCare.desc': 'Placeholder for home care operations including at-home visits, care plans, and remote patient monitoring.',

      'landing.sections.homeCare.chips': ['Home Visits', 'Care Plans', 'Monitoring'],

      'landing.sections.virtualCare.title': 'Virtual Care Management',

      'landing.sections.virtualCare.subtitle': 'Teleconsultation, Triage, Follow-up',

      'landing.sections.virtualCare.desc': 'Placeholder for virtual consultations, remote triage, and digital follow-up workflows.',

      'landing.sections.virtualCare.chips': ['Video Consults', 'Remote Triage', 'Follow-ups'],

      'landing.sections.insurance.title': 'Insurance Management',

      'landing.sections.insurance.subtitle': 'Claims, Pre-Authorization, Settlement',

      'landing.sections.insurance.desc': 'Placeholder for payer workflows including claims, pre-authorization, and settlement tracking.',

      'landing.sections.insurance.chips': ['Claims', 'Pre-Auth', 'Settlement'],

      'landing.sections.ambulance.title': 'Smart Ambulance Management',

      'landing.sections.ambulance.subtitle': 'Dispatch, Tracking, Handoff',

      'landing.sections.ambulance.desc': 'Placeholder for ambulance dispatch and live tracking with emergency handoff coordination.',

      'landing.sections.ambulance.chips': ['Dispatch', 'Live Tracking', 'ER Handoff'],

      'landing.sections.urgentCare.title': 'Urgent Care Management',

      'landing.sections.urgentCare.subtitle': 'Fast Triage, Queue, Stabilization',

      'landing.sections.urgentCare.desc': 'Placeholder for urgent care intake, queue handling, and rapid stabilization workflows.',

      'landing.sections.urgentCare.chips': ['Fast Triage', 'Queue Board', 'Stabilization'],

      'landing.sections.rehab.title': 'Logistics / Rehabilitation Center Management',

      'landing.sections.rehab.subtitle': 'Transport, Therapy, Recovery',

      'landing.sections.rehab.desc': 'Placeholder for patient transport logistics, rehabilitation planning, and recovery progress tracking.',

      'landing.sections.rehab.chips': ['Transport', 'Therapy Plans', 'Recovery Tracking'],

      'persona.bot.title': 'Abhi',

      'persona.bot.welcome': 'Welcome! Which best describes you?',

      'persona.bot.fallback': 'Choose the portal that fits your role.',

      'persona.bot.copy.patient': 'Access appointments, records, and billing.',

      'persona.bot.copy.doctor': 'Review schedules, patients, and records.',

      'persona.bot.copy.nurse': 'Manage patient scheduling and coordination.',

      'persona.bot.copy.admin': 'Oversee hospitals, departments, and users.',

      'persona.bot.copy.pharmacy': 'Manage inventory, purchase orders, and shipments.',

      'persona.bot.cta.portal': 'Go to my portal',

      'persona.bot.cta.login': 'Login to continue',

      'persona.bot.cta.register': 'New here? Register',

      'persona.bot.prompt': 'Pick a persona to continue.',

      // ── New landing page (Clinical Calm redesign) ──────────────────────

      'landing.hero.badge': "India's Intelligent Healthcare Platform",

      'landing.hero.titleLine1': 'Healthcare,',

      'landing.hero.titleHighlight': 'Reimagined',

      'landing.hero.titleLine2': 'for India.',

      'landing.hero.subtitle': 'One platform connecting patients, doctors, hospitals, labs and pharmacies — with AI-powered triage in English and all prime Indian languages.',

      'landing.hero.cta.started': 'Get Started Free',

      'landing.hero.cta.dashboard': 'Go to Dashboard',

      'landing.stats.doctors': 'Verified Doctors',

      'landing.stats.hospitals': 'Hospitals',

      'landing.stats.uptime': 'Uptime',

      'landing.stats.languages': 'Languages',

      'landing.trust.security': 'HIPAA-grade security',

      'landing.trust.fhir': 'FHIR R4 compliant',

      'landing.trust.multilang': 'Odia / Hindi / English',

      'landing.trust.ai': 'AI-assisted triage',

      'landing.trust.beds': 'Real-time bed management',

      'landing.section.audience.overline': 'Who is it for?',

      'landing.section.audience.title': 'Built for every healthcare role',

      'landing.section.features.overline': 'Platform Features',

      'landing.section.features.title': 'Everything your clinic needs',

      'landing.section.ecosystem.overline': 'Full Ecosystem',

      'landing.section.ecosystem.title': 'Every healthcare service, connected',

      'landing.section.testimonials.overline': 'Testimonials',

      'landing.section.testimonials.title': 'Trusted across India',

      'landing.audience.patient.title': 'For Patients',

      'landing.audience.patient.desc': 'Book appointments, view records & chat with Abhi, your AI health guide.',

      'landing.audience.patient.cta': 'Patient Login',

      'landing.audience.patient.chips': ['Book Appointment', 'Medical Records', 'Voice Intake'],

      'landing.audience.doctor.title': 'For Doctors',

      'landing.audience.doctor.desc': 'Smart schedule, 4-view calendar, AI notes & duty tracking across hospitals.',

      'landing.audience.doctor.cta': 'Doctor Login',

      'landing.audience.doctor.chips': ['Day View', 'AI Notes', 'Duty Roster'],

      'landing.audience.hospital.title': 'For Hospitals',

      'landing.audience.hospital.desc': 'Beds, departments, nurses & billing — all in one admin panel.',

      'landing.audience.hospital.cta': 'Register Hospital',

      'landing.audience.hospital.chips': ['Bed Management', 'Departments', 'Nurse Roster'],

      'landing.audience.partner.title': 'For Partners',

      'landing.audience.partner.desc': 'Labs, pharmacies, insurance & ambulance services on one network.',

      'landing.audience.partner.cta': 'Join Now',

      'landing.audience.partner.chips': ['Labs', 'Pharmacy', 'Insurance'],

      'landing.audience.virtualcare.title': 'Home Based Care & Virtual Care',

      'landing.audience.virtualcare.desc': 'AI-managed chronic disease programs, home health monitoring and virtual care centers — accessible from anywhere.',

      'landing.audience.virtualcare.cta': 'Join Virtual Care',

      'landing.audience.virtualcare.chips': ['Virtual Care', 'Home Monitoring', 'Teleconsultation', 'Referrals'],

      'landing.feature.triage.title': 'AI-Powered Triage',

      'landing.feature.triage.desc': 'Describe your symptoms in Odia, Hindi or English. Our AI understands your concern and routes you to the right specialist instantly.',

      'landing.feature.triage.cta': 'Try Symptom Bot',

      'landing.feature.schedule.title': 'Smart Doctor Scheduling',

      'landing.feature.schedule.desc': 'Day view, month view, appointment filters and duty tracking across multiple hospitals — everything a doctor needs on one screen.',

      'landing.feature.schedule.cta': 'See Doctor Portal',

      'landing.feature.beds.title': 'Complete Bed & Admission Management',

      'landing.feature.beds.desc': 'Admit patients, auto-link appointments, manage ward beds, and generate discharge summaries — with real-time status across all departments.',

      'landing.feature.beds.cta': 'Hospital Admin',

      'landing.testimonial.0.quote': 'The duty roster across hospitals feature saves me hours every week. I can see everything from one screen.',

      'landing.testimonial.0.name': 'Dr. Rajesh Kumar',

      'landing.testimonial.0.role': 'Cardiologist, AIIMS Bhubaneswar',

      'landing.testimonial.1.quote': 'I booked my first appointment in Odia using voice. Abhi understood me perfectly.',

      'landing.testimonial.1.name': 'Priya Nayak',

      'landing.testimonial.1.role': 'Patient, Cuttack',

      'landing.testimonial.2.quote': 'Bed management and department billing are now seamless. We reduced paperwork by 60%.',

      'landing.testimonial.2.name': 'Admin, Apollo Clinic',

      'landing.testimonial.2.role': 'Hospital Admin, Bhubaneswar',

      'landing.footer.title': 'Ready to modernise your hospital?',

      'landing.footer.desc': 'Join 120+ hospitals already on GeoMedico. Set up in minutes — no IT team required.',

      'landing.footer.demo': 'Request a Demo',

      'landing.footer.register': 'Register Free',

      // ── PersonaRouterBot (LLM version) ─────────────────────────────────

      'persona.bot.abhi.status': 'GeoMedico AI Guide · Online',

      'persona.bot.abhi.welcome': "Hi! I'm Abhi \uD83D\uDC4B GeoMedico's AI guide. Tell me what you need — book an appointment, manage a hospital, check doctor schedules, or anything else.",

      'persona.bot.abhi.thinking': 'Abhi is thinking\u2026',

      'persona.bot.abhi.quickLabel': 'Quick options',

      'persona.bot.abhi.placeholder': 'Ask anything\u2026',

      'persona.bot.labels.patient': 'Patient Portal',

      'persona.bot.labels.doctor': 'Doctor Portal',

      'persona.bot.labels.hospital': 'Hospital Admin',

      'persona.bot.labels.nurse': 'Nurse Portal',

      'persona.bot.labels.pharmacy': 'Pharmacy Portal',

      'persona.bot.quick.appointment': 'Book Appointment',

      'persona.bot.quick.doctorSchedule': 'Doctor Schedule',

      'persona.bot.quick.hospitalAdmin': 'Hospital Admin',

      'persona.bot.quick.pharmacy': 'Pharmacy Tools',

      'persona.bot.goTo': 'Go to {{portal}}',

      // ── Common UI ─────────────────────────────────────────────────────────

      'common.save': 'Save',

      'common.cancel': 'Cancel',

      'common.refresh': 'Refresh',

      'common.edit': 'Edit',

      'common.delete': 'Delete',
      'appt.mySchedule': 'My Schedule',
      'appt.bookBtn': '+ Book Appointment',
      'appt.cal.month': 'Month',
      'appt.cal.day': 'Day',
      'appt.cal.appointments': 'Appointments',
      'appt.cal.duty': 'Duty',
      'appt.col.patient': 'Patient',
      'appt.col.consent': 'Consent',
      'appt.col.visit': 'Visit',
      'appt.head.scheduled': 'Scheduled appointments',
      'appt.head.all': 'All appointments',
      'appt.head.served': 'Past / Served appointments',
      'appt.head.cancelled': 'Cancelled appointments',
      'appt.head.upcoming': 'Upcoming appointments',
      'appt.noApptDay': 'No appointments on this day.',
      'appt.noApptFilter': 'No appointments match the selected filters.',
      'appt.aiSuggestions': 'AI Suggestions',

      'common.actions': 'Actions',

      'common.status': 'Status',

      'common.active': 'Active',

      'common.inactive': 'Inactive',

      'common.search': 'Search',

      'common.filter': 'Filter',

      'common.noData': 'No data found.',

      'common.error': 'An error occurred.',

      'common.backHome': 'Back to Home',

      'common.registerFree': 'Register Free',

      'common.login': 'Log In',

      // ── RequestDemo page ───────────────────────────────────────────────────

      'demo.badge': 'PERSONALISED DEMO',

      'demo.title': 'See GEOMEDICO in Action',

      'demo.subtitle': 'Schedule a free, no-obligation demo with our healthcare solutions team.',

      'demo.whatToExpect': 'What to expect',

      'demo.benefit.0': 'Full platform walkthrough tailored to your use case',

      'demo.benefit.1': 'Meet our solutions team and ask questions live',

      'demo.benefit.2': 'Flexible scheduling — 30 or 60 minute sessions',

      'demo.benefit.3': 'HIPAA & FHIR compliance overview included',

      'demo.alreadySigned.title': 'Already signed up?',

      'demo.alreadySigned.body': 'Log in or create a free account to explore the platform yourself.',

      'demo.form.title': 'Request Your Demo',

      'demo.form.subtitle': "Fill in your details and we'll be in touch within 1–2 business days.",

      'demo.form.fullName': 'Full Name *',

      'demo.form.email': 'Work Email *',

      'demo.form.phone': 'Phone Number',

      'demo.form.organization': 'Organisation / Company',

      'demo.form.role': 'Your Role',

      'demo.form.message': 'What are you hoping to achieve?',

      'demo.form.submit': 'Request My Free Demo',

      'demo.form.required': 'Full name and email are required.',

      'demo.form.submitError': 'Failed to submit. Please try again.',

      'demo.success.title': 'Request Received!',

      'demo.success.body': 'Thank you for your interest in GEOMEDICO. Our team will review your request and reach out to you within 1–2 business days to schedule your personalised demo.',

      'demo.role.hospitalAdmin': 'Hospital Administrator',

      'demo.role.doctor': 'Healthcare Provider / Doctor',

      'demo.role.clinicOwner': 'Clinic Owner',

      'demo.role.itManager': 'Healthcare IT Manager',

      'demo.role.government': 'Government / Public Health',

      'demo.role.insurance': 'Insurance Company',

      'demo.role.pharmacy': 'Pharmacy Chain',

      'demo.role.other': 'Other',

      // ── Billing page ───────────────────────────────────────────────────────

      'billing.title': 'Billing & Subscriptions',

      'billing.subscriptions': 'Active Subscriptions',

      'billing.noSubscriptions': 'No active subscriptions.',

      'billing.transactions': 'Transaction History',

      'billing.col.date': 'Date',

      'billing.col.type': 'Type',

      'billing.col.amount': 'Amount',

      'billing.col.status': 'Status',

      'billing.col.reference': 'Reference',

      // ── Consents page ─────────────────────────────────────────────────────

      'consents.title': 'Consents',

      'consents.subtitle': 'Approve or reject access requests to your records.',

      'consents.col.provider': 'Provider',

      'consents.col.purpose': 'Purpose',

      'consents.col.scope': 'Scope',

      'consents.col.requested': 'Requested',

      'consents.col.expires': 'Expires',

      'consents.none': 'No consent requests.',

      'consents.approve': 'Approve',

      'consents.reject': 'Reject',

      'consents.revoke': 'Revoke',

      'consents.approved': 'Consent approved.',

      'consents.rejected': 'Consent rejected.',

      'consents.revoked': 'Consent revoked.',

      'consents.loadError': 'Could not load consents.',

      // ── Dashboard page ────────────────────────────────────────────────────

      'dashboard.welcome': 'Welcome, {{name}}',

      'dashboard.stat.patients': 'Patients',

      'dashboard.stat.doctors': 'Doctors',

      'dashboard.stat.providers': 'Providers',

      'dashboard.stat.appointments': 'Appointments',

      'dashboard.stat.records': 'Records',

      'dashboard.stat.billing': 'Billing',

      'dashboard.stat.prescriptions': 'Prescriptions',

      'dashboard.stat.departments': 'Departments',

      'dashboard.appt.scheduled': 'Scheduled',

      'dashboard.appt.served': 'Served',

      'dashboard.appt.cancelled': 'Cancelled',

      'dashboard.appt.completed': 'Completed',

      'dashboard.symptomBot': 'AI Symptom Checker',

      // ── PatientProfile page ───────────────────────────────────────────────

      'profile.title': 'My Profile',

      'profile.unavailable': 'Patient profile unavailable',

      'profile.unavailableDesc': 'This section is only available for patient accounts.',

      'profile.loadError': 'Unable to load profile',

      'profile.section.personal': 'Personal Information',

      'profile.section.health': 'Health Information',

      'profile.section.emergency': 'Emergency Contact',

      'profile.firstName': 'First Name',

      'profile.lastName': 'Last Name',

      'profile.dob': 'Date of Birth',

      'profile.gender': 'Gender',

      'profile.bloodGroup': 'Blood Group',

      'profile.abha': 'ABHA Number',

      'profile.phone': 'Phone Number',

      'profile.address': 'Address',

      'profile.height': 'Height (cm)',

      'profile.weight': 'Weight (kg)',

      'profile.conditions': 'Chronic Conditions (one per line)',

      'profile.medications': 'Permanent Medications (one per line)',

      'profile.allergies': 'Known Allergies (one per line)',

      'profile.emergencyName': 'Emergency Contact Name',

      'profile.emergencyRelation': 'Relationship',

      'profile.emergencyPhone': 'Emergency Phone',

      'profile.save': 'Save Profile',

      'profile.savedSuccess': 'Profile updated successfully.',

      'profile.savedError': 'Failed to update profile.',

      // ── Providers page ────────────────────────────────────────────────────

      'providers.title': 'Healthcare Providers',

      'providers.createProfile': 'Create My Provider Profile',

      'providers.col.name': 'Name',

      'providers.col.type': 'Type',

      'providers.col.specialization': 'Specialization',

      'providers.col.email': 'Email',

      'providers.col.phone': 'Phone',

      'providers.col.city': 'City',

      'providers.col.rating': 'Rating',

      'providers.col.status': 'Status',

      'providers.required': 'Name and type are required.',

      // ── NurseDashboard page ───────────────────────────────────────────────

      'nurse.title': 'Nurse Dashboard',

      'nurse.tab.caseload': 'My Caseload',

      'nurse.tab.schedule': 'Schedule & Shifts',

      'nurse.tab.profile': 'My Profile',

      'nurse.stat.activeCases': 'Active Cases',

      'nurse.stat.tasksToday': 'Tasks Today',

      'nurse.stat.upcomingShifts': 'Upcoming Shifts',

      'nurse.stat.patientsAssigned': 'Patients Assigned',

      'nurse.editProfile': 'Edit Profile',

      'nurse.specialization': 'Specialization',

      'nurse.qualification': 'Qualification',

      'nurse.licenseNumber': 'License Number',

      'nurse.employmentType': 'Employment Type',

      'nurse.shift': 'Preferred Shift',

      'nurse.availability': 'Availability Status',

      'nurse.loadError': 'Failed to load nurse data',

      'nurse.saveSuccess': 'Profile updated successfully',

      'nurse.tab.tasks': 'Tasks',

      'nurse.tab.myPatients': 'My Patients',

      'nurse.tab.shifts': 'Shifts',

      'nurse.tab.performance': 'Performance',

      'nurse.stat.overdue': 'Overdue',

      'nurse.stat.activePatients': 'Active Patients',

      'nurse.stat.pendingTasks': 'Pending Tasks',

      'nurse.tasks.heading': 'Active Tasks',

      'nurse.tasks.none': 'No pending tasks — all clear!',

      'nurse.tasks.urgent': 'URGENT',

      'nurse.patients.heading': 'Active Patient Assignments',

      'nurse.patients.none': 'No active patient assignments.',

      'nurse.shifts.heading': 'Upcoming Shifts',

      'nurse.shifts.none': 'No upcoming shifts scheduled.',

      'nurse.perf.heading': 'Latest Performance Review',

      'nurse.perf.none': 'No performance reviews recorded yet.',

      'nurse.perf.period': 'Period',

      'nurse.perf.overall': 'Overall Rating',

      'nurse.perf.patientCare': 'Patient Care',

      'nurse.perf.satisfaction': 'Patient Satisfaction',

      'nurse.perf.tasksCompleted': 'Tasks Completed',

      'nurse.perf.onTime': 'On-Time %',

      'nurse.profile.regNum': 'Registration Number',

      'nurse.profile.council': 'Nursing Council',

      'nurse.profile.licVerified': 'License Verified',

      'nurse.profile.profileVerified': 'Profile Verified',

      'nurse.profile.authority': 'License Authority',

      'nurse.profile.licenseFrom': 'License Valid From',

      'nurse.profile.licenseUntil': 'License Valid Until',

      'nurse.profile.maxHours': 'Max Hours/Week',

      'nurse.profile.experience': 'Experience',

      'nurse.profile.telehealth': 'Telehealth',

      'nurse.profile.homeVisits': 'Home Visits',

      // ── MedicalRecords page ───────────────────────────────────────────────

      'records.title': 'Medical Records',

      'records.col.num': '#',

      'records.col.date': 'Date',

      'records.col.patient': 'Patient',

      'records.col.doctor': 'Doctor',

      'records.col.title': 'Title / Chief Complaint',

      'records.col.type': 'Type',

      'records.col.diagnosis': 'Diagnosis',

      'records.col.notes': 'Clinical Notes',

      'records.col.voice': 'Voice Note',

      'records.col.vitals': 'Vitals',

      'records.col.labs': 'Lab Reports',

      'records.col.rx': 'Prescription',

      'records.col.ai': 'AI Summary',

      'records.col.meds': 'Medications',

      'records.filter.patient': 'Filter by patient ID',

      'records.filter.patientName': 'Patient name',

      'records.noRecords': 'No records found.',

      // ── Appointments page ─────────────────────────────────────────────────

      'appt.title': 'Appointments',

      'appt.tab.list': 'Appointments List',

      'appt.tab.book': 'Book Appointment',

      'appt.tab.calendar': 'Calendar',

      'appt.book.provider': 'Select Provider',

      'appt.book.date': 'Appointment Date',

      'appt.book.type': 'Type',

      'appt.book.reason': 'Reason',

      'appt.book.submit': 'Book Appointment',

      'appt.col.date': 'Date & Time',

      'appt.col.provider': 'Provider',

      'appt.col.type': 'Type',

      'appt.col.reason': 'Reason',

      'appt.col.status': 'Status',

      'appt.col.actions': 'Actions',

      'appt.noAppts': 'No appointments found.',

      // ── GeoAdmin page ─────────────────────────────────────────────────────

      'geoAdmin.title': 'GEOMEDICO Admin',

      'geoAdmin.subtitle': 'Root administrator — full platform control',

      'geoAdmin.tab.overview': 'Platform Overview',

      'geoAdmin.tab.hospitals': 'Hospitals',

      'geoAdmin.tab.doctors': 'Doctors',

      'geoAdmin.tab.demos': 'Demo Requests',

      'geoAdmin.stat.hospitals': 'Hospitals Onboarded',

      'geoAdmin.stat.doctors': 'Doctors Onboarded',

      'geoAdmin.stat.patients': 'Patients Registered',

      'geoAdmin.stat.totalAppt': 'Total Appointments',

      'geoAdmin.stat.apptServed': 'Appointments Served',

      'geoAdmin.stat.demoReqs': 'Demo Requests',

      'geoAdmin.overview.summary': 'Platform Summary',

      'geoAdmin.overview.geoTitle': 'GEOMEDICO Overview',

      'geoAdmin.overview.desc': 'GEOMEDICO is a unified healthcare platform connecting hospitals, doctors, and patients. As the root administrator, you have full control over all modules.',

      'geoAdmin.overview.capabilities': 'Admin Capabilities',

      'geoAdmin.hospital.col.name': 'Hospital',

      'geoAdmin.hospital.col.email': 'Email',

      'geoAdmin.hospital.col.phone': 'Phone',

      'geoAdmin.hospital.col.address': 'Address',

      'geoAdmin.hospital.col.license': 'License #',

      'geoAdmin.hospital.col.status': 'Status',

      'geoAdmin.hospital.col.actions': 'Actions',

      'geoAdmin.hospital.none': 'No hospitals found.',

      'geoAdmin.doctor.col.name': 'Name',

      'geoAdmin.doctor.col.email': 'Email',

      'geoAdmin.doctor.col.specialization': 'Specialization',

      'geoAdmin.doctor.col.license': 'License #',

      'geoAdmin.doctor.col.fee': 'Consult Fee',

      'geoAdmin.doctor.col.address': 'Address',

      'geoAdmin.doctor.col.status': 'Status',

      'geoAdmin.doctor.col.actions': 'Actions',

      'geoAdmin.doctor.none': 'No doctors found.',

      'geoAdmin.demo.col.name': 'Name',

      'geoAdmin.demo.col.email': 'Email',

      'geoAdmin.demo.col.phone': 'Phone',

      'geoAdmin.demo.col.org': 'Organisation',

      'geoAdmin.demo.col.role': 'Role',

      'geoAdmin.demo.col.message': 'Message',

      'geoAdmin.demo.col.submitted': 'Submitted',

      'geoAdmin.demo.col.status': 'Status',

      'geoAdmin.demo.none': 'No demo requests yet.',

      'geoAdmin.edit.newPassword': 'New Password',

      'geoAdmin.edit.reset': 'Reset',

      'geoAdmin.edit.pwdMin8': 'Password must be at least 8 characters',

      'hospitalAdmin.title': 'Hospital Administration',

      'hospitalAdmin.tab.overview': 'Overview',

      'hospitalAdmin.tab.departments': 'Departments',

      'hospitalAdmin.tab.staff': 'Staff',

      'hospitalAdmin.tab.beds': 'Bed Management',

      'hospitalAdmin.tab.appointments': 'Appointments',

      'hospitalAdmin.tab.billing': 'Billing',

      'hospitalAdmin.stat.departments': 'Departments',

      'hospitalAdmin.stat.staff': 'Staff Members',

      'hospitalAdmin.stat.beds': 'Total Beds',

      'hospitalAdmin.stat.appointments': 'Appointments',

      'hospitalAdmin.subtitle': 'Manage departments for your hospital.',

      'hospitalAdmin.linkedDepts': 'Linked Departments',

      'hospitalAdmin.noLinked': 'No departments linked yet.',

      'hospitalAdmin.assignStaff': 'Assign Doctors/Nurses to Departments',

      'hospitalAdmin.col.name': 'Name',

      'hospitalAdmin.col.type': 'Type',

      'hospitalAdmin.col.email': 'Email',

      'hospitalAdmin.col.phone': 'Phone',

      'hospitalAdmin.col.dept': 'Department',

      'hospitalAdmin.col.schedule': 'Schedule',

      'hospitalAdmin.noStaff': 'No doctors or nurses found.',

      'hospitalAdmin.unassigned': 'Unassigned',

      'hospitalAdmin.chip.doctor': 'Doctor',

      'hospitalAdmin.chip.nurse': 'Nurse',

      'hospitalAdmin.linkExisting': 'Link Existing Department',

      'hospitalAdmin.linkBtn': 'Link',

      'hospitalAdmin.createDept': 'Create and Link Department',

      'hospitalAdmin.deptCreds': 'Create Department Credentials',

      'hospitalAdmin.createPortalUser': 'Create Portal User',

      'hospitalAdmin.dialog.schedule': 'Set Work Schedule',

      'hospitalAdmin.dialog.saveSchedule': 'Save Schedule',

      'hospitalAdmin.dialog.configureBeds': 'Configure Beds',

      'hospitalAdmin.dialog.addBedType': '+ Add bed type',

      'hospitalAdmin.dialog.saveBeds': 'Save Beds',

      // ── Hospital Partner page ──────────────────────────────────────────────
      'hosp.hero.tag': 'Hospital & Multispeciality Network',
      'hosp.hero.title': 'Run Your Entire Hospital on One Platform',
      'hosp.hero.sub': 'Onboard patients in minutes, assign doctors, manage beds across departments, and deliver care \u2014 all from a single unified dashboard.',
      'hosp.hero.cta': 'Register Your Hospital',
      'hosp.hero.signin': 'Sign In',
      'hosp.workflow.title': 'How It Works',
      'hosp.workflow.sub': 'From hospital setup to patient discharge \u2014 every step in a single connected workflow.',
      'hosp.journey.title': 'Patient Journey \u2014 Example',
      'hosp.features.title': 'Everything Your Hospital Needs',
      'hosp.features.sub': 'Built for multispeciality hospitals, clinics, and nursing homes of all sizes.',
      'hosp.dept.title': 'Department Coverage',
      'hosp.dept.sub': 'Configure each department with its own bed pool, staff roster, and scheduling rules.',
      'hosp.portal.title': 'Already Have an Account?',
      'hosp.portal.sub': 'Hospital admins and individual departments sign in separately.',
      'hosp.portal.adminTitle': 'Hospital Admin',
      'hosp.portal.adminDesc': 'Log in to manage departments, beds, doctors, nurses, and your full hospital dashboard.',
      'hosp.portal.adminBtn': 'Hospital Admin Login',
      'hosp.portal.deptTitle': 'Department Login',
      'hosp.portal.deptDesc': 'Select your hospital and then your department to access the department portal directly.',
      'hosp.portal.selectHosp': 'Select Hospital',
      'hosp.portal.selectDept': 'Select Department',
      'hosp.portal.loading': 'Loading\u2026',
      'hosp.portal.gotoBtn': 'Go to Department Portal',
      'hosp.portal.newDept': 'New department?',
      'hosp.portal.regHere': 'Register here',
      'hosp.form.title': 'Register Your Hospital',
      'hosp.form.sub': 'Create your hospital account. Our team will review and activate it within one business day.',
      'hosp.form.name': 'Hospital / Clinic Name',
      'hosp.form.contact': 'Contact Person Name',
      'hosp.form.email': 'Work Email',
      'hosp.form.phone': 'Phone Number',
      'hosp.form.regNo': 'Hospital Registration / NABH No.',
      'hosp.form.address': 'Hospital Address',
      'hosp.form.years': 'Years in Operation',
      'hosp.form.services': 'Departments / Services Offered',
      'hosp.form.password': 'Password',
      'hosp.form.passwordHint': 'Minimum 8 characters',
      'hosp.form.confirm': 'Confirm Password',
      'hosp.form.submit': 'Create Hospital Account',
      'hosp.form.creating': 'Creating Account\u2026',
      'hosp.form.success.title': 'Account Created \u2014 Pending Approval',
      'hosp.form.success.sub': "Your hospital account has been submitted. An admin will review and activate it within one business day. You\u2019ll receive a confirmation email once approved.",
      'hosp.form.backHome': 'Back to Home',
      'hosp.form.alreadyReg': 'Already registered?',
      'hosp.form.signinLink': 'Sign in here',

      // ── Hospital Partner — workflow steps ────────────────────────────────
      'hosp.step0.label': 'Hospital Registration & Setup',
      'hosp.step0.desc': 'Register your hospital on the platform. Configure departments (ICU, OPD, Emergency, Surgery, etc.), set bed capacities, and define the services you offer \u2014 all from one admin panel.',
      'hosp.step1.label': 'Onboard a New Patient',
      'hosp.step1.desc': 'Walk-in or referred patients are registered in seconds. Capture demographics, insurance, ABHA number, and medical history. A unique patient ID is generated automatically.',
      'hosp.step2.label': 'Associate Doctor / Provider',
      'hosp.step2.desc': 'Assign patients to the right doctor or specialist. Doctors linked to your hospital appear in the provider directory with consultation schedules and department assignments.',
      'hosp.step3.label': 'Schedule & Provide Service',
      'hosp.step3.desc': 'Book OPD or inpatient appointments, assign beds, and track real-time availability. Doctors access patient history, write prescriptions, and order lab tests from the same dashboard.',
      'hosp.step4.label': 'Discharge & Follow-up',
      'hosp.step4.desc': 'Generate discharge summaries with diagnosis, medications, and follow-up instructions. Beds are released automatically. Patients receive SMS/email with discharge notes and next appointment.',

      // ── Hospital Partner — feature cards ─────────────────────────────────
      'hosp.feat0.title': 'Real-Time Bed Management',
      'hosp.feat0.desc': 'Track bed availability across all departments \u2014 GENERAL, ICU, HDU, ISOLATION, PAEDIATRIC \u2014 and admit or transfer patients with a single click.',
      'hosp.feat1.title': 'Doctor & Nurse Assignment',
      'hosp.feat1.desc': 'Link doctors to departments and define shift schedules. Manage nursing staff rosters, qualifications, and workload distributions.',
      'hosp.feat2.title': 'Electronic Medical Records',
      'hosp.feat2.desc': 'Every consultation, diagnosis, prescription, and lab result is stored securely and accessible to authorised providers instantly.',
      'hosp.feat3.title': 'Integrated Lab Orders',
      'hosp.feat3.desc': 'Send lab test requests directly to connected diagnostic labs. Results flow back into the patient record without manual uploads.',
      'hosp.feat4.title': 'Analytics & Reporting',
      'hosp.feat4.desc': 'Monitor patient throughput, bed occupancy, department performance, revenue, and appointment no-show rates from a single dashboard.',
      'hosp.feat5.title': 'Compliance & Audit Trail',
      'hosp.feat5.desc': 'Every action is timestamped and attributed to a user \u2014 satisfying NABH, HIPAA, and local regulatory audit requirements.',

      // ── Hospital Partner — department lifecycle ───────────────────────────
      'hosp.dept0.label': 'OPD',
      'hosp.dept0.desc': 'Outpatient consultations and follow-ups managed via appointment slots.',
      'hosp.dept1.label': 'Emergency',
      'hosp.dept1.desc': 'Walk-in triage queue with criticality levels: LOW \u2192 CRITICAL.',
      'hosp.dept2.label': 'IPD / Wards',
      'hosp.dept2.desc': 'Inpatient admission, bed assignment, and daily rounds documentation.',
      'hosp.dept3.label': 'ICU / HDU',
      'hosp.dept3.desc': 'High-acuity monitoring with isolated bed pools and nursing alerts.',
      'hosp.dept4.label': 'Surgery',
      'hosp.dept4.desc': 'OT scheduling, pre-op checklists, and post-op recovery tracking.',
      'hosp.dept5.label': 'Pharmacy',
      'hosp.dept5.desc': 'Prescription fulfilment linked to discharge and outpatient orders.',

      // ── Hospital Partner — ecosystem ─────────────────────────────────────
      'hosp.eco.patients': 'Patients',
      'hosp.eco.referring': 'Referring Doctors',
      'hosp.eco.labs': 'Diagnostic Labs',
      'hosp.eco.insurance': 'Insurance / Billing',
      'hosp.eco.yourHospital': 'Your Hospital',

      // ── Lab Partner page ───────────────────────────────────────────────────
      'lab.hero.tag': 'Diagnostic Lab Partner Network',
      'lab.hero.title': 'Power the Diagnostics Layer of Modern Healthcare',
      'lab.hero.sub': 'Connect your lab to hospitals, clinics, and providers \u2014 automate test orders, deliver results instantly, and grow your diagnostic network.',
      'lab.hero.cta': 'Join as Lab Partner',
      'lab.hero.demo': 'Request a Demo',
      'lab.workflow.title': 'How It Works',
      'lab.workflow.sub': 'From test order to result delivery in four seamless steps.',
      'lab.features.title': 'Everything Your Lab Needs',
      'lab.features.sub': 'Purpose-built tools for modern diagnostic laboratories.',
      'lab.ecosystem.title': 'Integration Ecosystem',
      'lab.ecosystem.sub': 'Your lab sits at the centre of the clinical workflow.',
      'lab.ecosystem.orders': 'test orders',
      'lab.ecosystem.results': 'results',
      'lab.ecosystem.yourLab': 'Your Lab',
      'lab.status.title': 'Test Status Lifecycle',
      'lab.status.sub': 'Real-time test tracking for every order.',
      'lab.form.title': 'Join the Lab Partner Network',
      'lab.form.sub': 'Create your lab account below. Your account will be reviewed and activated within one business day.',
      'lab.form.name': 'Lab / Organisation Name',
      'lab.form.contact': 'Contact Person Name',
      'lab.form.email': 'Work Email',
      'lab.form.phone': 'Phone Number',
      'lab.form.license': 'License / Registration No.',
      'lab.form.address': 'Lab Address',
      'lab.form.spec': 'Specialization',
      'lab.form.specPh': 'e.g. Pathology, Radiology, Genomics',
      'lab.form.notes': 'Additional Notes (optional)',
      'lab.form.notesPh': 'Describe your lab test volume, integration needs, or any questions\u2026',
      'lab.form.password': 'Password',
      'lab.form.passwordHint': 'Minimum 8 characters',
      'lab.form.confirm': 'Confirm Password',
      'lab.form.submit': 'Create Lab Account',
      'lab.form.creating': 'Creating Account\u2026',
      'lab.form.success.title': 'Account Created \u2014 Pending Approval',
      'lab.form.success.sub': "Your lab account has been submitted for review. You\u2019ll receive an email once your account is activated by an admin.",
      'lab.form.backHome': 'Back to Home',
      'lab.form.alreadyReg': 'Already registered?',
      'lab.form.signinLink': 'Sign in here',

      // ── Lab Partner — workflow steps ─────────────────────────────────────
      'lab.step0.label': 'Test Request Received',
      'lab.step0.desc': 'Doctors and hospitals transmit diagnostic test orders directly into your lab queue via our integration layer \u2014 zero phone calls, zero faxes.',
      'lab.step1.label': 'Assign & Schedule',
      'lab.step1.desc': 'Lab staff review the queue, assign tests to technicians, and confirm turnaround estimates. Patients receive automated SMS/email notifications.',
      'lab.step2.label': 'Perform & Upload Results',
      'lab.step2.desc': 'Technicians log result values or attach PDF/image reports. AI-assisted normal-range flagging highlights critical values instantly.',
      'lab.step3.label': 'Doctor & Patient Notified',
      'lab.step3.desc': "Results are pushed to the requesting doctor\u2019s dashboard and patient portal in real time. Doctors can act on findings and update medications without leaving the platform.",

      // ── Lab Partner — feature cards ──────────────────────────────────────
      'lab.feat0.title': 'Unified Test Queue',
      'lab.feat0.desc': 'Receive test requests from hospitals, clinics, virtual care centres, and individual doctors in a single organised queue.',
      'lab.feat1.title': 'Result Entry & Attachments',
      'lab.feat1.desc': 'Enter structured result values with units and normal ranges, or upload scanned reports \u2014 all version-controlled.',
      'lab.feat2.title': 'Multi-Source Integration',
      'lab.feat2.desc': 'Connects seamlessly with appointment data, virtual-care sessions, and home-care workflows via REST & HL7-compatible APIs.',
      'lab.feat3.title': 'Analytics Dashboard',
      'lab.feat3.desc': 'Track test volumes, turnaround time, pending requests, and technician workload with built-in charts and exports.',
      'lab.feat4.title': 'Compliance & Audit Trail',
      'lab.feat4.desc': 'Every action is timestamped and attributed, satisfying HIPAA, ISO 15189, and local regulatory requirements.',
      'lab.feat5.title': 'Faster TAT',
      'lab.feat5.desc': 'Digital handoffs eliminate manual transcription errors and cut average turnaround time by up to 40%.',

      // ── Lab Partner — ecosystem labels ───────────────────────────────────
      'lab.eco0': 'Hospital / Clinic',
      'lab.eco1': 'Virtual Care',
      'lab.eco2': 'Individual Doctor',

      // ── Lab Partner — status lifecycle descs ─────────────────────────────
      'lab.status0.desc': 'Test request created by doctor.',
      'lab.status1.desc': 'Technician assigned; sample collection scheduled.',
      'lab.status2.desc': 'Sample analysis underway in the lab.',
      'lab.status3.desc': 'Results entered and verified.',
      'lab.status4.desc': 'Doctor and patient notified; record updated.',

      // ── Lab Partner — hero stats ──────────────────────────────────────────
      'lab.hero.stat0': 'Faster turnaround time',
      'lab.hero.stat1': 'Paper forms required',
      'lab.hero.stat2': 'Real-time result push',
      'lab.hero.stat3': 'Audit-trail compliance',

      // ── Lab Partner — ecosystem destinations ─────────────────────────────
      'lab.ecosystem.dest0': 'Patient Portal',
      'lab.ecosystem.dest1': 'Doctor Dashboard',

      // ── Lab Partner — status accordion details ────────────────────────────
      'lab.status.detail0': 'Automated notification dispatched to relevant parties.',
      'lab.status.detail1': 'State change recorded in immutable audit log.',

      // ── Lab Partner — testimonials heading ───────────────────────────────
      'lab.trusted': 'Trusted by Lab Partners',

      // ── Hospital Partner — hero stats ─────────────────────────────────────
      'hosp.hero.stat0': 'Patient Onboarding',
      'hosp.hero.stat1': 'Digital Records',
      'hosp.hero.stat2': 'Bed Availability',
      'hosp.hero.stat3': 'Paper Forms',

      // ── Hospital Partner — patient journey steps ──────────────────────────
      'hosp.journey.step1.action': 'Patient walks in / referred',
      'hosp.journey.step1.detail': 'Front desk registers patient in < 3 min',
      'hosp.journey.step2.action': 'Doctor assignment',
      'hosp.journey.step2.detail': 'Specialist doctor linked from provider directory',
      'hosp.journey.step3.action': 'Consultation & Records',
      'hosp.journey.step3.detail': 'Doctor reviews history, writes prescription, orders lab test',
      'hosp.journey.step4.action': 'Bed admission (if needed)',
      'hosp.journey.step4.detail': 'ICU bed allocated — real-time occupancy updated',
      'hosp.journey.step5.action': 'Discharge & follow-up',
      'hosp.journey.step5.detail': 'Discharge summary emailed, next OPD appointment auto-booked',

      // ── Hospital Partner — ecosystem ──────────────────────────────────────
      'hosp.eco.title': 'Connected Healthcare Ecosystem',
      'hosp.eco.sub': 'Your hospital is the hub. Every stakeholder connects seamlessly.',
      'hosp.eco.connects': 'connects to',
      'hosp.eco.feeds': 'feeds into',

      // ── Hospital Partner — dept accordion details ─────────────────────────
      'hosp.dept.detail0': 'Dedicated bed pool with real-time occupancy tracking.',
      'hosp.dept.detail1': 'Assigned doctors and nurses with shift-based schedules.',
      'hosp.dept.detail2': 'Department-level appointment queue and patient list.',

      // ── Hospital Partner — testimonials heading ───────────────────────────
      'hosp.trusted': 'Trusted by Leading Hospitals',

      // ── Doctor Partner — hero ─────────────────────────────────────────────
      'dr.hero.tag': 'For Doctors & Practitioners',
      'dr.hero.title': 'Your Practice, Fully Digital',
      'dr.hero.sub': 'Manage appointments, write digital prescriptions, order lab tests, and review results — all from a single intelligent dashboard built for modern healthcare professionals.',
      'dr.hero.cta': 'Start Practicing Digitally',
      'dr.hero.signin': 'Sign In',
      'dr.hero.stat0': 'Patient consultation notes',
      'dr.hero.stat1': 'Paperless prescriptions',
      'dr.hero.stat2': 'Lab result delivery',
      'dr.hero.stat3': 'Paper lost records',

      // ── Doctor Partner — workflow steps ───────────────────────────────────
      'dr.workflow.title': 'How Your Clinical Day Looks',
      'dr.workflow.sub': 'From morning rounds to evening notes — every step streamlined.',
      'dr.step0.label': 'Patient Arrives & Is Assigned',
      'dr.step0.desc': 'The hospital or clinic front-desk registers the patient and assigns them to your queue. You receive a real-time notification with the chief complaint and past visit history.',
      'dr.step1.label': 'Consult, Prescribe & Refer',
      'dr.step1.desc': 'Write structured digital prescriptions with dosage, duration and refill instructions. Order lab tests or imaging directly from the consultation screen — no separate system needed.',
      'dr.step2.label': 'Lab Results Arrive on Your Dashboard',
      'dr.step2.desc': 'Results from GEO-connected labs appear automatically on the patient\'s record with flags for out-of-range values. Review, annotate and share with the patient in one click.',
      'dr.step3.label': 'Notes, Analytics & Follow-ups',
      'dr.step3.desc': 'Complete consultation notes with ICD-10 codes, schedule follow-up appointments and track patient outcome trends through your analytics dashboard.',

      // ── Doctor Partner — day-in-the-life ──────────────────────────────────
      'dr.day.title': 'A Typical Clinical Day',
      'dr.day.s1.action': 'Morning round notifications',
      'dr.day.s1.detail': '14 patients queued — 3 with urgent flags',
      'dr.day.s2.action': 'First consultation complete',
      'dr.day.s2.detail': 'Digital prescription issued & lab order placed',
      'dr.day.s3.action': 'Lab results received',
      'dr.day.s3.detail': '2 results flagged — reviewed & annotated in-app',
      'dr.day.s4.action': 'Video consult session',
      'dr.day.s4.detail': 'Remote patient follow-up, notes auto-saved',
      'dr.day.s5.action': 'End-of-day summary',
      'dr.day.s5.detail': 'Analytics dashboard shows 18 patients seen today',

      // ── Doctor Partner — features ─────────────────────────────────────────
      'dr.features.title': 'Built for How Doctors Actually Work',
      'dr.features.sub': 'Every feature is designed around clinical workflows — not administrative ones.',
      'dr.feat0.title': 'Smart Appointment Queue',
      'dr.feat0.desc': 'See today\'s patients at a glance with their chief complaint, wait time, and prior visit count. Manage walk-ins alongside booked slots.',
      'dr.feat1.title': 'Digital Prescriptions',
      'dr.feat1.desc': 'Search drugs by name or ICD-10, set dosage and duration, and issue prescriptions that patients can access on their phone instantly.',
      'dr.feat2.title': 'Lab Orders & Results',
      'dr.feat2.desc': 'Order any diagnostic test from your dashboard. Results from partner labs are pushed to you and the patient simultaneously when ready.',
      'dr.feat3.title': 'AI-Assisted Clinical Notes',
      'dr.feat3.desc': 'Dictate or type SOAP notes. AI suggests ICD-10 codes, flags drug interactions, and summarises prior visit patterns — saving up to 30 minutes per day.',
      'dr.feat4.title': 'Patient History Timeline',
      'dr.feat4.desc': 'A chronological view of every visit, prescription, lab result, and imaging report for each patient — always current, never lost.',
      'dr.feat5.title': 'Telemedicine / Video Consult',
      'dr.feat5.desc': 'Start a HIPAA-compliant video call from inside the patient record. Patients join with one tap, no app download required.',

      // ── Doctor Partner — ecosystem ────────────────────────────────────────
      'dr.ecosystem.title': 'Your Connected Clinical Network',
      'dr.ecosystem.sub': 'GEO connects every stakeholder so data flows to you — not the other way around.',
      'dr.ecosystem.sends': 'sends data to',
      'dr.ecosystem.yourDashboard': 'Doctor Dashboard',
      'dr.ecosystem.delivers': 'delivers to',
      'dr.eco0': 'Patients',
      'dr.eco1': 'Hospitals & Clinics',
      'dr.eco2': 'Labs & Diagnostics',
      'dr.ecosystem.dest0': 'Prescriptions → Patient',
      'dr.ecosystem.dest1': 'Orders → Lab Partner',

      // ── Doctor Partner — testimonials ─────────────────────────────────────
      'dr.trusted': 'Trusted by Doctors Across India',

      // ── Doctor Partner — auth form ────────────────────────────────────────
      'dr.form.title': 'Join GEO as a Doctor',
      'dr.form.sub': 'Sign in to your existing account or register as a new practitioner.',
      'dr.form.tabSignin': 'Sign In',
      'dr.form.tabRegister': 'Register',
      'dr.form.email': 'Email Address',
      'dr.form.password': 'Password',
      'dr.form.passwordHint': 'Minimum 8 characters',
      'dr.form.confirm': 'Confirm Password',
      'dr.form.firstName': 'First Name',
      'dr.form.lastName': 'Last Name',
      'dr.form.phone': 'Phone Number',
      'dr.form.specialization': 'Specialization',
      'dr.form.license': 'Medical License / Registration Number',
      'dr.form.hospital': 'Hospital Affiliation (optional)',
      'dr.form.signinBtn': 'Sign In',
      'dr.form.noAccount': 'No account?',
      'dr.form.registerLink': 'Register here',
      'dr.form.submit': 'Create Doctor Account',
      'dr.form.alreadyReg': 'Already registered?',
      'dr.form.signinLink': 'Sign in here',
      'dr.form.success.title': 'Application Submitted!',
      'dr.form.success.sub': 'Your doctor account is under review. You will receive an email once your credentials are verified and the account is activated.',
      'dr.form.backHome': 'Go back to Home',

      // ── Patient Partner — hero ────────────────────────────────────────────
      'pt.hero.tag': 'For Patients & Families',
      'pt.hero.title': 'Your Health, In Your Hands',
      'pt.hero.sub': 'Book appointments with top doctors, receive digital prescriptions, access your lab results the moment they are ready, and carry your full medical history — all in one secure patient portal.',
      'pt.hero.cta': 'Get Started Free',
      'pt.hero.signin': 'Sign In',
      'pt.hero.stat0': 'to book an appointment',
      'pt.hero.stat1': 'Digital health records',
      'pt.hero.stat2': 'Access to your data',
      'pt.hero.stat3': 'Paper forms',

      // ── Patient Partner — workflow steps ──────────────────────────────────
      'pt.workflow.title': 'How Your Care Journey Works',
      'pt.workflow.sub': 'From your first registration to ongoing care — every step is simple and seamless.',
      'pt.step0.label': 'Register & Complete Your Profile',
      'pt.step0.desc': 'Create your free account in minutes. Add your basic medical history, allergies, and emergency contacts so your doctor has the full picture from the first visit.',
      'pt.step1.label': 'Book an Appointment',
      'pt.step1.desc': 'Search GEO-connected doctors and hospitals by specialty, location, or language. Pick a time slot that suits you — in-person or a video consultation from home.',
      'pt.step2.label': 'Attend & Receive Your Prescription',
      'pt.step2.desc': 'After your consultation, your digital prescription appears in your portal instantly — no paper required. Share it with any pharmacy directly from the app.',
      'pt.step3.label': 'Track Results & Health History',
      'pt.step3.desc': 'Lab results are pushed to your portal the moment the lab uploads them. Your complete health timeline — every visit, prescription, and test — is always one tap away.',

      // ── Patient Partner — day-in-the-life ─────────────────────────────────
      'pt.day.title': 'A Typical Patient Day',
      'pt.day.s1.action': 'Searched for a cardiologist',
      'pt.day.s1.detail': 'Filtered by language & availability',
      'pt.day.s2.action': 'Appointment booked for 2 PM',
      'pt.day.s2.detail': 'Confirmation SMS sent instantly',
      'pt.day.s3.action': 'Video consultation completed',
      'pt.day.s3.detail': 'Prescription ready in the app',
      'pt.day.s4.action': 'Digital prescription received',
      'pt.day.s4.detail': 'Shared with pharmacy via link',
      'pt.day.s5.action': 'Lab results uploaded',
      'pt.day.s5.detail': 'Notified — no out-of-range values',

      // ── Patient Partner — features ─────────────────────────────────────────
      'pt.features.title': 'Everything You Need for Your Health',
      'pt.features.sub': 'Simple tools that put you in control of your healthcare journey.',
      'pt.feat0.title': 'Easy Appointment Booking',
      'pt.feat0.desc': 'Book with any GEO-connected doctor or hospital. Filter by specialty, language, distance, and availability. Cancel or reschedule anytime.',
      'pt.feat1.title': 'Digital Prescription Access',
      'pt.feat1.desc': 'Your prescriptions are always in the app — never lost, never faded. Share them with any pharmacy in seconds or get home delivery.',
      'pt.feat2.title': 'Lab Results in Real-Time',
      'pt.feat2.desc': 'Receive notifications the moment your results are ready. Normal-range highlights make it easy to understand without medical jargon.',
      'pt.feat3.title': 'Medical History Timeline',
      'pt.feat3.desc': 'A chronological record of every consultation, prescription, and test result — organised, secure, and always accessible.',
      'pt.feat4.title': 'Video Consultations',
      'pt.feat4.desc': 'Connect with your doctor from home for follow-ups, prescription renewals, or non-emergency concerns. No app download needed.',
      'pt.feat5.title': 'Secure & Private',
      'pt.feat5.desc': 'Your health data is encrypted end-to-end. Only you and the healthcare providers you authorise can access your records.',

      // ── Patient Partner — ecosystem ───────────────────────────────────────
      'pt.ecosystem.title': 'Your Health Ecosystem',
      'pt.ecosystem.sub': 'GEO connects every stakeholder so your health data reaches you automatically — no chasing required.',
      'pt.ecosystem.sends': 'sends data to',
      'pt.ecosystem.yourDashboard': 'Patient Portal',
      'pt.ecosystem.delivers': 'shows you',
      'pt.eco0': 'Hospitals & Clinics',
      'pt.eco1': 'Your Doctors',
      'pt.eco2': 'Labs & Diagnostics',
      'pt.ecosystem.dest0': 'My Prescriptions',
      'pt.ecosystem.dest1': 'My Lab Reports',
      'pt.ecosystem.dest2': 'My Appointments',

      // ── Patient Partner — testimonials ────────────────────────────────────
      'pt.trusted': 'Trusted by Patients Across India',

      // ── Patient Partner — auth form ───────────────────────────────────────
      'pt.form.title': 'Create Your Patient Account',
      'pt.form.sub': 'Sign in or register — always free for patients.',
      'pt.form.tabSignin': 'Sign In',
      'pt.form.tabRegister': 'Register',
      'pt.form.email': 'Email Address',
      'pt.form.password': 'Password',
      'pt.form.passwordHint': 'Minimum 8 characters',
      'pt.form.confirm': 'Confirm Password',
      'pt.form.firstName': 'First Name',
      'pt.form.lastName': 'Last Name',
      'pt.form.phone': 'Phone Number',
      'pt.form.dob': 'Date of Birth',
      'pt.form.gender': 'Gender',
      'pt.form.signinBtn': 'Sign In',
      'pt.form.noAccount': 'No account?',
      'pt.form.registerLink': 'Register here',
      'pt.form.submit': 'Create Free Account',
      'pt.form.alreadyReg': 'Already registered?',
      'pt.form.signinLink': 'Sign in here',
      'pt.form.success.title': 'Account Created!',
      'pt.form.success.sub': 'Welcome to GEO. Your secure health portal is ready. Sign in to book your first appointment.',
      'pt.form.backHome': 'Go back to Home',

    },

  },

  hi: {

    translation: {

      'common.loading': 'लोड हो रहा है...',

      'nav.home': 'होम',

      'common.close': 'बंद करें',

      'nav.departmentAccess': 'विभाग प्रवेश',

      'nav.dashboard': 'डैशबोर्ड',

      'nav.providers': 'प्रोवाइडर',

      'nav.appointments': 'अपॉइंटमेंट',

      'nav.records': 'रिकॉर्ड',

      'nav.profile': 'प्रोफ़ाइल',

      'nav.consents': 'सहमति',

      'nav.billing': 'बिलिंग',

      'nav.admin': 'प्रशासन',

      'nav.hospitalAdmin': 'अस्पताल प्रशासन',

      'nav.login': 'लॉगिन',

      'nav.register': 'रजिस्टर',

      'nav.logout': 'लॉगआउट',

      'nav.language': 'भाषा',

      'auth.login.title': 'जीईओ में साइन इन करें',

      'auth.login.email': 'ईमेल पता',

      'auth.login.password': 'पासवर्ड',

      'auth.login.submit': 'साइन इन',

      'auth.login.signupCta': 'खाता नहीं है? साइन अप करें',

      'auth.login.selectedPersona': 'आपने {{persona}} पोर्टल चुना है',

      'auth.register.title': 'खाता बनाएँ',

      'auth.register.hospitalName': 'अस्पताल का नाम',

      'auth.register.firstName': 'पहला नाम',

      'auth.register.lastName': 'अंतिम नाम',

      'auth.register.email': 'ईमेल पता',

      'auth.register.password': 'पासवर्ड',

      'auth.register.phone': 'फ़ोन',

      'auth.register.role': 'भूमिका',

      'auth.register.address': 'पता',

      'auth.register.registrationNumber': 'पंजीकरण संख्या',

      'auth.register.yearsOfService': 'सेवा के वर्ष',

      'auth.register.services': 'सेवा लाइनें / विभाग',

      'auth.register.servicesHelper': 'सभी चुनें जो लागू हों',

      'auth.register.submit': 'साइन अप',

      'auth.register.loginCta': 'पहले से खाता है? साइन इन करें',

      'roles.patient': 'रोगी',

      'roles.doctor': 'डॉक्टर',

      'roles.nurse': 'नर्स',

      'roles.hospital': 'अस्पताल',

      'roles.staff': 'स्टाफ',

      'roles.admin': 'प्रशासक',

      'roles.pharmacy': 'फार्मेसी',

      'landing.badge': 'हेल्थकेयर ईकोसिस्टम',

      'landing.title': 'GEO-मेडिको हेल्थकेयर ERP',

      'landing.subtitle': 'एआई-पावर्ड डायग्नोसिस, मल्टी-रोल डैशबोर्ड और सहज एकीकरण के साथ संपूर्ण हेल्थकेयर प्रबंधन प्लेटफ़ॉर्म।',

      'landing.cta.primary': 'डैशबोर्ड पर जाएँ',

      'landing.cta.primary.anon': 'जारी रखने के लिए लॉगिन करें',

      'landing.cta.register': 'नया उपयोगकर्ता? रजिस्टर करें',

      'landing.cta.department': 'विभाग पहुंच',

      'landing.sections.user.title': 'यूज़र प्रबंधन',

      'landing.sections.user.subtitle': 'रोगी, डॉक्टर, नर्स',

      'landing.sections.user.desc': 'सुरक्षित पहुँच और भूमिका-आधारित वर्कफ़्लो के साथ रोगी, डॉक्टर, नर्स और स्टाफ को ऑनबोर्ड और प्रबंधित करें।',

      'landing.sections.user.chips': ['रोगी', 'डॉक्टर', 'नर्स'],

      'landing.sections.hospital.title': 'अस्पताल प्रबंधन',

      'landing.sections.hospital.subtitle': 'अस्पताल एवं विभाग',

      'landing.sections.hospital.desc': 'अस्पताल, विभाग और रोस्टर प्रबंधित करें। एडमिन सभी स्थानों की निगरानी एक ही स्थान से करें।',

      'landing.sections.hospital.chips': ['अस्पताल', 'विभाग', 'रोस्टर'],

      'landing.sections.pharmacy.title': 'फार्मेसी प्रबंधन',

      'landing.sections.pharmacy.subtitle': 'इन्वेंटरी, खरीद, ऑर्डर, शिपमेंट',

      'landing.sections.pharmacy.desc': 'इन्वेंटरी ट्रैक करें, खरीद ऑर्डर संभालें, और ऑडिट ट्रेल के साथ शिपमेंट प्रबंधित करें।',

      'landing.sections.pharmacy.chips': ['इन्वेंटरी', 'खरीद', 'शिपमेंट'],

      'landing.sections.lab.title': 'लैब प्रबंधन',

      'landing.sections.lab.subtitle': 'टेस्ट, सैंपल, रिपोर्ट',

      'landing.sections.lab.desc': 'लैब वर्कफ़्लो के लिए प्लेसहोल्डर: टेस्ट ऑर्डर, सैंपल ट्रैकिंग और रिपोर्ट डिलीवरी।',

      'landing.sections.lab.chips': ['टेस्ट', 'सैंपल', 'रिपोर्ट'],

      'landing.sections.homeCare.title': 'होम बेस्ड केयर प्रबंधन',

      'landing.sections.homeCare.subtitle': 'होम विज़िट, केयर प्लान, मॉनिटरिंग',

      'landing.sections.homeCare.desc': 'घर-आधारित सेवाओं के लिए प्लेसहोल्डर: विज़िट शेड्यूलिंग, केयर प्लान और रिमोट मॉनिटरिंग।',

      'landing.sections.homeCare.chips': ['होम विज़िट', 'केयर प्लान', 'मॉनिटरिंग'],

      'landing.sections.virtualCare.title': 'वर्चुअल केयर प्रबंधन',

      'landing.sections.virtualCare.subtitle': 'टेली-कंसल्टेशन, ट्रायेज, फॉलो-अप',

      'landing.sections.virtualCare.desc': 'वर्चुअल परामर्श, रिमोट ट्रायेज और डिजिटल फॉलो-अप के लिए प्लेसहोल्डर।',

      'landing.sections.virtualCare.chips': ['वीडियो कंसल्ट', 'रिमोट ट्रायेज', 'फॉलो-अप'],

      'landing.sections.insurance.title': 'बीमा प्रबंधन',

      'landing.sections.insurance.subtitle': 'क्लेम, प्री-ऑथ, सेटलमेंट',

      'landing.sections.insurance.desc': 'बीमा वर्कफ़्लो के लिए प्लेसहोल्डर: क्लेम प्रोसेसिंग, प्री-ऑथराइजेशन और सेटलमेंट ट्रैकिंग।',

      'landing.sections.insurance.chips': ['क्लेम', 'प्री-ऑथ', 'सेटलमेंट'],

      'landing.sections.ambulance.title': 'स्मार्ट एम्बुलेंस प्रबंधन',

      'landing.sections.ambulance.subtitle': 'डिस्पैच, ट्रैकिंग, हैंडऑफ',

      'landing.sections.ambulance.desc': 'एम्बुलेंस डिस्पैच, लाइव ट्रैकिंग और इमरजेंसी हैंडऑफ समन्वय के लिए प्लेसहोल्डर।',

      'landing.sections.ambulance.chips': ['डिस्पैच', 'लाइव ट्रैकिंग', 'ER हैंडऑफ'],

      'landing.sections.urgentCare.title': 'अर्जेंट केयर प्रबंधन',

      'landing.sections.urgentCare.subtitle': 'फास्ट ट्रायेज, कतार, स्थिरीकरण',

      'landing.sections.urgentCare.desc': 'त्वरित ट्रायेज, कतार प्रबंधन और स्थिरीकरण वर्कफ़्लो के लिए प्लेसहोल्डर।',

      'landing.sections.urgentCare.chips': ['फास्ट ट्रायेज', 'कतार बोर्ड', 'स्थिरीकरण'],

      'landing.sections.rehab.title': 'लॉजिस्टिक्स / रिहैबिलिटेशन सेंटर प्रबंधन',

      'landing.sections.rehab.subtitle': 'ट्रांसपोर्ट, थेरेपी, रिकवरी',

      'landing.sections.rehab.desc': 'मरीज ट्रांसपोर्ट, रिहैब प्लानिंग और रिकवरी ट्रैकिंग के लिए प्लेसहोल्डर।',

      'landing.sections.rehab.chips': ['ट्रांसपोर्ट', 'थेरेपी प्लान', 'रिकवरी ट्रैकिंग'],

      'persona.bot.title': 'अभि',

      'persona.bot.welcome': 'स्वागत है! आप किस भूमिका में हैं?',

      'persona.bot.fallback': 'अपनी भूमिका के अनुसार पोर्टल चुनें।',

      'persona.bot.copy.patient': 'अपॉइंटमेंट, रिकॉर्ड और बिलिंग देखें।',

      'persona.bot.copy.doctor': 'शेड्यूल, मरीज, और रिकॉर्ड की समीक्षा करें।',

      'persona.bot.copy.nurse': 'मरीज शेड्यूलिंग और समन्वय संभालें।',

      'persona.bot.copy.admin': 'अस्पताल, विभाग और उपयोगकर्ताओं की निगरानी करें।',

      'persona.bot.copy.pharmacy': 'इन्वेंटरी, खरीद और शिपमेंट प्रबंधित करें।',

      'persona.bot.cta.portal': 'मेरे पोर्टल पर जाएँ',

      'persona.bot.cta.login': 'जारी रखने के लिए लॉगिन करें',

      'persona.bot.cta.register': 'नए हैं? रजिस्टर करें',

      'persona.bot.prompt': 'आगे बढ़ने के लिए एक पर्सोना चुनें।',

      // ── नया लैंडिंग पेज ──────────────────────────────────────────────

      'landing.hero.badge': 'भारत का इंटेलिजेंट हेल्थकेयर प्लेटफ़ॉर्म',

      'landing.hero.titleLine1': 'हेल्थकेयर,',

      'landing.hero.titleHighlight': 'पुनर्कल्पित',

      'landing.hero.titleLine2': 'भारत के लिए।',

      'landing.hero.subtitle': 'एक प्लेटफ़ॉर्म जो मरीज़, डॉक्टर, अस्पताल, लैब और फार्मेसी को जोड़ता है — ओड़िया, हिंदी और अंग्रेज़ी में AI ट्रायेज के साथ।',

      'landing.hero.cta.started': 'निःशुल्क शुरू करें',

      'landing.hero.cta.dashboard': 'डैशबोर्ड पर जाएँ',

      'landing.stats.doctors': 'सत्यापित डॉक्टर',

      'landing.stats.hospitals': 'अस्पताल',

      'landing.stats.uptime': 'अपटाइम',

      'landing.stats.languages': 'भाषाएँ',

      'landing.trust.security': 'HIPAA-ग्रेड सुरक्षा',

      'landing.trust.fhir': 'FHIR R4 अनुरूप',

      'landing.trust.multilang': 'ओड़िया / हिंदी / अंग्रेज़ी',

      'landing.trust.ai': 'AI-सहायक ट्रायेज',

      'landing.trust.beds': 'रियल-टाइम बेड प्रबंधन',

      'landing.section.audience.overline': 'किसके लिए है?',

      'landing.section.audience.title': 'हर हेल्थकेयर भूमिका के लिए बनाया गया',

      'landing.section.features.overline': 'प्लेटफ़ॉर्म विशेषताएँ',

      'landing.section.features.title': 'आपके क्लिनिक को जो चाहिए, वह सब',

      'landing.section.ecosystem.overline': 'पूर्ण इकोसिस्टम',

      'landing.section.ecosystem.title': 'हर हेल्थकेयर सेवा, जुड़ी हुई',

      'landing.section.testimonials.overline': 'प्रशंसापत्र',

      'landing.section.testimonials.title': 'पूरे भारत में विश्वसनीय',

      'landing.audience.patient.title': 'रोगियों के लिए',

      'landing.audience.patient.desc': 'अपॉइंटमेंट बुक करें, रिकॉर्ड देखें और अपने AI गाइड अभि से बात करें।',

      'landing.audience.patient.cta': 'रोगी लॉगिन',

      'landing.audience.patient.chips': ['अपॉइंटमेंट बुक करें', 'मेडिकल रिकॉर्ड', 'वॉयस इनटेक'],

      'landing.audience.doctor.title': 'डॉक्टरों के लिए',

      'landing.audience.doctor.desc': 'स्मार्ट शेड्यूल, 4-व्यू कैलेंडर, AI नोट्स और ड्यूटी ट्रैकिंग।',

      'landing.audience.doctor.cta': 'डॉक्टर लॉगिन',

      'landing.audience.doctor.chips': ['डे व्यू', 'AI नोट्स', 'ड्यूटी रोस्टर'],

      'landing.audience.hospital.title': 'अस्पतालों के लिए',

      'landing.audience.hospital.desc': 'बेड, विभाग, नर्स और बिलिंग — एक एडमिन पैनल में।',

      'landing.audience.hospital.cta': 'अस्पताल रजिस्टर करें',

      'landing.audience.hospital.chips': ['बेड प्रबंधन', 'विभाग', 'नर्स रोस्टर'],

      'landing.audience.partner.title': 'भागीदारों के लिए',

      'landing.audience.partner.desc': 'लैब, फार्मेसी, बीमा और एम्बुलेंस — एक नेटवर्क पर।',

      'landing.audience.partner.cta': 'अभी जुड़ें',

      'landing.audience.partner.chips': ['लैब', 'फार्मेसी', 'बीमा'],

      'landing.audience.virtualcare.title': 'होम केयर और वर्चुअल केयर',

      'landing.audience.virtualcare.desc': 'AI-प्रबंधित क्रॉनिक रोग कार्यक्रम, होम हेल्थ मॉनिटरिंग और वर्चुअल केयर सेंटर — कहीं से भी।',

      'landing.audience.virtualcare.cta': 'वर्चुअल केयर जॉइन करें',

      'landing.audience.virtualcare.chips': ['वर्चुअल केयर', 'होम मॉनिटरिंग', 'टेलीकंसल्टेशन', 'रेफ़रल'],

      'landing.feature.triage.title': 'AI-संचालित ट्रायेज',

      'landing.feature.triage.desc': 'ओड़िया, हिंदी या अंग्रेज़ी में लक्षण बताएं। हमारा AI आपकी चिंता समझता है और सही विशेषज्ञ तक पहुँचाता है।',

      'landing.feature.triage.cta': 'सिम्पटम बॉट आज़माएं',

      'landing.feature.schedule.title': 'स्मार्ट डॉक्टर शेड्यूलिंग',

      'landing.feature.schedule.desc': 'डे व्यू, मंथ व्यू, अपॉइंटमेंट फ़िल्टर और ड्यूटी ट्रैकिंग — सब एक स्क्रीन पर।',

      'landing.feature.schedule.cta': 'डॉक्टर पोर्टल देखें',

      'landing.feature.beds.title': 'पूर्ण बेड और एडमिशन प्रबंधन',

      'landing.feature.beds.desc': 'मरीज़ भर्ती करें, अपॉइंटमेंट लिंक करें, वार्ड बेड प्रबंधित करें — रियल-टाइम स्टेटस के साथ।',

      'landing.feature.beds.cta': 'हॉस्पिटल एडमिन',

      'landing.testimonial.0.quote': 'अस्पतालों में ड्यूटी रोस्टर फ़ीचर मेरे हर हफ्ते कई घंटे बचाता है। सब कुछ एक स्क्रीन पर दिखता है।',

      'landing.testimonial.0.name': 'डॉ. राजेश कुमार',

      'landing.testimonial.0.role': 'कार्डियोलॉजिस्ट, AIIMS भुवनेश्वर',

      'landing.testimonial.1.quote': 'मैंने पहली बार ओड़िया में वॉयस से अपॉइंटमेंट बुक किया। अभि ने पूरी तरह समझा।',

      'landing.testimonial.1.name': 'प्रिया नायक',

      'landing.testimonial.1.role': 'रोगी, कटक',

      'landing.testimonial.2.quote': 'बेड प्रबंधन और विभाग बिलिंग अब बहुत आसान है। हमने 60% कागज़ी काम कम किया।',

      'landing.testimonial.2.name': 'एडमिन, अपोलो क्लिनिक',

      'landing.testimonial.2.role': 'हॉस्पिटल एडमिन, भुवनेश्वर',

      'landing.footer.title': 'अपने अस्पताल को आधुनिक बनाने के लिए तैयार हैं?',

      'landing.footer.desc': 'GeoMedico पर पहले से 120+ अस्पताल हैं। मिनटों में सेटअप — कोई IT टीम की ज़रूरत नहीं।',

      'landing.footer.demo': 'डेमो अनुरोध करें',

      'landing.footer.register': 'निःशुल्क रजिस्टर करें',

      // ── PersonaRouterBot (LLM संस्करण) ──────────────────────────────

      'persona.bot.abhi.status': 'GeoMedico AI गाइड · ऑनलाइन',

      'persona.bot.abhi.welcome': 'नमस्ते! मैं अभि हूँ \uD83D\uDC4B GeoMedico का AI गाइड। बताएं — अपॉइंटमेंट बुक करना, अस्पताल प्रबंधन, डॉक्टर शेड्यूल, या कुछ और।',

      'persona.bot.abhi.thinking': 'अभि सोच रहा है\u2026',

      'persona.bot.abhi.quickLabel': 'त्वरित विकल्प',

      'persona.bot.abhi.placeholder': 'कुछ भी पूछें\u2026',

      'persona.bot.labels.patient': 'रोगी पोर्टल',

      'persona.bot.labels.doctor': 'डॉक्टर पोर्टल',

      'persona.bot.labels.hospital': 'हॉस्पिटल एडमिन',

      'persona.bot.labels.nurse': 'नर्स पोर्टल',

      'persona.bot.labels.pharmacy': 'फार्मेसी पोर्टल',

      'persona.bot.quick.appointment': 'अपॉइंटमेंट बुक करें',

      'persona.bot.quick.doctorSchedule': 'डॉक्टर शेड्यूल',

      'persona.bot.quick.hospitalAdmin': 'हॉस्पिटल एडमिन',

      'persona.bot.quick.pharmacy': 'फार्मेसी टूल्स',

      'persona.bot.goTo': '{{portal}} पर जाएँ',

      // ── सामान्य UI ────────────────────────────────────────────────────────

      'common.save': 'सहेजें',

      'common.cancel': 'रद्द करें',

      'common.refresh': 'रिफ्रेश',

      'common.edit': 'संपादित करें',

      'common.delete': 'हटाएँ',

      'common.actions': 'क्रिया',

      'common.status': 'स्थिति',

      'common.active': 'सक्रिय',

      'common.inactive': 'निष्क्रिय',

      'common.search': 'खोजें',

      'common.filter': 'फ़िल्टर',

      'common.noData': 'कोई डेटा नहीं मिला।',

      'common.error': 'एक त्रुटि हुई।',

      'common.backHome': 'होम पर वापस जाएँ',

      'common.registerFree': 'निःशुल्क रजिस्टर करें',

      'common.login': 'लॉगिन करें',

      // ── डेमो अनुरोध पेज ──────────────────────────────────────────────────

      'demo.badge': 'व्यक्तिगत डेमो',

      'demo.title': 'GEOMEDICO को एक्शन में देखें',

      'demo.subtitle': 'हमारी हेल्थकेयर सॉल्यूशन्स टीम के साथ एक नि:शुल्क डेमो शेड्यूल करें।',

      'demo.whatToExpect': 'क्या उम्मीद करें',

      'demo.benefit.0': 'आपके उपयोग के अनुसार पूर्ण प्लेटफॉर्म वॉकथ्रू',

      'demo.benefit.1': 'हमारी सॉल्यूशन टीम से मिलें और लाइव प्रश्न पूछें',

      'demo.benefit.2': 'लचीला शेड्यूलिंग — 30 या 60 मिनट के सत्र',

      'demo.benefit.3': 'HIPAA और FHIR अनुपालन अवलोकन शामिल है',

      'demo.alreadySigned.title': 'पहले से साइन अप किया है?',

      'demo.alreadySigned.body': 'खुद प्लेटफॉर्म एक्सप्लोर करने के लिए लॉगिन करें या नि:शुल्क खाता बनाएं।',

      'demo.form.title': 'अपना डेमो अनुरोध करें',

      'demo.form.subtitle': 'अपना विवरण भरें और हम 1–2 व्यावसायिक दिनों में आपसे संपर्क करेंगे।',

      'demo.form.fullName': 'पूरा नाम *',

      'demo.form.email': 'कार्य ईमेल *',

      'demo.form.phone': 'फ़ोन नंबर',

      'demo.form.organization': 'संगठन / कंपनी',

      'demo.form.role': 'आपकी भूमिका',

      'demo.form.message': 'आप क्या हासिल करना चाहते हैं?',

      'demo.form.submit': 'मेरा नि:शुल्क डेमो अनुरोध करें',

      'demo.form.required': 'पूरा नाम और ईमेल आवश्यक है।',

      'demo.form.submitError': 'सबमिट करने में विफल। कृपया पुनः प्रयास करें।',

      'demo.success.title': 'अनुरोध प्राप्त हुआ!',

      'demo.success.body': 'GEOMEDICO में आपकी रुचि के लिए धन्यवाद। हमारी टीम आपके अनुरोध की समीक्षा करेगी और आपके व्यक्तिगत डेमो के लिए 1–2 व्यावसायिक दिनों में संपर्क करेगी।',

      'demo.role.hospitalAdmin': 'अस्पताल प्रशासक',

      'demo.role.doctor': 'हेल्थकेयर प्रदाता / डॉक्टर',

      'demo.role.clinicOwner': 'क्लिनिक मालिक',

      'demo.role.itManager': 'हेल्थकेयर IT मैनेजर',

      'demo.role.government': 'सरकार / सार्वजनिक स्वास्थ्य',

      'demo.role.insurance': 'बीमा कंपनी',

      'demo.role.pharmacy': 'फार्मेसी चेन',

      'demo.role.other': 'अन्य',

      // ── बिलिंग पेज ───────────────────────────────────────────────────────

      'billing.title': 'बिलिंग और सदस्यता',

      'billing.subscriptions': 'सक्रिय सदस्यताएँ',

      'billing.noSubscriptions': 'कोई सक्रिय सदस्यता नहीं।',

      'billing.transactions': 'लेनदेन इतिहास',

      'billing.col.date': 'तारीख',

      'billing.col.type': 'प्रकार',

      'billing.col.amount': 'राशि',

      'billing.col.status': 'स्थिति',

      'billing.col.reference': 'संदर्भ',

      // ── सहमति पेज ────────────────────────────────────────────────────────

      'consents.title': 'सहमति',

      'consents.subtitle': 'अपने रिकॉर्ड तक पहुँच अनुरोधों को स्वीकृत या अस्वीकार करें।',

      'consents.col.provider': 'प्रदाता',

      'consents.col.purpose': 'उद्देश्य',

      'consents.col.scope': 'दायरा',

      'consents.col.requested': 'अनुरोध किया',

      'consents.col.expires': 'समाप्ति',

      'consents.none': 'कोई सहमति अनुरोध नहीं।',

      'consents.approve': 'स्वीकृत करें',

      'consents.reject': 'अस्वीकार करें',

      'consents.revoke': 'रद्द करें',

      'consents.approved': 'सहमति स्वीकृत।',

      'consents.rejected': 'सहमति अस्वीकृत।',

      'consents.revoked': 'सहमति रद्द।',

      'consents.loadError': 'सहमति लोड नहीं हो सकी।',

      // ── डैशबोर्ड ─────────────────────────────────────────────────────────

      'dashboard.welcome': 'स्वागत है, {{name}}',

      'dashboard.stat.patients': 'मरीज़',

      'dashboard.stat.doctors': 'डॉक्टर',

      'dashboard.stat.providers': 'प्रोवाइडर',

      'dashboard.stat.appointments': 'अपॉइंटमेंट',

      'dashboard.stat.records': 'रिकॉर्ड',

      'dashboard.stat.billing': 'बिलिंग',

      'dashboard.stat.prescriptions': 'प्रिस्क्रिप्शन',

      'dashboard.stat.departments': 'विभाग',

      'dashboard.appt.scheduled': 'शेड्यूल्ड',

      'dashboard.appt.served': 'सेवित',

      'dashboard.appt.cancelled': 'रद्द',

      'dashboard.appt.completed': 'पूर्ण',

      'dashboard.symptomBot': 'AI लक्षण परीक्षक',

      // ── मरीज़ प्रोफ़ाइल ───────────────────────────────────────────────────

      'profile.title': 'मेरी प्रोफ़ाइल',

      'profile.unavailable': 'मरीज़ प्रोफ़ाइल उपलब्ध नहीं',

      'profile.unavailableDesc': 'यह अनुभाग केवल मरीज़ खातों के लिए उपलब्ध है।',

      'profile.loadError': 'प्रोफ़ाइल लोड नहीं हो सकी',

      'profile.section.personal': 'व्यक्तिगत जानकारी',

      'profile.section.health': 'स्वास्थ्य जानकारी',

      'profile.section.emergency': 'आपातकालीन संपर्क',

      'profile.firstName': 'पहला नाम',

      'profile.lastName': 'अंतिम नाम',

      'profile.dob': 'जन्म तिथि',

      'profile.gender': 'लिंग',

      'profile.bloodGroup': 'रक्त समूह',

      'profile.abha': 'ABHA नंबर',

      'profile.phone': 'फ़ोन नंबर',

      'profile.address': 'पता',

      'profile.height': 'ऊँचाई (सेमी)',

      'profile.weight': 'वज़न (किग्रा)',

      'profile.conditions': 'पुरानी बीमारियाँ (एक प्रति पंक्ति)',

      'profile.medications': 'स्थायी दवाएँ (एक प्रति पंक्ति)',

      'profile.allergies': 'ज्ञात एलर्जी (एक प्रति पंक्ति)',

      'profile.emergencyName': 'आपातकालीन संपर्क नाम',

      'profile.emergencyRelation': 'संबंध',

      'profile.emergencyPhone': 'आपातकालीन फ़ोन',

      'profile.save': 'प्रोफ़ाइल सहेजें',

      'profile.savedSuccess': 'प्रोफ़ाइल सफलतापूर्वक अपडेट।',

      'profile.savedError': 'प्रोफ़ाइल अपडेट करने में विफल।',

      // ── प्रोवाइडर पेज ────────────────────────────────────────────────────

      'providers.title': 'हेल्थकेयर प्रोवाइडर',

      'providers.createProfile': 'मेरी प्रोवाइडर प्रोफ़ाइल बनाएँ',

      'providers.col.name': 'नाम',

      'providers.col.type': 'प्रकार',

      'providers.col.specialization': 'विशेषता',

      'providers.col.email': 'ईमेल',

      'providers.col.phone': 'फ़ोन',

      'providers.col.city': 'शहर',

      'providers.col.rating': 'रेटिंग',

      'providers.col.status': 'स्थिति',

      'providers.required': 'नाम और प्रकार आवश्यक हैं।',

      // ── नर्स डैशबोर्ड ────────────────────────────────────────────────────

      'nurse.title': 'नर्स डैशबोर्ड',

      'nurse.tab.caseload': 'मेरा केसलोड',

      'nurse.tab.schedule': 'शेड्यूल और शिफ्ट',

      'nurse.tab.profile': 'मेरी प्रोफ़ाइल',

      'nurse.stat.activeCases': 'सक्रिय केस',

      'nurse.stat.tasksToday': 'आज के कार्य',

      'nurse.stat.upcomingShifts': 'आगामी शिफ्ट',

      'nurse.stat.patientsAssigned': 'असाइन्ड मरीज़',

      'nurse.editProfile': 'प्रोफ़ाइल संपादित करें',

      'nurse.specialization': 'विशेषता',

      'nurse.qualification': 'योग्यता',

      'nurse.licenseNumber': 'लाइसेंस नंबर',

      'nurse.employmentType': 'रोजगार प्रकार',

      'nurse.shift': 'पसंदीदा शिफ्ट',

      'nurse.availability': 'उपलब्धता स्थिति',

      'nurse.loadError': 'नर्स डेटा लोड करने में विफल',

      'nurse.saveSuccess': 'प्रोफ़ाइल सफलतापूर्वक अपडेट',

      'nurse.tab.tasks': 'कार्य',

      'nurse.tab.myPatients': 'मेरे मरीज़',

      'nurse.tab.shifts': 'शिफ्ट',

      'nurse.tab.performance': 'प्रदर्शन',

      'nurse.stat.overdue': 'बकाया',

      'nurse.stat.activePatients': 'सक्रिय मरीज़',

      'nurse.stat.pendingTasks': 'लंबित कार्य',

      'nurse.tasks.heading': 'सक्रिय कार्य',

      'nurse.tasks.none': 'कोई लंबित कार्य नहीं — सब ठीक!',

      'nurse.tasks.urgent': 'अत्यावश्यक',

      'nurse.patients.heading': 'सक्रिय रोगी नियुक्तियाँ',

      'nurse.patients.none': 'कोई सक्रिय नियुक्ति नहीं।',

      'nurse.shifts.heading': 'आगामी शिफ्ट',

      'nurse.shifts.none': 'कोई शिफ्ट निर्धारित नहीं।',

      'nurse.perf.heading': 'नवीनतम प्रदर्शन समीक्षा',

      'nurse.perf.none': 'कोई समीक्षा नहीं।',

      'nurse.perf.period': 'अवधि',

      'nurse.perf.overall': 'कुल रेटिंग',

      'nurse.perf.patientCare': 'रोगी देखभाल',

      'nurse.perf.satisfaction': 'रोगी संतुष्टि',

      'nurse.perf.tasksCompleted': 'पूर्ण कार्य',

      'nurse.perf.onTime': 'समय पर %',

      'nurse.profile.regNum': 'पंजीकरण संख्या',

      'nurse.profile.council': 'नर्सिंग काउंसिल',

      'nurse.profile.licVerified': 'लाइसेंस सत्यापित',

      'nurse.profile.profileVerified': 'प्रोफ़ाइल सत्यापित',

      'nurse.profile.authority': 'लाइसेंस प्राधिकरण',

      'nurse.profile.licenseFrom': 'लाइसेंस वैलिड फ्रॉम',

      'nurse.profile.licenseUntil': 'लाइसेंस वैलिड अंटिल',

      'nurse.profile.maxHours': 'अधिकतम घंटे/सप्ताह',

      'nurse.profile.experience': 'अनुभव',

      'nurse.profile.telehealth': 'टेलीहेल्थ',

      'nurse.profile.homeVisits': 'होम विज़िट',

      // ── मेडिकल रिकॉर्ड ───────────────────────────────────────────────────

      'records.title': 'मेडिकल रिकॉर्ड',

      'records.col.num': '#',

      'records.col.date': 'तारीख',

      'records.col.patient': 'मरीज़',

      'records.col.doctor': 'डॉक्टर',

      'records.col.title': 'शीर्षक / मुख्य शिकायत',

      'records.col.type': 'प्रकार',

      'records.col.diagnosis': 'निदान',

      'records.col.notes': 'क्लिनिकल नोट्स',

      'records.col.voice': 'वॉयस नोट',

      'records.col.vitals': 'वाइटल्स',

      'records.col.labs': 'लैब रिपोर्ट',

      'records.col.rx': 'प्रिस्क्रिप्शन',

      'records.col.ai': 'AI सारांश',

      'records.col.meds': 'दवाएँ',

      'records.filter.patient': 'मरीज़ ID से फ़िल्टर',

      'records.filter.patientName': 'मरीज़ का नाम',

      'records.noRecords': 'कोई रिकॉर्ड नहीं मिला।',

      // ── अपॉइंटमेंट ───────────────────────────────────────────────────────

      'appt.title': 'अपॉइंटमेंट',

      'appt.tab.list': 'अपॉइंटमेंट सूची',

      'appt.tab.book': 'अपॉइंटमेंट बुक करें',

      'appt.tab.calendar': 'कैलेंडर',

      'appt.book.provider': 'प्रोवाइडर चुनें',

      'appt.book.date': 'अपॉइंटमेंट तिथि',

      'appt.book.type': 'प्रकार',

      'appt.book.reason': 'कारण',

      'appt.book.submit': 'अपॉइंटमेंट बुक करें',

      'appt.col.date': 'तारीख और समय',

      'appt.col.provider': 'प्रोवाइडर',

      'appt.col.type': 'प्रकार',

      'appt.col.reason': 'कारण',

      'appt.col.status': 'स्थिति',

      'appt.col.actions': 'क्रिया',

      'appt.noAppts': 'कोई अपॉइंटमेंट नहीं मिला।',
      'appt.mySchedule': '\u092E\u0947\u0930\u093E \u0936\u0947\u0921\u094D\u092F\u0942\u0932',
      'appt.bookBtn': '+ \u0905\u092A\u0949\u0907\u0902\u091F\u092E\u0947\u0902\u091F \u092C\u0941\u0915 \u0915\u0930\u0947\u0902',
      'appt.cal.month': '\u092E\u093E\u0939',
      'appt.cal.day': '\u0926\u093F\u0928',
      'appt.cal.appointments': '\u0905\u092A\u0949\u0907\u0902\u091F\u092E\u0947\u0902\u091F',
      'appt.cal.duty': '\u0921\u094D\u092F\u0942\u091F\u0940',
      'appt.col.patient': '\u092E\u0930\u0940\u091C\u093C',
      'appt.col.consent': '\u0938\u0939\u092E\u0924\u093F',
      'appt.col.visit': '\u0935\u093F\u091C\u093C\u093F\u091F',
      'appt.head.scheduled': '\u0905\u0928\u0941\u0938\u0942\u091A\u093F\u0924 \u0905\u092A\u0949\u0907\u0902\u091F\u092E\u0947\u0902\u091F',
      'appt.head.all': '\u0938\u092D\u0940 \u0905\u092A\u0949\u0907\u0902\u091F\u092E\u0947\u0902\u091F',
      'appt.head.served': '\u092A\u093F\u091B\u0932\u0947 \u0905\u092A\u0949\u0907\u0902\u091F\u092E\u0947\u0902\u091F',
      'appt.head.cancelled': '\u0930\u0926\u094D\u0926 \u0905\u092A\u0949\u0907\u0902\u091F\u092E\u0947\u0902\u091F',
      'appt.head.upcoming': '\u0906\u0917\u093E\u092E\u0940 \u0905\u092A\u0949\u0907\u0902\u091F\u092E\u0947\u0902\u091F',
      'appt.noApptDay': '\u0907\u0938 \u0926\u093F\u0928 \u0915\u094B\u0908 \u0905\u092A\u0949\u0907\u0902\u091F\u092E\u0947\u0902\u091F \u0928\u0939\u0940\u0902\u0964',
      'appt.noApptFilter': '\u091A\u092F\u0928\u093F\u0924 \u092B\u093C\u093F\u0932\u094D\u091F\u0930 \u0938\u0947 \u0915\u094B\u0908 \u092E\u0947\u0932 \u0928\u0939\u0940\u0902\u0964',
      'appt.aiSuggestions': 'AI \u0938\u0941\u091D\u093E\u0935',

      // ── जियोएडमिन ────────────────────────────────────────────────────────

      'geoAdmin.title': 'GEOMEDICO एडमिन',

      'geoAdmin.subtitle': 'रूट एडमिनिस्ट्रेटर — पूर्ण प्लेटफॉर्म नियंत्रण',

      'geoAdmin.tab.overview': 'प्लेटफॉर्म अवलोकन',

      'geoAdmin.tab.hospitals': 'अस्पताल',

      'geoAdmin.tab.doctors': 'डॉक्टर',

      'geoAdmin.tab.demos': 'डेमो अनुरोध',

      'geoAdmin.stat.hospitals': 'अस्पताल ऑनबोर्ड',

      'geoAdmin.stat.doctors': 'डॉक्टर ऑनबोर्ड',

      'geoAdmin.stat.patients': 'मरीज़ पंजीकृत',

      'geoAdmin.stat.totalAppt': 'कुल अपॉइंटमेंट',

      'geoAdmin.stat.apptServed': 'सेवित अपॉइंटमेंट',

      'geoAdmin.stat.demoReqs': 'डेमो अनुरोध',

      'geoAdmin.overview.summary': 'प्लेटफॉर्म सारांश',

      'geoAdmin.overview.geoTitle': 'GEOMEDICO अवलोकन',

      'geoAdmin.overview.desc': 'GEOMEDICO एक एकीकृत हेल्थकेयर प्लेटफॉर्म है जो अस्पतालों, डॉक्टरों और मरीज़ों को जोड़ता है। रूट एडमिनिस्ट्रेटर के रूप में आपका सभी मॉड्यूल पर पूर्ण नियंत्रण है।',

      'geoAdmin.overview.capabilities': 'एडमिन क्षमताएँ',

      'geoAdmin.hospital.col.name': 'अस्पताल',

      'geoAdmin.hospital.col.email': 'ईमेल',

      'geoAdmin.hospital.col.phone': 'फ़ोन',

      'geoAdmin.hospital.col.address': 'पता',

      'geoAdmin.hospital.col.license': 'लाइसेंस #',

      'geoAdmin.hospital.col.status': 'स्थिति',

      'geoAdmin.hospital.col.actions': 'क्रिया',

      'geoAdmin.hospital.none': 'कोई अस्पताल नहीं मिला।',

      'geoAdmin.doctor.col.name': 'नाम',

      'geoAdmin.doctor.col.email': 'ईमेल',

      'geoAdmin.doctor.col.specialization': 'विशेषता',

      'geoAdmin.doctor.col.license': 'लाइसेंस #',

      'geoAdmin.doctor.col.fee': 'परामर्श शुल्क',

      'geoAdmin.doctor.col.address': 'पता',

      'geoAdmin.doctor.col.status': 'स्थिति',

      'geoAdmin.doctor.col.actions': 'क्रिया',

      'geoAdmin.doctor.none': 'कोई डॉक्टर नहीं मिला।',

      'geoAdmin.demo.col.name': 'नाम',

      'geoAdmin.demo.col.email': 'ईमेल',

      'geoAdmin.demo.col.phone': 'फ़ोन',

      'geoAdmin.demo.col.org': 'संगठन',

      'geoAdmin.demo.col.role': 'भूमिका',

      'geoAdmin.demo.col.message': 'संदेश',

      'geoAdmin.demo.col.submitted': 'जमा तिथि',

      'geoAdmin.demo.col.status': 'स्थिति',

      'geoAdmin.demo.none': 'अभी तक कोई डेमो अनुरोध नहीं।',

      'geoAdmin.edit.newPassword': '\u0928\u092f\u093e \u092a\u093e\u0938\u0935\u0930\u094d\u0921',

      'geoAdmin.edit.reset': '\u0930\u0940\u0938\u0947\u091f',

      'geoAdmin.edit.pwdMin8': '\u092a\u093e\u0938\u0935\u0930\u094d\u0921 \u0915\u092e \u0938\u0947 \u0915\u092e 8 \u0905\u0915\u094d\u0937\u0930 \u0915\u093e \u0939\u094b\u0928\u093e \u091a\u093e\u0939\u093f\u090f',

      // ── हॉस्पिटल एडमिन ───────────────────────────────────────────────────

      'hospitalAdmin.title': 'अस्पताल प्रशासन',

      'hospitalAdmin.tab.overview': 'अवलोकन',

      'hospitalAdmin.tab.departments': 'विभाग',

      'hospitalAdmin.tab.staff': 'स्टाफ',

      'hospitalAdmin.tab.beds': 'बेड प्रबंधन',

      'hospitalAdmin.tab.appointments': 'अपॉइंटमेंट',

      'hospitalAdmin.tab.billing': 'बिलिंग',

      'hospitalAdmin.stat.departments': 'विभाग',

      'hospitalAdmin.stat.staff': 'स्टाफ सदस्य',

      'hospitalAdmin.stat.beds': 'कुल बेड',

      'hospitalAdmin.stat.appointments': 'अपॉइंटमेंट',

      'hospitalAdmin.subtitle': 'अपने अस्पताल के विभागों का प्रबंधन करें।',

      'hospitalAdmin.linkedDepts': 'जुड़े विभाग',

      'hospitalAdmin.noLinked': 'कोई विभाग नहीं जुड़ा।',

      'hospitalAdmin.assignStaff': 'डॉक्टर/नर्स को विभाग सौंपें',

      'hospitalAdmin.col.name': 'नाम',

      'hospitalAdmin.col.type': 'प्रकार',

      'hospitalAdmin.col.email': 'ईमेल',

      'hospitalAdmin.col.phone': 'फोन',

      'hospitalAdmin.col.dept': 'विभाग',

      'hospitalAdmin.col.schedule': 'शेड्यूल',

      'hospitalAdmin.noStaff': 'कोई डॉक्टर या नर्स नहीं मिला।',

      'hospitalAdmin.unassigned': 'अनसाइन्ड',

      'hospitalAdmin.chip.doctor': 'डॉक्टर',

      'hospitalAdmin.chip.nurse': 'नर्स',

      'hospitalAdmin.linkExisting': 'मौजूदा विभाग से लिंक करें',

      'hospitalAdmin.linkBtn': 'लिंक',

      'hospitalAdmin.createDept': 'विभाग बनाएं और लिंक करें',

      'hospitalAdmin.deptCreds': 'विभाग क्रेडेंशियल बनाएं',

      'hospitalAdmin.createPortalUser': 'पोर्टल उपयोगकर्ता बनाएं',

      'hospitalAdmin.dialog.schedule': 'कार्य अनुसूची सेट करें',

      'hospitalAdmin.dialog.saveSchedule': 'शेड्यूल सहेजें',

      'hospitalAdmin.dialog.configureBeds': 'बेड कॉन्फ़िगर करें',

      'hospitalAdmin.dialog.addBedType': '+ बेड प्रकार जोड़ें',

      'hospitalAdmin.dialog.saveBeds': 'बेड सहेजें',

      // ── Hospital Partner page ──────────────────────────────────────────────
      'hosp.hero.tag': 'अस्पताल और मल्टीस्पेशलिटी नेटवर्क',
      'hosp.hero.title': 'एक प्लेटफॉर्म पर अपना पूरा अस्पताल चलाएं',
      'hosp.hero.sub': 'मिनटों में मरीजों का पंजीकरण करें, डॉक्टर असाइन करें, विभागों में बेड प्रबंधित करें \u2014 एकल एकीकृत डैशबोर्ड से।',
      'hosp.hero.cta': 'अस्पताल पंजीकृत करें',
      'hosp.hero.signin': 'साइन इन',
      'hosp.workflow.title': 'यह कैसे काम करता है',
      'hosp.workflow.sub': 'अस्पताल सेटअप से मरीज की छुट्टी तक \u2014 एक एकीकृत वर्कफ्लो में।',
      'hosp.journey.title': 'मरीज यात्रा \u2014 उदाहरण',
      'hosp.features.title': 'आपके अस्पताल को जो चाहिए',
      'hosp.features.sub': 'सभी आकार के मल्टीस्पेशलिटी अस्पतालों, क्लीनिक और नर्सिंग होम के लिए।',
      'hosp.dept.title': 'विभाग कवरेज',
      'hosp.dept.sub': 'प्रत्येक विभाग को अपने बेड पूल, स्टाफ रोस्टर और शेड्यूलिंग नियमों के साथ कॉन्फ़िगर करें।',
      'hosp.portal.title': 'क्या आपके पास पहले से खाता है?',
      'hosp.portal.sub': 'अस्पताल प्रशासक और विभाग अलग-अलग साइन इन करते हैं।',
      'hosp.portal.adminTitle': 'अस्पताल व्यवस्थापक',
      'hosp.portal.adminDesc': 'विभागों, बेड, डॉक्टरों, नर्सों और अपने पूर्ण अस्पताल डैशबोर्ड को प्रबंधित करने के लिए लॉग इन करें।',
      'hosp.portal.adminBtn': 'अस्पताल प्रशासक लॉगिन',
      'hosp.portal.deptTitle': 'विभाग लॉगिन',
      'hosp.portal.deptDesc': 'अपने अस्पताल और फिर अपने विभाग का चयन करें।',
      'hosp.portal.selectHosp': 'अस्पताल चुनें',
      'hosp.portal.selectDept': 'विभाग चुनें',
      'hosp.portal.loading': 'लोड हो रहा है\u2026',
      'hosp.portal.gotoBtn': 'विभाग पोर्टल पर जाएं',
      'hosp.portal.newDept': 'नया विभाग?',
      'hosp.portal.regHere': 'यहाँ पंजीकरण करें',
      'hosp.form.title': 'अपना अस्पताल पंजीकृत करें',
      'hosp.form.sub': 'अपना अस्पताल खाता बनाएं। हमारी टीम एक कार्य दिवस में समीक्षा करेगी।',
      'hosp.form.name': 'अस्पताल / क्लिनिक का नाम',
      'hosp.form.contact': 'संपर्क व्यक्ति का नाम',
      'hosp.form.email': 'कार्य ईमेल',
      'hosp.form.phone': 'फ़ोन नंबर',
      'hosp.form.regNo': 'अस्पताल पंजीकरण / NABH नं.',
      'hosp.form.address': 'अस्पताल का पता',
      'hosp.form.years': 'संचालन के वर्ष',
      'hosp.form.services': 'विभाग / सेवाएं',
      'hosp.form.password': 'पासवर्ड',
      'hosp.form.passwordHint': 'न्यूनतम 8 वर्ण',
      'hosp.form.confirm': 'पासवर्ड की पुष्टि करें',
      'hosp.form.submit': 'अस्पताल खाता बनाएं',
      'hosp.form.creating': 'खाता बन रहा है\u2026',
      'hosp.form.success.title': 'खाता बनाया \u2014 अनुमोदन की प्रतीक्षा',
      'hosp.form.success.sub': 'आपका अस्पताल खाता सबमिट कर दिया गया है। एक व्यवस्थापक एक कार्य दिवस में समीक्षा करेगा।',
      'hosp.form.backHome': 'होम पर वापस जाएं',
      'hosp.form.alreadyReg': 'पहले से पंजीकृत?',
      'hosp.form.signinLink': 'यहाँ साइन इन करें',

      // ── Hospital Partner — workflow steps ────────────────────────────────
      'hosp.step0.label': 'अस्पताल पंजीकरण और सेटअप',
      'hosp.step0.desc': 'प्लेटफॉर्म पर अपना अस्पताल पंजीकृत करें। विभाग (ICU, OPD, आपातकाल, सर्जरी) कॉन्फ़िगर करें, बेड क्षमता सेट करें \u2014 सब एक एडमिन पैनल से।',
      'hosp.step1.label': 'नया मरीज पंजीकृत करें',
      'hosp.step1.desc': 'आने वाले या रेफर किए गए मरीजों को सेकंडों में पंजीकृत करें। जनसांख्यिकी, बीमा, ABHA नंबर और चिकित्सा इतिहास दर्ज करें।',
      'hosp.step2.label': 'डॉक्टर / प्रदाता असाइन करें',
      'hosp.step2.desc': 'मरीजों को सही डॉक्टर या विशेषज्ञ को असाइन करें। आपके अस्पताल से जुड़े डॉक्टर प्रदाता निर्देशिका में दिखते हैं।',
      'hosp.step3.label': 'सेवा शेड्यूल और प्रदान करें',
      'hosp.step3.desc': 'OPD या इनपेशेंट अपॉइंटमेंट बुक करें, बेड असाइन करें, वास्तविक समय उपलब्धता ट्रैक करें। डॉक्टर इतिहास देखें, नुस्खे लिखें, लैब टेस्ट ऑर्डर करें।',
      'hosp.step4.label': 'छुट्टी और फॉलो-अप',
      'hosp.step4.desc': 'निदान, दवाएं और अनुवर्ती निर्देशों के साथ डिस्चार्ज सारांश बनाएं। बेड स्वचालित रूप से रिलीज़ होते हैं।',

      // ── Hospital Partner — feature cards ─────────────────────────────────
      'hosp.feat0.title': 'वास्तविक समय बेड प्रबंधन',
      'hosp.feat0.desc': 'सभी विभागों में बेड उपलब्धता ट्रैक करें \u2014 GENERAL, ICU, HDU, ISOLATION, PAEDIATRIC \u2014 और एक क्लिक से मरीज भर्ती करें।',
      'hosp.feat1.title': 'डॉक्टर और नर्स असाइनमेंट',
      'hosp.feat1.desc': 'डॉक्टरों को विभागों से जोड़ें और शिफ्ट शेड्यूल परिभाषित करें। नर्सिंग स्टाफ रोस्टर और कार्यभार वितरण प्रबंधित करें।',
      'hosp.feat2.title': 'इलेक्ट्रॉनिक मेडिकल रिकॉर्ड',
      'hosp.feat2.desc': 'प्रत्येक परामर्श, निदान, नुस्खे और लैब परिणाम सुरक्षित रूप से संग्रहीत और अधिकृत प्रदाताओं को तुरंत उपलब्ध।',
      'hosp.feat3.title': 'एकीकृत लैब आदेश',
      'hosp.feat3.desc': 'सीधे जुड़े डायग्नोस्टिक लैब्स को लैब टेस्ट अनुरोध भेजें। परिणाम मैन्युअल अपलोड के बिना वापस आते हैं।',
      'hosp.feat4.title': 'एनालिटिक्स और रिपोर्टिंग',
      'hosp.feat4.desc': 'मरीज थ्रूपुट, बेड अधिभोग, विभाग प्रदर्शन, राजस्व और अपॉइंटमेंट नो-शो दर एक डैशबोर्ड से मॉनिटर करें।',
      'hosp.feat5.title': 'अनुपालन और ऑडिट ट्रेल',
      'hosp.feat5.desc': 'प्रत्येक क्रिया टाइमस्टैम्प और उपयोगकर्ता के साथ दर्ज \u2014 NABH, HIPAA और स्थानीय नियामक ऑडिट के लिए।',

      // ── Hospital Partner — department lifecycle ───────────────────────────
      'hosp.dept0.label': 'OPD',
      'hosp.dept0.desc': 'अपॉइंटमेंट स्लॉट के माध्यम से बाह्य रोगी परामर्श और फॉलो-अप।',
      'hosp.dept1.label': 'आपातकाल',
      'hosp.dept1.desc': 'वॉक-इन ट्राइज कतार: LOW \u2192 CRITICAL।',
      'hosp.dept2.label': 'IPD / वार्ड',
      'hosp.dept2.desc': 'इनपेशेंट प्रवेश, बेड असाइनमेंट और दैनिक राउंड दस्तावेज़ीकरण।',
      'hosp.dept3.label': 'ICU / HDU',
      'hosp.dept3.desc': 'उच्च-तीव्रता निगरानी, अलग बेड पूल और नर्सिंग अलर्ट।',
      'hosp.dept4.label': 'सर्जरी',
      'hosp.dept4.desc': 'OT शेड्यूलिंग, प्री-ऑप चेकलिस्ट और पोस्ट-ऑप रिकवरी ट्रैकिंग।',
      'hosp.dept5.label': 'फार्मेसी',
      'hosp.dept5.desc': 'डिस्चार्ज और आउटपेशेंट ऑर्डर से जुड़ी नुस्खे की पूर्ति।',

      // ── Hospital Partner — ecosystem ─────────────────────────────────────
      'hosp.eco.patients': 'मरीज',
      'hosp.eco.referring': 'रेफरिंग डॉक्टर',
      'hosp.eco.labs': 'डायग्नोस्टिक लैब्स',
      'hosp.eco.insurance': 'बीमा / बिलिंग',
      'hosp.eco.yourHospital': 'आपका अस्पताल',

      // ── Lab Partner page ───────────────────────────────────────────────────
      'lab.hero.tag': 'डायग्नोस्टिक लैब पार्टनर नेटवर्क',
      'lab.hero.title': 'आधुनिक स्वास्थ्य सेवा की डायग्नोस्टिक्स परत को सक्षम करें',
      'lab.hero.sub': 'अपनी लैब को अस्पतालों, क्लीनिकों और प्रदाताओं से जोड़ें \u2014 परीक्षण आदेश स्वचालित करें, तुरंत परिणाम दें।',
      'lab.hero.cta': 'लैब पार्टनर के रूप में जुड़ें',
      'lab.hero.demo': 'डेमो का अनुरोध करें',
      'lab.workflow.title': 'यह कैसे काम करता है',
      'lab.workflow.sub': 'परीक्षण आदेश से परिणाम वितरण तक \u2014 चार सहज चरणों में।',
      'lab.features.title': 'आपकी लैब को जो चाहिए',
      'lab.features.sub': 'आधुनिक डायग्नोस्टिक प्रयोगशालाओं के लिए उपकरण।',
      'lab.ecosystem.title': 'एकीकरण पारिस्थितिकी तंत्र',
      'lab.ecosystem.sub': 'आपकी लैब नैदानिक वर्कफ्लो के केंद्र में है।',
      'lab.ecosystem.orders': 'परीक्षण आदेश',
      'lab.ecosystem.results': 'परिणाम',
      'lab.ecosystem.yourLab': 'आपकी लैब',
      'lab.status.title': 'परीक्षण स्थिति जीवनचक्र',
      'lab.status.sub': 'प्रत्येक आदेश के लिए वास्तविक समय में परीक्षण ट्रैकिंग।',
      'lab.form.title': 'लैब पार्टनर नेटवर्क में शामिल हों',
      'lab.form.sub': 'नीचे अपना लैब खाता बनाएं। आपके खाते की समीक्षा की जाएगी।',
      'lab.form.name': 'लैब / संगठन का नाम',
      'lab.form.contact': 'संपर्क व्यक्ति का नाम',
      'lab.form.email': 'कार्य ईमेल',
      'lab.form.phone': 'फ़ोन नंबर',
      'lab.form.license': 'लाइसेंस / पंजीकरण नं.',
      'lab.form.address': 'लैब का पता',
      'lab.form.spec': 'विशेषज्ञता',
      'lab.form.specPh': 'जैसे पैथोलॉजी, रेडियोलॉजी, जीनोमिक्स',
      'lab.form.notes': 'अतिरिक्त नोट्स (वैकल्पिक)',
      'lab.form.notesPh': 'अपनी लैब की जरूरतों का वर्णन करें\u2026',
      'lab.form.password': 'पासवर्ड',
      'lab.form.passwordHint': 'न्यूनतम 8 वर्ण',
      'lab.form.confirm': 'पासवर्ड की पुष्टि करें',
      'lab.form.submit': 'लैब खाता बनाएं',
      'lab.form.creating': 'खाता बन रहा है\u2026',
      'lab.form.success.title': 'खाता बनाया \u2014 अनुमोदन की प्रतीक्षा',
      'lab.form.success.sub': 'आपका लैब खाता समीक्षा के लिए सबमिट किया गया है। सक्रिय होने पर ईमेल प्राप्त करेंगे।',
      'lab.form.backHome': 'होम पर वापस जाएं',
      'lab.form.alreadyReg': 'पहले से पंजीकृत?',
      'lab.form.signinLink': 'यहाँ साइन इन करें',

      // ── Lab Partner — workflow steps ─────────────────────────────────────
      'lab.step0.label': 'परीक्षण अनुरोध प्राप्त',
      'lab.step0.desc': 'डॉक्टर और अस्पताल हमारी एकीकरण परत के माध्यम से सीधे आपकी लैब कतार में डायग्नोस्टिक परीक्षण आदेश भेजते हैं \u2014 कोई फ़ोन कॉल नहीं।',
      'lab.step1.label': 'असाइन और शेड्यूल करें',
      'lab.step1.desc': 'लैब स्टाफ कतार की समीक्षा करता है, परीक्षण तकनीशियनों को सौंपता है। मरीजों को SMS/ईमेल अधिसूचनाएं मिलती हैं।',
      'lab.step2.label': 'परिणाम दर्ज करें और अपलोड करें',
      'lab.step2.desc': 'तकनीशियन परिणाम मान दर्ज करते हैं या PDF/छवि रिपोर्ट अपलोड करते हैं। AI सहायता से सामान्य सीमा से बाहर के मान तुरंत चिह्नित होते हैं।',
      'lab.step3.label': 'डॉक्टर और मरीज को सूचित किया गया',
      'lab.step3.desc': 'परिणाम अनुरोध करने वाले डॉक्टर के डैशबोर्ड और मरीज के पोर्टल पर वास्तविक समय में भेजे जाते हैं।',

      // ── Lab Partner — feature cards ──────────────────────────────────────
      'lab.feat0.title': 'एकीकृत परीक्षण कतार',
      'lab.feat0.desc': 'अस्पतालों, क्लीनिकों और डॉक्टरों से परीक्षण अनुरोध एक व्यवस्थित कतार में प्राप्त करें।',
      'lab.feat1.title': 'परिणाम प्रविष्टि और अनुलग्नक',
      'lab.feat1.desc': 'इकाइयों और सामान्य श्रेणियों के साथ परिणाम दर्ज करें या स्कैन की गई रिपोर्टें अपलोड करें।',
      'lab.feat2.title': 'बहु-स्रोत एकीकरण',
      'lab.feat2.desc': 'REST और HL7-संगत APIs के माध्यम से अपॉइंटमेंट, वर्चुअल केयर और होम केयर वर्कफ्लो से जोड़ें।',
      'lab.feat3.title': 'एनालिटिक्स डैशबोर्ड',
      'lab.feat3.desc': 'परीक्षण मात्रा, टर्नअराउंड समय और तकनीशियन कार्यभार ट्रैक करें।',
      'lab.feat4.title': 'अनुपालन और ऑडिट ट्रेल',
      'lab.feat4.desc': 'प्रत्येक क्रिया टाइमस्टैम्प और विशेषता के साथ दर्ज होती है, HIPAA और ISO 15189 का पालन।',
      'lab.feat5.title': 'तेज़ TAT',
      'lab.feat5.desc': 'डिजिटल हैंडऑफ़ से मैनुअल त्रुटियां खत्म होती हैं और औसत टर्नअराउंड समय 40% तक कम होता है।',

      // ── Lab Partner — ecosystem labels ───────────────────────────────────
      'lab.eco0': 'अस्पताल / क्लिनिक',
      'lab.eco1': 'वर्चुअल केयर',
      'lab.eco2': 'व्यक्तिगत डॉक्टर',

      // ── Lab Partner — status lifecycle descs ─────────────────────────────
      'lab.status0.desc': 'डॉक्टर द्वारा परीक्षण अनुरोध बनाया गया।',
      'lab.status1.desc': 'तकनीशियन असाइन; नमूना संग्रहण का समय निर्धारित।',
      'lab.status2.desc': 'लैब में नमूने का विश्लेषण जारी।',
      'lab.status3.desc': 'परिणाम दर्ज और सत्यापित।',
      'lab.status4.desc': 'डॉक्टर और मरीज को सूचित; रिकॉर्ड अपडेट।',

      // ── Lab Partner — hero stats ──────────────────────────────────────────
      'lab.hero.stat0': 'तेज़ टर्नअराउंड समय',
      'lab.hero.stat1': 'कागज़ी फॉर्म की ज़रूरत नहीं',
      'lab.hero.stat2': 'रियल-टाइम परिणाम',
      'lab.hero.stat3': 'ऑडिट-ट्रेल अनुपालन',

      // ── Lab Partner — ecosystem destinations ─────────────────────────────
      'lab.ecosystem.dest0': 'मरीज़ पोर्टल',
      'lab.ecosystem.dest1': 'डॉक्टर डैशबोर्ड',

      // ── Lab Partner — status accordion details ────────────────────────────
      'lab.status.detail0': 'संबंधित पक्षों को स्वचालित अधिसूचना भेजी गई।',
      'lab.status.detail1': 'स्थिति परिवर्तन अपरिवर्तनीय ऑडिट लॉग में दर्ज।',

      // ── Lab Partner — testimonials heading ───────────────────────────────
      'lab.trusted': 'लैब पार्टनर्स द्वारा विश्वसनीय',

      // ── Hospital Partner — hero stats ─────────────────────────────────────
      'hosp.hero.stat0': 'मरीज़ नामांकन',
      'hosp.hero.stat1': 'डिजिटल रिकॉर्ड',
      'hosp.hero.stat2': 'बेड उपलब्धता',
      'hosp.hero.stat3': 'कागज़ी फॉर्म नहीं',

      // ── Hospital Partner — patient journey steps ──────────────────────────
      'hosp.journey.step1.action': 'मरीज़ आता है / रेफर',
      'hosp.journey.step1.detail': 'फ्रंट डेस्क 3 मिनट से कम में पंजीकरण',
      'hosp.journey.step2.action': 'डॉक्टर असाइनमेंट',
      'hosp.journey.step2.detail': 'प्रदाता निर्देशिका से विशेषज्ञ डॉक्टर लिंक',
      'hosp.journey.step3.action': 'परामर्श और रिकॉर्ड',
      'hosp.journey.step3.detail': 'डॉक्टर इतिहास देखता है, नुस्खा लिखता है',
      'hosp.journey.step4.action': 'बेड आवंटन (यदि ज़रूरी हो)',
      'hosp.journey.step4.detail': 'ICU बेड आवंटित — रियल-टाइम अधिभोग अपडेट',
      'hosp.journey.step5.action': 'छुट्टी और फॉलो-अप',
      'hosp.journey.step5.detail': 'सारांश ईमेल, अगली OPD अपॉइंटमेंट स्वतः बुक',

      // ── Hospital Partner — ecosystem ──────────────────────────────────────
      'hosp.eco.title': 'जुड़ा हुआ स्वास्थ्य सेवा पारिस्थितिकी तंत्र',
      'hosp.eco.sub': 'आपका अस्पताल केंद्र है। हर हितधारक निर्बाध रूप से जुड़ता है।',
      'hosp.eco.connects': 'से जुड़ता है',
      'hosp.eco.feeds': 'में जाता है',

      // ── Hospital Partner — dept accordion details ─────────────────────────
      'hosp.dept.detail0': 'रियल-टाइम अधिभोग ट्रैकिंग के साथ समर्पित बेड पूल।',
      'hosp.dept.detail1': 'शिफ्ट-आधारित शेड्यूल के साथ डॉक्टर और नर्स असाइन।',
      'hosp.dept.detail2': 'विभाग-स्तरीय अपॉइंटमेंट कतार और मरीज़ सूची।',

      // ── Hospital Partner — testimonials heading ───────────────────────────
      'hosp.trusted': 'प्रमुख अस्पतालों द्वारा विश्वसनीय',

      // ── Doctor Partner — hero ─────────────────────────────────────────────
      'dr.hero.tag': 'डॉक्टरों और चिकित्सकों के लिए',
      'dr.hero.title': 'आपका क्लिनिक, पूरी तरह डिजिटल',
      'dr.hero.sub': 'अपॉइंटमेंट प्रबंधित करें, डिजिटल नुस्खे लिखें, लैब टेस्ट ऑर्डर करें और परिणाम देखें — सब एक स्मार्ट डैशबोर्ड से।',
      'dr.hero.cta': 'डिजिटल प्रैक्टिस शुरू करें',
      'dr.hero.signin': 'साइन इन करें',
      'dr.hero.stat0': 'परामर्श नोट्स समय',
      'dr.hero.stat1': 'पेपरलेस नुस्खे',
      'dr.hero.stat2': 'लैब परिणाम डिलीवरी',
      'dr.hero.stat3': 'कागज फाइलें खोई',

      // ── Doctor Partner — workflow steps ───────────────────────────────────
      'dr.workflow.title': 'आपका क्लिनिकल दिन कैसा दिखता है',
      'dr.workflow.sub': 'सुबह के राउंड से शाम के नोट्स तक — हर कदम सरल।',
      'dr.step0.label': 'मरीज़ आता है और असाइन होता है',
      'dr.step0.desc': 'अस्पताल या क्लिनिक का फ्रंट डेस्क मरीज़ को पंजीकृत कर आपकी कतार में जोड़ता है। आपको मुख्य शिकायत और पिछली विजिट का रियल-टाइम नोटिफिकेशन मिलता है।',
      'dr.step1.label': 'परामर्श, नुस्खा और रेफर',
      'dr.step1.desc': 'खुराक, अवधि और रिफिल निर्देशों के साथ डिजिटल नुस्खे लिखें। परामर्श स्क्रीन से ही लैब टेस्ट या इमेजिंग ऑर्डर करें।',
      'dr.step2.label': 'लैब परिणाम आपके डैशबोर्ड पर',
      'dr.step2.desc': 'कनेक्टेड लैब से परिणाम स्वतः मरीज़ के रिकॉर्ड में आते हैं। असामान्य मान पर फ्लैग लगता है। एक क्लिक में देखें और शेयर करें।',
      'dr.step3.label': 'नोट्स, एनालिटिक्स और फॉलो-अप',
      'dr.step3.desc': 'ICD-10 कोड के साथ परामर्श नोट्स पूरे करें, फॉलो-अप अपॉइंटमेंट शेड्यूल करें और मरीज़ परिणाम ट्रेंड ट्रैक करें।',

      // ── Doctor Partner — day-in-the-life ──────────────────────────────────
      'dr.day.title': 'एक सामान्य क्लिनिकल दिन',
      'dr.day.s1.action': 'सुबह के राउंड नोटिफिकेशन',
      'dr.day.s1.detail': '14 मरीज़ कतार में — 3 अर्जेंट फ्लैग के साथ',
      'dr.day.s2.action': 'पहला परामर्श पूरा',
      'dr.day.s2.detail': 'डिजिटल नुस्खा जारी और लैब ऑर्डर दिया',
      'dr.day.s3.action': 'लैब परिणाम प्राप्त',
      'dr.day.s3.detail': '2 परिणाम फ्लैग हुए — ऐप में देखे और एनोटेट किए',
      'dr.day.s4.action': 'वीडियो परामर्श सत्र',
      'dr.day.s4.detail': 'दूरस्थ मरीज़ फॉलो-अप, नोट्स स्वतः सहेजे',
      'dr.day.s5.action': 'दिन के अंत का सारांश',
      'dr.day.s5.detail': 'एनालिटिक्स डैशबोर्ड: आज 18 मरीज़ देखे',

      // ── Doctor Partner — features ─────────────────────────────────────────
      'dr.features.title': 'डॉक्टरों के काम के लिए बना',
      'dr.features.sub': 'हर फीचर क्लिनिकल वर्कफ्लो के इर्द-गिर्द बनाया गया है।',
      'dr.feat0.title': 'स्मार्ट अपॉइंटमेंट कतार',
      'dr.feat0.desc': 'आज के मरीज़ों की मुख्य शिकायत, प्रतीक्षा समय और पिछली विजिट एक नज़र में देखें। बुक्ड स्लॉट के साथ वॉक-इन भी प्रबंधित करें।',
      'dr.feat1.title': 'डिजिटल नुस्खे',
      'dr.feat1.desc': 'नाम या ICD-10 से दवाएं खोजें, खुराक और अवधि सेट करें — मरीज़ को तुरंत फोन पर मिलता है।',
      'dr.feat2.title': 'लैब ऑर्डर और परिणाम',
      'dr.feat2.desc': 'डैशबोर्ड से कोई भी डायग्नोस्टिक टेस्ट ऑर्डर करें। परिणाम तैयार होते ही आपको और मरीज़ को एक साथ मिलता है।',
      'dr.feat3.title': 'AI-सहायता क्लिनिकल नोट्स',
      'dr.feat3.desc': 'SOAP नोट्स बोलें या टाइप करें। AI ICD-10 सुझाता है, दवा परस्पर क्रिया की चेतावनी देता है — रोज़ 30 मिनट बचाएं।',
      'dr.feat4.title': 'मरीज़ इतिहास टाइमलाइन',
      'dr.feat4.desc': 'हर मरीज़ की हर विजिट, नुस्खा, लैब परिणाम और इमेजिंग रिपोर्ट का कालनुक्रमिक दृश्य — हमेशा अपडेट।',
      'dr.feat5.title': 'टेलीमेडिसिन / वीडियो परामर्श',
      'dr.feat5.desc': 'मरीज़ के रिकॉर्ड से HIPAA-अनुपालित वीडियो कॉल शुरू करें। मरीज़ एक टैप से जुड़ता है, कोई ऐप डाउनलोड नहीं।',

      // ── Doctor Partner — ecosystem ────────────────────────────────────────
      'dr.ecosystem.title': 'आपका जुड़ा क्लिनिकल नेटवर्क',
      'dr.ecosystem.sub': 'GEO हर हितधारक को जोड़ता है ताकि डेटा आपके पास आए — उल्टा नहीं।',
      'dr.ecosystem.sends': 'डेटा भेजता है',
      'dr.ecosystem.yourDashboard': 'डॉक्टर डैशबोर्ड',
      'dr.ecosystem.delivers': 'पहुंचाता है',
      'dr.eco0': 'मरीज़',
      'dr.eco1': 'अस्पताल और क्लिनिक',
      'dr.eco2': 'लैब और डायग्नोस्टिक्स',
      'dr.ecosystem.dest0': 'नुस्खे → मरीज़',
      'dr.ecosystem.dest1': 'ऑर्डर → लैब पार्टनर',

      // ── Doctor Partner — testimonials ─────────────────────────────────────
      'dr.trusted': 'भारत भर के डॉक्टरों का विश्वास',

      // ── Doctor Partner — auth form ────────────────────────────────────────
      'dr.form.title': 'GEO से डॉक्टर बनें',
      'dr.form.sub': 'अपने मौजूदा खाते में साइन इन करें या नए चिकित्सक के रूप में पंजीकरण करें।',
      'dr.form.tabSignin': 'साइन इन',
      'dr.form.tabRegister': 'पंजीकरण',
      'dr.form.email': 'ईमेल पता',
      'dr.form.password': 'पासवर्ड',
      'dr.form.passwordHint': 'न्यूनतम 8 वर्ण',
      'dr.form.confirm': 'पासवर्ड की पुष्टि',
      'dr.form.firstName': 'पहला नाम',
      'dr.form.lastName': 'अंतिम नाम',
      'dr.form.phone': 'फ़ोन नंबर',
      'dr.form.specialization': 'विशेषज्ञता',
      'dr.form.license': 'चिकित्सा लाइसेंस / पंजीकरण संख्या',
      'dr.form.hospital': 'अस्पताल संबद्धता (वैकल्पिक)',
      'dr.form.signinBtn': 'साइन इन करें',
      'dr.form.noAccount': 'खाता नहीं है?',
      'dr.form.registerLink': 'यहाँ पंजीकरण करें',
      'dr.form.submit': 'डॉक्टर खाता बनाएं',
      'dr.form.alreadyReg': 'पहले से पंजीकृत?',
      'dr.form.signinLink': 'यहाँ साइन इन करें',
      'dr.form.success.title': 'आवेदन सबमिट हुआ!',
      'dr.form.success.sub': 'आपका डॉक्टर खाता समीक्षाधीन है। क्रेडेंशियल सत्यापित होने पर ईमेल प्राप्त करेंगे।',
      'dr.form.backHome': 'होम पर वापस जाएं',

      // ── Patient Partner — hero ────────────────────────────────────────────
      'pt.hero.tag': 'मरीज़ों और परिवारों के लिए',
      'pt.hero.title': 'आपकी सेहत, आपके हाथों में',
      'pt.hero.sub': 'टॉप डॉक्टरों से अपॉइंटमेंट बुक करें, डिजिटल नुस्खे पाएं, लैब परिणाम तुरंत देखें और अपना पूरा मेडिकल इतिहास सुरक्षित रखें — सब एक जगह।',
      'pt.hero.cta': 'मुफ़्त शुरू करें',
      'pt.hero.signin': 'साइन इन करें',
      'pt.hero.stat0': 'अपॉइंटमेंट बुक करने में',
      'pt.hero.stat1': 'डिजिटल स्वास्थ्य रिकॉर्ड',
      'pt.hero.stat2': 'डेटा तक पहुंच',
      'pt.hero.stat3': 'कागज़ी फॉर्म',

      // ── Patient Partner — workflow steps ──────────────────────────────────
      'pt.workflow.title': 'आपकी देखभाल यात्रा कैसे काम करती है',
      'pt.workflow.sub': 'पहले पंजीकरण से लेकर निरंतर देखभाल तक — हर कदम सरल और सुगम।',
      'pt.step0.label': 'पंजीकरण और प्रोफ़ाइल पूरी करें',
      'pt.step0.desc': 'मिनटों में मुफ़्त खाता बनाएं। अपनी मूल चिकित्सा इतिहास, एलर्जी और आपातकालीन संपर्क जोड़ें।',
      'pt.step1.label': 'अपॉइंटमेंट बुक करें',
      'pt.step1.desc': 'विशेषज्ञता, स्थान या भाषा के आधार पर डॉक्टर या अस्पताल खोजें। अपनी सुविधा का समय चुनें — व्यक्तिगत या वीडियो परामर्श।',
      'pt.step2.label': 'परामर्श करें और नुस्खा पाएं',
      'pt.step2.desc': 'परामर्श के बाद आपका डिजिटल नुस्खा तुरंत पोर्टल पर आ जाता है — कोई कागज़ नहीं। ऐप से किसी भी फार्मेसी को भेजें।',
      'pt.step3.label': 'परिणाम और स्वास्थ्य इतिहास ट्रैक करें',
      'pt.step3.desc': 'लैब परिणाम अपलोड होते ही आपके पोर्टल पर पहुंच जाते हैं। हर विजिट, नुस्खा और टेस्ट — एक टैप में।',

      // ── Patient Partner — day-in-the-life ─────────────────────────────────
      'pt.day.title': 'एक सामान्य मरीज़ दिन',
      'pt.day.s1.action': 'हृदय रोग विशेषज्ञ खोजा',
      'pt.day.s1.detail': 'भाषा और उपलब्धता के आधार पर फ़िल्टर किया',
      'pt.day.s2.action': 'दोपहर 2 बजे अपॉइंटमेंट बुक',
      'pt.day.s2.detail': 'तुरंत SMS पुष्टि मिली',
      'pt.day.s3.action': 'वीडियो परामर्श पूरा',
      'pt.day.s3.detail': 'नुस्खा ऐप में तैयार',
      'pt.day.s4.action': 'डिजिटल नुस्खा मिला',
      'pt.day.s4.detail': 'लिंक से फार्मेसी को भेजा',
      'pt.day.s5.action': 'लैब परिणाम अपलोड',
      'pt.day.s5.detail': 'सूचित — कोई असामान्य मान नहीं',

      // ── Patient Partner — features ─────────────────────────────────────────
      'pt.features.title': 'आपकी सेहत के लिए सब कुछ',
      'pt.features.sub': 'सरल टूल जो आपको अपनी स्वास्थ्य यात्रा पर नियंत्रण देते हैं।',
      'pt.feat0.title': 'आसान अपॉइंटमेंट बुकिंग',
      'pt.feat0.desc': 'किसी भी GEO-कनेक्टेड डॉक्टर या अस्पताल के साथ बुकिंग करें। विशेषज्ञता, भाषा और उपलब्धता से फ़िल्टर करें। कभी भी रद्द या पुनर्निर्धारित करें।',
      'pt.feat1.title': 'डिजिटल नुस्खे',
      'pt.feat1.desc': 'आपके नुस्खे हमेशा ऐप में रहते हैं — कभी खोते नहीं। किसी भी फार्मेसी को सेकंडों में भेजें।',
      'pt.feat2.title': 'रियल-टाइम लैब परिणाम',
      'pt.feat2.desc': 'परिणाम तैयार होते ही सूचना मिलती है। सामान्य सीमा हाइलाइट से समझना आसान होता है।',
      'pt.feat3.title': 'मेडिकल इतिहास टाइमलाइन',
      'pt.feat3.desc': 'हर परामर्श, नुस्खा और टेस्ट का कालनुक्रमिक रिकॉर्ड — व्यवस्थित, सुरक्षित और हमेशा उपलब्ध।',
      'pt.feat4.title': 'वीडियो परामर्श',
      'pt.feat4.desc': 'घर से अपने डॉक्टर से जुड़ें। फॉलो-अप, नुस्खे नवीनीकरण या गैर-आपातकालीन चिंताओं के लिए। कोई ऐप डाउनलोड नहीं।',
      'pt.feat5.title': 'सुरक्षित और निजी',
      'pt.feat5.desc': 'आपका स्वास्थ्य डेटा एंड-टू-एंड एन्क्रिप्टेड है। केवल आप और आपके अधिकृत डॉक्टर ही देख सकते हैं।',

      // ── Patient Partner — ecosystem ───────────────────────────────────────
      'pt.ecosystem.title': 'आपका स्वास्थ्य पारिस्थितिकी तंत्र',
      'pt.ecosystem.sub': 'GEO हर हितधारक को जोड़ता है ताकि आपका स्वास्थ्य डेटा स्वतः आपके पास आए।',
      'pt.ecosystem.sends': 'डेटा भेजता है',
      'pt.ecosystem.yourDashboard': 'मरीज़ पोर्टल',
      'pt.ecosystem.delivers': 'आपको दिखाता है',
      'pt.eco0': 'अस्पताल और क्लिनिक',
      'pt.eco1': 'आपके डॉक्टर',
      'pt.eco2': 'लैब और डायग्नोस्टिक्स',
      'pt.ecosystem.dest0': 'मेरे नुस्खे',
      'pt.ecosystem.dest1': 'मेरी लैब रिपोर्ट',
      'pt.ecosystem.dest2': 'मेरे अपॉइंटमेंट',

      // ── Patient Partner — testimonials ────────────────────────────────────
      'pt.trusted': 'भारत भर के मरीज़ों का विश्वास',

      // ── Patient Partner — auth form ───────────────────────────────────────
      'pt.form.title': 'अपना मरीज़ खाता बनाएं',
      'pt.form.sub': 'साइन इन करें या पंजीकरण करें — मरीज़ों के लिए हमेशा मुफ़्त।',
      'pt.form.tabSignin': 'साइन इन',
      'pt.form.tabRegister': 'पंजीकरण',
      'pt.form.email': 'ईमेल पता',
      'pt.form.password': 'पासवर्ड',
      'pt.form.passwordHint': 'न्यूनतम 8 वर्ण',
      'pt.form.confirm': 'पासवर्ड की पुष्टि',
      'pt.form.firstName': 'पहला नाम',
      'pt.form.lastName': 'अंतिम नाम',
      'pt.form.phone': 'फ़ोन नंबर',
      'pt.form.dob': 'जन्म तिथि',
      'pt.form.gender': 'लिंग',
      'pt.form.signinBtn': 'साइन इन करें',
      'pt.form.noAccount': 'खाता नहीं है?',
      'pt.form.registerLink': 'यहाँ पंजीकरण करें',
      'pt.form.submit': 'मुफ़्त खाता बनाएं',
      'pt.form.alreadyReg': 'पहले से पंजीकृत?',
      'pt.form.signinLink': 'यहाँ साइन इन करें',
      'pt.form.success.title': 'खाता बन गया!',
      'pt.form.success.sub': 'GEO में आपका स्वागत है। आपका सुरक्षित स्वास्थ्य पोर्टल तैयार है। पहला अपॉइंटमेंट बुक करने के लिए साइन इन करें।',
      'pt.form.backHome': 'होम पर वापस जाएं',

    },

  },

  or: {

    translation: {

      'common.loading': 'ଲୋଡ୍ ହେଉଛି...',

      'nav.home': 'ହୋମ୍',

      'common.close': 'ବନ୍ଦ କରନ୍ତୁ',

      'nav.departmentAccess': 'ବିଭାଗ ପ୍ରବେଶ',

      'nav.dashboard': 'ଡାଶବୋର୍ଡ',

      'nav.providers': 'ପ୍ରଦାନକାରୀ',

      'nav.appointments': 'ନିୟୁକ୍ତି',

      'nav.records': 'ରେକର୍ଡ',

      'nav.profile': 'ପ୍ରୋଫାଇଲ୍',

      'nav.consents': 'ସମ୍ମତି',

      'nav.billing': 'ବିଲିଂ',

      'nav.admin': 'ପରିଚାଳକ',

      'nav.hospitalAdmin': 'ହସ୍ପିଟାଲ ପରିଚାଳକ',

      'nav.login': 'ଲଗଇନ୍',

      'nav.register': 'ରେଜିଷ୍ଟର୍',

      'nav.logout': 'ଲଗଆଉଟ୍',

      'nav.language': 'ଭାଷା',

      'auth.login.title': 'GEO ରେ ସାଇନ୍ ଇନ୍',

      'auth.login.email': 'ଇମେଲ୍ ଠିକଣା',

      'auth.login.password': 'ପାସୱାର୍ଡ',

      'auth.login.submit': 'ସାଇନ୍ ଇନ୍',

      'auth.login.signupCta': 'ଖାତା ନାହିଁ? ସାଇନ୍ ଅପ୍ କରନ୍ତୁ',

      'auth.login.selectedPersona': 'ଆପଣ {{persona}} ପୋର୍ଟାଲ୍ ଚୟନ କରିଛନ୍ତି',

      'auth.register.title': 'ଆକାଉଣ୍ଟ ସୃଷ୍ଟି କରନ୍ତୁ',

      'auth.register.hospitalName': 'ହସ୍ପିଟାଲ ନାମ',

      'auth.register.firstName': 'ପ୍ରଥମ ନାମ',

      'auth.register.lastName': 'ଶେଷ ନାମ',

      'auth.register.email': 'ଇମେଲ୍ ଠିକଣା',

      'auth.register.password': 'ପାସୱାର୍ଡ',

      'auth.register.phone': 'ଫୋନ୍',

      'auth.register.role': 'ଭୂମିକା',

      'auth.register.address': 'ଠିକଣା',

      'auth.register.registrationNumber': 'ପଞ୍ଜିକରଣ ସଂଖ୍ୟା',

      'auth.register.yearsOfService': 'ସେବା ବର୍ଷ',

      'auth.register.services': 'ସେବା ଲାଇନ୍ / ବିଭାଗ',

      'auth.register.servicesHelper': 'ଲାଗୁଥିବା ସମସ୍ତ ଚୟନ କରନ୍ତୁ',

      'auth.register.submit': 'ସାଇନ୍ ଅପ୍',

      'auth.register.loginCta': 'ପୂର୍ବରୁ ଖାତା ଅଛି? ସାଇନ୍ ଇନ୍ କରନ୍ତୁ',

      'roles.patient': 'ରୋଗୀ',

      'roles.doctor': 'ଡାକ୍ତର',

      'roles.nurse': 'ନର୍ସ',

      'roles.hospital': 'ହସ୍ପିଟାଲ',

      'roles.staff': 'କର୍ମଚାରୀ',

      'roles.admin': 'ପରିଚାଳକ',

      'roles.pharmacy': 'ଫାର୍ମାସି',

      'landing.badge': 'ହେଲ୍ଥକେୟାର ପରିସିସ୍ଟମ',

      'landing.title': 'GEO-ମେଡିକୋ ହେଲ୍ଥକେୟାର ERP',

      'landing.subtitle': 'ଏଆଇ ସହିତ ସମ୍ପୂର୍ଣ୍ଣ ହେଲ୍ଥକେୟାର ପ୍ଲାଟଫର୍ମ, ବହୁ ଭୂମିକା ଡାଶବୋର୍ଡ ଏବଂ ସମନ୍ୱିତ ସଂଯୋଜନ।',

      'landing.cta.primary': 'ଡାଶବୋର୍ଡକୁ ଯାଆନ୍ତୁ',

      'landing.cta.primary.anon': 'ଜାରି ରଖିବାକୁ ଲଗଇନ୍ କରନ୍ତୁ',

      'landing.cta.register': 'ନୂତନ ବ୍ୟବହାରକାରୀ? ରେଜିଷ୍ଟର୍ କରନ୍ତୁ',

      'landing.cta.department': 'ଡିପାର୍ଟମେଣ୍ଟ ଆକ୍ସେସ୍',

      'landing.sections.user.title': 'ଉପଭୋକ୍ତା ପରିଚାଳନା',

      'landing.sections.user.subtitle': 'ରୋଗୀ, ଡାକ୍ତର, ନର୍ସ',

      'landing.sections.user.desc': 'ସୁରକ୍ଷିତ ପ୍ରବେଶ ସହିତ ରୋଗୀ, ଡାକ୍ତର, ନର୍ସ ଏବଂ ସ୍ଟାଫକୁ ପରିଚାଳନା କରନ୍ତୁ।',

      'landing.sections.user.chips': ['ରୋଗୀ', 'ଡାକ୍ତର', 'ନର୍ସ'],

      'landing.sections.hospital.title': 'ହସ୍ପିଟାଲ ପରିଚାଳନା',

      'landing.sections.hospital.subtitle': 'ହସ୍ପିଟାଲ ଏବଂ ବିଭାଗ',

      'landing.sections.hospital.desc': 'ହସ୍ପିଟାଲ, ବିଭାଗ ଏବଂ ରୋଷ୍ଟର ପରିଚାଳନା କରନ୍ତୁ। ଅଡମିନ ସମସ୍ତ ସ୍ଥାନ ନିରୀକ୍ଷଣ କରନ୍ତି।',

      'landing.sections.hospital.chips': ['ହସ୍ପିଟାଲ', 'ବିଭାଗ', 'ରୋଷ୍ଟର'],

      'landing.sections.pharmacy.title': 'ଫାର୍ମାସି ପରିଚାଳନା',

      'landing.sections.pharmacy.subtitle': 'ଇନଭେଣ୍ଟରୀ, କ୍ରୟ, ଅର୍ଡର, ଶିପମେଣ୍ଟ',

      'landing.sections.pharmacy.desc': 'ଇନଭେଣ୍ଟରୀ ଟ୍ରାକ୍ କରନ୍ତୁ, କ୍ରୟ ଅର୍ଡର ହାତଲ କରନ୍ତୁ, ଏବଂ ଶିପମେଣ୍ଟ ପରିଚାଳନା କରନ୍ତୁ।',

      'landing.sections.pharmacy.chips': ['ଇନଭେଣ୍ଟରୀ', 'କ୍ରୟ', 'ଶିପମେଣ୍ଟ'],

      'landing.sections.lab.title': 'ଲାବ୍ ପରିଚାଳନା',

      'landing.sections.lab.subtitle': 'ଟେଷ୍ଟ, ସ୍ୟାମ୍ପଲ୍, ରିପୋର୍ଟ',

      'landing.sections.lab.desc': 'ଲାବ୍ ୱର୍କଫ୍ଲୋ ପାଇଁ ପ୍ଲେସହୋଲ୍ଡର: ଟେଷ୍ଟ ଅର୍ଡର, ସ୍ୟାମ୍ପଲ୍ ଟ୍ରାକିଂ, ଏବଂ ରିପୋର୍ଟ ଡେଲିଭେରି।',

      'landing.sections.lab.chips': ['ଟେଷ୍ଟ', 'ସ୍ୟାମ୍ପଲ୍', 'ରିପୋର୍ଟ'],

      'landing.sections.homeCare.title': 'ହୋମ୍ ବେସ୍ଡ କେୟାର ପରିଚାଳନା',

      'landing.sections.homeCare.subtitle': 'ହୋମ୍ ଭିଜିଟ୍, କେୟାର ପ୍ଲାନ୍, ମନିଟରିଂ',

      'landing.sections.homeCare.desc': 'ଘରେ ଚିକିତ୍ସା ସେବା ପାଇଁ ପ୍ଲେସହୋଲ୍ଡର: ଭିଜିଟ୍ ସୂଚୀ, କେୟାର ପ୍ଲାନ୍ ଏବଂ ରିମୋଟ ମନିଟରିଂ।',

      'landing.sections.homeCare.chips': ['ହୋମ୍ ଭିଜିଟ୍', 'କେୟାର ପ୍ଲାନ୍', 'ମନିଟରିଂ'],

      'landing.sections.virtualCare.title': 'ଭର୍ଚୁଆଲ୍ କେୟାର ପରିଚାଳନା',

      'landing.sections.virtualCare.subtitle': 'ଟେଲି-କନସଲ୍ଟ, ଟ୍ରାୟାଜ୍, ଫଲୋ-ଅପ୍',

      'landing.sections.virtualCare.desc': 'ଭର୍ଚୁଆଲ୍ ପରାମର୍ଶ, ରିମୋଟ ଟ୍ରାୟାଜ୍ ଏବଂ ଡିଜିଟାଲ୍ ଫଲୋ-ଅପ୍ ପାଇଁ ପ୍ଲେସହୋଲ୍ଡର।',

      'landing.sections.virtualCare.chips': ['ଭିଡିଓ କନସଲ୍ଟ', 'ରିମୋଟ ଟ୍ରାୟାଜ୍', 'ଫଲୋ-ଅପ୍'],

      'landing.sections.insurance.title': 'ଇନ୍ସୁରାନ୍ସ ପରିଚାଳନା',

      'landing.sections.insurance.subtitle': 'କ୍ଲେମ୍, ପ୍ରି-ଅଥ୍, ସେଟଲମେଣ୍ଟ',

      'landing.sections.insurance.desc': 'ଇନ୍ସୁରାନ୍ସ ୱର୍କଫ୍ଲୋ ପାଇଁ ପ୍ଲେସହୋଲ୍ଡର: କ୍ଲେମ୍, ପ୍ରି-ଅଥରାଇଜେସନ୍ ଏବଂ ସେଟଲମେଣ୍ଟ ଟ୍ରାକିଂ।',

      'landing.sections.insurance.chips': ['କ୍ଲେମ୍', 'ପ୍ରି-ଅଥ୍', 'ସେଟଲମେଣ୍ଟ'],

      'landing.sections.ambulance.title': 'ସ୍ମାର୍ଟ ଏମ୍ବୁଲାନ୍ସ ପରିଚାଳନା',

      'landing.sections.ambulance.subtitle': 'ଡିସ୍ପାଚ୍, ଟ୍ରାକିଂ, ହ୍ୟାଣ୍ଡଅଫ୍',

      'landing.sections.ambulance.desc': 'ଏମ୍ବୁଲାନ୍ସ ଡିସ୍ପାଚ୍, ଲାଇଭ୍ ଟ୍ରାକିଂ ଏବଂ ଇମର୍ଜେନ୍ସି ହ୍ୟାଣ୍ଡଅଫ୍ ସମନ୍ୱୟ ପାଇଁ ପ୍ଲେସହୋଲ୍ଡର।',

      'landing.sections.ambulance.chips': ['ଡିସ୍ପାଚ୍', 'ଲାଇଭ୍ ଟ୍ରାକିଂ', 'ER ହ୍ୟାଣ୍ଡଅଫ୍'],

      'landing.sections.urgentCare.title': 'ଆର୍ଜେଣ୍ଟ କେୟାର ପରିଚାଳନା',

      'landing.sections.urgentCare.subtitle': 'ତ୍ୱରିତ ଟ୍ରାୟାଜ୍, କ୍ୟୁ, ସ୍ଟେବିଲାଇଜେସନ୍',

      'landing.sections.urgentCare.desc': 'ତ୍ୱରିତ ଟ୍ରାୟାଜ୍, କ୍ୟୁ ପରିଚାଳନା ଏବଂ ସ୍ଟେବିଲାଇଜେସନ୍ ପାଇଁ ପ୍ଲେସହୋଲ୍ଡର।',

      'landing.sections.urgentCare.chips': ['ତ୍ୱରିତ ଟ୍ରାୟାଜ୍', 'କ୍ୟୁ ବୋର୍ଡ', 'ସ୍ଟେବିଲାଇଜେସନ୍'],

      'landing.sections.rehab.title': 'ଲଜିଷ୍ଟିକ୍ସ / ରିହାବିଲିଟେସନ୍ ସେଣ୍ଟର ପରିଚାଳନା',

      'landing.sections.rehab.subtitle': 'ଟ୍ରାନ୍ସପୋର୍ଟ, ଥେରାପି, ରିକଭରି',

      'landing.sections.rehab.desc': 'ରୋଗୀ ପରିବହନ, ରିହାବ୍ ପ୍ଲାନିଂ ଏବଂ ରିକଭରି ଟ୍ରାକିଂ ପାଇଁ ପ୍ଲେସହୋଲ୍ଡର।',

      'landing.sections.rehab.chips': ['ଟ୍ରାନ୍ସପୋର୍ଟ', 'ଥେରାପି ପ୍ଲାନ୍', 'ରିକଭରି ଟ୍ରାକିଂ'],

      'persona.bot.title': 'ଅଭି',

      'persona.bot.welcome': 'ସ୍ୱାଗତ! ଆପଣଙ୍କ ଭୂମିକା କ’ଣ?',

      'persona.bot.fallback': 'ଆପଣଙ୍କ ଭୂମିକା ଅନୁଯାୟୀ ପୋର୍ଟାଲ ବାଛନ୍ତୁ।',

      'persona.bot.copy.patient': 'ନିୟୁକ୍ତି, ରେକର୍ଡ ଏବଂ ବିଲିଂ ଦେଖନ୍ତୁ।',

      'persona.bot.copy.doctor': 'ସୂଚୀ, ରୋଗୀ ଏବଂ ରେକର୍ଡ ରିଭିଉ କରନ୍ତୁ।',

      'persona.bot.copy.nurse': 'ରୋଗୀ ସୂଚୀ ବନ୍ଧା ଏବଂ ସମନ୍ୱୟ କରନ୍ତୁ।',

      'persona.bot.copy.admin': 'ହସ୍ପିଟାଲ, ବିଭାଗ ଏବଂ ବ୍ୟବହାରକାରୀ ନିରୀକ୍ଷଣ କରନ୍ତୁ।',

      'persona.bot.copy.pharmacy': 'ଇନଭେଣ୍ଟରୀ, କ୍ରୟ ଏବଂ ଶିପମେଣ୍ଟ ପରିଚାଳନା କରନ୍ତୁ।',

      'persona.bot.cta.portal': 'ମୋର ପୋର୍ଟାଲକୁ ଯାଆନ୍ତୁ',

      'persona.bot.cta.login': 'ଜାରି ରଖିବାକୁ ଲଗଇନ୍ କରନ୍ତୁ',

      'persona.bot.cta.register': 'ନୂଆ? ରେଜିଷ୍ଟର୍ କରନ୍ତୁ',

      'persona.bot.prompt': 'ଆଗକୁ ବଢ଼ିବାକୁ ଏକ ପରିଚୟ ଚୟନ କରନ୍ତୁ।',

      // ── ନୂଆ ଲ୍ୟାଣ୍ଡିଂ ପେଜ ──────────────────────────────────────────────

      'landing.hero.badge': 'ଭାରତର ଇଣ୍ଟେଲିଜେଣ୍ଟ ହେଲ୍ଥକେୟାର ପ୍ଲାଟଫର୍ମ',

      'landing.hero.titleLine1': 'ହେଲ୍ଥକେୟାର,',

      'landing.hero.titleHighlight': 'ପୁନଃ-ଭାବନା',

      'landing.hero.titleLine2': 'ଭାରତ ପାଇଁ।',

      'landing.hero.subtitle': 'ଏକ ପ୍ଲାଟଫର୍ମ ଯାହା ରୋଗୀ, ଡାକ୍ତର, ହସ୍ପିଟାଲ, ଲ୍ୟାବ ଏବଂ ଫାର୍ମାସିକୁ ଯୋଡ଼ୁଛି — ଓଡ଼ିଆ, ହିନ୍ଦୀ ଏବଂ ଇଂରାଜୀରେ AI ସହ।',

      'landing.hero.cta.started': 'ବିନାମୂଲ୍ୟରେ ଆରଂଭ',

      'landing.hero.cta.dashboard': 'ଡାଶବୋର୍ଡକୁ ଯାଆନ୍ତୁ',

      'landing.stats.doctors': 'ଯାଞ୍ଚ ହୋଇଥିବା ଡାକ୍ତର',

      'landing.stats.hospitals': 'ହସ୍ପିଟାଲ',

      'landing.stats.uptime': 'ଅପ୍ଟାଇମ୍',

      'landing.stats.languages': 'ଭାଷା',

      'landing.trust.security': 'HIPAA-ଶ୍ରେଣୀ ସୁରକ୍ଷା',

      'landing.trust.fhir': 'FHIR R4 ଅନୁସାର',

      'landing.trust.multilang': 'ଓଡ଼ିଆ / ହିନ୍ଦୀ / ଇଂରାଜୀ',

      'landing.trust.ai': 'AI-ସହାୟକ ଟ୍ରାଏଜ୍',

      'landing.trust.beds': 'ରିଏଲ-ଟାଇମ ବେଡ ପରିଚାଳନା',

      'landing.section.audience.overline': 'ଏହା କার ପାଇଁ?',

      'landing.section.audience.title': 'ପ୍ରତ୍ୟେକ ସ୍ୱାସ୍ଥ୍ୟ ଭୂମିକା ପାଇଁ ନିର୍ମିତ',

      'landing.section.features.overline': 'ପ୍ଲାଟଫର୍ମ ବୈଶିଷ୍ଟ୍ୟ',

      'landing.section.features.title': 'ଆପଣଙ୍କ କ୍ଲିନିକ ପାଇଁ ଆବଶ୍ୟକ ସୁବିଧା',

      'landing.section.ecosystem.overline': 'ସମ୍ପୂର୍ଣ ଇକୋସିଷ୍ଟମ',

      'landing.section.ecosystem.title': 'ପ୍ରତ୍ୟେକ ସ୍ୱାସ୍ଥ୍ୟ ସେବା, ସଂଯୁକ୍ତ',

      'landing.section.testimonials.overline': 'ପ୍ରଶଂସାପତ୍ର',

      'landing.section.testimonials.title': 'ସାରା ଭାରତରେ ବିଶ୍ୱାସ',

      'landing.audience.patient.title': 'ରୋଗୀଙ୍କ ପାଇଁ',

      'landing.audience.patient.desc': 'ନିୟୁକ୍ତି ବୁକ୍ କରନ୍ତୁ, ରେକର୍ଡ ଦେଖନ୍ତୁ ଏବଂ AI ଗାଇଡ ଅଭି ସହ ଚ୍ୟାଟ୍ କରନ୍ତୁ।',

      'landing.audience.patient.cta': 'ରୋଗୀ ଲଗଇନ୍',

      'landing.audience.patient.chips': ['ନିୟୁକ୍ତି ବୁକ୍', 'ମେଡ଼ିକ୍ୟାଲ ରେକର୍ଡ', 'ଭଏସ୍ ଇନ୍ଟେକ'],

      'landing.audience.doctor.title': 'ଡାକ୍ତରଙ୍କ ପାଇଁ',

      'landing.audience.doctor.desc': 'ସ୍ମାର୍ଟ ନିର୍ଘଣ୍ଟ, 4-ଦୃଶ୍ୟ କ୍ୟାଲେଣ୍ଡାର, AI ନୋଟ ଏବଂ ଡ୍ୟୁଟି ଟ୍ରାକିଂ।',

      'landing.audience.doctor.cta': 'ଡାକ୍ତର ଲଗଇନ୍',

      'landing.audience.doctor.chips': ['ଦିନ ଦୃଶ୍ୟ', 'AI ନୋଟ', 'ଡ୍ୟୁଟି ରୋଷ୍ଟର'],

      'landing.audience.hospital.title': 'ହସ୍ପିଟାଲ ପାଇଁ',

      'landing.audience.hospital.desc': 'ବେଡ, ବିଭାଗ, ନର୍ସ ଏବଂ ବିଲିଂ — ଏକ ଆଡ୍ମିନ ପ୍ୟାନେଲ ରେ।',

      'landing.audience.hospital.cta': 'ହସ୍ପିଟାଲ ପଞ୍ଜିକରଣ',

      'landing.audience.hospital.chips': ['ବେଡ ପରିଚାଳନା', 'ବିଭାଗ', 'ନର୍ସ ରୋଷ୍ଟର'],

      'landing.audience.partner.title': 'ଅଂଶୀଦାରଙ୍କ ପାଇଁ',

      'landing.audience.partner.desc': 'ଲ୍ୟାବ, ଫାର୍ମାସି, ବୀମା ଏବଂ ଆମ୍ବୁଲାନ୍ସ — ଏକ ନେଟ୍ୱାର୍କ ରେ।',

      'landing.audience.partner.cta': 'ଏବେ ଯୋଗ ଦିଅନ୍ତୁ',

      'landing.audience.partner.chips': ['ଲ୍ୟାବ', 'ଫାର୍ମାସି', 'ବୀମା'],

      'landing.audience.virtualcare.title': 'ହୋମ କେୟାର ଓ ଭର୍ଚୁଆଲ କେୟାର',

      'landing.audience.virtualcare.desc': 'AI-ଚାଳିତ ଦୀର୍ଘ ରୋଗ ଯତ୍ନ, ଘର ସ୍ୱାସ୍ଥ୍ୟ ନଜର ଓ ଭର୍ଚୁଆଲ କେୟାର ସେଣ୍ଟର — ଯେ କୌଣସି ସ୍ଥାନରୁ।',

      'landing.audience.virtualcare.cta': 'ଭର୍ଚୁଆଲ କେୟାରେ ଯୋଗ ଦିଅନ୍ତୁ',

      'landing.audience.virtualcare.chips': ['ଭର୍ଚୁଆଲ କେୟାର', 'ଘର ନଜର', 'ଟେଲି ପରାମର୍ଶ', 'ରେଫ‌ରଲ'],

      'landing.feature.triage.title': 'AI-ଚାଳିତ ଟ୍ରାଏଜ୍',

      'landing.feature.triage.desc': 'ଓଡ଼ିଆ, ହିନ୍ଦୀ ବା ଇଂରାଜୀରେ ଲକ୍ଷଣ ଜଣାନ୍ତୁ। ଆମ AI ଆପଣଙ୍କ ଚିନ୍ତା ବୁଝି ଠିକ ବିଶେଷଜ୍ଞ ଚୟନ କରେ।',

      'landing.feature.triage.cta': 'ସିମ୍ପ୍ଟମ ବଟ ଆଜମାନ୍ତୁ',

      'landing.feature.schedule.title': 'ସ୍ମାର୍ଟ ଡାକ୍ତର ନିର୍ଘଣ୍ଟ',

      'landing.feature.schedule.desc': 'ଦିନ ଦୃଶ୍ୟ, ମାସ ଦୃଶ୍ୟ, ଫ଼ିଲ୍ଟର ଏବଂ ଡ୍ୟୁଟି ଟ୍ରାକିଂ — ଏକ ସ୍କ୍ରୀନ ରେ।',

      'landing.feature.schedule.cta': 'ଡାକ୍ତର ପୋର୍ଟଲ ଦେଖନ୍ତୁ',

      'landing.feature.beds.title': 'ସମ୍ପୂର୍ଣ ବେଡ ଓ ଭର୍ତ୍ତି ପରିଚାଳନା',

      'landing.feature.beds.desc': 'ରୋଗୀ ଭର୍ତ୍ତି, ନିୟୁକ୍ତି ଯୋଡ଼ ।ନ, ୱାର୍ଡ ବେଡ ପ୍ରବନ୍ଧ — ସବୁ ବିଭାଗ ରିଏଲ-ଟାଇମ ସ୍ ।tat।us ।ରେ।',

      'landing.feature.beds.cta': 'ହସ୍ପିଟାଲ ଆଡ୍ମିନ',

      'landing.testimonial.0.quote': 'ହସ୍ପିଟାଲ ରୋଷ୍ଟର ଫ଼ିଚର ମୋ ସପ୍ତାହର ଘଣ୍ଟା ବଞ୍ଚାଏ। ସବୁ ଏକ ସ୍କ୍ରିନ ରେ ଦୃଶ୍ୟ।',

      'landing.testimonial.0.name': 'ଡା. ରାଜେଶ କୁମାର',

      'landing.testimonial.0.role': 'ହୃଦ ରୋଗ ବିଶେଷଜ୍ଞ, AIIMS ଭୁବନେଶ୍ୱର',

      'landing.testimonial.1.quote': 'ମୁଁ ପ୍ରଥମ ଥର ଓଡ଼ିଆ ଭଏସ ରେ ନିୟୁକ୍ତି ବୁକ କଲି। ଅଭି ଭଲ ଭାବେ ବୁଝିଲା।',

      'landing.testimonial.1.name': 'ପ୍ରିୟା ନାୟକ',

      'landing.testimonial.1.role': 'ରୋଗୀ, କଟକ',

      'landing.testimonial.2.quote': 'ବେଡ ପ୍ରବନ୍ଧ ଏବଂ ଡିପାର୍ଟମେଣ୍ଟ ବିଲ ବର୍ତ୍ତମାନ ସହଜ। ଆମ 60% କାଗଜ ହ୍ରାସ କଲୁ।',

      'landing.testimonial.2.name': 'ଆଡ୍ମିନ, ଅ ।pal।lo କ୍ଳିନିକ',

      'landing.testimonial.2.role': 'ହସ୍ପିଟାଲ ଆଡ୍ମିନ, ଭୁବନେଶ୍ୱର',

      'landing.footer.title': 'ଆପଣଙ୍କ ହସ୍ପିଟାଲ ଆଧୁନିକ କରିବାକୁ ପ୍ରସ୍ ।tur？',

      'landing.footer.desc': 'GeoMedico ରେ ପୂର୍ବରୁ 120+ ହସ୍ପିଟାଲ। ମିନିଟ ରେ ସ ।etu।p — IT ଦଳ ଆବଶ୍ୟକ ନାହି।',

      'landing.footer.demo': 'ଡେମୋ ଅନୁରୋଧ',

      'landing.footer.register': 'ବିନାମୂଲ୍ୟ ରେଜିଷ୍ଟ୍ରେସନ',

      // ── PersonaRouterBot (LLM ସଂସ୍କରଣ) ─────────────────────────────

      'persona.bot.abhi.status': 'GeoMedico AI ଗାଇଡ · ଅନ୍ ।la।ine',

      'persona.bot.abhi.welcome': 'ନମସ୍କାର! ମୁଁ ଅଭି \uD83D\uDC4B GeoMedico AI ଗାଇଡ। ଜଣାନ୍ତୁ — ନିୟୁକ୍ତି ବୁକ, ହସ୍ପିଟାଲ ପ୍ରବନ୍ଧ, ଡାକ୍ତର ନିର୍ଘଣ୍ଟ, ବା ଅନ୍ୟ।',

      'persona.bot.abhi.thinking': 'ଅଭି ଭାବୁଛି\u2026',

      'persona.bot.abhi.quickLabel': 'ଶୀଘ୍ର ବିକଳ୍ପ',

      'persona.bot.abhi.placeholder': 'ଯାହା ହେଉ ପ୍ରଶ୍ ।nar। କରନ୍ତୁ\u2026',

      'persona.bot.labels.patient': 'ରୋଗୀ ପୋର୍ଟଲ',

      'persona.bot.labels.doctor': 'ଡାକ୍ତର ପୋର୍ଟଲ',

      'persona.bot.labels.hospital': 'ହସ୍ପିଟାଲ ଆଡ୍ମିନ',

      'persona.bot.labels.nurse': 'ନର୍ସ ପୋର୍ଟଲ',

      'persona.bot.labels.pharmacy': 'ଫାର୍ମାସି ପୋର୍ଟଲ',

      'persona.bot.quick.appointment': 'ନିୟୁକ୍ତି ବୁକ',

      'persona.bot.quick.doctorSchedule': 'ଡାକ୍ତର ନିର୍ଘଣ୍ଟ',

      'persona.bot.quick.hospitalAdmin': 'ହସ୍ପିଟାଲ ଆଡ୍ମିନ',

      'persona.bot.quick.pharmacy': 'ଫାର୍ମାସି ଟୁଲ',

      'persona.bot.goTo': '{{portal}} କୁ ଯାଆନ୍ତୁ',

      // ── Common UI ─────────────────────────────────────────────────────────

      'common.save': 'ସଞ୍ଚୟ',

      'common.cancel': 'ବାତିଲ',

      'common.refresh': 'ରିଫ୍ରେଶ',

      'common.edit': 'ସଂପାଦନ',

      'common.delete': 'ଡିଲିଟ',

      'common.actions': 'କ୍ରିୟା',

      'common.status': 'ସ୍ଥିତି',

      'common.active': 'ସକ୍ରିୟ',

      'common.inactive': 'ନିଷ୍କ୍ରୀୟ',

      'common.search': 'ଖୋଜ',

      'common.filter': 'ଫ଼ିଲ୍ଟର',

      'common.noData': 'କୌଣସି ଡାଟା ମିଳିଲା ନାହିଁ।',

      'common.error': 'ଏକ ତ୍ରୁଟି ଘଟିଲା।',

      'common.backHome': 'ହୋମ୍ ପୁନଃ ଯାଆନ୍ତୁ',

      'common.registerFree': 'ବିନାମୂଲ୍ୟ ନିବନ୍ଧନ',

      'common.login': 'ଲଗ ଇନ୍',

      // ── Demo Request page ────────────────────────────────────────────────

      'demo.badge': 'ବ୍ୟକ୍ତିଗତ ଡେମୋ',

      'demo.title': 'GEOMEDICO କୁ ଦେଖନ୍ତୁ',

      'demo.subtitle': 'ଆମ ହେଲ୍ଥ ସଲ୍ୟୁସନ୍ ଟିମ ସହ ଏକ ଡେମୋ ଶେଡ୍ୟୁଲ କରନ୍ତୁ।',

      'demo.whatToExpect': 'କ\'ଣ ଆଶା କରିବ',

      'demo.benefit.0': 'ଆପଣଙ୍କ ଉପଯୋଗ ଅନୁଯାୟୀ ସଂପୂର୍ଣ ପ୍ଲାଟଫର୍ ୱାକ୍‌ଥ୍ରୁ',

      'demo.benefit.2': '\u0B32\u0B1A\u0B4D\u0B1B \u0B38\u0B2E\u0B5F \u2014 30 \u0B2C\u0B3E 60 \u0B2E\u0B3F\u0B28',

      'demo.benefit.3': 'GEOMEDICO \u0B38\u0B39 \u0B2F\u0B4B\u0B17 \u0B36\u0B3F\u0B16\u0B28\u0B4D\u0B24\u0B41',

      'demo.alreadySigned.title': '\u0B21\u0B47\u0B2E\u0B4B \u0B05\u0B28\u0B41\u0B30\u0B4B\u0B27 \u0B06\u0B17\u0B30\u0B41 \u0B39\u0B4B\u0B07\u0B38\u0B3E\u0B30\u0B3F\u0B32\u0B3E',

      'demo.alreadySigned.body': '\u0B06\u0B2A\u0B23\u0B19\u0B4D\u0B15 \u0B05\u0B28\u0B41\u0B30\u0B4B\u0B27 \u0B1A\u0B32\u0B41 \u0B05\u0B1B\u0B3F\u0964 \u0B26\u0B33 \u0B36\u0B40\u0B18\u0B4D\u0B30 \u0B2F\u0B4B\u0B17\u0B3E\u0B5F\u0B4B\u0B17 \u0B15\u0B30\u0B3F\u0B2C\u0964',

      'demo.form.title': '\u0B06\u0B2A\u0B23\u0B19\u0B4D\u0B15 \u0B21\u0B47\u0B2E\u0B4B \u0B05\u0B28\u0B41\u0B30\u0B4B\u0B27',

      'demo.form.subtitle': '\u0B2C\u0B3F\u0B2C\u0B30\u0B23 \u0B2A\u0B42\u0B30\u0B23 \u0B15\u0B30\u0B28\u0B4D\u0B24\u0B41, \u0B06\u0B2E\u0B47 \u0B36\u0B40\u0B18\u0B4D\u0B30 \u0B38\u0B2E\u0B4D\u0B2A\u0B30\u0B4D\u0B15 \u0B15\u0B30\u0B3F\u0B2C\u0964',

      'demo.form.fullName': '\u0B38\u0B2E\u0B4D\u0B2A\u0B42\u0B30\u0B4D\u0B23 \u0B28\u0B3E\u0B2E',

      'demo.form.email': '\u0B15\u0B3E\u0B30\u0B4D\u0B2F\u0B3E\u0B33\u0B5F \u0B07\u0B2E\u0B47\u0B32',

      'demo.form.phone': '\u0B2B\u0B4B\u0B28 \u0B28\u0B2E\u0B4D\u0B2C\u0B30',

      'demo.form.organization': '\u0B38\u0B19\u0B4D\u0B17\u0B20\u0B28 / \u0B39\u0B38\u0B4D\u0B2A\u0B3F\u0B1F\u0B3E\u0B32 \u0B28\u0B3E\u0B2E',

      'demo.form.role': '\u0B06\u0B2A\u0B23\u0B19\u0B4D\u0B15 \u0B2D\u0B42\u0B2E\u0B3F\u0B15\u0B3E',

      'demo.form.message': '\u0B38\u0B2E\u0B4D\u0B26\u0B47\u0B36 (\u0B10\u0B1A\u0B4D\u0B1B\u0B3F\u0B15)',

      'demo.form.submit': '\u0B21\u0B47\u0B2E\u0B4B \u0B05\u0B28\u0B41\u0B30\u0B4B\u0B27',

      'demo.form.required': '\u0B38\u0B2C\u0B41 \u0B06\u0B2C\u0B36\u0B4D\u0B5F\u0B15 \u0B15\u0B4D\u0B37\u0B47\u0B24\u0B4D\u0B30 \u0B2A\u0B42\u0B30\u0B23 \u0B15\u0B30\u0B28\u0B4D\u0B24\u0B41',

      'demo.form.submitError': '\u0B1C\u0B2E\u0B3E \u0B26\u0B47\u0B2C\u0B3E \u0B38\u0B2B\u0B33 \u0B39\u0B47\u0B32\u0B3E \u0B28\u0B3E\u0B39\u0B3F\u0B01\u0964 \u0B2A\u0B41\u0B23\u0B3F \u0B1A\u0B47\u0B37\u0B4D\u0B1F\u0B3E \u0B15\u0B30\u0B28\u0B4D\u0B24\u0B41\u0964',

      'demo.success.title': '\u0B05\u0B28\u0B41\u0B30\u0B4B\u0B27 \u0B2A\u0B4D\u0B30\u0B3E\u0B2A\u0B4D\u0B24 \u0B39\u0B4B\u0B07\u0B1B\u0964',

      'demo.success.body': '\u0B27\u0B28\u0B4D\u0B5F\u0B2C\u0B3E\u0B26! \u0B06\u0B2E\u0B47 1\u20132 \u0B15\u0B3E\u0B30\u0B4D\u0B5F\u0B26\u0B3F\u0B2C\u0B38 \u0B2D\u0B3F\u0B24\u0B30\u0B47 \u0B2F\u0B4B\u0B17\u0B3E\u0B5F\u0B4B\u0B17 \u0B15\u0B30\u0B3F\u0B2C\u0964',

      'demo.role.hospitalAdmin': '\u0B39\u0B38\u0B4D\u0B2A\u0B3F\u0B1F\u0B3E\u0B32 \u0B2A\u0B4D\u0B30\u0B36\u0B3E\u0B38\u0B15',

      'demo.role.doctor': '\u0B21\u0B3E\u0B15\u0B4D\u0B24\u0B30 / \u0B1A\u0B3F\u0B15\u0B3F\u0B24\u0B4D\u0B38\u0B15',

      'demo.role.clinicOwner': '\u0B15\u0B4D\u0B32\u0B3F\u0B28\u0B3F\u0B15 \u0B2E\u0B3E\u0B32\u0B3F\u0B15',

      'demo.role.itManager': '\u0B06\u0B07\u0B1F\u0B3F \u0B2E\u0B4D\u0B5F\u0B3E\u0B28\u0B47\u0B1C\u0B30',

      'demo.role.government': '\u0B38\u0B30\u0B15\u0B3E\u0B30 / \u0B38\u0B4D\u0B35\u0B3E\u0B38\u0B4D\u0B25\u0B4D\u0B5F \u0B15\u0B30\u0B4D\u0B24\u0B43\u0B2A\u0B15\u0B4D\u0B37',

      'demo.role.insurance': '\u0B2C\u0B40\u0B2E\u0B3E \u0B38\u0B47\u0B2C\u0B3E\u0B26\u0B3E\u0B24\u0B3E',

      'demo.role.pharmacy': '\u0B2B\u0B3E\u0B30\u0B4D\u0B2E\u0B3E\u0B38\u0B3F',

      'demo.role.other': '\u0B05\u0B28\u0B4D\u0B5F',

      // \u2500\u2500 Billing \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500

      'billing.title': '\u0B2C\u0B3F\u0B32\u0B3F\u0B19 \u0B13 \u0B38\u0B26\u0B38\u0B4D\u0B5F\u0B24\u0B3E',

      'billing.subscriptions': '\u0B38\u0B15\u0B4D\u0B30\u0B3F\u0B5F \u0B38\u0B26\u0B38\u0B4D\u0B5F\u0B24\u0B3E',

      'billing.noSubscriptions': '\u0B15\u0B4C\u0B23\u0B38\u0B3F \u0B38\u0B15\u0B4D\u0B30\u0B3F\u0B5F \u0B38\u0B26\u0B38\u0B4D\u0B5F\u0B24\u0B3E \u0B28\u0B3E\u0B39\u0B3F\u0B01\u0964',

      'billing.transactions': '\u0B32\u0B47\u0B28\u0B26\u0B47\u0B28 \u0B07\u0B24\u0B3F\u0B39\u0B3E\u0B38',

      'billing.col.date': '\u0B24\u0B3E\u0B30\u0B3F\u0B16',

      'billing.col.type': '\u0B2A\u0B4D\u0B30\u0B15\u0B3E\u0B30',

      'billing.col.amount': '\u0B2A\u0B30\u0B3F\u0B2E\u0B3E\u0B23',

      'billing.col.status': '\u0B38\u0B4D\u0B25\u0B3F\u0B24\u0B3F',

      'billing.col.reference': '\u0B38\u0B28\u0B4D\u0B26\u0B30\u0B4D\u0B2D',

      // \u2500\u2500 Consents \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500

      'consents.title': '\u0B38\u0B2E\u0B4D\u0B2E\u0B24\u0B3F',

      'consents.subtitle': '\u0B38\u0B4D\u0B35\u0B3E\u0B38\u0B4D\u0B25\u0B4D\u0B5F \u0B38\u0B47\u0B2C\u0B3E\u0B26\u0B3E\u0B24\u0B3E \u0B38\u0B39 \u0B21\u0B3E\u0B1F\u0B3E \u0B2D\u0B3E\u0B17 \u0B38\u0B2E\u0B4D\u0B2E\u0B24\u0B3F \u0B2A\u0B30\u0B3F\u0B1A\u0B3E\u0B33\u0B28\u0B3E',

      'consents.col.provider': '\u0B38\u0B47\u0B2C\u0B3E\u0B26\u0B3E\u0B24\u0B3E',

      'consents.col.purpose': '\u0B09\u0B26\u0B4D\u0B26\u0B47\u0B36\u0B4D\u0B5F',

      'consents.col.scope': '\u0B2A\u0B30\u0B3F\u0B27\u0B3F',

      'consents.col.requested': '\u0B05\u0B28\u0B41\u0B30\u0B4B\u0B27\u0B3F\u0B24',

      'consents.col.expires': '\u0B38\u0B2E\u0B3E\u0B2A\u0B4D\u0B24\u0B3F',

      'consents.none': '\u0B15\u0B4C\u0B23\u0B38\u0B3F \u0B38\u0B2E\u0B4D\u0B2E\u0B24\u0B3F \u0B05\u0B28\u0B41\u0B30\u0B4B\u0B27\u0B3F\u0B24 \u0B28\u0B3E\u0B39\u0B3F\u0B01\u0964',

      'consents.approve': '\u0B05\u0B28\u0B41\u0B2E\u0B4B\u0B26\u0B28',

      'consents.reject': '\u0B2A\u0B4D\u0B30\u0B24\u0B4D\u0B5F\u0B3E\u0B16\u0B4D\u0B5F\u0B3E\u0B28',

      'consents.revoke': '\u0B2C\u0B3E\u0B24\u0B3F\u0B32',

      'consents.approved': '\u0B05\u0B28\u0B41\u0B2E\u0B4B\u0B26\u0B3F\u0B24',

      'consents.rejected': '\u0B2A\u0B4D\u0B30\u0B24\u0B4D\u0B5F\u0B3E\u0B16\u0B4D\u0B5F\u0B3E\u0B24',

      'consents.revoked': '\u0B2C\u0B3E\u0B24\u0B3F\u0B32 \u0B39\u0B4B\u0B07\u0B1B\u0B3F',

      'consents.loadError': '\u0B38\u0B2E\u0B4D\u0B2E\u0B24\u0B3F \u0B32\u0B4B\u0B21 \u0B38\u0B2B\u0B33 \u0B39\u0B47\u0B32\u0B3E \u0B28\u0B3E\u0B39\u0B3F\u0B01\u0964',

      // \u2500\u2500 Dashboard \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500

      'dashboard.welcome': '\u0B38\u0B4D\u0B35\u0B3E\u0B17\u0B24, {{name}}',

      'dashboard.stat.patients': '\u0B2E\u0B4B\u0B1F \u0B30\u0B4B\u0B17\u0B40',

      'dashboard.stat.doctors': '\u0B2E\u0B4B\u0B1F \u0B15\u0B30\u0B4D\u0B2E\u0B40',

      'dashboard.stat.providers': '\u0B38\u0B4D\u0B35\u0B3E\u0B38\u0B4D\u0B25\u0B4D\u0B5F \u0B38\u0B47\u0B2C\u0B3E\u0B26\u0B3E\u0B24\u0B3E',

      'dashboard.stat.appointments': '\u0B2E\u0B4B\u0B30 \u0B28\u0B3F\u0B5F\u0B41\u0B15\u0B4D\u0B24\u0B3F',

      'dashboard.stat.records': '\u0B1A\u0B3F\u0B15\u0B3F\u0B24\u0B4D\u0B38\u0B3E \u0B30\u0B47\u0B15\u0B30\u0B4D\u0B21',

      'dashboard.stat.billing': '\u0B2C\u0B3F\u0B32\u0B3F\u0B19',

      'dashboard.stat.prescriptions': '\u0B2A\u0B4D\u0B30\u0B47\u0B38\u0B15\u0B4D\u0B30\u0B3F\u0B2A\u0B4D\u0B24\u0B3C\u0B28',

      'dashboard.stat.departments': '\u0B2C\u0B3F\u0B2D\u0B3E\u0B17',

      'dashboard.appt.scheduled': '\u0B28\u0B3F\u0B30\u0B4D\u0B2E\u0B3F\u0B24',

      'dashboard.appt.served': '\u0B38\u0B47\u0B2C\u0B3E \u0B39\u0B4B\u0B07\u0B1B\u0B3F',

      'dashboard.appt.cancelled': '\u0B2C\u0B3E\u0B24\u0B3F\u0B32',

      'dashboard.appt.completed': '\u0B38\u0B2E\u0B4D\u0B2A\u0B42\u0B30\u0B4D\u0B23',

      'dashboard.symptomBot': '\u0B32\u0B15\u0B4D\u0B37\u0B23 \u0B2A\u0B30\u0B40\u0B15\u0B4D\u0B37\u0B15 \u0B16\u0B4B\u0B32\u0B28\u0B4D\u0B24\u0B41',

      // \u2500\u2500 Profile \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500

      'profile.title': '\u0B2E\u0B4B \u0B2A\u0B4D\u0B30\u0B4B\u0B2B\u0B3E\u0B07\u0B32',

      'profile.unavailable': '\u0B2A\u0B4D\u0B30\u0B4B\u0B2B\u0B3E\u0B07\u0B32 \u0B09\u0B2A\u0B32\u0B2C\u0B4D\u0B27 \u0B28\u0B3E\u0B39\u0B3F\u0B01',

      'profile.unavailableDesc': '\u0B06\u0B2A\u0B23\u0B19\u0B4D\u0B15 \u0B16\u0B3E\u0B24\u0B3E \u0B2A\u0B4D\u0B30\u0B15\u0B3E\u0B30 \u0B2A\u0B3E\u0B07\u0B01 \u0B2A\u0B4D\u0B30\u0B4B\u0B2B\u0B3E\u0B07\u0B32 \u0B38\u0B41\u0B2C\u0B3F\u0B27\u0B3E \u0B28\u0B3E\u0B39\u0B3F\u0B01\u0964',

      'profile.loadError': '\u0B2A\u0B4D\u0B30\u0B4B\u0B2B\u0B3E\u0B07\u0B32 \u0B32\u0B4B\u0B21 \u0B39\u0B47\u0B32\u0B3E \u0B28\u0B3E\u0B39\u0B3F\u0B01\u0964',

      'profile.section.personal': '\u0B2C\u0B4D\u0B5F\u0B15\u0B4D\u0B24\u0B3F\u0B17\u0B24 \u0B24\u0B25\u0B4D\u0B5F',

      'profile.section.health': '\u0B38\u0B4D\u0B35\u0B3E\u0B38\u0B4D\u0B25\u0B4D\u0B5F \u0B24\u0B25\u0B4D\u0B5F',

      'profile.section.emergency': '\u0B1C\u0B30\u0B41\u0B30\u0B40 \u0B38\u0B2E\u0B4D\u0B2A\u0B30\u0B4D\u0B15',

      'profile.firstName': '\u0B2A\u0B4D\u0B30\u0B25\u0B2E \u0B28\u0B3E\u0B2E',

      'profile.lastName': '\u0B36\u0B47\u0B37 \u0B28\u0B3E\u0B2E',

      'profile.dob': '\u0B1C\u0B28\u0B4D\u0B2E \u0B24\u0B3E\u0B30\u0B3F\u0B16',

      'profile.gender': '\u0B32\u0B3F\u0B19\u0B4D\u0B17',

      'profile.bloodGroup': '\u0B30\u0B15\u0B4D\u0B24 \u0B17\u0B4D\u0B30\u0B41\u0B2A',

      'profile.abha': 'ABHA \u0B28\u0B2E\u0B4D\u0B2C\u0B30',

      'profile.phone': '\u0B2B\u0B4B\u0B28',

      'profile.address': '\u0B20\u0B3F\u0B15\u0B3E\u0B28\u0B3E',

      'profile.height': '\u0B09\u0B1A\u0B4D\u0B1A\u0B24\u0B3E (cm)',

      'profile.weight': '\u0B13\u0B1C\u0B28 (kg)',

      'profile.conditions': '\u0B1A\u0B3F\u0B15\u0B3F\u0B24\u0B4D\u0B38\u0B3E \u0B05\u0B2C\u0B38\u0B4D\u0B25\u0B3E',

      'profile.medications': '\u0B1A\u0B32\u0B3F\u0B24 \u0B14\u0B37\u0B27',

      'profile.allergies': '\u0B10\u0B32\u0B30\u0B4D\u0B1C\u0B3F',

      'profile.emergencyName': '\u0B38\u0B2E\u0B4D\u0B2A\u0B30\u0B4D\u0B15 \u0B28\u0B3E\u0B2E',

      'profile.emergencyRelation': '\u0B38\u0B2E\u0B4D\u0B2A\u0B30\u0B4D\u0B15',

      'profile.emergencyPhone': '\u0B38\u0B2E\u0B4D\u0B2A\u0B30\u0B4D\u0B15 \u0B2B\u0B4B\u0B28',

      'profile.save': '\u0B2A\u0B4D\u0B30\u0B4B\u0B2B\u0B3E\u0B07\u0B32 \u0B38\u0B1E\u0B4D\u0B1A\u0B5F',

      'profile.savedSuccess': '\u0B2A\u0B4D\u0B30\u0B4B\u0B2B\u0B3E\u0B07\u0B32 \u0B38\u0B2B\u0B33\u0B24\u0B3E\u0B2A\u0B42\u0B30\u0B4D\u0B2C\u0B15 \u0B38\u0B1E\u0B4D\u0B1A\u0B5F \u0B39\u0B4B\u0B07\u0B1B\u0964',

      'profile.savedError': '\u0B2A\u0B4D\u0B30\u0B4B\u0B2B\u0B3E\u0B07\u0B32 \u0B38\u0B1E\u0B4D\u0B1A\u0B5F \u0B39\u0B47\u0B32\u0B3E \u0B28\u0B3E\u0B39\u0B3F\u0B01\u0964',

      // \u2500\u2500 Providers \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500

      'providers.title': '\u0B38\u0B4D\u0B35\u0B3E\u0B38\u0B4D\u0B25\u0B4D\u0B5F \u0B38\u0B47\u0B2C\u0B3E\u0B26\u0B3E\u0B24\u0B3E',

      'providers.createProfile': '\u0B2A\u0B4D\u0B30\u0B4B\u0B2B\u0B3E\u0B07\u0B32 \u0B24\u0B3F\u0B06\u0B30 \u0B15\u0B30\u0B28\u0B4D\u0B24\u0B41',

      'providers.col.name': '\u0B28\u0B3E\u0B2E',

      'providers.col.type': '\u0B2A\u0B4D\u0B30\u0B15\u0B3E\u0B30',

      'providers.col.specialization': '\u0B2C\u0B3F\u0B36\u0B47\u0B37\u0B1C\u0B4D\u0B1E\u0B24\u0B3E',

      'providers.col.email': '\u0B07\u0B2E\u0B47\u0B32',

      'providers.col.phone': '\u0B2B\u0B4B\u0B28',

      'providers.col.city': '\u0B38\u0B39\u0B30',

      'providers.col.rating': '\u0B30\u0B47\u0B1F\u0B3F\u0B19',

      'providers.col.status': '\u0B38\u0B4D\u0B25\u0B3F\u0B24\u0B3F',

      'providers.required': '\u0B38\u0B2C\u0B41 \u0B15\u0B4D\u0B37\u0B47\u0B24\u0B4D\u0B30 \u0B06\u0B2C\u0B36\u0B4D\u0B5F\u0B15\u0964',

      // \u2500\u2500 Nurse Dashboard \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500

      'nurse.title': '\u0B28\u0B30\u0B4D\u0B38 \u0B21\u0B3E\u0B36\u0B2C\u0B4B\u0B30\u0B4D\u0B21',

      'nurse.tab.caseload': '\u0B15\u0B47\u0B38 \u0B2D\u0B3E\u0B30',

      'nurse.tab.schedule': '\u0B38\u0B2E\u0B5F \u0B38\u0B42\u0B1A\u0B40',

      'nurse.tab.profile': '\u0B2E\u0B4B \u0B2A\u0B4D\u0B30\u0B4B\u0B2B\u0B3E\u0B07\u0B32',

      'nurse.stat.activeCases': '\u0B38\u0B15\u0B4D\u0B30\u0B3F\u0B5F \u0B15\u0B47\u0B38',

      'nurse.stat.tasksToday': '\u0B06\u0B1C\u0B3F\u0B30 \u0B15\u0B3E\u0B30\u0B4D\u0B5F',

      'nurse.stat.upcomingShifts': '\u0B06\u0B38\u0B28\u0B4D\u0B24\u0B3E \u0B36\u0B3F\u0B2B\u0B4D\u0B1F',

      'nurse.stat.patientsAssigned': '\u0B28\u0B3F\u0B5F\u0B41\u0B15\u0B4D\u0B24 \u0B30\u0B4B\u0B17\u0B40',

      'nurse.editProfile': '\u0B2A\u0B4D\u0B30\u0B4B\u0B2B\u0B3E\u0B07\u0B32 \u0B38\u0B2E\u0B4D\u0B2A\u0B3E\u0B26\u0B28',

      'nurse.specialization': '\u0B2C\u0B3F\u0B36\u0B47\u0B37\u0B1C\u0B4D\u0B1E\u0B24\u0B3E',

      'nurse.qualification': '\u0B2F\u0B4B\u0B17\u0B4D\u0B5F\u0B24\u0B3E',

      'nurse.licenseNumber': '\u0B32\u0B3E\u0B07\u0B38\u0B47\u0B28\u0B4D\u0B38 \u0B28\u0B2E\u0B4D\u0B2C\u0B30',

      'nurse.employmentType': '\u0B28\u0B3F\u0B5F\u0B4B\u0B17 \u0B2A\u0B4D\u0B30\u0B15\u0B3E\u0B30',

      'nurse.shift': '\u0B36\u0B3F\u0B2B\u0B4D\u0B1F',

      'nurse.availability': '\u0B09\u0B2A\u0B32\u0B2C\u0B4D\u0B27\u0B24\u0B3E',

      'nurse.loadError': '\u0B28\u0B30\u0B4D\u0B38 \u0B21\u0B3E\u0B1F\u0B3E \u0B32\u0B4B\u0B21 \u0B39\u0B47\u0B32\u0B3E \u0B28\u0B3E\u0B39\u0B3F\u0B01\u0964',

      'nurse.saveSuccess': '\u0B2A\u0B4D\u0B30\u0B4B\u0B2B\u0B3E\u0B07\u0B32 \u0B38\u0B1E\u0B4D\u0B1A\u0B5F \u0B39\u0B4B\u0B07\u0B1B\u0964',

      'nurse.tab.tasks': '\u0B1F\u0B3E\u0B38\u0B4D\u0B15',

      'nurse.tab.myPatients': '\u0B2E\u0B4B \u0B30\u0B4B\u0B17\u0B40',

      'nurse.tab.shifts': '\u0B36\u0B3F\u0B2B\u0B4D\u0B1F',

      'nurse.tab.performance': '\u0B2A\u0B4D\u0B30\u0B26\u0B30\u0B4D\u0B36\u0B28',

      'nurse.stat.overdue': '\u0B05\u0B24\u0B4D\u0B5F\u0B27\u0B3F\u0B15',

      'nurse.stat.activePatients': '\u0B38\u0B15\u0B4D\u0B30\u0B3F\u0B5F \u0B30\u0B4B\u0B17\u0B40',

      'nurse.stat.pendingTasks': '\u0B05\u0B2E\u0B40\u0B2E\u0B3E\u0B02\u0B38\u0B3F\u0B24 \u0B1F\u0B3E\u0B38\u0B4D\u0B15',

      'nurse.tasks.heading': '\u0B38\u0B15\u0B4D\u0B30\u0B3F\u0B5F \u0B1F\u0B3E\u0B38\u0B4D\u0B15',

      'nurse.tasks.none': '\u0B1F\u0B3E\u0B38\u0B4D\u0B15 \u0B28\u0B3E\u0B39\u0B3F\u0B01',

      'nurse.tasks.urgent': '\u0B1C\u0B30\u0B41\u0B30\u0B40',

      'nurse.patients.heading': '\u0B38\u0B15\u0B4D\u0B30\u0B3F\u0B5F \u0B30\u0B4B\u0B17\u0B40 \u0B28\u0B4D\u0B5F\u0B38\u0B4D\u0B24',

      'nurse.patients.none': '\u0B30\u0B4B\u0B17\u0B40 \u0B28\u0B4D\u0B5F\u0B38\u0B4D\u0B24 \u0B28\u0B3E\u0B39\u0B3F\u0B01\u0964',

      'nurse.shifts.heading': '\u0B06\u0B17\u0B3E\u0B2E\u0B40 \u0B36\u0B3F\u0B2B\u0B4D\u0B1F',

      'nurse.shifts.none': '\u0B36\u0B3F\u0B2B\u0B4D\u0B1F \u0B28\u0B3E\u0B39\u0B3F\u0B01\u0964',

      'nurse.perf.heading': '\u0B28\u0B35\u0B40\u0B28 \u0B2A\u0B4D\u0B30\u0B26\u0B30\u0B4D\u0B36\u0B28 \u0B38\u0B2E\u0B40\u0B15\u0B4D\u0B37\u0B3E',

      'nurse.perf.none': '\u0B38\u0B2E\u0B40\u0B15\u0B4D\u0B37\u0B3E \u0B28\u0B3E\u0B39\u0B3F\u0B01\u0964',

      'nurse.perf.period': '\u0B38\u0B2E\u0B5F\u0B15\u0B3E\u0B33',

      'nurse.perf.overall': '\u0B38\u0B2E\u0B17\u0B4D\u0B30 \u0B30\u0B47\u0B1F\u0B3F\u0B02\u0B17',

      'nurse.perf.patientCare': '\u0B30\u0B4B\u0B17\u0B40 \u0B38\u0B47\u0B2C\u0B3E',

      'nurse.perf.satisfaction': '\u0B30\u0B4B\u0B17\u0B40 \u0B38\u0B28\u0B4D\u0B24\u0B41\u0B37\u0B4D\u0B1F\u0B3F',

      'nurse.perf.tasksCompleted': '\u0B38\u0B2E\u0B4D\u0B2A\u0B28\u0B4D\u0B28 \u0B1F\u0B3E\u0B38\u0B4D\u0B15',

      'nurse.perf.onTime': '\u0B38\u0B2E\u0B5F\u0B2E\u0B24\u0B47 %',

      'nurse.profile.regNum': '\u0B28\u0B3F\u0B2C\u0B28\u0B4D\u0B27\u0B28 \u0B28\u0B02\u0B2C\u0B30',

      'nurse.profile.council': '\u0B28\u0B30\u0B4D\u0B38\u0B3F\u0B02 \u0B15\u0B3E\u0B09\u0B28\u0B4D\u0B38\u0B3F\u0B32',

      'nurse.profile.licVerified': '\u0B32\u0B3E\u0B07\u0B38\u0B47\u0B28\u0B4D\u0B38 \u0B38\u0B24\u0B4D\u0B5F\u0B3E\u0B2A\u0B3F\u0B24',

      'nurse.profile.profileVerified': '\u0B2A\u0B4D\u0B30\u0B4B\u0B2B\u0B3E\u0B07\u0B32 \u0B38\u0B24\u0B4D\u0B5F\u0B3E\u0B2A\u0B3F\u0B24',

      'nurse.profile.authority': '\u0B32\u0B3E\u0B07\u0B38\u0B47\u0B28\u0B4D\u0B38 \u0B2A\u0B4D\u0B30\u0B3E\u0B27\u0B3F\u0B15\u0B3E\u0B30',

      'nurse.profile.licenseFrom': '\u0B32\u0B3E\u0B07\u0B38\u0B47\u0B28\u0B4D\u0B38 \u0B2A\u0B4D\u0B30\u0B3E\u0B30\u0B2E\u0B4D\u0B2D \u0B24\u0B3E\u0B30\u0B3F\u0B16',

      'nurse.profile.licenseUntil': '\u0B32\u0B3E\u0B07\u0B38\u0B47\u0B28\u0B4D\u0B38 \u0B36\u0B47\u0B37 \u0B24\u0B3E\u0B30\u0B3F\u0B16',

      'nurse.profile.maxHours': '\u0B05\u0B27\u0B3F\u0B15\u0B24\u0B2E \u0B18\u0B23\u0B4D\u0B1F\u0B3E/\u0B38\u0B2A\u0B4D\u0B24\u0B3E\u0B39',

      'nurse.profile.experience': '\u0B05\u0B2D\u0B3F\u0B1C\u0B4D\u0B1E\u0B24\u0B3E',

      'nurse.profile.telehealth': '\u0B1F\u0B47\u0B32\u0B3F\u0B39\u0B47\u0B32\u0B4D\u0B25',

      'nurse.profile.homeVisits': '\u0B18\u0B30 \u0B2A\u0B30\u0B3F\u0B26\u0B30\u0B4D\u0B36\u0B28',

      // \u2500\u2500 Medical Records \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500

      'records.title': '\u0B1A\u0B3F\u0B15\u0B3F\u0B24\u0B4D\u0B38\u0B3E \u0B30\u0B47\u0B15\u0B30\u0B4D\u0B21',

      'records.col.num': '#',

      'records.col.date': '\u0B24\u0B3E\u0B30\u0B3F\u0B16',

      'records.col.patient': '\u0B30\u0B4B\u0B17\u0B40',

      'records.col.doctor': '\u0B21\u0B3E\u0B15\u0B4D\u0B24\u0B30',

      'records.col.title': '\u0B36\u0B40\u0B30\u0B4D\u0B37\u0B15',

      'records.col.type': '\u0B2A\u0B4D\u0B30\u0B15\u0B3E\u0B30',

      'records.col.diagnosis': '\u0B30\u0B4B\u0B17 \u0B28\u0B3F\u0B30\u0B4D\u0B23\u0B5F',

      'records.col.notes': '\u0B1F\u0B3F\u0B2A\u0B4D\u0B2A\u0B23\u0B40',

      'records.col.voice': '\u0B15\u0B23\u0B4D\u0B20\u0B38\u0B4D\u0B35\u0B30',

      'records.col.vitals': '\u0B2D\u0B3E\u0B07\u0B1F\u0B3E\u0B32\u0B38',

      'records.col.labs': '\u0B32\u0B4D\u0B5F\u0B3E\u0B2C',

      'records.col.rx': 'Rx',

      'records.col.ai': 'AI',

      'records.col.meds': '\u0B14\u0B37\u0B27',

      'records.filter.patient': '\u0B30\u0B4B\u0B17\u0B40 \u0B2D\u0B3F\u0B24\u0B4D\u0B24\u0B3F\u0B30\u0B47 \u0B2B\u0B3F\u0B32\u0B4D\u0B1F\u0B30',

      'records.filter.patientName': '\u0B30\u0B4B\u0B17\u0B40 \u0B28\u0B3E\u0B2E',

      'records.noRecords': '\u0B15\u0B4C\u0B23\u0B38\u0B3F \u0B30\u0B47\u0B15\u0B30\u0B4D\u0B21 \u0B2E\u0B3F\u0B33\u0B3F\u0B32\u0B3E \u0B28\u0B3E\u0B39\u0B3F\u0B01\u0964',

      // \u2500\u2500 Appointments \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500

      'appt.title': '\u0B28\u0B3F\u0B5F\u0B41\u0B15\u0B4D\u0B24\u0B3F',

      'appt.tab.list': '\u0B2E\u0B4B \u0B28\u0B3F\u0B5F\u0B41\u0B15\u0B4D\u0B24\u0B3F',

      'appt.tab.book': '\u0B28\u0B3F\u0B5F\u0B41\u0B15\u0B4D\u0B24\u0B3F \u0B2C\u0B41\u0B15',

      'appt.tab.calendar': '\u0B15\u0B4D\u0B5F\u0B3E\u0B32\u0B47\u0B23\u0B4D\u0B21\u0B30 \u0B26\u0B43\u0B36\u0B4D\u0B5F',

      'appt.book.provider': '\u0B38\u0B47\u0B2C\u0B3E\u0B26\u0B3E\u0B24\u0B3E \u0B1A\u0B5F\u0B28 \u0B15\u0B30\u0B28\u0B4D\u0B24\u0B41',

      'appt.book.date': '\u0B24\u0B3E\u0B30\u0B3F\u0B16 \u0B1A\u0B5F\u0B28 \u0B15\u0B30\u0B28\u0B4D\u0B24\u0B41',

      'appt.book.type': '\u0B28\u0B3F\u0B5F\u0B41\u0B15\u0B4D\u0B24\u0B3F \u0B2A\u0B4D\u0B30\u0B15\u0B3E\u0B30',

      'appt.book.reason': '\u0B15\u0B3E\u0B30\u0B23',

      'appt.book.submit': '\u0B28\u0B3F\u0B5F\u0B41\u0B15\u0B4D\u0B24\u0B3F \u0B2C\u0B41\u0B15 \u0B15\u0B30\u0B28\u0B4D\u0B24\u0B41',

      'appt.col.date': '\u0B24\u0B3E\u0B30\u0B3F\u0B16',

      'appt.col.provider': '\u0B38\u0B47\u0B2C\u0B3E\u0B26\u0B3E\u0B24\u0B3E',

      'appt.col.type': '\u0B2A\u0B4D\u0B30\u0B15\u0B3E\u0B30',

      'appt.col.reason': '\u0B15\u0B3E\u0B30\u0B23',

      'appt.col.status': '\u0B38\u0B4D\u0B25\u0B3F\u0B24\u0B3F',

      'appt.col.actions': '\u0B15\u0B4D\u0B30\u0B3F\u0B5F\u0B3E',

      'appt.noAppts': '\u0B15\u0B4C\u0B23\u0B38\u0B3F \u0B28\u0B3F\u0B5F\u0B41\u0B15\u0B4D\u0B24\u0B3F \u0B2E\u0B3F\u0B33\u0B3F\u0B32\u0B3E \u0B28\u0B3E\u0B39\u0B3F\u0B01\u0964',
      'appt.mySchedule': '\u0B2E\u0B4B \u0B36\u0B47\u0B21\u0B4D\u0B5F\u0B41\u0B32',
      'appt.bookBtn': '+ \u0B28\u0B3F\u0B5F\u0B41\u0B15\u0B4D\u0B24\u0B3F \u0B2C\u0B41\u0B15 \u0B15\u0B30\u0B28\u0B4D\u0B24\u0B41',
      'appt.cal.month': '\u0B2E\u0B3E\u0B38',
      'appt.cal.day': '\u0B26\u0B3F\u0B28',
      'appt.cal.appointments': '\u0B28\u0B3F\u0B5F\u0B41\u0B15\u0B4D\u0B24\u0B3F',
      'appt.cal.duty': '\u0B21\u0B4D\u0B5F\u0B41\u0B1F\u0B3F',
      'appt.col.patient': '\u0B30\u0B4B\u0B17\u0B40',
      'appt.col.consent': '\u0B38\u0B2E\u0B4D\u0B2E\u0B24\u0B3F',
      'appt.col.visit': '\u0B2A\u0B30\u0B3F\u0B26\u0B30\u0B4D\u0B36\u0B28',
      'appt.head.scheduled': '\u0B28\u0B3F\u0B5F\u0B41\u0B15\u0B4D\u0B24 \u0B28\u0B3F\u0B5F\u0B41\u0B15\u0B4D\u0B24\u0B3F',
      'appt.head.all': '\u0B38\u0B2E\u0B38\u0B4D\u0B24 \u0B28\u0B3F\u0B5F\u0B41\u0B15\u0B4D\u0B24\u0B3F',
      'appt.head.served': '\u0B2A\u0B42\u0B30\u0B4D\u0B2C \u0B28\u0B3F\u0B5F\u0B41\u0B15\u0B4D\u0B24\u0B3F',
      'appt.head.cancelled': '\u0B2C\u0B3E\u0B24\u0B3F\u0B32 \u0B28\u0B3F\u0B5F\u0B41\u0B15\u0B4D\u0B24\u0B3F',
      'appt.head.upcoming': '\u0B06\u0B38\u0B28\u0B4D\u0B24\u0B3E \u0B28\u0B3F\u0B5F\u0B41\u0B15\u0B4D\u0B24\u0B3F',
      'appt.noApptDay': '\u0B06\u0B1C\u0B3F \u0B15\u0B4C\u0B23\u0B38\u0B3F \u0B28\u0B3F\u0B5F\u0B41\u0B15\u0B4D\u0B24\u0B3F \u0B28\u0B3E\u0B39\u0B3F\u0B01\u0964',
      'appt.noApptFilter': '\u0B15\u0B4C\u0B23\u0B38\u0B3F \u0B28\u0B3F\u0B5F\u0B41\u0B15\u0B4D\u0B24\u0B3F \u0B2E\u0B3F\u0B33\u0B3F\u0B32\u0B3E \u0B28\u0B3E\u0B39\u0B3F\u0B01\u0964',
      'appt.aiSuggestions': 'AI \u0B2A\u0B30\u0B3E\u0B2E\u0B30\u0B4D\u0B36',

      // \u2500\u2500 GeoAdmin \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500

      'geoAdmin.title': 'GEOMEDICO \u0B0F\u0B21\u0B3F\u0B2E\u0B3F\u0B28',

      'geoAdmin.subtitle': '\u0B38\u0B2E\u0B4D\u0B2A\u0B42\u0B30\u0B4D\u0B23 \u0B38\u0B3F\u0B38\u0B4D\u0B1F\u0B2E \u0B2A\u0B30\u0B3F\u0B1A\u0B3E\u0B33\u0B28\u0B3E \u0B21\u0B3E\u0B36\u0B2C\u0B4B\u0B30\u0B4D\u0B21',

      'geoAdmin.tab.overview': '\u0B38\u0B3E\u0B30\u0B3E\u0B02\u0B36',

      'geoAdmin.tab.hospitals': '\u0B39\u0B38\u0B4D\u0B2A\u0B3F\u0B1F\u0B3E\u0B32',

      'geoAdmin.tab.doctors': '\u0B21\u0B3E\u0B15\u0B4D\u0B24\u0B30',

      'geoAdmin.tab.demos': '\u0B21\u0B47\u0B2E\u0B4B \u0B05\u0B28\u0B41\u0B30\u0B4B\u0B27',

      'geoAdmin.stat.hospitals': '\u0B2E\u0B4B\u0B1F \u0B39\u0B38\u0B4D\u0B2A\u0B3F\u0B1F\u0B3E\u0B32',

      'geoAdmin.stat.doctors': '\u0B2E\u0B4B\u0B1F \u0B21\u0B3E\u0B15\u0B4D\u0B24\u0B30',

      'geoAdmin.stat.patients': '\u0B2E\u0B4B\u0B1F \u0B30\u0B4B\u0B17\u0B40',

      'geoAdmin.stat.totalAppt': '\u0B2E\u0B4B\u0B1F \u0B28\u0B3F\u0B5F\u0B41\u0B15\u0B4D\u0B24\u0B3F',

      'geoAdmin.stat.apptServed': '\u0B38\u0B47\u0B2C\u0B3E \u0B39\u0B4B\u0B07\u0B1B\u0B3F \u0B28\u0B3F\u0B5F\u0B41\u0B15\u0B4D\u0B24\u0B3F',

      'geoAdmin.stat.demoReqs': '\u0B21\u0B47\u0B2E\u0B4B \u0B05\u0B28\u0B41\u0B30\u0B4B\u0B27',

      'geoAdmin.overview.summary': '\u0B2A\u0B4D\u0B32\u0B3E\u0B1F\u0B2B\u0B30\u0B4D\u0B2E \u0B38\u0B3E\u0B30\u0B3E\u0B02\u0B36',

      'geoAdmin.overview.geoTitle': 'GEOMEDICO \u0B2A\u0B4D\u0B32\u0B3E\u0B1F\u0B2B\u0B30\u0B4D\u0B2E',

      'geoAdmin.overview.desc': '\u0B0F\u0B15 \u0B2C\u0B4D\u0B5F\u0B3E\u0B2A\u0B15 \u0B2E\u0B3E\u0B07\u0B15\u0B4D\u0B30\u0B4B \u0B38\u0B47\u0B2C\u0B3E \u0B06\u0B27\u0B3E\u0B30\u0B3F\u0B24 \u0B38\u0B4D\u0B35\u0B3E\u0B38\u0B4D\u0B25\u0B4D\u0B5F \u0B2A\u0B4D\u0B32\u0B3E\u0B1F\u0B2B\u0B30\u0B4D\u0B2E',

      'geoAdmin.overview.capabilities': '\u0B38\u0B4D\u0B35\u0B3E\u0B38\u0B4D\u0B25\u0B4D\u0B5F \u0B38\u0B47\u0B2C\u0B3E, \u0B30\u0B4B\u0B17\u0B40 \u0B2A\u0B30\u0B3F\u0B1A\u0B3E\u0B33\u0B28\u0B3E, FHIR, HL7, \u0B13 \u0B06\u0B30\u0B4B \u0B2C\u0B39\u0B41\u0964',

      'geoAdmin.hospital.col.id': 'ID',

      'geoAdmin.hospital.col.name': '\u0B28\u0B3E\u0B2E',

      'geoAdmin.hospital.col.email': '\u0B07\u0B2E\u0B47\u0B32',

      'geoAdmin.hospital.col.city': '\u0B38\u0B39\u0B30',

      'geoAdmin.hospital.col.state': '\u0B30\u0B3E\u0B1C\u0B4D\u0B5F',

      'geoAdmin.hospital.col.beds': '\u0B36\u0B5F\u0B4D\u0B5F\u0B3E',

      'geoAdmin.hospital.col.type': '\u0B2A\u0B4D\u0B30\u0B15\u0B3E\u0B30',

      'geoAdmin.hospital.col.status': '\u0B38\u0B4D\u0B25\u0B3F\u0B24\u0B3F',

      'geoAdmin.hospital.none': '\u0B15\u0B4C\u0B23\u0B38\u0B3F \u0B39\u0B38\u0B4D\u0B2A\u0B3F\u0B1F\u0B3E\u0B32 \u0B28\u0B3F\u0B2C\u0B28\u0B4D\u0B27\u0B3F\u0B24 \u0B28\u0B3E\u0B39\u0B3F\u0B01\u0964',

      'geoAdmin.doctor.col.name': '\u0B28\u0B3E\u0B2E',

      'geoAdmin.doctor.col.email': '\u0B07\u0B2E\u0B47\u0B32',

      'geoAdmin.doctor.col.specialization': '\u0B2C\u0B3F\u0B36\u0B47\u0B37\u0B1C\u0B4D\u0B1E\u0B24\u0B3E',

      'geoAdmin.doctor.col.hospital': '\u0B39\u0B38\u0B4D\u0B2A\u0B3F\u0B1F\u0B3E\u0B32',

      'geoAdmin.doctor.col.status': '\u0B38\u0B4D\u0B25\u0B3F\u0B24\u0B3F',

      'geoAdmin.doctor.none': '\u0B15\u0B4C\u0B23\u0B38\u0B3F \u0B21\u0B3E\u0B15\u0B4D\u0B24\u0B30 \u0B28\u0B3F\u0B2C\u0B28\u0B4D\u0B27\u0B3F\u0B24 \u0B28\u0B3E\u0B39\u0B3F\u0B01\u0964',

      'geoAdmin.demo.col.name': '\u0B28\u0B3E\u0B2E',

      'geoAdmin.demo.col.email': '\u0B07\u0B2E\u0B47\u0B32',

      'geoAdmin.demo.col.org': '\u0B38\u0B19\u0B4D\u0B17\u0B20\u0B28',

      'geoAdmin.demo.col.role': '\u0B2D\u0B42\u0B2E\u0B3F\u0B15\u0B3E',

      'geoAdmin.demo.col.status': '\u0B38\u0B4D\u0B25\u0B3F\u0B24\u0B3F',

      'geoAdmin.demo.col.date': '\u0B24\u0B3E\u0B30\u0B3F\u0B16',

      'geoAdmin.demo.none': '\u0B15\u0B4C\u0B23\u0B38\u0B3F \u0B21\u0B47\u0B2E\u0B4B \u0B05\u0B28\u0B41\u0B30\u0B4B\u0B27 \u0B28\u0B3E\u0B39\u0B3F\u0B01\u0964',

      'geoAdmin.edit.newPassword': '\u0B28\u0B42\u0B06 \u0B2A\u0B3E\u0B38\u0B71\u0B30\u0B4D\u0B21',

      'geoAdmin.edit.reset': '\u0B30\u0B3F\u0B38\u0B47\u0B1F',

      'geoAdmin.edit.pwdMin8': '\u0B2A\u0B3E\u0B38\u0B71\u0B30\u0B4D\u0B21 8 \u0B05\u0B15\u0B4D\u0B37\u0B30 \u0B30\u0B39\u0B3F\u0B2C',

      // \u2500\u2500 Hospital Admin \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500

      'hospitalAdmin.title': '\u0B39\u0B38\u0B4D\u0B2A\u0B3F\u0B1F\u0B3E\u0B32 \u0B2A\u0B4D\u0B30\u0B36\u0B3E\u0B38\u0B28',

      'hospitalAdmin.tab.overview': '\u0B38\u0B3E\u0B30\u0B3E\u0B02\u0B36',

      'hospitalAdmin.tab.departments': '\u0B2C\u0B3F\u0B2D\u0B3E\u0B17',

      'hospitalAdmin.tab.staff': '\u0B15\u0B30\u0B4D\u0B2E\u0B40',

      'hospitalAdmin.tab.beds': '\u0B36\u0B5F\u0B4D\u0B5F\u0B3E \u0B2A\u0B30\u0B3F\u0B1A\u0B3E\u0B33\u0B28\u0B3E',

      'hospitalAdmin.tab.appointments': '\u0B28\u0B3F\u0B5F\u0B41\u0B15\u0B4D\u0B24\u0B3F',

      'hospitalAdmin.tab.billing': '\u0B2C\u0B3F\u0B32\u0B3F\u0B19',

      'hospitalAdmin.stat.departments': '\u0B2E\u0B4B\u0B1F \u0B2C\u0B3F\u0B2D\u0B3E\u0B17',

      'hospitalAdmin.stat.staff': '\u0B2E\u0B4B\u0B1F \u0B15\u0B30\u0B4D\u0B2E\u0B40',

      'hospitalAdmin.stat.appointments': '\u0B06\u0B1C\u0B3F\u0B30 \u0B28\u0B3F\u0B5F\u0B41\u0B15\u0B4D\u0B24\u0B3F',

      'hospitalAdmin.subtitle': '\u0B39\u0B38\u0B4D\u0B2A\u0B3F\u0B1F\u0B3E\u0B32 \u0B35\u0B3F\u0B2D\u0B3E\u0B17 \u0B2A\u0B4D\u0B30\u0B2C\u0B28\u0B4D\u0B27\u0B28\u0964',
      'hospitalAdmin.linkedDepts': '\u0B38\u0B02\u0B5F\u0B41\u0B15\u0B4D\u0B24 \u0B35\u0B3F\u0B2D\u0B3E\u0B17',
      'hospitalAdmin.noLinked': '\u0B15\u0B4C\u0B23\u0B38\u0B3F \u0B35\u0B3F\u0B2D\u0B3E\u0B17 \u0B28\u0B3E\u0B39\u0B3F\u0B01\u0964',
      'hospitalAdmin.assignStaff': '\u0B21\u0B3E\u0B15\u0B4D\u0B24\u0B30/\u0B28\u0B30\u0B4D\u0B38 \u0B35\u0B3F\u0B2D\u0B3E\u0B17 \u0B28\u0B3F\u0B5F\u0B41\u0B15\u0B4D\u0B24\u0B3F',
      'hospitalAdmin.col.name': '\u0B28\u0B3E\u0B2E',
      'hospitalAdmin.col.type': '\u0B2A\u0B4D\u0B30\u0B15\u0B3E\u0B30',
      'hospitalAdmin.col.email': '\u0B07\u0B2E\u0B47\u0B32',
      'hospitalAdmin.col.phone': '\u0B2B\u0B4B\u0B28',
      'hospitalAdmin.col.dept': '\u0B35\u0B3F\u0B2D\u0B3E\u0B17',
      'hospitalAdmin.col.schedule': '\u0B38\u0B2E\u0B5F \u0B38\u0B42\u0B1A\u0B40',
      'hospitalAdmin.noStaff': '\u0B15\u0B4C\u0B23\u0B38\u0B3F \u0B21\u0B3E\u0B15\u0B4D\u0B24\u0B30 \u0B2C\u0B3E \u0B28\u0B30\u0B4D\u0B38 \u0B28\u0B3E\u0B39\u0B3F\u0B01\u0964',
      'hospitalAdmin.unassigned': '\u0B05\u0B28\u0B3F\u0B5F\u0B41\u0B15\u0B4D\u0B24',
      'hospitalAdmin.chip.doctor': '\u0B21\u0B3E\u0B15\u0B4D\u0B24\u0B30',
      'hospitalAdmin.chip.nurse': '\u0B28\u0B30\u0B4D\u0B38',
      'hospitalAdmin.linkExisting': '\u0B2A\u0B41\u0B30\u0B23 \u0B35\u0B3F\u0B2D\u0B3E\u0B17 \u0B32\u0B3F\u0B19\u0B4D\u0B15',
      'hospitalAdmin.linkBtn': '\u0B32\u0B3F\u0B19\u0B4D\u0B15',
      'hospitalAdmin.createDept': '\u0B35\u0B3F\u0B2D\u0B3E\u0B17 \u0B24\u0B3F\u0B06\u0B30\u0B3F \u0B32\u0B3F\u0B19\u0B4D\u0B15',
      'hospitalAdmin.deptCreds': '\u0B35\u0B3F\u0B2D\u0B3E\u0B17 \u0B2A\u0B4D\u0B30\u0B2E\u0B3E\u0B23\u0B2A\u0B24\u0B4D\u0B30',
      'hospitalAdmin.createPortalUser': '\u0B2A\u0B4B\u0B30\u0B4D\u0B1F\u0B3E\u0B32 \u0B09\u0B2A\u0B2D\u0B4B\u0B15\u0B4D\u0B24\u0B3E',
      'hospitalAdmin.dialog.schedule': '\u0B15\u0B3E\u0B30\u0B4D\u0B5F \u0B38\u0B2E\u0B5F \u0B38\u0B42\u0B1A\u0B40',
      'hospitalAdmin.dialog.saveSchedule': '\u0B38\u0B2E\u0B5F \u0B38\u0B42\u0B1A\u0B40 \u0B38\u0B1E\u0B4D\u0B1A\u0B5F',
      'hospitalAdmin.dialog.configureBeds': '\u0B2C\u0B3F\u0B1B\u0B3E\u0B28\u0B3E \u0B15\u0B28\u0B4D\u0B2B\u0B3F\u0B17\u0B30',
      'hospitalAdmin.dialog.addBedType': '+ \u0B2C\u0B3F\u0B1B\u0B3E\u0B28\u0B3E \u0B2A\u0B4D\u0B30\u0B15\u0B3E\u0B30 \u0B2F\u0B4B\u0B17 \u0B15\u0B30\u0B28\u0B4D\u0B24\u0B41',
      'hospitalAdmin.dialog.saveBeds': '\u0B2C\u0B3F\u0B1B\u0B3E\u0B28\u0B3E \u0B38\u0B1E\u0B4D\u0B1A\u0B5F',
    },

  },


  ml: {

    translation: {

      'common.loading': 'ലോഡ് ചെയ്യുന്നു...',
      'nav.home': 'വീട്',
      'common.close': 'അടയ്ക്കുക',
      'nav.departmentAccess': 'വകുപ്പ് പ്രവേശനം',
      'nav.dashboard': 'ഡാഷ്ബോർഡ്',
      'nav.providers': 'ദാതാക്കൾ',
      'nav.appointments': 'നിയമനങ്ങൾ',
      'nav.records': 'റെക്കോർഡുകൾ',
      'nav.profile': 'പ്രൊഫൈൽ',
      'nav.consents': 'സമ്മതം',
      'nav.billing': 'ബില്ലിംഗ്',
      'nav.admin': 'അഡ്മിൻ',
      'nav.hospitalAdmin': 'ആശുപത്രി അഡ്മിൻ',
      'nav.login': 'ലോഗിൻ',
      'nav.register': 'രജിസ്റ്റർ ചെയ്യുക',
      'nav.logout': 'പുറത്തുകടക്കുക',
      'nav.language': 'ഭാഷ',
      'auth.login.title': 'ജിയോയിലേക്ക് സൈൻ ഇൻ ചെയ്യുക',
      'auth.login.email': 'ഇമെയിൽ വിലാസം',
      'auth.login.password': 'രഹസ്യവാക്ക്',
      'auth.login.submit': 'സൈൻ ഇൻ',
      'auth.login.selectedPersona': 'നിങ്ങൾ തിരഞ്ഞെടുത്തത്: {{persona}} പോർട്ടൽ',
      'auth.register.title': 'അക്കൗണ്ട് സൃഷ്ടിക്കുക',
      'auth.register.hospitalName': 'ആശുപത്രിയുടെ പേര്',
      'auth.register.firstName': 'പേരിന്റെ ആദ്യഭാഗം',
      'auth.register.lastName': 'പേരിന്റെ അവസാന ഭാഗം',
      'auth.register.email': 'ഇമെയിൽ വിലാസം',
      'auth.register.password': 'രഹസ്യവാക്ക്',
      'auth.register.phone': 'ഫോൺ',
      'auth.register.role': 'പങ്ക്',
      'auth.register.address': 'വിലാസം',
      'auth.register.registrationNumber': 'രജിസ്ട്രേഷൻ നമ്പർ',
      'auth.register.yearsOfService': 'സേവനത്തിൻ്റെ വർഷങ്ങൾ',
      'auth.register.services': 'സേവന ലൈനുകൾ / വകുപ്പുകൾ',
      'auth.register.servicesHelper': 'ബാധകമായ എല്ലാം തിരഞ്ഞെടുക്കുക',
      'auth.register.submit': 'സൈൻ അപ്പ് ചെയ്യുക',
      'auth.register.loginCta': 'ഇതിനകം ഒരു അക്കൗണ്ട് ഉണ്ടോ? സൈൻ ഇൻ',
      'roles.patient': 'രോഗി',
      'roles.doctor': 'ഡോക്ടർ',
      'roles.nurse': 'നഴ്സ്',
      'roles.hospital': 'ആശുപത്രി',
      'roles.staff': 'സ്റ്റാഫ്',
      'roles.admin': 'അഡ്മിൻ',
      'roles.pharmacy': 'ഫാർമസി',
      'landing.badge': 'ഹെൽത്ത് കെയർ ഇക്കോസിസ്റ്റം',
      'landing.title': 'ജിയോ-മെഡിക്കോ ഹെൽത്ത് കെയർ ഇആർപി',
      'landing.subtitle': 'AI- പവർഡ് ഡയഗ്നോസിസ്, മൾട്ടി-റോൾ ഡാഷ്‌ബോർഡുകൾ, എല്ലാ ഹെൽത്ത് കെയർ പ്രൊവൈഡർമാരുമുടനീളമുള്ള തടസ്സങ്ങളില്ലാത്ത സംയോജനം എന്നിവയുള്ള സമഗ്രമായ ഹെൽത്ത് കെയർ മാനേജ്‌മെൻ്റ് പ്ലാറ്റ്‌ഫോം.',
      'landing.cta.primary': 'ഡാഷ്‌ബോർഡിലേക്ക് പോകുക',
      'landing.cta.primary.anon': 'തുടരാൻ ലോഗിൻ ചെയ്യുക',
      'landing.cta.register': 'പുതിയ ഉപയോക്താവ്? രജിസ്റ്റർ ചെയ്യുക',
      'landing.cta.department': 'വകുപ്പ് പ്രവേശനം',
      'landing.sections.user.title': 'ഉപയോക്തൃ മാനേജ്മെൻ്റ്',
      'landing.sections.user.subtitle': 'രോഗികൾ, ഡോക്ടർമാർ, നഴ്സുമാർ',
      'landing.sections.user.desc': 'സുരക്ഷിതമായ ആക്‌സസും റോൾ-അവബോധമുള്ള വർക്ക്ഫ്ലോകളും ഉള്ള രോഗികൾ, ഡോക്ടർമാർ, നഴ്‌സുമാർ, സ്റ്റാഫ് എന്നിവരെ ഓൺബോർഡ് ചെയ്യുകയും നിയന്ത്രിക്കുകയും ചെയ്യുക.',
      'landing.sections.hospital.title': 'ആശുപത്രി മാനേജ്മെൻ്റ്',
      'landing.sections.hospital.subtitle': 'ആശുപത്രികളും വകുപ്പുകളും',
      'landing.sections.hospital.desc': 'ആശുപത്രികൾ, വകുപ്പുകൾ, റോസ്റ്ററുകൾ എന്നിവ കൈകാര്യം ചെയ്യുക. അഡ്മിൻമാർ ഒരിടത്ത് എല്ലാ ഓൺബോർഡ് ലൊക്കേഷനുകളും മേൽനോട്ടം വഹിക്കുന്നു.',
      'landing.sections.pharmacy.title': 'ഫാർമസി മാനേജ്മെൻ്റ്',
      'landing.sections.pharmacy.subtitle': 'ഇൻവെൻ്ററി, പർച്ചേസ്, ഓർഡറുകൾ, ഷിപ്പ്മെൻ്റ്',
      'landing.sections.pharmacy.desc': 'ഇൻവെൻ്ററി ട്രാക്ക് ചെയ്യുക, വാങ്ങൽ ഓർഡറുകൾ കൈകാര്യം ചെയ്യുക, ഓഡിറ്റ് ട്രയലുകൾ ഉപയോഗിച്ച് പൂർത്തീകരണവും കയറ്റുമതിയും നിയന്ത്രിക്കുക.',
      'landing.sections.lab.title': 'ലാബ് മാനേജ്മെൻ്റ്',
      'landing.sections.lab.subtitle': 'പരിശോധനകൾ, സാമ്പിളുകൾ, റിപ്പോർട്ടുകൾ',
      'landing.sections.lab.desc': 'ടെസ്റ്റ് ഓർഡറിംഗ്, സാമ്പിൾ ട്രാക്കിംഗ്, റിപ്പോർട്ട് ഡെലിവറി എന്നിവ ഉൾപ്പെടെയുള്ള ലബോറട്ടറി വർക്ക്ഫ്ലോകൾക്കുള്ള പ്ലെയ്‌സ്‌ഹോൾഡർ.',
      'landing.sections.homeCare.title': 'ഹോം ബേസ്ഡ് കെയർ മാനേജ്മെൻ്റ്',
      'landing.sections.homeCare.subtitle': 'സന്ദർശനങ്ങൾ, പരിചരണ പദ്ധതികൾ, നിരീക്ഷണം',
      'landing.sections.homeCare.desc': 'ഹോം സന്ദർശനങ്ങൾ, കെയർ പ്ലാനുകൾ, റിമോട്ട് പേഷ്യൻ്റ് മോണിറ്ററിംഗ് എന്നിവ ഉൾപ്പെടെയുള്ള ഹോം കെയർ ഓപ്പറേഷനുകൾക്കുള്ള പ്ലെയ്‌സ്‌ഹോൾഡർ.',
      'landing.sections.virtualCare.title': 'വെർച്വൽ കെയർ മാനേജ്മെൻ്റ്',
      'landing.sections.virtualCare.subtitle': 'ടെലികൺസൾട്ടേഷൻ, ട്രയേജ്, ഫോളോ-അപ്പ്',
      'landing.sections.virtualCare.desc': 'വെർച്വൽ കൺസൾട്ടേഷനുകൾ, റിമോട്ട് ട്രയേജ്, ഡിജിറ്റൽ ഫോളോ-അപ്പ് വർക്ക്ഫ്ലോകൾ എന്നിവയ്ക്കുള്ള പ്ലെയ്‌സ്‌ഹോൾഡർ.',
      'landing.sections.insurance.title': 'ഇൻഷുറൻസ് മാനേജ്മെൻ്റ്',
      'landing.sections.insurance.subtitle': 'ക്ലെയിമുകൾ, പ്രീ-ഓതറൈസേഷൻ, സെറ്റിൽമെൻ്റ്',
      'landing.sections.insurance.desc': 'ക്ലെയിമുകൾ, പ്രീ-ഓതറൈസേഷൻ, സെറ്റിൽമെൻ്റ് ട്രാക്കിംഗ് എന്നിവ ഉൾപ്പെടെയുള്ള പേയർ വർക്ക്ഫ്ലോകൾക്കുള്ള പ്ലെയ്‌സ്‌ഹോൾഡർ.',
      'landing.sections.ambulance.title': 'സ്മാർട്ട് ആംബുലൻസ് മാനേജ്മെൻ്റ്',
      'landing.sections.ambulance.subtitle': 'ഡിസ്പാച്ച്, ട്രാക്കിംഗ്, ഹാൻഡ്ഓഫ്',
      'landing.sections.ambulance.desc': 'ആംബുലൻസ് അയയ്‌ക്കുന്നതിനും എമർജൻസി ഹാൻഡ്ഓഫ് കോർഡിനേഷനോടുകൂടിയ തത്സമയ ട്രാക്കിംഗിനുമുള്ള പ്ലെയ്‌സ്‌ഹോൾഡർ.',
      'landing.sections.urgentCare.title': 'അടിയന്തിര പരിചരണ മാനേജ്മെൻ്റ്',
      'landing.sections.urgentCare.subtitle': 'ഫാസ്റ്റ് ട്രയേജ്, ക്യൂ, സ്റ്റബിലൈസേഷൻ',
      'landing.sections.urgentCare.desc': 'അടിയന്തിര പരിചരണം, ക്യൂ കൈകാര്യം ചെയ്യൽ, ദ്രുത സ്ഥിരതയുള്ള വർക്ക്ഫ്ലോകൾ എന്നിവയ്ക്കുള്ള പ്ലെയ്‌സ്‌ഹോൾഡർ.',
      'landing.sections.rehab.title': 'ലോജിസ്റ്റിക്സ് / റീഹാബിലിറ്റേഷൻ സെൻ്റർ മാനേജ്മെൻ്റ്',
      'landing.sections.rehab.subtitle': 'ഗതാഗതം, തെറാപ്പി, വീണ്ടെടുക്കൽ',
      'landing.sections.rehab.desc': 'രോഗികളുടെ ഗതാഗത ലോജിസ്റ്റിക്‌സ്, പുനരധിവാസ ആസൂത്രണം, വീണ്ടെടുക്കൽ പുരോഗതി ട്രാക്കിംഗ് എന്നിവയ്ക്കുള്ള പ്ലെയ്‌സ്‌ഹോൾഡർ.',
      'persona.bot.title': 'അഭി',
      'persona.bot.welcome': 'സ്വാഗതം! എന്താണ് നിങ്ങളെ നന്നായി വിവരിക്കുന്നത്?',
      'persona.bot.fallback': 'നിങ്ങളുടെ റോളിന് അനുയോജ്യമായ പോർട്ടൽ തിരഞ്ഞെടുക്കുക.',
      'persona.bot.copy.patient': 'അപ്പോയിൻ്റ്മെൻ്റുകൾ, റെക്കോർഡുകൾ, ബില്ലിംഗ് എന്നിവ ആക്സസ് ചെയ്യുക.',
      'persona.bot.copy.doctor': 'ഷെഡ്യൂളുകൾ, രോഗികൾ, റെക്കോർഡുകൾ എന്നിവ അവലോകനം ചെയ്യുക.',
      'persona.bot.copy.nurse': 'രോഗിയുടെ ഷെഡ്യൂളിംഗും ഏകോപനവും നിയന്ത്രിക്കുക.',
      'persona.bot.copy.admin': 'ആശുപത്രികൾ, വകുപ്പുകൾ, ഉപയോക്താക്കളുടെ മേൽനോട്ടം.',
      'persona.bot.copy.pharmacy': 'ഇൻവെൻ്ററി, പർച്ചേസ് ഓർഡറുകൾ, ഷിപ്പ്‌മെൻ്റുകൾ എന്നിവ നിയന്ത്രിക്കുക.',
      'persona.bot.cta.portal': 'എൻ്റെ പോർട്ടലിലേക്ക് പോകുക',
      'persona.bot.cta.login': 'തുടരാൻ ലോഗിൻ ചെയ്യുക',
      'persona.bot.cta.register': 'ഇവിടെ പുതിയത്? രജിസ്റ്റർ ചെയ്യുക',
      'persona.bot.prompt': 'തുടരാൻ ഒരു വ്യക്തിയെ തിരഞ്ഞെടുക്കുക.',
      'landing.hero.titleLine1': 'ആരോഗ്യ പരിരക്ഷ,',
      'landing.hero.titleHighlight': 'പുനർരൂപകൽപ്പന ചെയ്തു',
      'landing.hero.titleLine2': 'ഇന്ത്യക്ക് വേണ്ടി.',
      'landing.hero.subtitle': 'രോഗികൾ, ഡോക്ടർമാർ, ആശുപത്രികൾ, ലാബുകൾ, ഫാർമസികൾ എന്നിവയെ ബന്ധിപ്പിക്കുന്ന ഒരു പ്ലാറ്റ്ഫോം - ഇംഗ്ലീഷിലും എല്ലാ പ്രധാന ഇന്ത്യൻ ഭാഷകളിലും AI- പവർഡ് ട്രയേജ്.',
      'landing.hero.cta.started': 'സൗജന്യമായി ആരംഭിക്കുക',
      'landing.hero.cta.dashboard': 'ഡാഷ്‌ബോർഡിലേക്ക് പോകുക',
      'landing.stats.doctors': 'പരിശോധിച്ച ഡോക്ടർമാർ',
      'landing.stats.hospitals': 'ആശുപത്രികൾ',
      'landing.stats.uptime': 'പ്രവർത്തനസമയം',
      'landing.stats.languages': 'ഭാഷകൾ',
      'landing.trust.security': 'HIPAA- ഗ്രേഡ് സുരക്ഷ',
      'landing.trust.fhir': 'FHIR R4 കംപ്ലയിൻ്റ്',
      'landing.trust.multilang': 'ഒഡിയ / ഹിന്ദി / ഇംഗ്ലീഷ്',
      'landing.trust.ai': 'AI-അസിസ്റ്റഡ് ട്രയേജ്',
      'landing.trust.beds': 'തത്സമയ കിടക്ക മാനേജ്മെൻ്റ്',
      'landing.section.audience.overline': 'അത് ആർക്കുവേണ്ടിയാണ്?',
      'landing.section.audience.title': 'എല്ലാ ആരോഗ്യ സംരക്ഷണ റോളിനും വേണ്ടി നിർമ്മിച്ചതാണ്',
      'landing.section.features.overline': 'പ്ലാറ്റ്ഫോം സവിശേഷതകൾ',
      'landing.section.features.title': 'നിങ്ങളുടെ ക്ലിനിക്കിന് ആവശ്യമായ എല്ലാം',
      'landing.section.ecosystem.overline': 'സമ്പൂർണ്ണ ആവാസവ്യവസ്ഥ',
      'landing.section.ecosystem.title': 'എല്ലാ ആരോഗ്യ സേവനങ്ങളും ബന്ധിപ്പിച്ചിരിക്കുന്നു',
      'landing.section.testimonials.overline': 'സാക്ഷ്യപത്രങ്ങൾ',
      'landing.section.testimonials.title': 'ഇന്ത്യയിലുടനീളം വിശ്വസിക്കപ്പെടുന്നു',
      'landing.audience.patient.title': 'രോഗികൾക്ക്',
      'landing.audience.patient.desc': 'അപ്പോയിൻ്റ്മെൻ്റുകൾ ബുക്ക് ചെയ്യുക, റെക്കോർഡുകൾ കാണുക, നിങ്ങളുടെ AI ഹെൽത്ത് ഗൈഡായ അഭിയുമായി ചാറ്റ് ചെയ്യുക.',
      'landing.audience.patient.cta': 'രോഗിയുടെ ലോഗിൻ',
      'landing.audience.doctor.title': 'ഡോക്ടർമാർക്ക്',
      'landing.audience.doctor.desc': 'സ്‌മാർട്ട് ഷെഡ്യൂൾ, 4-വ്യൂ കലണ്ടർ, AI കുറിപ്പുകൾ, ആശുപത്രികളിലുടനീളം ഡ്യൂട്ടി ട്രാക്കിംഗ്.',
      'landing.audience.doctor.cta': 'ഡോക്ടർ ലോഗിൻ ചെയ്യുക',
      'landing.audience.hospital.title': 'ആശുപത്രികൾക്കായി',
      'landing.audience.hospital.desc': 'കിടക്കകൾ, വകുപ്പുകൾ, നഴ്‌സുമാർ & ബില്ലിംഗ് - എല്ലാം ഒരു അഡ്മിൻ പാനലിൽ.',
      'landing.audience.hospital.cta': 'ആശുപത്രി രജിസ്റ്റർ ചെയ്യുക',
      'landing.audience.partner.title': 'പങ്കാളികൾക്കായി',
      'landing.audience.partner.desc': 'ലാബുകൾ, ഫാർമസികൾ, ഇൻഷുറൻസ്, ആംബുലൻസ് സേവനങ്ങൾ എന്നിവ ഒരു നെറ്റ്‌വർക്കിൽ.',
      'landing.audience.partner.cta': 'ഇപ്പോൾ ചേരുക',
      'landing.audience.virtualcare.title': 'ഹോം ബേസ്ഡ് കെയർ & വെർച്വൽ കെയർ',
      'landing.audience.virtualcare.desc': 'AI-നിയന്ത്രിത ക്രോണിക് ഡിസീസ് പ്രോഗ്രാമുകൾ, ഹോം ഹെൽത്ത് മോണിറ്ററിംഗ്, വെർച്വൽ കെയർ സെൻ്ററുകൾ - എവിടെ നിന്നും ആക്‌സസ് ചെയ്യാവുന്നതാണ്.',
      'landing.audience.virtualcare.cta': 'വെർച്വൽ കെയറിൽ ചേരുക',
      'landing.feature.triage.title': 'AI- പവർഡ് ട്രയേജ്',
      'landing.feature.triage.desc': 'ഒഡിയ, ഹിന്ദി അല്ലെങ്കിൽ ഇംഗ്ലീഷിൽ നിങ്ങളുടെ ലക്ഷണങ്ങൾ വിവരിക്കുക. ഞങ്ങളുടെ AI നിങ്ങളുടെ ആശങ്ക മനസ്സിലാക്കുകയും ശരിയായ സ്പെഷ്യലിസ്റ്റിലേക്ക് നിങ്ങളെ തൽക്ഷണം നയിക്കുകയും ചെയ്യുന്നു.',
      'landing.feature.triage.cta': 'സിംപ്റ്റം ബോട്ട് പരീക്ഷിക്കുക',
      'landing.feature.schedule.title': 'സ്മാർട്ട് ഡോക്ടർ ഷെഡ്യൂളിംഗ്',
      'landing.feature.schedule.desc': 'ഒന്നിലധികം ആശുപത്രികളിലുടനീളമുള്ള പകൽ കാഴ്ച, മാസ കാഴ്‌ച, അപ്പോയിൻ്റ്‌മെൻ്റ് ഫിൽട്ടറുകൾ, ഡ്യൂട്ടി ട്രാക്കിംഗ് - ഒരു ഡോക്ടർക്ക് ആവശ്യമുള്ളതെല്ലാം ഒരു സ്‌ക്രീനിൽ.',
      'landing.feature.schedule.cta': 'ഡോക്ടർ പോർട്ടൽ കാണുക',
      'landing.feature.beds.title': 'കംപ്ലീറ്റ് ബെഡ് & അഡ്മിഷൻ മാനേജ്മെൻ്റ്',
      'landing.feature.beds.desc': 'രോഗികളെ പ്രവേശിപ്പിക്കുക, അപ്പോയിൻ്റ്മെൻ്റുകൾ സ്വയമേവ ലിങ്ക് ചെയ്യുക, വാർഡ് കിടക്കകൾ നിയന്ത്രിക്കുക, ഡിസ്ചാർജ് സംഗ്രഹങ്ങൾ സൃഷ്ടിക്കുക - എല്ലാ ഡിപ്പാർട്ട്‌മെൻ്റുകളിലുടനീളം തത്സമയ സ്റ്റാറ്റസോടെ.',
      'landing.feature.beds.cta': 'ആശുപത്രി അഡ്മിൻ',
      'landing.testimonial.0.quote': 'ഹോസ്പിറ്റലുകളിലുടനീളമുള്ള ഡ്യൂട്ടി റോസ്റ്റർ എല്ലാ ആഴ്ചയും മണിക്കൂറുകൾ ലാഭിക്കുന്നു. എനിക്ക് ഒരു സ്ക്രീനിൽ നിന്ന് എല്ലാം കാണാൻ കഴിയും.',
      'landing.testimonial.0.name': 'രാജേഷ് കുമാർ ഡോ',
      'landing.testimonial.0.role': 'കാർഡിയോളജിസ്റ്റ്, എയിംസ് ഭുവനേശ്വർ',
      'landing.testimonial.1.quote': 'വോയ്‌സ് ഉപയോഗിച്ച് ഒഡിയയിലെ എൻ്റെ ആദ്യ അപ്പോയിൻ്റ്‌മെൻ്റ് ബുക്ക് ചെയ്തു. അഭി എന്നെ നന്നായി മനസ്സിലാക്കി.',
      'landing.testimonial.1.name': 'പ്രിയ നായക്',
      'landing.testimonial.1.role': 'രോഗി, കട്ടക്ക്',
      'landing.testimonial.2.quote': 'ബെഡ് മാനേജ്‌മെൻ്റും ഡിപ്പാർട്ട്‌മെൻ്റ് ബില്ലിംഗും ഇപ്പോൾ തടസ്സരഹിതമാണ്. ഞങ്ങൾ പേപ്പർവർക്കുകൾ 60% കുറച്ചു.',
      'landing.testimonial.2.name': 'അഡ്മിൻ, അപ്പോളോ ക്ലിനിക്ക്',
      'landing.testimonial.2.role': 'ഹോസ്പിറ്റൽ അഡ്മിൻ, ഭുവനേശ്വർ',
      'landing.footer.title': 'നിങ്ങളുടെ ആശുപത്രി നവീകരിക്കാൻ തയ്യാറാണോ?',
      'landing.footer.desc': 'ജിയോമെഡിക്കോയിൽ ഇതിനകം 120+ ആശുപത്രികളിൽ ചേരുക. മിനിറ്റുകൾക്കുള്ളിൽ സജ്ജീകരിക്കുക - ഐടി ടീമിൻ്റെ ആവശ്യമില്ല.',
      'landing.footer.demo': 'ഒരു ഡെമോ അഭ്യർത്ഥിക്കുക',
      'landing.footer.register': 'സൗജന്യമായി രജിസ്റ്റർ ചെയ്യുക',
      'persona.bot.abhi.status': 'ജിയോമെഡിക്കോ AI ഗൈഡ് · ഓൺലൈൻ',
      'persona.bot.abhi.thinking': 'അഭി ചിന്തിക്കുകയാണ്\u2026',
      'persona.bot.abhi.quickLabel': 'ദ്രുത ഓപ്ഷനുകൾ',
      'persona.bot.abhi.placeholder': 'എന്തും ചോദിക്കൂ\u2026',
      'persona.bot.labels.patient': 'രോഗിയുടെ പോർട്ടൽ',
      'persona.bot.labels.doctor': 'ഡോക്ടർ പോർട്ടൽ',
      'persona.bot.labels.hospital': 'ആശുപത്രി അഡ്മിൻ',
      'persona.bot.labels.nurse': 'നഴ്സ് പോർട്ടൽ',
      'persona.bot.labels.pharmacy': 'ഫാർമസി പോർട്ടൽ',
      'persona.bot.quick.appointment': 'ബുക്ക് അപ്പോയിൻ്റ്മെൻ്റ്',
      'persona.bot.quick.doctorSchedule': 'ഡോക്ടർ ഷെഡ്യൂൾ',
      'persona.bot.quick.hospitalAdmin': 'ആശുപത്രി അഡ്മിൻ',
      'persona.bot.quick.pharmacy': 'ഫാർമസി ടൂളുകൾ',
      'persona.bot.goTo': '{{portal}}-ലേക്ക് പോകുക',
      'common.save': 'സംരക്ഷിക്കുക',
      'common.cancel': 'റദ്ദാക്കുക',
      'common.refresh': 'പുതുക്കുക',
      'common.edit': 'എഡിറ്റ് ചെയ്യുക',
      'common.delete': 'ഇല്ലാതാക്കുക',
      'appt.mySchedule': 'എൻ്റെ ഷെഡ്യൂൾ',
      'appt.bookBtn': '+ ബുക്ക് അപ്പോയിൻ്റ്മെൻ്റ്',
      'appt.cal.month': 'മാസം',
      'appt.cal.day': 'ദിവസം',
      'appt.cal.appointments': 'നിയമനങ്ങൾ',
      'appt.cal.duty': 'ഡ്യൂട്ടി',
      'appt.col.patient': 'രോഗി',
      'appt.col.consent': 'സമ്മതം',
      'appt.col.visit': 'സന്ദർശിക്കുക',
      'appt.head.scheduled': 'ഷെഡ്യൂൾ ചെയ്ത നിയമനങ്ങൾ',
      'appt.head.all': 'എല്ലാ നിയമനങ്ങളും',
      'appt.head.served': 'കഴിഞ്ഞ / സേവിച്ച അപ്പോയിൻ്റ്മെൻ്റുകൾ',
      'appt.head.cancelled': 'നിയമനങ്ങൾ റദ്ദാക്കി',
      'appt.head.upcoming': 'വരാനിരിക്കുന്ന നിയമനങ്ങൾ',
      'appt.noApptDay': 'ഈ ദിവസം നിയമനങ്ങളൊന്നുമില്ല.',
      'appt.noApptFilter': 'തിരഞ്ഞെടുത്ത ഫിൽട്ടറുകളുമായി പൊരുത്തപ്പെടുന്ന അപ്പോയിൻ്റ്‌മെൻ്റുകളൊന്നുമില്ല.',
      'appt.aiSuggestions': 'AI നിർദ്ദേശങ്ങൾ',
      'common.actions': 'പ്രവർത്തനങ്ങൾ',
      'common.status': 'നില',
      'common.active': 'സജീവമാണ്',
      'common.inactive': 'നിഷ്ക്രിയം',
      'common.search': 'തിരയുക',
      'common.filter': 'ഫിൽട്ടർ ചെയ്യുക',
      'common.noData': 'വിവരങ്ങളൊന്നും കണ്ടെത്തിയില്ല.',
      'common.error': 'ഒരു പിശക് സംഭവിച്ചു.',
      'common.backHome': 'വീട്ടിലേക്ക് മടങ്ങുക',
      'common.registerFree': 'സൗജന്യമായി രജിസ്റ്റർ ചെയ്യുക',
      'common.login': 'ലോഗിൻ',
      'demo.badge': 'വ്യക്തിഗതമാക്കിയ ഡെമോ',
      'demo.title': 'പ്രവർത്തനത്തിലുള്ള ജിയോമെഡിക്കോ കാണുക',
      'demo.subtitle': 'ഞങ്ങളുടെ ഹെൽത്ത് കെയർ സൊല്യൂഷൻസ് ടീമിനൊപ്പം സൗജന്യവും ബാധ്യതകളില്ലാത്തതുമായ ഒരു ഡെമോ ഷെഡ്യൂൾ ചെയ്യുക.',
      'demo.whatToExpect': 'എന്താണ് പ്രതീക്ഷിക്കേണ്ടത്',
      'demo.benefit.0': 'നിങ്ങളുടെ ഉപയോഗത്തിന് അനുയോജ്യമായ പൂർണ്ണ പ്ലാറ്റ്ഫോം വാക്ക്ത്രൂ',
      'demo.benefit.1': 'ഞങ്ങളുടെ സൊല്യൂഷൻസ് ടീമിനെ കണ്ട് തത്സമയം ചോദ്യങ്ങൾ ചോദിക്കൂ',
      'demo.benefit.2': 'ഫ്ലെക്സിബിൾ ഷെഡ്യൂളിംഗ് - 30 അല്ലെങ്കിൽ 60 മിനിറ്റ് സെഷനുകൾ',
      'demo.benefit.3': 'HIPAA & FHIR പാലിക്കൽ അവലോകനം ഉൾപ്പെടുത്തിയിട്ടുണ്ട്',
      'demo.alreadySigned.title': 'ഇതിനകം സൈൻ അപ്പ് ചെയ്‌തിട്ടുണ്ടോ?',
      'demo.alreadySigned.body': 'പ്ലാറ്റ്ഫോം സ്വയം പര്യവേക്ഷണം ചെയ്യാൻ ലോഗിൻ ചെയ്യുക അല്ലെങ്കിൽ ഒരു സൗജന്യ അക്കൗണ്ട് സൃഷ്ടിക്കുക.',
      'demo.form.title': 'നിങ്ങളുടെ ഡെമോ അഭ്യർത്ഥിക്കുക',
      'demo.form.fullName': 'പൂർണ്ണമായ പേര് *',
      'demo.form.email': 'ജോലി ഇമെയിൽ *',
      'demo.form.phone': 'ഫോൺ നമ്പർ',
      'demo.form.organization': 'ഓർഗനൈസേഷൻ / കമ്പനി',
      'demo.form.role': 'നിങ്ങളുടെ പങ്ക്',
      'demo.form.message': 'നിങ്ങൾ എന്താണ് നേടാൻ പ്രതീക്ഷിക്കുന്നത്?',
      'demo.form.submit': 'എൻ്റെ സൗജന്യ ഡെമോ അഭ്യർത്ഥിക്കുക',
      'demo.form.required': 'മുഴുവൻ പേരും ഇമെയിലും ആവശ്യമാണ്.',
      'demo.form.submitError': 'സമർപ്പിക്കുന്നതിൽ പരാജയപ്പെട്ടു. ദയവായി വീണ്ടും ശ്രമിക്കുക.',
      'demo.success.title': 'അഭ്യർത്ഥന ലഭിച്ചു!',
      'demo.success.body': 'ജിയോമെഡിക്കോയിലുള്ള നിങ്ങളുടെ താൽപ്പര്യത്തിന് നന്ദി. ഞങ്ങളുടെ ടീം നിങ്ങളുടെ അഭ്യർത്ഥന അവലോകനം ചെയ്യുകയും നിങ്ങളുടെ വ്യക്തിഗതമാക്കിയ ഡെമോ ഷെഡ്യൂൾ ചെയ്യുന്നതിന് 1-2 പ്രവൃത്തി ദിവസങ്ങൾക്കുള്ളിൽ നിങ്ങളെ ബന്ധപ്പെടുകയും ചെയ്യും.',
      'demo.role.hospitalAdmin': 'ആശുപത്രി അഡ്മിനിസ്ട്രേറ്റർ',
      'demo.role.doctor': 'ഹെൽത്ത് കെയർ പ്രൊവൈഡർ / ഡോക്ടർ',
      'demo.role.clinicOwner': 'ക്ലിനിക്ക് ഉടമ',
      'demo.role.itManager': 'ഹെൽത്ത് കെയർ ഐടി മാനേജർ',
      'demo.role.government': 'സർക്കാർ / പൊതുജനാരോഗ്യം',
      'demo.role.insurance': 'ഇൻഷുറൻസ് കമ്പനി',
      'demo.role.pharmacy': 'ഫാർമസി ചെയിൻ',
      'demo.role.other': 'മറ്റുള്ളവ',
      'billing.title': 'ബില്ലിംഗും സബ്സ്ക്രിപ്ഷനുകളും',
      'billing.subscriptions': 'സജീവ സബ്സ്ക്രിപ്ഷനുകൾ',
      'billing.noSubscriptions': 'സജീവ സബ്‌സ്‌ക്രിപ്‌ഷനുകളൊന്നുമില്ല.',
      'billing.transactions': 'ഇടപാട് ചരിത്രം',
      'billing.col.date': 'തീയതി',
      'billing.col.type': 'ടൈപ്പ് ചെയ്യുക',
      'billing.col.amount': 'തുക',
      'billing.col.status': 'നില',
      'billing.col.reference': 'റഫറൻസ്',
      'consents.title': 'സമ്മതം',
      'consents.subtitle': 'നിങ്ങളുടെ രേഖകളിലേക്കുള്ള ആക്സസ് അഭ്യർത്ഥനകൾ അംഗീകരിക്കുകയോ നിരസിക്കുകയോ ചെയ്യുക.',
      'consents.col.provider': 'ദാതാവ്',
      'consents.col.purpose': 'ഉദ്ദേശം',
      'consents.col.scope': 'വ്യാപ്തി',
      'consents.col.requested': 'അഭ്യർത്ഥിച്ചു',
      'consents.col.expires': 'കാലഹരണപ്പെടുന്നു',
      'consents.none': 'സമ്മത അഭ്യർത്ഥനകളൊന്നുമില്ല.',
      'consents.approve': 'അംഗീകരിക്കുക',
      'consents.reject': 'നിരസിക്കുക',
      'consents.revoke': 'അസാധുവാക്കുക',
      'consents.approved': 'സമ്മതം അംഗീകരിച്ചു.',
      'consents.rejected': 'സമ്മതം നിരസിച്ചു.',
      'consents.revoked': 'സമ്മതം റദ്ദാക്കി.',
      'consents.loadError': 'സമ്മതപത്രങ്ങൾ ലോഡ് ചെയ്യാനായില്ല.',
      'dashboard.welcome': 'സ്വാഗതം, {{name}}',
      'dashboard.stat.patients': 'രോഗികൾ',
      'dashboard.stat.doctors': 'ഡോക്ടർമാർ',
      'dashboard.stat.providers': 'ദാതാക്കൾ',
      'dashboard.stat.appointments': 'നിയമനങ്ങൾ',
      'dashboard.stat.records': 'റെക്കോർഡുകൾ',
      'dashboard.stat.billing': 'ബില്ലിംഗ്',
      'dashboard.stat.prescriptions': 'കുറിപ്പടികൾ',
      'dashboard.stat.departments': 'വകുപ്പുകൾ',
      'dashboard.appt.scheduled': 'ഷെഡ്യൂൾ ചെയ്തു',
      'dashboard.appt.served': 'സേവിച്ചു',
      'dashboard.appt.cancelled': 'റദ്ദാക്കി',
      'dashboard.appt.completed': 'പൂർത്തിയാക്കി',
      'dashboard.symptomBot': 'AI സിംപ്റ്റം ചെക്കർ',
      'profile.title': 'എൻ്റെ പ്രൊഫൈൽ',
      'profile.unavailable': 'രോഗിയുടെ പ്രൊഫൈൽ ലഭ്യമല്ല',
      'profile.unavailableDesc': 'ഈ വിഭാഗം രോഗികളുടെ അക്കൗണ്ടുകൾക്ക് മാത്രമേ ലഭ്യമാകൂ.',
      'profile.loadError': 'പ്രൊഫൈൽ ലോഡ് ചെയ്യാനായില്ല',
      'profile.section.personal': 'സ്വകാര്യ വിവരം',
      'profile.section.health': 'ആരോഗ്യ വിവരങ്ങൾ',
      'profile.section.emergency': 'അടിയന്തര കോൺടാക്റ്റ്',
      'profile.firstName': 'പേരിന്റെ ആദ്യഭാഗം',
      'profile.lastName': 'പേരിന്റെ അവസാന ഭാഗം',
      'profile.dob': 'ജനനത്തീയതി',
      'profile.gender': 'ലിംഗഭേദം',
      'profile.bloodGroup': 'രക്ത ഗ്രൂപ്പ്',
      'profile.abha': 'ABHA നമ്പർ',
      'profile.phone': 'ഫോൺ നമ്പർ',
      'profile.address': 'വിലാസം',
      'profile.height': 'ഉയരം (സെ.മീ.)',
      'profile.weight': 'ഭാരം (കിലോ)',
      'profile.conditions': 'വിട്ടുമാറാത്ത അവസ്ഥകൾ (ഒരു വരിയിൽ ഒന്ന്)',
      'profile.medications': 'സ്ഥിരമായ മരുന്നുകൾ (ഒരു വരിയിൽ ഒന്ന്)',
      'profile.allergies': 'അറിയപ്പെടുന്ന അലർജികൾ (ഒരു വരിയിൽ ഒന്ന്)',
      'profile.emergencyName': 'അടിയന്തര കോൺടാക്റ്റ് പേര്',
      'profile.emergencyRelation': 'ബന്ധം',
      'profile.emergencyPhone': 'എമർജൻസി ഫോൺ',
      'profile.save': 'പ്രൊഫൈൽ സംരക്ഷിക്കുക',
      'profile.savedSuccess': 'പ്രൊഫൈൽ വിജയകരമായി അപ്ഡേറ്റ് ചെയ്തു.',
      'profile.savedError': 'പ്രൊഫൈൽ അപ്ഡേറ്റ് ചെയ്യുന്നതിൽ പരാജയപ്പെട്ടു.',
      'providers.title': 'ആരോഗ്യ സംരക്ഷണ ദാതാക്കൾ',
      'providers.createProfile': 'എൻ്റെ പ്രൊവൈഡർ പ്രൊഫൈൽ സൃഷ്‌ടിക്കുക',
      'providers.col.name': 'പേര്',
      'providers.col.type': 'ടൈപ്പ് ചെയ്യുക',
      'providers.col.specialization': 'സ്പെഷ്യലൈസേഷൻ',
      'providers.col.email': 'ഇമെയിൽ',
      'providers.col.phone': 'ഫോൺ',
      'providers.col.city': 'നഗരം',
      'providers.col.rating': 'റേറ്റിംഗ്',
      'providers.col.status': 'നില',
      'providers.required': 'പേരും തരവും ആവശ്യമാണ്.',
      'nurse.title': 'നഴ്സ് ഡാഷ്ബോർഡ്',
      'nurse.tab.caseload': 'എൻ്റെ കേസ്ലോഡ്',
      'nurse.tab.schedule': 'ഷെഡ്യൂളും ഷിഫ്റ്റുകളും',
      'nurse.tab.profile': 'എൻ്റെ പ്രൊഫൈൽ',
      'nurse.stat.activeCases': 'സജീവമായ കേസുകൾ',
      'nurse.stat.tasksToday': 'ഇന്നത്തെ ചുമതലകൾ',
      'nurse.stat.upcomingShifts': 'വരാനിരിക്കുന്ന ഷിഫ്റ്റുകൾ',
      'nurse.stat.patientsAssigned': 'രോഗികളെ നിയോഗിച്ചു',
      'nurse.editProfile': 'പ്രൊഫൈൽ എഡിറ്റ് ചെയ്യുക',
      'nurse.specialization': 'സ്പെഷ്യലൈസേഷൻ',
      'nurse.qualification': 'യോഗ്യത',
      'nurse.licenseNumber': 'ലൈസൻസ് നമ്പർ',
      'nurse.employmentType': 'തൊഴിൽ തരം',
      'nurse.shift': 'ഇഷ്ടപ്പെട്ട ഷിഫ്റ്റ്',
      'nurse.availability': 'ലഭ്യത നില',
      'nurse.loadError': 'നഴ്‌സിൻ്റെ ഡാറ്റ ലോഡുചെയ്യുന്നതിൽ പരാജയപ്പെട്ടു',
      'nurse.saveSuccess': 'പ്രൊഫൈൽ വിജയകരമായി അപ്ഡേറ്റ് ചെയ്തു',
      'nurse.tab.tasks': 'ചുമതലകൾ',
      'nurse.tab.myPatients': 'എൻ്റെ രോഗികൾ',
      'nurse.tab.shifts': 'ഷിഫ്റ്റുകൾ',
      'nurse.tab.performance': 'പ്രകടനം',
      'nurse.stat.overdue': 'കാലഹരണപ്പെട്ടു',
      'nurse.stat.activePatients': 'സജീവ രോഗികൾ',
      'nurse.stat.pendingTasks': 'തീർപ്പാക്കാത്ത ജോലികൾ',
      'nurse.tasks.heading': 'സജീവമായ ജോലികൾ',
      'nurse.tasks.none': 'തീർപ്പാക്കാത്ത ജോലികളൊന്നുമില്ല - എല്ലാം വ്യക്തമാണ്!',
      'nurse.tasks.urgent': 'അടിയന്തിരം',
      'nurse.patients.heading': 'സജീവ രോഗിയുടെ നിയമനങ്ങൾ',
      'nurse.patients.none': 'സജീവ രോഗി അസൈൻമെൻ്റുകളൊന്നുമില്ല.',
      'nurse.shifts.heading': 'വരാനിരിക്കുന്ന ഷിഫ്റ്റുകൾ',
      'nurse.shifts.none': 'വരാനിരിക്കുന്ന ഷിഫ്റ്റുകളൊന്നും ഷെഡ്യൂൾ ചെയ്തിട്ടില്ല.',
      'nurse.perf.heading': 'ഏറ്റവും പുതിയ പ്രകടന അവലോകനം',
      'nurse.perf.none': 'പ്രകടന അവലോകനങ്ങളൊന്നും ഇതുവരെ രേഖപ്പെടുത്തിയിട്ടില്ല.',
      'nurse.perf.period': 'കാലഘട്ടം',
      'nurse.perf.overall': 'മൊത്തത്തിലുള്ള റേറ്റിംഗ്',
      'nurse.perf.patientCare': 'രോഗി പരിചരണം',
      'nurse.perf.satisfaction': 'രോഗിയുടെ സംതൃപ്തി',
      'nurse.perf.tasksCompleted': 'ചുമതലകൾ പൂർത്തിയാക്കി',
      'nurse.perf.onTime': 'സമയത്ത് %',
      'nurse.profile.regNum': 'രജിസ്ട്രേഷൻ നമ്പർ',
      'nurse.profile.council': 'നഴ്സിംഗ് കൗൺസിൽ',
      'nurse.profile.licVerified': 'ലൈസൻസ് പരിശോധിച്ചു',
      'nurse.profile.profileVerified': 'പ്രൊഫൈൽ പരിശോധിച്ചു',
      'nurse.profile.authority': 'ലൈസൻസ് അതോറിറ്റി',
      'nurse.profile.licenseFrom': 'ലൈസൻസ് സാധുവാണ്',
      'nurse.profile.licenseUntil': 'വരെ ലൈസൻസ് സാധുവാണ്',
      'nurse.profile.maxHours': 'പരമാവധി മണിക്കൂർ/ആഴ്ച',
      'nurse.profile.experience': 'അനുഭവം',
      'nurse.profile.telehealth': 'ടെലിഹെൽത്ത്',
      'nurse.profile.homeVisits': 'ഭവന സന്ദർശനങ്ങൾ',
      'records.title': 'മെഡിക്കൽ റെക്കോർഡുകൾ',
      'records.col.num': '#',
      'records.col.date': 'തീയതി',
      'records.col.patient': 'രോഗി',
      'records.col.doctor': 'ഡോക്ടർ',
      'records.col.title': 'തലക്കെട്ട് / മുഖ്യ പരാതി',
      'records.col.type': 'ടൈപ്പ് ചെയ്യുക',
      'records.col.diagnosis': 'രോഗനിർണയം',
      'records.col.notes': 'ക്ലിനിക്കൽ കുറിപ്പുകൾ',
      'records.col.voice': 'വോയ്സ് നോട്ട്',
      'records.col.vitals': 'ജീവകങ്ങൾ',
      'records.col.labs': 'ലാബ് റിപ്പോർട്ടുകൾ',
      'records.col.rx': 'കുറിപ്പടി',
      'records.col.ai': 'AI സംഗ്രഹം',
      'records.col.meds': 'മരുന്നുകൾ',
      'records.filter.patient': 'രോഗിയുടെ ഐഡി പ്രകാരം ഫിൽട്ടർ ചെയ്യുക',
      'records.filter.patientName': 'രോഗിയുടെ പേര്',
      'records.noRecords': 'രേഖകളൊന്നും കണ്ടെത്തിയില്ല.',
      'appt.title': 'നിയമനങ്ങൾ',
      'appt.tab.list': 'അപ്പോയിൻ്റ്മെൻ്റ് ലിസ്റ്റ്',
      'appt.tab.book': 'ബുക്ക് അപ്പോയിൻ്റ്മെൻ്റ്',
      'appt.tab.calendar': 'കലണ്ടർ',
      'appt.book.provider': 'ദാതാവിനെ തിരഞ്ഞെടുക്കുക',
      'appt.book.date': 'അപ്പോയിൻ്റ്മെൻ്റ് തീയതി',
      'appt.book.type': 'ടൈപ്പ് ചെയ്യുക',
      'appt.book.reason': 'കാരണം',
      'appt.book.submit': 'ബുക്ക് അപ്പോയിൻ്റ്മെൻ്റ്',
      'appt.col.date': 'തീയതിയും സമയവും',
      'appt.col.provider': 'ദാതാവ്',
      'appt.col.type': 'ടൈപ്പ് ചെയ്യുക',
      'appt.col.reason': 'കാരണം',
      'appt.col.status': 'നില',
      'appt.col.actions': 'പ്രവർത്തനങ്ങൾ',
      'appt.noAppts': 'നിയമനങ്ങളൊന്നും കണ്ടെത്തിയില്ല.',
      'geoAdmin.title': 'ജിയോമെഡിക്കോ അഡ്മിൻ',
      'geoAdmin.subtitle': 'റൂട്ട് അഡ്മിനിസ്ട്രേറ്റർ - പൂർണ്ണ പ്ലാറ്റ്ഫോം നിയന്ത്രണം',
      'geoAdmin.tab.overview': 'പ്ലാറ്റ്ഫോം അവലോകനം',
      'geoAdmin.tab.hospitals': 'ആശുപത്രികൾ',
      'geoAdmin.tab.doctors': 'ഡോക്ടർമാർ',
      'geoAdmin.tab.demos': 'ഡെമോ അഭ്യർത്ഥനകൾ',
      'geoAdmin.stat.hospitals': 'ആശുപത്രികൾ ഓൺബോർഡ് ചെയ്തു',
      'geoAdmin.stat.doctors': 'ഡോക്ടർമാർ കയറി',
      'geoAdmin.stat.patients': 'രോഗികൾ രജിസ്റ്റർ ചെയ്തു',
      'geoAdmin.stat.totalAppt': 'മൊത്തം നിയമനങ്ങൾ',
      'geoAdmin.stat.apptServed': 'അപ്പോയിൻ്റ്മെൻ്റുകൾ നൽകി',
      'geoAdmin.stat.demoReqs': 'ഡെമോ അഭ്യർത്ഥനകൾ',
      'geoAdmin.overview.summary': 'പ്ലാറ്റ്ഫോം സംഗ്രഹം',
      'geoAdmin.overview.geoTitle': 'ജിയോമെഡിക്കോ അവലോകനം',
      'geoAdmin.overview.desc': 'ആശുപത്രികളെയും ഡോക്ടർമാരെയും രോഗികളെയും ബന്ധിപ്പിക്കുന്ന ഒരു ഏകീകൃത ആരോഗ്യ സംരക്ഷണ പ്ലാറ്റ്‌ഫോമാണ് ജിയോമെഡിക്കോ. റൂട്ട് അഡ്‌മിനിസ്‌ട്രേറ്റർ എന്ന നിലയിൽ, എല്ലാ മൊഡ്യൂളുകളിലും നിങ്ങൾക്ക് പൂർണ്ണ നിയന്ത്രണമുണ്ട്.',
      'geoAdmin.overview.capabilities': 'അഡ്മിൻ കഴിവുകൾ',
      'geoAdmin.hospital.col.name': 'ആശുപത്രി',
      'geoAdmin.hospital.col.email': 'ഇമെയിൽ',
      'geoAdmin.hospital.col.phone': 'ഫോൺ',
      'geoAdmin.hospital.col.address': 'വിലാസം',
      'geoAdmin.hospital.col.license': 'ലൈസൻസ് #',
      'geoAdmin.hospital.col.status': 'നില',
      'geoAdmin.hospital.col.actions': 'പ്രവർത്തനങ്ങൾ',
      'geoAdmin.hospital.none': 'ആശുപത്രികളൊന്നും കണ്ടെത്തിയില്ല.',
      'geoAdmin.doctor.col.name': 'പേര്',
      'geoAdmin.doctor.col.email': 'ഇമെയിൽ',
      'geoAdmin.doctor.col.specialization': 'സ്പെഷ്യലൈസേഷൻ',
      'geoAdmin.doctor.col.license': 'ലൈസൻസ് #',
      'geoAdmin.doctor.col.fee': 'കൺസൾട്ട് ഫീസ്',
      'geoAdmin.doctor.col.address': 'വിലാസം',
      'geoAdmin.doctor.col.status': 'നില',
      'geoAdmin.doctor.col.actions': 'പ്രവർത്തനങ്ങൾ',
      'geoAdmin.doctor.none': 'ഡോക്ടർമാരെ കണ്ടെത്തിയില്ല.',
      'geoAdmin.demo.col.name': 'പേര്',
      'geoAdmin.demo.col.email': 'ഇമെയിൽ',
      'geoAdmin.demo.col.phone': 'ഫോൺ',
      'geoAdmin.demo.col.org': 'സംഘടന',
      'geoAdmin.demo.col.role': 'പങ്ക്',
      'geoAdmin.demo.col.message': 'സന്ദേശം',
      'geoAdmin.demo.col.submitted': 'സമർപ്പിച്ചു',
      'geoAdmin.demo.col.status': 'നില',
      'geoAdmin.demo.none': 'ഇതുവരെ ഡെമോ അഭ്യർത്ഥനകളൊന്നുമില്ല.',
      'geoAdmin.edit.newPassword': 'പുതിയ പാസ്വേഡ്',
      'geoAdmin.edit.reset': 'പുനഃസജ്ജമാക്കുക',
      'geoAdmin.edit.pwdMin8': 'പാസ്‌വേഡിന് കുറഞ്ഞത് 8 പ്രതീകങ്ങൾ ഉണ്ടായിരിക്കണം',
      'hospitalAdmin.title': 'ആശുപത്രി അഡ്മിനിസ്ട്രേഷൻ',
      'hospitalAdmin.tab.overview': 'അവലോകനം',
      'hospitalAdmin.tab.departments': 'വകുപ്പുകൾ',
      'hospitalAdmin.tab.staff': 'സ്റ്റാഫ്',
      'hospitalAdmin.tab.beds': 'ബെഡ് മാനേജ്മെൻ്റ്',
      'hospitalAdmin.tab.appointments': 'നിയമനങ്ങൾ',
      'hospitalAdmin.tab.billing': 'ബില്ലിംഗ്',
      'hospitalAdmin.stat.departments': 'വകുപ്പുകൾ',
      'hospitalAdmin.stat.staff': 'സ്റ്റാഫ് അംഗങ്ങൾ',
      'hospitalAdmin.stat.beds': 'മൊത്തം കിടക്കകൾ',
      'hospitalAdmin.stat.appointments': 'നിയമനങ്ങൾ',
      'hospitalAdmin.subtitle': 'നിങ്ങളുടെ ആശുപത്രിക്കുള്ള വകുപ്പുകൾ കൈകാര്യം ചെയ്യുക.',
      'hospitalAdmin.linkedDepts': 'ബന്ധപ്പെട്ട വകുപ്പുകൾ',
      'hospitalAdmin.noLinked': 'ഇതുവരെ വകുപ്പുകളൊന്നും ബന്ധിപ്പിച്ചിട്ടില്ല.',
      'hospitalAdmin.assignStaff': 'വകുപ്പുകളിലേക്ക് ഡോക്ടർമാരെ/നഴ്സുമാരെ നിയോഗിക്കുക',
      'hospitalAdmin.col.name': 'പേര്',
      'hospitalAdmin.col.type': 'ടൈപ്പ് ചെയ്യുക',
      'hospitalAdmin.col.email': 'ഇമെയിൽ',
      'hospitalAdmin.col.phone': 'ഫോൺ',
      'hospitalAdmin.col.dept': 'വകുപ്പ്',
      'hospitalAdmin.col.schedule': 'ഷെഡ്യൂൾ',
      'hospitalAdmin.noStaff': 'ഡോക്ടർമാരെയോ നഴ്‌സുമാരെയോ കണ്ടെത്തിയില്ല.',
      'hospitalAdmin.unassigned': 'അസൈൻ ചെയ്തിട്ടില്ല',
      'hospitalAdmin.chip.doctor': 'ഡോക്ടർ',
      'hospitalAdmin.chip.nurse': 'നഴ്സ്',
      'hospitalAdmin.linkExisting': 'ലിങ്ക് നിലവിലുള്ള വകുപ്പ്',
      'hospitalAdmin.linkBtn': 'ലിങ്ക്',
      'hospitalAdmin.createDept': 'വകുപ്പ് സൃഷ്‌ടിക്കുകയും ലിങ്ക് ചെയ്യുകയും ചെയ്യുക',
      'hospitalAdmin.deptCreds': 'ഡിപ്പാർട്ട്മെൻ്റ് ക്രെഡൻഷ്യലുകൾ സൃഷ്ടിക്കുക',
      'hospitalAdmin.createPortalUser': 'പോർട്ടൽ ഉപയോക്താവിനെ സൃഷ്ടിക്കുക',
      'hospitalAdmin.dialog.schedule': 'വർക്ക് ഷെഡ്യൂൾ സജ്ജമാക്കുക',
      'hospitalAdmin.dialog.saveSchedule': 'ഷെഡ്യൂൾ സംരക്ഷിക്കുക',
      'hospitalAdmin.dialog.configureBeds': 'കിടക്കകൾ ക്രമീകരിക്കുക',
      'hospitalAdmin.dialog.addBedType': '+ കിടക്കയുടെ തരം ചേർക്കുക',
      'hospitalAdmin.dialog.saveBeds': 'കിടക്കകൾ സംരക്ഷിക്കുക',
      'hosp.hero.tag': 'ആശുപത്രി & മൾട്ടി സ്പെഷ്യാലിറ്റി നെറ്റ്‌വർക്ക്',
      'hosp.hero.title': 'നിങ്ങളുടെ മുഴുവൻ ആശുപത്രിയും ഒരു പ്ലാറ്റ്ഫോമിൽ പ്രവർത്തിപ്പിക്കുക',
      'hosp.hero.sub': 'മിനിറ്റുകൾക്കുള്ളിൽ രോഗികളെ ഓൺബോർഡ് ചെയ്യുക, ഡോക്ടർമാരെ നിയോഗിക്കുക, ഡിപ്പാർട്ട്‌മെൻ്റുകളിലുടനീളം കിടക്കകൾ നിയന്ത്രിക്കുക, പരിചരണം \u2014 വിതരണം ചെയ്യുക.',
      'hosp.hero.cta': 'നിങ്ങളുടെ ആശുപത്രി രജിസ്റ്റർ ചെയ്യുക',
      'hosp.hero.signin': 'സൈൻ ഇൻ',
      'hosp.workflow.title': 'ഇത് എങ്ങനെ പ്രവർത്തിക്കുന്നു',
      'hosp.workflow.sub': 'ആശുപത്രി സജ്ജീകരണം മുതൽ രോഗിയെ ഡിസ്ചാർജ് ചെയ്യുന്നതുവരെ \u2014 കണക്റ്റുചെയ്‌ത ഒരൊറ്റ വർക്ക്ഫ്ലോയിലെ ഓരോ ഘട്ടവും.',
      'hosp.journey.title': 'രോഗിയുടെ യാത്ര \u2014 ഉദാഹരണം',
      'hosp.features.title': 'നിങ്ങളുടെ ആശുപത്രിക്ക് ആവശ്യമായ എല്ലാം',
      'hosp.features.sub': 'മൾട്ടി സ്പെഷ്യാലിറ്റി ഹോസ്പിറ്റലുകൾ, ക്ലിനിക്കുകൾ, എല്ലാ വലിപ്പത്തിലുള്ള നഴ്സിംഗ് ഹോമുകൾ എന്നിവയ്ക്കായി നിർമ്മിച്ചത്.',
      'hosp.dept.title': 'വകുപ്പ് കവറേജ്',
      'hosp.dept.sub': 'ഓരോ വകുപ്പും അതിൻ്റേതായ ബെഡ് പൂൾ, സ്റ്റാഫ് റോസ്റ്റർ, ഷെഡ്യൂളിംഗ് നിയമങ്ങൾ എന്നിവ ഉപയോഗിച്ച് കോൺഫിഗർ ചെയ്യുക.',
      'hosp.portal.title': 'ഇതിനകം ഒരു അക്കൗണ്ട് ഉണ്ടോ?',
      'hosp.portal.sub': 'ആശുപത്രി അഡ്മിൻമാരും വ്യക്തിഗത വകുപ്പുകളും വെവ്വേറെ സൈൻ ഇൻ ചെയ്യുന്നു.',
      'hosp.portal.adminTitle': 'ആശുപത്രി അഡ്മിൻ',
      'hosp.portal.adminDesc': 'ഡിപ്പാർട്ട്‌മെൻ്റുകൾ, കിടക്കകൾ, ഡോക്ടർമാർ, നഴ്‌സുമാർ, നിങ്ങളുടെ ഹോസ്പിറ്റൽ ഡാഷ്‌ബോർഡ് എന്നിവ നിയന്ത്രിക്കാൻ ലോഗിൻ ചെയ്യുക.',
      'hosp.portal.adminBtn': 'ഹോസ്പിറ്റൽ അഡ്മിൻ ലോഗിൻ',
      'hosp.portal.deptTitle': 'വകുപ്പ് ലോഗിൻ',
      'hosp.portal.deptDesc': 'ഡിപ്പാർട്ട്‌മെൻ്റ് പോർട്ടൽ നേരിട്ട് ആക്‌സസ് ചെയ്യുന്നതിന് നിങ്ങളുടെ ആശുപത്രിയും തുടർന്ന് നിങ്ങളുടെ വകുപ്പും തിരഞ്ഞെടുക്കുക.',
      'hosp.portal.selectHosp': 'ആശുപത്രി തിരഞ്ഞെടുക്കുക',
      'hosp.portal.selectDept': 'വകുപ്പ് തിരഞ്ഞെടുക്കുക',
      'hosp.portal.loading': 'ലോഡ് ചെയ്യുന്നു\u2026',
      'hosp.portal.gotoBtn': 'ഡിപ്പാർട്ട്മെൻ്റ് പോർട്ടലിലേക്ക് പോകുക',
      'hosp.portal.newDept': 'പുതിയ വകുപ്പ്?',
      'hosp.portal.regHere': 'ഇവിടെ രജിസ്റ്റർ ചെയ്യുക',
      'hosp.form.title': 'നിങ്ങളുടെ ആശുപത്രി രജിസ്റ്റർ ചെയ്യുക',
      'hosp.form.sub': 'നിങ്ങളുടെ ആശുപത്രി അക്കൗണ്ട് സൃഷ്ടിക്കുക. ഞങ്ങളുടെ ടീം ഒരു പ്രവൃത്തി ദിവസത്തിനുള്ളിൽ ഇത് അവലോകനം ചെയ്യുകയും സജീവമാക്കുകയും ചെയ്യും.',
      'hosp.form.name': 'ആശുപത്രി / ക്ലിനിക്കിൻ്റെ പേര്',
      'hosp.form.contact': 'ബന്ധപ്പെടാനുള്ള വ്യക്തിയുടെ പേര്',
      'hosp.form.email': 'ജോലി ഇമെയിൽ',
      'hosp.form.phone': 'ഫോൺ നമ്പർ',
      'hosp.form.regNo': 'ആശുപത്രി രജിസ്ട്രേഷൻ / NABH നമ്പർ.',
      'hosp.form.address': 'ആശുപത്രി വിലാസം',
      'hosp.form.years': 'വർഷങ്ങളായി പ്രവർത്തിക്കുന്നു',
      'hosp.form.services': 'വകുപ്പുകൾ / സേവനങ്ങൾ വാഗ്ദാനം ചെയ്യുന്നു',
      'hosp.form.password': 'രഹസ്യവാക്ക്',
      'hosp.form.passwordHint': 'കുറഞ്ഞത് 8 പ്രതീകങ്ങൾ',
      'hosp.form.confirm': 'പാസ്വേഡ് സ്ഥിരീകരിക്കുക',
      'hosp.form.submit': 'ആശുപത്രി അക്കൗണ്ട് സൃഷ്ടിക്കുക',
      'hosp.form.creating': 'അക്കൗണ്ട് സൃഷ്‌ടിക്കുന്നു\u2026',
      'hosp.form.success.title': 'അക്കൗണ്ട് സൃഷ്‌ടിച്ചു \u2014 അംഗീകാരം തീർച്ചപ്പെടുത്തിയിട്ടില്ല',
      'hosp.form.backHome': 'വീട്ടിലേക്ക് മടങ്ങുക',
      'hosp.form.alreadyReg': 'ഇതിനകം രജിസ്റ്റർ ചെയ്തിട്ടുണ്ടോ?',
      'hosp.form.signinLink': 'ഇവിടെ സൈൻ ഇൻ ചെയ്യുക',
      'hosp.step0.label': 'ആശുപത്രി രജിസ്ട്രേഷനും സജ്ജീകരണവും',
      'hosp.step0.desc': 'പ്ലാറ്റ്‌ഫോമിൽ നിങ്ങളുടെ ആശുപത്രി രജിസ്റ്റർ ചെയ്യുക. ഡിപ്പാർട്ട്‌മെൻ്റുകൾ (ICU, OPD, എമർജൻസി, സർജറി മുതലായവ) കോൺഫിഗർ ചെയ്യുക, കിടക്കകളുടെ ശേഷി സജ്ജീകരിക്കുക, നിങ്ങൾ നൽകുന്ന സേവനങ്ങൾ നിർവ്വചിക്കുക \u2014 എല്ലാം ഒരു അഡ്മിൻ പാനലിൽ നിന്ന്.',
      'hosp.step1.label': 'ഒരു പുതിയ രോഗിയെ കയറുക',
      'hosp.step1.desc': 'വാക്ക്-ഇൻ അല്ലെങ്കിൽ റഫർ ചെയ്ത രോഗികൾ നിമിഷങ്ങൾക്കുള്ളിൽ രജിസ്റ്റർ ചെയ്യപ്പെടുന്നു. ജനസംഖ്യാശാസ്ത്രം, ഇൻഷുറൻസ്, ABHA നമ്പർ, മെഡിക്കൽ ചരിത്രം എന്നിവ ക്യാപ്ചർ ചെയ്യുക. ഒരു അദ്വിതീയ രോഗി ഐഡി യാന്ത്രികമായി ജനറേറ്റുചെയ്യുന്നു.',
      'hosp.step2.label': 'അസോസിയേറ്റ് ഡോക്ടർ / ദാതാവ്',
      'hosp.step2.desc': 'രോഗികളെ ശരിയായ ഡോക്ടറെയോ സ്പെഷ്യലിസ്റ്റിനെയോ ഏൽപ്പിക്കുക. നിങ്ങളുടെ ആശുപത്രിയുമായി ലിങ്ക് ചെയ്‌തിരിക്കുന്ന ഡോക്ടർമാർ കൺസൾട്ടേഷൻ ഷെഡ്യൂളുകളും ഡിപ്പാർട്ട്‌മെൻ്റ് അസൈൻമെൻ്റുകളും സഹിതം ദാതാവിൻ്റെ ഡയറക്‌ടറിയിൽ ദൃശ്യമാകും.',
      'hosp.step3.label': 'ഷെഡ്യൂൾ ചെയ്യുകയും സേവനം നൽകുകയും ചെയ്യുക',
      'hosp.step3.desc': 'OPD അല്ലെങ്കിൽ ഇൻപേഷ്യൻ്റ് കൂടിക്കാഴ്‌ചകൾ ബുക്ക് ചെയ്യുക, കിടക്കകൾ നൽകുക, തത്സമയ ലഭ്യത ട്രാക്ക് ചെയ്യുക. ഒരേ ഡാഷ്ബോർഡിൽ നിന്ന് ഡോക്ടർമാർ രോഗിയുടെ ചരിത്രം ആക്സസ് ചെയ്യുന്നു, കുറിപ്പടികൾ എഴുതുന്നു, കൂടാതെ ലാബ് ടെസ്റ്റുകൾ ഓർഡർ ചെയ്യുന്നു.',
      'hosp.step4.label': 'ഡിസ്ചാർജ് & ഫോളോ-അപ്പ്',
      'hosp.step4.desc': 'രോഗനിർണയം, മരുന്നുകൾ, തുടർന്നുള്ള നിർദ്ദേശങ്ങൾ എന്നിവ ഉപയോഗിച്ച് ഡിസ്ചാർജ് സംഗ്രഹങ്ങൾ സൃഷ്ടിക്കുക. കിടക്കകൾ യാന്ത്രികമായി പുറത്തിറങ്ങുന്നു. ഡിസ്ചാർജ് നോട്ടുകളും അടുത്ത അപ്പോയിൻ്റ്‌മെൻ്റും സഹിതം രോഗികൾക്ക് SMS/ഇമെയിൽ ലഭിക്കും.',
      'hosp.feat0.title': 'തത്സമയ ബെഡ് മാനേജ്മെൻ്റ്',
      'hosp.feat0.desc': 'എല്ലാ ഡിപ്പാർട്ട്‌മെൻ്റുകളിലും കിടക്ക ലഭ്യത ട്രാക്ക് ചെയ്യുക \u2014 ജനറൽ, ഐസിയു, എച്ച്ഡിയു, ഐസൊലേഷൻ, പീഡിയാട്രിക് \u2014, ഒറ്റ ക്ലിക്കിലൂടെ രോഗികളെ പ്രവേശിപ്പിക്കുകയോ കൈമാറുകയോ ചെയ്യുക.',
      'hosp.feat1.title': 'ഡോക്ടർ & നഴ്സ് അസൈൻമെൻ്റ്',
      'hosp.feat1.desc': 'ഡോക്ടർമാരെ വകുപ്പുകളിലേക്ക് ലിങ്ക് ചെയ്യുകയും ഷിഫ്റ്റ് ഷെഡ്യൂളുകൾ നിർവ്വചിക്കുകയും ചെയ്യുക. നഴ്സിംഗ് സ്റ്റാഫ് റോസ്റ്ററുകൾ, യോഗ്യതകൾ, ജോലിഭാരം വിതരണം എന്നിവ കൈകാര്യം ചെയ്യുക.',
      'hosp.feat2.title': 'ഇലക്ട്രോണിക് മെഡിക്കൽ റെക്കോർഡുകൾ',
      'hosp.feat2.desc': 'എല്ലാ കൺസൾട്ടേഷനും രോഗനിർണയവും കുറിപ്പടിയും ലാബ് ഫലവും സുരക്ഷിതമായി സംഭരിക്കുകയും അംഗീകൃത ദാതാക്കൾക്ക് തൽക്ഷണം ആക്സസ് ചെയ്യാവുന്നതുമാണ്.',
      'hosp.feat3.title': 'സംയോജിത ലാബ് ഓർഡറുകൾ',
      'hosp.feat3.desc': 'കണക്റ്റുചെയ്‌ത ഡയഗ്‌നോസ്റ്റിക് ലാബുകളിലേക്ക് നേരിട്ട് ലാബ് പരിശോധനാ അഭ്യർത്ഥനകൾ അയയ്ക്കുക. സ്വമേധയാലുള്ള അപ്‌ലോഡുകളില്ലാതെ ഫലങ്ങൾ രോഗിയുടെ റെക്കോർഡിലേക്ക് തിരികെ ഒഴുകുന്നു.',
      'hosp.feat4.title': 'അനലിറ്റിക്‌സും റിപ്പോർട്ടിംഗും',
      'hosp.feat4.desc': 'ഒരൊറ്റ ഡാഷ്‌ബോർഡിൽ നിന്ന് രോഗിയുടെ ത്രോപുട്ട്, ബെഡ് ഓക്യുപ്പൻസി, ഡിപ്പാർട്ട്‌മെൻ്റ് പ്രകടനം, വരുമാനം, അപ്പോയിൻ്റ്‌മെൻ്റ് നോ-ഷോ നിരക്കുകൾ എന്നിവ നിരീക്ഷിക്കുക.',
      'hosp.feat5.title': 'കംപ്ലയൻസ് & ഓഡിറ്റ് ട്രയൽ',
      'hosp.feat5.desc': 'NABH, HIPAA, ലോക്കൽ റെഗുലേറ്ററി ഓഡിറ്റ് ആവശ്യകതകൾ എന്നിവ തൃപ്തിപ്പെടുത്തുന്ന ഒരു ഉപയോക്താവ് \u2014 എല്ലാ പ്രവർത്തനങ്ങളും ടൈംസ്റ്റാമ്പ് ചെയ്യുകയും ആട്രിബ്യൂട്ട് ചെയ്യുകയും ചെയ്യുന്നു.',
      'hosp.dept0.label': 'ഒ.പി.ഡി',
      'hosp.dept0.desc': 'ഔട്ട്പേഷ്യൻ്റ് കൺസൾട്ടേഷനുകളും ഫോളോ-അപ്പുകളും അപ്പോയിൻ്റ്മെൻ്റ് സ്ലോട്ടുകൾ വഴി കൈകാര്യം ചെയ്യുന്നു.',
      'hosp.dept1.label': 'അടിയന്തരാവസ്ഥ',
      'hosp.dept1.desc': 'ക്രിട്ടാലിറ്റി ലെവലുകളുള്ള വാക്ക്-ഇൻ ട്രയേജ് ക്യൂ: കുറവാണ് \u2192 ഗുരുതരം.',
      'hosp.dept2.label': 'IPD / വാർഡുകൾ',
      'hosp.dept2.desc': 'ഇൻപേഷ്യൻ്റ് അഡ്മിഷൻ, ബെഡ് അസൈൻമെൻ്റ്, ദൈനംദിന റൗണ്ട് ഡോക്യുമെൻ്റേഷൻ.',
      'hosp.dept3.label': 'ICU / HDU',
      'hosp.dept3.desc': 'ഒറ്റപ്പെട്ട ബെഡ് പൂളുകളും നഴ്സിംഗ് അലേർട്ടുകളും ഉള്ള ഉയർന്ന അക്വിറ്റി നിരീക്ഷണം.',
      'hosp.dept4.label': 'ശസ്ത്രക്രിയ',
      'hosp.dept4.desc': 'OT ഷെഡ്യൂളിംഗ്, പ്രീ-ഓപ്പ് ചെക്ക്‌ലിസ്റ്റുകൾ, പോസ്റ്റ്-ഓപ്പ് വീണ്ടെടുക്കൽ ട്രാക്കിംഗ്.',
      'hosp.dept5.label': 'ഫാർമസി',
      'hosp.dept5.desc': 'കുറിപ്പടി പൂർത്തീകരണം ഡിസ്ചാർജ്, ഔട്ട്പേഷ്യൻ്റ് ഓർഡറുകൾ എന്നിവയുമായി ബന്ധിപ്പിച്ചിരിക്കുന്നു.',
      'hosp.eco.patients': 'രോഗികൾ',
      'hosp.eco.referring': 'ഡോക്ടർമാരെ റഫർ ചെയ്യുന്നു',
      'hosp.eco.labs': 'ഡയഗ്നോസ്റ്റിക് ലാബുകൾ',
      'hosp.eco.insurance': 'ഇൻഷുറൻസ് / ബില്ലിംഗ്',
      'hosp.eco.yourHospital': 'നിങ്ങളുടെ ആശുപത്രി',
      'lab.hero.tag': 'ഡയഗ്നോസ്റ്റിക് ലാബ് പങ്കാളി നെറ്റ്‌വർക്ക്',
      'lab.hero.title': 'മോഡേൺ ഹെൽത്ത്‌കെയറിൻ്റെ ഡയഗ്‌നോസ്റ്റിക്‌സ് ലെയറിനെ ശക്തിപ്പെടുത്തുക',
      'lab.hero.sub': 'നിങ്ങളുടെ ലാബ് ആശുപത്രികളിലേക്കും ക്ലിനിക്കുകളിലേക്കും ദാതാക്കളിലേക്കും കണക്റ്റുചെയ്യുക \u2014 ടെസ്റ്റ് ഓർഡറുകൾ ഓട്ടോമേറ്റ് ചെയ്യുക, ഫലങ്ങൾ തൽക്ഷണം നൽകുക, നിങ്ങളുടെ ഡയഗ്നോസ്റ്റിക് നെറ്റ്‌വർക്ക് വികസിപ്പിക്കുക.',
      'lab.hero.cta': 'ലാബ് പാർട്ണറായി ചേരുക',
      'lab.hero.demo': 'ഒരു ഡെമോ അഭ്യർത്ഥിക്കുക',
      'lab.workflow.title': 'ഇത് എങ്ങനെ പ്രവർത്തിക്കുന്നു',
      'lab.workflow.sub': 'ടെസ്റ്റ് ഓർഡർ മുതൽ റിസൾട്ട് ഡെലിവറി വരെ തടസ്സമില്ലാത്ത നാല് ഘട്ടങ്ങളിലൂടെ.',
      'lab.features.title': 'നിങ്ങളുടെ ലാബിന് ആവശ്യമായ എല്ലാം',
      'lab.features.sub': 'ആധുനിക ഡയഗ്നോസ്റ്റിക് ലബോറട്ടറികൾക്കുള്ള ഉദ്ദേശ്യത്തോടെ നിർമ്മിച്ച ഉപകരണങ്ങൾ.',
      'lab.ecosystem.title': 'ഇൻ്റഗ്രേഷൻ ഇക്കോസിസ്റ്റം',
      'lab.ecosystem.sub': 'നിങ്ങളുടെ ലാബ് ക്ലിനിക്കൽ വർക്ക്ഫ്ലോയുടെ കേന്ദ്രത്തിലാണ്.',
      'lab.ecosystem.orders': 'ടെസ്റ്റ് ഓർഡറുകൾ',
      'lab.ecosystem.results': 'ഫലങ്ങൾ',
      'lab.ecosystem.yourLab': 'നിങ്ങളുടെ ലാബ്',
      'lab.status.title': 'ടെസ്റ്റ് സ്റ്റാറ്റസ് ലൈഫ് സൈക്കിൾ',
      'lab.status.sub': 'ഓരോ ഓർഡറിനും തത്സമയ ടെസ്റ്റ് ട്രാക്കിംഗ്.',
      'lab.form.title': 'ലാബ് പാർട്ണർ നെറ്റ്‌വർക്കിൽ ചേരുക',
      'lab.form.sub': 'നിങ്ങളുടെ ലാബ് അക്കൗണ്ട് താഴെ സൃഷ്ടിക്കുക. ഒരു പ്രവൃത്തി ദിവസത്തിനുള്ളിൽ നിങ്ങളുടെ അക്കൗണ്ട് അവലോകനം ചെയ്യുകയും സജീവമാക്കുകയും ചെയ്യും.',
      'lab.form.name': 'ലാബ് / സ്ഥാപനത്തിൻ്റെ പേര്',
      'lab.form.contact': 'ബന്ധപ്പെടാനുള്ള വ്യക്തിയുടെ പേര്',
      'lab.form.email': 'ജോലി ഇമെയിൽ',
      'lab.form.phone': 'ഫോൺ നമ്പർ',
      'lab.form.license': 'ലൈസൻസ് / രജിസ്ട്രേഷൻ നമ്പർ.',
      'lab.form.address': 'ലാബ് വിലാസം',
      'lab.form.spec': 'സ്പെഷ്യലൈസേഷൻ',
      'lab.form.specPh': 'ഉദാ. പതോളജി, റേഡിയോളജി, ജീനോമിക്സ്',
      'lab.form.notes': 'അധിക കുറിപ്പുകൾ (ഓപ്ഷണൽ)',
      'lab.form.notesPh': 'നിങ്ങളുടെ ലാബ് ടെസ്റ്റ് വോളിയം, ഇൻ്റഗ്രേഷൻ ആവശ്യകതകൾ, അല്ലെങ്കിൽ ഏതെങ്കിലും ചോദ്യങ്ങൾ എന്നിവ വിവരിക്കുക\u2026',
      'lab.form.password': 'രഹസ്യവാക്ക്',
      'lab.form.passwordHint': 'കുറഞ്ഞത് 8 പ്രതീകങ്ങൾ',
      'lab.form.confirm': 'പാസ്വേഡ് സ്ഥിരീകരിക്കുക',
      'lab.form.submit': 'ലാബ് അക്കൗണ്ട് ഉണ്ടാക്കുക',
      'lab.form.creating': 'അക്കൗണ്ട് സൃഷ്‌ടിക്കുന്നു\u2026',
      'lab.form.success.title': 'അക്കൗണ്ട് സൃഷ്‌ടിച്ചു \u2014 അംഗീകാരം തീർച്ചപ്പെടുത്തിയിട്ടില്ല',
      'lab.form.backHome': 'വീട്ടിലേക്ക് മടങ്ങുക',
      'lab.form.alreadyReg': 'ഇതിനകം രജിസ്റ്റർ ചെയ്തിട്ടുണ്ടോ?',
      'lab.form.signinLink': 'ഇവിടെ സൈൻ ഇൻ ചെയ്യുക',
      'lab.step0.label': 'ടെസ്റ്റ് അഭ്യർത്ഥന ലഭിച്ചു',
      'lab.step0.desc': 'ഞങ്ങളുടെ ഇൻ്റഗ്രേഷൻ ലെയർ \u2014 സീറോ ഫോൺ കോളുകൾ, സീറോ ഫാക്സുകൾ എന്നിവ വഴി ഡോക്ടർമാരും ആശുപത്രികളും ഡയഗ്നോസ്റ്റിക് ടെസ്റ്റ് ഓർഡറുകൾ നിങ്ങളുടെ ലാബ് ക്യൂവിലേക്ക് നേരിട്ട് കൈമാറുന്നു.',
      'lab.step1.label': 'അസൈൻ & ഷെഡ്യൂൾ',
      'lab.step1.desc': 'ലാബ് ജീവനക്കാർ ക്യൂ അവലോകനം ചെയ്യുന്നു, സാങ്കേതിക വിദഗ്ദർക്ക് ടെസ്റ്റുകൾ നിയോഗിക്കുന്നു, കൂടാതെ ടേൺ എറൗണ്ട് എസ്റ്റിമേറ്റ് സ്ഥിരീകരിക്കുന്നു. രോഗികൾക്ക് സ്വയമേവയുള്ള SMS/ഇമെയിൽ അറിയിപ്പുകൾ ലഭിക്കും.',
      'lab.step2.label': 'ഫലങ്ങൾ നടപ്പിലാക്കുകയും അപ്‌ലോഡ് ചെയ്യുകയും ചെയ്യുക',
      'lab.step2.desc': 'സാങ്കേതിക വിദഗ്ധർ ഫല മൂല്യങ്ങൾ ലോഗ് ചെയ്യുന്നു അല്ലെങ്കിൽ PDF/ഇമേജ് റിപ്പോർട്ടുകൾ അറ്റാച്ചുചെയ്യുന്നു. AI- സഹായത്തോടെയുള്ള സാധാരണ-റേഞ്ച് ഫ്ലാഗിംഗ് നിർണായക മൂല്യങ്ങൾ തൽക്ഷണം ഹൈലൈറ്റ് ചെയ്യുന്നു.',
      'lab.step3.label': 'ഡോക്ടറെയും രോഗിയെയും അറിയിച്ചു',
      'lab.feat0.title': 'ഏകീകൃത ടെസ്റ്റ് ക്യൂ',
      'lab.feat0.desc': 'ആശുപത്രികൾ, ക്ലിനിക്കുകൾ, വെർച്വൽ കെയർ സെൻ്ററുകൾ, വ്യക്തിഗത ഡോക്‌ടർമാർ എന്നിവരിൽ നിന്നുള്ള പരിശോധനാ അഭ്യർത്ഥനകൾ ഒറ്റ സംഘടിത ക്യൂവിൽ സ്വീകരിക്കുക.',
      'lab.feat1.title': 'ഫല എൻട്രിയും അറ്റാച്ചുമെൻ്റുകളും',
      'lab.feat1.desc': 'യൂണിറ്റുകളും സാധാരണ ശ്രേണികളും ഉപയോഗിച്ച് ഘടനാപരമായ ഫല മൂല്യങ്ങൾ നൽകുക, അല്ലെങ്കിൽ സ്കാൻ ചെയ്ത റിപ്പോർട്ടുകൾ \u2014 എല്ലാ പതിപ്പ് നിയന്ത്രിതവും അപ്‌ലോഡ് ചെയ്യുക.',
      'lab.feat2.title': 'മൾട്ടി-സോഴ്സ് ഇൻ്റഗ്രേഷൻ',
      'lab.feat2.desc': 'REST, HL7-അനുയോജ്യമായ API-കൾ വഴി അപ്പോയിൻ്റ്മെൻ്റ് ഡാറ്റ, വെർച്വൽ-കെയർ സെഷനുകൾ, ഹോം-കെയർ വർക്ക്ഫ്ലോകൾ എന്നിവയുമായി പരിധികളില്ലാതെ ബന്ധിപ്പിക്കുന്നു.',
      'lab.feat3.title': 'അനലിറ്റിക്സ് ഡാഷ്ബോർഡ്',
      'lab.feat3.desc': 'ബിൽറ്റ്-ഇൻ ചാർട്ടുകളും കയറ്റുമതിയും ഉപയോഗിച്ച് ടെസ്റ്റ് വോള്യങ്ങൾ, ടേൺറൗണ്ട് സമയം, തീർച്ചപ്പെടുത്താത്ത അഭ്യർത്ഥനകൾ, ടെക്നീഷ്യൻ ജോലിഭാരം എന്നിവ ട്രാക്ക് ചെയ്യുക.',
      'lab.feat4.title': 'കംപ്ലയൻസ് & ഓഡിറ്റ് ട്രയൽ',
      'lab.feat4.desc': 'HIPAA, ISO 15189, പ്രാദേശിക റെഗുലേറ്ററി ആവശ്യകതകൾ എന്നിവ തൃപ്തിപ്പെടുത്തുന്ന എല്ലാ പ്രവർത്തനങ്ങളും ടൈംസ്റ്റാമ്പ് ചെയ്യുകയും ആട്രിബ്യൂട്ട് ചെയ്യുകയും ചെയ്യുന്നു.',
      'lab.feat5.title': 'വേഗതയേറിയ TAT',
      'lab.feat5.desc': 'ഡിജിറ്റൽ ഹാൻഡ്ഓഫുകൾ മാനുവൽ ട്രാൻസ്ക്രിപ്ഷൻ പിശകുകൾ ഇല്ലാതാക്കുകയും ശരാശരി ടേൺറൗണ്ട് സമയം 40% വരെ കുറയ്ക്കുകയും ചെയ്യുന്നു.',
      'lab.eco0': 'ആശുപത്രി / ക്ലിനിക്ക്',
      'lab.eco1': 'വെർച്വൽ കെയർ',
      'lab.eco2': 'വ്യക്തിഗത ഡോക്ടർ',
      'lab.status0.desc': 'ഡോക്ടർ സൃഷ്ടിച്ച ടെസ്റ്റ് അഭ്യർത്ഥന.',
      'lab.status1.desc': 'ടെക്നീഷ്യനെ നിയമിച്ചു; സാമ്പിൾ ശേഖരണം ഷെഡ്യൂൾ ചെയ്തു.',
      'lab.status2.desc': 'സാമ്പിൾ വിശകലനം ലാബിൽ നടക്കുന്നു.',
      'lab.status3.desc': 'ഫലങ്ങൾ രേഖപ്പെടുത്തി പരിശോധിച്ചുറപ്പിച്ചു.',
      'lab.status4.desc': 'ഡോക്ടറെയും രോഗിയെയും അറിയിച്ചു; റെക്കോർഡ് അപ്ഡേറ്റ് ചെയ്തു.',
      'lab.hero.stat0': 'വേഗത്തിലുള്ള തിരിയുന്ന സമയം',
      'lab.hero.stat1': 'പേപ്പർ ഫോമുകൾ ആവശ്യമാണ്',
      'lab.hero.stat2': 'തത്സമയ ഫല പുഷ്',
      'lab.hero.stat3': 'ഓഡിറ്റ്-ട്രയൽ പാലിക്കൽ',
      'lab.ecosystem.dest0': 'രോഗിയുടെ പോർട്ടൽ',
      'lab.ecosystem.dest1': 'ഡോക്ടർ ഡാഷ്ബോർഡ്',
      'lab.status.detail0': 'സ്വയമേവയുള്ള അറിയിപ്പ് ബന്ധപ്പെട്ട കക്ഷികൾക്ക് അയച്ചു.',
      'lab.status.detail1': 'മാറ്റമില്ലാത്ത ഓഡിറ്റ് ലോഗിൽ രേഖപ്പെടുത്തിയിരിക്കുന്ന സംസ്ഥാന മാറ്റം.',
      'lab.trusted': 'ലാബ് പങ്കാളികൾ വിശ്വസിക്കുന്നു',
      'hosp.hero.stat0': 'രോഗിയുടെ ഓൺബോർഡിംഗ്',
      'hosp.hero.stat1': 'ഡിജിറ്റൽ റെക്കോർഡുകൾ',
      'hosp.hero.stat2': 'കിടക്ക ലഭ്യത',
      'hosp.hero.stat3': 'പേപ്പർ ഫോമുകൾ',
      'hosp.journey.step1.action': 'രോഗി നടക്കുന്നു / റഫർ ചെയ്യുന്നു',
      'hosp.journey.step1.detail': 'ഫ്രണ്ട് ഡെസ്ക് 3 മിനിറ്റിനുള്ളിൽ രോഗിയെ രജിസ്റ്റർ ചെയ്യുന്നു',
      'hosp.journey.step2.action': 'ഡോക്ടറുടെ നിയമനം',
      'hosp.journey.step2.detail': 'പ്രൊവൈഡർ ഡയറക്ടറിയിൽ നിന്ന് സ്പെഷ്യലിസ്റ്റ് ഡോക്ടർ ലിങ്ക് ചെയ്തു',
      'hosp.journey.step3.action': 'കൺസൾട്ടേഷനും റെക്കോർഡുകളും',
      'hosp.journey.step3.detail': 'ഡോക്ടർ ചരിത്രം അവലോകനം ചെയ്യുന്നു, കുറിപ്പടി എഴുതുന്നു, ലാബ് ടെസ്റ്റ് ഓർഡർ ചെയ്യുന്നു',
      'hosp.journey.step4.action': 'കിടക്ക പ്രവേശനം (ആവശ്യമെങ്കിൽ)',
      'hosp.journey.step4.detail': 'ഐസിയു ബെഡ് അനുവദിച്ചു — തത്സമയ ഒക്യുപെൻസി അപ്ഡേറ്റ് ചെയ്തു',
      'hosp.journey.step5.action': 'ഡിസ്ചാർജ് & ഫോളോ-അപ്പ്',
      'hosp.journey.step5.detail': 'ഡിസ്ചാർജ് സംഗ്രഹം ഇമെയിൽ ചെയ്തു, അടുത്ത OPD അപ്പോയിൻ്റ്മെൻ്റ് സ്വയമേവ ബുക്ക് ചെയ്തു',
      'hosp.eco.title': 'ബന്ധിപ്പിച്ച ഹെൽത്ത് കെയർ ഇക്കോസിസ്റ്റം',
      'hosp.eco.sub': 'നിങ്ങളുടെ ആശുപത്രിയാണ് കേന്ദ്രം. എല്ലാ പങ്കാളികളും തടസ്സങ്ങളില്ലാതെ ബന്ധിപ്പിക്കുന്നു.',
      'hosp.eco.connects': 'ലേക്ക് ബന്ധിപ്പിക്കുന്നു',
      'hosp.eco.feeds': 'ഭക്ഷണം നൽകുന്നു',
      'hosp.dept.detail0': 'തത്സമയ ഒക്യുപ്പൻസി ട്രാക്കിംഗിനൊപ്പം ഡെഡിക്കേറ്റഡ് ബെഡ് പൂൾ.',
      'hosp.dept.detail1': 'ഷിഫ്റ്റ് അധിഷ്ഠിത ഷെഡ്യൂളുകളുള്ള ഡോക്ടർമാരെയും നഴ്സുമാരെയും നിയമിച്ചു.',
      'hosp.dept.detail2': 'വകുപ്പുതല അപ്പോയിൻ്റ്മെൻ്റ് ക്യൂവും രോഗികളുടെ പട്ടികയും.',
      'hosp.trusted': 'പ്രമുഖ ആശുപത്രികൾ വിശ്വസിക്കുന്നു',
      'dr.hero.tag': 'ഡോക്ടർമാർക്കും പ്രാക്ടീഷണർമാർക്കും',
      'dr.hero.title': 'നിങ്ങളുടെ പ്രാക്ടീസ്, പൂർണ്ണമായും ഡിജിറ്റൽ',
      'dr.hero.sub': 'അപ്പോയിൻ്റ്‌മെൻ്റുകൾ നിയന്ത്രിക്കുക, ഡിജിറ്റൽ കുറിപ്പടികൾ എഴുതുക, ലാബ് ടെസ്റ്റുകൾ ഓർഡർ ചെയ്യുക, ഫലങ്ങൾ അവലോകനം ചെയ്യുക - എല്ലാം ആധുനിക ഹെൽത്ത് കെയർ പ്രൊഫഷണലുകൾക്കായി നിർമ്മിച്ച ഒരൊറ്റ ഇൻ്റലിജൻ്റ് ഡാഷ്‌ബോർഡിൽ നിന്ന്.',
      'dr.hero.cta': 'ഡിജിറ്റലായി പരിശീലിക്കാൻ തുടങ്ങുക',
      'dr.hero.signin': 'സൈൻ ഇൻ',
      'dr.hero.stat0': 'രോഗിയുടെ കൺസൾട്ടേഷൻ കുറിപ്പുകൾ',
      'dr.hero.stat1': 'കടലാസില്ലാത്ത കുറിപ്പടികൾ',
      'dr.hero.stat2': 'ലാബ് റിസൾട്ട് ഡെലിവറി',
      'dr.hero.stat3': 'പേപ്പറിൽ റെക്കോർഡുകൾ നഷ്ടപ്പെട്ടു',
      'dr.workflow.title': 'നിങ്ങളുടെ ക്ലിനിക്കൽ ദിവസം എങ്ങനെ കാണപ്പെടുന്നു',
      'dr.workflow.sub': 'രാവിലെ റൗണ്ടുകൾ മുതൽ വൈകുന്നേരത്തെ കുറിപ്പുകൾ വരെ - ഓരോ ചുവടും കാര്യക്ഷമമായി.',
      'dr.step0.label': 'രോഗി എത്തുന്നു & അസൈൻ ചെയ്തു',
      'dr.step0.desc': 'ആശുപത്രി അല്ലെങ്കിൽ ക്ലിനിക് ഫ്രണ്ട് ഡെസ്ക് രോഗിയെ രജിസ്റ്റർ ചെയ്യുകയും നിങ്ങളുടെ ക്യൂവിലേക്ക് അവരെ നിയോഗിക്കുകയും ചെയ്യുന്നു. പ്രധാന പരാതിയും മുൻ സന്ദർശന ചരിത്രവും അടങ്ങിയ തത്സമയ അറിയിപ്പ് നിങ്ങൾക്ക് ലഭിക്കും.',
      'dr.step1.label': 'കൺസൾട്ട് ചെയ്യുക, നിർദേശിക്കുക & റഫർ ചെയ്യുക',
      'dr.step1.desc': 'ഡോസേജ്, ദൈർഘ്യം, റീഫിൽ നിർദ്ദേശങ്ങൾ എന്നിവ ഉപയോഗിച്ച് ഘടനാപരമായ ഡിജിറ്റൽ കുറിപ്പടികൾ എഴുതുക. കൺസൾട്ടേഷൻ സ്ക്രീനിൽ നിന്ന് നേരിട്ട് ലാബ് ടെസ്റ്റുകൾ അല്ലെങ്കിൽ ഇമേജിംഗ് ഓർഡർ ചെയ്യുക - പ്രത്യേക സംവിധാനം ആവശ്യമില്ല.',
      'dr.step2.label': 'ലാബ് ഫലങ്ങൾ നിങ്ങളുടെ ഡാഷ്‌ബോർഡിൽ എത്തും',
      'dr.step2.desc': 'GEO-കണക്‌റ്റ് ചെയ്‌ത ലാബുകളിൽ നിന്നുള്ള ഫലങ്ങൾ, പരിധിക്ക് പുറത്തുള്ള മൂല്യങ്ങൾക്കുള്ള ഫ്ലാഗുകൾ സഹിതം രോഗിയുടെ റെക്കോർഡിൽ സ്വയമേവ ദൃശ്യമാകും. ഒറ്റ ക്ലിക്കിൽ രോഗിയെ അവലോകനം ചെയ്യുക, വ്യാഖ്യാനിക്കുക, പങ്കിടുക.',
      'dr.step3.label': 'കുറിപ്പുകൾ, അനലിറ്റിക്സ് & ഫോളോ-അപ്പുകൾ',
      'dr.step3.desc': 'ICD-10 കോഡുകൾ ഉപയോഗിച്ച് കൺസൾട്ടേഷൻ കുറിപ്പുകൾ പൂർത്തിയാക്കുക, ഫോളോ-അപ്പ് അപ്പോയിൻ്റ്‌മെൻ്റുകൾ ഷെഡ്യൂൾ ചെയ്യുക, നിങ്ങളുടെ അനലിറ്റിക്‌സ് ഡാഷ്‌ബോർഡ് വഴി രോഗിയുടെ ഫല ട്രെൻഡുകൾ ട്രാക്ക് ചെയ്യുക.',
      'dr.day.title': 'ഒരു സാധാരണ ക്ലിനിക്കൽ ദിനം',
      'dr.day.s1.action': 'പ്രഭാത റൗണ്ട് അറിയിപ്പുകൾ',
      'dr.day.s1.detail': '14 രോഗികൾ ക്യൂവിലാണ് - 3 പേർ അടിയന്തര ഫ്ലാഗുകളുമായി',
      'dr.day.s2.action': 'ആദ്യ കൺസൾട്ടേഷൻ പൂർത്തിയായി',
      'dr.day.s2.detail': 'ഡിജിറ്റൽ കുറിപ്പടി നൽകി, ലാബ് ഓർഡർ നൽകി',
      'dr.day.s3.action': 'ലാബ് ഫലങ്ങൾ ലഭിച്ചു',
      'dr.day.s3.detail': '2 ഫലങ്ങൾ ഫ്ലാഗുചെയ്‌തു - ആപ്പിൽ അവലോകനം ചെയ്‌ത് വ്യാഖ്യാനിച്ചു',
      'dr.day.s4.action': 'വീഡിയോ കൺസൾട്ട് സെഷൻ',
      'dr.day.s4.detail': 'വിദൂര രോഗിയുടെ ഫോളോ-അപ്പ്, കുറിപ്പുകൾ സ്വയമേവ സംരക്ഷിച്ചു',
      'dr.day.s5.action': 'ദിവസാവസാന സംഗ്രഹം',
      'dr.day.s5.detail': 'അനലിറ്റിക്‌സ് ഡാഷ്‌ബോർഡ് ഇന്ന് കണ്ട 18 രോഗികളെ കാണിക്കുന്നു',
      'dr.features.title': 'ഡോക്ടർമാർ യഥാർത്ഥത്തിൽ എങ്ങനെ പ്രവർത്തിക്കുന്നു എന്നതിനാണ് നിർമ്മിച്ചിരിക്കുന്നത്',
      'dr.features.sub': 'എല്ലാ സവിശേഷതകളും ക്ലിനിക്കൽ വർക്ക്ഫ്ലോകളെ ചുറ്റിപ്പറ്റിയാണ് രൂപകൽപ്പന ചെയ്തിരിക്കുന്നത് - അഡ്മിനിസ്ട്രേറ്റീവ് അല്ല.',
      'dr.feat0.title': 'സ്മാർട്ട് അപ്പോയിൻ്റ്മെൻ്റ് ക്യൂ',
      'dr.feat0.desc': 'ഇന്നത്തെ രോഗികളെ അവരുടെ പ്രധാന പരാതി, കാത്തിരിപ്പ് സമയം, മുൻ സന്ദർശന എണ്ണം എന്നിവയുമായി ഒറ്റനോട്ടത്തിൽ കാണുക. ബുക്ക് ചെയ്ത സ്ലോട്ടുകൾക്കൊപ്പം വാക്ക്-ഇന്നുകൾ നിയന്ത്രിക്കുക.',
      'dr.feat1.title': 'ഡിജിറ്റൽ കുറിപ്പടികൾ',
      'dr.feat1.desc': 'പേര് അല്ലെങ്കിൽ ICD-10 പ്രകാരം മരുന്നുകൾ തിരയുക, ഡോസേജും ദൈർഘ്യവും സജ്ജമാക്കുക, രോഗികൾക്ക് അവരുടെ ഫോണിൽ തൽക്ഷണം ആക്സസ് ചെയ്യാൻ കഴിയുന്ന കുറിപ്പടികൾ നൽകുക.',
      'dr.feat2.title': 'ലാബ് ഓർഡറുകളും ഫലങ്ങളും',
      'dr.feat2.desc': 'നിങ്ങളുടെ ഡാഷ്‌ബോർഡിൽ നിന്ന് ഏതെങ്കിലും ഡയഗ്നോസ്റ്റിക് ടെസ്റ്റ് ഓർഡർ ചെയ്യുക. പങ്കാളി ലബോറട്ടറികളിൽ നിന്നുള്ള ഫലങ്ങൾ നിങ്ങൾക്കും രോഗിക്കും ഒരേസമയം തയ്യാറാകുമ്പോൾ നൽകും.',
      'dr.feat3.title': 'AI-അസിസ്റ്റഡ് ക്ലിനിക്കൽ കുറിപ്പുകൾ',
      'dr.feat3.desc': 'SOAP കുറിപ്പുകൾ നിർദ്ദേശിക്കുക അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്യുക. AI, ICD-10 കോഡുകൾ നിർദ്ദേശിക്കുന്നു, മയക്കുമരുന്ന് ഇടപെടലുകൾ ഫ്ലാഗുചെയ്യുന്നു, കൂടാതെ സന്ദർശനത്തിന് മുമ്പുള്ള പാറ്റേണുകൾ സംഗ്രഹിക്കുന്നു - പ്രതിദിനം 30 മിനിറ്റ് വരെ ലാഭിക്കുന്നു.',
      'dr.feat4.title': 'രോഗി ചരിത്ര ടൈംലൈൻ',
      'dr.feat4.desc': 'ഓരോ രോഗിക്കും വേണ്ടിയുള്ള ഓരോ സന്ദർശനത്തിൻ്റെയും കുറിപ്പടിയുടെയും ലാബ് ഫലങ്ങളുടെയും ഇമേജിംഗ് റിപ്പോർട്ടിൻ്റെയും കാലാനുസൃതമായ കാഴ്ച - എല്ലായ്പ്പോഴും നിലവിലുള്ളത്, ഒരിക്കലും നഷ്ടപ്പെടില്ല.',
      'dr.feat5.title': 'ടെലിമെഡിസിൻ / വീഡിയോ കൺസൾട്ട്',
      'dr.feat5.desc': 'രോഗിയുടെ റെക്കോർഡിനുള്ളിൽ നിന്ന് HIPAA-അനുസരണയുള്ള വീഡിയോ കോൾ ആരംഭിക്കുക. ഒരു ടാപ്പിലൂടെ രോഗികൾ ചേരുന്നു, ആപ്പ് ഡൗൺലോഡ് ആവശ്യമില്ല.',
      'dr.ecosystem.title': 'നിങ്ങളുടെ ബന്ധിപ്പിച്ച ക്ലിനിക്കൽ നെറ്റ്‌വർക്ക്',
      'dr.ecosystem.sub': 'GEO എല്ലാ പങ്കാളികളെയും ബന്ധിപ്പിക്കുന്നു, അതിനാൽ ഡാറ്റ നിങ്ങളിലേക്ക് ഒഴുകുന്നു - മറിച്ചല്ല.',
      'dr.ecosystem.sends': 'എന്നതിലേക്ക് ഡാറ്റ അയയ്ക്കുന്നു',
      'dr.ecosystem.yourDashboard': 'ഡോക്ടർ ഡാഷ്ബോർഡ്',
      'dr.ecosystem.delivers': 'വരെ എത്തിക്കുന്നു',
      'dr.eco0': 'രോഗികൾ',
      'dr.eco1': 'ആശുപത്രികളും ക്ലിനിക്കുകളും',
      'dr.eco2': 'ലാബുകളും ഡയഗ്നോസ്റ്റിക്സും',
      'dr.ecosystem.dest0': 'കുറിപ്പടികൾ → രോഗി',
      'dr.ecosystem.dest1': 'ഓർഡറുകൾ → ലാബ് പങ്കാളി',
      'dr.trusted': 'ഇന്ത്യയിലുടനീളമുള്ള ഡോക്ടർമാർ വിശ്വസിക്കുന്നു',
      'dr.form.title': 'ജിയോയിൽ ഡോക്ടറായി ചേരൂ',
      'dr.form.sub': 'നിങ്ങളുടെ നിലവിലുള്ള അക്കൗണ്ടിലേക്ക് സൈൻ ഇൻ ചെയ്യുക അല്ലെങ്കിൽ ഒരു പുതിയ പ്രാക്ടീഷണറായി രജിസ്റ്റർ ചെയ്യുക.',
      'dr.form.tabSignin': 'സൈൻ ഇൻ',
      'dr.form.tabRegister': 'രജിസ്റ്റർ ചെയ്യുക',
      'dr.form.email': 'ഇമെയിൽ വിലാസം',
      'dr.form.password': 'രഹസ്യവാക്ക്',
      'dr.form.passwordHint': 'കുറഞ്ഞത് 8 പ്രതീകങ്ങൾ',
      'dr.form.confirm': 'പാസ്വേഡ് സ്ഥിരീകരിക്കുക',
      'dr.form.firstName': 'പേരിന്റെ ആദ്യഭാഗം',
      'dr.form.lastName': 'പേരിന്റെ അവസാന ഭാഗം',
      'dr.form.phone': 'ഫോൺ നമ്പർ',
      'dr.form.specialization': 'സ്പെഷ്യലൈസേഷൻ',
      'dr.form.license': 'മെഡിക്കൽ ലൈസൻസ് / രജിസ്ട്രേഷൻ നമ്പർ',
      'dr.form.hospital': 'ആശുപത്രി അഫിലിയേഷൻ (ഓപ്ഷണൽ)',
      'dr.form.signinBtn': 'സൈൻ ഇൻ',
      'dr.form.noAccount': 'അക്കൗണ്ട് ഇല്ലേ?',
      'dr.form.registerLink': 'ഇവിടെ രജിസ്റ്റർ ചെയ്യുക',
      'dr.form.submit': 'ഡോക്ടർ അക്കൗണ്ട് സൃഷ്ടിക്കുക',
      'dr.form.alreadyReg': 'ഇതിനകം രജിസ്റ്റർ ചെയ്തിട്ടുണ്ടോ?',
      'dr.form.signinLink': 'ഇവിടെ സൈൻ ഇൻ ചെയ്യുക',
      'dr.form.success.title': 'അപേക്ഷ സമർപ്പിച്ചു!',
      'dr.form.success.sub': 'നിങ്ങളുടെ ഡോക്ടർ അക്കൗണ്ട് അവലോകനത്തിലാണ്. നിങ്ങളുടെ ക്രെഡൻഷ്യലുകൾ പരിശോധിച്ചുറപ്പിക്കുകയും അക്കൗണ്ട് സജീവമാക്കുകയും ചെയ്തുകഴിഞ്ഞാൽ നിങ്ങൾക്ക് ഒരു ഇമെയിൽ ലഭിക്കും.',
      'dr.form.backHome': 'വീട്ടിലേക്ക് മടങ്ങുക',
      'pt.hero.tag': 'രോഗികൾക്കും കുടുംബങ്ങൾക്കും',
      'pt.hero.title': 'നിങ്ങളുടെ ആരോഗ്യം, നിങ്ങളുടെ കൈകളിൽ',
      'pt.hero.sub': 'മികച്ച ഡോക്ടർമാരുമായി കൂടിക്കാഴ്‌ചകൾ ബുക്ക് ചെയ്യുക, ഡിജിറ്റൽ കുറിപ്പടികൾ സ്വീകരിക്കുക, അവർ തയ്യാറാകുമ്പോൾ തന്നെ നിങ്ങളുടെ ലാബ് ഫലങ്ങൾ ആക്‌സസ് ചെയ്യുക, നിങ്ങളുടെ മുഴുവൻ മെഡിക്കൽ ചരിത്രവും കൊണ്ടുപോകുക - എല്ലാം ഒരു സുരക്ഷിത രോഗി പോർട്ടലിൽ.',
      'pt.hero.cta': 'സൗജന്യമായി ആരംഭിക്കുക',
      'pt.hero.signin': 'സൈൻ ഇൻ',
      'pt.hero.stat0': 'ഒരു അപ്പോയിൻ്റ്മെൻ്റ് ബുക്ക് ചെയ്യാൻ',
      'pt.hero.stat1': 'ഡിജിറ്റൽ ആരോഗ്യ രേഖകൾ',
      'pt.hero.stat2': 'നിങ്ങളുടെ ഡാറ്റയിലേക്കുള്ള ആക്സസ്',
      'pt.hero.stat3': 'പേപ്പർ ഫോമുകൾ',
      'pt.workflow.title': 'നിങ്ങളുടെ കെയർ യാത്ര എങ്ങനെ പ്രവർത്തിക്കുന്നു',
      'pt.workflow.sub': 'നിങ്ങളുടെ ആദ്യ രജിസ്ട്രേഷൻ മുതൽ നിലവിലുള്ള പരിചരണം വരെ - ഓരോ ഘട്ടവും ലളിതവും തടസ്സമില്ലാത്തതുമാണ്.',
      'pt.step0.label': 'രജിസ്റ്റർ ചെയ്ത് നിങ്ങളുടെ പ്രൊഫൈൽ പൂർത്തിയാക്കുക',
      'pt.step0.desc': 'മിനിറ്റുകൾക്കുള്ളിൽ നിങ്ങളുടെ സൗജന്യ അക്കൗണ്ട് സൃഷ്ടിക്കുക. നിങ്ങളുടെ അടിസ്ഥാന മെഡിക്കൽ ചരിത്രം, അലർജികൾ, എമർജൻസി കോൺടാക്റ്റുകൾ എന്നിവ ചേർക്കുക, അങ്ങനെ നിങ്ങളുടെ ആദ്യ സന്ദർശനത്തിൽ നിന്നുള്ള മുഴുവൻ ചിത്രവും നിങ്ങളുടെ ഡോക്ടർക്ക് ലഭിക്കും.',
      'pt.step1.label': 'ഒരു അപ്പോയിൻ്റ്മെൻ്റ് ബുക്ക് ചെയ്യുക',
      'pt.step1.desc': 'സ്പെഷ്യാലിറ്റി, ലൊക്കേഷൻ അല്ലെങ്കിൽ ഭാഷ എന്നിവ പ്രകാരം ജിയോ കണക്റ്റുചെയ്‌ത ഡോക്ടർമാരെയും ആശുപത്രികളെയും തിരയുക. നിങ്ങൾക്ക് അനുയോജ്യമായ ഒരു ടൈം സ്ലോട്ട് തിരഞ്ഞെടുക്കുക - നേരിട്ട് അല്ലെങ്കിൽ വീട്ടിൽ നിന്ന് ഒരു വീഡിയോ കൺസൾട്ടേഷൻ.',
      'pt.step2.label': 'നിങ്ങളുടെ കുറിപ്പടിയിൽ പങ്കെടുത്ത് സ്വീകരിക്കുക',
      'pt.step2.desc': 'നിങ്ങളുടെ കൂടിയാലോചനയ്ക്ക് ശേഷം, നിങ്ങളുടെ ഡിജിറ്റൽ കുറിപ്പടി തൽക്ഷണം നിങ്ങളുടെ പോർട്ടലിൽ ദൃശ്യമാകും - പേപ്പർ ആവശ്യമില്ല. ആപ്പിൽ നിന്ന് നേരിട്ട് ഏത് ഫാർമസിയുമായും ഇത് പങ്കിടുക.',
      'pt.step3.label': 'ഫലങ്ങളും ആരോഗ്യ ചരിത്രവും ട്രാക്ക് ചെയ്യുക',
      'pt.step3.desc': 'ലാബ് ഫലങ്ങൾ ലാബ് അപ്‌ലോഡ് ചെയ്യുന്ന നിമിഷം തന്നെ നിങ്ങളുടെ പോർട്ടലിലേക്ക് തള്ളപ്പെടും. നിങ്ങളുടെ പൂർണ്ണ ആരോഗ്യ ടൈംലൈൻ - ഓരോ സന്ദർശനവും കുറിപ്പടിയും പരിശോധനയും - എപ്പോഴും ഒരു ടാപ്പ് അകലെയാണ്.',
      'pt.day.title': 'ഒരു സാധാരണ രോഗി ദിനം',
      'pt.day.s1.action': 'ഒരു കാർഡിയോളജിസ്റ്റിനെ തിരഞ്ഞു',
      'pt.day.s1.detail': 'ഭാഷയും ലഭ്യതയും അനുസരിച്ച് ഫിൽട്ടർ ചെയ്‌തു',
      'pt.day.s2.action': 'ഉച്ചയ്ക്ക് 2 മണിക്ക് അപ്പോയിൻ്റ്മെൻ്റ് ബുക്ക് ചെയ്തു',
      'pt.day.s2.detail': 'സ്ഥിരീകരണ SMS തൽക്ഷണം അയച്ചു',
      'pt.day.s3.action': 'വീഡിയോ കൺസൾട്ടേഷൻ പൂർത്തിയായി',
      'pt.day.s3.detail': 'ആപ്പിൽ കുറിപ്പടി തയ്യാറാണ്',
      'pt.day.s4.action': 'ഡിജിറ്റൽ കുറിപ്പടി ലഭിച്ചു',
      'pt.day.s4.detail': 'ലിങ്ക് വഴി ഫാർമസിയുമായി പങ്കിട്ടു',
      'pt.day.s5.action': 'ലാബ് ഫലങ്ങൾ അപ്‌ലോഡ് ചെയ്തു',
      'pt.day.s5.detail': 'അറിയിപ്പ് - പരിധിക്ക് പുറത്തുള്ള മൂല്യങ്ങളൊന്നുമില്ല',
      'pt.features.title': 'നിങ്ങളുടെ ആരോഗ്യത്തിന് ആവശ്യമായ എല്ലാം',
      'pt.features.sub': 'നിങ്ങളുടെ ആരോഗ്യ സംരക്ഷണ യാത്രയുടെ നിയന്ത്രണത്തിൽ നിങ്ങളെ എത്തിക്കുന്ന ലളിതമായ ഉപകരണങ്ങൾ.',
      'pt.feat0.title': 'എളുപ്പത്തിലുള്ള അപ്പോയിൻ്റ്മെൻ്റ് ബുക്കിംഗ്',
      'pt.feat0.desc': 'GEO-കണക്‌ട് ചെയ്‌ത ഏതെങ്കിലും ഡോക്ടറോ ആശുപത്രിയോ ഉപയോഗിച്ച് ബുക്ക് ചെയ്യുക. സ്പെഷ്യാലിറ്റി, ഭാഷ, ദൂരം, ലഭ്യത എന്നിവ പ്രകാരം ഫിൽട്ടർ ചെയ്യുക. എപ്പോൾ വേണമെങ്കിലും റദ്ദാക്കുക അല്ലെങ്കിൽ വീണ്ടും ഷെഡ്യൂൾ ചെയ്യുക.',
      'pt.feat1.title': 'ഡിജിറ്റൽ കുറിപ്പടി ആക്സസ്',
      'pt.feat1.desc': 'നിങ്ങളുടെ കുറിപ്പടികൾ എല്ലായ്‌പ്പോഴും ആപ്പിൽ ഉണ്ട് - ഒരിക്കലും നഷ്‌ടപ്പെടില്ല, ഒരിക്കലും മങ്ങില്ല. നിമിഷങ്ങൾക്കുള്ളിൽ ഏതെങ്കിലും ഫാർമസിയുമായി അവ പങ്കിടുക അല്ലെങ്കിൽ ഹോം ഡെലിവറി നേടുക.',
      'pt.feat2.title': 'ലാബ് ഫലങ്ങൾ തത്സമയത്ത്',
      'pt.feat2.desc': 'നിങ്ങളുടെ ഫലങ്ങൾ തയ്യാറാകുമ്പോൾ തന്നെ അറിയിപ്പുകൾ സ്വീകരിക്കുക. സാധാരണ ശ്രേണിയിലെ ഹൈലൈറ്റുകൾ മെഡിക്കൽ പദപ്രയോഗങ്ങളില്ലാതെ മനസ്സിലാക്കുന്നത് എളുപ്പമാക്കുന്നു.',
      'pt.feat3.title': 'മെഡിക്കൽ ഹിസ്റ്ററി ടൈംലൈൻ',
      'pt.feat3.desc': 'ഓരോ കൺസൾട്ടേഷൻ്റെയും കുറിപ്പടിയുടെയും പരിശോധനാ ഫലത്തിൻ്റെയും കാലക്രമ രേഖ - സംഘടിതവും സുരക്ഷിതവും എപ്പോഴും ആക്‌സസ് ചെയ്യാവുന്നതുമാണ്.',
      'pt.feat4.title': 'വീഡിയോ കൺസൾട്ടേഷനുകൾ',
      'pt.feat4.desc': 'ഫോളോ-അപ്പുകൾക്കും കുറിപ്പടി പുതുക്കലുകൾക്കും അല്ലെങ്കിൽ അടിയന്തിരമല്ലാത്ത ആശങ്കകൾക്കും വീട്ടിൽ നിന്ന് നിങ്ങളുടെ ഡോക്ടറുമായി ബന്ധപ്പെടുക. ആപ്പ് ഡൗൺലോഡ് ആവശ്യമില്ല.',
      'pt.feat5.title': 'സുരക്ഷിതവും സ്വകാര്യവും',
      'pt.feat5.desc': 'നിങ്ങളുടെ ആരോഗ്യ ഡാറ്റ എൻഡ്-ടു-എൻഡ് എൻക്രിപ്റ്റ് ചെയ്തിരിക്കുന്നു. നിങ്ങൾക്കും നിങ്ങൾ അധികാരപ്പെടുത്തിയ ആരോഗ്യ പരിരക്ഷാ ദാതാക്കൾക്കും മാത്രമേ നിങ്ങളുടെ രേഖകൾ ആക്‌സസ് ചെയ്യാൻ കഴിയൂ.',
      'pt.ecosystem.title': 'നിങ്ങളുടെ ആരോഗ്യ ആവാസവ്യവസ്ഥ',
      'pt.ecosystem.sub': 'GEO എല്ലാ പങ്കാളികളെയും ബന്ധിപ്പിക്കുന്നതിനാൽ നിങ്ങളുടെ ആരോഗ്യ വിവരങ്ങൾ സ്വയമേവ നിങ്ങളിലേക്ക് എത്തുന്നു - പിന്തുടരേണ്ട ആവശ്യമില്ല.',
      'pt.ecosystem.sends': 'എന്നതിലേക്ക് ഡാറ്റ അയയ്ക്കുന്നു',
      'pt.ecosystem.yourDashboard': 'രോഗിയുടെ പോർട്ടൽ',
      'pt.ecosystem.delivers': 'നിങ്ങളെ കാണിക്കുന്നു',
      'pt.eco0': 'ആശുപത്രികളും ക്ലിനിക്കുകളും',
      'pt.eco1': 'നിങ്ങളുടെ ഡോക്ടർമാർ',
      'pt.eco2': 'ലാബുകളും ഡയഗ്നോസ്റ്റിക്സും',
      'pt.ecosystem.dest0': 'എൻ്റെ കുറിപ്പടികൾ',
      'pt.ecosystem.dest1': 'എൻ്റെ ലാബ് റിപ്പോർട്ടുകൾ',
      'pt.ecosystem.dest2': 'എൻ്റെ നിയമനങ്ങൾ',
      'pt.trusted': 'ഇന്ത്യയിലുടനീളമുള്ള രോഗികൾ വിശ്വസിക്കുന്നു',
      'pt.form.title': 'നിങ്ങളുടെ രോഗി അക്കൗണ്ട് സൃഷ്ടിക്കുക',
      'pt.form.sub': 'സൈൻ ഇൻ ചെയ്യുക അല്ലെങ്കിൽ രജിസ്റ്റർ ചെയ്യുക — രോഗികൾക്ക് എപ്പോഴും സൗജന്യം.',
      'pt.form.tabSignin': 'സൈൻ ഇൻ',
      'pt.form.tabRegister': 'രജിസ്റ്റർ ചെയ്യുക',
      'pt.form.email': 'ഇമെയിൽ വിലാസം',
      'pt.form.password': 'രഹസ്യവാക്ക്',
      'pt.form.passwordHint': 'കുറഞ്ഞത് 8 പ്രതീകങ്ങൾ',
      'pt.form.confirm': 'പാസ്വേഡ് സ്ഥിരീകരിക്കുക',
      'pt.form.firstName': 'പേരിന്റെ ആദ്യഭാഗം',
      'pt.form.lastName': 'പേരിന്റെ അവസാന ഭാഗം',
      'pt.form.phone': 'ഫോൺ നമ്പർ',
      'pt.form.dob': 'ജനനത്തീയതി',
      'pt.form.gender': 'ലിംഗഭേദം',
      'pt.form.signinBtn': 'സൈൻ ഇൻ',
      'pt.form.noAccount': 'അക്കൗണ്ട് ഇല്ലേ?',
      'pt.form.registerLink': 'ഇവിടെ രജിസ്റ്റർ ചെയ്യുക',
      'pt.form.submit': 'സൗജന്യ അക്കൗണ്ട് സൃഷ്ടിക്കുക',
      'pt.form.alreadyReg': 'ഇതിനകം രജിസ്റ്റർ ചെയ്തിട്ടുണ്ടോ?',
      'pt.form.signinLink': 'ഇവിടെ സൈൻ ഇൻ ചെയ്യുക',
      'pt.form.success.title': 'അക്കൗണ്ട് സൃഷ്‌ടിച്ചു!',
      'pt.form.success.sub': 'ജിയോയിലേക്ക് സ്വാഗതം. നിങ്ങളുടെ സുരക്ഷിത ആരോഗ്യ പോർട്ടൽ തയ്യാറാണ്. നിങ്ങളുടെ ആദ്യ അപ്പോയിൻ്റ്മെൻ്റ് ബുക്ക് ചെയ്യാൻ സൈൻ ഇൻ ചെയ്യുക.',
      'pt.form.backHome': 'വീട്ടിലേക്ക് മടങ്ങുക',

    },

  },

  kn: {

    translation: {

      'common.loading': 'ಲೋಡ್ ಆಗುತ್ತಿದೆ...',
      'nav.home': 'ಮುಖಪುಟ',
      'common.close': 'ಮುಚ್ಚಿ',
      'nav.departmentAccess': 'ಇಲಾಖೆಯ ಪ್ರವೇಶ',
      'nav.dashboard': 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
      'nav.providers': 'ಪೂರೈಕೆದಾರರು',
      'nav.appointments': 'ನೇಮಕಾತಿಗಳು',
      'nav.records': 'ದಾಖಲೆಗಳು',
      'nav.profile': 'ಪ್ರೊಫೈಲ್',
      'nav.consents': 'ಒಪ್ಪಿಗೆಗಳು',
      'nav.billing': 'ಬಿಲ್ಲಿಂಗ್',
      'nav.admin': 'ನಿರ್ವಾಹಕ',
      'nav.hospitalAdmin': 'ಆಸ್ಪತ್ರೆ ಅಡ್ಮಿನ್',
      'nav.login': 'ಲಾಗಿನ್ ಮಾಡಿ',
      'nav.register': 'ನೋಂದಾಯಿಸಿ',
      'nav.logout': 'ಲಾಗ್ಔಟ್',
      'nav.language': 'ಭಾಷೆ',
      'auth.login.title': 'GEO ಗೆ ಸೈನ್ ಇನ್ ಮಾಡಿ',
      'auth.login.email': 'ಇಮೇಲ್ ವಿಳಾಸ',
      'auth.login.password': 'ಪಾಸ್ವರ್ಡ್',
      'auth.login.submit': 'ಸೈನ್ ಇನ್ ಮಾಡಿ',
      'auth.login.selectedPersona': 'ನೀವು ಆಯ್ಕೆ ಮಾಡಿರುವಿರಿ: {{persona}} ಪೋರ್ಟಲ್',
      'auth.register.title': 'ಖಾತೆಯನ್ನು ರಚಿಸಿ',
      'auth.register.hospitalName': 'ಆಸ್ಪತ್ರೆ ಹೆಸರು',
      'auth.register.firstName': 'ಮೊದಲ ಹೆಸರು',
      'auth.register.lastName': 'ಕೊನೆಯ ಹೆಸರು',
      'auth.register.email': 'ಇಮೇಲ್ ವಿಳಾಸ',
      'auth.register.password': 'ಪಾಸ್ವರ್ಡ್',
      'auth.register.phone': 'ಫೋನ್',
      'auth.register.role': 'ಪಾತ್ರ',
      'auth.register.address': 'ವಿಳಾಸ',
      'auth.register.registrationNumber': 'ನೋಂದಣಿ ಸಂಖ್ಯೆ',
      'auth.register.yearsOfService': 'ಸೇವೆಯ ವರ್ಷಗಳು',
      'auth.register.services': 'ಸೇವಾ ಮಾರ್ಗಗಳು / ಇಲಾಖೆಗಳು',
      'auth.register.servicesHelper': 'ಅನ್ವಯಿಸುವ ಎಲ್ಲವನ್ನೂ ಆಯ್ಕೆಮಾಡಿ',
      'auth.register.submit': 'ಸೈನ್ ಅಪ್ ಮಾಡಿ',
      'auth.register.loginCta': 'ಈಗಾಗಲೇ ಖಾತೆಯನ್ನು ಹೊಂದಿರುವಿರಾ? ಸೈನ್ ಇನ್ ಮಾಡಿ',
      'roles.patient': 'ರೋಗಿ',
      'roles.doctor': 'ಡಾಕ್ಟರ್',
      'roles.nurse': 'ನರ್ಸ್',
      'roles.hospital': 'ಆಸ್ಪತ್ರೆ',
      'roles.staff': 'ಸಿಬ್ಬಂದಿ',
      'roles.admin': 'ನಿರ್ವಾಹಕ',
      'roles.pharmacy': 'ಔಷಧಾಲಯ',
      'landing.badge': 'ಆರೋಗ್ಯ ಪರಿಸರ ವ್ಯವಸ್ಥೆ',
      'landing.title': 'ಜಿಯೋ-ಮೆಡಿಕೊ ಹೆಲ್ತ್‌ಕೇರ್ ಇಆರ್‌ಪಿ',
      'landing.subtitle': 'AI-ಚಾಲಿತ ರೋಗನಿರ್ಣಯ, ಬಹು-ಪಾತ್ರ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ಗಳು ಮತ್ತು ಎಲ್ಲಾ ಆರೋಗ್ಯ ಪೂರೈಕೆದಾರರಾದ್ಯಂತ ತಡೆರಹಿತ ಏಕೀಕರಣದೊಂದಿಗೆ ಸಮಗ್ರ ಆರೋಗ್ಯ ನಿರ್ವಹಣೆ ವೇದಿಕೆ.',
      'landing.cta.primary': 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ಗೆ ಹೋಗಿ',
      'landing.cta.primary.anon': 'ಮುಂದುವರೆಯಲು ಲಾಗಿನ್ ಮಾಡಿ',
      'landing.cta.register': 'ಹೊಸ ಬಳಕೆದಾರರೇ? ನೋಂದಾಯಿಸಿ',
      'landing.cta.department': 'ಇಲಾಖೆಯ ಪ್ರವೇಶ',
      'landing.sections.user.title': 'ಬಳಕೆದಾರ ನಿರ್ವಹಣೆ',
      'landing.sections.user.subtitle': 'ರೋಗಿಗಳು, ವೈದ್ಯರು, ದಾದಿಯರು',
      'landing.sections.user.desc': 'ಸುರಕ್ಷಿತ ಪ್ರವೇಶ ಮತ್ತು ಪಾತ್ರ-ಅರಿವಿನ ಕೆಲಸದ ಹರಿವುಗಳೊಂದಿಗೆ ರೋಗಿಗಳು, ವೈದ್ಯರು, ದಾದಿಯರು ಮತ್ತು ಸಿಬ್ಬಂದಿಯನ್ನು ಆನ್‌ಬೋರ್ಡ್ ಮಾಡಿ ಮತ್ತು ನಿರ್ವಹಿಸಿ.',
      'landing.sections.hospital.title': 'ಆಸ್ಪತ್ರೆ ನಿರ್ವಹಣೆ',
      'landing.sections.hospital.subtitle': 'ಆಸ್ಪತ್ರೆಗಳು ಮತ್ತು ವಿಭಾಗಗಳು',
      'landing.sections.hospital.desc': 'ಆಸ್ಪತ್ರೆಗಳು, ವಿಭಾಗಗಳು ಮತ್ತು ರೋಸ್ಟರ್‌ಗಳನ್ನು ನಿರ್ವಹಿಸಿ. ನಿರ್ವಾಹಕರು ಒಂದೇ ಸ್ಥಳದಲ್ಲಿ ಎಲ್ಲಾ ಆನ್‌ಬೋರ್ಡ್ ಸ್ಥಳಗಳನ್ನು ಮೇಲ್ವಿಚಾರಣೆ ಮಾಡುತ್ತಾರೆ.',
      'landing.sections.pharmacy.title': 'ಫಾರ್ಮಸಿ ನಿರ್ವಹಣೆ',
      'landing.sections.pharmacy.subtitle': 'ದಾಸ್ತಾನು, ಖರೀದಿ, ಆದೇಶಗಳು, ಸಾಗಣೆ',
      'landing.sections.pharmacy.desc': 'ದಾಸ್ತಾನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ, ಖರೀದಿ ಆದೇಶಗಳನ್ನು ನಿರ್ವಹಿಸಿ ಮತ್ತು ಆಡಿಟ್ ಟ್ರೇಲ್‌ಗಳೊಂದಿಗೆ ಪೂರೈಸುವಿಕೆ ಮತ್ತು ಸಾಗಣೆಯನ್ನು ನಿರ್ವಹಿಸಿ.',
      'landing.sections.lab.title': 'ಲ್ಯಾಬ್ ಮ್ಯಾನೇಜ್ಮೆಂಟ್',
      'landing.sections.lab.subtitle': 'ಪರೀಕ್ಷೆಗಳು, ಮಾದರಿಗಳು, ವರದಿಗಳು',
      'landing.sections.lab.desc': 'ಪರೀಕ್ಷಾ ಆದೇಶ, ಮಾದರಿ ಟ್ರ್ಯಾಕಿಂಗ್ ಮತ್ತು ವರದಿ ವಿತರಣೆ ಸೇರಿದಂತೆ ಪ್ರಯೋಗಾಲಯದ ಕೆಲಸದ ಹರಿವುಗಳಿಗಾಗಿ ಪ್ಲೇಸ್‌ಹೋಲ್ಡರ್.',
      'landing.sections.homeCare.title': 'ಗೃಹಾಧಾರಿತ ಆರೈಕೆ ನಿರ್ವಹಣೆ',
      'landing.sections.homeCare.subtitle': 'ಭೇಟಿಗಳು, ಆರೈಕೆ ಯೋಜನೆಗಳು, ಮಾನಿಟರಿಂಗ್',
      'landing.sections.homeCare.desc': 'ಮನೆಯಲ್ಲಿ ಭೇಟಿಗಳು, ಆರೈಕೆ ಯೋಜನೆಗಳು ಮತ್ತು ದೂರಸ್ಥ ರೋಗಿಗಳ ಮೇಲ್ವಿಚಾರಣೆ ಸೇರಿದಂತೆ ಹೋಮ್ ಕೇರ್ ಕಾರ್ಯಾಚರಣೆಗಳಿಗಾಗಿ ಪ್ಲೇಸ್‌ಹೋಲ್ಡರ್.',
      'landing.sections.virtualCare.title': 'ವರ್ಚುವಲ್ ಕೇರ್ ಮ್ಯಾನೇಜ್ಮೆಂಟ್',
      'landing.sections.virtualCare.subtitle': 'ಟೆಲಿಕನ್ಸಲ್ಟೇಶನ್, ಚಿಕಿತ್ಸೆಯ ಸರದಿ ನಿರ್ಧಾರ, ಅನುಸರಣೆ',
      'landing.sections.virtualCare.desc': 'ವರ್ಚುವಲ್ ಸಮಾಲೋಚನೆಗಳು, ರಿಮೋಟ್ ಚಿಕಿತ್ಸೆಯ ಸರದಿ ನಿರ್ಧಾರ ಮತ್ತು ಡಿಜಿಟಲ್ ಫಾಲೋ-ಅಪ್ ವರ್ಕ್‌ಫ್ಲೋಗಳಿಗಾಗಿ ಪ್ಲೇಸ್‌ಹೋಲ್ಡರ್.',
      'landing.sections.insurance.title': 'ವಿಮಾ ನಿರ್ವಹಣೆ',
      'landing.sections.insurance.subtitle': 'ಹಕ್ಕುಗಳು, ಪೂರ್ವ-ಅಧಿಕಾರ, ಇತ್ಯರ್ಥ',
      'landing.sections.insurance.desc': 'ಕ್ಲೈಮ್‌ಗಳು, ಪೂರ್ವ-ಅಧಿಕಾರ ಮತ್ತು ವಸಾಹತು ಟ್ರ್ಯಾಕಿಂಗ್ ಸೇರಿದಂತೆ ಪಾವತಿದಾರರ ವರ್ಕ್‌ಫ್ಲೋಗಳಿಗಾಗಿ ಪ್ಲೇಸ್‌ಹೋಲ್ಡರ್.',
      'landing.sections.ambulance.title': 'ಸ್ಮಾರ್ಟ್ ಆಂಬ್ಯುಲೆನ್ಸ್ ನಿರ್ವಹಣೆ',
      'landing.sections.ambulance.subtitle': 'ರವಾನೆ, ಟ್ರ್ಯಾಕಿಂಗ್, ಹ್ಯಾಂಡ್ಆಫ್',
      'landing.sections.ambulance.desc': 'ತುರ್ತು ಹ್ಯಾಂಡ್‌ಆಫ್ ಸಮನ್ವಯದೊಂದಿಗೆ ಆಂಬ್ಯುಲೆನ್ಸ್ ರವಾನೆ ಮತ್ತು ಲೈವ್ ಟ್ರ್ಯಾಕಿಂಗ್‌ಗಾಗಿ ಪ್ಲೇಸ್‌ಹೋಲ್ಡರ್.',
      'landing.sections.urgentCare.title': 'ತುರ್ತು ಆರೈಕೆ ನಿರ್ವಹಣೆ',
      'landing.sections.urgentCare.subtitle': 'ವೇಗದ ಚಿಕಿತ್ಸೆಯ ಸರದಿ ನಿರ್ಧಾರ, ಸರತಿ, ಸ್ಥಿರೀಕರಣ',
      'landing.sections.urgentCare.desc': 'ತುರ್ತು ಆರೈಕೆ ಸೇವನೆ, ಕ್ಯೂ ನಿರ್ವಹಣೆ ಮತ್ತು ಕ್ಷಿಪ್ರ ಸ್ಟೆಬಿಲೈಸೇಶನ್ ವರ್ಕ್‌ಫ್ಲೋಗಳಿಗಾಗಿ ಪ್ಲೇಸ್‌ಹೋಲ್ಡರ್.',
      'landing.sections.rehab.title': 'ಲಾಜಿಸ್ಟಿಕ್ಸ್ / ಪುನರ್ವಸತಿ ಕೇಂದ್ರ ನಿರ್ವಹಣೆ',
      'landing.sections.rehab.subtitle': 'ಸಾರಿಗೆ, ಚಿಕಿತ್ಸೆ, ಚೇತರಿಕೆ',
      'landing.sections.rehab.desc': 'ರೋಗಿಗಳ ಸಾರಿಗೆ ಲಾಜಿಸ್ಟಿಕ್ಸ್, ಪುನರ್ವಸತಿ ಯೋಜನೆ ಮತ್ತು ಚೇತರಿಕೆಯ ಪ್ರಗತಿ ಟ್ರ್ಯಾಕಿಂಗ್‌ಗಾಗಿ ಪ್ಲೇಸ್‌ಹೋಲ್ಡರ್.',
      'persona.bot.title': 'ಅಭಿ',
      'persona.bot.welcome': 'ಸ್ವಾಗತ! ಯಾವುದು ನಿಮ್ಮನ್ನು ಉತ್ತಮವಾಗಿ ವಿವರಿಸುತ್ತದೆ?',
      'persona.bot.fallback': 'ನಿಮ್ಮ ಪಾತ್ರಕ್ಕೆ ಸರಿಹೊಂದುವ ಪೋರ್ಟಲ್ ಅನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
      'persona.bot.copy.patient': 'ನೇಮಕಾತಿಗಳು, ದಾಖಲೆಗಳು ಮತ್ತು ಬಿಲ್ಲಿಂಗ್ ಅನ್ನು ಪ್ರವೇಶಿಸಿ.',
      'persona.bot.copy.doctor': 'ವೇಳಾಪಟ್ಟಿಗಳು, ರೋಗಿಗಳು ಮತ್ತು ದಾಖಲೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.',
      'persona.bot.copy.nurse': 'ರೋಗಿಯ ವೇಳಾಪಟ್ಟಿ ಮತ್ತು ಸಮನ್ವಯವನ್ನು ನಿರ್ವಹಿಸಿ.',
      'persona.bot.copy.admin': 'ಆಸ್ಪತ್ರೆಗಳು, ವಿಭಾಗಗಳು ಮತ್ತು ಬಳಕೆದಾರರನ್ನು ಮೇಲ್ವಿಚಾರಣೆ ಮಾಡಿ.',
      'persona.bot.copy.pharmacy': 'ದಾಸ್ತಾನು, ಖರೀದಿ ಆದೇಶಗಳು ಮತ್ತು ಸಾಗಣೆಗಳನ್ನು ನಿರ್ವಹಿಸಿ.',
      'persona.bot.cta.portal': 'ನನ್ನ ಪೋರ್ಟಲ್‌ಗೆ ಹೋಗಿ',
      'persona.bot.cta.login': 'ಮುಂದುವರೆಯಲು ಲಾಗಿನ್ ಮಾಡಿ',
      'persona.bot.cta.register': 'ಇಲ್ಲಿ ಹೊಸದೇ? ನೋಂದಾಯಿಸಿ',
      'persona.bot.prompt': 'ಮುಂದುವರಿಸಲು ವ್ಯಕ್ತಿಯನ್ನು ಆರಿಸಿ.',
      'landing.hero.titleLine1': 'ಆರೋಗ್ಯ,',
      'landing.hero.titleHighlight': 'ಮರುರೂಪಿಸಲಾಗಿದೆ',
      'landing.hero.titleLine2': 'ಭಾರತಕ್ಕಾಗಿ.',
      'landing.hero.subtitle': 'ರೋಗಿಗಳು, ವೈದ್ಯರು, ಆಸ್ಪತ್ರೆಗಳು, ಲ್ಯಾಬ್‌ಗಳು ಮತ್ತು ಔಷಧಾಲಯಗಳನ್ನು ಸಂಪರ್ಕಿಸುವ ಒಂದು ವೇದಿಕೆ - ಇಂಗ್ಲಿಷ್ ಮತ್ತು ಎಲ್ಲಾ ಪ್ರಧಾನ ಭಾರತೀಯ ಭಾಷೆಗಳಲ್ಲಿ AI-ಚಾಲಿತ ಚಿಕಿತ್ಸೆಯ ಸರದಿ ನಿರ್ಧಾರದೊಂದಿಗೆ.',
      'landing.hero.cta.started': 'ಉಚಿತವಾಗಿ ಪ್ರಾರಂಭಿಸಿ',
      'landing.hero.cta.dashboard': 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ಗೆ ಹೋಗಿ',
      'landing.stats.doctors': 'ಪರಿಶೀಲಿಸಿದ ವೈದ್ಯರು',
      'landing.stats.hospitals': 'ಆಸ್ಪತ್ರೆಗಳು',
      'landing.stats.uptime': 'ಅಪ್ಟೈಮ್',
      'landing.stats.languages': 'ಭಾಷೆಗಳು',
      'landing.trust.security': 'HIPAA- ದರ್ಜೆಯ ಭದ್ರತೆ',
      'landing.trust.fhir': 'FHIR R4 ಕಂಪ್ಲೈಂಟ್',
      'landing.trust.multilang': 'ಒಡಿಯಾ / ಹಿಂದಿ / ಇಂಗ್ಲಿಷ್',
      'landing.trust.ai': 'AI-ನೆರವಿನ ಚಿಕಿತ್ಸೆಯ ಸರದಿ ನಿರ್ಧಾರ',
      'landing.trust.beds': 'ನೈಜ-ಸಮಯದ ಹಾಸಿಗೆ ನಿರ್ವಹಣೆ',
      'landing.section.audience.overline': 'ಇದು ಯಾರಿಗಾಗಿ?',
      'landing.section.audience.title': 'ಪ್ರತಿ ಆರೋಗ್ಯ ಪಾತ್ರಕ್ಕಾಗಿ ನಿರ್ಮಿಸಲಾಗಿದೆ',
      'landing.section.features.overline': 'ವೇದಿಕೆಯ ವೈಶಿಷ್ಟ್ಯಗಳು',
      'landing.section.features.title': 'ನಿಮ್ಮ ಕ್ಲಿನಿಕ್ ಅಗತ್ಯವಿರುವ ಎಲ್ಲವೂ',
      'landing.section.ecosystem.overline': 'ಸಂಪೂರ್ಣ ಪರಿಸರ ವ್ಯವಸ್ಥೆ',
      'landing.section.ecosystem.title': 'ಪ್ರತಿ ಆರೋಗ್ಯ ಸೇವೆ, ಸಂಪರ್ಕಗೊಂಡಿದೆ',
      'landing.section.testimonials.overline': 'ಪ್ರಶಂಸಾಪತ್ರಗಳು',
      'landing.section.testimonials.title': 'ಭಾರತದಾದ್ಯಂತ ನಂಬಲಾಗಿದೆ',
      'landing.audience.patient.title': 'ರೋಗಿಗಳಿಗೆ',
      'landing.audience.patient.desc': 'ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳನ್ನು ಕಾಯ್ದಿರಿಸಿ, ದಾಖಲೆಗಳನ್ನು ವೀಕ್ಷಿಸಿ ಮತ್ತು ನಿಮ್ಮ AI ಆರೋಗ್ಯ ಮಾರ್ಗದರ್ಶಿ ಅಭಿಯೊಂದಿಗೆ ಚಾಟ್ ಮಾಡಿ.',
      'landing.audience.patient.cta': 'ರೋಗಿಯ ಲಾಗಿನ್',
      'landing.audience.doctor.title': 'ವೈದ್ಯರಿಗೆ',
      'landing.audience.doctor.desc': 'ಸ್ಮಾರ್ಟ್ ವೇಳಾಪಟ್ಟಿ, 4-ವೀಕ್ಷಣೆ ಕ್ಯಾಲೆಂಡರ್, AI ಟಿಪ್ಪಣಿಗಳು ಮತ್ತು ಆಸ್ಪತ್ರೆಗಳಾದ್ಯಂತ ಕರ್ತವ್ಯ ಟ್ರ್ಯಾಕಿಂಗ್.',
      'landing.audience.doctor.cta': 'ಡಾಕ್ಟರ್ ಲಾಗಿನ್',
      'landing.audience.hospital.title': 'ಆಸ್ಪತ್ರೆಗಳಿಗೆ',
      'landing.audience.hospital.desc': 'ಹಾಸಿಗೆಗಳು, ವಿಭಾಗಗಳು, ದಾದಿಯರು ಮತ್ತು ಬಿಲ್ಲಿಂಗ್ - ಎಲ್ಲಾ ಒಂದೇ ನಿರ್ವಾಹಕ ಫಲಕದಲ್ಲಿ.',
      'landing.audience.hospital.cta': 'ಆಸ್ಪತ್ರೆಯನ್ನು ನೋಂದಾಯಿಸಿ',
      'landing.audience.partner.title': 'ಪಾಲುದಾರರಿಗಾಗಿ',
      'landing.audience.partner.desc': 'ಒಂದೇ ನೆಟ್‌ವರ್ಕ್‌ನಲ್ಲಿ ಲ್ಯಾಬ್‌ಗಳು, ಔಷಧಾಲಯಗಳು, ವಿಮೆ ಮತ್ತು ಆಂಬ್ಯುಲೆನ್ಸ್ ಸೇವೆಗಳು.',
      'landing.audience.partner.cta': 'ಈಗ ಸೇರಿಕೊಳ್ಳಿ',
      'landing.audience.virtualcare.title': 'ಹೋಮ್ ಬೇಸ್ಡ್ ಕೇರ್ & ವರ್ಚುವಲ್ ಕೇರ್',
      'landing.audience.virtualcare.desc': 'AI-ನಿರ್ವಹಿಸುವ ದೀರ್ಘಕಾಲದ ಕಾಯಿಲೆ ಕಾರ್ಯಕ್ರಮಗಳು, ಮನೆಯ ಆರೋಗ್ಯ ಮೇಲ್ವಿಚಾರಣೆ ಮತ್ತು ವರ್ಚುವಲ್ ಕೇರ್ ಸೆಂಟರ್‌ಗಳು - ಎಲ್ಲಿಂದಲಾದರೂ ಪ್ರವೇಶಿಸಬಹುದು.',
      'landing.audience.virtualcare.cta': 'ವರ್ಚುವಲ್ ಕೇರ್‌ಗೆ ಸೇರಿ',
      'landing.feature.triage.title': 'AI-ಚಾಲಿತ ಚಿಕಿತ್ಸೆಯ ಸರದಿ ನಿರ್ಧಾರ',
      'landing.feature.triage.desc': 'ನಿಮ್ಮ ರೋಗಲಕ್ಷಣಗಳನ್ನು ಒಡಿಯಾ, ಹಿಂದಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ವಿವರಿಸಿ. ನಮ್ಮ AI ನಿಮ್ಮ ಕಾಳಜಿಯನ್ನು ಅರ್ಥಮಾಡಿಕೊಂಡಿದೆ ಮತ್ತು ತಕ್ಷಣವೇ ಸರಿಯಾದ ತಜ್ಞರಿಗೆ ನಿಮ್ಮನ್ನು ದಾರಿ ಮಾಡುತ್ತದೆ.',
      'landing.feature.triage.cta': 'ಸಿಂಪ್ಟಮ್ ಬಾಟ್ ಅನ್ನು ಪ್ರಯತ್ನಿಸಿ',
      'landing.feature.schedule.title': 'ಸ್ಮಾರ್ಟ್ ಡಾಕ್ಟರ್ ವೇಳಾಪಟ್ಟಿ',
      'landing.feature.schedule.desc': 'ದಿನದ ವೀಕ್ಷಣೆ, ತಿಂಗಳ ವೀಕ್ಷಣೆ, ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಫಿಲ್ಟರ್‌ಗಳು ಮತ್ತು ಬಹು ಆಸ್ಪತ್ರೆಗಳಲ್ಲಿ ಕರ್ತವ್ಯ ಟ್ರ್ಯಾಕಿಂಗ್ - ವೈದ್ಯರಿಗೆ ಅಗತ್ಯವಿರುವ ಎಲ್ಲವೂ ಒಂದೇ ಪರದೆಯಲ್ಲಿ.',
      'landing.feature.schedule.cta': 'ಡಾಕ್ಟರ್ ಪೋರ್ಟಲ್ ನೋಡಿ',
      'landing.feature.beds.title': 'ಸಂಪೂರ್ಣ ಹಾಸಿಗೆ ಮತ್ತು ಪ್ರವೇಶ ನಿರ್ವಹಣೆ',
      'landing.feature.beds.desc': 'ರೋಗಿಗಳನ್ನು ಅಡ್ಮಿಟ್ ಮಾಡಿ, ಸ್ವಯಂ-ಲಿಂಕ್ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳು, ವಾರ್ಡ್ ಬೆಡ್‌ಗಳನ್ನು ನಿರ್ವಹಿಸಿ ಮತ್ತು ಡಿಸ್ಚಾರ್ಜ್ ಸಾರಾಂಶಗಳನ್ನು ರಚಿಸಿ - ಎಲ್ಲಾ ವಿಭಾಗಗಳಲ್ಲಿ ನೈಜ-ಸಮಯದ ಸ್ಥಿತಿಯೊಂದಿಗೆ.',
      'landing.feature.beds.cta': 'ಆಸ್ಪತ್ರೆ ಅಡ್ಮಿನ್',
      'landing.testimonial.0.quote': 'ಆಸ್ಪತ್ರೆಗಳಲ್ಲಿನ ಕರ್ತವ್ಯ ರೋಸ್ಟರ್ ವೈಶಿಷ್ಟ್ಯವು ಪ್ರತಿ ವಾರ ನನಗೆ ಗಂಟೆಗಳನ್ನು ಉಳಿಸುತ್ತದೆ. ನಾನು ಎಲ್ಲವನ್ನೂ ಒಂದೇ ಪರದೆಯಿಂದ ನೋಡಬಲ್ಲೆ.',
      'landing.testimonial.0.name': 'ಡಾ.ರಾಜೇಶ್ ಕುಮಾರ್',
      'landing.testimonial.0.role': 'ಹೃದ್ರೋಗ ತಜ್ಞ, AIIMS ಭುವನೇಶ್ವರ',
      'landing.testimonial.1.quote': 'ನಾನು ಧ್ವನಿಯನ್ನು ಬಳಸಿಕೊಂಡು ಒಡಿಯಾದಲ್ಲಿ ನನ್ನ ಮೊದಲ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಅನ್ನು ಬುಕ್ ಮಾಡಿದ್ದೇನೆ. ಅಭಿ ನನ್ನನ್ನು ಸಂಪೂರ್ಣವಾಗಿ ಅರ್ಥಮಾಡಿಕೊಂಡ.',
      'landing.testimonial.1.name': 'ಪ್ರಿಯಾ ನಾಯಕ್',
      'landing.testimonial.1.role': 'ರೋಗಿ, ಕಟಕ್',
      'landing.testimonial.2.quote': 'ಹಾಸಿಗೆ ನಿರ್ವಹಣೆ ಮತ್ತು ಇಲಾಖೆಯ ಬಿಲ್ಲಿಂಗ್ ಈಗ ತಡೆರಹಿತವಾಗಿದೆ. ನಾವು ದಾಖಲೆಗಳನ್ನು 60% ರಷ್ಟು ಕಡಿಮೆಗೊಳಿಸಿದ್ದೇವೆ.',
      'landing.testimonial.2.name': 'ಅಡ್ಮಿನ್, ಅಪೋಲೋ ಕ್ಲಿನಿಕ್',
      'landing.testimonial.2.role': 'ಆಸ್ಪತ್ರೆ ಆಡಳಿತ, ಭುವನೇಶ್ವರ',
      'landing.footer.title': 'ನಿಮ್ಮ ಆಸ್ಪತ್ರೆಯನ್ನು ಆಧುನೀಕರಿಸಲು ಸಿದ್ಧರಿದ್ದೀರಾ?',
      'landing.footer.desc': 'ಈಗಾಗಲೇ GeoMedico ನಲ್ಲಿ 120+ ಆಸ್ಪತ್ರೆಗಳನ್ನು ಸೇರಿ. ನಿಮಿಷಗಳಲ್ಲಿ ಹೊಂದಿಸಿ - ಯಾವುದೇ IT ತಂಡದ ಅಗತ್ಯವಿಲ್ಲ.',
      'landing.footer.demo': 'ಡೆಮೊಗೆ ವಿನಂತಿಸಿ',
      'landing.footer.register': 'ಉಚಿತವಾಗಿ ನೋಂದಾಯಿಸಿ',
      'persona.bot.abhi.status': 'GeoMedico AI ಮಾರ್ಗದರ್ಶಿ · ಆನ್‌ಲೈನ್',
      'persona.bot.abhi.thinking': 'ಅಭಿ ಯೋಚಿಸುತ್ತಿದ್ದಾನೆ\u2026',
      'persona.bot.abhi.quickLabel': 'ತ್ವರಿತ ಆಯ್ಕೆಗಳು',
      'persona.bot.abhi.placeholder': 'ಏನು ಬೇಕಾದರೂ ಕೇಳಿ\u2026',
      'persona.bot.labels.patient': 'ರೋಗಿಯ ಪೋರ್ಟಲ್',
      'persona.bot.labels.doctor': 'ಡಾಕ್ಟರ್ ಪೋರ್ಟಲ್',
      'persona.bot.labels.hospital': 'ಆಸ್ಪತ್ರೆ ಅಡ್ಮಿನ್',
      'persona.bot.labels.nurse': 'ನರ್ಸ್ ಪೋರ್ಟಲ್',
      'persona.bot.labels.pharmacy': 'ಫಾರ್ಮಸಿ ಪೋರ್ಟಲ್',
      'persona.bot.quick.appointment': 'ಪುಸ್ತಕ ನೇಮಕಾತಿ',
      'persona.bot.quick.doctorSchedule': 'ವೈದ್ಯರ ವೇಳಾಪಟ್ಟಿ',
      'persona.bot.quick.hospitalAdmin': 'ಆಸ್ಪತ್ರೆ ಅಡ್ಮಿನ್',
      'persona.bot.quick.pharmacy': 'ಫಾರ್ಮಸಿ ಪರಿಕರಗಳು',
      'persona.bot.goTo': '{{portal}} ಗೆ ಹೋಗಿ',
      'common.save': 'ಉಳಿಸಿ',
      'common.cancel': 'ರದ್ದುಮಾಡು',
      'common.refresh': 'ರಿಫ್ರೆಶ್ ಮಾಡಿ',
      'common.edit': 'ಸಂಪಾದಿಸು',
      'common.delete': 'ಅಳಿಸಿ',
      'appt.mySchedule': 'ನನ್ನ ವೇಳಾಪಟ್ಟಿ',
      'appt.bookBtn': '+ ಬುಕ್ ನೇಮಕಾತಿ',
      'appt.cal.month': 'ತಿಂಗಳು',
      'appt.cal.day': 'ದಿನ',
      'appt.cal.appointments': 'ನೇಮಕಾತಿಗಳು',
      'appt.cal.duty': 'ಕರ್ತವ್ಯ',
      'appt.col.patient': 'ರೋಗಿ',
      'appt.col.consent': 'ಒಪ್ಪಿಗೆ',
      'appt.col.visit': 'ಭೇಟಿ ನೀಡಿ',
      'appt.head.scheduled': 'ನಿಗದಿತ ನೇಮಕಾತಿಗಳು',
      'appt.head.all': 'ಎಲ್ಲಾ ನೇಮಕಾತಿಗಳು',
      'appt.head.served': 'ಹಿಂದಿನ / ಸೇವೆ ಸಲ್ಲಿಸಿದ ನೇಮಕಾತಿಗಳು',
      'appt.head.cancelled': 'ನೇಮಕಾತಿಗಳನ್ನು ರದ್ದುಗೊಳಿಸಲಾಗಿದೆ',
      'appt.head.upcoming': 'ಮುಂಬರುವ ನೇಮಕಾತಿಗಳು',
      'appt.noApptDay': 'ಈ ದಿನ ಯಾವುದೇ ನೇಮಕಾತಿಗಳಿಲ್ಲ.',
      'appt.noApptFilter': 'ಆಯ್ಕೆ ಮಾಡಿದ ಫಿಲ್ಟರ್‌ಗಳಿಗೆ ಯಾವುದೇ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಹೊಂದಿಕೆಯಾಗುವುದಿಲ್ಲ.',
      'appt.aiSuggestions': 'AI ಸಲಹೆಗಳು',
      'common.actions': 'ಕ್ರಿಯೆಗಳು',
      'common.status': 'ಸ್ಥಿತಿ',
      'common.active': 'ಸಕ್ರಿಯ',
      'common.inactive': 'ನಿಷ್ಕ್ರಿಯ',
      'common.search': 'ಹುಡುಕು',
      'common.filter': 'ಫಿಲ್ಟರ್',
      'common.noData': 'ಯಾವುದೇ ಡೇಟಾ ಕಂಡುಬಂದಿಲ್ಲ.',
      'common.error': 'ದೋಷ ಸಂಭವಿಸಿದೆ.',
      'common.backHome': 'ಮನೆಗೆ ಹಿಂತಿರುಗಿ',
      'common.registerFree': 'ಉಚಿತವಾಗಿ ನೋಂದಾಯಿಸಿ',
      'common.login': 'ಲಾಗಿನ್ ಮಾಡಿ',
      'demo.badge': 'ವೈಯಕ್ತೀಕರಿಸಿದ ಡೆಮೊ',
      'demo.title': 'ಜಿಯೋಮೆಡಿಕೋ ಇನ್ ಆಕ್ಷನ್ ನೋಡಿ',
      'demo.subtitle': 'ನಮ್ಮ ಆರೋಗ್ಯ ಪರಿಹಾರಗಳ ತಂಡದೊಂದಿಗೆ ಉಚಿತ, ಯಾವುದೇ ಬಾಧ್ಯತೆಯಿಲ್ಲದ ಡೆಮೊವನ್ನು ನಿಗದಿಪಡಿಸಿ.',
      'demo.whatToExpect': 'ಏನನ್ನು ನಿರೀಕ್ಷಿಸಬಹುದು',
      'demo.benefit.0': 'ನಿಮ್ಮ ಬಳಕೆಯ ಸಂದರ್ಭಕ್ಕೆ ಅನುಗುಣವಾಗಿ ಪೂರ್ಣ ಪ್ಲಾಟ್‌ಫಾರ್ಮ್ ದರ್ಶನ',
      'demo.benefit.1': 'ನಮ್ಮ ಪರಿಹಾರಗಳ ತಂಡವನ್ನು ಭೇಟಿ ಮಾಡಿ ಮತ್ತು ನೇರವಾಗಿ ಪ್ರಶ್ನೆಗಳನ್ನು ಕೇಳಿ',
      'demo.benefit.2': 'ಹೊಂದಿಕೊಳ್ಳುವ ವೇಳಾಪಟ್ಟಿ - 30 ಅಥವಾ 60 ನಿಮಿಷಗಳ ಅವಧಿಗಳು',
      'demo.benefit.3': 'HIPAA ಮತ್ತು FHIR ಅನುಸರಣೆ ಅವಲೋಕನ ಒಳಗೊಂಡಿದೆ',
      'demo.alreadySigned.title': 'ಈಗಾಗಲೇ ಸೈನ್ ಅಪ್ ಮಾಡಲಾಗಿದೆಯೇ?',
      'demo.alreadySigned.body': 'ವೇದಿಕೆಯನ್ನು ನೀವೇ ಅನ್ವೇಷಿಸಲು ಲಾಗ್ ಇನ್ ಮಾಡಿ ಅಥವಾ ಉಚಿತ ಖಾತೆಯನ್ನು ರಚಿಸಿ.',
      'demo.form.title': 'ನಿಮ್ಮ ಡೆಮೊವನ್ನು ವಿನಂತಿಸಿ',
      'demo.form.fullName': 'ಪೂರ್ಣ ಹೆಸರು *',
      'demo.form.email': 'ಕೆಲಸದ ಇಮೇಲ್ *',
      'demo.form.phone': 'ದೂರವಾಣಿ ಸಂಖ್ಯೆ',
      'demo.form.organization': 'ಸಂಸ್ಥೆ / ಕಂಪನಿ',
      'demo.form.role': 'ನಿಮ್ಮ ಪಾತ್ರ',
      'demo.form.message': 'ನೀವು ಏನನ್ನು ಸಾಧಿಸಲು ಆಶಿಸುತ್ತಿದ್ದೀರಿ?',
      'demo.form.submit': 'ನನ್ನ ಉಚಿತ ಡೆಮೊವನ್ನು ವಿನಂತಿಸಿ',
      'demo.form.required': 'ಪೂರ್ಣ ಹೆಸರು ಮತ್ತು ಇಮೇಲ್ ಅಗತ್ಯವಿದೆ.',
      'demo.form.submitError': 'ಸಲ್ಲಿಸಲು ವಿಫಲವಾಗಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
      'demo.success.title': 'ವಿನಂತಿಯನ್ನು ಸ್ವೀಕರಿಸಲಾಗಿದೆ!',
      'demo.success.body': 'GEOMEDICO ನಲ್ಲಿ ನಿಮ್ಮ ಆಸಕ್ತಿಗೆ ಧನ್ಯವಾದಗಳು. ನಮ್ಮ ತಂಡವು ನಿಮ್ಮ ವಿನಂತಿಯನ್ನು ಪರಿಶೀಲಿಸುತ್ತದೆ ಮತ್ತು ನಿಮ್ಮ ವೈಯಕ್ತಿಕಗೊಳಿಸಿದ ಡೆಮೊವನ್ನು ನಿಗದಿಪಡಿಸಲು 1-2 ವ್ಯವಹಾರ ದಿನಗಳಲ್ಲಿ ನಿಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸುತ್ತದೆ.',
      'demo.role.hospitalAdmin': 'ಆಸ್ಪತ್ರೆ ಆಡಳಿತಾಧಿಕಾರಿ',
      'demo.role.doctor': 'ಆರೋಗ್ಯ ರಕ್ಷಣೆ ಒದಗಿಸುವವರು / ವೈದ್ಯರು',
      'demo.role.clinicOwner': 'ಕ್ಲಿನಿಕ್ ಮಾಲೀಕರು',
      'demo.role.itManager': 'ಹೆಲ್ತ್‌ಕೇರ್ ಐಟಿ ಮ್ಯಾನೇಜರ್',
      'demo.role.government': 'ಸರ್ಕಾರ / ಸಾರ್ವಜನಿಕ ಆರೋಗ್ಯ',
      'demo.role.insurance': 'ವಿಮಾ ಕಂಪನಿ',
      'demo.role.pharmacy': 'ಫಾರ್ಮಸಿ ಚೈನ್',
      'demo.role.other': 'ಇತರೆ',
      'billing.title': 'ಬಿಲ್ಲಿಂಗ್ ಮತ್ತು ಚಂದಾದಾರಿಕೆಗಳು',
      'billing.subscriptions': 'ಸಕ್ರಿಯ ಚಂದಾದಾರಿಕೆಗಳು',
      'billing.noSubscriptions': 'ಯಾವುದೇ ಸಕ್ರಿಯ ಚಂದಾದಾರಿಕೆಗಳಿಲ್ಲ.',
      'billing.transactions': 'ವಹಿವಾಟಿನ ಇತಿಹಾಸ',
      'billing.col.date': 'ದಿನಾಂಕ',
      'billing.col.type': 'ಟೈಪ್ ಮಾಡಿ',
      'billing.col.amount': 'ಮೊತ್ತ',
      'billing.col.status': 'ಸ್ಥಿತಿ',
      'billing.col.reference': 'ಉಲ್ಲೇಖ',
      'consents.title': 'ಒಪ್ಪಿಗೆಗಳು',
      'consents.subtitle': 'ನಿಮ್ಮ ದಾಖಲೆಗಳಿಗೆ ಪ್ರವೇಶ ವಿನಂತಿಗಳನ್ನು ಅನುಮೋದಿಸಿ ಅಥವಾ ತಿರಸ್ಕರಿಸಿ.',
      'consents.col.provider': 'ಒದಗಿಸುವವರು',
      'consents.col.purpose': 'ಉದ್ದೇಶ',
      'consents.col.scope': 'ವ್ಯಾಪ್ತಿ',
      'consents.col.requested': 'ಕೋರಲಾಗಿದೆ',
      'consents.col.expires': 'ಅವಧಿ ಮುಗಿಯುತ್ತದೆ',
      'consents.none': 'ಯಾವುದೇ ಸಮ್ಮತಿ ಕೋರಿಕೆಗಳಿಲ್ಲ.',
      'consents.approve': 'ಅನುಮೋದಿಸಿ',
      'consents.reject': 'ತಿರಸ್ಕರಿಸಿ',
      'consents.revoke': 'ಹಿಂತೆಗೆದುಕೊಳ್ಳಿ',
      'consents.approved': 'ಸಮ್ಮತಿಯನ್ನು ಅನುಮೋದಿಸಲಾಗಿದೆ.',
      'consents.rejected': 'ಒಪ್ಪಿಗೆಯನ್ನು ತಿರಸ್ಕರಿಸಲಾಗಿದೆ.',
      'consents.revoked': 'ಸಮ್ಮತಿಯನ್ನು ಹಿಂಪಡೆಯಲಾಗಿದೆ.',
      'consents.loadError': 'ಸಮ್ಮತಿಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.',
      'dashboard.welcome': 'ಸ್ವಾಗತ, {{name}}',
      'dashboard.stat.patients': 'ರೋಗಿಗಳು',
      'dashboard.stat.doctors': 'ವೈದ್ಯರು',
      'dashboard.stat.providers': 'ಪೂರೈಕೆದಾರರು',
      'dashboard.stat.appointments': 'ನೇಮಕಾತಿಗಳು',
      'dashboard.stat.records': 'ದಾಖಲೆಗಳು',
      'dashboard.stat.billing': 'ಬಿಲ್ಲಿಂಗ್',
      'dashboard.stat.prescriptions': 'ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್‌ಗಳು',
      'dashboard.stat.departments': 'ಇಲಾಖೆಗಳು',
      'dashboard.appt.scheduled': 'ನಿಗದಿಪಡಿಸಲಾಗಿದೆ',
      'dashboard.appt.served': 'ಸೇವೆ ಸಲ್ಲಿಸಿದೆ',
      'dashboard.appt.cancelled': 'ರದ್ದುಗೊಳಿಸಲಾಗಿದೆ',
      'dashboard.appt.completed': 'ಪೂರ್ಣಗೊಂಡಿದೆ',
      'dashboard.symptomBot': 'AI ರೋಗಲಕ್ಷಣ ಪರೀಕ್ಷಕ',
      'profile.title': 'ನನ್ನ ಪ್ರೊಫೈಲ್',
      'profile.unavailable': 'ರೋಗಿಯ ಪ್ರೊಫೈಲ್ ಲಭ್ಯವಿಲ್ಲ',
      'profile.unavailableDesc': 'ಈ ವಿಭಾಗವು ರೋಗಿಗಳ ಖಾತೆಗಳಿಗೆ ಮಾತ್ರ ಲಭ್ಯವಿದೆ.',
      'profile.loadError': 'ಪ್ರೊಫೈಲ್ ಅನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗುತ್ತಿಲ್ಲ',
      'profile.section.personal': 'ವೈಯಕ್ತಿಕ ಮಾಹಿತಿ',
      'profile.section.health': 'ಆರೋಗ್ಯ ಮಾಹಿತಿ',
      'profile.section.emergency': 'ತುರ್ತು ಸಂಪರ್ಕ',
      'profile.firstName': 'ಮೊದಲ ಹೆಸರು',
      'profile.lastName': 'ಕೊನೆಯ ಹೆಸರು',
      'profile.dob': 'ಹುಟ್ಟಿದ ದಿನಾಂಕ',
      'profile.gender': 'ಲಿಂಗ',
      'profile.bloodGroup': 'ರಕ್ತದ ಗುಂಪು',
      'profile.abha': 'ABHA ಸಂಖ್ಯೆ',
      'profile.phone': 'ದೂರವಾಣಿ ಸಂಖ್ಯೆ',
      'profile.address': 'ವಿಳಾಸ',
      'profile.height': 'ಎತ್ತರ (ಸೆಂ)',
      'profile.weight': 'ತೂಕ (ಕೆಜಿ)',
      'profile.conditions': 'ದೀರ್ಘಕಾಲದ ಪರಿಸ್ಥಿತಿಗಳು (ಪ್ರತಿ ಸಾಲಿಗೆ ಒಂದು)',
      'profile.medications': 'ಶಾಶ್ವತ ಔಷಧಗಳು (ಪ್ರತಿ ಸಾಲಿಗೆ ಒಂದು)',
      'profile.allergies': 'ತಿಳಿದಿರುವ ಅಲರ್ಜಿಗಳು (ಪ್ರತಿ ಸಾಲಿಗೆ ಒಂದು)',
      'profile.emergencyName': 'ತುರ್ತು ಸಂಪರ್ಕ ಹೆಸರು',
      'profile.emergencyRelation': 'ಸಂಬಂಧ',
      'profile.emergencyPhone': 'ತುರ್ತು ಫೋನ್',
      'profile.save': 'ಪ್ರೊಫೈಲ್ ಉಳಿಸಿ',
      'profile.savedSuccess': 'ಪ್ರೊಫೈಲ್ ಅನ್ನು ಯಶಸ್ವಿಯಾಗಿ ನವೀಕರಿಸಲಾಗಿದೆ.',
      'profile.savedError': 'ಪ್ರೊಫೈಲ್ ಅನ್ನು ನವೀಕರಿಸಲು ವಿಫಲವಾಗಿದೆ.',
      'providers.title': 'ಆರೋಗ್ಯ ಪೂರೈಕೆದಾರರು',
      'providers.createProfile': 'ನನ್ನ ಪೂರೈಕೆದಾರರ ಪ್ರೊಫೈಲ್ ರಚಿಸಿ',
      'providers.col.name': 'ಹೆಸರು',
      'providers.col.type': 'ಟೈಪ್ ಮಾಡಿ',
      'providers.col.specialization': 'ವಿಶೇಷತೆ',
      'providers.col.email': 'ಇಮೇಲ್',
      'providers.col.phone': 'ಫೋನ್',
      'providers.col.city': 'ನಗರ',
      'providers.col.rating': 'ರೇಟಿಂಗ್',
      'providers.col.status': 'ಸ್ಥಿತಿ',
      'providers.required': 'ಹೆಸರು ಮತ್ತು ಪ್ರಕಾರದ ಅಗತ್ಯವಿದೆ.',
      'nurse.title': 'ನರ್ಸ್ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
      'nurse.tab.caseload': 'ನನ್ನ ಕೇಸ್‌ಲೋಡ್',
      'nurse.tab.schedule': 'ವೇಳಾಪಟ್ಟಿ ಮತ್ತು ಶಿಫ್ಟ್‌ಗಳು',
      'nurse.tab.profile': 'ನನ್ನ ಪ್ರೊಫೈಲ್',
      'nurse.stat.activeCases': 'ಸಕ್ರಿಯ ಪ್ರಕರಣಗಳು',
      'nurse.stat.tasksToday': 'ಇಂದು ಕಾರ್ಯಗಳು',
      'nurse.stat.upcomingShifts': 'ಮುಂಬರುವ ಶಿಫ್ಟ್‌ಗಳು',
      'nurse.stat.patientsAssigned': 'ರೋಗಿಗಳನ್ನು ನಿಯೋಜಿಸಲಾಗಿದೆ',
      'nurse.editProfile': 'ಪ್ರೊಫೈಲ್ ಸಂಪಾದಿಸಿ',
      'nurse.specialization': 'ವಿಶೇಷತೆ',
      'nurse.qualification': 'ಅರ್ಹತೆ',
      'nurse.licenseNumber': 'ಪರವಾನಗಿ ಸಂಖ್ಯೆ',
      'nurse.employmentType': 'ಉದ್ಯೋಗದ ಪ್ರಕಾರ',
      'nurse.shift': 'ಆದ್ಯತೆಯ ಶಿಫ್ಟ್',
      'nurse.availability': 'ಲಭ್ಯತೆಯ ಸ್ಥಿತಿ',
      'nurse.loadError': 'ನರ್ಸ್ ಡೇಟಾವನ್ನು ಲೋಡ್ ಮಾಡಲು ವಿಫಲವಾಗಿದೆ',
      'nurse.saveSuccess': 'ಪ್ರೊಫೈಲ್ ಅನ್ನು ಯಶಸ್ವಿಯಾಗಿ ನವೀಕರಿಸಲಾಗಿದೆ',
      'nurse.tab.tasks': 'ಕಾರ್ಯಗಳು',
      'nurse.tab.myPatients': 'ನನ್ನ ರೋಗಿಗಳು',
      'nurse.tab.shifts': 'ಶಿಫ್ಟ್‌ಗಳು',
      'nurse.tab.performance': 'ಪ್ರದರ್ಶನ',
      'nurse.stat.overdue': 'ಅವಧಿ ಮೀರಿದೆ',
      'nurse.stat.activePatients': 'ಸಕ್ರಿಯ ರೋಗಿಗಳು',
      'nurse.stat.pendingTasks': 'ಬಾಕಿ ಉಳಿದಿರುವ ಕಾರ್ಯಗಳು',
      'nurse.tasks.heading': 'ಸಕ್ರಿಯ ಕಾರ್ಯಗಳು',
      'nurse.tasks.none': 'ಯಾವುದೇ ಬಾಕಿ ಉಳಿದಿರುವ ಕಾರ್ಯಗಳಿಲ್ಲ - ಎಲ್ಲವೂ ಸ್ಪಷ್ಟವಾಗಿದೆ!',
      'nurse.tasks.urgent': 'ತುರ್ತು',
      'nurse.patients.heading': 'ಸಕ್ರಿಯ ರೋಗಿಯ ನಿಯೋಜನೆಗಳು',
      'nurse.patients.none': 'ಯಾವುದೇ ಸಕ್ರಿಯ ರೋಗಿಗಳ ನಿಯೋಜನೆಗಳಿಲ್ಲ.',
      'nurse.shifts.heading': 'ಮುಂಬರುವ ಶಿಫ್ಟ್‌ಗಳು',
      'nurse.shifts.none': 'ಮುಂಬರುವ ಶಿಫ್ಟ್‌ಗಳನ್ನು ನಿಗದಿಪಡಿಸಲಾಗಿಲ್ಲ.',
      'nurse.perf.heading': 'ಇತ್ತೀಚಿನ ಕಾರ್ಯಕ್ಷಮತೆಯ ವಿಮರ್ಶೆ',
      'nurse.perf.none': 'ಯಾವುದೇ ಕಾರ್ಯಕ್ಷಮತೆಯ ವಿಮರ್ಶೆಗಳನ್ನು ಇನ್ನೂ ದಾಖಲಿಸಲಾಗಿಲ್ಲ.',
      'nurse.perf.period': 'ಅವಧಿ',
      'nurse.perf.overall': 'ಒಟ್ಟಾರೆ ರೇಟಿಂಗ್',
      'nurse.perf.patientCare': 'ರೋಗಿಗಳ ಆರೈಕೆ',
      'nurse.perf.satisfaction': 'ರೋಗಿಯ ತೃಪ್ತಿ',
      'nurse.perf.tasksCompleted': 'ಕಾರ್ಯಗಳು ಪೂರ್ಣಗೊಂಡಿವೆ',
      'nurse.perf.onTime': 'ಸಮಯಕ್ಕೆ ಶೇ.',
      'nurse.profile.regNum': 'ನೋಂದಣಿ ಸಂಖ್ಯೆ',
      'nurse.profile.council': 'ನರ್ಸಿಂಗ್ ಕೌನ್ಸಿಲ್',
      'nurse.profile.licVerified': 'ಪರವಾನಗಿ ಪರಿಶೀಲಿಸಲಾಗಿದೆ',
      'nurse.profile.profileVerified': 'ಪ್ರೊಫೈಲ್ ಪರಿಶೀಲಿಸಲಾಗಿದೆ',
      'nurse.profile.authority': 'ಪರವಾನಗಿ ಪ್ರಾಧಿಕಾರ',
      'nurse.profile.licenseFrom': 'ಪರವಾನಗಿ ಮಾನ್ಯವಾಗಿದೆ',
      'nurse.profile.licenseUntil': 'ವರೆಗೆ ಪರವಾನಗಿ ಮಾನ್ಯವಾಗಿರುತ್ತದೆ',
      'nurse.profile.maxHours': 'ಗರಿಷ್ಠ ಗಂಟೆಗಳು/ವಾರ',
      'nurse.profile.experience': 'ಅನುಭವ',
      'nurse.profile.telehealth': 'ಟೆಲಿಹೆಲ್ತ್',
      'nurse.profile.homeVisits': 'ಮನೆ ಭೇಟಿಗಳು',
      'records.title': 'ವೈದ್ಯಕೀಯ ದಾಖಲೆಗಳು',
      'records.col.num': '#',
      'records.col.date': 'ದಿನಾಂಕ',
      'records.col.patient': 'ರೋಗಿ',
      'records.col.doctor': 'ಡಾಕ್ಟರ್',
      'records.col.title': 'ಶೀರ್ಷಿಕೆ / ಮುಖ್ಯ ದೂರು',
      'records.col.type': 'ಟೈಪ್ ಮಾಡಿ',
      'records.col.diagnosis': 'ರೋಗನಿರ್ಣಯ',
      'records.col.notes': 'ಕ್ಲಿನಿಕಲ್ ಟಿಪ್ಪಣಿಗಳು',
      'records.col.voice': 'ಧ್ವನಿ ಟಿಪ್ಪಣಿ',
      'records.col.vitals': 'ವೈಟಲ್ಸ್',
      'records.col.labs': 'ಲ್ಯಾಬ್ ವರದಿಗಳು',
      'records.col.rx': 'ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್',
      'records.col.ai': 'AI ಸಾರಾಂಶ',
      'records.col.meds': 'ಔಷಧಿಗಳು',
      'records.filter.patient': 'ರೋಗಿಯ ID ಮೂಲಕ ಫಿಲ್ಟರ್ ಮಾಡಿ',
      'records.filter.patientName': 'ರೋಗಿಯ ಹೆಸರು',
      'records.noRecords': 'ಯಾವುದೇ ದಾಖಲೆಗಳು ಕಂಡುಬಂದಿಲ್ಲ.',
      'appt.title': 'ನೇಮಕಾತಿಗಳು',
      'appt.tab.list': 'ನೇಮಕಾತಿಗಳ ಪಟ್ಟಿ',
      'appt.tab.book': 'ಪುಸ್ತಕ ನೇಮಕಾತಿ',
      'appt.tab.calendar': 'ಕ್ಯಾಲೆಂಡರ್',
      'appt.book.provider': 'ಒದಗಿಸುವವರನ್ನು ಆಯ್ಕೆಮಾಡಿ',
      'appt.book.date': 'ನೇಮಕಾತಿ ದಿನಾಂಕ',
      'appt.book.type': 'ಟೈಪ್ ಮಾಡಿ',
      'appt.book.reason': 'ಕಾರಣ',
      'appt.book.submit': 'ಪುಸ್ತಕ ನೇಮಕಾತಿ',
      'appt.col.date': 'ದಿನಾಂಕ ಮತ್ತು ಸಮಯ',
      'appt.col.provider': 'ಒದಗಿಸುವವರು',
      'appt.col.type': 'ಟೈಪ್ ಮಾಡಿ',
      'appt.col.reason': 'ಕಾರಣ',
      'appt.col.status': 'ಸ್ಥಿತಿ',
      'appt.col.actions': 'ಕ್ರಿಯೆಗಳು',
      'appt.noAppts': 'ಯಾವುದೇ ನೇಮಕಾತಿಗಳು ಕಂಡುಬಂದಿಲ್ಲ.',
      'geoAdmin.title': 'ಜಿಯೋಮೆಡಿಕೊ ನಿರ್ವಾಹಕ',
      'geoAdmin.subtitle': 'ರೂಟ್ ನಿರ್ವಾಹಕರು - ಪೂರ್ಣ ವೇದಿಕೆ ನಿಯಂತ್ರಣ',
      'geoAdmin.tab.overview': 'ಪ್ಲಾಟ್‌ಫಾರ್ಮ್ ಅವಲೋಕನ',
      'geoAdmin.tab.hospitals': 'ಆಸ್ಪತ್ರೆಗಳು',
      'geoAdmin.tab.doctors': 'ವೈದ್ಯರು',
      'geoAdmin.tab.demos': 'ಡೆಮೊ ವಿನಂತಿಗಳು',
      'geoAdmin.stat.hospitals': 'ಆಸ್ಪತ್ರೆಗಳು ಆನ್‌ಬೋರ್ಡ್',
      'geoAdmin.stat.doctors': 'ವೈದ್ಯರು ಆನ್‌ಬೋರ್ಡ್‌ಗೆ ಬಂದರು',
      'geoAdmin.stat.patients': 'ರೋಗಿಗಳು ನೋಂದಾಯಿಸಲಾಗಿದೆ',
      'geoAdmin.stat.totalAppt': 'ಒಟ್ಟು ನೇಮಕಾತಿಗಳು',
      'geoAdmin.stat.apptServed': 'ನೇಮಕಾತಿಗಳನ್ನು ಪೂರೈಸಲಾಗಿದೆ',
      'geoAdmin.stat.demoReqs': 'ಡೆಮೊ ವಿನಂತಿಗಳು',
      'geoAdmin.overview.summary': 'ವೇದಿಕೆಯ ಸಾರಾಂಶ',
      'geoAdmin.overview.geoTitle': 'ಜಿಯೋಮೆಡಿಕೋ ಅವಲೋಕನ',
      'geoAdmin.overview.desc': 'ಜಿಯೋಮೆಡಿಕೋ ಆಸ್ಪತ್ರೆಗಳು, ವೈದ್ಯರು ಮತ್ತು ರೋಗಿಗಳನ್ನು ಸಂಪರ್ಕಿಸುವ ಏಕೀಕೃತ ಆರೋಗ್ಯ ವೇದಿಕೆಯಾಗಿದೆ. ರೂಟ್ ನಿರ್ವಾಹಕರಾಗಿ, ನೀವು ಎಲ್ಲಾ ಮಾಡ್ಯೂಲ್‌ಗಳ ಮೇಲೆ ಸಂಪೂರ್ಣ ನಿಯಂತ್ರಣವನ್ನು ಹೊಂದಿರುತ್ತೀರಿ.',
      'geoAdmin.overview.capabilities': 'ನಿರ್ವಾಹಕ ಸಾಮರ್ಥ್ಯಗಳು',
      'geoAdmin.hospital.col.name': 'ಆಸ್ಪತ್ರೆ',
      'geoAdmin.hospital.col.email': 'ಇಮೇಲ್',
      'geoAdmin.hospital.col.phone': 'ಫೋನ್',
      'geoAdmin.hospital.col.address': 'ವಿಳಾಸ',
      'geoAdmin.hospital.col.license': 'ಪರವಾನಗಿ #',
      'geoAdmin.hospital.col.status': 'ಸ್ಥಿತಿ',
      'geoAdmin.hospital.col.actions': 'ಕ್ರಿಯೆಗಳು',
      'geoAdmin.hospital.none': 'ಯಾವುದೇ ಆಸ್ಪತ್ರೆಗಳು ಕಂಡುಬಂದಿಲ್ಲ.',
      'geoAdmin.doctor.col.name': 'ಹೆಸರು',
      'geoAdmin.doctor.col.email': 'ಇಮೇಲ್',
      'geoAdmin.doctor.col.specialization': 'ವಿಶೇಷತೆ',
      'geoAdmin.doctor.col.license': 'ಪರವಾನಗಿ #',
      'geoAdmin.doctor.col.fee': 'ಸಲಹಾ ಶುಲ್ಕ',
      'geoAdmin.doctor.col.address': 'ವಿಳಾಸ',
      'geoAdmin.doctor.col.status': 'ಸ್ಥಿತಿ',
      'geoAdmin.doctor.col.actions': 'ಕ್ರಿಯೆಗಳು',
      'geoAdmin.doctor.none': 'ವೈದ್ಯರು ಕಂಡುಬಂದಿಲ್ಲ.',
      'geoAdmin.demo.col.name': 'ಹೆಸರು',
      'geoAdmin.demo.col.email': 'ಇಮೇಲ್',
      'geoAdmin.demo.col.phone': 'ಫೋನ್',
      'geoAdmin.demo.col.org': 'ಸಂಸ್ಥೆ',
      'geoAdmin.demo.col.role': 'ಪಾತ್ರ',
      'geoAdmin.demo.col.message': 'ಸಂದೇಶ',
      'geoAdmin.demo.col.submitted': 'ಸಲ್ಲಿಸಲಾಗಿದೆ',
      'geoAdmin.demo.col.status': 'ಸ್ಥಿತಿ',
      'geoAdmin.demo.none': 'ಇನ್ನೂ ಯಾವುದೇ ಡೆಮೊ ವಿನಂತಿಗಳಿಲ್ಲ.',
      'geoAdmin.edit.newPassword': 'ಹೊಸ ಪಾಸ್ವರ್ಡ್',
      'geoAdmin.edit.reset': 'ಮರುಹೊಂದಿಸಿ',
      'geoAdmin.edit.pwdMin8': 'ಪಾಸ್ವರ್ಡ್ ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳಾಗಿರಬೇಕು',
      'hospitalAdmin.title': 'ಆಸ್ಪತ್ರೆ ಆಡಳಿತ',
      'hospitalAdmin.tab.overview': 'ಅವಲೋಕನ',
      'hospitalAdmin.tab.departments': 'ಇಲಾಖೆಗಳು',
      'hospitalAdmin.tab.staff': 'ಸಿಬ್ಬಂದಿ',
      'hospitalAdmin.tab.beds': 'ಹಾಸಿಗೆ ನಿರ್ವಹಣೆ',
      'hospitalAdmin.tab.appointments': 'ನೇಮಕಾತಿಗಳು',
      'hospitalAdmin.tab.billing': 'ಬಿಲ್ಲಿಂಗ್',
      'hospitalAdmin.stat.departments': 'ಇಲಾಖೆಗಳು',
      'hospitalAdmin.stat.staff': 'ಸಿಬ್ಬಂದಿ ಸದಸ್ಯರು',
      'hospitalAdmin.stat.beds': 'ಒಟ್ಟು ಹಾಸಿಗೆಗಳು',
      'hospitalAdmin.stat.appointments': 'ನೇಮಕಾತಿಗಳು',
      'hospitalAdmin.subtitle': 'ನಿಮ್ಮ ಆಸ್ಪತ್ರೆಗಾಗಿ ವಿಭಾಗಗಳನ್ನು ನಿರ್ವಹಿಸಿ.',
      'hospitalAdmin.linkedDepts': 'ಸಂಬಂಧಿತ ಇಲಾಖೆಗಳು',
      'hospitalAdmin.noLinked': 'ಯಾವುದೇ ಇಲಾಖೆಗಳನ್ನು ಇನ್ನೂ ಲಿಂಕ್ ಮಾಡಲಾಗಿಲ್ಲ.',
      'hospitalAdmin.assignStaff': 'ಇಲಾಖೆಗಳಿಗೆ ವೈದ್ಯರು/ದಾದಿಯರನ್ನು ನಿಯೋಜಿಸಿ',
      'hospitalAdmin.col.name': 'ಹೆಸರು',
      'hospitalAdmin.col.type': 'ಟೈಪ್ ಮಾಡಿ',
      'hospitalAdmin.col.email': 'ಇಮೇಲ್',
      'hospitalAdmin.col.phone': 'ಫೋನ್',
      'hospitalAdmin.col.dept': 'ಇಲಾಖೆ',
      'hospitalAdmin.col.schedule': 'ವೇಳಾಪಟ್ಟಿ',
      'hospitalAdmin.noStaff': 'ಯಾವುದೇ ವೈದ್ಯರು ಅಥವಾ ದಾದಿಯರು ಕಂಡುಬಂದಿಲ್ಲ.',
      'hospitalAdmin.unassigned': 'ನಿಯೋಜಿಸಲಾಗಿಲ್ಲ',
      'hospitalAdmin.chip.doctor': 'ಡಾಕ್ಟರ್',
      'hospitalAdmin.chip.nurse': 'ನರ್ಸ್',
      'hospitalAdmin.linkExisting': 'ಲಿಂಕ್ ಅಸ್ತಿತ್ವದಲ್ಲಿರುವ ಇಲಾಖೆ',
      'hospitalAdmin.linkBtn': 'ಲಿಂಕ್',
      'hospitalAdmin.createDept': 'ವಿಭಾಗವನ್ನು ರಚಿಸಿ ಮತ್ತು ಲಿಂಕ್ ಮಾಡಿ',
      'hospitalAdmin.deptCreds': 'ಇಲಾಖೆಯ ರುಜುವಾತುಗಳನ್ನು ರಚಿಸಿ',
      'hospitalAdmin.createPortalUser': 'ಪೋರ್ಟಲ್ ಬಳಕೆದಾರರನ್ನು ರಚಿಸಿ',
      'hospitalAdmin.dialog.schedule': 'ಕೆಲಸದ ವೇಳಾಪಟ್ಟಿಯನ್ನು ಹೊಂದಿಸಿ',
      'hospitalAdmin.dialog.saveSchedule': 'ವೇಳಾಪಟ್ಟಿಯನ್ನು ಉಳಿಸಿ',
      'hospitalAdmin.dialog.configureBeds': 'ಹಾಸಿಗೆಗಳನ್ನು ಕಾನ್ಫಿಗರ್ ಮಾಡಿ',
      'hospitalAdmin.dialog.addBedType': '+ ಹಾಸಿಗೆಯ ಪ್ರಕಾರವನ್ನು ಸೇರಿಸಿ',
      'hospitalAdmin.dialog.saveBeds': 'ಹಾಸಿಗೆಗಳನ್ನು ಉಳಿಸಿ',
      'hosp.hero.tag': 'ಆಸ್ಪತ್ರೆ ಮತ್ತು ಮಲ್ಟಿಸ್ಪೆಷಾಲಿಟಿ ನೆಟ್‌ವರ್ಕ್',
      'hosp.hero.title': 'ನಿಮ್ಮ ಸಂಪೂರ್ಣ ಆಸ್ಪತ್ರೆಯನ್ನು ಒಂದೇ ವೇದಿಕೆಯಲ್ಲಿ ಚಲಾಯಿಸಿ',
      'hosp.hero.sub': 'ನಿಮಿಷಗಳಲ್ಲಿ ರೋಗಿಗಳನ್ನು ಆನ್‌ಬೋರ್ಡ್ ಮಾಡಿ, ವೈದ್ಯರನ್ನು ನಿಯೋಜಿಸಿ, ವಿಭಾಗಗಳಾದ್ಯಂತ ಹಾಸಿಗೆಗಳನ್ನು ನಿರ್ವಹಿಸಿ ಮತ್ತು ಆರೈಕೆಯನ್ನು \u2014 ಒಂದೇ ಏಕೀಕೃತ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ನಿಂದ ತಲುಪಿಸಿ.',
      'hosp.hero.cta': 'ನಿಮ್ಮ ಆಸ್ಪತ್ರೆಯನ್ನು ನೋಂದಾಯಿಸಿ',
      'hosp.hero.signin': 'ಸೈನ್ ಇನ್ ಮಾಡಿ',
      'hosp.workflow.title': 'ಇದು ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ',
      'hosp.workflow.sub': 'ಆಸ್ಪತ್ರೆಯ ಸೆಟಪ್‌ನಿಂದ ರೋಗಿಯ ಡಿಸ್ಚಾರ್ಜ್ \u2014 ವರೆಗೆ ಒಂದೇ ಸಂಪರ್ಕಿತ ಕೆಲಸದ ಹರಿವಿನ ಪ್ರತಿ ಹಂತ.',
      'hosp.journey.title': 'ರೋಗಿಯ ಪ್ರಯಾಣ \u2014 ಉದಾಹರಣೆ',
      'hosp.features.title': 'ನಿಮ್ಮ ಆಸ್ಪತ್ರೆಗೆ ಅಗತ್ಯವಿರುವ ಎಲ್ಲವೂ',
      'hosp.features.sub': 'ಮಲ್ಟಿಸ್ಪೆಷಾಲಿಟಿ ಆಸ್ಪತ್ರೆಗಳು, ಚಿಕಿತ್ಸಾಲಯಗಳು ಮತ್ತು ಎಲ್ಲಾ ಗಾತ್ರದ ನರ್ಸಿಂಗ್ ಹೋಂಗಳಿಗಾಗಿ ನಿರ್ಮಿಸಲಾಗಿದೆ.',
      'hosp.dept.title': 'ಇಲಾಖೆ ವ್ಯಾಪ್ತಿ',
      'hosp.dept.sub': 'ಪ್ರತಿ ವಿಭಾಗವನ್ನು ಅದರ ಸ್ವಂತ ಬೆಡ್ ಪೂಲ್, ಸಿಬ್ಬಂದಿ ರೋಸ್ಟರ್ ಮತ್ತು ವೇಳಾಪಟ್ಟಿ ನಿಯಮಗಳೊಂದಿಗೆ ಕಾನ್ಫಿಗರ್ ಮಾಡಿ.',
      'hosp.portal.title': 'ಈಗಾಗಲೇ ಖಾತೆ ಹೊಂದಿರುವಿರಾ?',
      'hosp.portal.sub': 'ಆಸ್ಪತ್ರೆ ನಿರ್ವಾಹಕರು ಮತ್ತು ಪ್ರತ್ಯೇಕ ವಿಭಾಗಗಳು ಪ್ರತ್ಯೇಕವಾಗಿ ಸೈನ್ ಇನ್ ಮಾಡಿ.',
      'hosp.portal.adminTitle': 'ಆಸ್ಪತ್ರೆ ಅಡ್ಮಿನ್',
      'hosp.portal.adminDesc': 'ವಿಭಾಗಗಳು, ಹಾಸಿಗೆಗಳು, ವೈದ್ಯರು, ದಾದಿಯರು ಮತ್ತು ನಿಮ್ಮ ಸಂಪೂರ್ಣ ಆಸ್ಪತ್ರೆ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಅನ್ನು ನಿರ್ವಹಿಸಲು ಲಾಗ್ ಇನ್ ಮಾಡಿ.',
      'hosp.portal.adminBtn': 'ಆಸ್ಪತ್ರೆ ನಿರ್ವಾಹಕ ಲಾಗಿನ್',
      'hosp.portal.deptTitle': 'ಇಲಾಖೆ ಲಾಗಿನ್',
      'hosp.portal.deptDesc': 'ಇಲಾಖೆಯ ಪೋರ್ಟಲ್ ಅನ್ನು ನೇರವಾಗಿ ಪ್ರವೇಶಿಸಲು ನಿಮ್ಮ ಆಸ್ಪತ್ರೆ ಮತ್ತು ನಂತರ ನಿಮ್ಮ ವಿಭಾಗವನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
      'hosp.portal.selectHosp': 'ಆಸ್ಪತ್ರೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ',
      'hosp.portal.selectDept': 'ವಿಭಾಗವನ್ನು ಆಯ್ಕೆಮಾಡಿ',
      'hosp.portal.loading': 'ಲೋಡ್ ಆಗುತ್ತಿದೆ\u2026',
      'hosp.portal.gotoBtn': 'ಇಲಾಖೆಯ ಪೋರ್ಟಲ್‌ಗೆ ಹೋಗಿ',
      'hosp.portal.newDept': 'ಹೊಸ ಇಲಾಖೆ?',
      'hosp.portal.regHere': 'ಇಲ್ಲಿ ನೋಂದಾಯಿಸಿ',
      'hosp.form.title': 'ನಿಮ್ಮ ಆಸ್ಪತ್ರೆಯನ್ನು ನೋಂದಾಯಿಸಿ',
      'hosp.form.sub': 'ನಿಮ್ಮ ಆಸ್ಪತ್ರೆ ಖಾತೆಯನ್ನು ರಚಿಸಿ. ನಮ್ಮ ತಂಡವು ಒಂದು ವ್ಯವಹಾರ ದಿನದೊಳಗೆ ಅದನ್ನು ಪರಿಶೀಲಿಸುತ್ತದೆ ಮತ್ತು ಸಕ್ರಿಯಗೊಳಿಸುತ್ತದೆ.',
      'hosp.form.name': 'ಆಸ್ಪತ್ರೆ / ಕ್ಲಿನಿಕ್ ಹೆಸರು',
      'hosp.form.contact': 'ಸಂಪರ್ಕ ವ್ಯಕ್ತಿಯ ಹೆಸರು',
      'hosp.form.email': 'ಕೆಲಸದ ಇಮೇಲ್',
      'hosp.form.phone': 'ದೂರವಾಣಿ ಸಂಖ್ಯೆ',
      'hosp.form.regNo': 'ಆಸ್ಪತ್ರೆ ನೋಂದಣಿ / NABH ಸಂ.',
      'hosp.form.address': 'ಆಸ್ಪತ್ರೆಯ ವಿಳಾಸ',
      'hosp.form.years': 'ಕಾರ್ಯಾಚರಣೆಯಲ್ಲಿ ವರ್ಷಗಳು',
      'hosp.form.services': 'ಇಲಾಖೆಗಳು / ಸೇವೆಗಳನ್ನು ನೀಡಲಾಗುತ್ತದೆ',
      'hosp.form.password': 'ಪಾಸ್ವರ್ಡ್',
      'hosp.form.passwordHint': 'ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳು',
      'hosp.form.confirm': 'ಪಾಸ್ವರ್ಡ್ ಅನ್ನು ದೃಢೀಕರಿಸಿ',
      'hosp.form.submit': 'ಆಸ್ಪತ್ರೆ ಖಾತೆಯನ್ನು ರಚಿಸಿ',
      'hosp.form.creating': 'ಖಾತೆಯನ್ನು ರಚಿಸಲಾಗುತ್ತಿದೆ\u2026',
      'hosp.form.success.title': 'ಖಾತೆಯನ್ನು ರಚಿಸಲಾಗಿದೆ \u2014 ಬಾಕಿ ಉಳಿದಿರುವ ಅನುಮೋದನೆ',
      'hosp.form.backHome': 'ಮನೆಗೆ ಹಿಂತಿರುಗಿ',
      'hosp.form.alreadyReg': 'ಈಗಾಗಲೇ ನೋಂದಾಯಿಸಲಾಗಿದೆಯೇ?',
      'hosp.form.signinLink': 'ಇಲ್ಲಿ ಸೈನ್ ಇನ್ ಮಾಡಿ',
      'hosp.step0.label': 'ಆಸ್ಪತ್ರೆ ನೋಂದಣಿ ಮತ್ತು ಸೆಟಪ್',
      'hosp.step0.desc': 'ವೇದಿಕೆಯಲ್ಲಿ ನಿಮ್ಮ ಆಸ್ಪತ್ರೆಯನ್ನು ನೋಂದಾಯಿಸಿ. ವಿಭಾಗಗಳನ್ನು ಕಾನ್ಫಿಗರ್ ಮಾಡಿ (ICU, OPD, ತುರ್ತು, ಶಸ್ತ್ರಚಿಕಿತ್ಸೆ, ಇತ್ಯಾದಿ), ಹಾಸಿಗೆ ಸಾಮರ್ಥ್ಯಗಳನ್ನು ಹೊಂದಿಸಿ ಮತ್ತು ನೀವು ಒದಗಿಸುವ ಸೇವೆಗಳನ್ನು ವ್ಯಾಖ್ಯಾನಿಸಿ \u2014 ಒಂದು ನಿರ್ವಾಹಕ ಫಲಕದಿಂದ.',
      'hosp.step1.label': 'ಹೊಸ ರೋಗಿಯ ಮೇಲೆ',
      'hosp.step1.desc': 'ವಾಕ್-ಇನ್ ಅಥವಾ ಉಲ್ಲೇಖಿಸಿದ ರೋಗಿಗಳನ್ನು ಸೆಕೆಂಡುಗಳಲ್ಲಿ ನೋಂದಾಯಿಸಲಾಗುತ್ತದೆ. ಜನಸಂಖ್ಯಾಶಾಸ್ತ್ರ, ವಿಮೆ, ABHA ಸಂಖ್ಯೆ ಮತ್ತು ವೈದ್ಯಕೀಯ ಇತಿಹಾಸವನ್ನು ಸೆರೆಹಿಡಿಯಿರಿ. ವಿಶಿಷ್ಟ ರೋಗಿಯ ID ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಉತ್ಪತ್ತಿಯಾಗುತ್ತದೆ.',
      'hosp.step2.label': 'ಸಹಾಯಕ ವೈದ್ಯರು / ಪೂರೈಕೆದಾರರು',
      'hosp.step2.desc': 'ಸರಿಯಾದ ವೈದ್ಯರು ಅಥವಾ ತಜ್ಞರಿಗೆ ರೋಗಿಗಳನ್ನು ನಿಯೋಜಿಸಿ. ನಿಮ್ಮ ಆಸ್ಪತ್ರೆಗೆ ಲಿಂಕ್ ಮಾಡಲಾದ ವೈದ್ಯರು ಸಮಾಲೋಚನೆ ವೇಳಾಪಟ್ಟಿಗಳು ಮತ್ತು ಇಲಾಖೆಯ ಕಾರ್ಯಯೋಜನೆಗಳೊಂದಿಗೆ ಪೂರೈಕೆದಾರರ ಡೈರೆಕ್ಟರಿಯಲ್ಲಿ ಕಾಣಿಸಿಕೊಳ್ಳುತ್ತಾರೆ.',
      'hosp.step3.label': 'ವೇಳಾಪಟ್ಟಿ ಮತ್ತು ಸೇವೆಯನ್ನು ಒದಗಿಸಿ',
      'hosp.step3.desc': 'OPD ಅಥವಾ ಒಳರೋಗಿ ನೇಮಕಾತಿಗಳನ್ನು ಕಾಯ್ದಿರಿಸಿ, ಹಾಸಿಗೆಗಳನ್ನು ನಿಯೋಜಿಸಿ ಮತ್ತು ನೈಜ-ಸಮಯದ ಲಭ್ಯತೆಯನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ. ವೈದ್ಯರು ರೋಗಿಗಳ ಇತಿಹಾಸವನ್ನು ಪ್ರವೇಶಿಸುತ್ತಾರೆ, ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್‌ಗಳನ್ನು ಬರೆಯುತ್ತಾರೆ ಮತ್ತು ಅದೇ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ನಿಂದ ಲ್ಯಾಬ್ ಪರೀಕ್ಷೆಗಳನ್ನು ಆದೇಶಿಸುತ್ತಾರೆ.',
      'hosp.step4.label': 'ವಿಸರ್ಜನೆ ಮತ್ತು ಅನುಸರಣೆ',
      'hosp.step4.desc': 'ರೋಗನಿರ್ಣಯ, ಔಷಧಿಗಳು ಮತ್ತು ಅನುಸರಣಾ ಸೂಚನೆಗಳೊಂದಿಗೆ ಡಿಸ್ಚಾರ್ಜ್ ಸಾರಾಂಶಗಳನ್ನು ರಚಿಸಿ. ಹಾಸಿಗೆಗಳು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಬಿಡುಗಡೆಯಾಗುತ್ತವೆ. ರೋಗಿಗಳು ಡಿಸ್ಚಾರ್ಜ್ ಟಿಪ್ಪಣಿಗಳು ಮತ್ತು ಮುಂದಿನ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ನೊಂದಿಗೆ SMS/ಇಮೇಲ್ ಅನ್ನು ಸ್ವೀಕರಿಸುತ್ತಾರೆ.',
      'hosp.feat0.title': 'ರಿಯಲ್-ಟೈಮ್ ಬೆಡ್ ಮ್ಯಾನೇಜ್ಮೆಂಟ್',
      'hosp.feat0.desc': 'ಎಲ್ಲಾ ವಿಭಾಗಗಳಲ್ಲಿ ಹಾಸಿಗೆಯ ಲಭ್ಯತೆಯನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ \u2014 ಸಾಮಾನ್ಯ, ಐಸಿಯು, ಎಚ್‌ಡಿಯು, ಐಸೋಲೇಶನ್, ಪೀಡಿಯಾಟ್ರಿಕ್ \u2014 ಮತ್ತು ಒಂದೇ ಕ್ಲಿಕ್‌ನಲ್ಲಿ ರೋಗಿಗಳನ್ನು ಒಪ್ಪಿಕೊಳ್ಳಿ ಅಥವಾ ವರ್ಗಾಯಿಸಿ.',
      'hosp.feat1.title': 'ಡಾಕ್ಟರ್ ಮತ್ತು ನರ್ಸ್ ನಿಯೋಜನೆ',
      'hosp.feat1.desc': 'ಇಲಾಖೆಗಳಿಗೆ ವೈದ್ಯರನ್ನು ಲಿಂಕ್ ಮಾಡಿ ಮತ್ತು ಶಿಫ್ಟ್ ವೇಳಾಪಟ್ಟಿಗಳನ್ನು ವ್ಯಾಖ್ಯಾನಿಸಿ. ನರ್ಸಿಂಗ್ ಸಿಬ್ಬಂದಿ ರೋಸ್ಟರ್‌ಗಳು, ಅರ್ಹತೆಗಳು ಮತ್ತು ಕೆಲಸದ ಹೊರೆ ವಿತರಣೆಗಳನ್ನು ನಿರ್ವಹಿಸಿ.',
      'hosp.feat2.title': 'ಎಲೆಕ್ಟ್ರಾನಿಕ್ ವೈದ್ಯಕೀಯ ದಾಖಲೆಗಳು',
      'hosp.feat2.desc': 'ಪ್ರತಿ ಸಮಾಲೋಚನೆ, ರೋಗನಿರ್ಣಯ, ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್ ಮತ್ತು ಲ್ಯಾಬ್ ಫಲಿತಾಂಶವನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಸಂಗ್ರಹಿಸಲಾಗುತ್ತದೆ ಮತ್ತು ಅಧಿಕೃತ ಪೂರೈಕೆದಾರರಿಗೆ ತಕ್ಷಣವೇ ಪ್ರವೇಶಿಸಬಹುದು.',
      'hosp.feat3.title': 'ಇಂಟಿಗ್ರೇಟೆಡ್ ಲ್ಯಾಬ್ ಆರ್ಡರ್ಸ್',
      'hosp.feat3.desc': 'ಲ್ಯಾಬ್ ಪರೀಕ್ಷಾ ವಿನಂತಿಗಳನ್ನು ನೇರವಾಗಿ ಸಂಪರ್ಕಿತ ಡಯಾಗ್ನೋಸ್ಟಿಕ್ ಲ್ಯಾಬ್‌ಗಳಿಗೆ ಕಳುಹಿಸಿ. ಹಸ್ತಚಾಲಿತ ಅಪ್‌ಲೋಡ್‌ಗಳಿಲ್ಲದೆ ಫಲಿತಾಂಶಗಳು ರೋಗಿಯ ದಾಖಲೆಗೆ ಹಿಂತಿರುಗುತ್ತವೆ.',
      'hosp.feat4.title': 'ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ವರದಿ ಮಾಡುವಿಕೆ',
      'hosp.feat4.desc': 'ಒಂದೇ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ನಿಂದ ರೋಗಿಗಳ ಥ್ರೋಪುಟ್, ಬೆಡ್ ಆಕ್ಯುಪೆನ್ಸಿ, ಇಲಾಖೆಯ ಕಾರ್ಯಕ್ಷಮತೆ, ಆದಾಯ ಮತ್ತು ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ನೋ-ಶೋ ದರಗಳನ್ನು ಮೇಲ್ವಿಚಾರಣೆ ಮಾಡಿ.',
      'hosp.feat5.title': 'ಅನುಸರಣೆ ಮತ್ತು ಆಡಿಟ್ ಟ್ರಯಲ್',
      'hosp.feat5.desc': 'ಪ್ರತಿ ಕ್ರಿಯೆಯನ್ನು ಟೈಮ್‌ಸ್ಟ್ಯಾಂಪ್ ಮಾಡಲಾಗಿದೆ ಮತ್ತು ಬಳಕೆದಾರರು \u2014 NABH, HIPAA ಮತ್ತು ಸ್ಥಳೀಯ ನಿಯಂತ್ರಕ ಆಡಿಟ್ ಅವಶ್ಯಕತೆಗಳನ್ನು ಪೂರೈಸುತ್ತಾರೆ.',
      'hosp.dept0.label': 'ಒಪಿಡಿ',
      'hosp.dept0.desc': 'ಹೊರರೋಗಿಗಳ ಸಮಾಲೋಚನೆಗಳು ಮತ್ತು ಅನುಸರಣೆಗಳನ್ನು ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಸ್ಲಾಟ್‌ಗಳ ಮೂಲಕ ನಿರ್ವಹಿಸಲಾಗುತ್ತದೆ.',
      'hosp.dept1.label': 'ತುರ್ತು ಪರಿಸ್ಥಿತಿ',
      'hosp.dept1.desc': 'ನಿರ್ಣಾಯಕ ಹಂತಗಳೊಂದಿಗೆ ವಾಕ್-ಇನ್ ಚಿಕಿತ್ಸೆಯ ಸರದಿ ನಿರ್ಧಾರದ ಸರತಿ ಸಾಲು: ಕಡಿಮೆ \u2192 ನಿರ್ಣಾಯಕ.',
      'hosp.dept2.label': 'IPD / ವಾರ್ಡ್‌ಗಳು',
      'hosp.dept2.desc': 'ಒಳರೋಗಿಗಳ ಪ್ರವೇಶ, ಹಾಸಿಗೆ ನಿಯೋಜನೆ ಮತ್ತು ದೈನಂದಿನ ಸುತ್ತಿನ ದಾಖಲಾತಿ.',
      'hosp.dept3.label': 'ICU / HDU',
      'hosp.dept3.desc': 'ಪ್ರತ್ಯೇಕವಾದ ಬೆಡ್ ಪೂಲ್‌ಗಳು ಮತ್ತು ಶುಶ್ರೂಷಾ ಎಚ್ಚರಿಕೆಗಳೊಂದಿಗೆ ಹೆಚ್ಚಿನ ತೀಕ್ಷ್ಣತೆಯ ಮೇಲ್ವಿಚಾರಣೆ.',
      'hosp.dept4.label': 'ಶಸ್ತ್ರಚಿಕಿತ್ಸೆ',
      'hosp.dept4.desc': 'OT ಶೆಡ್ಯೂಲಿಂಗ್, ಪ್ರಿ-ಆಪ್ ಚೆಕ್‌ಲಿಸ್ಟ್‌ಗಳು ಮತ್ತು ಪೋಸ್ಟ್-ಆಪ್ ರಿಕವರಿ ಟ್ರ್ಯಾಕಿಂಗ್.',
      'hosp.dept5.label': 'ಔಷಧಾಲಯ',
      'hosp.dept5.desc': 'ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್ ಪೂರೈಸುವಿಕೆಯು ಡಿಸ್ಚಾರ್ಜ್ ಮತ್ತು ಹೊರರೋಗಿ ಆದೇಶಗಳಿಗೆ ಲಿಂಕ್ ಮಾಡಲಾಗಿದೆ.',
      'hosp.eco.patients': 'ರೋಗಿಗಳು',
      'hosp.eco.referring': 'ವೈದ್ಯರನ್ನು ಉಲ್ಲೇಖಿಸುವುದು',
      'hosp.eco.labs': 'ರೋಗನಿರ್ಣಯ ಪ್ರಯೋಗಾಲಯಗಳು',
      'hosp.eco.insurance': 'ವಿಮೆ / ಬಿಲ್ಲಿಂಗ್',
      'hosp.eco.yourHospital': 'ನಿಮ್ಮ ಆಸ್ಪತ್ರೆ',
      'lab.hero.tag': 'ಡಯಾಗ್ನೋಸ್ಟಿಕ್ ಲ್ಯಾಬ್ ಪಾಲುದಾರ ನೆಟ್‌ವರ್ಕ್',
      'lab.hero.title': 'ಮಾಡರ್ನ್ ಹೆಲ್ತ್‌ಕೇರ್‌ನ ಡಯಾಗ್ನೋಸ್ಟಿಕ್ಸ್ ಲೇಯರ್ ಅನ್ನು ಪವರ್ ಮಾಡಿ',
      'lab.hero.sub': 'ನಿಮ್ಮ ಲ್ಯಾಬ್ ಅನ್ನು ಆಸ್ಪತ್ರೆಗಳು, ಚಿಕಿತ್ಸಾಲಯಗಳು ಮತ್ತು ಪೂರೈಕೆದಾರರಿಗೆ ಸಂಪರ್ಕಿಸಿ \u2014 ಪರೀಕ್ಷಾ ಆದೇಶಗಳನ್ನು ಸ್ವಯಂಚಾಲಿತಗೊಳಿಸಿ, ಫಲಿತಾಂಶಗಳನ್ನು ತ್ವರಿತವಾಗಿ ತಲುಪಿಸಿ ಮತ್ತು ನಿಮ್ಮ ರೋಗನಿರ್ಣಯದ ನೆಟ್‌ವರ್ಕ್ ಅನ್ನು ಅಭಿವೃದ್ಧಿಪಡಿಸಿ.',
      'lab.hero.cta': 'ಲ್ಯಾಬ್ ಪಾಲುದಾರರಾಗಿ ಸೇರಿ',
      'lab.hero.demo': 'ಡೆಮೊಗೆ ವಿನಂತಿಸಿ',
      'lab.workflow.title': 'ಇದು ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ',
      'lab.workflow.sub': 'ಪರೀಕ್ಷೆಯ ಆದೇಶದಿಂದ ಫಲಿತಾಂಶದ ವಿತರಣೆಯವರೆಗೆ ನಾಲ್ಕು ತಡೆರಹಿತ ಹಂತಗಳಲ್ಲಿ.',
      'lab.features.title': 'ನಿಮ್ಮ ಲ್ಯಾಬ್‌ಗೆ ಅಗತ್ಯವಿರುವ ಎಲ್ಲವೂ',
      'lab.features.sub': 'ಆಧುನಿಕ ರೋಗನಿರ್ಣಯ ಪ್ರಯೋಗಾಲಯಗಳಿಗೆ ಉದ್ದೇಶ-ನಿರ್ಮಿತ ಉಪಕರಣಗಳು.',
      'lab.ecosystem.title': 'ಏಕೀಕರಣ ಪರಿಸರ ವ್ಯವಸ್ಥೆ',
      'lab.ecosystem.sub': 'ನಿಮ್ಮ ಲ್ಯಾಬ್ ಕ್ಲಿನಿಕಲ್ ವರ್ಕ್‌ಫ್ಲೋನ ಮಧ್ಯಭಾಗದಲ್ಲಿದೆ.',
      'lab.ecosystem.orders': 'ಪರೀಕ್ಷಾ ಆದೇಶಗಳು',
      'lab.ecosystem.results': 'ಫಲಿತಾಂಶಗಳು',
      'lab.ecosystem.yourLab': 'ನಿಮ್ಮ ಲ್ಯಾಬ್',
      'lab.status.title': 'ಪರೀಕ್ಷಾ ಸ್ಥಿತಿ ಜೀವನಚಕ್ರ',
      'lab.status.sub': 'ಪ್ರತಿ ಆರ್ಡರ್‌ಗೆ ನೈಜ-ಸಮಯದ ಪರೀಕ್ಷಾ ಟ್ರ್ಯಾಕಿಂಗ್.',
      'lab.form.title': 'ಲ್ಯಾಬ್ ಪಾಲುದಾರ ನೆಟ್‌ವರ್ಕ್‌ಗೆ ಸೇರಿ',
      'lab.form.sub': 'ಕೆಳಗೆ ನಿಮ್ಮ ಲ್ಯಾಬ್ ಖಾತೆಯನ್ನು ರಚಿಸಿ. ನಿಮ್ಮ ಖಾತೆಯನ್ನು ಒಂದು ವ್ಯವಹಾರ ದಿನದೊಳಗೆ ಪರಿಶೀಲಿಸಲಾಗುತ್ತದೆ ಮತ್ತು ಸಕ್ರಿಯಗೊಳಿಸಲಾಗುತ್ತದೆ.',
      'lab.form.name': 'ಲ್ಯಾಬ್ / ಸಂಸ್ಥೆಯ ಹೆಸರು',
      'lab.form.contact': 'ಸಂಪರ್ಕ ವ್ಯಕ್ತಿಯ ಹೆಸರು',
      'lab.form.email': 'ಕೆಲಸದ ಇಮೇಲ್',
      'lab.form.phone': 'ದೂರವಾಣಿ ಸಂಖ್ಯೆ',
      'lab.form.license': 'ಪರವಾನಗಿ / ನೋಂದಣಿ ಸಂಖ್ಯೆ.',
      'lab.form.address': 'ಲ್ಯಾಬ್ ವಿಳಾಸ',
      'lab.form.spec': 'ವಿಶೇಷತೆ',
      'lab.form.specPh': 'ಉದಾ. ರೋಗಶಾಸ್ತ್ರ, ರೇಡಿಯಾಲಜಿ, ಜೀನೋಮಿಕ್ಸ್',
      'lab.form.notes': 'ಹೆಚ್ಚುವರಿ ಟಿಪ್ಪಣಿಗಳು (ಐಚ್ಛಿಕ)',
      'lab.form.notesPh': 'ನಿಮ್ಮ ಲ್ಯಾಬ್ ಪರೀಕ್ಷೆಯ ಪರಿಮಾಣ, ಏಕೀಕರಣದ ಅಗತ್ಯತೆಗಳು ಅಥವಾ ಯಾವುದೇ ಪ್ರಶ್ನೆಗಳನ್ನು ವಿವರಿಸಿ\u2026',
      'lab.form.password': 'ಪಾಸ್ವರ್ಡ್',
      'lab.form.passwordHint': 'ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳು',
      'lab.form.confirm': 'ಪಾಸ್ವರ್ಡ್ ಅನ್ನು ದೃಢೀಕರಿಸಿ',
      'lab.form.submit': 'ಲ್ಯಾಬ್ ಖಾತೆಯನ್ನು ರಚಿಸಿ',
      'lab.form.creating': 'ಖಾತೆಯನ್ನು ರಚಿಸಲಾಗುತ್ತಿದೆ\u2026',
      'lab.form.success.title': 'ಖಾತೆಯನ್ನು ರಚಿಸಲಾಗಿದೆ \u2014 ಬಾಕಿ ಉಳಿದಿರುವ ಅನುಮೋದನೆ',
      'lab.form.backHome': 'ಮನೆಗೆ ಹಿಂತಿರುಗಿ',
      'lab.form.alreadyReg': 'ಈಗಾಗಲೇ ನೋಂದಾಯಿಸಲಾಗಿದೆಯೇ?',
      'lab.form.signinLink': 'ಇಲ್ಲಿ ಸೈನ್ ಇನ್ ಮಾಡಿ',
      'lab.step0.label': 'ಪರೀಕ್ಷಾ ವಿನಂತಿಯನ್ನು ಸ್ವೀಕರಿಸಲಾಗಿದೆ',
      'lab.step0.desc': 'ವೈದ್ಯರು ಮತ್ತು ಆಸ್ಪತ್ರೆಗಳು ನಮ್ಮ ಇಂಟಿಗ್ರೇಶನ್ ಲೇಯರ್ \u2014 ಶೂನ್ಯ ಫೋನ್ ಕರೆಗಳು, ಶೂನ್ಯ ಫ್ಯಾಕ್ಸ್‌ಗಳ ಮೂಲಕ ನಿಮ್ಮ ಲ್ಯಾಬ್ ಸರದಿಯಲ್ಲಿ ನೇರವಾಗಿ ರೋಗನಿರ್ಣಯದ ಪರೀಕ್ಷಾ ಆದೇಶಗಳನ್ನು ರವಾನಿಸುತ್ತವೆ.',
      'lab.step1.label': 'ನಿಯೋಜಿಸಿ ಮತ್ತು ವೇಳಾಪಟ್ಟಿ',
      'lab.step1.desc': 'ಲ್ಯಾಬ್ ಸಿಬ್ಬಂದಿ ಸರದಿಯನ್ನು ಪರಿಶೀಲಿಸುತ್ತಾರೆ, ತಂತ್ರಜ್ಞರಿಗೆ ಪರೀಕ್ಷೆಗಳನ್ನು ನಿಯೋಜಿಸುತ್ತಾರೆ ಮತ್ತು ಟರ್ನ್‌ಅರೌಂಡ್ ಅಂದಾಜುಗಳನ್ನು ದೃಢೀಕರಿಸುತ್ತಾರೆ. ರೋಗಿಗಳು ಸ್ವಯಂಚಾಲಿತ SMS/ಇಮೇಲ್ ಅಧಿಸೂಚನೆಗಳನ್ನು ಸ್ವೀಕರಿಸುತ್ತಾರೆ.',
      'lab.step2.label': 'ಫಲಿತಾಂಶಗಳನ್ನು ನಿರ್ವಹಿಸಿ ಮತ್ತು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ',
      'lab.step2.desc': 'ತಂತ್ರಜ್ಞರು ಫಲಿತಾಂಶದ ಮೌಲ್ಯಗಳನ್ನು ಲಾಗ್ ಮಾಡುತ್ತಾರೆ ಅಥವಾ PDF/ಚಿತ್ರ ವರದಿಗಳನ್ನು ಲಗತ್ತಿಸುತ್ತಾರೆ. AI-ನೆರವಿನ ಸಾಮಾನ್ಯ ಶ್ರೇಣಿಯ ಫ್ಲ್ಯಾಗ್ ಮಾಡುವಿಕೆಯು ನಿರ್ಣಾಯಕ ಮೌಲ್ಯಗಳನ್ನು ತಕ್ಷಣವೇ ಹೈಲೈಟ್ ಮಾಡುತ್ತದೆ.',
      'lab.step3.label': 'ವೈದ್ಯರು ಮತ್ತು ರೋಗಿಗಳಿಗೆ ಸೂಚಿಸಲಾಗಿದೆ',
      'lab.feat0.title': 'ಏಕೀಕೃತ ಟೆಸ್ಟ್ ಕ್ಯೂ',
      'lab.feat0.desc': 'ಆಸ್ಪತ್ರೆಗಳು, ಕ್ಲಿನಿಕ್‌ಗಳು, ವರ್ಚುವಲ್ ಕೇರ್ ಸೆಂಟರ್‌ಗಳು ಮತ್ತು ವೈಯಕ್ತಿಕ ವೈದ್ಯರಿಂದ ಪರೀಕ್ಷಾ ವಿನಂತಿಗಳನ್ನು ಒಂದೇ ಸಂಘಟಿತ ಸರತಿಯಲ್ಲಿ ಸ್ವೀಕರಿಸಿ.',
      'lab.feat1.title': 'ಫಲಿತಾಂಶ ನಮೂದು ಮತ್ತು ಲಗತ್ತುಗಳು',
      'lab.feat1.desc': 'ಘಟಕಗಳು ಮತ್ತು ಸಾಮಾನ್ಯ ಶ್ರೇಣಿಗಳೊಂದಿಗೆ ರಚನಾತ್ಮಕ ಫಲಿತಾಂಶದ ಮೌಲ್ಯಗಳನ್ನು ನಮೂದಿಸಿ ಅಥವಾ ಸ್ಕ್ಯಾನ್ ಮಾಡಿದ ವರದಿಗಳನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ \u2014 ಎಲ್ಲಾ ಆವೃತ್ತಿ-ನಿಯಂತ್ರಿತ.',
      'lab.feat2.title': 'ಬಹು-ಮೂಲ ಏಕೀಕರಣ',
      'lab.feat2.desc': 'REST ಮತ್ತು HL7-ಹೊಂದಾಣಿಕೆಯ API ಗಳ ಮೂಲಕ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಡೇಟಾ, ವರ್ಚುವಲ್-ಕೇರ್ ಸೆಷನ್‌ಗಳು ಮತ್ತು ಹೋಮ್-ಕೇರ್ ವರ್ಕ್‌ಫ್ಲೋಗಳೊಂದಿಗೆ ಮನಬಂದಂತೆ ಸಂಪರ್ಕಿಸುತ್ತದೆ.',
      'lab.feat3.title': 'Analytics ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
      'lab.feat3.desc': 'ಅಂತರ್ನಿರ್ಮಿತ ಚಾರ್ಟ್‌ಗಳು ಮತ್ತು ರಫ್ತುಗಳೊಂದಿಗೆ ಪರೀಕ್ಷಾ ಸಂಪುಟಗಳು, ಟರ್ನ್‌ಅರೌಂಡ್ ಸಮಯ, ಬಾಕಿ ಉಳಿದಿರುವ ವಿನಂತಿಗಳು ಮತ್ತು ತಂತ್ರಜ್ಞರ ಕೆಲಸದ ಹೊರೆಯನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ.',
      'lab.feat4.title': 'ಅನುಸರಣೆ ಮತ್ತು ಆಡಿಟ್ ಟ್ರಯಲ್',
      'lab.feat4.desc': 'ಪ್ರತಿ ಕ್ರಿಯೆಯು ಟೈಮ್‌ಸ್ಟ್ಯಾಂಪ್ ಮತ್ತು ಗುಣಲಕ್ಷಣಗಳನ್ನು ಹೊಂದಿದೆ, ಇದು HIPAA, ISO 15189 ಮತ್ತು ಸ್ಥಳೀಯ ನಿಯಂತ್ರಕ ಅಗತ್ಯತೆಗಳನ್ನು ಪೂರೈಸುತ್ತದೆ.',
      'lab.feat5.title': 'ವೇಗವಾದ TAT',
      'lab.feat5.desc': 'ಡಿಜಿಟಲ್ ಹ್ಯಾಂಡ್‌ಆಫ್‌ಗಳು ಹಸ್ತಚಾಲಿತ ಪ್ರತಿಲೇಖನ ದೋಷಗಳನ್ನು ನಿವಾರಿಸುತ್ತದೆ ಮತ್ತು ಸರಾಸರಿ ಟರ್ನ್‌ಅರೌಂಡ್ ಸಮಯವನ್ನು 40% ವರೆಗೆ ಕಡಿತಗೊಳಿಸುತ್ತದೆ.',
      'lab.eco0': 'ಆಸ್ಪತ್ರೆ / ಕ್ಲಿನಿಕ್',
      'lab.eco1': 'ವರ್ಚುವಲ್ ಕೇರ್',
      'lab.eco2': 'ವೈಯಕ್ತಿಕ ವೈದ್ಯರು',
      'lab.status0.desc': 'ವೈದ್ಯರಿಂದ ಪರೀಕ್ಷಾ ವಿನಂತಿಯನ್ನು ರಚಿಸಲಾಗಿದೆ.',
      'lab.status1.desc': 'ತಂತ್ರಜ್ಞರನ್ನು ನಿಯೋಜಿಸಲಾಗಿದೆ; ಮಾದರಿ ಸಂಗ್ರಹವನ್ನು ನಿಗದಿಪಡಿಸಲಾಗಿದೆ.',
      'lab.status2.desc': 'ಪ್ರಯೋಗಾಲಯದಲ್ಲಿ ಮಾದರಿ ವಿಶ್ಲೇಷಣೆ ನಡೆಯುತ್ತಿದೆ.',
      'lab.status3.desc': 'ಫಲಿತಾಂಶಗಳನ್ನು ನಮೂದಿಸಲಾಗಿದೆ ಮತ್ತು ಪರಿಶೀಲಿಸಲಾಗಿದೆ.',
      'lab.status4.desc': 'ವೈದ್ಯರು ಮತ್ತು ರೋಗಿಗೆ ಸೂಚನೆ; ದಾಖಲೆ ನವೀಕರಿಸಲಾಗಿದೆ.',
      'lab.hero.stat0': 'ವೇಗವಾಗಿ ತಿರುಗುವ ಸಮಯ',
      'lab.hero.stat1': 'ಕಾಗದದ ರೂಪಗಳು ಅಗತ್ಯವಿದೆ',
      'lab.hero.stat2': 'ನೈಜ-ಸಮಯದ ಫಲಿತಾಂಶ ಪುಶ್',
      'lab.hero.stat3': 'ಆಡಿಟ್-ಟ್ರಯಲ್ ಅನುಸರಣೆ',
      'lab.ecosystem.dest0': 'ರೋಗಿಯ ಪೋರ್ಟಲ್',
      'lab.ecosystem.dest1': 'ಡಾಕ್ಟರ್ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
      'lab.status.detail0': 'ಸಂಬಂಧಿತ ಪಕ್ಷಗಳಿಗೆ ಸ್ವಯಂಚಾಲಿತ ಅಧಿಸೂಚನೆಯನ್ನು ರವಾನಿಸಲಾಗಿದೆ.',
      'lab.status.detail1': 'ಬದಲಾಗದ ಆಡಿಟ್ ಲಾಗ್‌ನಲ್ಲಿ ರಾಜ್ಯ ಬದಲಾವಣೆಯನ್ನು ದಾಖಲಿಸಲಾಗಿದೆ.',
      'lab.trusted': 'ಲ್ಯಾಬ್ ಪಾಲುದಾರರಿಂದ ನಂಬಲಾಗಿದೆ',
      'hosp.hero.stat0': 'ರೋಗಿಯ ಆನ್ಬೋರ್ಡಿಂಗ್',
      'hosp.hero.stat1': 'ಡಿಜಿಟಲ್ ದಾಖಲೆಗಳು',
      'hosp.hero.stat2': 'ಬೆಡ್ ಲಭ್ಯತೆ',
      'hosp.hero.stat3': 'ಪೇಪರ್ ಫಾರ್ಮ್ಸ್',
      'hosp.journey.step1.action': 'ರೋಗಿಯು ಒಳಗೆ ಹೋಗುತ್ತಾನೆ / ಉಲ್ಲೇಖಿಸಲಾಗುತ್ತದೆ',
      'hosp.journey.step1.detail': 'ಮುಂಭಾಗದ ಡೆಸ್ಕ್ ರೋಗಿಯನ್ನು <3 ನಿಮಿಷಗಳಲ್ಲಿ ನೋಂದಾಯಿಸುತ್ತದೆ',
      'hosp.journey.step2.action': 'ವೈದ್ಯರ ನಿಯೋಜನೆ',
      'hosp.journey.step2.detail': 'ಪೂರೈಕೆದಾರರ ಡೈರೆಕ್ಟರಿಯಿಂದ ತಜ್ಞ ವೈದ್ಯರನ್ನು ಲಿಂಕ್ ಮಾಡಲಾಗಿದೆ',
      'hosp.journey.step3.action': 'ಸಮಾಲೋಚನೆ ಮತ್ತು ದಾಖಲೆಗಳು',
      'hosp.journey.step3.detail': 'ವೈದ್ಯರು ಇತಿಹಾಸವನ್ನು ಪರಿಶೀಲಿಸುತ್ತಾರೆ, ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್ ಬರೆಯುತ್ತಾರೆ, ಲ್ಯಾಬ್ ಪರೀಕ್ಷೆಯನ್ನು ಆದೇಶಿಸುತ್ತಾರೆ',
      'hosp.journey.step4.action': 'ಹಾಸಿಗೆ ಪ್ರವೇಶ (ಅಗತ್ಯವಿದ್ದರೆ)',
      'hosp.journey.step4.detail': 'ಐಸಿಯು ಬೆಡ್ ಅನ್ನು ಹಂಚಲಾಗಿದೆ - ನೈಜ-ಸಮಯದ ಆಕ್ಯುಪೆನ್ಸಿಯನ್ನು ನವೀಕರಿಸಲಾಗಿದೆ',
      'hosp.journey.step5.action': 'ವಿಸರ್ಜನೆ ಮತ್ತು ಅನುಸರಣೆ',
      'hosp.journey.step5.detail': 'ಡಿಸ್ಚಾರ್ಜ್ ಸಾರಾಂಶವನ್ನು ಇಮೇಲ್ ಮಾಡಲಾಗಿದೆ, ಮುಂದಿನ OPD ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಸ್ವಯಂ-ಬುಕ್ ಮಾಡಲಾಗಿದೆ',
      'hosp.eco.title': 'ಸಂಪರ್ಕಿತ ಆರೋಗ್ಯ ಪರಿಸರ ವ್ಯವಸ್ಥೆ',
      'hosp.eco.sub': 'ನಿಮ್ಮ ಆಸ್ಪತ್ರೆಯು ಕೇಂದ್ರವಾಗಿದೆ. ಪ್ರತಿಯೊಬ್ಬ ಮಧ್ಯಸ್ಥಗಾರನು ಮನಬಂದಂತೆ ಸಂಪರ್ಕಿಸುತ್ತಾನೆ.',
      'hosp.eco.connects': 'ಗೆ ಸಂಪರ್ಕಿಸುತ್ತದೆ',
      'hosp.eco.feeds': 'ಒಳಗೆ ಫೀಡ್ ಮಾಡುತ್ತದೆ',
      'hosp.dept.detail0': 'ನೈಜ-ಸಮಯದ ಆಕ್ಯುಪೆನ್ಸಿ ಟ್ರ್ಯಾಕಿಂಗ್‌ನೊಂದಿಗೆ ಮೀಸಲಾದ ಬೆಡ್ ಪೂಲ್.',
      'hosp.dept.detail1': 'ಶಿಫ್ಟ್ ಆಧಾರಿತ ವೇಳಾಪಟ್ಟಿಗಳೊಂದಿಗೆ ವೈದ್ಯರು ಮತ್ತು ದಾದಿಯರನ್ನು ನಿಯೋಜಿಸಲಾಗಿದೆ.',
      'hosp.dept.detail2': 'ವಿಭಾಗ ಮಟ್ಟದ ನೇಮಕಾತಿ ಸರತಿ ಮತ್ತು ರೋಗಿಗಳ ಪಟ್ಟಿ.',
      'hosp.trusted': 'ಪ್ರಮುಖ ಆಸ್ಪತ್ರೆಗಳಿಂದ ನಂಬಲಾಗಿದೆ',
      'dr.hero.tag': 'ವೈದ್ಯರು ಮತ್ತು ವೈದ್ಯರಿಗೆ',
      'dr.hero.title': 'ನಿಮ್ಮ ಅಭ್ಯಾಸ, ಸಂಪೂರ್ಣ ಡಿಜಿಟಲ್',
      'dr.hero.sub': 'ನೇಮಕಾತಿಗಳನ್ನು ನಿರ್ವಹಿಸಿ, ಡಿಜಿಟಲ್ ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್‌ಗಳನ್ನು ಬರೆಯಿರಿ, ಲ್ಯಾಬ್ ಪರೀಕ್ಷೆಗಳನ್ನು ಆದೇಶಿಸಿ ಮತ್ತು ಫಲಿತಾಂಶಗಳನ್ನು ಪರಿಶೀಲಿಸಿ - ಇವೆಲ್ಲವೂ ಆಧುನಿಕ ಆರೋಗ್ಯ ವೃತ್ತಿಪರರಿಗಾಗಿ ನಿರ್ಮಿಸಲಾದ ಒಂದೇ ಬುದ್ಧಿವಂತ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ನಿಂದ.',
      'dr.hero.cta': 'ಡಿಜಿಟಲ್ ಅಭ್ಯಾಸವನ್ನು ಪ್ರಾರಂಭಿಸಿ',
      'dr.hero.signin': 'ಸೈನ್ ಇನ್ ಮಾಡಿ',
      'dr.hero.stat0': 'ರೋಗಿಯ ಸಮಾಲೋಚನೆ ಟಿಪ್ಪಣಿಗಳು',
      'dr.hero.stat1': 'ಪೇಪರ್ಲೆಸ್ ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್ಗಳು',
      'dr.hero.stat2': 'ಲ್ಯಾಬ್ ಫಲಿತಾಂಶ ವಿತರಣೆ',
      'dr.hero.stat3': 'ಕಾಗದವು ದಾಖಲೆಗಳನ್ನು ಕಳೆದುಕೊಂಡಿತು',
      'dr.workflow.title': 'ನಿಮ್ಮ ಕ್ಲಿನಿಕಲ್ ದಿನ ಹೇಗೆ ಕಾಣುತ್ತದೆ',
      'dr.workflow.sub': 'ಬೆಳಗಿನ ರೌಂಡ್‌ಗಳಿಂದ ಸಂಜೆಯ ಟಿಪ್ಪಣಿಗಳವರೆಗೆ - ಪ್ರತಿ ಹಂತವೂ ಸುವ್ಯವಸ್ಥಿತವಾಗಿದೆ.',
      'dr.step0.label': 'ರೋಗಿಯ ಆಗಮನ ಮತ್ತು ನಿಯೋಜಿಸಲಾಗಿದೆ',
      'dr.step0.desc': 'ಆಸ್ಪತ್ರೆ ಅಥವಾ ಕ್ಲಿನಿಕ್ ಮುಂಭಾಗದ ಡೆಸ್ಕ್ ರೋಗಿಯನ್ನು ನೋಂದಾಯಿಸುತ್ತದೆ ಮತ್ತು ಅವರನ್ನು ನಿಮ್ಮ ಸರದಿಯಲ್ಲಿ ನಿಯೋಜಿಸುತ್ತದೆ. ಮುಖ್ಯ ದೂರು ಮತ್ತು ಹಿಂದಿನ ಭೇಟಿ ಇತಿಹಾಸದೊಂದಿಗೆ ನೀವು ನೈಜ-ಸಮಯದ ಅಧಿಸೂಚನೆಯನ್ನು ಸ್ವೀಕರಿಸುತ್ತೀರಿ.',
      'dr.step1.label': 'ಸಮಾಲೋಚಿಸಿ, ಸೂಚಿಸಿ ಮತ್ತು ಉಲ್ಲೇಖಿಸಿ',
      'dr.step1.desc': 'ಡೋಸೇಜ್, ಅವಧಿ ಮತ್ತು ರೀಫಿಲ್ ಸೂಚನೆಗಳೊಂದಿಗೆ ರಚನಾತ್ಮಕ ಡಿಜಿಟಲ್ ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್‌ಗಳನ್ನು ಬರೆಯಿರಿ. ಸಮಾಲೋಚನೆ ಪರದೆಯಿಂದ ನೇರವಾಗಿ ಲ್ಯಾಬ್ ಪರೀಕ್ಷೆಗಳು ಅಥವಾ ಇಮೇಜಿಂಗ್ ಅನ್ನು ಆರ್ಡರ್ ಮಾಡಿ - ಯಾವುದೇ ಪ್ರತ್ಯೇಕ ಸಿಸ್ಟಮ್ ಅಗತ್ಯವಿಲ್ಲ.',
      'dr.step2.label': 'ಲ್ಯಾಬ್ ಫಲಿತಾಂಶಗಳು ನಿಮ್ಮ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ಗೆ ಆಗಮಿಸುತ್ತವೆ',
      'dr.step2.desc': 'GEO-ಸಂಪರ್ಕಿತ ಲ್ಯಾಬ್‌ಗಳ ಫಲಿತಾಂಶಗಳು ವ್ಯಾಪ್ತಿಯ ಹೊರಗಿನ ಮೌಲ್ಯಗಳಿಗಾಗಿ ಫ್ಲ್ಯಾಗ್‌ಗಳೊಂದಿಗೆ ರೋಗಿಯ ದಾಖಲೆಯಲ್ಲಿ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಗೋಚರಿಸುತ್ತವೆ. ಒಂದು ಕ್ಲಿಕ್‌ನಲ್ಲಿ ರೋಗಿಯೊಂದಿಗೆ ವಿಮರ್ಶಿಸಿ, ಟಿಪ್ಪಣಿ ಮಾಡಿ ಮತ್ತು ಹಂಚಿಕೊಳ್ಳಿ.',
      'dr.step3.label': 'ಟಿಪ್ಪಣಿಗಳು, ವಿಶ್ಲೇಷಣೆಗಳು ಮತ್ತು ಅನುಸರಣೆಗಳು',
      'dr.step3.desc': 'ICD-10 ಕೋಡ್‌ಗಳೊಂದಿಗೆ ಸಂಪೂರ್ಣ ಸಮಾಲೋಚನೆ ಟಿಪ್ಪಣಿಗಳು, ಅನುಸರಣಾ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳನ್ನು ನಿಗದಿಪಡಿಸಿ ಮತ್ತು ನಿಮ್ಮ ಅನಾಲಿಟಿಕ್ಸ್ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಮೂಲಕ ರೋಗಿಯ ಫಲಿತಾಂಶದ ಟ್ರೆಂಡ್‌ಗಳನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ.',
      'dr.day.title': 'ಒಂದು ವಿಶಿಷ್ಟ ಕ್ಲಿನಿಕಲ್ ದಿನ',
      'dr.day.s1.action': 'ಬೆಳಗಿನ ಸುತ್ತಿನ ಅಧಿಸೂಚನೆಗಳು',
      'dr.day.s1.detail': '14 ರೋಗಿಗಳು ಸರದಿಯಲ್ಲಿದ್ದಾರೆ - 3 ತುರ್ತು ಧ್ವಜಗಳೊಂದಿಗೆ',
      'dr.day.s2.action': 'ಮೊದಲ ಸಮಾಲೋಚನೆ ಪೂರ್ಣಗೊಂಡಿದೆ',
      'dr.day.s2.detail': 'ಡಿಜಿಟಲ್ ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್ ನೀಡಲಾಗಿದೆ ಮತ್ತು ಲ್ಯಾಬ್ ಆರ್ಡರ್ ಮಾಡಲಾಗಿದೆ',
      'dr.day.s3.action': 'ಲ್ಯಾಬ್ ಫಲಿತಾಂಶಗಳನ್ನು ಸ್ವೀಕರಿಸಲಾಗಿದೆ',
      'dr.day.s3.detail': '2 ಫಲಿತಾಂಶಗಳನ್ನು ಫ್ಲ್ಯಾಗ್ ಮಾಡಲಾಗಿದೆ - ಅಪ್ಲಿಕೇಶನ್‌ನಲ್ಲಿ ಪರಿಶೀಲಿಸಲಾಗಿದೆ ಮತ್ತು ಟಿಪ್ಪಣಿ ಮಾಡಲಾಗಿದೆ',
      'dr.day.s4.action': 'ವೀಡಿಯೊ ಸಮಾಲೋಚನಾ ಸೆಷನ್',
      'dr.day.s4.detail': 'ರಿಮೋಟ್ ರೋಗಿಯ ಅನುಸರಣೆ, ಟಿಪ್ಪಣಿಗಳನ್ನು ಸ್ವಯಂ ಉಳಿಸಲಾಗಿದೆ',
      'dr.day.s5.action': 'ದಿನದ ಅಂತ್ಯದ ಸಾರಾಂಶ',
      'dr.day.s5.detail': 'ಅನಾಲಿಟಿಕ್ಸ್ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಇಂದು 18 ರೋಗಿಗಳನ್ನು ನೋಡಿದೆ ಎಂದು ತೋರಿಸುತ್ತದೆ',
      'dr.features.title': 'ವೈದ್ಯರು ನಿಜವಾಗಿ ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತಾರೆ ಎಂಬುದಕ್ಕಾಗಿ ನಿರ್ಮಿಸಲಾಗಿದೆ',
      'dr.features.sub': 'ಪ್ರತಿಯೊಂದು ವೈಶಿಷ್ಟ್ಯವನ್ನು ಕ್ಲಿನಿಕಲ್ ವರ್ಕ್‌ಫ್ಲೋಗಳ ಸುತ್ತಲೂ ವಿನ್ಯಾಸಗೊಳಿಸಲಾಗಿದೆ - ಆಡಳಿತಾತ್ಮಕವಲ್ಲ.',
      'dr.feat0.title': 'ಸ್ಮಾರ್ಟ್ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಕ್ಯೂ',
      'dr.feat0.desc': 'ಅವರ ಮುಖ್ಯ ದೂರು, ಕಾಯುವ ಸಮಯ ಮತ್ತು ಪೂರ್ವ ಭೇಟಿಯ ಎಣಿಕೆಯೊಂದಿಗೆ ಇಂದಿನ ರೋಗಿಗಳನ್ನು ಒಂದು ನೋಟದಲ್ಲಿ ನೋಡಿ. ಬುಕ್ ಮಾಡಿದ ಸ್ಲಾಟ್‌ಗಳ ಜೊತೆಗೆ ವಾಕ್-ಇನ್‌ಗಳನ್ನು ನಿರ್ವಹಿಸಿ.',
      'dr.feat1.title': 'ಡಿಜಿಟಲ್ ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್‌ಗಳು',
      'dr.feat1.desc': 'ಹೆಸರು ಅಥವಾ ICD-10 ಮೂಲಕ ಔಷಧಿಗಳನ್ನು ಹುಡುಕಿ, ಡೋಸೇಜ್ ಮತ್ತು ಅವಧಿಯನ್ನು ಹೊಂದಿಸಿ ಮತ್ತು ರೋಗಿಗಳು ತಮ್ಮ ಫೋನ್‌ನಲ್ಲಿ ತಕ್ಷಣವೇ ಪ್ರವೇಶಿಸಬಹುದಾದ ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್‌ಗಳನ್ನು ನೀಡಿ.',
      'dr.feat2.title': 'ಲ್ಯಾಬ್ ಆರ್ಡರ್‌ಗಳು ಮತ್ತು ಫಲಿತಾಂಶಗಳು',
      'dr.feat2.desc': 'ನಿಮ್ಮ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ನಿಂದ ಯಾವುದೇ ರೋಗನಿರ್ಣಯ ಪರೀಕ್ಷೆಯನ್ನು ಆದೇಶಿಸಿ. ಪಾಲುದಾರ ಲ್ಯಾಬ್‌ಗಳ ಫಲಿತಾಂಶಗಳು ಸಿದ್ಧವಾದಾಗ ನಿಮಗೆ ಮತ್ತು ರೋಗಿಗೆ ಏಕಕಾಲದಲ್ಲಿ ತಳ್ಳಲ್ಪಡುತ್ತವೆ.',
      'dr.feat3.title': 'AI-ಸಹಾಯದ ಕ್ಲಿನಿಕಲ್ ಟಿಪ್ಪಣಿಗಳು',
      'dr.feat3.desc': 'SOAP ಟಿಪ್ಪಣಿಗಳನ್ನು ನಿರ್ದೇಶಿಸಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ. AI ICD-10 ಕೋಡ್‌ಗಳನ್ನು ಸೂಚಿಸುತ್ತದೆ, ಡ್ರಗ್ ಸಂವಹನಗಳನ್ನು ಫ್ಲ್ಯಾಗ್ ಮಾಡುತ್ತದೆ ಮತ್ತು ಪೂರ್ವ ಭೇಟಿಯ ಮಾದರಿಗಳನ್ನು ಸಂಕ್ಷಿಪ್ತಗೊಳಿಸುತ್ತದೆ - ದಿನಕ್ಕೆ 30 ನಿಮಿಷಗಳವರೆಗೆ ಉಳಿಸುತ್ತದೆ.',
      'dr.feat4.title': 'ರೋಗಿಯ ಇತಿಹಾಸದ ಟೈಮ್‌ಲೈನ್',
      'dr.feat4.desc': 'ಪ್ರತಿ ರೋಗಿಗೆ ಪ್ರತಿ ಭೇಟಿ, ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್, ಲ್ಯಾಬ್ ಫಲಿತಾಂಶ ಮತ್ತು ಇಮೇಜಿಂಗ್ ವರದಿಯ ಕಾಲಾನುಕ್ರಮದ ನೋಟ - ಯಾವಾಗಲೂ ಪ್ರಸ್ತುತ, ಎಂದಿಗೂ ಕಳೆದುಕೊಳ್ಳುವುದಿಲ್ಲ.',
      'dr.feat5.title': 'ಟೆಲಿಮೆಡಿಸಿನ್ / ವಿಡಿಯೋ ಸಮಾಲೋಚನೆ',
      'dr.feat5.desc': 'ರೋಗಿಯ ದಾಖಲೆಯ ಒಳಗಿನಿಂದ HIPAA-ಕಂಪ್ಲೈಂಟ್ ವೀಡಿಯೊ ಕರೆಯನ್ನು ಪ್ರಾರಂಭಿಸಿ. ರೋಗಿಗಳು ಒಂದು ಟ್ಯಾಪ್ ಮೂಲಕ ಸೇರುತ್ತಾರೆ, ಯಾವುದೇ ಅಪ್ಲಿಕೇಶನ್ ಡೌನ್‌ಲೋಡ್ ಅಗತ್ಯವಿಲ್ಲ.',
      'dr.ecosystem.title': 'ನಿಮ್ಮ ಸಂಪರ್ಕಿತ ಕ್ಲಿನಿಕಲ್ ನೆಟ್‌ವರ್ಕ್',
      'dr.ecosystem.sub': 'GEO ಪ್ರತಿಯೊಬ್ಬ ಪಾಲುದಾರರನ್ನು ಸಂಪರ್ಕಿಸುತ್ತದೆ ಆದ್ದರಿಂದ ಡೇಟಾ ನಿಮಗೆ ಹರಿಯುತ್ತದೆ - ಬೇರೆ ರೀತಿಯಲ್ಲಿ ಅಲ್ಲ.',
      'dr.ecosystem.sends': 'ಗೆ ಡೇಟಾವನ್ನು ಕಳುಹಿಸುತ್ತದೆ',
      'dr.ecosystem.yourDashboard': 'ಡಾಕ್ಟರ್ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
      'dr.ecosystem.delivers': 'ಗೆ ತಲುಪಿಸುತ್ತದೆ',
      'dr.eco0': 'ರೋಗಿಗಳು',
      'dr.eco1': 'ಆಸ್ಪತ್ರೆಗಳು ಮತ್ತು ಚಿಕಿತ್ಸಾಲಯಗಳು',
      'dr.eco2': 'ಲ್ಯಾಬ್ಸ್ & ಡಯಾಗ್ನೋಸ್ಟಿಕ್ಸ್',
      'dr.ecosystem.dest0': 'ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್‌ಗಳು → ರೋಗಿ',
      'dr.ecosystem.dest1': 'ಆದೇಶಗಳು → ಲ್ಯಾಬ್ ಪಾಲುದಾರ',
      'dr.trusted': 'ಭಾರತದಾದ್ಯಂತ ವೈದ್ಯರಿಂದ ನಂಬಲಾಗಿದೆ',
      'dr.form.title': 'GEO ಗೆ ವೈದ್ಯರಾಗಿ ಸೇರಿ',
      'dr.form.sub': 'ನಿಮ್ಮ ಅಸ್ತಿತ್ವದಲ್ಲಿರುವ ಖಾತೆಗೆ ಸೈನ್ ಇನ್ ಮಾಡಿ ಅಥವಾ ಹೊಸ ಅಭ್ಯಾಸಿಯಾಗಿ ನೋಂದಾಯಿಸಿ.',
      'dr.form.tabSignin': 'ಸೈನ್ ಇನ್ ಮಾಡಿ',
      'dr.form.tabRegister': 'ನೋಂದಾಯಿಸಿ',
      'dr.form.email': 'ಇಮೇಲ್ ವಿಳಾಸ',
      'dr.form.password': 'ಪಾಸ್ವರ್ಡ್',
      'dr.form.passwordHint': 'ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳು',
      'dr.form.confirm': 'ಪಾಸ್ವರ್ಡ್ ಅನ್ನು ದೃಢೀಕರಿಸಿ',
      'dr.form.firstName': 'ಮೊದಲ ಹೆಸರು',
      'dr.form.lastName': 'ಕೊನೆಯ ಹೆಸರು',
      'dr.form.phone': 'ದೂರವಾಣಿ ಸಂಖ್ಯೆ',
      'dr.form.specialization': 'ವಿಶೇಷತೆ',
      'dr.form.license': 'ವೈದ್ಯಕೀಯ ಪರವಾನಗಿ / ನೋಂದಣಿ ಸಂಖ್ಯೆ',
      'dr.form.hospital': 'ಆಸ್ಪತ್ರೆಯ ಸಂಬಂಧ (ಐಚ್ಛಿಕ)',
      'dr.form.signinBtn': 'ಸೈನ್ ಇನ್ ಮಾಡಿ',
      'dr.form.noAccount': 'ಖಾತೆ ಇಲ್ಲವೇ?',
      'dr.form.registerLink': 'ಇಲ್ಲಿ ನೋಂದಾಯಿಸಿ',
      'dr.form.submit': 'ವೈದ್ಯರ ಖಾತೆಯನ್ನು ರಚಿಸಿ',
      'dr.form.alreadyReg': 'ಈಗಾಗಲೇ ನೋಂದಾಯಿಸಲಾಗಿದೆಯೇ?',
      'dr.form.signinLink': 'ಇಲ್ಲಿ ಸೈನ್ ಇನ್ ಮಾಡಿ',
      'dr.form.success.title': 'ಅರ್ಜಿ ಸಲ್ಲಿಸಲಾಗಿದೆ!',
      'dr.form.success.sub': 'ನಿಮ್ಮ ವೈದ್ಯರ ಖಾತೆ ಪರಿಶೀಲನೆಯಲ್ಲಿದೆ. ನಿಮ್ಮ ರುಜುವಾತುಗಳನ್ನು ಪರಿಶೀಲಿಸಿದ ನಂತರ ಮತ್ತು ಖಾತೆಯನ್ನು ಸಕ್ರಿಯಗೊಳಿಸಿದ ನಂತರ ನೀವು ಇಮೇಲ್ ಅನ್ನು ಸ್ವೀಕರಿಸುತ್ತೀರಿ.',
      'dr.form.backHome': 'ಮನೆಗೆ ಹಿಂತಿರುಗಿ',
      'pt.hero.tag': 'ರೋಗಿಗಳು ಮತ್ತು ಕುಟುಂಬಗಳಿಗೆ',
      'pt.hero.title': 'ನಿಮ್ಮ ಆರೋಗ್ಯ, ನಿಮ್ಮ ಕೈಯಲ್ಲಿ',
      'pt.hero.sub': 'ಉನ್ನತ ವೈದ್ಯರೊಂದಿಗೆ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳನ್ನು ಕಾಯ್ದಿರಿಸಿ, ಡಿಜಿಟಲ್ ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್‌ಗಳನ್ನು ಸ್ವೀಕರಿಸಿ, ಅವರು ಸಿದ್ಧವಾದ ಕ್ಷಣದಲ್ಲಿ ನಿಮ್ಮ ಲ್ಯಾಬ್ ಫಲಿತಾಂಶಗಳನ್ನು ಪ್ರವೇಶಿಸಿ ಮತ್ತು ನಿಮ್ಮ ಸಂಪೂರ್ಣ ವೈದ್ಯಕೀಯ ಇತಿಹಾಸವನ್ನು ಒಯ್ಯಿರಿ - ಎಲ್ಲವೂ ಒಂದೇ ಸುರಕ್ಷಿತ ರೋಗಿಗಳ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ.',
      'pt.hero.cta': 'ಉಚಿತವಾಗಿ ಪ್ರಾರಂಭಿಸಿ',
      'pt.hero.signin': 'ಸೈನ್ ಇನ್ ಮಾಡಿ',
      'pt.hero.stat0': 'ಅಪಾಯಿಂಟ್ಮೆಂಟ್ ಕಾಯ್ದಿರಿಸಲು',
      'pt.hero.stat1': 'ಡಿಜಿಟಲ್ ಆರೋಗ್ಯ ದಾಖಲೆಗಳು',
      'pt.hero.stat2': 'ನಿಮ್ಮ ಡೇಟಾಗೆ ಪ್ರವೇಶ',
      'pt.hero.stat3': 'ಕಾಗದದ ರೂಪಗಳು',
      'pt.workflow.title': 'ನಿಮ್ಮ ಕೇರ್ ಜರ್ನಿ ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ',
      'pt.workflow.sub': 'ನಿಮ್ಮ ಮೊದಲ ನೋಂದಣಿಯಿಂದ ನಡೆಯುತ್ತಿರುವ ಆರೈಕೆಯವರೆಗೆ — ಪ್ರತಿ ಹಂತವೂ ಸರಳ ಮತ್ತು ತಡೆರಹಿತವಾಗಿರುತ್ತದೆ.',
      'pt.step0.label': 'ನೋಂದಾಯಿಸಿ ಮತ್ತು ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಅನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ',
      'pt.step0.desc': 'ನಿಮಿಷಗಳಲ್ಲಿ ನಿಮ್ಮ ಉಚಿತ ಖಾತೆಯನ್ನು ರಚಿಸಿ. ನಿಮ್ಮ ಮೂಲ ವೈದ್ಯಕೀಯ ಇತಿಹಾಸ, ಅಲರ್ಜಿಗಳು ಮತ್ತು ತುರ್ತು ಸಂಪರ್ಕಗಳನ್ನು ಸೇರಿಸಿ ಇದರಿಂದ ನಿಮ್ಮ ವೈದ್ಯರು ಮೊದಲ ಭೇಟಿಯಿಂದ ಸಂಪೂರ್ಣ ಚಿತ್ರವನ್ನು ಹೊಂದಿರುತ್ತಾರೆ.',
      'pt.step1.label': 'ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಬುಕ್ ಮಾಡಿ',
      'pt.step1.desc': 'ವಿಶೇಷತೆ, ಸ್ಥಳ ಅಥವಾ ಭಾಷೆಯ ಮೂಲಕ GEO-ಸಂಪರ್ಕಿತ ವೈದ್ಯರು ಮತ್ತು ಆಸ್ಪತ್ರೆಗಳನ್ನು ಹುಡುಕಿ. ನಿಮಗೆ ಸೂಕ್ತವಾದ ಸಮಯದ ಸ್ಲಾಟ್ ಅನ್ನು ಆರಿಸಿ - ವೈಯಕ್ತಿಕವಾಗಿ ಅಥವಾ ಮನೆಯಿಂದ ವೀಡಿಯೊ ಸಮಾಲೋಚನೆ.',
      'pt.step2.label': 'ಹಾಜರಾಗಿ ಮತ್ತು ನಿಮ್ಮ ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್ ಸ್ವೀಕರಿಸಿ',
      'pt.step2.desc': 'ನಿಮ್ಮ ಸಮಾಲೋಚನೆಯ ನಂತರ, ನಿಮ್ಮ ಡಿಜಿಟಲ್ ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್ ನಿಮ್ಮ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ತಕ್ಷಣವೇ ಕಾಣಿಸಿಕೊಳ್ಳುತ್ತದೆ - ಯಾವುದೇ ಕಾಗದದ ಅಗತ್ಯವಿಲ್ಲ. ಅಪ್ಲಿಕೇಶನ್‌ನಿಂದ ನೇರವಾಗಿ ಯಾವುದೇ ಔಷಧಾಲಯದೊಂದಿಗೆ ಅದನ್ನು ಹಂಚಿಕೊಳ್ಳಿ.',
      'pt.step3.label': 'ಫಲಿತಾಂಶಗಳು ಮತ್ತು ಆರೋಗ್ಯ ಇತಿಹಾಸವನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ',
      'pt.step3.desc': 'ಲ್ಯಾಬ್ ಫಲಿತಾಂಶಗಳನ್ನು ಲ್ಯಾಬ್ ಅಪ್‌ಲೋಡ್ ಮಾಡಿದ ಕ್ಷಣದಲ್ಲಿ ನಿಮ್ಮ ಪೋರ್ಟಲ್‌ಗೆ ತಳ್ಳಲಾಗುತ್ತದೆ. ನಿಮ್ಮ ಸಂಪೂರ್ಣ ಆರೋಗ್ಯ ಟೈಮ್‌ಲೈನ್ - ಪ್ರತಿ ಭೇಟಿ, ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್ ಮತ್ತು ಪರೀಕ್ಷೆ - ಯಾವಾಗಲೂ ಒಂದು ಟ್ಯಾಪ್ ದೂರದಲ್ಲಿದೆ.',
      'pt.day.title': 'ವಿಶಿಷ್ಟ ರೋಗಿಗಳ ದಿನ',
      'pt.day.s1.action': 'ಹೃದ್ರೋಗ ತಜ್ಞರನ್ನು ಹುಡುಕಿದೆ',
      'pt.day.s1.detail': 'ಭಾಷೆ ಮತ್ತು ಲಭ್ಯತೆಯ ಮೂಲಕ ಫಿಲ್ಟರ್ ಮಾಡಲಾಗಿದೆ',
      'pt.day.s2.action': 'ಮಧ್ಯಾಹ್ನ 2 ಗಂಟೆಗೆ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ',
      'pt.day.s2.detail': 'ದೃಢೀಕರಣ SMS ಅನ್ನು ತಕ್ಷಣವೇ ಕಳುಹಿಸಲಾಗಿದೆ',
      'pt.day.s3.action': 'ವೀಡಿಯೊ ಸಮಾಲೋಚನೆ ಪೂರ್ಣಗೊಂಡಿದೆ',
      'pt.day.s3.detail': 'ಅಪ್ಲಿಕೇಶನ್‌ನಲ್ಲಿ ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್ ಸಿದ್ಧವಾಗಿದೆ',
      'pt.day.s4.action': 'ಡಿಜಿಟಲ್ ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್ ಸ್ವೀಕರಿಸಲಾಗಿದೆ',
      'pt.day.s4.detail': 'ಲಿಂಕ್ ಮೂಲಕ ಔಷಧಾಲಯದೊಂದಿಗೆ ಹಂಚಿಕೊಳ್ಳಲಾಗಿದೆ',
      'pt.day.s5.action': 'ಲ್ಯಾಬ್ ಫಲಿತಾಂಶಗಳನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಲಾಗಿದೆ',
      'pt.day.s5.detail': 'ಸೂಚಿಸಲಾಗಿದೆ - ವ್ಯಾಪ್ತಿಯಿಂದ ಹೊರಗಿರುವ ಮೌಲ್ಯಗಳಿಲ್ಲ',
      'pt.features.title': 'ನಿಮ್ಮ ಆರೋಗ್ಯಕ್ಕೆ ಬೇಕಾದ ಎಲ್ಲವೂ',
      'pt.features.sub': 'ನಿಮ್ಮ ಆರೋಗ್ಯ ರಕ್ಷಣೆಯ ಪ್ರಯಾಣದ ನಿಯಂತ್ರಣದಲ್ಲಿ ನಿಮ್ಮನ್ನು ಇರಿಸುವ ಸರಳ ಸಾಧನಗಳು.',
      'pt.feat0.title': 'ಸುಲಭ ನೇಮಕಾತಿ ಬುಕಿಂಗ್',
      'pt.feat0.desc': 'ಯಾವುದೇ GEO-ಸಂಪರ್ಕಿತ ವೈದ್ಯರು ಅಥವಾ ಆಸ್ಪತ್ರೆಯೊಂದಿಗೆ ಬುಕ್ ಮಾಡಿ. ವಿಶೇಷತೆ, ಭಾಷೆ, ದೂರ ಮತ್ತು ಲಭ್ಯತೆಯ ಮೂಲಕ ಫಿಲ್ಟರ್ ಮಾಡಿ. ಯಾವುದೇ ಸಮಯದಲ್ಲಿ ರದ್ದುಗೊಳಿಸಿ ಅಥವಾ ಮರುಹೊಂದಿಸಿ.',
      'pt.feat1.title': 'ಡಿಜಿಟಲ್ ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್ ಪ್ರವೇಶ',
      'pt.feat1.desc': 'ನಿಮ್ಮ ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್‌ಗಳು ಯಾವಾಗಲೂ ಅಪ್ಲಿಕೇಶನ್‌ನಲ್ಲಿರುತ್ತವೆ - ಎಂದಿಗೂ ಕಳೆದುಹೋಗುವುದಿಲ್ಲ, ಎಂದಿಗೂ ಮರೆಯಾಗುವುದಿಲ್ಲ. ಸೆಕೆಂಡುಗಳಲ್ಲಿ ಅವುಗಳನ್ನು ಯಾವುದೇ ಔಷಧಾಲಯದೊಂದಿಗೆ ಹಂಚಿಕೊಳ್ಳಿ ಅಥವಾ ಮನೆ ವಿತರಣೆಯನ್ನು ಪಡೆಯಿರಿ.',
      'pt.feat2.title': 'ನೈಜ ಸಮಯದಲ್ಲಿ ಲ್ಯಾಬ್ ಫಲಿತಾಂಶಗಳು',
      'pt.feat2.desc': 'ನಿಮ್ಮ ಫಲಿತಾಂಶಗಳು ಸಿದ್ಧವಾದ ಕ್ಷಣದಲ್ಲಿ ಅಧಿಸೂಚನೆಗಳನ್ನು ಸ್ವೀಕರಿಸಿ. ಸಾಮಾನ್ಯ-ಶ್ರೇಣಿಯ ಮುಖ್ಯಾಂಶಗಳು ವೈದ್ಯಕೀಯ ಪರಿಭಾಷೆಯಿಲ್ಲದೆ ಅರ್ಥಮಾಡಿಕೊಳ್ಳಲು ಸುಲಭವಾಗಿಸುತ್ತದೆ.',
      'pt.feat3.title': 'ವೈದ್ಯಕೀಯ ಇತಿಹಾಸದ ಟೈಮ್‌ಲೈನ್',
      'pt.feat3.desc': 'ಪ್ರತಿ ಸಮಾಲೋಚನೆ, ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್ ಮತ್ತು ಪರೀಕ್ಷಾ ಫಲಿತಾಂಶಗಳ ಕಾಲಾನುಕ್ರಮದ ದಾಖಲೆ - ಸಂಘಟಿತ, ಸುರಕ್ಷಿತ ಮತ್ತು ಯಾವಾಗಲೂ ಪ್ರವೇಶಿಸಬಹುದು.',
      'pt.feat4.title': 'ವೀಡಿಯೊ ಸಮಾಲೋಚನೆಗಳು',
      'pt.feat4.desc': 'ಫಾಲೋ-ಅಪ್‌ಗಳು, ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್ ನವೀಕರಣಗಳು ಅಥವಾ ತುರ್ತು-ಅಲ್ಲದ ಕಾಳಜಿಗಳಿಗಾಗಿ ಮನೆಯಿಂದಲೇ ನಿಮ್ಮ ವೈದ್ಯರನ್ನು ಸಂಪರ್ಕಿಸಿ. ಯಾವುದೇ ಅಪ್ಲಿಕೇಶನ್ ಡೌನ್‌ಲೋಡ್ ಅಗತ್ಯವಿಲ್ಲ.',
      'pt.feat5.title': 'ಸುರಕ್ಷಿತ ಮತ್ತು ಖಾಸಗಿ',
      'pt.feat5.desc': 'ನಿಮ್ಮ ಆರೋಗ್ಯ ಡೇಟಾವನ್ನು ಅಂತ್ಯದಿಂದ ಕೊನೆಯವರೆಗೆ ಎನ್‌ಕ್ರಿಪ್ಟ್ ಮಾಡಲಾಗಿದೆ. ನೀವು ಮತ್ತು ನೀವು ದೃಢೀಕರಿಸುವ ಆರೋಗ್ಯ ಪೂರೈಕೆದಾರರು ಮಾತ್ರ ನಿಮ್ಮ ದಾಖಲೆಗಳನ್ನು ಪ್ರವೇಶಿಸಬಹುದು.',
      'pt.ecosystem.title': 'ನಿಮ್ಮ ಆರೋಗ್ಯ ಪರಿಸರ ವ್ಯವಸ್ಥೆ',
      'pt.ecosystem.sub': 'GEO ಪ್ರತಿ ಪಾಲುದಾರರನ್ನು ಸಂಪರ್ಕಿಸುತ್ತದೆ ಆದ್ದರಿಂದ ನಿಮ್ಮ ಆರೋಗ್ಯ ಡೇಟಾ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ನಿಮ್ಮನ್ನು ತಲುಪುತ್ತದೆ - ಯಾವುದೇ ಬೆನ್ನಟ್ಟುವ ಅಗತ್ಯವಿಲ್ಲ.',
      'pt.ecosystem.sends': 'ಗೆ ಡೇಟಾವನ್ನು ಕಳುಹಿಸುತ್ತದೆ',
      'pt.ecosystem.yourDashboard': 'ರೋಗಿಯ ಪೋರ್ಟಲ್',
      'pt.ecosystem.delivers': 'ನಿಮಗೆ ತೋರಿಸುತ್ತದೆ',
      'pt.eco0': 'ಆಸ್ಪತ್ರೆಗಳು ಮತ್ತು ಚಿಕಿತ್ಸಾಲಯಗಳು',
      'pt.eco1': 'ನಿಮ್ಮ ವೈದ್ಯರು',
      'pt.eco2': 'ಲ್ಯಾಬ್ಸ್ & ಡಯಾಗ್ನೋಸ್ಟಿಕ್ಸ್',
      'pt.ecosystem.dest0': 'ನನ್ನ ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್‌ಗಳು',
      'pt.ecosystem.dest1': 'ನನ್ನ ಲ್ಯಾಬ್ ವರದಿಗಳು',
      'pt.ecosystem.dest2': 'ನನ್ನ ನೇಮಕಾತಿಗಳು',
      'pt.trusted': 'ಭಾರತದಾದ್ಯಂತ ರೋಗಿಗಳಿಂದ ನಂಬಲಾಗಿದೆ',
      'pt.form.title': 'ನಿಮ್ಮ ರೋಗಿಯ ಖಾತೆಯನ್ನು ರಚಿಸಿ',
      'pt.form.sub': 'ಸೈನ್ ಇನ್ ಮಾಡಿ ಅಥವಾ ನೋಂದಾಯಿಸಿ — ರೋಗಿಗಳಿಗೆ ಯಾವಾಗಲೂ ಉಚಿತ.',
      'pt.form.tabSignin': 'ಸೈನ್ ಇನ್ ಮಾಡಿ',
      'pt.form.tabRegister': 'ನೋಂದಾಯಿಸಿ',
      'pt.form.email': 'ಇಮೇಲ್ ವಿಳಾಸ',
      'pt.form.password': 'ಪಾಸ್ವರ್ಡ್',
      'pt.form.passwordHint': 'ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳು',
      'pt.form.confirm': 'ಪಾಸ್ವರ್ಡ್ ಅನ್ನು ದೃಢೀಕರಿಸಿ',
      'pt.form.firstName': 'ಮೊದಲ ಹೆಸರು',
      'pt.form.lastName': 'ಕೊನೆಯ ಹೆಸರು',
      'pt.form.phone': 'ದೂರವಾಣಿ ಸಂಖ್ಯೆ',
      'pt.form.dob': 'ಹುಟ್ಟಿದ ದಿನಾಂಕ',
      'pt.form.gender': 'ಲಿಂಗ',
      'pt.form.signinBtn': 'ಸೈನ್ ಇನ್ ಮಾಡಿ',
      'pt.form.noAccount': 'ಖಾತೆ ಇಲ್ಲವೇ?',
      'pt.form.registerLink': 'ಇಲ್ಲಿ ನೋಂದಾಯಿಸಿ',
      'pt.form.submit': 'ಉಚಿತ ಖಾತೆಯನ್ನು ರಚಿಸಿ',
      'pt.form.alreadyReg': 'ಈಗಾಗಲೇ ನೋಂದಾಯಿಸಲಾಗಿದೆಯೇ?',
      'pt.form.signinLink': 'ಇಲ್ಲಿ ಸೈನ್ ಇನ್ ಮಾಡಿ',
      'pt.form.success.title': 'ಖಾತೆಯನ್ನು ರಚಿಸಲಾಗಿದೆ!',
      'pt.form.success.sub': 'GEO ಗೆ ಸುಸ್ವಾಗತ. ನಿಮ್ಮ ಸುರಕ್ಷಿತ ಆರೋಗ್ಯ ಪೋರ್ಟಲ್ ಸಿದ್ಧವಾಗಿದೆ. ನಿಮ್ಮ ಮೊದಲ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಕಾಯ್ದಿರಿಸಲು ಸೈನ್ ಇನ್ ಮಾಡಿ.',
      'pt.form.backHome': 'ಮನೆಗೆ ಹಿಂತಿರುಗಿ',

    },

  },



};

i18n

  .use(initReactI18next)

  .init({

    resources,

    lng: getInitialLanguage(),

    fallbackLng: 'en',

    interpolation: {

      escapeValue: false,

    },

  });



// Persist language selection so it survives login redirects and reloads

i18n.on('languageChanged', (lng) => {

  if (typeof window !== 'undefined') {

    localStorage.setItem('lang', lng);

  }

});



export default i18n;


