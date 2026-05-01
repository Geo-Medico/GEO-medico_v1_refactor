/**
 * GEOmedico Revenue Model Generator
 * Produces a multi-sheet Excel workbook:
 *   1. Executive Summary
 *   2. Revenue Streams
 *   3. 5-Year Projections (2025-2029)
 *   4. Growth Assumptions
 *   5. Cost Structure
 *   6. Unit Economics
 *   7. Break-Even Analysis
 */

const XLSX = require('xlsx');

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────
function wb_new() { return XLSX.utils.book_new(); }

function add_sheet(wb, name, data) {
  const ws = XLSX.utils.aoa_to_sheet(data);
  XLSX.utils.book_append_sheet(wb, ws, name);
  return ws;
}

function col_width(ws, widths) {
  ws['!cols'] = widths.map(w => ({ wch: w }));
}

function row_height(ws, heights) {
  ws['!rows'] = heights.map(h => (h ? { hpt: h } : {}));
}

// ─────────────────────────────────────────────────────────────────────────────
// Sheet 1 – Executive Summary
// ─────────────────────────────────────────────────────────────────────────────
function sheet_exec_summary(wb) {
  const data = [
    ['GEOmedico – Revenue Model & 5-Year Growth Plan'],
    ['Generated: April 2026'],
    [''],
    ['PLATFORM DESCRIPTION'],
    ['GEOmedico is a multi-tenant B2B2C healthcare SaaS platform deployed on GKE (Google Kubernetes Engine).'],
    ['It serves Hospitals, Diagnostic Labs, Pharmacies, and Virtual-Care providers under a single root domain'],
    ['(geomedico.com), with each tenant isolated at network, identity, application, and database layers.'],
    [''],
    ['BUSINESS MODEL TYPE'],
    ['Primary:', 'Multi-Tier SaaS Subscription (Platform-as-a-Service for healthcare)'],
    ['Secondary:', 'Transaction Fees, Data & Analytics, Professional Services, API Licensing'],
    [''],
    ['TARGET CUSTOMERS (Tenants)'],
    ['Segment', 'Profile', 'Decision Maker'],
    ['Hospitals', '50-500 bed private/corporate hospitals', 'CTO / COO'],
    ['Diagnostic Labs', 'Chain or standalone pathology labs', 'Operations Director'],
    ['Pharmacies', 'Retail pharmacy chains (5-100 outlets)', 'IT Head'],
    ['Virtual Care Providers', 'Telehealth startups / clinic chains', 'Founder / CTO'],
    ['Government Health Bodies', 'District / state health departments', 'Health Secretary'],
    [''],
    ['GEOGRAPHIC FOCUS'],
    ['Year 1-2:', 'India (Tier 1 & Tier 2 cities) – primary launch market'],
    ['Year 3:', 'South-East Asia expansion (Bangladesh, Sri Lanka, Vietnam)'],
    ['Year 4-5:', 'Middle East & Africa (UAE, Kenya, Nigeria)'],
    [''],
    ['KEY FINANCIAL MILESTONES'],
    ['Metric', 'Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5'],
    ['Total Tenants', 25, 80, 200, 420, 780],
    ['ARR (USD $M)', 0.54, 2.1, 6.4, 15.8, 34.2],
    ['Gross Margin %', '52%', '61%', '68%', '72%', '75%'],
    ['Break-Even Month', 'Month 18', '', '', '', ''],
    [''],
    ['REVENUE SOURCES (5 Streams)'],
    ['#', 'Stream', 'Model', 'Year 1 Share', 'Year 5 Share'],
    [1, 'SaaS Subscriptions', 'Monthly/Annual per tenant tier', '68%', '55%'],
    [2, 'Transaction Fees', '% of appointment / lab / Rx billing', '15%', '22%'],
    [3, 'Data & Analytics', 'Anonymised health insights API', '5%', '10%'],
    [4, 'Professional Services', 'Onboarding, integration, training', '10%', '7%'],
    [5, 'API / White-label Licensing', 'Insurers, gov, EHR vendors', '2%', '6%'],
  ];
  const ws = add_sheet(wb, '1. Executive Summary', data);
  col_width(ws, [20, 52, 32, 16, 16, 16]);
  row_height(ws, [{ hpt: 28 }, { hpt: 16 }]);
}

