-- ─────────────────────────────────────────────────────────────────────────────
-- Populate type_fields for all 157 lab tests in lab_test_master
-- Each test gets specific data-capture fields relevant to that test type.
-- ─────────────────────────────────────────────────────────────────────────────

-- ═══════════ HEMATOLOGY ═══════════
UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["EDTA whole blood","Capillary blood"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["EDTA (Purple cap)","Microtainer (Capillary)"]},
  {"key":"differential_count","label":"Include Differential Count","type":"boolean"},
  {"key":"morphology","label":"Peripheral Morphology Requested","type":"boolean"}
]'::jsonb WHERE id = 1;  -- Complete Blood Count

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["EDTA whole blood","Capillary blood"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["EDTA (Purple cap)"]},
  {"key":"method","label":"Method","type":"select","options":["Westergren","Wintrobe"]}
]'::jsonb WHERE id = 21;  -- Erythrocyte Sedimentation Rate

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["EDTA whole blood"]},
  {"key":"indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Anaemia, infection, malignancy"},
  {"key":"parasite_screen","label":"Malaria/Parasite Screen","type":"boolean"}
]'::jsonb WHERE id = 22;  -- Peripheral Blood Smear

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["EDTA whole blood"]},
  {"key":"method","label":"Method","type":"select","options":["Automated (flow cytometry)","Manual"]}
]'::jsonb WHERE id = 23;  -- Reticulocyte Count

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Citrated plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["Citrate (Blue cap)"]},
  {"key":"indication","label":"Clinical Indication","type":"select","options":["Heparin monitoring","Pre-surgical screen","Bleeding disorder workup","DIC workup"]}
]'::jsonb WHERE id = 24;  -- APTT

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Citrated plasma","EDTA plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["Citrate (Blue cap)","EDTA (Purple cap)"]},
  {"key":"units_preference","label":"Preferred Units","type":"select","options":["ng/mL FEU","µg/L FEU","nmol/L"]}
]'::jsonb WHERE id = 25;  -- D-Dimer

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Citrated plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["Citrate (Blue cap)"]},
  {"key":"method","label":"Method","type":"select","options":["Clauss method","PT-derived"]}
]'::jsonb WHERE id = 26;  -- Fibrinogen

UPDATE lab_test_master SET type_fields = '[
  {"key":"method","label":"Method","type":"select","options":["HPLC","Capillary electrophoresis","Cellulose acetate"]},
  {"key":"sample_type","label":"Sample Type","type":"select","options":["EDTA whole blood"]},
  {"key":"age_group","label":"Age Group","type":"select","options":["Adult","Neonate (<1 month)","Infant (1-12 months)"]}
]'::jsonb WHERE id = 27;  -- Hemoglobin Electrophoresis

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Citrated plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["Citrate (Blue cap)"]},
  {"key":"indication","label":"Clinical Indication","type":"select","options":["Warfarin monitoring","Pre-surgical screen","Liver disease","Bleeding disorder"]}
]'::jsonb WHERE id = 20;  -- Prothrombin Time

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Citrated plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["Citrate (Blue cap)"]},
  {"key":"indication","label":"Clinical Indication","type":"select","options":["Warfarin monitoring","Pre-surgical screen","Liver disease","Bleeding disorder"]}
]'::jsonb WHERE id = 28;  -- INR

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)"]},
  {"key":"fasting_required","label":"Fasting Required","type":"boolean"},
  {"key":"components","label":"Components Requested","type":"text","placeholder":"e.g. Serum Iron, TIBC, Ferritin"}
]'::jsonb WHERE id = 12;  -- Iron Studies

-- ═══════════ BIOCHEMISTRY ═══════════
UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Plasma (Fluoride Grey cap)","Capillary blood","Serum"]},
  {"key":"fasting_hours","label":"Hours Fasted","type":"number","placeholder":"e.g. 8"},
  {"key":"fasting_confirmed","label":"Fasting Confirmed by Patient","type":"boolean"}
]'::jsonb WHERE id = 3;  -- Fasting Glucose

UPDATE lab_test_master SET type_fields = '[
  {"key":"method","label":"Method","type":"select","options":["HPLC","Turbidimetric inhibition immunoassay","Immunoassay (CLIA/ECLIA)"]},
  {"key":"sample_type","label":"Sample Type","type":"select","options":["EDTA whole blood"]}
]'::jsonb WHERE id = 4;  -- HbA1c

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"fasting_hours","label":"Hours Fasted","type":"number","placeholder":"≥12 hours required"},
  {"key":"fasting_confirmed","label":"Fasting Confirmed by Patient","type":"boolean"},
  {"key":"components","label":"Components to Report","type":"text","placeholder":"Total Cholesterol, LDL, HDL, TG, VLDL"}
]'::jsonb WHERE id = 5;  -- Lipid Panel

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"fasting_required","label":"Fasting Required","type":"boolean"},
  {"key":"components","label":"Components to Report","type":"text","placeholder":"ALT, AST, ALP, GGT, Bilirubin, Protein, Albumin"}
]'::jsonb WHERE id = 6;  -- Liver Function Test

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"include_urine","label":"Include Urine Creatinine/Urea","type":"boolean"},
  {"key":"components","label":"Components to Report","type":"text","placeholder":"BUN, Creatinine, eGFR, Uric Acid, Electrolytes"}
]'::jsonb WHERE id = 7;  -- Kidney Function Test

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)"]},
  {"key":"form","label":"Vitamin D Form","type":"select","options":["25-OH Vitamin D (Total)","1,25-Dihydroxy Vitamin D (Active)"]}
]'::jsonb WHERE id = 11;  -- Vitamin D

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)"]},
  {"key":"fasting_hours","label":"Hours Fasted","type":"number","placeholder":"e.g. 12"}
]'::jsonb WHERE id = 10;  -- Total Cholesterol

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Plasma (Fluoride Grey cap)","Capillary blood","Serum"]},
  {"key":"collection_type","label":"Collection Type","type":"select","options":["Random","Post-prandial"]},
  {"key":"meal_timing","label":"Hours Since Last Meal","type":"number","placeholder":"e.g. 2"}
]'::jsonb WHERE id = 29;  -- Random Blood Glucose

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Plasma (Fluoride Grey cap)","Capillary blood","Serum"]},
  {"key":"meal_timing","label":"Hours After Meal","type":"number","placeholder":"2 hours standard"},
  {"key":"fasting_confirmed","label":"Fasting Pre-Meal Confirmed","type":"boolean"}
]'::jsonb WHERE id = 30;  -- Post-Prandial Blood Glucose

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)"]}
]'::jsonb WHERE id = 31;  -- Uric Acid

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma","Heparinised plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)","Heparin (Green cap)"]}
]'::jsonb WHERE id = 32;  -- Serum Sodium

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma","Heparinised plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)","Heparin (Green cap)"]}
]'::jsonb WHERE id = 33;  -- Serum Potassium

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma","Heparinised plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)","Heparin (Green cap)"]}
]'::jsonb WHERE id = 34;  -- Serum Chloride

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma","Heparinised plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)","Heparin (Green cap)"]},
  {"key":"components","label":"Components Requested","type":"text","placeholder":"Na, K, Cl, HCO3/CO2"}
]'::jsonb WHERE id = 35;  -- Electrolytes Panel

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)"]}
]'::jsonb WHERE id = 36;  -- Serum Calcium

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)"]}
]'::jsonb WHERE id = 37;  -- Serum Magnesium

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)"]}
]'::jsonb WHERE id = 38;  -- Serum Phosphorus

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)"]},
  {"key":"high_sensitivity","label":"High-Sensitivity (hsCRP)","type":"boolean"}
]'::jsonb WHERE id = 39;  -- C-Reactive Protein

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)"]}
]'::jsonb WHERE id = 40;  -- High-Sensitivity CRP

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)"]}
]'::jsonb WHERE id = 41;  -- Serum Albumin

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)"]}
]'::jsonb WHERE id = 42;  -- Total Protein

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)"]}
]'::jsonb WHERE id = 43;  -- Blood Urea Nitrogen

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)"]}
]'::jsonb WHERE id = 44;  -- Serum Creatinine

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)"]}
]'::jsonb WHERE id = 45;  -- eGFR

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)"]}
]'::jsonb WHERE id = 46;  -- LDH

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)"]},
  {"key":"fasting_required","label":"Fasting Required","type":"boolean"}
]'::jsonb WHERE id = 47;  -- Amylase

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)"]},
  {"key":"fasting_required","label":"Fasting Required","type":"boolean"}
]'::jsonb WHERE id = 48;  -- Lipase

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)"]},
  {"key":"isoenzyme","label":"Include CK Isoenzymes","type":"boolean"}
]'::jsonb WHERE id = 49;  -- Creatine Kinase

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)"]},
  {"key":"serial_measurement","label":"Serial Measurement","type":"boolean"}
]'::jsonb WHERE id = 50;  -- CK-MB

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)"]},
  {"key":"serial_measurement","label":"Serial Measurement (0/3/6h)","type":"boolean"},
  {"key":"high_sensitivity","label":"High-Sensitivity Troponin","type":"boolean"}
]'::jsonb WHERE id = 51;  -- Troponin I

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)"]},
  {"key":"serial_measurement","label":"Serial Measurement (0/3/6h)","type":"boolean"},
  {"key":"high_sensitivity","label":"High-Sensitivity Troponin","type":"boolean"}
]'::jsonb WHERE id = 52;  -- Troponin T

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)"]}
]'::jsonb WHERE id = 53;  -- BNP

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["EDTA plasma","Serum"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["EDTA (Purple cap)","SST (Gold cap)"]}
]'::jsonb WHERE id = 54;  -- NT-proBNP

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)"]}
]'::jsonb WHERE id = 55;  -- Vitamin B12

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)"]}
]'::jsonb WHERE id = 56;  -- Serum Folate

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)"]}
]'::jsonb WHERE id = 57;  -- Serum Ferritin

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)"]}
]'::jsonb WHERE id = 58;  -- TIBC

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma","Heparinised plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)","Heparin (Green cap)"]}
]'::jsonb WHERE id = 59;  -- Serum Bicarbonate

