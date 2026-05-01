-- Comprehensive Lab Test Catalogue Seed
-- Skips any code that already exists (ON CONFLICT DO NOTHING)

INSERT INTO lab_test_master (name, code, category, default_unit, default_range_low, default_range_high, default_ref_text, turnaround_hours, requires_prescription, cost) VALUES

-- ─── HEMATOLOGY ──────────────────────────────────────────────────────────────
('Erythrocyte Sedimentation Rate',   'ESR',      'Hematology',   'mm/hr',  0,    20,   NULL, 4,  false, 150),
('Peripheral Blood Smear',           'PBS',      'Hematology',   NULL,     NULL, NULL, 'Report-based', 6, true, 200),
('Reticulocyte Count',               'RETIC',    'Hematology',   '%',      0.5,  2.5,  NULL, 6,  false, 180),
('APTT',                             'APTT',     'Hematology',   'sec',    25,   35,   NULL, 4,  true,  220),
('D-Dimer',                          'DDIMER',   'Hematology',   'ng/mL',  0,    500,  NULL, 6,  true,  800),
('Fibrinogen',                        'FIB',      'Hematology',   'mg/dL',  200,  400,  NULL, 6,  true,  600),
('Hemoglobin Electrophoresis',       'HBEP',     'Hematology',   NULL,     NULL, NULL, 'HbA >95%, HbA2 <3.5%, HbF <2%', 24, true, 1200),
('INR',                              'INR',      'Hematology',   'ratio',  0.8,  1.2,  NULL, 4,  true,  250),

-- ─── BIOCHEMISTRY ────────────────────────────────────────────────────────────
('Random Blood Glucose',             'RBG',      'Biochemistry', 'mg/dL',  70,   140,  NULL, 2,  false, 80),
('Post-Prandial Blood Glucose',      'PPBG',     'Biochemistry', 'mg/dL',  70,   140,  NULL, 2,  false, 80),
('Uric Acid',                        'URIC',     'Biochemistry', 'mg/dL',  3.5,  7.2,  NULL, 4,  false, 150),
('Serum Sodium',                     'NA',       'Biochemistry', 'mEq/L',  136,  145,  NULL, 4,  false, 120),
('Serum Potassium',                  'K',        'Biochemistry', 'mEq/L',  3.5,  5.0,  NULL, 4,  false, 120),
('Serum Chloride',                   'CL',       'Biochemistry', 'mEq/L',  98,   107,  NULL, 4,  false, 120),
('Electrolytes Panel',               'ELEC',     'Biochemistry', 'mEq/L',  NULL, NULL, 'Na 136-145, K 3.5-5.0, Cl 98-107', 4, false, 300),
('Serum Calcium',                    'CA',       'Biochemistry', 'mg/dL',  8.5,  10.5, NULL, 4,  false, 150),
('Serum Magnesium',                  'MG',       'Biochemistry', 'mg/dL',  1.7,  2.2,  NULL, 4,  false, 150),
('Serum Phosphorus',                 'PHOS',     'Biochemistry', 'mg/dL',  2.5,  4.5,  NULL, 4,  false, 150),
('C-Reactive Protein',               'CRP',      'Biochemistry', 'mg/L',   0,    5,    NULL, 4,  false, 350),
('High-Sensitivity CRP',             'HSCRP',    'Biochemistry', 'mg/L',   0,    3,    NULL, 6,  false, 500),
('Serum Albumin',                    'ALB',      'Biochemistry', 'g/dL',   3.5,  5.0,  NULL, 4,  false, 150),
('Total Protein',                    'TPROT',    'Biochemistry', 'g/dL',   6.0,  8.3,  NULL, 4,  false, 150),
('Blood Urea Nitrogen',              'BUN',      'Biochemistry', 'mg/dL',  7,    20,   NULL, 4,  false, 120),
('Serum Creatinine',                 'SCREAT',   'Biochemistry', 'mg/dL',  0.6,  1.2,  NULL, 4,  false, 120),
('eGFR',                             'EGFR',     'Biochemistry', 'mL/min/1.73m²', 60, NULL, '>60 Normal', 4, false, 150),
('LDH (Lactate Dehydrogenase)',      'LDH',      'Biochemistry', 'U/L',    140,  280,  NULL, 6,  true,  300),
('Amylase',                          'AMY',      'Biochemistry', 'U/L',    30,   110,  NULL, 4,  true,  300),
('Lipase',                           'LIP',      'Biochemistry', 'U/L',    0,    160,  NULL, 4,  true,  350),
('Creatine Kinase (CK)',             'CK',       'Biochemistry', 'U/L',    30,   200,  NULL, 4,  true,  350),
('CK-MB',                            'CKMB',     'Biochemistry', 'U/L',    0,    25,   NULL, 4,  true,  450),
('Troponin I',                       'TROPI',    'Biochemistry', 'ng/mL',  0,    0.04, NULL, 2,  true,  700),
('Troponin T',                       'TROPT',    'Biochemistry', 'ng/mL',  0,    0.01, NULL, 2,  true,  700),
('BNP (B-Natriuretic Peptide)',      'BNP',      'Biochemistry', 'pg/mL',  0,    100,  NULL, 4,  true,  900),
('NT-proBNP',                        'NTPROBNP', 'Biochemistry', 'pg/mL',  0,    125,  NULL, 6,  true,  1000),
('Vitamin B12',                      'B12',      'Biochemistry', 'pg/mL',  200,  900,  NULL, 24, false, 400),
('Serum Folate',                     'FOLATE',   'Biochemistry', 'ng/mL',  2.7,  17.0, NULL, 24, false, 400),
('Serum Ferritin',                   'FERR',     'Biochemistry', 'ng/mL',  12,   300,  NULL, 6,  false, 400),
('TIBC (Total Iron Binding Cap.)',   'TIBC',     'Biochemistry', 'mcg/dL', 250,  370,  NULL, 6,  false, 300),
('Serum Bicarbonate',                'HCO3',     'Biochemistry', 'mEq/L',  22,   29,   NULL, 4,  true,  120),
('Arterial Blood Gas',               'ABG',      'Biochemistry', NULL,     NULL, NULL, 'pH 7.35-7.45, PaO2 80-100, PaCO2 35-45', 2, true, 600),
('Glucose Tolerance Test',           'GTT',      'Biochemistry', 'mg/dL',  NULL, NULL, 'Fasting <100, 1h <180, 2h <140', 4, true, 350),
('Microalbumin Urine',               'MALB',     'Biochemistry', 'mg/g',   0,    30,   NULL, 6,  false, 400),

