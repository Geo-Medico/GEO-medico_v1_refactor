INSERT INTO lab_test_master (name, category, is_active, type_fields)
VALUES (
  'X-ray Limb',
  'Radiology',
  TRUE,
  '[
    {"key":"limb","label":"Limb / Region","type":"select","options":["Right Hand","Left Hand","Right Wrist","Left Wrist","Right Forearm","Left Forearm","Right Elbow","Left Elbow","Right Humerus","Left Humerus","Right Shoulder","Left Shoulder","Right Foot","Left Foot","Right Ankle","Left Ankle","Right Leg","Left Leg","Right Knee","Left Knee","Right Femur","Left Femur","Right Hip","Left Hip"]},
    {"key":"view","label":"View","type":"select","options":["AP only","Lateral only","AP + Lateral","AP + Lateral + Oblique"]},
    {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Trauma, fracture, joint pain"},
    {"key":"trauma","label":"Trauma / Acute Injury","type":"boolean"}
  ]'::jsonb
)
ON CONFLICT DO NOTHING;

UPDATE lab_test_master SET
  type_fields = '[
    {"key":"limb","label":"Limb / Region","type":"select","options":["Right Hand","Left Hand","Right Wrist","Left Wrist","Right Forearm","Left Forearm","Right Elbow","Left Elbow","Right Humerus","Left Humerus","Right Shoulder","Left Shoulder","Right Foot","Left Foot","Right Ankle","Left Ankle","Right Leg","Left Leg","Right Knee","Left Knee","Right Femur","Left Femur","Right Hip","Left Hip"]},
    {"key":"view","label":"View","type":"select","options":["AP only","Lateral only","AP + Lateral","AP + Lateral + Oblique"]},
    {"key":"clinical_indication","label":"Clinical Indication","type":"text","placeholder":"e.g. Trauma, fracture, joint pain"},
    {"key":"trauma","label":"Trauma / Acute Injury","type":"boolean"}
  ]'::jsonb,
  is_active = TRUE
WHERE name = 'X-ray Limb';