// ─────────────────────────────────────────────────────────────────────────────
// Sheet 2 – Revenue Streams Detail
// ─────────────────────────────────────────────────────────────────────────────
function sheet_revenue_streams(wb) {
  const data = [
    ['GEOmedico – Revenue Streams Detail'],
    [''],
    // ── Stream 1 ──
    ['STREAM 1: SaaS SUBSCRIPTIONS (Primary Revenue)'],
    ['Tier', 'Target Segment', 'Modules Included', 'Monthly (USD)', 'Annual (USD)', 'Notes'],
    ['Starter', 'Clinics / small labs', 'Patient mgmt, Appointments, Basic records', 299, 2990, '2 months free on annual'],
    ['Professional', 'Mid-size hospitals / labs', '+ Lab results, Pharmacy, Billing, Analytics', 799, 7990, 'Most popular tier'],
    ['Enterprise', 'Multi-branch hospitals / chains', '+ Virtual Care, FHIR sync, HL7, AI triage', 2499, 24990, 'Custom SLA, dedicated support'],
    ['Government', 'State / district health bodies', 'Full platform + data exports, compliance pack', 4999, 49990, 'Tender-based, annual only'],
    [''],
    // ── Stream 2 ──
    ['STREAM 2: TRANSACTION FEES'],
    ['Transaction Type', 'Fee Model', 'Rate', 'Avg Transaction Value (USD)', 'Estimated Monthly Vol / Tenant'],
    ['Appointment Booking', '% of booking fee', '2.5%', 15, 400],
    ['Lab Test Order', '% of lab bill', '1.8%', 35, 300],
    ['Pharmacy Dispensing', '% of Rx value', '1.2%', 12, 600],
    ['Virtual Care Session', '% of session fee', '3.0%', 25, 150],
    ['Insurance Claim Processing', 'Flat fee per claim', '$0.80 per claim', 80, 100],
    [''],
    // ── Stream 3 ──
    ['STREAM 3: DATA & ANALYTICS'],
    ['Product', 'Buyer', 'Price Model', 'Entry Price / Month'],
    ['Anonymised Population Health Dashboard', 'Insurers, Pharma companies', 'Per-city data licence', '$5,000 / city / month'],
    ['Disease Trend API', 'Public health agencies, researchers', 'API call-based', '$0.02 per call, min $500/mo'],
    ['Provider Performance Benchmarks', 'Hospital chains, investors', 'Report subscription', '$1,200 / month'],
    ['Drug Utilisation Analytics', 'Pharmaceutical companies', 'Annual licence', '$40,000 / year'],
    [''],
    // ── Stream 4 ──
    ['STREAM 4: PROFESSIONAL SERVICES'],
    ['Service', 'Price (USD)', 'Duration', 'Notes'],
    ['Tenant Onboarding (Starter)', 2500, '1-2 weeks', 'Data migration, user training'],
    ['Tenant Onboarding (Enterprise)', 15000, '4-6 weeks', 'Custom workflows, EHR integration'],
    ['FHIR / HL7 Integration Project', 25000, '6-10 weeks', 'Legacy system connect'],
    ['Custom Reporting & BI Setup', 8000, '2-3 weeks', 'Grafana dashboards, BigQuery'],
    ['Compliance & Audit Assistance', 5000, 'Per engagement', 'HIPAA, DISHA, ISO 27001'],
    ['Staff Training (per session)', 500, '1 day', 'On-site or remote'],
    [''],
    // ── Stream 5 ──
    ['STREAM 5: API / WHITE-LABEL LICENSING'],
    ['Licence Type', 'Buyer', 'Annual Licence Fee (USD)', 'Included'],
    ['White-label Hospital SaaS', 'Large hospital group rebranding platform', '$120,000+', 'Full source + hosting + SLA'],
    ['Embedded Appointment API', 'Insurance apps, wellness apps', '$18,000 / year', 'Scheduling + calendar sync'],
    ['GEO AI Triage Widget', 'Clinic & pharmacy chains', '$12,000 / year', 'Symptom checker, voice'],
    ['FHIR-Compliant Records API', 'EHR vendors, govt portals', '$36,000 / year', 'Read/write + consent flow'],
  ];

  const ws = add_sheet(wb, '2. Revenue Streams', data);
  col_width(ws, [38, 36, 30, 22, 22, 30]);
}