UPDATE lab_test_master SET type_fields = '[
  {"key":"collection_site","label":"Collection Site","type":"select","options":["Radial artery","Femoral artery","Brachial artery"]},
  {"key":"patient_breathing","label":"Patient Breathing","type":"select","options":["Room air","Oxygen therapy","Mechanical ventilation"]},
  {"key":"fio2","label":"FiO2 if on O2 (%)","type":"number","placeholder":"e.g. 40"},
  {"key":"temperature_correction","label":"Temperature Correction Required","type":"boolean"}
]'::jsonb WHERE id = 60;  -- Arterial Blood Gas

UPDATE lab_test_master SET type_fields = '[
  {"key":"glucose_load","label":"Glucose Load","type":"select","options":["75g (Standard OGTT)","100g (Pregnancy/GDM)","50g (GCT Screening)"]},
  {"key":"timepoints","label":"Timepoints to Collect","type":"select","options":["Fasting + 2hr","Fasting + 1hr + 2hr","Fasting + 1hr + 2hr + 3hr"]},
  {"key":"fasting_hours","label":"Hours Fasted","type":"number","placeholder":"≥8 hours required"},
  {"key":"fasting_confirmed","label":"Fasting Confirmed","type":"boolean"}
]'::jsonb WHERE id = 61;  -- Glucose Tolerance Test

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Urine (spot)","24-hour urine"]},
  {"key":"collection_type","label":"Collection Type","type":"select","options":["Spot urine","24-hour collection"]}
]'::jsonb WHERE id = 62;  -- Microalbumin Urine

