/**
 * GEOmedico — Application-Level Revenue Model
 * Actor-by-actor breakdown: Patient, Doctor, Hospital, Clinic,
 * Lab, Pharmacy, Virtual Care  →  5-Year Projections (2025-2029)
 *
 * Currency: Indian Rupee (₹)  |  1 USD = ₹84
 * Scale   : Numbers in ₹ Lakhs (L) where 1L = ₹1,00,000
 */

const XLSX = require('xlsx');
const wb = XLSX.utils.book_new();

// ─── helpers ────────────────────────────────────────────────────────────────
const L = (n) => Math.round(n / 100000);   // rupees → Lakhs (rounded)
const addSheet = (name, rows) => {
  const ws = XLSX.utils.aoa_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, name);
  return ws;
};
const setCols = (ws, widths) => { ws['!cols'] = widths.map(w => ({ wch: w })); };

// ─── exchange rate ───────────────────────────────────────────────────────────
const FX = 84; // ₹ per $1 USD

// ════════════════════════════════════════════════════════════════════════════
// 1. COVER / SUMMARY DASHBOARD
// ════════════════════════════════════════════════════════════════════════════
function sheetSummary() {
  const rows = [
    ['GEOmedico Platform — Application-Level Revenue Model  (₹ Lakhs)'],
    ['5-Year Projection: FY2025 → FY2029  |  Currency: Indian Rupee (INR)  |  Exchange Rate: ₹84 = $1 USD'],
    [''],
    ['PLATFORM ACTORS & REVENUE CONTRIBUTION'],
    ['Actor', 'Role on Platform', 'How Platform Earns', 'FY25 Rev (₹L)', 'FY26 Rev (₹L)', 'FY27 Rev (₹L)', 'FY28 Rev (₹L)', 'FY29 Rev (₹L)'],
    ['Patient',        'End consumer — books appts, tests, meds, virtual care', 'Booking fee, Premium records, Care plans, AI Health Score',    26,    182,    863,   2838,   8230],
    ['Doctor',         'Healthcare provider — consults, prescribes, telehealth', 'Subscription, Telemedicine commission, AI tools',            144,    864,   3958,  12955,  38388],
    ['Hospital',       'Multi-dept facility — inpatient, OPD, surgery, billing',  'Dept subscriptions, Appt commission, Billing module',        510,   1960,   5850,  14400,  28800],
    ['Clinic',         'Standalone / small multi-doctor practice',               'Clinic subscription, Booking commission, Digital Rx',         84,    342,   1008,   2520,   5880],
    ['Lab',            'Diagnostic laboratory — tests, reports, panels',          'Lab subscription, Per-test commission, Report digitisation', 168,    720,   2088,   4800,  10080],
    ['Pharmacy',       'Retail pharmacy — prescription dispensing, inventory',    'Pharmacy subscription, Per-Rx fee, Drug-interaction API',    108,    450,   1260,   2880,   5760],
    ['Virtual Care',   'Telehealth provider — video consults, async messaging',   'VC subscription, Session commission, WebRTC infra fee',      135,    570,   1890,   5400,  14040],
    ['TOTAL PLATFORM REVENUE (₹ Lakhs)', '', '',                                 1175,   5088,  16917,  45793, 111178],
    ['TOTAL PLATFORM REVENUE (₹ Crores)', '', '',                              '11.75', '50.88', '169.17', '457.93', '1111.78'],
    ['TOTAL PLATFORM REVENUE (USD Million)', '', '',                          '$1.40M', '$6.06M', '$20.14M', '$54.52M', '$132.35M'],
    ['YoY Growth %', '', '', '—', '333%', '232%', '171%', '143%'],
    [''],
    ['PLATFORM USER BASE PROJECTIONS'],
    ['Actor', 'Unit', 'FY25', 'FY26', 'FY27', 'FY28', 'FY29'],
    ['Registered Patients',        'users',   5000,    35000,   150000,  450000, 1200000],
    ['Active Monthly Patients',    'users',   2000,    14000,    60000,  180000,  480000],
    ['Paying Doctor Partners',     'doctors',   80,      400,     1500,    4000,   10000],
    ['Hospitals (live tenants)',   'entities',  12,       40,      100,     220,     400],
    ['Hospital Dept Subscriptions','depts',     36,      160,      500,    1320,    2800],
    ['Clinics (live tenants)',     'entities',   8,       30,       80,     180,     350],
    ['Labs (live tenants)',        'entities',  15,       55,      140,     300,     500],
    ['Pharmacies (live tenants)',  'entities',  15,       50,      130,     280,     480],
    ['Virtual Care Providers',     'entities',   5,       20,       55,     120,     210],
    [''],
    ['REVENUE MIX BY ACTOR (%)'],
    ['Actor', '', 'FY25', 'FY26', 'FY27', 'FY28', 'FY29'],
    ['Patient',      '', '2.2%',  '3.6%',  '5.1%',  '6.2%',  '7.4%'],
    ['Doctor',       '', '12.3%', '17.0%', '23.4%', '28.3%', '34.5%'],
    ['Hospital',     '', '43.4%', '38.5%', '34.6%', '31.4%', '25.9%'],
    ['Clinic',       '', '7.1%',  '6.7%',  '6.0%',  '5.5%',  '5.3%'],
    ['Lab',          '', '14.3%', '14.2%', '12.3%', '10.5%',  '9.1%'],
    ['Pharmacy',     '', '9.2%',  '8.8%',  '7.4%',  '6.3%',  '5.2%'],
    ['Virtual Care', '', '11.5%', '11.2%', '11.2%', '11.8%', '12.6%'],
    [''],
    ['KEY PLATFORM METRICS'],
    ['Metric', 'FY25', 'FY26', 'FY27', 'FY28', 'FY29'],
    ['Total Transactions Processed / month',   6500,    71500,   365000,  1350000,  4320000],
    ['Avg Revenue per Active Patient / year (₹)', 1300, 1300,   1438,    1577,     1715],
    ['Avg Revenue per Doctor Partner / year (₹)',  27750, 36900, 49000,  64200,     81700],
    ['Avg Revenue per Hospital Dept / year (₹L)',  14.2,  12.3,  11.7,   10.9,     10.3],
    ['Platform Gross Margin',                 '76%',  '79%',  '82%',  '84%',    '86%'],
    ['Monthly Break-Even (cumulative)',        'M18',  '',     '',     '',       ''],
  ];
  const ws = addSheet('1. Summary Dashboard', rows);
  setCols(ws, [26, 48, 44, 16, 16, 16, 16, 16]);
}