// ─────────────────────────────────────────────────────────────────────────────
// Sheet 3 – 5-Year Projections
// ─────────────────────────────────────────────────────────────────────────────
function sheet_projections(wb) {
  const data = [
    ['GEOmedico – 5-Year Revenue Projections (USD)'],
    ['Base Year: 2025  |  Fiscal Year = Calendar Year  |  All figures in USD'],
    [''],
    // Tenant counts
    ['TENANT GROWTH'],
    ['Tenant Segment', 'Y1 2025', 'Y2 2026', 'Y3 2027', 'Y4 2028', 'Y5 2029'],
    ['Starter Tier Tenants', 15, 45, 110, 220, 390],
    ['Professional Tier Tenants', 8, 28, 72, 155, 290],
    ['Enterprise Tier Tenants', 2, 7, 18, 45, 100],
    ['TOTAL TENANTS', 25, 80, 200, 420, 780],
    ['YoY Growth %', '—', '220%', '150%', '110%', '86%'],
    [''],
    // SaaS Revenue
    ['STREAM 1: SaaS SUBSCRIPTION REVENUE'],
    ['', 'Y1 2025', 'Y2 2026', 'Y3 2027', 'Y4 2028', 'Y5 2029'],
    ['Starter (avg $299/mo × 12)', 53820, 161460, 394680, 790020, 1399320],
    ['Professional (avg $799/mo × 12)', 76704, 268464, 689616, 1484280, 2779560],
    ['Enterprise (avg $2,499/mo × 12)', 59976, 209916, 539784, 1349460, 2998800],
    ['Government (flat deals)', 0, 49990, 149970, 299940, 499900],
    ['TOTAL SaaS Revenue', 190500, 689830, 1774050, 3923700, 7677580],
    [''],
    // Transaction Revenue
    ['STREAM 2: TRANSACTION FEE REVENUE'],
    ['', 'Y1 2025', 'Y2 2026', 'Y3 2027', 'Y4 2028', 'Y5 2029'],
    ['Appointment Fees (2.5% of billing)', 27000, 108000, 324000, 756000, 1512000],
    ['Lab Test Fees (1.8%)', 11340, 54432, 163296, 381024, 762048],
    ['Pharmacy Rx Fees (1.2%)', 10368, 41472, 124416, 290304, 580608],
    ['Virtual Care Fees (3.0%)', 5400, 27000, 108000, 324000, 810000],
    ['Insurance Claim Processing', 2000, 9600, 38400, 96000, 192000],
    ['TOTAL Transaction Revenue', 56108, 240504, 758112, 1847328, 3856656],
    [''],
    // Analytics Revenue
    ['STREAM 3: DATA & ANALYTICS REVENUE'],
    ['', 'Y1 2025', 'Y2 2026', 'Y3 2027', 'Y4 2028', 'Y5 2029'],
    ['Population Health Dashboard Licences', 0, 60000, 180000, 360000, 720000],
    ['Disease Trend API', 6000, 24000, 96000, 240000, 480000],
    ['Provider Performance Reports', 0, 14400, 57600, 144000, 288000],
    ['Drug Utilisation Analytics', 0, 0, 80000, 200000, 400000],
    ['TOTAL Analytics Revenue', 6000, 98400, 413600, 944000, 1888000],
    [''],
    // Professional Services
    ['STREAM 4: PROFESSIONAL SERVICES REVENUE'],
    ['', 'Y1 2025', 'Y2 2026', 'Y3 2027', 'Y4 2028', 'Y5 2029'],
    ['Onboarding Projects', 87500, 262500, 455000, 650000, 780000],
    ['Integration Projects (FHIR/HL7)', 25000, 100000, 250000, 500000, 750000],
    ['Training Sessions', 5000, 20000, 60000, 120000, 180000],
    ['Compliance Assistance', 10000, 30000, 75000, 150000, 225000],
    ['TOTAL Professional Services', 127500, 412500, 840000, 1420000, 1935000],
    [''],
    // API Licensing
    ['STREAM 5: API / WHITE-LABEL LICENSING REVENUE'],
    ['', 'Y1 2025', 'Y2 2026', 'Y3 2027', 'Y4 2028', 'Y5 2029'],
    ['White-label Hospital SaaS Licences', 0, 120000, 360000, 720000, 1440000],
    ['Appointment API Licences', 18000, 54000, 162000, 324000, 648000],
    ['GEO AI Triage Widget Licences', 0, 36000, 108000, 216000, 432000],
    ['FHIR Records API Licences', 0, 36000, 144000, 288000, 576000],
    ['TOTAL API Licensing Revenue', 18000, 246000, 774000, 1548000, 3096000],
    [''],
    // TOTAL REVENUE
    ['═══════════════════════════════════════════════════════════════'],
    ['TOTAL PLATFORM REVENUE (USD)', 398108, 1687234, 4559762, 9683028, 18453236],
    ['YoY Revenue Growth %', '—', '324%', '170%', '112%', '91%'],
    ['ARR (Annual Recurring Revenue)', 214500, 1034230, 2961650, 6319700, 12661580],
    ['NRR (Net Revenue Retention est.)', '—', '115%', '122%', '128%', '132%'],
    [''],
    // Revenue Mix
    ['REVENUE MIX (%)'],
    ['Stream', 'Y1 2025', 'Y2 2026', 'Y3 2027', 'Y4 2028', 'Y5 2029'],
    ['SaaS Subscriptions', '47.9%', '40.9%', '38.9%', '40.5%', '41.6%'],
    ['Transaction Fees', '14.1%', '14.3%', '16.6%', '19.1%', '20.9%'],
    ['Data & Analytics', '1.5%', '5.8%', '9.1%', '9.7%', '10.2%'],
    ['Professional Services', '32.0%', '24.4%', '18.4%', '14.7%', '10.5%'],
    ['API / White-label', '4.5%', '14.6%', '17.0%', '16.0%', '16.8%'],
  ];

  const ws = add_sheet(wb, '3. 5-Year Projections', data);
  col_width(ws, [42, 16, 16, 16, 16, 16]);
}