-- ─── ENDOCRINOLOGY ───────────────────────────────────────────────────────────
('Free T3',                          'FT3',      'Endocrinology','pg/mL',  2.3,  4.2,  NULL, 24, true,  400),
('Free T4',                          'FT4',      'Endocrinology','ng/dL',  0.8,  1.8,  NULL, 24, true,  400),
('Total T3',                         'TT3',      'Endocrinology','ng/dL',  80,   200,  NULL, 24, false, 350),
('Total T4',                         'TT4',      'Endocrinology','mcg/dL', 5.0,  12.0, NULL, 24, false, 350),
('Anti-TPO Antibody',                'ANTITPO',  'Endocrinology','IU/mL',  0,    35,   NULL, 48, true,  600),
('Insulin (Fasting)',                'INSUL',    'Endocrinology','mcIU/mL',2.6,  24.9, NULL, 24, true,  500),
('Cortisol (Morning)',               'CORT',     'Endocrinology','mcg/dL', 6.2,  19.4, NULL, 6,  true,  500),
('Testosterone (Total)',             'TESTO',    'Endocrinology','ng/dL',  300,  1000, NULL, 24, true,  500),
('FSH',                              'FSH',      'Endocrinology','mIU/mL', NULL, NULL, 'Age/gender dependent', 24, true, 450),
('LH',                               'LH',       'Endocrinology','mIU/mL', NULL, NULL, 'Age/gender dependent', 24, true, 450),
('Prolactin',                        'PRL',      'Endocrinology','ng/mL',  2,    29,   NULL, 24, true,  500),
('Estradiol (E2)',                   'E2',       'Endocrinology','pg/mL',  NULL, NULL, 'Cycle-phase dependent', 24, true, 500),
('Progesterone',                     'PROG',     'Endocrinology','ng/mL',  NULL, NULL, 'Cycle-phase dependent', 24, true, 500),
('DHEA-S',                           'DHEAS',    'Endocrinology','mcg/dL', NULL, NULL, 'Age/gender dependent', 24, true, 500),
('Parathyroid Hormone (PTH)',        'PTH',      'Endocrinology','pg/mL',  15,   65,   NULL, 24, true,  600),
('IGF-1',                            'IGF1',     'Endocrinology','ng/mL',  NULL, NULL, 'Age dependent', 48, true, 800),