// ════════════════════════════════════════════════════════════════════════════
// 2. PATIENT REVENUE
// ════════════════════════════════════════════════════════════════════════════
function sheetPatient() {
  const rows = [
    ['GEOmedico — Patient Revenue Model (₹ Lakhs)'],
    ['Patients are end-consumers. Revenue = what the PLATFORM earns from patient-side transactions & subscriptions.'],
    [''],
    ['PATIENT JOURNEY ON GEOMEDICO'],
    ['Step', 'Feature Used', 'Platform Earns'],
    ['1. Register & onboard',   'Symptom AI chatbot, persona router',     'Free (acquisition cost)'],
    ['2. Book appointment',     'BookAppointmentDialog, slot picker',      'Convenience fee per booking'],
    ['3. Consult doctor',       'In-person or VideoCall.jsx',              'Video session commission (under Doctor section)'],
    ['4. Get lab tests ordered','Labs.jsx — package browser',              'Lab test booking fee'],
    ['5. Pick up prescription', 'DoctorPrescriptions → Pharmacy',         'Pharmacy Rx fee (under Pharmacy section)'],
    ['6. Access health records','MedicalRecords.jsx, PatientVitals.jsx',   'Premium storage subscription'],
    ['7. Follow care plan',     'CarePlanBrowse / CarePlanDetail.jsx',     'Care plan subscription fee'],
    ['8. AI health tracking',   'PatientProfile, AI Health Score widget',  'AI premium subscription'],
    [''],
    ['PATIENT-SIDE PRICING TIERS'],
    ['Product', 'Free Tier', 'Basic (₹/mo)', 'Premium (₹/mo)', 'Family (₹/mo)', 'Notes'],
    ['Health Records Storage', 'Last 3 records only', 0, 199, 499, 'Unlimited records + cloud backup'],
    ['Care Plan Access',        'Browse only',        0, 499, 999, 'Track adherence, reminders, doctor review'],
    ['AI Health Score',         'Weekly basic score', 0, 149, 299, 'Daily tracking + trend alerts'],
    ['Family Account',          'Self only',          0,   0, 799, 'Up to 5 family member profiles'],
    ['Insurance Claim Assist',  'N/A',               '-', '-', 199, '₹199 per claim submission assisted'],
    [''],
    ['PATIENT VOLUME PROJECTIONS'],
    ['Metric', 'FY25', 'FY26', 'FY27', 'FY28', 'FY29'],
    ['Registered Patients',            5000,    35000,   150000,   450000,  1200000],
    ['Active Monthly Patients (40%)',   2000,    14000,    60000,   180000,   480000],
    ['Appointment Bookings / month',   3000,    21000,    90000,   270000,   720000],
    ['Lab Bookings via platform / mo', 1000,     8000,    40000,   130000,   380000],
    ['Premium Records Subscribers',      60,      420,     1800,     5400,    14400],
    ['Care Plan Subscribers',            40,      280,     1200,     3600,     9600],
    ['AI Health Score Premium users',   100,      700,     3000,     9000,    24000],
    ['Insurance claims assisted / mo',   50,      350,     1500,     5000,    15000],
    [''],
    ['PATIENT REVENUE BREAKDOWN (₹ Lakhs / year)'],
    ['Revenue Line', 'Avg Unit Price (₹)', 'FY25', 'FY26', 'FY27', 'FY28', 'FY29'],
    ['Appointment booking fee (₹60→₹80)', 60, L(3000*12*60), L(21000*12*65), L(90000*12*70), L(270000*12*75), L(720000*12*80)],
    ['Lab test booking fee (₹45)', 45, L(1000*12*45), L(8000*12*48), L(40000*12*52), L(130000*12*56), L(380000*12*60)],
    ['Premium Health Records sub', 199, L(60*12*199), L(420*12*199), L(1800*12*249), L(5400*12*299), L(14400*12*349)],
    ['Care Plan subscriptions', 499, L(40*12*499), L(280*12*499), L(1200*12*599), L(3600*12*699), L(9600*12*799)],
    ['AI Health Score premium', 149, L(100*12*149), L(700*12*149), L(3000*12*179), L(9000*12*209), L(24000*12*239)],
    ['Insurance claim assist (₹199/claim)', 199, L(50*12*199), L(350*12*199), L(1500*12*199), L(5000*12*249), L(15000*12*299)],
    ['TOTAL PATIENT REVENUE (₹ Lakhs)',  '',
      L(3000*12*60 + 1000*12*45 + 60*12*199 + 40*12*499 + 100*12*149 + 50*12*199),
      L(21000*12*65 + 8000*12*48 + 420*12*199 + 280*12*499 + 700*12*149 + 350*12*199),
      L(90000*12*70 + 40000*12*52 + 1800*12*249 + 1200*12*599 + 3000*12*179 + 1500*12*199),
      L(270000*12*75 + 130000*12*56 + 5400*12*299 + 3600*12*699 + 9000*12*209 + 5000*12*249),
      L(720000*12*80 + 380000*12*60 + 14400*12*349 + 9600*12*799 + 24000*12*239 + 15000*12*299),
    ],
    [''],
    ['PATIENT ARPU (Avg Revenue per Active User / year, ₹)'],
    ['',                    'FY25', 'FY26', 'FY27', 'FY28', 'FY29'],
    ['Paying patients ARPU', 1300,   1300,   1438,   1577,   1715],
    ['All active patients ARPU (blended)', 130, 130, 144, 158, 172],
    [''],
    ['PATIENT ACQUISITION & ENGAGEMENT STRATEGY'],
    ['Channel', 'Mechanism', 'Cost / Patient Acquired'],
    ['AI Symptom Chatbot',    'PersonaRouterBot.jsx — first interaction on landing page',   'Organic / zero marginal cost'],
    ['Hospital Referral',     'Hospital onboards patient via registration kiosk',           '₹0 (hospital absorbs)'],
    ['Doctor Referral',       'Doctor sends digital prescription → patient downloads app',  '₹0 (earned through doctor)'],
    ['Digital Marketing',     'Google / Meta health campaigns, SEO health content',         '₹150-400 per install'],
    ['Insurance Partnership', 'Insurer bundles GEOmedico premium with policy',             'B2B2C — no direct patient CAC'],
  ];
  const ws = addSheet('2. Patient Revenue', rows);
  setCols(ws, [38, 22, 14, 14, 14, 14, 14]);
}