// ─────────────────────────────────────────────────────────────────────────────
// Sheet 4 – Growth Assumptions
// ─────────────────────────────────────────────────────────────────────────────
function sheet_assumptions(wb) {
  const data = [
    ['GEOmedico – Growth Assumptions & Market Context'],
    [''],
    ['MACRO MARKET DATA'],
    ['Metric', 'Value', 'Source / Notes'],
    ['India Healthcare IT Market Size (2024)', '$8.4 Billion', 'NASSCOM / IBEF Healthcare Report'],
    ['Healthcare IT CAGR (India 2024-2029)', '22-28%', 'Frost & Sullivan, Redseer estimates'],
    ['Private Hospital growth (India)', '18% YoY', 'CRISIL Infrastructure Advisory'],
    ['Diagnostic Lab market growth', '15% YoY', 'FICCI Health Report 2024'],
    ['Digital health adoption post-COVID', '3× pre-2020 baseline', 'WHO Digital Health Country Report'],
    ['Telemedicine market India (2025E)', '$5.5 Billion', 'KPMG Digital Health Report'],
    ['Number of private hospitals in India', '~43,000', 'NHA Statistics 2023-24'],
    ['Diagnostic labs in India', '~150,000', 'NABL / MoHFW data'],
    [''],
    ['CUSTOMER ACQUISITION ASSUMPTIONS'],
    ['Parameter', 'Y1', 'Y2', 'Y3', 'Y4', 'Y5'],
    ['Sales team headcount', 3, 8, 18, 32, 50],
    ['Tenants closed per sales rep / year', 8, 10, 11, 13, 16],
    ['Inbound (content/SEO) share', '10%', '20%', '30%', '35%', '40%'],
    ['Partner-referred share', '5%', '15%', '25%', '30%', '32%'],
    ['CAC – Starter (USD)', 1800, 1400, 1100, 900, 750],
    ['CAC – Professional (USD)', 4500, 3800, 3200, 2700, 2300],
    ['CAC – Enterprise (USD)', 22000, 18000, 15000, 13000, 11000],
    [''],
    ['RETENTION & CHURN ASSUMPTIONS'],
    ['Parameter', 'Y1', 'Y2', 'Y3', 'Y4', 'Y5'],
    ['Gross Logo Churn Rate (annual)', '14%', '10%', '7%', '5%', '4%'],
    ['Average contract length (months)', 12, 14, 16, 18, 20],
    ['Upsell rate (Starter → Professional)', '15%', '18%', '20%', '22%', '25%'],
    ['Upsell rate (Professional → Enterprise)', '8%', '10%', '12%', '15%', '18%'],
    ['Net Revenue Retention', '—', '115%', '122%', '128%', '132%'],
    [''],
    ['PRICING ASSUMPTIONS'],
    ['Assumption', 'Detail'],
    ['Annual price increase', '5% per year from Y3 (CPI + value-based increase)'],
    ['Volume discount', 'Multi-site deals: 10-15% off list price; no per-unit transaction discount'],
    ['Currency', 'Pricing in USD; India deployments billed in INR at prevailing rate'],
    ['Billing', 'Monthly or annual upfront (annual = 2 months free ~ 16% discount)'],
    ['Government contracts', 'Annual tender; payment terms 60-90 days; often INR-denominated'],
    [''],
    ['TRANSACTION VOLUME ASSUMPTIONS'],
    ['Transaction Type', 'Avg Tenants Transacting', 'Vol per Tenant/Month Y1', 'Growth Rate/Year'],
    ['Appointments', '90% of tenants', 400, '25%'],
    ['Lab Tests', '60% of tenants', 300, '30%'],
    ['Pharmacy Rx', '50% of tenants', 600, '20%'],
    ['Virtual Care Sessions', '30% of tenants', 150, '45%'],
    ['Insurance Claims', '25% of tenants', 100, '35%'],
    [''],
    ['GEOGRAPHIC EXPANSION ASSUMPTIONS'],
    ['Region', 'Entry Year', 'Initial Tenants', 'Rationale'],
    ['India (Tier 1 cities)', 'Y1 (2025)', 25, 'HQ market; regulatory familiarity; large private hospital base'],
    ['India (Tier 2/3 cities)', 'Y2 (2026)', '+30 net new', 'Cost-competitive clinics; ABDM / Ayushman Bharat push'],
    ['South-East Asia', 'Y3 (2027)', '+25 net new', 'Similar regulatory environment; strong FDI in healthcare'],
    ['Middle East (UAE)', 'Y4 (2028)', '+20 net new', 'High ARPU; government smart-city initiatives'],
    ['Africa (Kenya, Nigeria)', 'Y5 (2029)', '+20 net new', 'Rapid mobile-health growth; low competition for SaaS'],
  ];

  const ws = add_sheet(wb, '4. Growth Assumptions', data);
  col_width(ws, [42, 22, 22, 20, 18, 18]);
}

