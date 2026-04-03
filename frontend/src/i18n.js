import i18n from 'i18next';

import { initReactI18next } from 'react-i18next';



const supportedLanguages = ['en', 'hi', 'or'];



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