-- ═══════════ ENDOCRINOLOGY ═══════════
UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)"]},
  {"key":"time_of_collection","label":"Preferred Collection Time","type":"select","options":["Morning (8-10 AM)","Any time"]},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Hypothyroidism screen, monitoring TRT"}
]'::jsonb WHERE id = 2;  -- Thyroid Stimulating Hormone

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)"]},
  {"key":"time_of_collection","label":"Collection Time","type":"select","options":["Morning (8-10 AM)","Any time"]},
  {"key":"method","label":"Method","type":"select","options":["CLIA","ECLIA","ELISA","RIA"]}
]'::jsonb WHERE id = 63;  -- Free T3

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)"]},
  {"key":"time_of_collection","label":"Collection Time","type":"select","options":["Morning (8-10 AM)","Any time"]},
  {"key":"method","label":"Method","type":"select","options":["CLIA","ECLIA","ELISA","RIA"]}
]'::jsonb WHERE id = 64;  -- Free T4

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum"]},
  {"key":"method","label":"Method","type":"select","options":["CLIA","ECLIA","ELISA","RIA"]}
]'::jsonb WHERE id = 65;  -- Total T3

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum"]},
  {"key":"method","label":"Method","type":"select","options":["CLIA","ECLIA","ELISA","RIA"]}
]'::jsonb WHERE id = 66;  -- Total T4

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)"]},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Hypothyroidism workup, Hashimotos"}
]'::jsonb WHERE id = 67;  -- Anti-TPO Antibody

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)"]},
  {"key":"fasting_hours","label":"Hours Fasted","type":"number","placeholder":"≥8 hours required"},
  {"key":"time_of_collection","label":"Collection Time","type":"select","options":["Morning (8-9 AM)"]},
  {"key":"fasting_confirmed","label":"Fasting Confirmed","type":"boolean"}
]'::jsonb WHERE id = 68;  -- Insulin (Fasting)

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","24-hour urine"]},
  {"key":"time_of_collection","label":"Collection Time","type":"select","options":["Morning (8-9 AM)","Evening (4-6 PM)","Random","Post dexamethasone suppression"]},
  {"key":"dexamethasone_suppression","label":"Post Dexamethasone Test","type":"boolean"},
  {"key":"stress_level","label":"Resting/Basal (not post-exercise)","type":"boolean"}
]'::jsonb WHERE id = 69;  -- Cortisol (Morning)

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum"]},
  {"key":"sex","label":"Patient Sex","type":"select","options":["Male","Female"]},
  {"key":"age","label":"Patient Age","type":"text","placeholder":"e.g. 35 years"},
  {"key":"method","label":"Method","type":"select","options":["CLIA","ECLIA","RIA"]}
]'::jsonb WHERE id = 70;  -- Testosterone (Total)

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum"]},
  {"key":"cycle_day","label":"Cycle Day (if female)","type":"text","placeholder":"e.g. Day 3, Day 21"},
  {"key":"time_of_collection","label":"Collection Time","type":"select","options":["Morning (8-10 AM)","Any time"]}
]'::jsonb WHERE id = 71;  -- FSH

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum"]},
  {"key":"cycle_day","label":"Cycle Day (if female)","type":"text","placeholder":"e.g. Day 3, Day 21"},
  {"key":"time_of_collection","label":"Collection Time","type":"select","options":["Morning (8-10 AM)","Any time"]}
]'::jsonb WHERE id = 72;  -- LH

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum"]},
  {"key":"time_of_collection","label":"Collection Time","type":"select","options":["Morning (8-10 AM)","Any time"]},
  {"key":"sex","label":"Patient Sex","type":"select","options":["Male","Female"]}
]'::jsonb WHERE id = 73;  -- Prolactin

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum"]},
  {"key":"cycle_day","label":"Cycle Day","type":"text","placeholder":"e.g. Day 3 (follicular), Day 21 (luteal)"},
  {"key":"phase","label":"Menstrual Phase","type":"select","options":["Follicular","Ovulatory","Luteal","Post-menopausal","Not applicable"]}
]'::jsonb WHERE id = 74;  -- Estradiol (E2)

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum"]},
  {"key":"cycle_day","label":"Cycle Day","type":"text","placeholder":"e.g. Day 21 (mid-luteal)"},
  {"key":"phase","label":"Menstrual Phase","type":"select","options":["Follicular","Luteal","Post-menopausal","Pregnancy"]}
]'::jsonb WHERE id = 75;  -- Progesterone

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum"]},
  {"key":"sex","label":"Patient Sex","type":"select","options":["Male","Female"]},
  {"key":"time_of_collection","label":"Collection Time","type":"select","options":["Morning","Any time"]}
]'::jsonb WHERE id = 76;  -- DHEA-S

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)"]},
  {"key":"type","label":"PTH Type","type":"select","options":["Intact PTH (iPTH)","PTH-related Peptide (PTHrP)"]},
  {"key":"time_of_collection","label":"Collection Time","type":"select","options":["Morning fasting","Any time"]}
]'::jsonb WHERE id = 77;  -- PTH

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum"]},
  {"key":"time_of_collection","label":"Collection Time","type":"select","options":["Morning fasting","Any time"]}
]'::jsonb WHERE id = 78;  -- IGF-1

-- ═══════════ MICROBIOLOGY ═══════════
UPDATE lab_test_master SET type_fields = '[
  {"key":"specimen_type","label":"Specimen Type","type":"select","options":["Nasopharyngeal swab","Oropharyngeal swab","Bronchoalveolar lavage (BAL)","Sputum","Nasal swab"]},
  {"key":"days_of_symptoms","label":"Days Since Symptom Onset","type":"number","placeholder":"e.g. 3"},
  {"key":"ct_value_required","label":"Report Ct Value","type":"boolean"}
]'::jsonb WHERE id = 8;  -- COVID-19 PCR

UPDATE lab_test_master SET type_fields = '[
  {"key":"method","label":"Test Method","type":"select","options":["Rapid Influenza Diagnostic Test (RIDT)","RT-PCR","Rapid Antigen Test"]},
  {"key":"specimen_type","label":"Specimen Type","type":"select","options":["Nasopharyngeal swab","Oropharyngeal swab","Nasal swab"]}
]'::jsonb WHERE id = 9;  -- Influenza A/B

UPDATE lab_test_master SET type_fields = '[
  {"key":"method","label":"Test Method","type":"select","options":["Rapid antigen test (RDT)","Thick & thin blood smear","PCR","QBC"]},
  {"key":"species","label":"Species to Identify","type":"select","options":["P. falciparum","P. vivax","P. malariae","P. ovale","All species (panscreen)"]}
]'::jsonb WHERE id = 18;  -- Malaria Antigen Test

UPDATE lab_test_master SET type_fields = '[
  {"key":"method","label":"Test Method","type":"select","options":["ELISA","Chemiluminescence (CLIA)","Rapid strip test","Electrochemiluminescence (ECLIA)"]},
  {"key":"confirmatory","label":"Confirmatory Test Required","type":"boolean"},
  {"key":"quantitative","label":"Quantitative HBsAg (if confirmatory)","type":"boolean"}
]'::jsonb WHERE id = 19;  -- Hepatitis B Surface Antigen

UPDATE lab_test_master SET type_fields = '[
  {"key":"test_type","label":"Test Type","type":"select","options":["4th Generation Combo Ag/Ab (Screening)","Western Blot (Confirmatory)","HIV-1 RNA PCR (Viral Load)","CD4 Count"]},
  {"key":"pre_test_counseling","label":"Pre-Test Counselling Done","type":"boolean"},
  {"key":"post_test_counseling","label":"Post-Test Counselling Required","type":"boolean"}
]'::jsonb WHERE id = 79;  -- HIV 1 & 2 Antibody

UPDATE lab_test_master SET type_fields = '[
  {"key":"test_type","label":"Test Type","type":"select","options":["Antibody (Anti-HCV)","Confirmatory (RIBA)","HCV RNA PCR (Viral Load)","HCV Genotyping"]},
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]}
]'::jsonb WHERE id = 80;  -- Hepatitis C Antibody

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"gestational_age","label":"Gestational Age (weeks, if pregnant)","type":"number","placeholder":"e.g. 12"}
]'::jsonb WHERE id = 81;  -- Hepatitis A IgM

UPDATE lab_test_master SET type_fields = '[
  {"key":"method","label":"Test Method","type":"select","options":["VDRL","RPR","TPHA (Confirmatory)","ELISA","FTA-ABS"]},
  {"key":"stage","label":"Clinical Stage","type":"select","options":["Screening","Confirmatory","Treatment monitoring"]}
]'::jsonb WHERE id = 82;  -- VDRL/RPR

UPDATE lab_test_master SET type_fields = '[
  {"key":"phase_of_illness","label":"Phase of Illness","type":"select","options":["Acute (week 1)","Convalescent (week 2-3)","Carrier screen"]},
  {"key":"days_of_fever","label":"Days of Fever","type":"number","placeholder":"e.g. 7"}
]'::jsonb WHERE id = 83;  -- Widal Test

UPDATE lab_test_master SET type_fields = '[
  {"key":"test_type","label":"Test Type","type":"select","options":["IgM (early/acute)","IgG (past/chronic)","IgM + IgG combo"]},
  {"key":"days_of_fever","label":"Days of Fever","type":"number","placeholder":"e.g. 5"},
  {"key":"specimen_type","label":"Specimen","type":"select","options":["Blood","Bone marrow (culture)"]}
]'::jsonb WHERE id = 84;  -- Typhoid IgM/IgG