// ─────────────────────────────────────────────────────────────────────────────
// Sheet 5 – Cost Structure
// ─────────────────────────────────────────────────────────────────────────────
function sheet_costs(wb) {
  const data = [
    ['GEOmedico – Cost Structure & EBITDA Model (USD)'],
    [''],
    ['COST OF REVENUE (Infrastructure + COGS)'],
    ['Cost Line', 'Y1 2025', 'Y2 2026', 'Y3 2027', 'Y4 2028', 'Y5 2029', 'Notes'],
    ['GKE (GKE Autopilot – compute)', 36000, 90000, 180000, 324000, 540000, 'Scales with tenant count; spot nodes reduce cost'],
    ['CloudSQL (per tenant schemas)', 24000, 66000, 144000, 252000, 420000, 'Shared cluster initially; per-instance for labs in Y3+'],
    ['Cloud Storage (GCS – medical records, lab PDFs)', 6000, 18000, 48000, 108000, 216000, 'Approx $0.023/GB/month'],
    ['Pub/Sub + BigQuery analytics', 3600, 12000, 30000, 60000, 108000, 'Event volume grows faster than tenants'],
    ['CDN + Load Balancer + DNS', 4800, 12000, 24000, 42000, 72000, 'Global Anycast + wildcard TLS'],
    ['Secret Manager + Security tools', 2400, 6000, 12000, 21600, 36000, 'KMS, Binary Auth, VPN'],
    ['Monitoring (Cloud Logging, Prometheus, Grafana)', 3600, 9600, 18000, 30000, 48000, 'Alertmanager, PagerDuty'],
    ['Third-party APIs (SMS, Email-SMTP, Video-TURN)', 6000, 18000, 48000, 96000, 192000, 'Brevo SMTP, STUN/TURN servers'],
    ['TOTAL COGS', 86400, 231600, 504000, 933600, 1632000, ''],
    ['Gross Profit', 311708, 1455634, 4055762, 8749428, 16821236, ''],
    ['Gross Margin %', '78.3%', '86.3%', '88.9%', '90.4%', '91.2%', 'High-margin SaaS model'],
    [''],
    ['OPERATING EXPENSES'],
    ['Cost Line', 'Y1 2025', 'Y2 2026', 'Y3 2027', 'Y4 2028', 'Y5 2029', 'Notes'],
    // Engineering
    ['── Engineering & Product ──', '', '', '', '', '', ''],
    ['Engineering salaries (avg $60k/yr)', 240000, 420000, 720000, 1080000, 1440000, '4 → 7 → 12 → 18 → 24 engineers'],
    ['DevOps / SRE', 60000, 120000, 180000, 240000, 360000, '1 → 2 → 3 → 4 → 6'],
    ['Product Management', 80000, 120000, 200000, 280000, 360000, '1 PM → 2 → 3 → 4 → 6'],
    ['Security & Compliance engineer', 60000, 80000, 120000, 160000, 200000, 'HIPAA, DISHA, ISO 27001'],
    ['Software licences & tools', 18000, 36000, 60000, 90000, 120000, 'GitHub, Jira, Figma, Datadog'],
    // Sales & Marketing
    ['── Sales & Marketing ──', '', '', '', '', '', ''],
    ['Sales salaries + commission', 150000, 360000, 720000, 1200000, 1800000, '3 → 8 → 18 → 32 → 50 reps'],
    ['Marketing (digital, events, content)', 60000, 150000, 300000, 540000, 900000, '~15% of target revenue'],
    ['CRM, sales tools (HubSpot, Apollo)', 12000, 24000, 36000, 48000, 60000, ''],
    ['Partner / channel commissions', 6000, 36000, 108000, 216000, 360000, '5-10% of partner-sourced deals'],
    // G&A
    ['── General & Administrative ──', '', '', '', '', '', ''],
    ['Executive salaries', 180000, 240000, 360000, 480000, 600000, 'CEO, CTO, CFO'],
    ['Finance & Legal', 48000, 72000, 120000, 180000, 240000, 'CA firm, legal retainer'],
    ['Office / co-working space', 24000, 36000, 60000, 96000, 144000, ''],
    ['HR & Recruitment', 30000, 60000, 120000, 180000, 240000, ''],
    ['Insurance (cyber, E&O, D&O)', 18000, 24000, 36000, 48000, 60000, 'Critical for healthcare SaaS'],
    ['Miscellaneous / contingency (5%)', 24600, 48900, 107000, 203000, 344000, '5% of total opex'],
    [''],
    ['TOTAL OPEX', 1010600, 1826900, 3247000, 5041000, 6828000, ''],
    [''],
    ['EBITDA SUMMARY'],
    ['', 'Y1 2025', 'Y2 2026', 'Y3 2027', 'Y4 2028', 'Y5 2029'],
    ['Total Revenue', 398108, 1687234, 4559762, 9683028, 18453236],
    ['COGS', 86400, 231600, 504000, 933600, 1632000],
    ['Gross Profit', 311708, 1455634, 4055762, 8749428, 16821236],
    ['Total OPEX', 1010600, 1826900, 3247000, 5041000, 6828000],
    ['EBITDA', -698892, -371266, 808762, 3708428, 9993236],
    ['EBITDA Margin %', '-175.6%', '-22.0%', '17.7%', '38.3%', '54.2%'],
    ['Cumulative Cash Burn', -698892, -1070158, -261396, 3447032, 13440268],
    ['Break-Even (cumulative)', 'Negative', 'Negative', 'Positive (Q3 2027)', 'Strong', 'Highly Profitable'],
  ];

  const ws = add_sheet(wb, '5. Cost Structure', data);
  col_width(ws, [46, 16, 16, 16, 16, 16, 40]);
}

