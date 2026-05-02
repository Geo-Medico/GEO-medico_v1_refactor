CREATE OR REPLACE FUNCTION asha.sync_patient_to_geo()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  geo_id UUID;
  fname  TEXT;
  lname  TEXT;
  parts  TEXT[];
  dob    DATE;
BEGIN
  IF NEW.geomedico_patient_id IS NOT NULL THEN
    RETURN NEW;
  END IF;

  parts := string_to_array(trim(NEW.name), ' ');
  fname := parts[1];
  lname := CASE WHEN array_length(parts,1) > 1
                THEN array_to_string(parts[2:], ' ')
                ELSE NULL END;
  dob   := make_date(EXTRACT(YEAR FROM NOW())::int - COALESCE(NEW.age, 0), 1, 1);

  INSERT INTO public.patients
    (first_name, last_name, gender, age, date_of_birth,
     phone_number, address, abha_number, blood_group,
     is_walkin, created_at, updated_at)
  VALUES
    (fname, lname, NEW.gender::text, NEW.age, dob,
     NEW.phone, NEW.address, NEW.abha_id, NEW.blood_group,
     true, NOW(), NOW())
  ON CONFLICT DO NOTHING
  RETURNING patient_id INTO geo_id;

  IF geo_id IS NOT NULL THEN
    NEW.geomedico_patient_id := geo_id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_asha_patient_sync ON asha.patients;
CREATE TRIGGER trg_asha_patient_sync
  BEFORE INSERT ON asha.patients
  FOR EACH ROW EXECUTE FUNCTION asha.sync_patient_to_geo();
