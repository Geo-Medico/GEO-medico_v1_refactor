-- Seed lab_test_master
INSERT INTO lab_test_master (name, code, category, default_unit, default_range_low, default_range_high, default_ref_text, turnaround_hours, requires_prescription, is_active) VALUES
('Complete Blood Count',       'CBC',        'Hematology',    'cells/uL', 4000,  11000, '4000-11000 cells/uL',   4,  false, true),
('Thyroid Stimulating Hormone','TSH',        'Endocrinology', 'mIU/L',    0.4,   4.0,   '0.4?4.0 mIU/L',         24, true,  true),
('Fasting Glucose',            'FG',         'Biochemistry',  'mg/dL',    70,    99,    '70?99 mg/dL',           4,  false, true),
('HbA1c',                      'HBA1C',      'Endocrinology', '%',        NULL,  5.7,   '<5.7% normal',          48, false, true),
('Lipid Panel',                'LIPID',      'Biochemistry',  'mg/dL',    NULL,  200,   '<200 mg/dL total chol', 24, false, true),
('Liver Function Test',        'LFT',        'Biochemistry',  'U/L',      7,     56,    '7?56 U/L (ALT)',        24, true,  true),
('Kidney Function Test',       'KFT',        'Biochemistry',  'mg/dL',    0.6,   1.2,   '0.6?1.2 mg/dL creat',  24, false, true),
('COVID-19 PCR',               'COVID19PCR', 'Microbiology',  NULL,       NULL,  NULL,  'Detected/Not detected', 24, false, true),
('Influenza A/B',              'FLUA_B',     'Microbiology',  NULL,       NULL,  NULL,  'Positive/Negative',     4,  false, true),
('Total Cholesterol',          'CHOL',       'Biochemistry',  'mg/dL',    NULL,  200,   '<200 mg/dL',            24, false, true),
('Vitamin D',                  'VITD',       'Biochemistry',  'ng/mL',    30,    100,   '30?100 ng/mL',          48, false, true),
('Iron Studies',               'IRON',       'Hematology',    'ug/dL',    60,    170,   '60?170 ug/dL',          24, false, true),
('Urine Analysis',             'UA',         'Urinalysis',    NULL,       NULL,  NULL,  'See report',            4,  false, true),
('Chest X-Ray',                'CXR',        'Radiology',     NULL,       NULL,  NULL,  'See report',            24, true,  true),
('Blood Pressure',             'BP',         'Vitals',        'mmHg',     NULL,  120,   '<120/80 mmHg',          1,  false, true),
('PSA',                        'PSA',        'Oncology',      'ng/mL',    NULL,  4.0,   '<4.0 ng/mL',            48, true,  true),
('Dengue NS1 Antigen',         'DENGUE',     'Microbiology',  NULL,       NULL,  NULL,  'Positive/Negative',     8,  false, true),
('Malaria Antigen Test',       'MALARIA',    'Microbiology',  NULL,       NULL,  NULL,  'Positive/Negative',     4,  false, true),
('Hepatitis B Surface Antigen','HBSAG',      'Microbiology',  NULL,       NULL,  NULL,  'Reactive/Non-reactive', 24, false, true),
('Prothrombin Time',           'PT',         'Hematology',    'seconds',  11,    13.5,  '11?13.5 seconds',       8,  true,  true)
ON CONFLICT DO NOTHING;

-- Seed lab_combo_packages and tests
DO $$
DECLARE
  pkg_id INTEGER;
  cbc_id    INTEGER; tsh_id  INTEGER; fg_id   INTEGER; hba1c_id INTEGER;
  lipid_id  INTEGER; lft_id  INTEGER; kft_id  INTEGER;
  covid_id  INTEGER; flu_id  INTEGER; chol_id  INTEGER;
BEGIN
  SELECT id INTO cbc_id   FROM lab_test_master WHERE code='CBC';
  SELECT id INTO tsh_id   FROM lab_test_master WHERE code='TSH';
  SELECT id INTO fg_id    FROM lab_test_master WHERE code='FG';
  SELECT id INTO hba1c_id FROM lab_test_master WHERE code='HBA1C';
  SELECT id INTO lipid_id FROM lab_test_master WHERE code='LIPID';
  SELECT id INTO lft_id   FROM lab_test_master WHERE code='LFT';
  SELECT id INTO kft_id   FROM lab_test_master WHERE code='KFT';
  SELECT id INTO covid_id FROM lab_test_master WHERE code='COVID19PCR';
  SELECT id INTO flu_id   FROM lab_test_master WHERE code='FLUA_B';
  SELECT id INTO chol_id  FROM lab_test_master WHERE code='CHOL';

  -- Full Body Checkup
  INSERT INTO lab_combo_packages (name, description, price, badge_text, is_featured, is_active)
    VALUES ('Full Body Checkup', 'Comprehensive health screening covering all major organ systems', 89.00, 'Popular', true, true)
    RETURNING id INTO pkg_id;
  INSERT INTO lab_combo_package_tests (package_id, test_master_id, sort_order) VALUES
    (pkg_id, cbc_id, 0),(pkg_id, tsh_id, 1),(pkg_id, fg_id, 2),
    (pkg_id, hba1c_id, 3),(pkg_id, lipid_id, 4),(pkg_id, lft_id, 5),(pkg_id, kft_id, 6);

  -- COVID & Flu Bundle
  INSERT INTO lab_combo_packages (name, description, price, badge_text, is_featured, is_active)
    VALUES ('COVID & Flu Bundle', 'Rapid respiratory illness screening panel', 45.00, 'No prescription', false, true)
    RETURNING id INTO pkg_id;
  INSERT INTO lab_combo_package_tests (package_id, test_master_id, sort_order) VALUES
    (pkg_id, covid_id, 0),(pkg_id, flu_id, 1),(pkg_id, cbc_id, 2);

  -- Diabetes Care Panel
  INSERT INTO lab_combo_packages (name, description, price, badge_text, is_featured, is_active)
    VALUES ('Diabetes Care Panel', 'Monitor blood sugar levels and long-term glucose control', 55.00, 'Doctor recommended', false, true)
    RETURNING id INTO pkg_id;
  INSERT INTO lab_combo_package_tests (package_id, test_master_id, sort_order) VALUES
    (pkg_id, fg_id, 0),(pkg_id, hba1c_id, 1);

  -- Heart Health Screen
  INSERT INTO lab_combo_packages (name, description, price, badge_text, is_featured, is_active)
    VALUES ('Heart Health Screen', 'Cardiovascular risk assessment with lipid and cholesterol profile', 72.00, NULL, false, true)
    RETURNING id INTO pkg_id;
  INSERT INTO lab_combo_package_tests (package_id, test_master_id, sort_order) VALUES
    (pkg_id, lipid_id, 0),(pkg_id, chol_id, 1);

  RAISE NOTICE 'Seeded % packages', (SELECT COUNT(*) FROM lab_combo_packages);
END $$;