UPDATE lab_test_master SET type_fields = '[
  {"key":"no_of_sets","label":"Number of Sets","type":"select","options":["1 set (aerobic only)","2 sets (aerobic + anaerobic)","3 sets (standard)"]},
  {"key":"volume_per_bottle","label":"Volume per Bottle (mL)","type":"number","placeholder":"8-10 mL recommended"},
  {"key":"antibiotic_pretreatment","label":"Patient on Antibiotics","type":"boolean"},
  {"key":"culture_type","label":"Culture Type","type":"select","options":["Aerobic","Anaerobic","Aerobic + Anaerobic","Fungal/Yeast"]}
]'::jsonb WHERE id = 85;  -- Blood Culture & Sensitivity

UPDATE lab_test_master SET type_fields = '[
  {"key":"specimen_type","label":"Specimen Type","type":"select","options":["Urine (catheter)","Urine (clean catch mid-stream)","Urine (suprapubic)","Urine (ileal conduit)"]},
  {"key":"antibiotic_pretreatment","label":"Patient on Antibiotics","type":"boolean"},
  {"key":"include_sensitivity","label":"Include Sensitivity Test","type":"boolean"}
]'::jsonb WHERE id = 86;  -- Urine Culture & Sensitivity

UPDATE lab_test_master SET type_fields = '[
  {"key":"site","label":"Throat/Site Swabbed","type":"select","options":["Throat (oropharynx)","Nasopharynx","Tonsil","Peritonsillar"]},
  {"key":"include_sensitivity","label":"Include Sensitivity Test","type":"boolean"},
  {"key":"antibiotic_pretreatment","label":"Patient on Antibiotics","type":"boolean"}
]'::jsonb WHERE id = 87;  -- Throat Swab Culture

UPDATE lab_test_master SET type_fields = '[
  {"key":"specimen_type","label":"Specimen Type","type":"select","options":["Sputum (spontaneous)","Sputum (induced)","BAL","Bronchial wash"]},
  {"key":"afb_requested","label":"Include AFB Smear","type":"boolean"},
  {"key":"include_sensitivity","label":"Include Sensitivity Test","type":"boolean"},
  {"key":"antibiotic_pretreatment","label":"Patient on Antibiotics","type":"boolean"}
]'::jsonb WHERE id = 88;  -- Sputum Culture

UPDATE lab_test_master SET type_fields = '[
  {"key":"specimen_freshness","label":"Specimen Freshness","type":"select","options":["Fresh (<2 hours)","Preserved","Refrigerated"]},
  {"key":"include_sensitivity","label":"Include Sensitivity Test","type":"boolean"},
  {"key":"antibiotic_pretreatment","label":"Patient on Antibiotics","type":"boolean"}
]'::jsonb WHERE id = 89;  -- Stool Culture

UPDATE lab_test_master SET type_fields = '[
  {"key":"method","label":"Test Method","type":"select","options":["Stool antigen (HpSA ELISA)","Urea Breath Test (UBT)","Serology (IgG)","Biopsy (RUT/culture)"]},
  {"key":"days_since_antibiotics","label":"Days Since Last Antibiotic","type":"number","placeholder":"Must be ≥14 days for UBT accuracy"}
]'::jsonb WHERE id = 90;  -- H. Pylori Antigen (Stool)

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","Urine","CSF"]},
  {"key":"days_of_illness","label":"Days Since Symptom Onset","type":"number","placeholder":"e.g. 5"},
  {"key":"test_type","label":"Test Type","type":"select","options":["IgM","IgG","IgM + IgG"]}
]'::jsonb WHERE id = 91;  -- Leptospira IgM

UPDATE lab_test_master SET type_fields = '[
  {"key":"days_of_fever","label":"Days of Fever","type":"number","placeholder":"e.g. 4"},
  {"key":"test_type","label":"Test Type","type":"select","options":["IgM (acute)","IgG","IgM + IgG"]}
]'::jsonb WHERE id = 92;  -- Chikungunya IgM

UPDATE lab_test_master SET type_fields = '[
  {"key":"days_of_fever","label":"Days of Fever","type":"number","placeholder":"e.g. 5"},
  {"key":"test_type","label":"Test Type","type":"select","options":["IgM (Rapid/ELISA)","IgG","Weil-Felix (OXK)"]}
]'::jsonb WHERE id = 93;  -- Scrub Typhus IgM

UPDATE lab_test_master SET type_fields = '[
  {"key":"test_type","label":"Test Type","type":"select","options":["TPHA (screening)","FTA-ABS (confirmatory)","ELISA IgG/IgM","VDRL/RPR (non-treponemal)"]}
]'::jsonb WHERE id = 94;  -- TPHA

UPDATE lab_test_master SET type_fields = '[
  {"key":"days_of_illness","label":"Days Since Onset","type":"number","placeholder":"e.g. 3"},
  {"key":"components","label":"Components Requested","type":"select","options":["NS1 only","IgM/IgG only","NS1 + IgM/IgG combo"]},
  {"key":"test_type","label":"Test Method","type":"select","options":["Rapid test","ELISA","PCR"]}
]'::jsonb WHERE id = 17;  -- Dengue NS1 Antigen

-- ═══════════ IMMUNOLOGY ═══════════
UPDATE lab_test_master SET type_fields = '[
  {"key":"method","label":"Method","type":"select","options":["IIF (HEp-2 cells)","ELISA","Multiplex/Line blot"]},
  {"key":"titre","label":"Titre (if IIF)","type":"text","placeholder":"e.g. 1:160"},
  {"key":"pattern","label":"IIF Pattern","type":"text","placeholder":"e.g. Homogeneous, Speckled, Nucleolar"},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. SLE workup, autoimmune screen"}
]'::jsonb WHERE id = 95;  -- ANA

UPDATE lab_test_master SET type_fields = '[
  {"key":"method","label":"Method","type":"select","options":["Latex agglutination","Nephelometry","ELISA","Rate nephelometry"]},
  {"key":"titre","label":"Titre","type":"text","placeholder":"e.g. 1:160"},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. RA screen"}
]'::jsonb WHERE id = 96;  -- Rheumatoid Factor

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum"]},
  {"key":"units","label":"Units","type":"select","options":["U/mL","CU (ELISA units)"]},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. RA diagnosis, monitoring"}
]'::jsonb WHERE id = 97;  -- Anti-CCP

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)"]}
]'::jsonb WHERE id = 98;  -- Complement C3

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","EDTA plasma"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)","EDTA (Purple cap)"]}
]'::jsonb WHERE id = 99;  -- Complement C4

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum"]},
  {"key":"method","label":"Method","type":"select","options":["ELISA","CLIA","Immunofluorescence"]},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. SLE monitoring"}
]'::jsonb WHERE id = 100;  -- Anti-dsDNA

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)"]}
]'::jsonb WHERE id = 101;  -- IgE Total

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum"]},
  {"key":"tube_type","label":"Collection Tube","type":"select","options":["SST (Gold cap)"]}
]'::jsonb WHERE id = 102;  -- IgG Total

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum"]},
  {"key":"method","label":"Method","type":"select","options":["Latex agglutination","ELISA","Nephelometry"]}
]'::jsonb WHERE id = 103;  -- ASO