-- ─── MICROBIOLOGY / SEROLOGY ──────────────────────────────────────────────────
('HIV 1 & 2 Antibody',               'HIV',      'Microbiology', NULL,     NULL, NULL, 'Non-Reactive', 24, true,  400),
('Hepatitis C Antibody (Anti-HCV)', 'HCV',      'Microbiology', NULL,     NULL, NULL, 'Non-Reactive', 24, true,  400),
('Hepatitis A IgM',                  'HAVM',     'Microbiology', NULL,     NULL, NULL, 'Non-Reactive', 24, false, 400),
('VDRL / RPR (Syphilis)',            'VDRL',     'Microbiology', NULL,     NULL, NULL, 'Non-Reactive', 6,  true,  300),
('Widal Test',                       'WIDAL',    'Microbiology', NULL,     NULL, NULL, 'Titre <1:80', 6,  false, 200),
('Typhoid IgM/IgG',                  'TYPHOID',  'Microbiology', NULL,     NULL, NULL, 'Non-Reactive', 6,  false, 400),
('Blood Culture & Sensitivity',      'BLOODCX',  'Microbiology', NULL,     NULL, NULL, 'No growth', 72, true,  800),
('Urine Culture & Sensitivity',      'URINECX',  'Microbiology', NULL,     NULL, NULL, 'No growth', 48, true,  500),
('Throat Swab Culture',              'THROATCX', 'Microbiology', NULL,     NULL, NULL, 'No growth', 48, true,  400),
('Sputum Culture',                   'SPUTUMCX', 'Microbiology', NULL,     NULL, NULL, 'No growth', 72, true,  500),
('Stool Culture',                    'STOOLCX',  'Microbiology', NULL,     NULL, NULL, 'No growth', 48, false, 500),
('H. Pylori Antigen (Stool)',        'HPYLORI',  'Microbiology', NULL,     NULL, NULL, 'Negative', 24, false, 500),
('Leptospira IgM',                   'LEPTO',    'Microbiology', NULL,     NULL, NULL, 'Non-Reactive', 24, true,  400),
('Chikungunya IgM',                  'CHIK',     'Microbiology', NULL,     NULL, NULL, 'Non-Reactive', 24, false, 500),
('Scrub Typhus IgM',                 'SCRUB',    'Microbiology', NULL,     NULL, NULL, 'Non-Reactive', 24, true,  600),
('TPHA (Treponema Pallidum)',        'TPHA',     'Microbiology', NULL,     NULL, NULL, 'Non-Reactive', 24, true,  500),

-- ─── IMMUNOLOGY / AUTOIMMUNE ─────────────────────────────────────────────────
('Antinuclear Antibody (ANA)',       'ANA',      'Immunology',   NULL,     NULL, NULL, 'Negative <1:80', 48, true, 900),
('Rheumatoid Factor (RF)',           'RF',       'Immunology',   'IU/mL',  0,    14,   NULL, 6,  true,  300),
('Anti-CCP Antibody',                'ANTICCP',  'Immunology',   'U/mL',   0,    20,   NULL, 48, true,  800),
('Complement C3',                    'C3',       'Immunology',   'mg/dL',  90,   180,  NULL, 24, true,  500),
('Complement C4',                    'C4',       'Immunology',   'mg/dL',  16,   47,   NULL, 24, true,  500),
('Anti-dsDNA',                       'ANTIDNA',  'Immunology',   'IU/mL',  0,    30,   NULL, 48, true,  900),
('IgE Total',                        'IGE',      'Immunology',   'IU/mL',  0,    100,  NULL, 24, true,  500),
('IgG Total',                        'IGG',      'Immunology',   'mg/dL',  700,  1600, NULL, 24, true,  600),
('Anti-Streptolysin O (ASO)',        'ASO',      'Immunology',   'IU/mL',  0,    200,  NULL, 6,  false, 300),
('HLA-B27',                          'HLAB27',   'Immunology',   NULL,     NULL, NULL, 'Negative/Positive', 48, true, 1200),