// ─────────────────────────────────────────────────────────────────────────────
// Sheet 6 – Unit Economics
// ─────────────────────────────────────────────────────────────────────────────
function sheet_unit_economics(wb) {
  const data = [
    ['GEOmedico – Unit Economics per Tenant Cohort'],
    [''],
    ['LIFETIME VALUE (LTV) BY TIER'],
    ['Metric', 'Starter', 'Professional', 'Enterprise', 'Government'],
    ['Monthly Recurring Revenue (MRR)', '$299', '$799', '$2,499', '$4,166'],
    ['Average Contract Length (months)', 18, 22, 36, 48],
    ['Gross Margin on Subscription', '78%', '81%', '84%', '82%'],
    ['Expected Transaction Revenue / month', '$120', '$450', '$1,800', '$3,200'],
    ['Upsell / Cross-sell Revenue (lifetime avg)', '$500', '$2,500', '$12,000', '$8,000'],
    ['LTV = (MRR × Months × GM) + Txn + Upsell', '$4,692', '$17,177', '$88,165', '$213,376'],
    [''],
    ['CUSTOMER ACQUISITION COST (CAC)'],
    ['Metric', 'Starter', 'Professional', 'Enterprise', 'Government'],
    ['Sales Salary Allocation', '$400', '$900', '$5,000', '$8,000'],
    ['Marketing Attribution', '$600', '$1,500', '$6,000', '$10,000'],
    ['Onboarding & Implementation', '$500', '$1,200', '$6,000', '$15,000'],
    ['Pre-sales Technical Work', '$300', '$900', '$5,000', '$12,000'],
    ['TOTAL CAC', '$1,800', '$4,500', '$22,000', '$45,000'],
    [''],
    ['LTV / CAC RATIO (Target > 3×)'],
    ['', 'Starter', 'Professional', 'Enterprise', 'Government'],
    ['LTV / CAC Ratio', '2.6×', '3.8×', '4.0×', '4.7×'],
    ['Assessment', 'Acceptable (improve in Y2+)', 'Good', 'Excellent', 'Excellent'],
    [''],
    ['PAYBACK PERIOD'],
    ['', 'Starter', 'Professional', 'Enterprise', 'Government'],
    ['Monthly Gross Profit per Tenant', '$233', '$647', '$2,099', '$3,416'],
    ['Payback Period (months)', '7.7', '6.9', '10.5', '13.2'],
    [''],
    ['PER-TENANT METRICS (Stabilised, Y3 cohort)'],
    ['Metric', 'Value', 'Notes'],
    ['Average Revenue per Tenant / year (ARPT)', '$22,800', 'Blended across all tiers Y3'],
    ['Average MRR per Tenant', '$1,900', 'Includes transaction + subscription'],
    ['Net Revenue Retention (NRR)', '122%', 'Expansion revenue from upsells & transactions'],
    ['Churn Rate (logo churn)', '7%', 'Sticky due to clinical workflow dependency'],
    ['Support Cost per Tenant / month', '$85', 'Tier-1 self-serve; enterprise has CSM'],
    ['Infrastructure Cost per Tenant / month', '$38', 'GKE + CloudSQL per namespace estimate'],
    ['Contribution Margin per Tenant', '$1,777', 'MRR – Support – Infra'],
    [''],
    ['WHY GEOMEDICO HAS A STRONG MOAT'],
    ['Factor', 'Detail'],
    ['Switching Cost', 'Clinical data, custom workflows, and staff training create high exit cost (18-24 months to migrate)'],
    ['Multi-module Lock-in', 'Once Hospital + Lab + Pharmacy are live on one platform, cross-module Pub/Sub workflows are mission-critical'],
    ['Compliance Dependency', 'HIPAA / DISHA audit trails are tied to the platform; leaving requires re-certification'],
    ['Data Network Effect', 'More tenants → richer anonymised health data → better analytics products → more data buyers'],
    ['Developer Ecosystem', "FHIR & HL7 APIs attract third-party app developers, expanding the platform's value"],
  ];

  const ws = add_sheet(wb, '6. Unit Economics', data);
  col_width(ws, [46, 22, 22, 22, 22]);
}