UPDATE lab_test_master SET type_fields = '[
  {"key":"indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Ankylosing spondylitis, psoriatic arthritis"},
  {"key":"method","label":"Method","type":"select","options":["Molecular (PCR)","Flow cytometry","Serological"]}
]'::jsonb WHERE id = 104;  -- HLA-B27

-- ═══════════ ONCOLOGY ═══════════
UPDATE lab_test_master SET type_fields = '[
  {"key":"psa_type","label":"PSA Type","type":"select","options":["Total PSA","Free PSA","Free/Total PSA Ratio","Complexed PSA"]},
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum"]},
  {"key":"post_dre","label":"Collected >48h After DRE/Prostate Biopsy","type":"boolean"},
  {"key":"clinical_indication","label":"Clinical Indication","type":"select","options":["Screening","Diagnosis","Monitoring treatment","Post-prostatectomy"]}
]'::jsonb WHERE id = 16;  -- PSA

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum"]},
  {"key":"clinical_indication","label":"Clinical Indication","type":"select","options":["Ovarian cancer screen","Treatment monitoring","Endometriosis","Pelvic mass evaluation"]}
]'::jsonb WHERE id = 105;  -- CA-125

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum"]},
  {"key":"clinical_indication","label":"Clinical Indication","type":"select","options":["Breast cancer monitoring","Screening (high risk)","Treatment response"]}
]'::jsonb WHERE id = 106;  -- CA 19-9

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum"]},
  {"key":"clinical_indication","label":"Clinical Indication","type":"select","options":["GI cancer monitoring","Colorectal screening","Treatment response"]}
]'::jsonb WHERE id = 107;  -- CA 15-3

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum"]},
  {"key":"smoking_status","label":"Smoking Status","type":"select","options":["Non-smoker","Current smoker","Ex-smoker"]},
  {"key":"clinical_indication","label":"Clinical Indication","type":"select","options":["Colorectal cancer monitoring","Lung/GI cancer","Pre/post surgery","Treatment response"]}
]'::jsonb WHERE id = 108;  -- CEA

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum"]},
  {"key":"clinical_indication","label":"Clinical Indication","type":"select","options":["HCC screening","Hepatoma monitoring","Testicular/germ cell tumour","Neural tube defect (antenatal)"]}
]'::jsonb WHERE id = 109;  -- AFP

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum","Urine"]},
  {"key":"indication","label":"Test Indication","type":"select","options":["Testicular cancer","Gestational trophoblastic disease","Ovarian germ cell tumour","Pregnancy confirmation"]}
]'::jsonb WHERE id = 110;  -- Beta-HCG (Oncology)

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Serum"]},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Lymphoma, haemolytic anaemia, metastatic disease"}
]'::jsonb WHERE id = 111;  -- LDH for Oncology

-- ═══════════ URINALYSIS ═══════════
UPDATE lab_test_master SET type_fields = '[
  {"key":"collection_method","label":"Collection Method","type":"select","options":["Mid-stream clean catch","Catheter specimen","Suprapubic aspiration","Random"]},
  {"key":"dipstick_only","label":"Dipstick Only (no microscopy)","type":"boolean"},
  {"key":"microscopy_requested","label":"Microscopy Requested","type":"boolean"}
]'::jsonb WHERE id = 13;  -- Urine Analysis

UPDATE lab_test_master SET type_fields = '[
  {"key":"collection_method","label":"Collection Method","type":"select","options":["24-hour urine collection"]},
  {"key":"collection_duration","label":"Collection Duration (hours)","type":"select","options":["12 hours","24 hours"]},
  {"key":"preservative","label":"Preservative Used","type":"select","options":["None (refrigerated)","Boric acid","6M HCl"]}
]'::jsonb WHERE id = 113;  -- 24-Hour Urine Protein

UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Spot urine (ACR)","24-hour urine"]},
  {"key":"fasting","label":"Fasting Sample Preferred","type":"boolean"}
]'::jsonb WHERE id = 112;  -- Urine Albumin-Creatinine Ratio

UPDATE lab_test_master SET type_fields = '[
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Multiple myeloma, Waldenstrom"},
  {"key":"collection_method","label":"Collection Method","type":"select","options":["24-hour urine","Spot urine (concentrated)"]}
]'::jsonb WHERE id = 114;  -- Urine Bence Jones Protein

UPDATE lab_test_master SET type_fields = '[
  {"key":"collection_method","label":"Collection Method","type":"select","options":["24-hour urine collection"]},
  {"key":"serum_creatinine_simultaneous","label":"Simultaneous Serum Creatinine Requested","type":"boolean"}
]'::jsonb WHERE id = 115;  -- Urine 24H Creatinine Clearance

-- ═══════════ CARDIOLOGY ═══════════
UPDATE lab_test_master SET type_fields = '[
  {"key":"ecg_type","label":"ECG Type","type":"select","options":["Resting 12-lead","Rhythm strip","Right-sided leads","Posterior leads"]},
  {"key":"heart_rate","label":"Heart Rate (bpm) – entered post-test","type":"number","placeholder":"e.g. 72"},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Chest pain, syncope, pre-op"}
]'::jsonb WHERE id = 118;  -- ECG (12-Lead)

UPDATE lab_test_master SET type_fields = '[
  {"key":"echo_type","label":"Echo Type","type":"select","options":["2D Echocardiogram","M-Mode Echo","Doppler Echo","Stress Echo (Treadmill)","Stress Echo (Dobutamine)","Transoesophageal Echo (TEE)"]},
  {"key":"sedation_required","label":"Sedation Required","type":"boolean"},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Valve disease, heart failure, murmur"}
]'::jsonb WHERE id = 119;  -- Echocardiogram

UPDATE lab_test_master SET type_fields = '[
  {"key":"duration","label":"Monitoring Duration","type":"select","options":["24 hours","48 hours","72 hours","7 days (long-term)"]},
  {"key":"symptoms_diary","label":"Patient to Keep Symptoms Diary","type":"boolean"},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Palpitations, syncope, atrial fibrillation screen"}
]'::jsonb WHERE id = 120;  -- Holter Monitor

UPDATE lab_test_master SET type_fields = '[
  {"key":"protocol","label":"Exercise Protocol","type":"select","options":["Bruce","Modified Bruce","Naughton","Cornell"]},
  {"key":"target_hr_reached","label":"Target HR Reached (post-test)","type":"boolean"},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Chest pain, ischaemia workup, post-MI"}
]'::jsonb WHERE id = 121;  -- Treadmill Test (TMT)

-- ═══════════ RADIOLOGY ═══════════
UPDATE lab_test_master SET type_fields = '[
  {"key":"view","label":"View Requested","type":"select","options":["PA (standard)","AP (bedside/portable)","Lateral","PA + Lateral","Bilateral decubitus"]},
  {"key":"portable","label":"Portable/Bedside X-Ray","type":"boolean"},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Pneumonia, pleural effusion, cardiomegaly"}
]'::jsonb WHERE id = 14;  -- Chest X-Ray

UPDATE lab_test_master SET type_fields = '[
  {"key":"view","label":"View Requested","type":"select","options":["AP erect","AP supine","AP + Lateral","Oblique views"]},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Bowel obstruction, perforation"}
]'::jsonb WHERE id = 122;  -- X-Ray Abdomen