-- ─── ONCOLOGY / TUMOUR MARKERS ────────────────────────────────────────────────
('CA-125',                           'CA125',    'Oncology',     'U/mL',   0,    35,   NULL, 24, true,  900),
('CA 19-9',                          'CA199',    'Oncology',     'U/mL',   0,    37,   NULL, 24, true,  900),
('CA 15-3',                          'CA153',    'Oncology',     'U/mL',   0,    30,   NULL, 24, true,  900),
('CEA (Carcinoembryonic Antigen)',   'CEA',      'Oncology',     'ng/mL',  0,    5,    NULL, 24, true,  800),
('AFP (Alpha-Fetoprotein)',          'AFP',      'Oncology',     'ng/mL',  0,    8.1,  NULL, 24, true,  800),
('Beta-HCG',                         'BHCG',     'Oncology',     'mIU/mL', 0,    5,    NULL, 6,  true,  600),
('LDH for Oncology',                 'LDHO',     'Oncology',     'U/L',    140,  280,  NULL, 6,  true,  350),

-- ─── URINALYSIS ───────────────────────────────────────────────────────────────
('Urine Albumin-Creatinine Ratio',  'ACR',      'Urinalysis',   'mg/g',   0,    30,   NULL, 6,  false, 300),
('24-Hour Urine Protein',            'UTP24',    'Urinalysis',   'mg/day', 0,    150,  NULL, 24, true,  400),
('Urine Bence Jones Protein',        'BJP',      'Urinalysis',   NULL,     NULL, NULL, 'Absent', 24, true, 500),
('Urine 24H Creatinine Clearance',  'CRC24',    'Urinalysis',   'mL/min', 75,   125,  NULL, 24, true,  400),

-- ─── STOOL ────────────────────────────────────────────────────────────────────
('Stool Routine Examination',        'STOOL',    'Stool',        NULL,     NULL, NULL, 'No parasites, no blood', 6, false, 150),
('Stool Occult Blood Test',          'FOBT',     'Stool',        NULL,     NULL, NULL, 'Negative', 6,  false, 200),

-- ─── CARDIOLOGY ───────────────────────────────────────────────────────────────
('ECG (12-Lead)',                     'ECG',      'Cardiology',   NULL,     NULL, NULL, 'Normal sinus rhythm', 1, false, 300),
('Echocardiogram',                   'ECHO',     'Cardiology',   NULL,     NULL, NULL, 'Report-based', 24, true, 2000),
('Holter Monitor (24H)',             'HOLTER',   'Cardiology',   NULL,     NULL, NULL, 'Report-based', 48, true, 3000),
('Treadmill Test (TMT)',             'TMT',      'Cardiology',   NULL,     NULL, NULL, 'Report-based', 24, true, 2500),

-- ─── RADIOLOGY / IMAGING ─────────────────────────────────────────────────────
('X-Ray Abdomen',                    'XABDO',    'Radiology',    NULL,     NULL, NULL, 'Report-based', 2,  true, 400),
('X-Ray Spine (L-S)',                'XSPINE',   'Radiology',    NULL,     NULL, NULL, 'Report-based', 2,  true, 500),
('X-Ray KUB',                        'XKUB',     'Radiology',    NULL,     NULL, NULL, 'Report-based', 2,  false, 400),
('Ultrasound Abdomen & Pelvis',      'USG',      'Radiology',    NULL,     NULL, NULL, 'Report-based', 4,  true, 900),
('Ultrasound Thyroid',               'USGTHY',   'Radiology',    NULL,     NULL, NULL, 'Report-based', 4,  false, 800),
('CT Scan Chest',                    'CTCHEST',  'Radiology',    NULL,     NULL, NULL, 'Report-based', 24, true, 5000),
('CT Scan Abdomen',                  'CTABDO',   'Radiology',    NULL,     NULL, NULL, 'Report-based', 24, true, 5500),
('MRI Brain',                        'MRIBRAIN', 'Radiology',    NULL,     NULL, NULL, 'Report-based', 48, true, 8000),
('MRI Spine',                        'MRISPINE', 'Radiology',    NULL,     NULL, NULL, 'Report-based', 48, true, 8500),
('DEXA Scan (Bone Density)',         'DEXA',     'Radiology',    NULL,     NULL, NULL, 'T-score: Normal > -1.0', 24, true, 2000),
('Mammography',                      'MAMMO',    'Radiology',    NULL,     NULL, NULL, 'Report-based', 24, true, 1800),