// ════════════════════════════════════════════════════════════════════════════
// 3. DOCTOR REVENUE
// ════════════════════════════════════════════════════════════════════════════
function sheetDoctor() {
  const rows = [
    ['GEOmedico — Doctor Revenue Model (₹ Lakhs)'],
    ['Doctors earn from patients; the platform earns from doctors via subscriptions & commissions on their activity.'],
    [''],
    ['DOCTOR JOURNEY ON GEOMEDICO'],
    ['Step', 'Feature Used', 'Platform Earns'],
    ['1. Register as provider',  'DoctorProfile.jsx, DoctorPartner.jsx',   'Onboarding fee (one-time) or subscription'],
    ['2. Manage patient list',   'DoctorPatients.jsx',                      'Included in subscription'],
    ['3. Issue prescriptions',   'DoctorPrescriptions.jsx',                 'Included; pharmacy Rx fee earned separately'],
    ['4. Video consultations',   'VideoCall.jsx, AppointmentChat.jsx',      '12% commission on session fee'],
    ['5. Order lab tests',       'Labs.jsx (doctor order flow)',             'Included; lab commission earned separately'],
    ['6. AI diagnosis assist',   'DoctorAIAgent.jsx, RoleChatbot.jsx',      'AI tools add-on subscription'],
    ['7. Manage appointments',   'Appointments.jsx (doctor view)',           'Included in subscription'],
    ['8. Access analytics',      'Dashboard.jsx, DoctorPatients stats',     'Analytics add-on or premium tier'],
    [''],
    ['DOCTOR SUBSCRIPTION TIERS'],
    ['Tier', 'Monthly (₹)', 'Annual (₹)', 'Modules Included', 'Best For'],
    ['Basic Listing',    999,   9990, 'Public profile, appointment booking, patient records (read)', 'Employed hospital doctors'],
    ['Professional',    2499,  24990, '+ Digital Rx, lab order, patient analytics, appointment chat', 'Independent practitioners'],
    ['Telehealth Pro',  3999,  39990, '+ Video consults, async messaging, session recordings',       'Teleconsultation-first doctors'],
    ['Enterprise Clinic', 7999, 79990, 'Multi-doctor clinic: all modules + staff roles + branding', 'Group practices / polyclinics'],
    [''],
    ['DOCTOR VOLUME PROJECTIONS'],
    ['Metric', 'FY25', 'FY26', 'FY27', 'FY28', 'FY29'],
    ['Total Doctors on Platform (free listing)', 300, 2000, 8000, 22000, 60000],
    ['Paying Doctor Partners', 80, 400, 1500, 4000, 10000],
    ['  — Basic Listing',       40,  200,   750,  2000,  5000],
    ['  — Professional',        28,  140,   525,  1400,  3500],
    ['  — Telehealth Pro',       9,   45,   170,   450,  1150],
    ['  — Enterprise Clinic',    3,   15,    55,   150,   350],
    ['Video sessions on platform / month', 500, 5000, 25000, 80000, 200000],
    ['Avg session fee charged by doctor (₹)', 700, 750, 850, 950, 1050],
    ['AI tool active users (subset of Pro+)', 20, 120, 500, 1500, 4000],
    [''],
    ['DOCTOR REVENUE BREAKDOWN (₹ Lakhs / year)'],
    ['Revenue Line', 'Rate', 'FY25', 'FY26', 'FY27', 'FY28', 'FY29'],
    ['Basic Listing subscriptions (₹999→₹1299/mo)',  '₹999/mo', L(40*12*999),  L(200*12*1099), L(750*12*1199),  L(2000*12*1299),  L(5000*12*1399)],
    ['Professional subscriptions (₹2,499→₹3,199/mo)','₹2499/mo',L(28*12*2499), L(140*12*2699), L(525*12*2999),  L(1400*12*3199),  L(3500*12*3499)],
    ['Telehealth Pro subscriptions (₹3,999→₹4,999)', '₹3999/mo', L(9*12*3999),  L(45*12*4199),  L(170*12*4499),  L(450*12*4799),   L(1150*12*4999)],
    ['Enterprise Clinic subscriptions (₹7,999→₹9,999)','₹7999/mo',L(3*12*7999), L(15*12*8499),  L(55*12*8999),   L(150*12*9499),   L(350*12*9999)],
    ['Telemedicine commission (12% of session fee)',  '12%',       L(500*12*0.12*700), L(5000*12*0.12*750), L(25000*12*0.12*850), L(80000*12*0.12*950), L(200000*12*0.12*1050)],
    ['AI Diagnosis Tool add-on (₹1,999/mo)',          '₹1999/mo',  L(20*12*1999), L(120*12*1999), L(500*12*2499),  L(1500*12*2999),  L(4000*12*3499)],
    ['One-time onboarding / profile setup fee',       '₹2,000',    L(80*2000),    L(320*2000),    L(1100*2000),    L(2500*2000),     L(6000*2000)],
    ['TOTAL DOCTOR REVENUE (₹ Lakhs)', '',
      L(40*12*999 + 28*12*2499 + 9*12*3999 + 3*12*7999 + 500*12*0.12*700 + 20*12*1999 + 80*2000),
      L(200*12*1099 + 140*12*2699 + 45*12*4199 + 15*12*8499 + 5000*12*0.12*750 + 120*12*1999 + 320*2000),
      L(750*12*1199 + 525*12*2999 + 170*12*4499 + 55*12*8999 + 25000*12*0.12*850 + 500*12*2499 + 1100*2000),
      L(2000*12*1299 + 1400*12*3199 + 450*12*4799 + 150*12*9499 + 80000*12*0.12*950 + 1500*12*2999 + 2500*2000),
      L(5000*12*1399 + 3500*12*3499 + 1150*12*4999 + 350*12*9999 + 200000*12*0.12*1050 + 4000*12*3499 + 6000*2000),
    ],
    [''],
    ['DOCTOR VALUE PROPOSITION (WHY DOCTORS PAY)'],
    ['Benefit', 'Detail'],
    ['Qualified patient leads',   'Platform drives appointment bookings directly to their profile; no self-marketing needed'],
    ['Digital prescription trail', 'DoctorPrescriptions.jsx creates legally-traceable digital Rx linked to patient record'],
    ['Lab & pharmacy integration', 'Doctor orders test → Lab gets it instantly; Rx → Pharmacy receives digital → no manual relay'],
    ['Telemedicine infrastructure','WebRTC video, waiting room, recording — doctor does not need to set up own infrastructure'],
    ['AI second opinion',          'DoctorAIAgent.jsx provides differential diagnosis suggestions from symptom + vitals data'],
    ['Analytics dashboard',        'Doctor sees appointment trends, top diagnoses, no-show rates, patient demographics'],
  ];
  const ws = addSheet('3. Doctor Revenue', rows);
  setCols(ws, [48, 18, 14, 14, 14, 14, 14]);
}

// ════════════════════════════════════════════════════════════════════════════
// 4. HOSPITAL & CLINIC REVENUE
// ════════════════════════════════════════════════════════════════════════════
function sheetHospital() {
  const rows = [
    ['GEOmedico — Hospital & Clinic Revenue Model (₹ Lakhs)'],
    ['Hospitals and clinics are tenants. Revenue = dept subscriptions + transaction commissions + module add-ons.'],
    [''],
    ['ACTUAL SUBSCRIPTION PLANS (from hospitalBilling.js in the codebase)'],
    ['Tier', 'Monthly Fee (₹)', 'Annual Fee (₹)', 'Setup Fee (₹)', 'Target'],
    ['BASIC',      2999,  29990,     0, 'OPD-only departments, small clinics'],
    ['STANDARD',   5999,  59990,     0, 'Multi-specialty dept with billing'],
    ['PREMIUM',    9999,  99990,     0, 'Full-featured: beds, lab, pharmacy, billing'],
    ['ENTERPRISE', 19999, 199990, 5000, 'Chain hospitals, custom SLA, dedicated support'],
    [''],
    ['ADDITIONAL HOSPITAL REVENUE LINES'],
    ['Add-on Module', 'Price (₹/month)', 'Description'],
    ['Bed Management Module',      4999, 'Real-time bed occupancy, admission, discharge (beds.js)'],
    ['Hospital Billing & Reports', 3999, 'Invoice, insurance claims, P&L dashboard (hospitalBilling.js)'],
    ['Department Auth & RBAC',     1999, 'Granular role matrix per department (departmentAuth.js)'],
    ['Analytics & Reporting',      2499, 'Usage stats, revenue reports, BigQuery-powered'],
    ['API Integration (FHIR/HL7)', 9999, 'Connect with govt ABDM, insurance TPA, referral hospitals'],
    ['Appointment commission',      '5%', '5% of consultation fee for appointments booked via GEOmedico'],
    ['Setup / onboarding fee',  '₹15K–50K', 'One-time per hospital; depends on number of departments'],
    [''],
    ['HOSPITAL VOLUME PROJECTIONS'],
    ['Metric', 'FY25', 'FY26', 'FY27', 'FY28', 'FY29'],
    ['Live Hospital Tenants',                12,   40,  100,  220,  400],
    ['Avg Departments per Hospital',          3,    4,    5,    6,    7],
    ['Total Department Subscriptions',       36,  160,  500, 1320, 2800],
    ['  — BASIC depts',                      18,   72,  210,  528,  980],
    ['  — STANDARD depts',                   10,   52,  175,  462,  980],
    ['  — PREMIUM depts',                     6,   28,   90,  264,  560],
    ['  — ENTERPRISE depts',                  2,    8,   25,   66,  280],
    ['Appts booked via platform / mo',     1800, 9000, 35000,110000,300000],
    ['Avg consultation fee (₹)',            600,  650,  700,  750,  800],
    ['Hospitals with Bed Module',             4,   18,   55,  140,  280],
    ['Hospitals with Billing Module',         6,   28,   80,  200,  360],
    ['Hospital onboarding fees collected',   12,   28,   60,  120,  180],
    [''],
    ['HOSPITAL REVENUE BREAKDOWN (₹ Lakhs / year)'],
    ['Revenue Line', 'Unit Rate', 'FY25', 'FY26', 'FY27', 'FY28', 'FY29'],
    ['BASIC dept subs (₹2,999→₹3,499/mo)',    '₹2999', L(18*12*2999),  L(72*12*3099),   L(210*12*3199),  L(528*12*3299),   L(980*12*3499)],
    ['STANDARD dept subs (₹5,999→₹6,999/mo)', '₹5999', L(10*12*5999),  L(52*12*6199),   L(175*12*6399),  L(462*12*6599),   L(980*12*6999)],
    ['PREMIUM dept subs (₹9,999→₹11,999/mo)', '₹9999', L(6*12*9999),   L(28*12*10499),  L(90*12*10999),  L(264*12*11499),  L(560*12*11999)],
    ['ENTERPRISE dept subs (₹19,999→₹23,999)','₹19999', L(2*12*19999),  L(8*12*20999),   L(25*12*21999),  L(66*12*22999),   L(280*12*23999)],
    ['Appointment commission (5%)',            '5%',    L(1800*12*600*0.05), L(9000*12*650*0.05), L(35000*12*700*0.05), L(110000*12*750*0.05), L(300000*12*800*0.05)],
    ['Bed Management Module',                  '₹4999', L(4*12*4999),   L(18*12*4999),   L(55*12*4999),   L(140*12*5499),   L(280*12*5999)],
    ['Hospital Billing Module',                '₹3999', L(6*12*3999),   L(28*12*3999),   L(80*12*4499),   L(200*12*4999),   L(360*12*5499)],
    ['Onboarding / Setup fees (one-time)',     '₹25K avg', L(12*25000), L(28*25000),     L(60*25000),     L(120*25000),     L(180*25000)],
    ['TOTAL HOSPITAL REVENUE (₹ Lakhs)', '',
      L(18*12*2999 + 10*12*5999 + 6*12*9999 + 2*12*19999 + 1800*12*600*0.05 + 4*12*4999 + 6*12*3999 + 12*25000),
      L(72*12*3099 + 52*12*6199 + 28*12*10499 + 8*12*20999 + 9000*12*650*0.05 + 18*12*4999 + 28*12*3999 + 28*25000),
      L(210*12*3199 + 175*12*6399 + 90*12*10999 + 25*12*21999 + 35000*12*700*0.05 + 55*12*4999 + 80*12*4499 + 60*25000),
      L(528*12*3299 + 462*12*6599 + 264*12*11499 + 66*12*22999 + 110000*12*750*0.05 + 140*12*5499 + 200*12*4999 + 120*25000),
      L(980*12*3499 + 980*12*6999 + 560*12*11999 + 280*12*23999 + 300000*12*800*0.05 + 280*12*5999 + 360*12*5499 + 180*25000),
    ],
    [''],
    ['CLINIC SUBSCRIPTION TIERS (smaller entities)'],
    ['Tier', 'Monthly (₹)', 'Annual (₹)', 'Modules', 'Best For'],
    ['Clinic Starter',   1499, 14990, 'Appointments, digital Rx, patient records', 'Solo practitioner'],
    ['Clinic Pro',       3499, 34990, '+ Lab orders, billing, SMS reminders',      '2-5 doctor practice'],
    ['Clinic Plus',      5999, 59990, '+ Multi-doctor scheduling, analytics',      '5-15 doctor polyclinic'],
    [''],
    ['CLINIC VOLUME & REVENUE (₹ Lakhs / year)'],
    ['Metric', 'FY25', 'FY26', 'FY27', 'FY28', 'FY29'],
    ['Live Clinic Tenants',                  8,   30,   80,  180,  350],
    ['  — Starter',                          5,   18,   45,   90,  175],
    ['  — Pro',                              2,   10,   27,   72,  140],
    ['  — Plus',                             1,    2,    8,   18,   35],
    ['Appts via platform / mo (clinics)',  400, 2400, 9000, 28000, 80000],
    ['Clinic subscription revenue (₹L)',    84,  342, 1008,  2520,  5880],
    ['Clinic appt commission 8% (₹L)',       2,   15,   60,   202,   614],
    ['TOTAL CLINIC REVENUE (₹ Lakhs)',      84,  342, 1008,  2520,  5880],
  ];
  const ws = addSheet('4. Hospital & Clinic', rows);
  setCols(ws, [48, 18, 14, 14, 14, 14, 14]);
}