UPDATE lab_test_master SET type_fields = '[
  {"key":"region","label":"Spine Region","type":"select","options":["Cervical","Thoracic","Lumbar","Lumbo-sacral","Whole spine"]},
  {"key":"view","label":"View","type":"select","options":["AP + Lateral (standard)","Oblique views","Flexion-Extension views"]},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Back pain, disc disease, trauma"}
]'::jsonb WHERE id = 123;  -- X-Ray Spine (L-S)

UPDATE lab_test_master SET type_fields = '[
  {"key":"view","label":"View Requested","type":"select","options":["AP (supine)","AP + Lateral","Post-void views"]},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Renal stones, urinary tract obstruction"}
]'::jsonb WHERE id = 124;  -- X-Ray KUB

UPDATE lab_test_master SET type_fields = '[
  {"key":"focus","label":"Organs/Area of Interest","type":"text","placeholder":"e.g. Liver, GB, Pancreas, Kidneys, Aorta"},
  {"key":"post_void","label":"Include Post-Void Residual","type":"boolean"},
  {"key":"doppler","label":"Doppler Study Required","type":"boolean"},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. RUQ pain, jaundice, renal mass"}
]'::jsonb WHERE id = 125;  -- Ultrasound Abdomen & Pelvis

UPDATE lab_test_master SET type_fields = '[
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Thyroid nodule, goitre, thyroiditis"},
  {"key":"colour_doppler","label":"Colour Doppler Requested","type":"boolean"},
  {"key":"fnac_guidance","label":"USG-Guided FNAC Required","type":"boolean"}
]'::jsonb WHERE id = 126;  -- Ultrasound Thyroid

UPDATE lab_test_master SET type_fields = '[
  {"key":"protocol","label":"CT Protocol","type":"select","options":["HRCT Chest","Standard CT Chest","CTPA (Pulmonary Angiography)","CT Chest with contrast","CT Chest without contrast","CT Chest + Abdomen"]},
  {"key":"contrast","label":"Contrast Required","type":"boolean"},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Pulmonary embolism, ILD, lung mass"}
]'::jsonb WHERE id = 127;  -- CT Scan Chest

UPDATE lab_test_master SET type_fields = '[
  {"key":"protocol","label":"CT Protocol","type":"select","options":["CT Abdomen only","CT Abdomen + Pelvis","CT Triple Phase Liver","CT KUB (urolithiasis)","CT Abdomen with contrast","CT Abdomen without contrast"]},
  {"key":"contrast","label":"Contrast Required","type":"boolean"},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Abdominal pain, mass, staging"}
]'::jsonb WHERE id = 128;  -- CT Scan Abdomen

UPDATE lab_test_master SET type_fields = '[
  {"key":"sequences","label":"MRI Sequences Requested","type":"text","placeholder":"e.g. T1, T2, FLAIR, DWI, T1+Gd contrast"},
  {"key":"contrast","label":"Gadolinium Contrast Required","type":"boolean"},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Stroke, tumour, MS, epilepsy"},
  {"key":"claustrophobia","label":"Patient Claustrophobic","type":"boolean"}
]'::jsonb WHERE id = 129;  -- MRI Brain

UPDATE lab_test_master SET type_fields = '[
  {"key":"region","label":"Spine Region","type":"select","options":["Cervical","Thoracic","Lumbar","Cervico-thoracic","Thoraco-lumbar","Whole spine"]},
  {"key":"contrast","label":"Gadolinium Contrast Required","type":"boolean"},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Disc prolapse, myelopathy, cord compression"},
  {"key":"claustrophobia","label":"Patient Claustrophobic","type":"boolean"}
]'::jsonb WHERE id = 130;  -- MRI Spine

UPDATE lab_test_master SET type_fields = '[
  {"key":"sites","label":"Sites to Scan","type":"text","placeholder":"e.g. Lumbar spine L1-L4, Left hip, Forearm"},
  {"key":"previous_scan","label":"Previous DEXA Available for Comparison","type":"boolean"},
  {"key":"clinical_indication","label":"Clinical Indication","type":"select","options":["Osteoporosis screening","Fracture risk assessment","Monitoring treatment","Post-menopause","Steroid therapy"]}
]'::jsonb WHERE id = 131;  -- DEXA Scan

UPDATE lab_test_master SET type_fields = '[
  {"key":"view","label":"Views Requested","type":"select","options":["Bilateral CC + MLO (standard screening)","Unilateral","CC + MLO + Spot compression","CC + MLO + Magnification","Diagnostic (targeted)"]},
  {"key":"clinical_indication","label":"Clinical Indication","type":"select","options":["Annual screening","Diagnostic (symptomatic)","Follow-up","Post-lumpectomy surveillance"]},
  {"key":"implants","label":"Patient has Breast Implants","type":"boolean"}
]'::jsonb WHERE id = 132;  -- Mammography

-- ═══════════ NEUROLOGY ═══════════
UPDATE lab_test_master SET type_fields = '[
  {"key":"eeg_type","label":"EEG Type","type":"select","options":["Routine EEG (20-30 min)","Sleep-deprived EEG","Ambulatory EEG (24-48h)","Video EEG (prolonged)","Intraoperative EEG"]},
  {"key":"duration","label":"Recording Duration","type":"select","options":["20-30 minutes","1 hour","2 hours","Prolonged (>2h)"]},
  {"key":"photic_stimulation","label":"Photic Stimulation Required","type":"boolean"},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Epilepsy, seizure characterisation, encephalopathy"}
]'::jsonb WHERE id = 137;  -- EEG

UPDATE lab_test_master SET type_fields = '[
  {"key":"nerves_to_study","label":"Nerves to Study","type":"text","placeholder":"e.g. Median, Ulnar, Peroneal, Tibial, Sural"},
  {"key":"emg_required","label":"EMG Required","type":"boolean"},
  {"key":"limbs","label":"Limbs to Study","type":"select","options":["Upper limbs only","Lower limbs only","All four limbs","Specific (as noted)"]},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Carpal tunnel, neuropathy, radiculopathy, myopathy"}
]'::jsonb WHERE id = 138;  -- Nerve Conduction Study

-- ═══════════ PULMONOLOGY ═══════════
UPDATE lab_test_master SET type_fields = '[
  {"key":"post_bronchodilator","label":"Include Post-Bronchodilator Study","type":"boolean"},
  {"key":"include_dlco","label":"Include DLCO (Diffusion Capacity)","type":"boolean"},
  {"key":"clinical_indication","label":"Clinical Indication","type":"select","options":["Asthma diagnosis/monitoring","COPD assessment","Pre-operative","Restrictive lung disease","Disability assessment"]},
  {"key":"bronchodilator_withheld","label":"Bronchodilator Withheld Before Test","type":"boolean"}
]'::jsonb WHERE id = 133;  -- Spirometry / PFT

UPDATE lab_test_master SET type_fields = '[
  {"key":"no_of_samples","label":"Number of Samples","type":"select","options":["1 (initial)","2","3 (standard for TB workup)"]},
  {"key":"timing","label":"Sample Timing","type":"select","options":["Spot","Early morning (preferred)","Spot + Early morning","3 consecutive early morning"]},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Suspected TB, AFB screen"}
]'::jsonb WHERE id = 134;  -- Sputum AFB Smear