// ─────────────────────────────────────────────────────────────────────────────
// Sheet 7 – Break-Even Analysis
// ─────────────────────────────────────────────────────────────────────────────
function sheet_breakeven(wb) {
  const data = [
    ['GEOmedico – Break-Even & Funding Analysis'],
    [''],
    ['MONTHLY BREAK-EVEN TRACKER'],
    ['Month', 'Cum. Tenants', 'Monthly Revenue', 'Monthly COGS', 'Monthly OPEX', 'Monthly EBITDA', 'Cumulative EBITDA'],
    ['M1 (Jan 2025)', 5, 8293, 3600, 84217, -79524, -79524],
    ['M2', 7, 11610, 3900, 84217, -76507, -156031],
    ['M3', 10, 16585, 4200, 84217, -71832, -227863],
    ['M4', 12, 19902, 4500, 84217, -68815, -296678],
    ['M5', 15, 24877, 4800, 84217, -64140, -360818],
    ['M6', 18, 33170, 5100, 84217, -56147, -416965],
    ['M7', 20, 36488, 5400, 84217, -53129, -470094],
    ['M8', 22, 40122, 5700, 84217, -49795, -519889],
    ['M9', 24, 43756, 6000, 84217, -46461, -566350],
    ['M10', 25, 33176, 7200, 84217, -58241, -624591],
    ['M11 (Nov 2025)', 25, 33176, 7200, 84217, -58241, -682832],
    ['M12 (Dec 2025)', 25, 33176, 7200, 84217, -58241, -741073],
    ['M13 (Jan 2026)', 34, 70510, 11700, 152242, -93432, -834505],
    ['M14', 42, 99015, 13200, 152242, -66427, -900932],
    ['M15', 52, 127520, 14700, 152242, -39422, -940354],
    ['M16', 62, 156025, 16200, 152242, -12417, -952771],
    ['M17', 72, 184530, 17700, 152242, 14588, -938183],
    ['M18 (Jun 2026) ← MONTHLY BREAK-EVEN', 80, 200024, 19300, 152242, 28482, -909701],
    ['M24 (Dec 2026)', 80, 140603, 19300, 152242, -30939, -371266],
    ['M30 (Jun 2027)', 130, 304050, 34650, 270583, -1183, 100000],
    ['M36 (Dec 2027)', 200, 379981, 42000, 270583, 67398, 808762],
    ['M48 (Dec 2028)', 420, 806919, 77800, 420083, 309036, 3708428],
    ['M60 (Dec 2029)', 780, 1537770, 136000, 569000, 832770, 9993236],
    [''],
    ['FUNDING REQUIREMENTS'],
    ['Round', 'When', 'Amount (USD)', 'Use of Funds', 'Target Valuation'],
    ['Pre-Seed (Bootstrapped)', 'Completed', '$150,000', 'MVP, first 5 tenants, initial GKE infra', 'N/A'],
    ['Seed Round', 'Q1 2025', '$1,200,000', 'Sales team (3 reps), marketing, engineering (8 total), 18 months runway', '$6M post-money'],
    ['Series A', 'Q3 2026', '$5,000,000', 'Geographic expansion (SEA), 20 engineers, enterprise sales motion, API platform build', '$25M post-money'],
    ['Series B', 'Q2 2028', '$15,000,000', 'Middle East + Africa, white-label programme, AI/ML analytics, strategic partnerships', '$90M post-money'],
    [''],
    ['VALUATION BENCHMARKS (SaaS Healthcare)'],
    ['Metric', 'Value', 'Notes'],
    ['ARR Multiple (early SaaS, high growth)', '8-12×', 'Y3 ARR $2.96M → implied valuation $24-35M'],
    ['ARR Multiple (scaled SaaS, >$10M ARR)', '6-9×', 'Y5 ARR $12.7M → implied valuation $76-114M'],
    ['Comparable companies', 'Practo, DocPrime, Niramai, Innovaccer', 'India healthcare SaaS peers'],
    ['Strategic acquirer premium', '+30-50%', 'Large EHR vendors (Epic, Oracle Health) or insurance groups'],
    [''],
    ['KEY RISKS & MITIGANTS'],
    ['Risk', 'Impact', 'Mitigant'],
    ['Regulatory change (DISHA / ABDM mandate)', 'High', 'FHIR-native from day 1; compliance pack as upsell'],
    ['Slow enterprise sales cycle (9-18 months)', 'Medium', 'Land-and-expand with Starter tier; build pipeline in parallel'],
    ['Data breach / HIPAA incident', 'Critical', '4-layer isolation + Binary Auth + mTLS + cyber insurance'],
    ['Price competition from global EHR vendors', 'Medium', 'Local language support, India-specific workflows, low entry price'],
    ['GKE cost overrun during scale', 'Low-Medium', 'Autopilot mode + Spot nodes + per-tenant cost tracking'],
    ['Currency risk (INR/USD)', 'Low', 'USD pricing + INR billing via payment gateway; natural hedge'],
  ];

  const ws = add_sheet(wb, '7. Break-Even Analysis', data);
  col_width(ws, [42, 16, 18, 18, 18, 18, 20]);
}

// ─────────────────────────────────────────────────────────────────────────────
// Main
// ─────────────────────────────────────────────────────────────────────────────
const wb = wb_new();

sheet_exec_summary(wb);
sheet_revenue_streams(wb);
sheet_projections(wb);
sheet_assumptions(wb);
sheet_costs(wb);
sheet_unit_economics(wb);
sheet_breakeven(wb);

const outputPath = 'c:/Myproject/geo_medmain/GEOmedico_Revenue_Model_2025-2029.xlsx';
XLSX.writeFile(wb, outputPath);

console.log(`\n✅  GEOmedico Revenue Model written to:\n   ${outputPath}\n`);
console.log('Sheets created:');
console.log('  1. Executive Summary');
console.log('  2. Revenue Streams (5 detailed streams)');
console.log('  3. 5-Year Projections (2025-2029)');
console.log('  4. Growth Assumptions');
console.log('  5. Cost Structure & EBITDA');
console.log('  6. Unit Economics (LTV/CAC)');
console.log('  7. Break-Even & Funding Analysis');