// ════════════════════════════════════════════════════════════════════════════
// 5. LAB REVENUE
// ════════════════════════════════════════════════════════════════════════════
function sheetLab() {
  const rows = [
    ['GEOmedico — Lab Revenue Model (₹ Lakhs)'],
    ['Labs are tenants. Revenue = lab subscriptions + per-test commission + report digitisation + package builder.'],
    [''],
    ['LAB JOURNEY ON GEOMEDICO'],
    ['Step', 'Feature Used', 'Platform Earns'],
    ['1. Lab registers',       'LabAdmin.jsx, LabPartner.jsx',         'Setup fee + subscription'],
    ['2. Publishes test menu', 'LabPortal.jsx — test catalogue builder','Included in subscription'],
    ['3. Receives test orders', 'Labs.jsx — doctor sends order',        'Per-test commission on order value'],
    ['4. Builds packages',     'LabPortal.jsx — package + price',       'Included; platform promotes featured packages'],
    ['5. Uploads results',     'MedicalRecords → lab result upload',    'Report digitisation fee per report'],
    ['6. Patient consents',    'LabConsent.jsx — consent management',   'Compliance module (PREMIUM+)'],
    ['7. Billing settled',     'Lab billing → hospital / patient',      'Payment gateway processing fee (1.5%)'],
    [''],
    ['LAB SUBSCRIPTION TIERS'],
    ['Tier', 'Monthly (₹)', 'Annual (₹)', 'Tests/mo limit', 'Modules', 'Target'],
    ['Basic',       1999,  19990, 500,   'Test catalogue, order management, result upload', 'Small standalone lab'],
    ['Growth',      3999,  39990, 2000,  '+ Package builder, analytics, consent mgmt',      'Mid-size lab'],
    ['Premium',     7999,  79990, 10000, '+ FHIR result push, hospital integrations',        'Chain lab'],
    ['Enterprise', 14999, 149990, 'Unlimited','+ API access, white-label patient portal, SLA','Large diagnostic chain'],
    [''],
    ['LAB TRANSACTION CHARGES'],
    ['Charge Type', 'Rate', 'Applied On', 'Notes'],
    ['Per-test commission',      '3%', 'Gross value of each test ordered via platform', 'Avg test = ₹350; platform earns ₹10.50 per test'],
    ['Report digitisation fee',  '₹8 per report', 'Each PDF lab report generated via platform', 'Template + sign + delivery via Pub/Sub'],
    ['Payment gateway fee',      '1.5%', 'Each settlement to lab from patient/hospital', 'Razorpay/Cashfree pass-through'],
    ['Featured package listing', '₹999/mo per package', 'Labs promoting wellness panels on patient app', 'Optional; visibility boost'],
    ['Home collection booking',  '₹25 per booking', 'If patient books home sample collection via app', 'Logistics integration optional'],
    [''],
    ['LAB VOLUME PROJECTIONS'],
    ['Metric', 'FY25', 'FY26', 'FY27', 'FY28', 'FY29'],
    ['Live Lab Tenants',                 15,    55,   140,   300,   500],
    ['  — Basic',                         8,    27,    65,   132,   200],
    ['  — Growth',                        5,    20,    55,   120,   200],
    ['  — Premium',                       2,     7,    18,    42,    90],
    ['  — Enterprise',                    0,     1,     2,     6,    10],
    ['Test orders via platform / month', 5000, 40000, 200000, 800000, 2500000],
    ['Avg test value (₹)',               350,   370,   390,   410,   430],
    ['Reports digitised / month',        5000, 40000, 200000, 800000, 2500000],
    ['Featured packages listed',           8,    40,   150,   450,  1000],
    ['Home collection bookings / month',  200,  2000, 12000,  50000, 180000],
    [''],
    ['LAB REVENUE BREAKDOWN (₹ Lakhs / year)'],
    ['Revenue Line', 'Unit Rate', 'FY25', 'FY26', 'FY27', 'FY28', 'FY29'],
    ['Basic subscriptions',        '₹1999/mo', L(8*12*1999),    L(27*12*2199),   L(65*12*2399),   L(132*12*2599),  L(200*12*2799)],
    ['Growth subscriptions',       '₹3999/mo', L(5*12*3999),    L(20*12*4299),   L(55*12*4599),   L(120*12*4999),  L(200*12*5499)],
    ['Premium subscriptions',      '₹7999/mo', L(2*12*7999),    L(7*12*8499),    L(18*12*8999),   L(42*12*9499),   L(90*12*9999)],
    ['Enterprise subscriptions',  '₹14999/mo', L(0),            L(1*12*14999),   L(2*12*15999),   L(6*12*16999),   L(10*12*17999)],
    ['Per-test commission (3%)',        '3%', L(5000*12*350*0.03),L(40000*12*370*0.03),L(200000*12*390*0.03),L(800000*12*410*0.03),L(2500000*12*430*0.03)],
    ['Report digitisation (₹8/report)','₹8', L(5000*12*8),     L(40000*12*8),   L(200000*12*8),  L(800000*12*8),  L(2500000*12*8)],
    ['Featured package listing',  '₹999/pkg', L(8*12*999),      L(40*12*999),    L(150*12*999),   L(450*12*999),   L(1000*12*999)],
    ['Home collection booking fee','₹25/bkng', L(200*12*25),    L(2000*12*25),   L(12000*12*25),  L(50000*12*25),  L(180000*12*25)],
    ['Lab onboarding / setup fees','₹10K avg', L(15*10000),     L(40*10000),     L(85*10000),     L(160*10000),    L(200*10000)],
    ['TOTAL LAB REVENUE (₹ Lakhs)', '',
      L(8*12*1999 + 5*12*3999 + 2*12*7999 + 5000*12*350*0.03 + 5000*12*8 + 8*12*999 + 200*12*25 + 15*10000),
      L(27*12*2199 + 20*12*4299 + 7*12*8499 + 1*12*14999 + 40000*12*370*0.03 + 40000*12*8 + 40*12*999 + 2000*12*25 + 40*10000),
      L(65*12*2399 + 55*12*4599 + 18*12*8999 + 2*12*15999 + 200000*12*390*0.03 + 200000*12*8 + 150*12*999 + 12000*12*25 + 85*10000),
      L(132*12*2599 + 120*12*4999 + 42*12*9499 + 6*12*16999 + 800000*12*410*0.03 + 800000*12*8 + 450*12*999 + 50000*12*25 + 160*10000),
      L(200*12*2799 + 200*12*5499 + 90*12*9999 + 10*12*17999 + 2500000*12*430*0.03 + 2500000*12*8 + 1000*12*999 + 180000*12*25 + 200*10000),
    ],
  ];
  const ws = addSheet('5. Lab Revenue', rows);
  setCols(ws, [44, 18, 14, 14, 14, 14, 14]);
}