UPDATE lab_test_master SET type_fields = '[
  {"key":"rifampicin_resistance","label":"Check Rifampicin Resistance (MTB/RIF)","type":"boolean"},
  {"key":"specimen_type","label":"Specimen Type","type":"select","options":["Sputum (spontaneous)","Sputum (induced)","BAL","Tissue/biopsy"]},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. TB diagnosis, MDR-TB workup"}
]'::jsonb WHERE id = 135;  -- Sputum GeneXpert

UPDATE lab_test_master SET type_fields = '[
  {"key":"tuberculin_units","label":"Tuberculin Units","type":"select","options":["5 TU (standard PPD)","1 TU (for sensitive individuals)","10 TU (for negative)"]},
  {"key":"bcg_vaccinated","label":"BCG Vaccinated","type":"boolean"},
  {"key":"read_at_hours","label":"Read Result At (hours)","type":"select","options":["48 hours","72 hours (standard)","96 hours"]},
  {"key":"immunocompromised","label":"Patient Immunocompromised","type":"boolean"}
]'::jsonb WHERE id = 136;  -- Mantoux (PPD) Test

-- ═══════════ GASTROENTEROLOGY ═══════════
UPDATE lab_test_master SET type_fields = '[
  {"key":"sedation","label":"Sedation Required","type":"boolean"},
  {"key":"biopsy","label":"Biopsy Required","type":"boolean"},
  {"key":"biopsy_site","label":"Biopsy Site (if applicable)","type":"text","placeholder":"e.g. Antrum, duodenum, oesophagus"},
  {"key":"h_pylori_test","label":"H. Pylori RUT/Biopsy Requested","type":"boolean"},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Dysphagia, GERD, bleeding, surveillance"}
]'::jsonb WHERE id = 139;  -- Upper GI Endoscopy

UPDATE lab_test_master SET type_fields = '[
  {"key":"sedation","label":"Sedation Required","type":"boolean"},
  {"key":"biopsy","label":"Biopsy Required","type":"boolean"},
  {"key":"bowel_prep","label":"Bowel Preparation","type":"select","options":["Polyethylene glycol (PEG)","Picolax","Sodium phosphate","Fleet enema","Split-dose PEG"]},
  {"key":"polypectomy_likely","label":"Polypectomy Likely","type":"boolean"},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Colorectal cancer screen, rectal bleeding, IBD"}
]'::jsonb WHERE id = 140;  -- Colonoscopy

UPDATE lab_test_master SET type_fields = '[
  {"key":"method","label":"Biopsy Method","type":"select","options":["Percutaneous US-guided","Percutaneous CT-guided","Transjugular (TJLB)","Laparoscopic"]},
  {"key":"coagulation_checked","label":"Coagulation Checked Pre-Procedure","type":"boolean"},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Cirrhosis staging, NAFLD, hepatitis, drug reaction"}
]'::jsonb WHERE id = 141;  -- Liver Biopsy

UPDATE lab_test_master SET type_fields = '[
  {"key":"fasting","label":"Fasting Required (≥2h)","type":"boolean"},
  {"key":"probe_type","label":"Probe Type","type":"select","options":["M probe (standard BMI)","XL probe (BMI >30)"]},
  {"key":"controlled_attenuation_parameter","label":"CAP (Steatosis Assessment) Required","type":"boolean"},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. NAFLD staging, cirrhosis, post-treatment assessment"}
]'::jsonb WHERE id = 142;  -- Fibroscan

-- ═══════════ OPHTHALMOLOGY ═══════════
UPDATE lab_test_master SET type_fields = '[
  {"key":"method","label":"Tonometry Method","type":"select","options":["Non-contact tonometry (Air puff)","Goldmann applanation tonometry","iCare rebound tonometry","Tono-Pen","Perkins tonometer"]},
  {"key":"laterality","label":"Eye(s) to Test","type":"select","options":["Right eye (OD)","Left eye (OS)","Both eyes (OU)"]},
  {"key":"after_dilation","label":"Measured After Dilation","type":"boolean"},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Glaucoma screen, IOP monitoring, steroid-induced"}
]'::jsonb WHERE id = 143;  -- IOP

-- ═══════════ OBSTETRICS ═══════════
UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["First morning urine (preferred)","Random urine","Serum (quantitative)"]},
  {"key":"gestational_age_estimate","label":"Gestational Age Estimate (if known)","type":"text","placeholder":"e.g. ~6 weeks, or LMP date"}
]'::jsonb WHERE id = 144;  -- Urine Pregnancy Test

UPDATE lab_test_master SET type_fields = '[
  {"key":"test_type","label":"Test Type","type":"select","options":["Quantitative serum Beta-HCG","Qualitative (urine/serum)"]},
  {"key":"gestational_age","label":"Gestational Age (weeks)","type":"number","placeholder":"e.g. 8"},
  {"key":"serial_measurement","label":"Serial Measurement (48h doubling)","type":"boolean"}
]'::jsonb WHERE id = 145;  -- Serum Beta-HCG (Quantitative)

UPDATE lab_test_master SET type_fields = '[
  {"key":"components","label":"TORCH Components","type":"text","placeholder":"T=Toxoplasma, O=Others(HBV/HIV), R=Rubella, C=CMV, H=HSV"},
  {"key":"gestational_age","label":"Gestational Age (weeks)","type":"number","placeholder":"e.g. 12"},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Antenatal screening, congenital infection workup"}
]'::jsonb WHERE id = 146;  -- TORCH Panel

UPDATE lab_test_master SET type_fields = '[
  {"key":"method","label":"Method","type":"select","options":["Conventional Pap smear","Liquid-based cytology (ThinPrep/SurePath)","Co-testing with HPV"]},
  {"key":"last_menstrual_period","label":"Last Menstrual Period (LMP)","type":"text","placeholder":"DD/MM/YYYY"},
  {"key":"clinical_indication","label":"Clinical Indication","type":"select","options":["Routine screening","Abnormal bleeding","Follow-up after treatment","Post-menopausal bleeding"]},
  {"key":"hpv_cotest","label":"HPV Co-test Requested","type":"boolean"}
]'::jsonb WHERE id = 147;  -- Pap Smear

UPDATE lab_test_master SET type_fields = '[
  {"key":"gestational_age","label":"Gestational Age (weeks)","type":"number","placeholder":"e.g. 18-22 (for anomaly scan)"},
  {"key":"fetal_biometry","label":"Fetal Biometry Required","type":"boolean"},
  {"key":"doppler","label":"Doppler Study Required","type":"boolean"},
  {"key":"anomaly_survey","label":"Full Anomaly Survey","type":"boolean"},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Routine anomaly scan, growth check, placenta position"}
]'::jsonb WHERE id = 148;  -- Anomaly Scan

UPDATE lab_test_master SET type_fields = '[
  {"key":"gestational_age","label":"Gestational Age (weeks)","type":"number","placeholder":"e.g. 36"},
  {"key":"duration","label":"NST Duration","type":"select","options":["20 minutes","40 minutes (if non-reactive at 20 min)"]},
  {"key":"oxytocin_challenge","label":"Oxytocin Challenge Test If Required","type":"boolean"},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Post-dates, IUGR, reduced fetal movement"}
]'::jsonb WHERE id = 149;  -- Non-Stress Test (NST)

