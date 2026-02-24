-- Seed departments catalog with synthetic data
INSERT INTO departments (name, description, phone) VALUES
  ('Cardiology', 'Heart and vascular care', '111-200-0001'),
  ('Orthopedics', 'Bone, joint, and spine care', '111-200-0002'),
  ('Pediatrics', 'Child health services', '111-200-0003'),
  ('OB/GYN', 'Obstetrics and gynecology', '111-200-0004'),
  ('Oncology', 'Cancer diagnosis and treatment', '111-200-0005'),
  ('Radiology', 'Imaging and diagnostics', '111-200-0006'),
  ('Pathology', 'Laboratory diagnostics', '111-200-0007'),
  ('Emergency', 'Emergency and trauma care', '111-200-0008'),
  ('Neurology', 'Brain and nervous system', '111-200-0009'),
  ('Dermatology', 'Skin and hair care', '111-200-0010'),
  ('ENT', 'Ear, nose, and throat care', '111-200-0011'),
  ('Urology', 'Urinary tract and male health', '111-200-0012'),
  ('Gastroenterology', 'Digestive health', '111-200-0013'),
  ('Nephrology', 'Kidney care', '111-200-0014'),
  ('Endocrinology', 'Hormone and metabolism', '111-200-0015'),
  ('Pulmonology', 'Lung and respiratory care', '111-200-0016')
ON CONFLICT (name) DO NOTHING;