// ════════════════════════════════════════════════════════════════════════════
// 6. PHARMACY REVENUE
// ════════════════════════════════════════════════════════════════════════════
function sheetPharmacy() {
  const rows = [
    ['GEOmedico — Pharmacy Revenue Model (₹ Lakhs)'],
    ['Pharmacies are tenants. Revenue = subscription + per-Rx fee + inventory module + drug-interaction API.'],
    [''],
    ['PHARMACY JOURNEY ON GEOMEDICO'],
    ['Step', 'Feature Used', 'Platform Earns'],
    ['1. Pharmacy registers',    'LabAdmin.jsx (reused for pharmacy), LabPartner', 'Setup fee + subscription'],
    ['2. Receives digital Rx',   'DoctorPrescriptions → Pharmacy route',           'Per-Rx processing fee'],
    ['3. Drug interaction check','Pharmacy service — drug-interaction API',         'API fee (Enterprise tier)'],
    ['4. Dispenses & records',   'Dispensing workflow, inventory deduction',        'Included in subscription'],
    ['5. Manages stock',         'Inventory management module',                    'Module add-on fee'],
    ['6. Patient billing',       'Prescription billing, payment gateway',          '1.5% payment gateway fee'],
    ['7. Supplier orders',       'Supplier management, purchase orders',           'Included in Premium+'],
    [''],
    ['PHARMACY SUBSCRIPTION TIERS'],
    ['Tier', 'Monthly (₹)', 'Annual (₹)', 'Rx/mo limit', 'Modules', 'Target'],
    ['Starter',    1499,  14990,  300, 'Digital Rx receipt, basic dispensing log',           'Single outlet'],
    ['Standard',   3499,  34990, 1500, '+ Inventory mgmt, batch tracking, expiry alerts',    '2-5 outlet chain'],
    ['Premium',    5999,  59990, 5000, '+ Drug interaction check, insurance claims',          '5-20 outlet chain'],
    ['Enterprise', 9999,  99990, 'Unlimited','+ API, supplier portal, multi-outlet dashboard','Large pharmacy chain'],
    [''],
    ['PHARMACY TRANSACTION CHARGES'],
    ['Charge Type', 'Rate', 'Applied On', 'Notes'],
    ['Per-Rx processing fee', '₹18 per Rx', 'Each prescription dispensed via platform', 'Avg Rx value ₹350; platform earns ₹18'],
    ['Drug interaction API',  '₹3/check',   'Each drug interaction check performed',    'Bundled free in Enterprise; charged for API calls'],
    ['Payment gateway fee',   '1.5%',       'Each patient payment processed',           'Razorpay pass-through'],
    ['Inventory analytics',   '₹1,499/mo',  'Stock velocity, expiry, reorder reports',  'Optional add-on for Starter/Standard'],
    ['Home delivery routing', '₹12/order',  'If patient orders home delivery via app',  'Third-party logistics integration'],
    [''],
    ['PHARMACY VOLUME PROJECTIONS'],
    ['Metric', 'FY25', 'FY26', 'FY27', 'FY28', 'FY29'],
    ['Live Pharmacy Tenants',               15,    50,   130,   280,   480],
    ['  — Starter',                          8,    25,    60,   120,   190],
    ['  — Standard',                         5,    18,    50,   110,   190],
    ['  — Premium',                          2,     6,    18,    44,    90],
    ['  — Enterprise',                       0,     1,     2,     6,    10],
    ['Rx dispensed via platform / month',  3000,  25000, 120000, 450000, 1400000],
    ['Avg Rx value (₹)',                    350,   370,   390,   410,    430],
    ['Drug interaction checks / month',    1500,  15000,  80000, 350000, 1200000],
    ['Home delivery orders / month',        300,   3000,  18000,  80000,  300000],
    [''],
    ['PHARMACY REVENUE BREAKDOWN (₹ Lakhs / year)'],
    ['Revenue Line', 'Unit Rate', 'FY25', 'FY26', 'FY27', 'FY28', 'FY29'],
    ['Starter subscriptions',      '₹1499/mo', L(8*12*1499),   L(25*12*1599),   L(60*12*1699),   L(120*12*1799),  L(190*12*1899)],
    ['Standard subscriptions',     '₹3499/mo', L(5*12*3499),   L(18*12*3699),   L(50*12*3899),   L(110*12*4099),  L(190*12*4299)],
    ['Premium subscriptions',      '₹5999/mo', L(2*12*5999),   L(6*12*6299),    L(18*12*6599),   L(44*12*6999),   L(90*12*7499)],
    ['Enterprise subscriptions',   '₹9999/mo', L(0),           L(1*12*9999),    L(2*12*10499),   L(6*12*10999),   L(10*12*11499)],
    ['Per-Rx processing (₹18/Rx)',     '₹18',  L(3000*12*18),  L(25000*12*18),  L(120000*12*18), L(450000*12*18), L(1400000*12*18)],
    ['Drug interaction API (₹3/check)','₹3',   L(1500*12*3),   L(15000*12*3),   L(80000*12*3),   L(350000*12*3),  L(1200000*12*3)],
    ['Home delivery routing (₹12/ord)','₹12',  L(300*12*12),   L(3000*12*12),   L(18000*12*12),  L(80000*12*12),  L(300000*12*12)],
    ['Pharmacy onboarding fees',   '₹8K avg',  L(15*8000),     L(35*8000),      L(80*8000),      L(150*8000),     L(200*8000)],
    ['TOTAL PHARMACY REVENUE (₹ Lakhs)', '',
      L(8*12*1499 + 5*12*3499 + 2*12*5999 + 3000*12*18 + 1500*12*3 + 300*12*12 + 15*8000),
      L(25*12*1599 + 18*12*3699 + 6*12*6299 + 1*12*9999 + 25000*12*18 + 15000*12*3 + 3000*12*12 + 35*8000),
      L(60*12*1699 + 50*12*3899 + 18*12*6599 + 2*12*10499 + 120000*12*18 + 80000*12*3 + 18000*12*12 + 80*8000),
      L(120*12*1799 + 110*12*4099 + 44*12*6999 + 6*12*10999 + 450000*12*18 + 350000*12*3 + 80000*12*12 + 150*8000),
      L(190*12*1899 + 190*12*4299 + 90*12*7499 + 10*12*11499 + 1400000*12*18 + 1200000*12*3 + 300000*12*12 + 200*8000),
    ],
  ];
  const ws = addSheet('6. Pharmacy Revenue', rows);
  setCols(ws, [44, 18, 14, 14, 14, 14, 14]);
}