-- ─── PULMONOLOGY ─────────────────────────────────────────────────────────────
('Spirometry / PFT',                 'PFT',      'Pulmonology',  NULL,     NULL, NULL, 'FVC, FEV1, FEV1/FVC report', 2, true, 600),
('Sputum AFB Smear',                 'AFBSMEAR', 'Pulmonology',  NULL,     NULL, NULL, 'No AFB seen', 24, true, 250),
('Sputum GeneXpert (MTB/RIF)',       'GENEXPERT','Pulmonology',  NULL,     NULL, NULL, 'MTB not detected', 24, true, 1200),
('Mantoux (PPD) Test',               'MANTOUX',  'Pulmonology',  'mm',     0,    4,    NULL, 72, true, 200),

-- ─── NEUROLOGY ────────────────────────────────────────────────────────────────
('EEG (Electroencephalogram)',       'EEG',      'Neurology',    NULL,     NULL, NULL, 'Report-based', 24, true, 2500),
('Nerve Conduction Study (NCS)',     'NCS',      'Neurology',    NULL,     NULL, NULL, 'Report-based', 24, true, 2500),

-- ─── GASTROENTEROLOGY ────────────────────────────────────────────────────────
('Upper GI Endoscopy',               'UGIE',     'Gastroenterology', NULL, NULL, NULL, 'Report-based', 24, true, 3000),
('Colonoscopy',                      'COLON',    'Gastroenterology', NULL, NULL, NULL, 'Report-based', 24, true, 4000),
('Liver Biopsy',                     'LBIOPSY',  'Gastroenterology', NULL, NULL, NULL, 'Report-based', 48, true, 6000),
('Fibroscan (Liver Elastography)',   'FIBROSCAN','Gastroenterology', 'kPa', 0,  7,    '<7 kPa Normal', 4, true, 3000),

-- ─── OPHTHALMOLOGY ────────────────────────────────────────────────────────────
('Intraocular Pressure (IOP)',       'IOP',      'Ophthalmology',NULL,     NULL, NULL, '10-21 mmHg Normal', 1, false, 300),

-- ─── OBSTETRICS / GYNAECOLOGY ────────────────────────────────────────────────
('Urine Pregnancy Test',             'UPT',      'Obstetrics',   NULL,     NULL, NULL, 'Negative/Positive', 1,  false, 100),
('Serum Beta-HCG (Quantitative)',    'SBHCG',    'Obstetrics',   'mIU/mL', NULL, NULL, 'Trimester dependent', 6, true, 600),
('TORCH Panel',                      'TORCH',    'Obstetrics',   NULL,     NULL, NULL, 'Non-Reactive for all', 48, true, 1500),
('Pap Smear',                        'PAP',      'Obstetrics',   NULL,     NULL, NULL, 'No malignant cells', 48, true, 500),
('Anomaly Scan (Level II USG)',      'ANOMALY',  'Obstetrics',   NULL,     NULL, NULL, 'Report-based', 4,  true, 1500),
('Non-Stress Test (NST)',            'NST',      'Obstetrics',   NULL,     NULL, NULL, 'Reactive', 1,  true, 500),

-- ─── PAEDIATRICS ─────────────────────────────────────────────────────────────
('Newborn Screening Panel',          'NBS',      'Paediatrics',  NULL,     NULL, NULL, 'Normal for all markers', 48, true, 2000),
('Neonatal Bilirubin',               'NBILI',    'Paediatrics',  'mg/dL',  NULL, NULL, 'Age-dependent', 2, true, 200),

-- ─── DRUGS / TOXICOLOGY ───────────────────────────────────────────────────────
('Drug Toxicology Screen (Urine)',   'TOXSCREEN','Toxicology',   NULL,     NULL, NULL, 'Negative for all substances', 6, true, 1500),
('Serum Drug Level - Digoxin',       'DIGOXIN',  'Toxicology',   'ng/mL',  0.8,  2.0,  NULL, 6,  true, 800),
('Serum Drug Level - Phenytoin',     'PHENY',    'Toxicology',   'mcg/mL', 10,   20,   NULL, 6,  true, 800),
('Blood Alcohol Level',              'BAL',      'Toxicology',   'mg/dL',  0,    0,    '<10 mg/dL', 2, true, 500),

-- ─── ALLERGY ──────────────────────────────────────────────────────────────────
('Specific IgE Panel (Food)',        'IGEFOOD',  'Allergy',      'kIU/L',  0,    0.35, NULL, 48, true, 2000),
('Specific IgE Panel (Inhalants)',   'IGEAIR',   'Allergy',      'kIU/L',  0,    0.35, NULL, 48, true, 2000)

ON CONFLICT (code) DO NOTHING;