-- ═══════════ PAEDIATRICS ═══════════
UPDATE lab_test_master SET type_fields = '[
  {"key":"age_at_test","label":"Age at Time of Test","type":"text","placeholder":"e.g. 48 hours, Day 3, 5 days old"},
  {"key":"panel_type","label":"Screening Panel","type":"select","options":["Basic (TSH + PKU + G6PD)","Extended (25+ conditions)","State-mandated panel"]},
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Heel prick (Guthrie card)","Venous blood"]}
]'::jsonb WHERE id = 150;  -- Newborn Screening Panel

UPDATE lab_test_master SET type_fields = '[
  {"key":"method","label":"Method","type":"select","options":["Transcutaneous bilirubinometry (TcB)","Serum total bilirubin (TSB)","Serum direct + indirect bilirubin"]},
  {"key":"age_at_test","label":"Age at Time of Test","type":"text","placeholder":"e.g. 24h, 48h, Day 4"},
  {"key":"phototherapy_status","label":"Currently on Phototherapy","type":"boolean"},
  {"key":"gestation","label":"Gestational Age at Birth","type":"select","options":["Term (≥37 weeks)","Near-term (35-36 weeks)","Preterm (<35 weeks)"]}
]'::jsonb WHERE id = 151;  -- Neonatal Bilirubin

-- ═══════════ ALLERGY ═══════════
UPDATE lab_test_master SET type_fields = '[
  {"key":"allergens","label":"Specific Food Allergens to Test","type":"text","placeholder":"e.g. Peanut, Egg white, Milk, Wheat, Soya, Tree nuts"},
  {"key":"method","label":"Test Method","type":"select","options":["ImmunoCAP (Thermo Fisher)","ISAC/ALEX multiplex","ELISA","RAST"]},
  {"key":"total_ige","label":"Include Total IgE","type":"boolean"},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Food allergy, anaphylaxis workup, dietary restriction"}
]'::jsonb WHERE id = 156;  -- Specific IgE Panel (Food)

UPDATE lab_test_master SET type_fields = '[
  {"key":"allergens","label":"Specific Inhalant Allergens to Test","type":"text","placeholder":"e.g. Dust mite, Cat dander, Cockroach, Grass pollen, Mould"},
  {"key":"method","label":"Test Method","type":"select","options":["ImmunoCAP (Thermo Fisher)","ISAC/ALEX multiplex","ELISA","RAST"]},
  {"key":"total_ige","label":"Include Total IgE","type":"boolean"},
  {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Allergic rhinitis, asthma, atopic dermatitis"}
]'::jsonb WHERE id = 157;  -- Specific IgE Panel (Inhalants)

-- ═══════════ STOOL ═══════════
UPDATE lab_test_master SET type_fields = '[
  {"key":"specimen_freshness","label":"Specimen Freshness","type":"select","options":["Fresh (<2 hours – preferred)","Preserved in formalin","Refrigerated (<24h)"]},
  {"key":"include_ova_parasites","label":"Ova & Parasites Examination","type":"boolean"},
  {"key":"include_occult_blood","label":"Faecal Occult Blood (gFOBT)","type":"boolean"},
  {"key":"include_reducing_substances","label":"Reducing Substances (Paediatric)","type":"boolean"}
]'::jsonb WHERE id = 116;  -- Stool Routine Examination

UPDATE lab_test_master SET type_fields = '[
  {"key":"method","label":"Test Method","type":"select","options":["Guaiac (gFOBT – chemical)","Immunochemical (FIT – preferred)","Immunochromatographic (rapid)"]},
  {"key":"no_of_samples","label":"Number of Samples","type":"select","options":["1 sample","3 samples (standard)","6 samples (3 stools x 2)"]},
  {"key":"restricted_diet","label":"Red-Meat-Free Diet for 3 Days (gFOBT)","type":"boolean"},
  {"key":"nsaid_withheld","label":"NSAIDs/Aspirin Withheld","type":"boolean"}
]'::jsonb WHERE id = 117;  -- Stool Occult Blood Test

-- ═══════════ TOXICOLOGY ═══════════
UPDATE lab_test_master SET type_fields = '[
  {"key":"sample_type","label":"Sample Type","type":"select","options":["Urine (standard screen)","Blood (serum)","Whole blood","Hair","Oral fluid (saliva)"]},
  {"key":"substances","label":"Substances to Screen","type":"text","placeholder":"e.g. Opioids, Benzodiazepines, Cannabis, Cocaine, Amphetamines"},
  {"key":"confirmation","label":"GC-MS Confirmation Required","type":"boolean"},
  {"key":"medicolegal","label":"Medicolegal Purpose","type":"boolean"}
]'::jsonb WHERE id = 152;  -- Drug Toxicology Screen

UPDATE lab_test_master SET type_fields = '[
  {"key":"timing","label":"Sample Timing","type":"select","options":["Trough (just before next dose)","Peak (1-2h post-dose)","Random"]},
  {"key":"last_dose_time","label":"Last Dose Time","type":"text","placeholder":"e.g. 08:00 AM today"},
  {"key":"dose_amount","label":"Dose Amount","type":"text","placeholder":"e.g. 0.125 mg once daily"}
]'::jsonb WHERE id = 153;  -- Serum Drug Level - Digoxin

UPDATE lab_test_master SET type_fields = '[
  {"key":"timing","label":"Sample Timing","type":"select","options":["Trough (just before next dose)","Random"]},
  {"key":"last_dose_time","label":"Last Dose Time","type":"text","placeholder":"e.g. 08:00 AM today"},
  {"key":"dose_amount","label":"Dose Amount","type":"text","placeholder":"e.g. 100 mg twice daily"}
]'::jsonb WHERE id = 154;  -- Serum Drug Level - Phenytoin

UPDATE lab_test_master SET type_fields = '[
  {"key":"method","label":"Test Method","type":"select","options":["Headspace Gas Chromatography (definitive)","Enzymatic assay","Breathalyzer (screening)"]},
  {"key":"medicolegal","label":"Medicolegal Purpose (chain of custody)","type":"boolean"},
  {"key":"time_of_last_drink","label":"Time of Last Drink (approximate)","type":"text","placeholder":"e.g. 10:00 PM last night"}
]'::jsonb WHERE id = 155;  -- Blood Alcohol Level

-- ═══════════ VITALS ═══════════
UPDATE lab_test_master SET type_fields = '[
  {"key":"measurement_site","label":"Measurement Site","type":"select","options":["Right arm (standard)","Left arm","Both arms","Wrist","Finger"]},
  {"key":"position","label":"Patient Position","type":"select","options":["Sitting (standard)","Supine","Standing"]},
  {"key":"no_of_readings","label":"Number of Readings Taken","type":"select","options":["1","2 (standard)","3","Average of 3"]},
  {"key":"clinical_context","label":"Clinical Context","type":"text","placeholder":"e.g. Baseline, pre-op, post-exercise, White coat hypertension screen"}
]'::jsonb WHERE id = 15;  -- Blood Pressure