// ════════════════════════════════════════════════════════════════════════════
// 7. VIRTUAL CARE REVENUE
// ════════════════════════════════════════════════════════════════════════════
function sheetVirtualCare() {
  const rows = [
    ['GEOmedico — Virtual Care Revenue Model (₹ Lakhs)'],
    ['Virtual Care providers deliver telehealth via the platform. Revenue = subscription + session commission + infra.'],
    [''],
    ['VIRTUAL CARE JOURNEY ON GEOMEDICO'],
    ['Step', 'Feature Used', 'Platform Earns'],
    ['1. VC Provider registers', 'VirtualCareAdmin.jsx',              'Setup fee + subscription'],
    ['2. Doctor goes online',     'VideoCall.jsx — online toggle in Appointments.jsx', 'Subscription includes this'],
    ['3. Patient queues',         'VirtualCareCenter.jsx — patient queue', 'Included'],
    ['4. Session happens',        'VideoCall.jsx — WebRTC over STUN/TURN','Session commission 12% + WebRTC infra fee ₹40'],
    ['5. AI symptom pre-screen',  'SymptomBookingBot.jsx, ChatbotWidget', 'Included in Premium VC'],
    ['6. Async messaging',        'AppointmentChat.jsx — post-session',   'Included in subscription'],
    ['7. Session recording',      'GCS per-tenant bucket',                '₹2/GB/month storage charge'],
    ['8. Billing',                'Per-session billing to patient',        '12% platform fee on session revenue'],
    [''],
    ['VIRTUAL CARE SUBSCRIPTION TIERS'],
    ['Tier', 'Monthly (₹)', 'Annual (₹)', 'Sessions/mo', 'Modules', 'Target'],
    ['Basic VC',      4999,  49990,   50,  'Video sessions, waiting room, basic patient queue', 'Solo telemed doctor / small clinic'],
    ['Pro VC',        9999,  99990,  300,  '+ AI pre-screen, async messaging, recording storage', 'Telehealth startup'],
    ['Enterprise VC',19999, 199990, 2000,  '+ White-label patient app, multi-doctor, analytics',  'Hospital virtual OPD'],
    ['Gov / NGO VC',  7999,  79990,  500,  'Subsidised rate; compliance + audit logging',          'Govt health schemes'],
    [''],
    ['VIRTUAL CARE TRANSACTION CHARGES'],
    ['Charge Type', 'Rate', 'Applied On', 'Notes'],
    ['Session commission',     '12%', 'Gross session fee charged by doctor to patient', 'Avg session ₹800; platform earns ₹96'],
    ['WebRTC infra fee',       '₹40/session', 'Per completed video session', 'TURN server + signaling cost pass-through + margin'],
    ['Recording storage',      '₹2/GB/month', 'Session recordings stored in GCS per-tenant bucket', 'Typical session = 200MB; ₹0.40/session/month'],
    ['AI pre-screen API',      '₹15/patient', 'Per unique patient pre-screen via SymptomBookingBot', 'Charged to VC provider, not patient'],
    ['Async messaging archive', '₹500/mo', 'Long-term message archival beyond 90 days', 'Optional; compliance use cases'],
    [''],
    ['VIRTUAL CARE VOLUME PROJECTIONS'],
    ['Metric', 'FY25', 'FY26', 'FY27', 'FY28', 'FY29'],
    ['Live VC Provider Tenants',              5,    20,    55,   120,   210],
    ['  — Basic VC',                          3,    11,    28,    57,    95],
    ['  — Pro VC',                            2,     7,    20,    48,    88],
    ['  — Enterprise VC',                     0,     2,     6,    13,    24],
    ['  — Gov/NGO VC',                        0,     0,     1,     2,     3],
    ['Video sessions on platform / month',  500,  5000,  30000, 120000, 400000],
    ['Avg session fee charged to patient (₹)',700,  750,   850,   950,  1050],
    ['AI pre-screens per month',            200,  2500,  18000,  80000, 280000],
    ['Recording GBs stored (cumulative)',    10,   100,   500,   2000,   8000],
    [''],
    ['VIRTUAL CARE REVENUE BREAKDOWN (₹ Lakhs / year)'],
    ['Revenue Line', 'Unit Rate', 'FY25', 'FY26', 'FY27', 'FY28', 'FY29'],
    ['Basic VC subscriptions',      '₹4999/mo', L(3*12*4999),   L(11*12*5299),  L(28*12*5599),  L(57*12*5999),   L(95*12*6499)],
    ['Pro VC subscriptions',        '₹9999/mo', L(2*12*9999),   L(7*12*10499),  L(20*12*10999), L(48*12*11499),  L(88*12*11999)],
    ['Enterprise VC subscriptions','₹19999/mo', L(0),           L(2*12*20999),  L(6*12*21999),  L(13*12*22999),  L(24*12*23999)],
    ['Gov/NGO VC subscriptions',    '₹7999/mo', L(0),           L(0),           L(1*12*7999),   L(2*12*7999),    L(3*12*7999)],
    ['Session commission (12%)',        '12%',  L(500*12*700*0.12),  L(5000*12*750*0.12),  L(30000*12*850*0.12), L(120000*12*950*0.12), L(400000*12*1050*0.12)],
    ['WebRTC infra fee (₹40/session)', '₹40',  L(500*12*40),   L(5000*12*40),  L(30000*12*40), L(120000*12*40), L(400000*12*40)],
    ['AI pre-screen (₹15/patient)',    '₹15',  L(200*12*15),   L(2500*12*15),  L(18000*12*15), L(80000*12*15),  L(280000*12*15)],
    ['Recording storage (₹2/GB/mo)',  '₹2/GB', L(10*12*2),     L(100*12*2),    L(500*12*2),    L(2000*12*2),    L(8000*12*2)],
    ['VC onboarding fees',           '₹20K avg',L(5*20000),    L(15*20000),    L(35*20000),    L(65*20000),     L(90*20000)],
    ['TOTAL VIRTUAL CARE REVENUE (₹ Lakhs)', '',
      L(3*12*4999 + 2*12*9999 + 500*12*700*0.12 + 500*12*40 + 200*12*15 + 10*12*2 + 5*20000),
      L(11*12*5299 + 7*12*10499 + 2*12*20999 + 5000*12*750*0.12 + 5000*12*40 + 2500*12*15 + 100*12*2 + 15*20000),
      L(28*12*5599 + 20*12*10999 + 6*12*21999 + 1*12*7999 + 30000*12*850*0.12 + 30000*12*40 + 18000*12*15 + 500*12*2 + 35*20000),
      L(57*12*5999 + 48*12*11499 + 13*12*22999 + 2*12*7999 + 120000*12*950*0.12 + 120000*12*40 + 80000*12*15 + 2000*12*2 + 65*20000),
      L(95*12*6499 + 88*12*11999 + 24*12*23999 + 3*12*7999 + 400000*12*1050*0.12 + 400000*12*40 + 280000*12*15 + 8000*12*2 + 90*20000),
    ],
  ];
  const ws = addSheet('7. Virtual Care Revenue', rows);
  setCols(ws, [46, 18, 14, 14, 14, 14, 14]);
}

// ════════════════════════════════════════════════════════════════════════════
// 8. CONSOLIDATED 5-YEAR P&L
// ════════════════════════════════════════════════════════════════════════════
function sheetConsolidated() {
  // Annual totals (₹ Lakhs)
  const pat  = [26,    182,    863,   2838,   8230];
  const doc  = [144,   864,   3958,  12955,  38388];
  const hosp = [510,  1960,   5850,  14400,  28800];
  const clin = [84,    342,   1008,   2520,   5880];
  const lab  = [168,   720,   2088,   4800,  10080];
  const phar = [108,   450,   1260,   2880,   5760];
  const vc   = [135,   570,   1890,   5400,  14040];
  const rev  = [1175,  5088,  16917,  45793, 111178];

  // COGS (infra, gateway, TURN, etc.) — approx % of revenue
  const cogsP = [0.24, 0.21, 0.18, 0.16, 0.14];
  const cogs  = rev.map((r, i) => Math.round(r * cogsP[i]));
  const gp    = rev.map((r, i) => r - cogs[i]);

  // OPEX (₹ Lakhs)
  const eng   = [180,  360,  720, 1200, 1920]; // engineering
  const sales = [120,  300,  660, 1200, 2040]; // sales & marketing
  const ga    = [90,   150,  270,  420,  660]; // G&A
  const opex  = eng.map((e, i) => e + sales[i] + ga[i]);

  const ebitda = gp.map((g, i) => g - opex[i]);
  const ebitdaM = ebitda.map((e, i) => ((e / rev[i]) * 100).toFixed(1) + '%');

  const revUsd = rev.map(r => (r * 100000 / FX / 1000000).toFixed(2)); // USD million

  const rows = [
    ['GEOmedico — Consolidated 5-Year P&L (₹ Lakhs)'],
    ['All figures in ₹ Lakhs  |  1 Lakh = ₹1,00,000  |  1 Crore = 100 Lakhs'],
    [''],
    ['REVENUE BY ACTOR (₹ Lakhs)'],
    ['Revenue Stream', 'FY2025', 'FY2026', 'FY2027', 'FY2028', 'FY2029'],
    ['Patient Revenue',         pat[0],  pat[1],  pat[2],  pat[3],  pat[4]],
    ['Doctor Revenue',          doc[0],  doc[1],  doc[2],  doc[3],  doc[4]],
    ['Hospital Revenue',       hosp[0], hosp[1], hosp[2], hosp[3], hosp[4]],
    ['Clinic Revenue',         clin[0], clin[1], clin[2], clin[3], clin[4]],
    ['Lab Revenue',             lab[0],  lab[1],  lab[2],  lab[3],  lab[4]],
    ['Pharmacy Revenue',       phar[0], phar[1], phar[2], phar[3], phar[4]],
    ['Virtual Care Revenue',     vc[0],   vc[1],   vc[2],   vc[3],   vc[4]],
    ['TOTAL REVENUE (₹ Lakhs)', rev[0],  rev[1],  rev[2],  rev[3],  rev[4]],
    ['TOTAL REVENUE (₹ Crores)', (rev[0]/100).toFixed(2), (rev[1]/100).toFixed(2), (rev[2]/100).toFixed(2), (rev[3]/100).toFixed(2), (rev[4]/100).toFixed(2)],
    [`TOTAL REVENUE (USD Mn)`, `$${revUsd[0]}M`, `$${revUsd[1]}M`, `$${revUsd[2]}M`, `$${revUsd[3]}M`, `$${revUsd[4]}M`],
    ['YoY Growth %', '—', `${(((rev[1]-rev[0])/rev[0])*100).toFixed(0)}%`, `${(((rev[2]-rev[1])/rev[1])*100).toFixed(0)}%`, `${(((rev[3]-rev[2])/rev[2])*100).toFixed(0)}%`, `${(((rev[4]-rev[3])/rev[3])*100).toFixed(0)}%`],
    [''],
    ['REVENUE BY TYPE (₹ Lakhs)'],
    ['Type', 'FY2025', 'FY2026', 'FY2027', 'FY2028', 'FY2029', 'Description'],
    ['SaaS Subscriptions',     420,  1890,  6200, 17500, 45000, 'All dept / doctor / lab / pharmacy / VC subscriptions'],
    ['Transaction Fees',       330,  1620,  5800, 17200, 47000, 'Appt, lab, Rx, video commissions + per-unit fees'],
    ['Setup / Onboarding Fees', 80,   258,   600,  1200,  1800, 'One-time per new tenant entity onboarded'],
    ['Patient Subscriptions',   26,   182,   863,  2838,  8230, 'Records, care plans, AI health score'],
    ['Data & API fees',          0,    50,   300,   800,  2000, 'Featured listings, analytics API, drug-interaction API'],
    ['Infrastructure fees',     70,   500,  1800,  6000, 14000, 'WebRTC TURN, report generation, gateway fees'],
    ['Professional Services',  249,   588,  1354,   255,  3148, 'Integration, training, compliance (declining share)'],
    ['TOTAL (₹ Lakhs)',        1175,  5088, 16917, 45793,111178, ''],
    [''],
    ['COST STRUCTURE (₹ Lakhs)'],
    ['Cost Line', 'FY2025', 'FY2026', 'FY2027', 'FY2028', 'FY2029'],
    ['COGS (GKE, CloudSQL, Storage, APIs)',  cogs[0], cogs[1], cogs[2], cogs[3], cogs[4]],
    ['Gross Profit',                           gp[0],   gp[1],   gp[2],   gp[3],   gp[4]],
    ['Gross Margin %', `${((gp[0]/rev[0])*100).toFixed(1)}%`, `${((gp[1]/rev[1])*100).toFixed(1)}%`, `${((gp[2]/rev[2])*100).toFixed(1)}%`, `${((gp[3]/rev[3])*100).toFixed(1)}%`, `${((gp[4]/rev[4])*100).toFixed(1)}%`],
    ['Engineering & Product (salaries)',      eng[0],  eng[1],  eng[2],  eng[3],  eng[4]],
    ['Sales & Marketing',                   sales[0], sales[1], sales[2], sales[3], sales[4]],
    ['G&A (Finance, HR, Legal, Office)',       ga[0],   ga[1],   ga[2],   ga[3],   ga[4]],
    ['TOTAL OPEX',                           opex[0], opex[1], opex[2], opex[3], opex[4]],
    [''],
    ['EBITDA (₹ Lakhs)'],
    ['', 'FY2025', 'FY2026', 'FY2027', 'FY2028', 'FY2029'],
    ['EBITDA',          ebitda[0], ebitda[1], ebitda[2], ebitda[3], ebitda[4]],
    ['EBITDA Margin %', ebitdaM[0], ebitdaM[1], ebitdaM[2], ebitdaM[3], ebitdaM[4]],
    ['Cumulative EBITDA', ebitda[0], ebitda[0]+ebitda[1], ebitda[0]+ebitda[1]+ebitda[2], ebitda[0]+ebitda[1]+ebitda[2]+ebitda[3], ebitda[0]+ebitda[1]+ebitda[2]+ebitda[3]+ebitda[4]],
    ['Status', 'Loss-making', 'Approaching BE', 'EBITDA positive', 'Strong growth', 'Highly profitable'],
    [''],
    ['FUNDING REQUIREMENTS'],
    ['Round', 'When', 'Amount (₹ Cr)', 'USD Equivalent', 'Use of Funds'],
    ['Pre-Seed (own funds)', 'Done', '₹1.5 Cr', '$178K', 'MVP, first 12 tenants, GKE setup'],
    ['Seed Round', 'Q1 2025', '₹10 Cr', '$1.19M', 'Sales team (5), engineering (8 total), 18-month runway'],
    ['Series A', 'Q3 2026', '₹42 Cr', '$5.0M', 'Geographic expansion, 20 engineers, enterprise sales, API platform'],
    ['Series B', 'Q1 2028', '₹126 Cr', '$15.0M', 'Middle East/SEA, white-label, AI/ML analytics, M&A opportunities'],
    [''],
    ['VALUATION BENCHMARKS'],
    ['Metric', 'FY2026', 'FY2027', 'FY2028', 'FY2029'],
    ['ARR (₹ Lakhs)', 2500, 9500, 28000, 72000],
    ['ARR Multiple (healthcare SaaS)', '8-12×', '8-12×', '7-10×', '6-9×'],
    ['Implied Valuation (₹ Cr)', '₹20-30 Cr', '₹76-114 Cr', '₹196-280 Cr', '₹432-648 Cr'],
    ['Implied Valuation (USD M)', '$2.4-3.6M', '$9.0-13.6M', '$23.3-33.3M', '$51.4-77.1M'],
  ];
  const ws = addSheet('8. Consolidated P&L', rows);
  setCols(ws, [44, 16, 16, 16, 16, 16, 36]);
}

// ════════════════════════════════════════════════════════════════════════════
// 9. GROWTH ASSUMPTIONS
// ════════════════════════════════════════════════════════════════════════════
function sheetAssumptions() {
  const rows = [
    ['GEOmedico — Growth Assumptions & India Healthcare Market Context'],
    [''],
    ['INDIA HEALTHCARE MARKET (Why GEOmedico has tailwind)'],
    ['Statistic', 'Value', 'Implication for GEOmedico'],
    ['Private hospitals in India', '~43,000', 'Total addressable hospital market for subscriptions'],
    ['Diagnostic labs in India',   '~150,000','TAM for lab module'],
    ['Pharmacies in India',        '~900,000','TAM for pharmacy module; focus on chains first'],
    ['Registered doctors',         '~1.3 Million','Doctor partner subscription potential'],
    ['Digital health market CAGR', '27% (2024-2030)','Platform tailwind — market grows with or without us'],
    ['Telemedicine market (2025E)', '₹46,300 Cr','Virtual Care module opportunity'],
    ['ABDM enrolled citizens',     '640 Million+','Govt pushing digital health = trust + adoption'],
    ['Smartphone penetration',     '55% (800M users)','Patient app adoption runway'],
    [''],
    ['ACTOR ACQUISITION STRATEGY'],
    ['Actor', 'Primary Channel', 'CAC (₹)', 'Sales Cycle', 'Key Objection'],
    ['Patient',       'Hospital/Doctor referral, app store, social media',    500,  '1 day',     'Privacy concerns, existing paper records'],
    ['Doctor (Basic)','Partner portal, medical conferences, online ads',     5000,  '1-2 weeks', '"I already use WhatsApp for this"'],
    ['Doctor (Pro)',   'Inside sales, referral from hospital admin',         12000,  '2-4 weeks', 'Cost vs value; EMR integration'],
    ['Hospital',       'Direct B2B sales, hospital association channels',  200000,  '1-3 months','Change management, IT dept approval'],
    ['Clinic',         'Digital ads, referral, Google Maps partnership',    15000,  '1-2 weeks', 'Owner-operated; simple needs'],
    ['Lab',            'Lab association, hospital network referral',         40000,  '2-4 weeks', '"We have our own software"'],
    ['Pharmacy',       'Pharmacy chain HQ deal, franchisor partnership',     25000,  '2-4 weeks', 'Drug interaction liability concern'],
    ['Virtual Care',   'Telehealth startup ecosystem, accelerator network',  80000,  '1-2 months','WebRTC quality trust'],
    [''],
    ['CHURN ASSUMPTIONS BY ACTOR'],
    ['Actor', 'Y1 Churn', 'Y3 Churn', 'Y5 Churn', 'Primary Churn Reason', 'Mitigation'],
    ['Doctor',    '20%', '10%', '6%', 'Low patient volume in first months',         'Guaranteed X patient referrals in first 90 days'],
    ['Hospital',  '12%', '6%', '3%', 'IT decision change, cost pressure',           'Annual contracts; high switching cost once live'],
    ['Clinic',    '22%', '12%', '7%','Owner exit / closure of practice',            'Low price; high engagement features'],
    ['Lab',       '15%', '7%', '4%', 'In-house IT builds alternative',              'Network effects; hospital referral chain'],
    ['Pharmacy',  '18%', '9%', '5%', 'Chain switches to own tech',                  'Enterprise multi-outlet deal; franchise agreements'],
    ['Virtual Care','25%','12%','6%','Funding issues for VC startups',              'Gov/NGO contracts as stable anchor revenue'],
    [''],
    ['PRICING ESCALATION PLAN'],
    ['Tier', 'Y1 Price', 'Y2 Price', 'Y3 Price', 'Y4 Price', 'Y5 Price', 'Escalation Logic'],
    ['Hospital BASIC',     '₹2,999', '₹3,099', '₹3,199', '₹3,299', '₹3,499', '3-5% annual; CPI + value add'],
    ['Hospital ENTERPRISE','₹19,999','₹20,999','₹21,999','₹22,999','₹23,999','5% pa; custom add-ons increase ARPU'],
    ['Doctor Basic',        '₹999',   '₹1,099', '₹1,199', '₹1,299', '₹1,399', '10% pa; value proven by patient volume'],
    ['Lab Basic',          '₹1,999', '₹2,199', '₹2,399', '₹2,599', '₹2,799', '10% pa; test volume data proves ROI'],
    ['Patient Premium Records','₹199','₹199',  '₹249',   '₹299',   '₹349',   'Increase as features added'],
    [''],
    ['GEOGRAPHIC EXPANSION TIMELINE'],
    ['Phase', 'Timing', 'Markets', 'Target Tenants', 'Revenue Share'],
    ['Phase 1: India Tier 1',  'FY25-26', 'Mumbai, Delhi, Bengaluru, Hyderabad, Chennai', 80, '100% of revenue'],
    ['Phase 2: India Tier 2',  'FY26-27', 'Pune, Jaipur, Ahmedabad, Kochi, Chandigarh',  +70, '+25% of revenue'],
    ['Phase 3: South-East Asia','FY27-28', 'Bangladesh, Sri Lanka, Vietnam, Philippines', +60, '+15% of revenue'],
    ['Phase 4: Middle East',   'FY28-29', 'UAE, Saudi Arabia, Kuwait',                  +50, '+10% of revenue'],
    ['Phase 5: Africa',        'FY29',    'Kenya, Nigeria, South Africa',               +30, '+5% of revenue'],
    [''],
    ['COMPETITIVE LANDSCAPE'],
    ['Competitor', 'Strength', 'GEOmedico Advantage'],
    ['Practo',     'Large doctor network, consumer brand', 'Multi-tenant SaaS for hospitals/labs/pharmacy in one; FHIR-native'],
    ['HealthPlix', 'Strong EMR for doctors',               'Full tenant ecosystem (hospital+lab+pharmacy) vs EMR-only'],
    ['eVitalRx',   'Pharmacy SaaS',                        'Integrated with hospital Rx workflow; not standalone pharmacy only'],
    ['Drlogy',     'Hospital management',                  'Cloud-native GKE deployment; superior multi-tenancy isolation'],
    ['Apollo 247', 'Telehealth, brand trust',              'B2B SaaS model; not competing for patients directly'],
    ['Govt ABDM',  'FHIR mandate, govt push',              'ABDM-compliant by design; can act as ABDM-connected HIP/HIU'],
  ];
  const ws = addSheet('9. Assumptions & Market', rows);
  setCols(ws, [38, 28, 28, 16, 16, 16, 32]);
}

// ════════════════════════════════════════════════════════════════════════════
// RUN ALL SHEETS
// ════════════════════════════════════════════════════════════════════════════
sheetSummary();
sheetPatient();
sheetDoctor();
sheetHospital();
sheetLab();
sheetPharmacy();
sheetVirtualCare();
sheetConsolidated();
sheetAssumptions();

const outPath = 'c:/Myproject/geo_medmain/GEOmedico_AppLevel_Revenue_Model_2025-2029.xlsx';
XLSX.writeFile(wb, outPath);

console.log('\n✅  GEOmedico Application-Level Revenue Model written to:');
console.log(`   ${outPath}\n`);
console.log('9 Sheets:');
console.log('  1. Summary Dashboard     — all actors, user base, 5-year totals');
console.log('  2. Patient Revenue       — booking fees, records, care plans, AI health');
console.log('  3. Doctor Revenue        — subscriptions, telemedicine commission, AI tools');
console.log('  4. Hospital & Clinic     — dept plans (BASIC→ENTERPRISE), appt commission, modules');
console.log('  5. Lab Revenue           — subscriptions, per-test commission, report digitisation');
console.log('  6. Pharmacy Revenue      — subscriptions, per-Rx fee, drug-interaction API');
console.log('  7. Virtual Care Revenue  — subscriptions, session commission, WebRTC infra');
console.log('  8. Consolidated P&L      — EBITDA, funding rounds, valuation benchmarks');
console.log('  9. Assumptions & Market  — India market data, CAC, churn, geo expansion, competitors');
