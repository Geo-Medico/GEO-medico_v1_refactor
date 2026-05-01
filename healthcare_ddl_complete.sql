--
-- PostgreSQL database dump
--

\restrict 9k3zttH81TrYJfElm33jTc0GfLU1BZQeeV03M7kOH0Sy0EkHfzjutbg7BmofRwg

-- Dumped from database version 15.17
-- Dumped by pg_dump version 15.17

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;


--
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION pgcrypto IS 'cryptographic functions';


--
-- Name: uuid-ossp; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA public;


--
-- Name: EXTENSION "uuid-ossp"; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION "uuid-ossp" IS 'generate universally unique identifiers (UUIDs)';


--
-- Name: touch_departments_updated_at(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.touch_departments_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$;


--
-- Name: update_updated_at_column(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_updated_at_column() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: subscriptions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.subscriptions (
    id integer NOT NULL,
    user_id integer NOT NULL,
    plan_name character varying(100) NOT NULL,
    billing_cycle character varying(50) DEFAULT 'monthly'::character varying,
    amount numeric(10,2) NOT NULL,
    currency character varying(3) DEFAULT 'USD'::character varying,
    status character varying(50) DEFAULT 'active'::character varying,
    start_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    end_date timestamp without time zone,
    cancelled_at timestamp without time zone,
    next_billing_date timestamp without time zone,
    payment_method jsonb,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id integer NOT NULL,
    email character varying(255) NOT NULL,
    password_hash character varying(255) NOT NULL,
    first_name character varying(100),
    last_name character varying(100),
    role character varying(50) DEFAULT 'patient'::character varying,
    phone character varying(20),
    date_of_birth date,
    is_verified boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    is_active boolean DEFAULT true,
    email_verified boolean DEFAULT false,
    address text,
    user_id uuid DEFAULT public.uuid_generate_v4(),
    approval_status character varying(20) DEFAULT 'approved'::character varying NOT NULL,
    approved_by integer,
    approved_at timestamp without time zone,
    rejection_reason text,
    subscription_tier character varying(20) DEFAULT 'silver'::character varying,
    avatar text,
    otp_code character varying(6),
    otp_expires_at timestamp without time zone,
    mfa_enabled boolean DEFAULT false NOT NULL
);


--
-- Name: active_subscriptions; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.active_subscriptions AS
 SELECT s.id,
    s.user_id,
    u.email,
    u.first_name,
    u.last_name,
    s.plan_name,
    s.billing_cycle,
    s.amount,
    s.status,
    s.next_billing_date
   FROM (public.subscriptions s
     JOIN public.users u ON ((s.user_id = u.id)))
  WHERE (((s.status)::text = 'active'::text) AND ((s.end_date IS NULL) OR (s.end_date > CURRENT_TIMESTAMP)));


--
-- Name: analytics_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.analytics_events (
    id integer NOT NULL,
    event_type character varying(100) NOT NULL,
    user_id integer,
    session_id character varying(255),
    event_data jsonb,
    ip_address character varying(45),
    user_agent text,
    "timestamp" timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    event_source character varying(50) DEFAULT 'system'::character varying NOT NULL,
    metadata jsonb
);


--
-- Name: analytics_events_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.analytics_events_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: analytics_events_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.analytics_events_id_seq OWNED BY public.analytics_events.id;


--
-- Name: appointment_messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.appointment_messages (
    id integer NOT NULL,
    appointment_id integer NOT NULL,
    sender_id integer NOT NULL,
    sender_role character varying(20) NOT NULL,
    message text NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: appointment_messages_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.appointment_messages_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: appointment_messages_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.appointment_messages_id_seq OWNED BY public.appointment_messages.id;


--
-- Name: appointments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.appointments (
    id integer NOT NULL,
    patient_id integer NOT NULL,
    doctor_id integer,
    appointment_date timestamp without time zone NOT NULL,
    duration integer DEFAULT 30,
    status character varying(50) DEFAULT 'scheduled'::character varying,
    reason text,
    notes text,
    cancellation_reason text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    duration_minutes integer DEFAULT 30,
    type character varying(50) DEFAULT 'consultation'::character varying NOT NULL,
    served_at timestamp without time zone,
    voice_note_transcript text,
    voice_note_audio_base64 text,
    voice_note_mime_type character varying(64),
    department_id integer,
    hospital_id integer,
    appointment_source character varying(50) DEFAULT 'direct'::character varying,
    appointment_id character varying(24),
    served_by_doctor_id integer,
    provider_id integer,
    virtual_care_id integer,
    patient_name text,
    doctor_name text,
    proposed_time timestamp without time zone,
    proposed_note text,
    care_plan_id integer,
    care_plan_lab_id integer
);


--
-- Name: appointments_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.appointments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: appointments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.appointments_id_seq OWNED BY public.appointments.id;


--
-- Name: care_plan_enrollments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.care_plan_enrollments (
    id integer NOT NULL,
    care_plan_id integer NOT NULL,
    patient_id integer NOT NULL,
    status character varying(20) DEFAULT 'pending'::character varying,
    notes text,
    enrolled_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT care_plan_enrollments_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'approved'::character varying, 'rejected'::character varying, 'active'::character varying, 'cancelled'::character varying])::text[])))
);


--
-- Name: care_plan_enrollments_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.care_plan_enrollments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: care_plan_enrollments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.care_plan_enrollments_id_seq OWNED BY public.care_plan_enrollments.id;


--
-- Name: care_plan_providers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.care_plan_providers (
    id integer NOT NULL,
    care_plan_id integer NOT NULL,
    provider_ref_id integer NOT NULL,
    provider_name character varying(255) NOT NULL,
    provider_type character varying(20) NOT NULL,
    role character varying(50) DEFAULT 'member'::character varying,
    price numeric(10,2) DEFAULT 0,
    is_active boolean DEFAULT true,
    added_at timestamp with time zone DEFAULT now(),
    CONSTRAINT care_plan_providers_provider_type_check CHECK (((provider_type)::text = ANY ((ARRAY['doctor'::character varying, 'lab'::character varying, 'pharma'::character varying, 'ambulance'::character varying, 'therapist'::character varying])::text[])))
);


--
-- Name: care_plan_providers_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.care_plan_providers_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: care_plan_providers_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.care_plan_providers_id_seq OWNED BY public.care_plan_providers.id;


--
-- Name: care_plans; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.care_plans (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    tier character varying(20) DEFAULT 'silver'::character varying NOT NULL,
    care_type character varying(50) NOT NULL,
    hospital_name character varying(255),
    description text,
    price_setup numeric(10,2) DEFAULT 0,
    price_monthly numeric(10,2) DEFAULT 0,
    is_published boolean DEFAULT false,
    created_by integer,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    duration character varying(50) DEFAULT 'ongoing'::character varying,
    country character varying(100),
    state character varying(100),
    city character varying(100),
    CONSTRAINT care_plans_tier_check CHECK (((tier)::text = ANY ((ARRAY['silver'::character varying, 'gold'::character varying])::text[])))
);


--
-- Name: care_plans_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.care_plans_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: care_plans_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.care_plans_id_seq OWNED BY public.care_plans.id;


--
-- Name: consents; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.consents (
    id integer NOT NULL,
    patient_id integer NOT NULL,
    third_party_id integer,
    consent_type character varying(100) NOT NULL,
    data_scope jsonb,
    purpose text,
    granted_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    expires_at timestamp without time zone,
    revoked_at timestamp without time zone,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    status character varying(50) DEFAULT 'active'::character varying,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    doctor_id integer,
    hospital_provider_id integer,
    CONSTRAINT consents_doctor_or_hospital_chk CHECK (((doctor_id IS NOT NULL) OR (hospital_provider_id IS NOT NULL)))
);


--
-- Name: consents_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.consents_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: consents_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.consents_id_seq OWNED BY public.consents.id;


--
-- Name: demo_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.demo_requests (
    id integer NOT NULL,
    full_name character varying(200) NOT NULL,
    email character varying(255) NOT NULL,
    phone character varying(20),
    organization character varying(200),
    role character varying(100),
    message text,
    status character varying(30) DEFAULT 'new'::character varying NOT NULL,
    admin_notes text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: demo_requests_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.demo_requests_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: demo_requests_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.demo_requests_id_seq OWNED BY public.demo_requests.id;


--
-- Name: department_beds; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.department_beds (
    id integer NOT NULL,
    department_id integer NOT NULL,
    hospital_provider_id integer NOT NULL,
    bed_number character varying(30) NOT NULL,
    bed_type character varying(30) DEFAULT 'GENERAL'::character varying NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: department_beds_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.department_beds_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: department_beds_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.department_beds_id_seq OWNED BY public.department_beds.id;


--
-- Name: department_billing_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.department_billing_items (
    id integer NOT NULL,
    department_id integer NOT NULL,
    subscription_id integer,
    invoice_number character varying(50) NOT NULL,
    transaction_date date DEFAULT CURRENT_DATE NOT NULL,
    charge_type character varying(50) NOT NULL,
    unit_price numeric(12,2),
    quantity integer DEFAULT 1,
    subtotal numeric(12,2),
    discount_amount numeric(12,2) DEFAULT 0,
    tax_percentage numeric(5,2) DEFAULT 18,
    tax_amount numeric(12,2) DEFAULT 0,
    total_amount numeric(12,2),
    reference_type character varying(50),
    description text,
    payment_status character varying(30) DEFAULT 'PENDING'::character varying,
    payment_date timestamp without time zone,
    payment_method character varying(50),
    transaction_id character varying(100),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT department_billing_items_charge_type_check CHECK (((charge_type)::text = ANY ((ARRAY['SUBSCRIPTION'::character varying, 'PER_APPOINTMENT'::character varying, 'PER_DOCTOR'::character varying, 'PER_STAFF'::character varying, 'TELEMEDICINE_USAGE'::character varying, 'LAB_INTEGRATION'::character varying, 'PHARMACY_INTEGRATION'::character varying, 'CUSTOMIZATION'::character varying, 'TRAINING'::character varying, 'SUPPORT'::character varying])::text[]))),
    CONSTRAINT department_billing_items_payment_status_check CHECK (((payment_status)::text = ANY ((ARRAY['PENDING'::character varying, 'PAID'::character varying, 'FAILED'::character varying, 'REFUNDED'::character varying])::text[])))
);


--
-- Name: department_billing_items_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.department_billing_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: department_billing_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.department_billing_items_id_seq OWNED BY public.department_billing_items.id;


--
-- Name: department_revenue; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.department_revenue (
    id integer NOT NULL,
    department_id integer NOT NULL,
    revenue_date date DEFAULT CURRENT_DATE NOT NULL,
    revenue_type character varying(50) NOT NULL,
    amount numeric(12,2) NOT NULL,
    gst_amount numeric(12,2) DEFAULT 0,
    total_amount numeric(12,2),
    collected_amount numeric(12,2) DEFAULT 0,
    pending_amount numeric(12,2),
    appointment_id integer,
    patient_id integer,
    invoice_id uuid,
    payment_status character varying(30) DEFAULT 'PENDING'::character varying,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT department_revenue_payment_status_check CHECK (((payment_status)::text = ANY ((ARRAY['PENDING'::character varying, 'PARTIAL'::character varying, 'PAID'::character varying, 'REFUNDED'::character varying])::text[]))),
    CONSTRAINT department_revenue_revenue_type_check CHECK (((revenue_type)::text = ANY ((ARRAY['CONSULTATION_FEE'::character varying, 'PROCEDURE_FEE'::character varying, 'LAB_TEST'::character varying, 'RADIOLOGY'::character varying, 'PHARMACY_SALES'::character varying, 'TELEMEDICINE'::character varying, 'HOME_CARE'::character varying, 'PACKAGE'::character varying])::text[])))
);


--
-- Name: department_revenue_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.department_revenue_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: department_revenue_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.department_revenue_id_seq OWNED BY public.department_revenue.id;


--
-- Name: department_role_policies; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.department_role_policies (
    role_name character varying(50) NOT NULL,
    display_name character varying(100) NOT NULL,
    view_patients boolean DEFAULT false,
    edit_records boolean DEFAULT false,
    book_appointments boolean DEFAULT false,
    prescribe boolean DEFAULT false,
    order_tests boolean DEFAULT false,
    view_reports boolean DEFAULT false,
    enter_vitals boolean DEFAULT false,
    billing boolean DEFAULT false,
    department_reports boolean DEFAULT false,
    scope_own_patients boolean DEFAULT false,
    scope_team_patients boolean DEFAULT false,
    scope_department_patients boolean DEFAULT false,
    scope_hospital_wide boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: department_role_policy_assignments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.department_role_policy_assignments (
    id integer NOT NULL,
    hospital_provider_id integer NOT NULL,
    department_id integer NOT NULL,
    role character varying(50) NOT NULL,
    view_patients boolean DEFAULT false,
    edit_records boolean DEFAULT false,
    book_appts boolean DEFAULT false,
    prescribe boolean DEFAULT false,
    order_tests boolean DEFAULT false,
    view_reports boolean DEFAULT false,
    enter_vitals boolean DEFAULT false,
    billing boolean DEFAULT false,
    dept_reports boolean DEFAULT false,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: department_role_policy_assignments_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.department_role_policy_assignments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: department_role_policy_assignments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.department_role_policy_assignments_id_seq OWNED BY public.department_role_policy_assignments.id;


--
-- Name: department_subscription_plans; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.department_subscription_plans (
    id integer NOT NULL,
    department_id integer NOT NULL,
    plan_name character varying(100) NOT NULL,
    plan_tier character varying(50) NOT NULL,
    monthly_fee numeric(12,2) NOT NULL,
    yearly_fee numeric(12,2),
    setup_fee numeric(12,2) DEFAULT 0,
    modules_included jsonb DEFAULT '[]'::jsonb NOT NULL,
    max_doctors integer DEFAULT 10,
    max_staff integer DEFAULT 50,
    max_monthly_appointments integer DEFAULT 500,
    storage_gb integer DEFAULT 10,
    features jsonb,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT department_subscription_plans_plan_tier_check CHECK (((plan_tier)::text = ANY ((ARRAY['BASIC'::character varying, 'STANDARD'::character varying, 'PREMIUM'::character varying, 'ENTERPRISE'::character varying])::text[])))
);


--
-- Name: department_subscription_plans_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.department_subscription_plans_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: department_subscription_plans_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.department_subscription_plans_id_seq OWNED BY public.department_subscription_plans.id;


--
-- Name: department_subscriptions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.department_subscriptions (
    id integer NOT NULL,
    department_id integer NOT NULL,
    plan_id integer NOT NULL,
    hospital_provider_id integer,
    start_date date NOT NULL,
    end_date date NOT NULL,
    auto_renew boolean DEFAULT true,
    billing_cycle character varying(20) DEFAULT 'MONTHLY'::character varying,
    amount_paid numeric(12,2),
    payment_status character varying(30) DEFAULT 'PENDING'::character varying,
    last_invoice_id uuid,
    next_billing_date date,
    current_usage jsonb,
    subscription_status character varying(30) DEFAULT 'ACTIVE'::character varying,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT department_subscriptions_billing_cycle_check CHECK (((billing_cycle)::text = ANY ((ARRAY['MONTHLY'::character varying, 'QUARTERLY'::character varying, 'YEARLY'::character varying])::text[]))),
    CONSTRAINT department_subscriptions_payment_status_check CHECK (((payment_status)::text = ANY ((ARRAY['PENDING'::character varying, 'PAID'::character varying, 'OVERDUE'::character varying, 'CANCELLED'::character varying])::text[]))),
    CONSTRAINT department_subscriptions_subscription_status_check CHECK (((subscription_status)::text = ANY ((ARRAY['ACTIVE'::character varying, 'TRIAL'::character varying, 'EXPIRED'::character varying, 'CANCELLED'::character varying, 'SUSPENDED'::character varying])::text[])))
);


--
-- Name: department_subscriptions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.department_subscriptions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: department_subscriptions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.department_subscriptions_id_seq OWNED BY public.department_subscriptions.id;


--
-- Name: department_users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.department_users (
    id integer NOT NULL,
    department_id integer NOT NULL,
    email character varying(255) NOT NULL,
    password_hash text NOT NULL,
    name character varying(255),
    role character varying(50) DEFAULT 'department_admin'::character varying,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    hospital_provider_id integer,
    phone character varying(30),
    employee_code character varying(50)
);


--
-- Name: department_users_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.department_users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: department_users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.department_users_id_seq OWNED BY public.department_users.id;


--
-- Name: departments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.departments (
    id integer NOT NULL,
    name text NOT NULL,
    description text,
    phone text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: departments_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.departments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: departments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.departments_id_seq OWNED BY public.departments.id;


--
-- Name: doctors; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.doctors (
    id integer NOT NULL,
    hospital_id integer,
    department_id integer,
    name character varying(255) NOT NULL,
    specialization character varying(255),
    license_number character varying(100),
    experience_years integer,
    consultation_fee numeric(10,2),
    subscription_tier character varying(50),
    bio text,
    email character varying(255),
    phone character varying(20),
    address text,
    city character varying(100),
    state character varying(50),
    zip_code character varying(20),
    latitude numeric(10,8),
    longitude numeric(11,8),
    rating numeric(3,2) DEFAULT 0,
    is_verified boolean DEFAULT false,
    is_active boolean DEFAULT true,
    operating_hours jsonb,
    services jsonb,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: doctors_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.doctors_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: doctors_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.doctors_id_seq OWNED BY public.doctors.id;


--
-- Name: fhir_resources; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.fhir_resources (
    resource_type text NOT NULL,
    resource_id text NOT NULL,
    resource_version text,
    payload jsonb NOT NULL,
    last_changed timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: home_registrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.home_registrations (
    id integer NOT NULL,
    user_id integer,
    address text NOT NULL,
    city character varying(100),
    state character varying(100),
    pin_code character varying(10),
    latitude numeric(9,6),
    longitude numeric(9,6),
    primary_conditions text[],
    care_preferences text[],
    assigned_virtual_home_id integer,
    assigned_virtual_care_id integer,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: home_registrations_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.home_registrations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: home_registrations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.home_registrations_id_seq OWNED BY public.home_registrations.id;


--
-- Name: hospital_departments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.hospital_departments (
    hospital_provider_id integer NOT NULL,
    department_id integer NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: invoices; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.invoices (
    invoice_id uuid DEFAULT gen_random_uuid() NOT NULL,
    invoice_number character varying(50) NOT NULL,
    billed_to_id integer NOT NULL,
    billed_to_type character varying(50) DEFAULT 'DEPARTMENT'::character varying NOT NULL,
    total_amount numeric(12,2) DEFAULT 0 NOT NULL,
    due_date date,
    description text,
    status character varying(30) DEFAULT 'PENDING'::character varying,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT invoices_status_check CHECK (((status)::text = ANY ((ARRAY['PENDING'::character varying, 'PAID'::character varying, 'OVERDUE'::character varying, 'CANCELLED'::character varying])::text[])))
);


--
-- Name: lab_combo_package_tests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lab_combo_package_tests (
    package_id integer NOT NULL,
    test_master_id integer NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL
);


--
-- Name: lab_combo_packages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lab_combo_packages (
    id integer NOT NULL,
    name character varying(200) NOT NULL,
    description text,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    lab_provider_id integer,
    price numeric(10,2),
    badge_text character varying(100),
    is_featured boolean DEFAULT false NOT NULL,
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: lab_combo_packages_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.lab_combo_packages_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: lab_combo_packages_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.lab_combo_packages_id_seq OWNED BY public.lab_combo_packages.id;


--
-- Name: lab_consent_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lab_consent_requests (
    id integer NOT NULL,
    appointment_id integer,
    patient_id integer NOT NULL,
    doctor_id integer NOT NULL,
    lab_ids integer[],
    status character varying(30) DEFAULT 'pending'::character varying,
    selected_lab_provider_id integer,
    consent_given_at timestamp without time zone,
    discount_applied numeric(5,2),
    notes text,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    report_url text
);


--
-- Name: lab_consent_requests_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.lab_consent_requests_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: lab_consent_requests_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.lab_consent_requests_id_seq OWNED BY public.lab_consent_requests.id;


--
-- Name: lab_order_audit; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lab_order_audit (
    id integer NOT NULL,
    lab_order_id integer NOT NULL,
    from_status character varying(30),
    to_status character varying(30) NOT NULL,
    trigger_type character varying(50) DEFAULT 'status_change'::character varying,
    actor_id integer,
    actor_label character varying(200),
    actor_role character varying(50),
    notes text,
    occurred_at timestamp with time zone DEFAULT now(),
    lab_id integer,
    actor_user_id integer,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: lab_order_audit_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.lab_order_audit_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: lab_order_audit_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.lab_order_audit_id_seq OWNED BY public.lab_order_audit.id;


--
-- Name: lab_orders; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lab_orders (
    id integer NOT NULL,
    order_code character varying(30),
    appointment_id integer,
    patient_id integer NOT NULL,
    provider_id integer,
    lab_provider_id integer,
    status character varying(30) DEFAULT 'new'::character varying,
    priority character varying(20) DEFAULT 'normal'::character varying,
    notes text,
    report_url text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    doctor_id integer,
    consent_request_id integer,
    CONSTRAINT lab_orders_status_check CHECK (((status)::text = ANY ((ARRAY['new'::character varying, 'collected'::character varying, 'review'::character varying, 'completed'::character varying, 'cancelled'::character varying])::text[])))
);


--
-- Name: lab_orders_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.lab_orders_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: lab_orders_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.lab_orders_id_seq OWNED BY public.lab_orders.id;


--
-- Name: lab_ratings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lab_ratings (
    id integer NOT NULL,
    lab_provider_id integer NOT NULL,
    patient_id integer NOT NULL,
    lab_consent_request_id integer,
    rating integer NOT NULL,
    comment text,
    created_at timestamp without time zone DEFAULT now(),
    CONSTRAINT lab_ratings_rating_check CHECK (((rating >= 1) AND (rating <= 5)))
);


--
-- Name: lab_ratings_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.lab_ratings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: lab_ratings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.lab_ratings_id_seq OWNED BY public.lab_ratings.id;


--
-- Name: lab_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lab_requests (
    id integer NOT NULL,
    patient_id integer NOT NULL,
    doctor_id integer,
    appointment_id integer,
    medical_record_id integer,
    test_name character varying(255) NOT NULL,
    visit_date date,
    notes text,
    status character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    accepted_lab_id integer,
    accepted_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: lab_requests_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.lab_requests_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: lab_requests_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.lab_requests_id_seq OWNED BY public.lab_requests.id;


--
-- Name: lab_test_master; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lab_test_master (
    id integer NOT NULL,
    name character varying(200) NOT NULL,
    code character varying(50),
    category character varying(100),
    default_unit character varying(50),
    default_range_low numeric,
    default_range_high numeric,
    default_ref_text character varying(200),
    turnaround_hours integer,
    requires_prescription boolean DEFAULT false,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    cost numeric(10,2),
    type_fields jsonb
);


--
-- Name: lab_test_master_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.lab_test_master_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: lab_test_master_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.lab_test_master_id_seq OWNED BY public.lab_test_master.id;


--
-- Name: labs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.labs (
    id integer NOT NULL,
    medical_record_id integer,
    patient_id integer NOT NULL,
    doctor_id integer,
    visit_date date,
    name character varying(255) NOT NULL,
    result text,
    units character varying(50),
    normal_range character varying(100),
    status character varying(50) DEFAULT 'ordered'::character varying,
    notes text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    appointment_id integer,
    assigned_lab_provider_id integer,
    priority character varying(20) DEFAULT 'normal'::character varying,
    lab_order_id integer,
    interpretation text,
    collected_at timestamp with time zone,
    reviewed_at timestamp with time zone,
    test_master_id integer,
    cost numeric(10,2),
    type_data jsonb,
    result_value numeric,
    range_low numeric,
    range_high numeric
);


--
-- Name: labs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.labs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: labs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.labs_id_seq OWNED BY public.labs.id;


--
-- Name: medical_records; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.medical_records (
    id integer NOT NULL,
    patient_id integer NOT NULL,
    doctor_id integer,
    record_type character varying(100),
    title character varying(255) NOT NULL,
    description text,
    diagnosis text,
    prescription text,
    lab_results text,
    file_url text,
    file_name character varying(255),
    record_date date,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    visit_date date,
    medications jsonb,
    file_type character varying(50),
    is_sensitive boolean DEFAULT false,
    ai_suggested text,
    ai_symptoms text,
    ai_history text,
    ai_meds text,
    appointment_id integer,
    voice_transcript text,
    provider_id integer,
    virtual_care_id integer,
    care_context character varying(50) DEFAULT 'clinic'::character varying,
    symptom_category character varying(100)
);


--
-- Name: medical_records_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.medical_records_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: medical_records_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.medical_records_id_seq OWNED BY public.medical_records.id;


--
-- Name: message_reads; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.message_reads (
    appointment_id integer NOT NULL,
    user_id integer NOT NULL,
    last_read_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notifications (
    id integer NOT NULL,
    type character varying(80) NOT NULL,
    title text NOT NULL,
    body text,
    recipient_user_id integer,
    appointment_id integer,
    is_read boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: notifications_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.notifications_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: notifications_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.notifications_id_seq OWNED BY public.notifications.id;


--
-- Name: nurse_patient_assignments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.nurse_patient_assignments (
    assignment_id uuid DEFAULT gen_random_uuid() NOT NULL,
    nurse_id uuid NOT NULL,
    patient_id uuid NOT NULL,
    appointment_id integer,
    hospital_provider_id integer,
    department_id integer,
    assignment_type character varying(50) DEFAULT 'PRIMARY'::character varying,
    assigned_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    unassigned_at timestamp without time zone,
    is_active boolean DEFAULT true,
    notes text,
    assigned_by uuid,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT nurse_patient_assignments_type_check CHECK (((assignment_type)::text = ANY ((ARRAY['PRIMARY'::character varying, 'SECONDARY'::character varying, 'HANDOVER'::character varying, 'RELIEF'::character varying])::text[])))
);


--
-- Name: nurse_shifts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.nurse_shifts (
    shift_id uuid DEFAULT gen_random_uuid() NOT NULL,
    nurse_id uuid NOT NULL,
    hospital_provider_id integer,
    department_id integer,
    shift_type character varying(30) NOT NULL,
    shift_date date NOT NULL,
    start_time time without time zone NOT NULL,
    end_time time without time zone NOT NULL,
    actual_start_time timestamp without time zone,
    actual_end_time timestamp without time zone,
    status character varying(30) DEFAULT 'SCHEDULED'::character varying,
    break_duration_mins integer DEFAULT 30,
    overtime_minutes integer DEFAULT 0,
    notes text,
    created_by uuid,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT nurse_shifts_shift_type_check CHECK (((shift_type)::text = ANY ((ARRAY['DAY'::character varying, 'NIGHT'::character varying, 'EVENING'::character varying, 'ROTATING'::character varying, 'WEEKEND'::character varying])::text[]))),
    CONSTRAINT nurse_shifts_status_check CHECK (((status)::text = ANY ((ARRAY['SCHEDULED'::character varying, 'ACTIVE'::character varying, 'COMPLETED'::character varying, 'CANCELLED'::character varying, 'ABSENT'::character varying])::text[])))
);


--
-- Name: nurse_tasks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.nurse_tasks (
    task_id uuid DEFAULT gen_random_uuid() NOT NULL,
    nurse_id uuid NOT NULL,
    patient_id uuid,
    appointment_id integer,
    task_type character varying(50) NOT NULL,
    title character varying(255) NOT NULL,
    description text,
    priority character varying(20) DEFAULT 'MEDIUM'::character varying,
    status character varying(30) DEFAULT 'PENDING'::character varying,
    scheduled_at timestamp without time zone,
    due_at timestamp without time zone,
    started_at timestamp without time zone,
    completed_at timestamp without time zone,
    completion_notes text,
    created_by uuid,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT nurse_tasks_priority_check CHECK (((priority)::text = ANY ((ARRAY['LOW'::character varying, 'MEDIUM'::character varying, 'HIGH'::character varying, 'URGENT'::character varying])::text[]))),
    CONSTRAINT nurse_tasks_status_check CHECK (((status)::text = ANY ((ARRAY['PENDING'::character varying, 'IN_PROGRESS'::character varying, 'COMPLETED'::character varying, 'CANCELLED'::character varying, 'OVERDUE'::character varying])::text[])))
);


--
-- Name: nurses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.nurses (
    nurse_id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    registration_number character varying(50) NOT NULL,
    nursing_council_registration character varying(100),
    qualification character varying(255) NOT NULL,
    specialization character varying(100),
    experience_years integer DEFAULT 0,
    license_number character varying(100),
    license_issuing_authority character varying(255),
    license_valid_from date,
    license_valid_until date,
    license_verified boolean DEFAULT false,
    employment_type character varying(30),
    skills jsonb,
    certifications jsonb,
    languages jsonb DEFAULT '["ENGLISH", "HINDI"]'::jsonb,
    practice_areas jsonb,
    available_for_telehealth boolean DEFAULT true,
    available_for_home_visits boolean DEFAULT false,
    service_radius_km integer DEFAULT 10,
    preferred_shift character varying(20),
    max_hours_per_week integer DEFAULT 40,
    current_hours_this_week integer DEFAULT 0,
    reports_to uuid,
    is_active boolean DEFAULT true,
    availability_status character varying(30) DEFAULT 'AVAILABLE'::character varying,
    is_verified boolean DEFAULT false,
    verified_by uuid,
    verified_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    created_by uuid,
    department_id integer,
    hospital_provider_id integer,
    work_schedule jsonb,
    CONSTRAINT nurses_availability_status_check CHECK (((availability_status)::text = ANY (ARRAY[('AVAILABLE'::character varying)::text, ('ON_DUTY'::character varying)::text, ('ON_BREAK'::character varying)::text, ('OFF_DUTY'::character varying)::text, ('ON_LEAVE'::character varying)::text, ('UNAVAILABLE'::character varying)::text]))),
    CONSTRAINT nurses_employment_type_check CHECK (((employment_type)::text = ANY (ARRAY[('FULL_TIME'::character varying)::text, ('PART_TIME'::character varying)::text, ('CONTRACT'::character varying)::text, ('VISITING'::character varying)::text, ('TRAINEE'::character varying)::text, ('VOLUNTEER'::character varying)::text]))),
    CONSTRAINT nurses_preferred_shift_check CHECK (((preferred_shift)::text = ANY (ARRAY[('DAY'::character varying)::text, ('NIGHT'::character varying)::text, ('ROTATING'::character varying)::text, ('FLEXIBLE'::character varying)::text])))
);


--
-- Name: nurse_caseload; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.nurse_caseload AS
 SELECT n.nurse_id,
    n.user_id,
    n.registration_number,
    n.specialization,
    n.availability_status,
    n.employment_type,
    count(DISTINCT npa.patient_id) FILTER (WHERE (npa.is_active = true)) AS active_patients,
    count(DISTINCT nt.task_id) FILTER (WHERE ((nt.status)::text = ANY ((ARRAY['PENDING'::character varying, 'IN_PROGRESS'::character varying])::text[]))) AS pending_tasks,
    count(DISTINCT nt.task_id) FILTER (WHERE (((nt.status)::text = 'COMPLETED'::text) AND (nt.completed_at >= CURRENT_DATE))) AS tasks_completed_today,
    count(DISTINCT nt.task_id) FILTER (WHERE (((nt.status)::text = ANY ((ARRAY['PENDING'::character varying, 'OVERDUE'::character varying])::text[])) AND (nt.due_at < now()))) AS overdue_tasks,
    count(DISTINCT ns.shift_id) FILTER (WHERE (ns.shift_date = CURRENT_DATE)) AS shifts_today
   FROM (((public.nurses n
     LEFT JOIN public.nurse_patient_assignments npa ON ((n.nurse_id = npa.nurse_id)))
     LEFT JOIN public.nurse_tasks nt ON ((n.nurse_id = nt.nurse_id)))
     LEFT JOIN public.nurse_shifts ns ON ((n.nurse_id = ns.nurse_id)))
  GROUP BY n.nurse_id, n.user_id, n.registration_number, n.specialization, n.availability_status, n.employment_type;


--
-- Name: nurse_patient_communication; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.nurse_patient_communication (
    communication_id uuid DEFAULT gen_random_uuid() NOT NULL,
    nurse_id uuid NOT NULL,
    patient_id uuid NOT NULL,
    appointment_id integer,
    communication_type character varying(50) NOT NULL,
    direction character varying(10) DEFAULT 'OUTBOUND'::character varying,
    subject character varying(255),
    message text,
    response text,
    status character varying(30) DEFAULT 'SENT'::character varying,
    is_urgent boolean DEFAULT false,
    communicated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT nurse_comm_direction_check CHECK (((direction)::text = ANY ((ARRAY['INBOUND'::character varying, 'OUTBOUND'::character varying])::text[]))),
    CONSTRAINT nurse_comm_status_check CHECK (((status)::text = ANY ((ARRAY['SENT'::character varying, 'RECEIVED'::character varying, 'READ'::character varying, 'FAILED'::character varying])::text[])))
);


--
-- Name: nurse_daily_activity; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.nurse_daily_activity AS
 SELECT n.nurse_id,
    n.registration_number,
    CURRENT_DATE AS activity_date,
    count(DISTINCT nt.task_id) FILTER (WHERE ((nt.scheduled_at)::date = CURRENT_DATE)) AS tasks_scheduled_today,
    count(DISTINCT nt.task_id) FILTER (WHERE (((nt.status)::text = 'COMPLETED'::text) AND ((nt.completed_at)::date = CURRENT_DATE))) AS tasks_completed_today,
    count(DISTINCT nt.task_id) FILTER (WHERE (((nt.status)::text = ANY ((ARRAY['PENDING'::character varying, 'OVERDUE'::character varying])::text[])) AND (nt.due_at < now()))) AS overdue_tasks,
    count(DISTINCT npa.patient_id) FILTER (WHERE (npa.is_active = true)) AS active_patient_assignments,
    count(DISTINCT nc.communication_id) FILTER (WHERE ((nc.communicated_at)::date = CURRENT_DATE)) AS communications_today,
    min(ns.start_time) FILTER (WHERE (ns.shift_date = CURRENT_DATE)) AS shift_start,
    max(ns.end_time) FILTER (WHERE (ns.shift_date = CURRENT_DATE)) AS shift_end,
    (array_agg(ns.status ORDER BY ns.start_time) FILTER (WHERE (ns.shift_date = CURRENT_DATE)))[1] AS shift_status
   FROM ((((public.nurses n
     LEFT JOIN public.nurse_tasks nt ON ((n.nurse_id = nt.nurse_id)))
     LEFT JOIN public.nurse_patient_assignments npa ON ((n.nurse_id = npa.nurse_id)))
     LEFT JOIN public.nurse_patient_communication nc ON ((n.nurse_id = nc.nurse_id)))
     LEFT JOIN public.nurse_shifts ns ON ((n.nurse_id = ns.nurse_id)))
  GROUP BY n.nurse_id, n.registration_number;


--
-- Name: nurse_leave_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.nurse_leave_requests (
    leave_id uuid DEFAULT gen_random_uuid() NOT NULL,
    nurse_id uuid NOT NULL,
    leave_type character varying(50) NOT NULL,
    start_date date NOT NULL,
    end_date date NOT NULL,
    reason text,
    status character varying(30) DEFAULT 'PENDING'::character varying,
    approved_by uuid,
    approved_at timestamp without time zone,
    rejection_reason text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT nurse_leave_requests_status_check CHECK (((status)::text = ANY ((ARRAY['PENDING'::character varying, 'APPROVED'::character varying, 'REJECTED'::character varying, 'WITHDRAWN'::character varying])::text[]))),
    CONSTRAINT nurse_leave_valid_dates CHECK ((end_date >= start_date))
);


--
-- Name: nurse_notes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.nurse_notes (
    note_id uuid DEFAULT gen_random_uuid() NOT NULL,
    nurse_id uuid NOT NULL,
    patient_id uuid NOT NULL,
    appointment_id integer,
    note_type character varying(50) DEFAULT 'GENERAL'::character varying,
    title character varying(255),
    content text NOT NULL,
    is_confidential boolean DEFAULT false,
    is_flagged boolean DEFAULT false,
    flag_reason text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT nurse_notes_type_check CHECK (((note_type)::text = ANY ((ARRAY['GENERAL'::character varying, 'ASSESSMENT'::character varying, 'HANDOVER'::character varying, 'MEDICATION'::character varying, 'VITALS'::character varying, 'INCIDENT'::character varying, 'DISCHARGE'::character varying])::text[])))
);


--
-- Name: nurse_performance; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.nurse_performance (
    performance_id uuid DEFAULT gen_random_uuid() NOT NULL,
    nurse_id uuid NOT NULL,
    evaluation_period_start date NOT NULL,
    evaluation_period_end date NOT NULL,
    overall_rating numeric(3,1),
    patient_care_rating numeric(3,1),
    communication_rating numeric(3,1),
    punctuality_rating numeric(3,1),
    teamwork_rating numeric(3,1),
    technical_skills_rating numeric(3,1),
    attendance_score numeric(5,2),
    tasks_completed integer DEFAULT 0,
    tasks_on_time integer DEFAULT 0,
    patient_satisfaction_score numeric(4,2),
    strengths text,
    areas_for_improvement text,
    goals text,
    comments text,
    evaluated_by uuid,
    evaluated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT nurse_performance_overall_range CHECK (((overall_rating >= (0)::numeric) AND (overall_rating <= (5)::numeric))),
    CONSTRAINT nurse_performance_valid_period CHECK ((evaluation_period_end >= evaluation_period_start))
);


--
-- Name: nurse_skills; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.nurse_skills (
    skill_id uuid DEFAULT gen_random_uuid() NOT NULL,
    nurse_id uuid NOT NULL,
    skill_name character varying(100) NOT NULL,
    skill_category character varying(50),
    proficiency_level character varying(20) DEFAULT 'BASIC'::character varying,
    years_of_experience integer DEFAULT 0,
    last_practiced date,
    is_certified boolean DEFAULT false,
    certification_body character varying(255),
    certificate_number character varying(100),
    valid_from date,
    valid_until date,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT nurse_skills_proficiency_check CHECK (((proficiency_level)::text = ANY ((ARRAY['BASIC'::character varying, 'INTERMEDIATE'::character varying, 'ADVANCED'::character varying, 'EXPERT'::character varying])::text[])))
);


--
-- Name: nurse_training; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.nurse_training (
    training_id uuid DEFAULT gen_random_uuid() NOT NULL,
    nurse_id uuid NOT NULL,
    training_name character varying(255) NOT NULL,
    training_type character varying(50),
    provider character varying(255),
    description text,
    start_date date,
    end_date date,
    completion_date date,
    status character varying(30) DEFAULT 'SCHEDULED'::character varying,
    score numeric(5,2),
    pass_score numeric(5,2),
    certificate_url text,
    created_by uuid,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT nurse_training_status_check CHECK (((status)::text = ANY ((ARRAY['SCHEDULED'::character varying, 'IN_PROGRESS'::character varying, 'COMPLETED'::character varying, 'FAILED'::character varying, 'CANCELLED'::character varying])::text[])))
);


--
-- Name: patient_admissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.patient_admissions (
    id integer NOT NULL,
    admission_number character varying(30) NOT NULL,
    patient_id uuid NOT NULL,
    bed_id integer NOT NULL,
    department_id integer NOT NULL,
    hospital_provider_id integer,
    admitting_provider_id integer,
    appointment_id integer,
    criticality character varying(20) DEFAULT 'MEDIUM'::character varying NOT NULL,
    status character varying(20) DEFAULT 'ADMITTED'::character varying NOT NULL,
    admitted_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    discharged_at timestamp without time zone,
    discharged_by_provider_id integer,
    discharge_diagnosis text,
    discharge_notes text,
    discharge_medications jsonb,
    discharge_instructions text,
    follow_up_date date,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: patient_admissions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.patient_admissions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: patient_admissions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.patient_admissions_id_seq OWNED BY public.patient_admissions.id;


--
-- Name: patients; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.patients (
    patient_id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user_id uuid,
    abha_number character varying(14),
    first_name character varying(100),
    last_name character varying(100),
    date_of_birth date,
    gender character varying(10),
    blood_group character varying(5),
    phone_number character varying(15),
    email character varying(255),
    baseline_height_cm numeric(5,2),
    baseline_weight_kg numeric(5,2),
    chronic_conditions jsonb,
    permanent_medications jsonb,
    known_allergies jsonb,
    emergency_contact jsonb,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    driving_licence character varying(20),
    aadhar_number character varying(12),
    abdm_id character varying(32),
    is_walkin boolean DEFAULT false
);


--
-- Name: prescriptions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.prescriptions (
    id integer NOT NULL,
    medical_record_id integer,
    patient_id integer NOT NULL,
    doctor_id integer,
    visit_date date,
    prescription_text text,
    ai_suggested text,
    ai_symptoms text,
    ai_history text,
    ai_meds text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    appointment_id integer,
    source character varying(50) DEFAULT 'doctor'::character varying,
    original_filename text
);


--
-- Name: prescriptions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.prescriptions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: prescriptions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.prescriptions_id_seq OWNED BY public.prescriptions.id;


--
-- Name: providers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.providers (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    type character varying(50) NOT NULL,
    email character varying(255),
    phone character varying(20),
    address text,
    city character varying(100),
    state character varying(50),
    zip_code character varying(20),
    latitude numeric(10,8),
    longitude numeric(11,8),
    specialization text,
    services text,
    rating numeric(3,2) DEFAULT 0,
    is_verified boolean DEFAULT false,
    operating_hours jsonb,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    is_active boolean DEFAULT true,
    license_number character varying(100),
    experience_years integer,
    consultation_fee numeric(10,2),
    subscription_tier character varying(50),
    bio text,
    registration_number character varying(100),
    hospital_id integer,
    department_id integer,
    work_schedule jsonb,
    online_status boolean DEFAULT false,
    last_seen_at timestamp without time zone,
    discount_percent numeric(5,2) DEFAULT 0,
    is_lab_verified boolean DEFAULT false
);


--
-- Name: providers_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.providers_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: providers_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.providers_id_seq OWNED BY public.providers.id;


--
-- Name: referrals; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.referrals (
    id integer NOT NULL,
    from_provider_id integer,
    to_provider_id integer,
    to_virtual_care_id integer,
    patient_id integer,
    appointment_id integer,
    referral_reason text,
    clinical_notes text,
    priority character varying(20) DEFAULT 'routine'::character varying,
    status character varying(30) DEFAULT 'pending'::character varying,
    referred_at timestamp without time zone DEFAULT now(),
    responded_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: referrals_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.referrals_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: referrals_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.referrals_id_seq OWNED BY public.referrals.id;


--
-- Name: subscriptions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.subscriptions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: subscriptions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.subscriptions_id_seq OWNED BY public.subscriptions.id;


--
-- Name: transactions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.transactions (
    id integer NOT NULL,
    user_id integer NOT NULL,
    subscription_id integer,
    amount numeric(10,2) NOT NULL,
    currency character varying(3) DEFAULT 'USD'::character varying,
    status character varying(50) DEFAULT 'pending'::character varying,
    transaction_type character varying(50),
    payment_method character varying(50),
    transaction_reference character varying(255),
    description text,
    metadata jsonb,
    processed_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: transactions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.transactions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: transactions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.transactions_id_seq OWNED BY public.transactions.id;


--
-- Name: upcoming_appointments; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.upcoming_appointments AS
 SELECT a.id,
    a.appointment_date,
    a.duration,
    a.status,
    a.reason,
    u.id AS patient_id,
    u.first_name AS patient_first_name,
    u.last_name AS patient_last_name,
    u.email AS patient_email,
    p.id AS provider_id,
    p.name AS provider_name,
    p.type AS provider_type
   FROM ((public.appointments a
     JOIN public.users u ON ((a.patient_id = u.id)))
     JOIN public.providers p ON ((a.doctor_id = p.id)))
  WHERE ((a.appointment_date > CURRENT_TIMESTAMP) AND ((a.status)::text = 'scheduled'::text))
  ORDER BY a.appointment_date;


--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- Name: video_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.video_sessions (
    id integer NOT NULL,
    appointment_id integer NOT NULL,
    room_id uuid DEFAULT gen_random_uuid() NOT NULL,
    status character varying(20) DEFAULT 'waiting'::character varying NOT NULL,
    patient_joined boolean DEFAULT false NOT NULL,
    doctor_joined boolean DEFAULT false NOT NULL,
    started_at timestamp without time zone,
    ended_at timestamp without time zone,
    duration_mins integer,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: video_sessions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.video_sessions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: video_sessions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.video_sessions_id_seq OWNED BY public.video_sessions.id;


--
-- Name: virtual_care_centers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.virtual_care_centers (
    id integer NOT NULL,
    template_id integer,
    virtual_home_id integer,
    name character varying(200) NOT NULL,
    description text,
    admin_id integer,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: virtual_care_centers_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.virtual_care_centers_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: virtual_care_centers_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.virtual_care_centers_id_seq OWNED BY public.virtual_care_centers.id;


--
-- Name: virtual_care_enrollments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.virtual_care_enrollments (
    id integer NOT NULL,
    virtual_care_id integer,
    patient_id integer,
    enrolled_at timestamp without time zone DEFAULT now(),
    enrolled_by integer,
    status character varying(30) DEFAULT 'active'::character varying,
    notes text
);


--
-- Name: virtual_care_enrollments_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.virtual_care_enrollments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: virtual_care_enrollments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.virtual_care_enrollments_id_seq OWNED BY public.virtual_care_enrollments.id;


--
-- Name: virtual_care_members; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.virtual_care_members (
    id integer NOT NULL,
    virtual_care_id integer,
    provider_id integer,
    member_role character varying(50) DEFAULT 'member'::character varying,
    is_active boolean DEFAULT true,
    joined_at timestamp without time zone DEFAULT now()
);


--
-- Name: virtual_care_members_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.virtual_care_members_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: virtual_care_members_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.virtual_care_members_id_seq OWNED BY public.virtual_care_members.id;


--
-- Name: virtual_care_templates; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.virtual_care_templates (
    id integer NOT NULL,
    name character varying(200) NOT NULL,
    description text,
    care_type character varying(100) NOT NULL,
    color character varying(20) DEFAULT '#00796B'::character varying,
    icon character varying(50) DEFAULT 'LocalHospital'::character varying,
    created_by integer,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: virtual_care_templates_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.virtual_care_templates_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: virtual_care_templates_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.virtual_care_templates_id_seq OWNED BY public.virtual_care_templates.id;


--
-- Name: virtual_homes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.virtual_homes (
    id integer NOT NULL,
    name character varying(200) NOT NULL,
    description text,
    admin_id integer,
    address text,
    city character varying(100),
    state character varying(100),
    country character varying(100) DEFAULT 'India'::character varying,
    phone character varying(20),
    email character varying(150),
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: virtual_homes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.virtual_homes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: virtual_homes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.virtual_homes_id_seq OWNED BY public.virtual_homes.id;


--
-- Name: vitals; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.vitals (
    id integer NOT NULL,
    medical_record_id integer,
    patient_id integer NOT NULL,
    doctor_id integer,
    visit_date date,
    bp character varying(50),
    hr character varying(50),
    spo2 character varying(50),
    temp character varying(50),
    weight character varying(50),
    height character varying(50),
    notes text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    appointment_id integer
);


--
-- Name: vitals_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.vitals_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: vitals_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.vitals_id_seq OWNED BY public.vitals.id;


--
-- Name: analytics_events id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analytics_events ALTER COLUMN id SET DEFAULT nextval('public.analytics_events_id_seq'::regclass);


--
-- Name: appointment_messages id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointment_messages ALTER COLUMN id SET DEFAULT nextval('public.appointment_messages_id_seq'::regclass);


--
-- Name: appointments id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointments ALTER COLUMN id SET DEFAULT nextval('public.appointments_id_seq'::regclass);


--
-- Name: care_plan_enrollments id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.care_plan_enrollments ALTER COLUMN id SET DEFAULT nextval('public.care_plan_enrollments_id_seq'::regclass);


--
-- Name: care_plan_providers id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.care_plan_providers ALTER COLUMN id SET DEFAULT nextval('public.care_plan_providers_id_seq'::regclass);


--
-- Name: care_plans id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.care_plans ALTER COLUMN id SET DEFAULT nextval('public.care_plans_id_seq'::regclass);


--
-- Name: consents id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.consents ALTER COLUMN id SET DEFAULT nextval('public.consents_id_seq'::regclass);


--
-- Name: demo_requests id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.demo_requests ALTER COLUMN id SET DEFAULT nextval('public.demo_requests_id_seq'::regclass);


--
-- Name: department_beds id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_beds ALTER COLUMN id SET DEFAULT nextval('public.department_beds_id_seq'::regclass);


--
-- Name: department_billing_items id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_billing_items ALTER COLUMN id SET DEFAULT nextval('public.department_billing_items_id_seq'::regclass);


--
-- Name: department_revenue id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_revenue ALTER COLUMN id SET DEFAULT nextval('public.department_revenue_id_seq'::regclass);


--
-- Name: department_role_policy_assignments id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_role_policy_assignments ALTER COLUMN id SET DEFAULT nextval('public.department_role_policy_assignments_id_seq'::regclass);


--
-- Name: department_subscription_plans id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_subscription_plans ALTER COLUMN id SET DEFAULT nextval('public.department_subscription_plans_id_seq'::regclass);


--
-- Name: department_subscriptions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_subscriptions ALTER COLUMN id SET DEFAULT nextval('public.department_subscriptions_id_seq'::regclass);


--
-- Name: department_users id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_users ALTER COLUMN id SET DEFAULT nextval('public.department_users_id_seq'::regclass);


--
-- Name: departments id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.departments ALTER COLUMN id SET DEFAULT nextval('public.departments_id_seq'::regclass);


--
-- Name: doctors id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctors ALTER COLUMN id SET DEFAULT nextval('public.doctors_id_seq'::regclass);


--
-- Name: home_registrations id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.home_registrations ALTER COLUMN id SET DEFAULT nextval('public.home_registrations_id_seq'::regclass);


--
-- Name: lab_combo_packages id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_combo_packages ALTER COLUMN id SET DEFAULT nextval('public.lab_combo_packages_id_seq'::regclass);


--
-- Name: lab_consent_requests id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_consent_requests ALTER COLUMN id SET DEFAULT nextval('public.lab_consent_requests_id_seq'::regclass);


--
-- Name: lab_order_audit id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_order_audit ALTER COLUMN id SET DEFAULT nextval('public.lab_order_audit_id_seq'::regclass);


--
-- Name: lab_orders id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_orders ALTER COLUMN id SET DEFAULT nextval('public.lab_orders_id_seq'::regclass);


--
-- Name: lab_ratings id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_ratings ALTER COLUMN id SET DEFAULT nextval('public.lab_ratings_id_seq'::regclass);


--
-- Name: lab_requests id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_requests ALTER COLUMN id SET DEFAULT nextval('public.lab_requests_id_seq'::regclass);


--
-- Name: lab_test_master id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_test_master ALTER COLUMN id SET DEFAULT nextval('public.lab_test_master_id_seq'::regclass);


--
-- Name: labs id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.labs ALTER COLUMN id SET DEFAULT nextval('public.labs_id_seq'::regclass);


--
-- Name: medical_records id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_records ALTER COLUMN id SET DEFAULT nextval('public.medical_records_id_seq'::regclass);


--
-- Name: notifications id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications ALTER COLUMN id SET DEFAULT nextval('public.notifications_id_seq'::regclass);


--
-- Name: patient_admissions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patient_admissions ALTER COLUMN id SET DEFAULT nextval('public.patient_admissions_id_seq'::regclass);


--
-- Name: prescriptions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.prescriptions ALTER COLUMN id SET DEFAULT nextval('public.prescriptions_id_seq'::regclass);


--
-- Name: providers id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.providers ALTER COLUMN id SET DEFAULT nextval('public.providers_id_seq'::regclass);


--
-- Name: referrals id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.referrals ALTER COLUMN id SET DEFAULT nextval('public.referrals_id_seq'::regclass);


--
-- Name: subscriptions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions ALTER COLUMN id SET DEFAULT nextval('public.subscriptions_id_seq'::regclass);


--
-- Name: transactions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.transactions ALTER COLUMN id SET DEFAULT nextval('public.transactions_id_seq'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Name: video_sessions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.video_sessions ALTER COLUMN id SET DEFAULT nextval('public.video_sessions_id_seq'::regclass);


--
-- Name: virtual_care_centers id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.virtual_care_centers ALTER COLUMN id SET DEFAULT nextval('public.virtual_care_centers_id_seq'::regclass);


--
-- Name: virtual_care_enrollments id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.virtual_care_enrollments ALTER COLUMN id SET DEFAULT nextval('public.virtual_care_enrollments_id_seq'::regclass);


--
-- Name: virtual_care_members id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.virtual_care_members ALTER COLUMN id SET DEFAULT nextval('public.virtual_care_members_id_seq'::regclass);


--
-- Name: virtual_care_templates id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.virtual_care_templates ALTER COLUMN id SET DEFAULT nextval('public.virtual_care_templates_id_seq'::regclass);


--
-- Name: virtual_homes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.virtual_homes ALTER COLUMN id SET DEFAULT nextval('public.virtual_homes_id_seq'::regclass);


--
-- Name: vitals id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vitals ALTER COLUMN id SET DEFAULT nextval('public.vitals_id_seq'::regclass);


--
-- Name: analytics_events analytics_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analytics_events
    ADD CONSTRAINT analytics_events_pkey PRIMARY KEY (id);


--
-- Name: appointment_messages appointment_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointment_messages
    ADD CONSTRAINT appointment_messages_pkey PRIMARY KEY (id);


--
-- Name: appointments appointments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_pkey PRIMARY KEY (id);


--
-- Name: care_plan_enrollments care_plan_enrollments_care_plan_id_patient_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.care_plan_enrollments
    ADD CONSTRAINT care_plan_enrollments_care_plan_id_patient_id_key UNIQUE (care_plan_id, patient_id);


--
-- Name: care_plan_enrollments care_plan_enrollments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.care_plan_enrollments
    ADD CONSTRAINT care_plan_enrollments_pkey PRIMARY KEY (id);


--
-- Name: care_plan_providers care_plan_providers_care_plan_id_provider_ref_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.care_plan_providers
    ADD CONSTRAINT care_plan_providers_care_plan_id_provider_ref_id_key UNIQUE (care_plan_id, provider_ref_id);


--
-- Name: care_plan_providers care_plan_providers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.care_plan_providers
    ADD CONSTRAINT care_plan_providers_pkey PRIMARY KEY (id);


--
-- Name: care_plans care_plans_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.care_plans
    ADD CONSTRAINT care_plans_pkey PRIMARY KEY (id);


--
-- Name: consents consents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.consents
    ADD CONSTRAINT consents_pkey PRIMARY KEY (id);


--
-- Name: demo_requests demo_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.demo_requests
    ADD CONSTRAINT demo_requests_pkey PRIMARY KEY (id);


--
-- Name: department_beds department_beds_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_beds
    ADD CONSTRAINT department_beds_pkey PRIMARY KEY (id);


--
-- Name: department_billing_items department_billing_items_invoice_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_billing_items
    ADD CONSTRAINT department_billing_items_invoice_number_key UNIQUE (invoice_number);


--
-- Name: department_billing_items department_billing_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_billing_items
    ADD CONSTRAINT department_billing_items_pkey PRIMARY KEY (id);


--
-- Name: department_revenue department_revenue_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_revenue
    ADD CONSTRAINT department_revenue_pkey PRIMARY KEY (id);


--
-- Name: department_role_policies department_role_policies_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_role_policies
    ADD CONSTRAINT department_role_policies_pkey PRIMARY KEY (role_name);


--
-- Name: department_role_policy_assignments department_role_policy_assign_hospital_provider_id_departme_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_role_policy_assignments
    ADD CONSTRAINT department_role_policy_assign_hospital_provider_id_departme_key UNIQUE (hospital_provider_id, department_id, role);


--
-- Name: department_role_policy_assignments department_role_policy_assignments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_role_policy_assignments
    ADD CONSTRAINT department_role_policy_assignments_pkey PRIMARY KEY (id);


--
-- Name: department_subscription_plans department_subscription_plans_department_id_plan_tier_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_subscription_plans
    ADD CONSTRAINT department_subscription_plans_department_id_plan_tier_key UNIQUE (department_id, plan_tier);


--
-- Name: department_subscription_plans department_subscription_plans_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_subscription_plans
    ADD CONSTRAINT department_subscription_plans_pkey PRIMARY KEY (id);


--
-- Name: department_subscriptions department_subscriptions_department_id_plan_id_start_date_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_subscriptions
    ADD CONSTRAINT department_subscriptions_department_id_plan_id_start_date_key UNIQUE (department_id, plan_id, start_date);


--
-- Name: department_subscriptions department_subscriptions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_subscriptions
    ADD CONSTRAINT department_subscriptions_pkey PRIMARY KEY (id);


--
-- Name: department_users department_users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_users
    ADD CONSTRAINT department_users_pkey PRIMARY KEY (id);


--
-- Name: departments departments_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.departments
    ADD CONSTRAINT departments_name_key UNIQUE (name);


--
-- Name: departments departments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.departments
    ADD CONSTRAINT departments_pkey PRIMARY KEY (id);


--
-- Name: doctors doctors_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctors
    ADD CONSTRAINT doctors_pkey PRIMARY KEY (id);


--
-- Name: fhir_resources fhir_resources_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fhir_resources
    ADD CONSTRAINT fhir_resources_pkey PRIMARY KEY (resource_type, resource_id);


--
-- Name: home_registrations home_registrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.home_registrations
    ADD CONSTRAINT home_registrations_pkey PRIMARY KEY (id);


--
-- Name: home_registrations home_registrations_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.home_registrations
    ADD CONSTRAINT home_registrations_user_id_key UNIQUE (user_id);


--
-- Name: hospital_departments hospital_departments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hospital_departments
    ADD CONSTRAINT hospital_departments_pkey PRIMARY KEY (hospital_provider_id, department_id);


--
-- Name: invoices invoices_invoice_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_invoice_number_key UNIQUE (invoice_number);


--
-- Name: invoices invoices_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_pkey PRIMARY KEY (invoice_id);


--
-- Name: lab_combo_package_tests lab_combo_package_tests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_combo_package_tests
    ADD CONSTRAINT lab_combo_package_tests_pkey PRIMARY KEY (package_id, test_master_id);


--
-- Name: lab_combo_packages lab_combo_packages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_combo_packages
    ADD CONSTRAINT lab_combo_packages_pkey PRIMARY KEY (id);


--
-- Name: lab_consent_requests lab_consent_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_consent_requests
    ADD CONSTRAINT lab_consent_requests_pkey PRIMARY KEY (id);


--
-- Name: lab_order_audit lab_order_audit_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_order_audit
    ADD CONSTRAINT lab_order_audit_pkey PRIMARY KEY (id);


--
-- Name: lab_orders lab_orders_order_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_orders
    ADD CONSTRAINT lab_orders_order_code_key UNIQUE (order_code);


--
-- Name: lab_orders lab_orders_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_orders
    ADD CONSTRAINT lab_orders_pkey PRIMARY KEY (id);


--
-- Name: lab_ratings lab_ratings_patient_id_lab_consent_request_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_ratings
    ADD CONSTRAINT lab_ratings_patient_id_lab_consent_request_id_key UNIQUE (patient_id, lab_consent_request_id);


--
-- Name: lab_ratings lab_ratings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_ratings
    ADD CONSTRAINT lab_ratings_pkey PRIMARY KEY (id);


--
-- Name: lab_requests lab_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_requests
    ADD CONSTRAINT lab_requests_pkey PRIMARY KEY (id);


--
-- Name: lab_test_master lab_test_master_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_test_master
    ADD CONSTRAINT lab_test_master_code_key UNIQUE (code);


--
-- Name: lab_test_master lab_test_master_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_test_master
    ADD CONSTRAINT lab_test_master_pkey PRIMARY KEY (id);


--
-- Name: labs labs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.labs
    ADD CONSTRAINT labs_pkey PRIMARY KEY (id);


--
-- Name: medical_records medical_records_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_records
    ADD CONSTRAINT medical_records_pkey PRIMARY KEY (id);


--
-- Name: message_reads message_reads_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.message_reads
    ADD CONSTRAINT message_reads_pkey PRIMARY KEY (appointment_id, user_id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: nurse_leave_requests nurse_leave_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_leave_requests
    ADD CONSTRAINT nurse_leave_requests_pkey PRIMARY KEY (leave_id);


--
-- Name: nurse_notes nurse_notes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_notes
    ADD CONSTRAINT nurse_notes_pkey PRIMARY KEY (note_id);


--
-- Name: nurse_patient_assignments nurse_patient_assignments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_patient_assignments
    ADD CONSTRAINT nurse_patient_assignments_pkey PRIMARY KEY (assignment_id);


--
-- Name: nurse_patient_communication nurse_patient_communication_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_patient_communication
    ADD CONSTRAINT nurse_patient_communication_pkey PRIMARY KEY (communication_id);


--
-- Name: nurse_performance nurse_performance_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_performance
    ADD CONSTRAINT nurse_performance_pkey PRIMARY KEY (performance_id);


--
-- Name: nurse_shifts nurse_shifts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_shifts
    ADD CONSTRAINT nurse_shifts_pkey PRIMARY KEY (shift_id);


--
-- Name: nurse_skills nurse_skills_nurse_id_skill_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_skills
    ADD CONSTRAINT nurse_skills_nurse_id_skill_name_key UNIQUE (nurse_id, skill_name);


--
-- Name: nurse_skills nurse_skills_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_skills
    ADD CONSTRAINT nurse_skills_pkey PRIMARY KEY (skill_id);


--
-- Name: nurse_tasks nurse_tasks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_tasks
    ADD CONSTRAINT nurse_tasks_pkey PRIMARY KEY (task_id);


--
-- Name: nurse_training nurse_training_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_training
    ADD CONSTRAINT nurse_training_pkey PRIMARY KEY (training_id);


--
-- Name: nurses nurses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurses
    ADD CONSTRAINT nurses_pkey PRIMARY KEY (nurse_id);


--
-- Name: nurses nurses_registration_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurses
    ADD CONSTRAINT nurses_registration_number_key UNIQUE (registration_number);


--
-- Name: nurses nurses_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurses
    ADD CONSTRAINT nurses_user_id_key UNIQUE (user_id);


--
-- Name: patient_admissions patient_admissions_admission_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patient_admissions
    ADD CONSTRAINT patient_admissions_admission_number_key UNIQUE (admission_number);


--
-- Name: patient_admissions patient_admissions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patient_admissions
    ADD CONSTRAINT patient_admissions_pkey PRIMARY KEY (id);


--
-- Name: patients patients_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patients
    ADD CONSTRAINT patients_pkey PRIMARY KEY (patient_id);


--
-- Name: prescriptions prescriptions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.prescriptions
    ADD CONSTRAINT prescriptions_pkey PRIMARY KEY (id);


--
-- Name: providers providers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.providers
    ADD CONSTRAINT providers_pkey PRIMARY KEY (id);


--
-- Name: referrals referrals_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.referrals
    ADD CONSTRAINT referrals_pkey PRIMARY KEY (id);


--
-- Name: subscriptions subscriptions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT subscriptions_pkey PRIMARY KEY (id);


--
-- Name: transactions transactions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.transactions
    ADD CONSTRAINT transactions_pkey PRIMARY KEY (id);


--
-- Name: department_beds uq_dept_bed; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_beds
    ADD CONSTRAINT uq_dept_bed UNIQUE (department_id, hospital_provider_id, bed_number);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: users users_user_id_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_user_id_unique UNIQUE (user_id);


--
-- Name: video_sessions video_sessions_appointment_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.video_sessions
    ADD CONSTRAINT video_sessions_appointment_id_key UNIQUE (appointment_id);


--
-- Name: video_sessions video_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.video_sessions
    ADD CONSTRAINT video_sessions_pkey PRIMARY KEY (id);


--
-- Name: video_sessions video_sessions_room_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.video_sessions
    ADD CONSTRAINT video_sessions_room_id_key UNIQUE (room_id);


--
-- Name: virtual_care_centers virtual_care_centers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.virtual_care_centers
    ADD CONSTRAINT virtual_care_centers_pkey PRIMARY KEY (id);


--
-- Name: virtual_care_enrollments virtual_care_enrollments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.virtual_care_enrollments
    ADD CONSTRAINT virtual_care_enrollments_pkey PRIMARY KEY (id);


--
-- Name: virtual_care_enrollments virtual_care_enrollments_virtual_care_id_patient_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.virtual_care_enrollments
    ADD CONSTRAINT virtual_care_enrollments_virtual_care_id_patient_id_key UNIQUE (virtual_care_id, patient_id);


--
-- Name: virtual_care_members virtual_care_members_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.virtual_care_members
    ADD CONSTRAINT virtual_care_members_pkey PRIMARY KEY (id);


--
-- Name: virtual_care_templates virtual_care_templates_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.virtual_care_templates
    ADD CONSTRAINT virtual_care_templates_name_key UNIQUE (name);


--
-- Name: virtual_care_templates virtual_care_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.virtual_care_templates
    ADD CONSTRAINT virtual_care_templates_pkey PRIMARY KEY (id);


--
-- Name: virtual_homes virtual_homes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.virtual_homes
    ADD CONSTRAINT virtual_homes_pkey PRIMARY KEY (id);


--
-- Name: vitals vitals_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vitals
    ADD CONSTRAINT vitals_pkey PRIMARY KEY (id);


--
-- Name: idx_admissions_bed; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admissions_bed ON public.patient_admissions USING btree (bed_id);


--
-- Name: idx_admissions_dept; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admissions_dept ON public.patient_admissions USING btree (department_id);


--
-- Name: idx_admissions_patient; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admissions_patient ON public.patient_admissions USING btree (patient_id);


--
-- Name: idx_admissions_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_admissions_status ON public.patient_admissions USING btree (status);


--
-- Name: idx_analytics_event_source; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_analytics_event_source ON public.analytics_events USING btree (event_source);


--
-- Name: idx_analytics_event_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_analytics_event_type ON public.analytics_events USING btree (event_type);


--
-- Name: idx_analytics_events_session; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_analytics_events_session ON public.analytics_events USING btree (session_id);


--
-- Name: idx_analytics_events_timestamp; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_analytics_events_timestamp ON public.analytics_events USING btree ("timestamp");


--
-- Name: idx_analytics_events_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_analytics_events_type ON public.analytics_events USING btree (event_type);


--
-- Name: idx_analytics_events_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_analytics_events_user ON public.analytics_events USING btree (user_id);


--
-- Name: idx_analytics_timestamp; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_analytics_timestamp ON public.analytics_events USING btree ("timestamp");


--
-- Name: idx_analytics_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_analytics_user_id ON public.analytics_events USING btree (user_id);


--
-- Name: idx_appointments_appointment_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_appointments_appointment_id ON public.appointments USING btree (appointment_id) WHERE (appointment_id IS NOT NULL);


--
-- Name: idx_appointments_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_appointments_date ON public.appointments USING btree (appointment_date);


--
-- Name: idx_appointments_doctor; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_appointments_doctor ON public.appointments USING btree (doctor_id);


--
-- Name: idx_appointments_doctor_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_appointments_doctor_id ON public.appointments USING btree (doctor_id);


--
-- Name: idx_appointments_patient; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_appointments_patient ON public.appointments USING btree (patient_id);


--
-- Name: idx_appointments_provider; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_appointments_provider ON public.appointments USING btree (doctor_id);


--
-- Name: idx_appointments_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_appointments_status ON public.appointments USING btree (status);


--
-- Name: idx_appt_department_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_appt_department_id ON public.appointments USING btree (department_id);


--
-- Name: idx_appt_doctor_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_appt_doctor_id ON public.appointments USING btree (doctor_id);


--
-- Name: idx_appt_hospital_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_appt_hospital_id ON public.appointments USING btree (hospital_id);


--
-- Name: idx_appt_messages_appt; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_appt_messages_appt ON public.appointment_messages USING btree (appointment_id);


--
-- Name: idx_appt_patient_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_appt_patient_id ON public.appointments USING btree (patient_id);


--
-- Name: idx_care_plans_care_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_care_plans_care_type ON public.care_plans USING btree (care_type);


--
-- Name: idx_care_plans_published; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_care_plans_published ON public.care_plans USING btree (is_published);


--
-- Name: idx_care_plans_tier; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_care_plans_tier ON public.care_plans USING btree (tier);


--
-- Name: idx_consents_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_consents_active ON public.consents USING btree (is_active);


--
-- Name: idx_consents_doctor; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_consents_doctor ON public.consents USING btree (doctor_id);


--
-- Name: idx_consents_expires; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_consents_expires ON public.consents USING btree (expires_at);


--
-- Name: idx_consents_expires_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_consents_expires_at ON public.consents USING btree (expires_at);


--
-- Name: idx_consents_hospital; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_consents_hospital ON public.consents USING btree (hospital_provider_id);


--
-- Name: idx_consents_patient; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_consents_patient ON public.consents USING btree (patient_id);


--
-- Name: idx_consents_provider; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_consents_provider ON public.consents USING btree (doctor_id);


--
-- Name: idx_consents_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_consents_status ON public.consents USING btree (status);


--
-- Name: idx_cpe_patient; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_cpe_patient ON public.care_plan_enrollments USING btree (patient_id);


--
-- Name: idx_cpe_plan; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_cpe_plan ON public.care_plan_enrollments USING btree (care_plan_id);


--
-- Name: idx_cpe_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_cpe_status ON public.care_plan_enrollments USING btree (status);


--
-- Name: idx_cpp_plan; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_cpp_plan ON public.care_plan_providers USING btree (care_plan_id);


--
-- Name: idx_cpp_provider; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_cpp_provider ON public.care_plan_providers USING btree (provider_ref_id);


--
-- Name: idx_dbi_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_dbi_date ON public.department_billing_items USING btree (transaction_date);


--
-- Name: idx_dbi_department; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_dbi_department ON public.department_billing_items USING btree (department_id);


--
-- Name: idx_dbi_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_dbi_status ON public.department_billing_items USING btree (payment_status);


--
-- Name: idx_demo_requests_email; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_demo_requests_email ON public.demo_requests USING btree (email);


--
-- Name: idx_demo_requests_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_demo_requests_status ON public.demo_requests USING btree (status);


--
-- Name: idx_department_users_department_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_department_users_department_id ON public.department_users USING btree (department_id);


--
-- Name: idx_department_users_dept; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_department_users_dept ON public.department_users USING btree (department_id);


--
-- Name: idx_department_users_email; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_department_users_email ON public.department_users USING btree (email);


--
-- Name: idx_department_users_hospital; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_department_users_hospital ON public.department_users USING btree (hospital_provider_id);


--
-- Name: idx_department_users_hospital_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_department_users_hospital_id ON public.department_users USING btree (hospital_provider_id);


--
-- Name: idx_department_users_role; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_department_users_role ON public.department_users USING btree (role);


--
-- Name: idx_departments_name; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_departments_name ON public.departments USING btree (name);


--
-- Name: idx_dept_beds_dept; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_dept_beds_dept ON public.department_beds USING btree (department_id);


--
-- Name: idx_dept_beds_hospital; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_dept_beds_hospital ON public.department_beds USING btree (hospital_provider_id);


--
-- Name: idx_dept_beds_hospital_dept; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_dept_beds_hospital_dept ON public.department_beds USING btree (hospital_provider_id, department_id) WHERE (is_active = true);


--
-- Name: idx_doctors_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_doctors_active ON public.doctors USING btree (is_active);


--
-- Name: idx_doctors_city; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_doctors_city ON public.doctors USING btree (city);


--
-- Name: idx_doctors_department_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_doctors_department_id ON public.doctors USING btree (department_id);


--
-- Name: idx_doctors_hospital_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_doctors_hospital_id ON public.doctors USING btree (hospital_id);


--
-- Name: idx_doctors_specialization; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_doctors_specialization ON public.doctors USING btree (specialization);


--
-- Name: idx_dr_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_dr_date ON public.department_revenue USING btree (revenue_date);


--
-- Name: idx_dr_department; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_dr_department ON public.department_revenue USING btree (department_id);


--
-- Name: idx_dr_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_dr_type ON public.department_revenue USING btree (revenue_type);


--
-- Name: idx_drpa_hospital_dept; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_drpa_hospital_dept ON public.department_role_policy_assignments USING btree (hospital_provider_id, department_id);


--
-- Name: idx_ds_dates; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_ds_dates ON public.department_subscriptions USING btree (start_date, end_date);


--
-- Name: idx_ds_department; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_ds_department ON public.department_subscriptions USING btree (department_id);


--
-- Name: idx_ds_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_ds_status ON public.department_subscriptions USING btree (subscription_status);


--
-- Name: idx_dsp_dept; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_dsp_dept ON public.department_subscription_plans USING btree (department_id);


--
-- Name: idx_dsp_tier; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_dsp_tier ON public.department_subscription_plans USING btree (plan_tier);


--
-- Name: idx_fhir_resources_last_changed; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_fhir_resources_last_changed ON public.fhir_resources USING btree (last_changed);


--
-- Name: idx_fhir_resources_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_fhir_resources_type ON public.fhir_resources USING btree (resource_type);


--
-- Name: idx_hospital_departments_dept; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_hospital_departments_dept ON public.hospital_departments USING btree (department_id);


--
-- Name: idx_hospital_departments_hospital; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_hospital_departments_hospital ON public.hospital_departments USING btree (hospital_provider_id);


--
-- Name: idx_lab_order_audit_order; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lab_order_audit_order ON public.lab_order_audit USING btree (lab_order_id);


--
-- Name: idx_lab_orders_appointment; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lab_orders_appointment ON public.lab_orders USING btree (appointment_id);


--
-- Name: idx_lab_orders_lab_provider; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lab_orders_lab_provider ON public.lab_orders USING btree (lab_provider_id);


--
-- Name: idx_lab_orders_patient; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lab_orders_patient ON public.lab_orders USING btree (patient_id);


--
-- Name: idx_lab_orders_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lab_orders_status ON public.lab_orders USING btree (status);


--
-- Name: idx_lab_requests_appointment; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lab_requests_appointment ON public.lab_requests USING btree (appointment_id);


--
-- Name: idx_lab_requests_patient; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lab_requests_patient ON public.lab_requests USING btree (patient_id);


--
-- Name: idx_lab_requests_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lab_requests_status ON public.lab_requests USING btree (status);


--
-- Name: idx_lab_test_master_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lab_test_master_category ON public.lab_test_master USING btree (category);


--
-- Name: idx_labs_appointment_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_labs_appointment_id ON public.labs USING btree (appointment_id);


--
-- Name: idx_labs_assigned_lab; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_labs_assigned_lab ON public.labs USING btree (assigned_lab_provider_id);


--
-- Name: idx_labs_doctor_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_labs_doctor_id ON public.labs USING btree (doctor_id);


--
-- Name: idx_labs_medical_record_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_labs_medical_record_id ON public.labs USING btree (medical_record_id);


--
-- Name: idx_labs_patient_doctor; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_labs_patient_doctor ON public.labs USING btree (patient_id, doctor_id);


--
-- Name: idx_labs_patient_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_labs_patient_id ON public.labs USING btree (patient_id);


--
-- Name: idx_labs_provider_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_labs_provider_id ON public.labs USING btree (doctor_id);


--
-- Name: idx_lcp_lab; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lcp_lab ON public.lab_combo_packages USING btree (lab_provider_id);


--
-- Name: idx_lcr_appointment; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lcr_appointment ON public.lab_consent_requests USING btree (appointment_id);


--
-- Name: idx_lcr_doctor; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lcr_doctor ON public.lab_consent_requests USING btree (doctor_id);


--
-- Name: idx_lcr_patient; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lcr_patient ON public.lab_consent_requests USING btree (patient_id);


--
-- Name: idx_lcr_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lcr_status ON public.lab_consent_requests USING btree (status);


--
-- Name: idx_lr_lab_provider; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lr_lab_provider ON public.lab_ratings USING btree (lab_provider_id);


--
-- Name: idx_lr_patient; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lr_patient ON public.lab_ratings USING btree (patient_id);


--
-- Name: idx_medical_records_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_medical_records_date ON public.medical_records USING btree (record_date);


--
-- Name: idx_medical_records_doctor; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_medical_records_doctor ON public.medical_records USING btree (doctor_id);


--
-- Name: idx_medical_records_patient; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_medical_records_patient ON public.medical_records USING btree (patient_id);


--
-- Name: idx_medical_records_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_medical_records_type ON public.medical_records USING btree (record_type);


--
-- Name: idx_notifications_appt; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notifications_appt ON public.notifications USING btree (appointment_id);


--
-- Name: idx_notifications_recipient; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notifications_recipient ON public.notifications USING btree (recipient_user_id);


--
-- Name: idx_npa_is_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_npa_is_active ON public.nurse_patient_assignments USING btree (is_active);


--
-- Name: idx_npa_nurse_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_npa_nurse_id ON public.nurse_patient_assignments USING btree (nurse_id);


--
-- Name: idx_npa_patient_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_npa_patient_id ON public.nurse_patient_assignments USING btree (patient_id);


--
-- Name: idx_nurse_comm_nurse_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_nurse_comm_nurse_id ON public.nurse_patient_communication USING btree (nurse_id);


--
-- Name: idx_nurse_comm_patient_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_nurse_comm_patient_id ON public.nurse_patient_communication USING btree (patient_id);


--
-- Name: idx_nurse_comm_urgent; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_nurse_comm_urgent ON public.nurse_patient_communication USING btree (is_urgent) WHERE (is_urgent = true);


--
-- Name: idx_nurse_leave_dates; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_nurse_leave_dates ON public.nurse_leave_requests USING btree (start_date, end_date);


--
-- Name: idx_nurse_leave_nurse_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_nurse_leave_nurse_id ON public.nurse_leave_requests USING btree (nurse_id);


--
-- Name: idx_nurse_leave_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_nurse_leave_status ON public.nurse_leave_requests USING btree (status);


--
-- Name: idx_nurse_notes_flagged; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_nurse_notes_flagged ON public.nurse_notes USING btree (is_flagged) WHERE (is_flagged = true);


--
-- Name: idx_nurse_notes_nurse_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_nurse_notes_nurse_id ON public.nurse_notes USING btree (nurse_id);


--
-- Name: idx_nurse_notes_patient_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_nurse_notes_patient_id ON public.nurse_notes USING btree (patient_id);


--
-- Name: idx_nurse_perf_nurse_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_nurse_perf_nurse_id ON public.nurse_performance USING btree (nurse_id);


--
-- Name: idx_nurse_perf_period; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_nurse_perf_period ON public.nurse_performance USING btree (evaluation_period_start, evaluation_period_end);


--
-- Name: idx_nurse_shifts_nurse_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_nurse_shifts_nurse_id ON public.nurse_shifts USING btree (nurse_id);


--
-- Name: idx_nurse_shifts_shift_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_nurse_shifts_shift_date ON public.nurse_shifts USING btree (shift_date);


--
-- Name: idx_nurse_shifts_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_nurse_shifts_status ON public.nurse_shifts USING btree (status);


--
-- Name: idx_nurse_skills_nurse_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_nurse_skills_nurse_id ON public.nurse_skills USING btree (nurse_id);


--
-- Name: idx_nurse_tasks_due_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_nurse_tasks_due_at ON public.nurse_tasks USING btree (due_at);


--
-- Name: idx_nurse_tasks_nurse_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_nurse_tasks_nurse_id ON public.nurse_tasks USING btree (nurse_id);


--
-- Name: idx_nurse_tasks_patient_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_nurse_tasks_patient_id ON public.nurse_tasks USING btree (patient_id);


--
-- Name: idx_nurse_tasks_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_nurse_tasks_status ON public.nurse_tasks USING btree (status);


--
-- Name: idx_nurse_training_nurse_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_nurse_training_nurse_id ON public.nurse_training USING btree (nurse_id);


--
-- Name: idx_nurse_training_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_nurse_training_status ON public.nurse_training USING btree (status);


--
-- Name: idx_nurses_availability; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_nurses_availability ON public.nurses USING btree (availability_status);


--
-- Name: idx_nurses_department_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_nurses_department_id ON public.nurses USING btree (department_id);


--
-- Name: idx_nurses_hospital_provider_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_nurses_hospital_provider_id ON public.nurses USING btree (hospital_provider_id);


--
-- Name: idx_nurses_specialization; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_nurses_specialization ON public.nurses USING btree (specialization);


--
-- Name: idx_pa_bed_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_pa_bed_status ON public.patient_admissions USING btree (bed_id, status);


--
-- Name: idx_pa_hospital_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_pa_hospital_status ON public.patient_admissions USING btree (hospital_provider_id, status);


--
-- Name: idx_patients_aadhar_number; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_patients_aadhar_number ON public.patients USING btree (aadhar_number) WHERE (aadhar_number IS NOT NULL);


--
-- Name: idx_patients_abdm_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_patients_abdm_id ON public.patients USING btree (abdm_id) WHERE (abdm_id IS NOT NULL);


--
-- Name: idx_patients_driving_licence; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_patients_driving_licence ON public.patients USING btree (driving_licence) WHERE (driving_licence IS NOT NULL);


--
-- Name: idx_patients_phone; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_patients_phone ON public.patients USING btree (phone_number) WHERE (phone_number IS NOT NULL);


--
-- Name: idx_patients_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_patients_user_id ON public.patients USING btree (user_id);


--
-- Name: idx_prescriptions_appointment; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_prescriptions_appointment ON public.prescriptions USING btree (appointment_id);


--
-- Name: idx_prescriptions_medical_record_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_prescriptions_medical_record_id ON public.prescriptions USING btree (medical_record_id);


--
-- Name: idx_prescriptions_patient_doctor_visit_appt; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_prescriptions_patient_doctor_visit_appt ON public.prescriptions USING btree (patient_id, doctor_id, visit_date, appointment_id);


--
-- Name: idx_prescriptions_patient_provider_visit_appt; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_prescriptions_patient_provider_visit_appt ON public.prescriptions USING btree (patient_id, doctor_id, visit_date, appointment_id);


--
-- Name: idx_providers_city; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_providers_city ON public.providers USING btree (city);


--
-- Name: idx_providers_department_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_providers_department_id ON public.providers USING btree (department_id);


--
-- Name: idx_providers_hospital_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_providers_hospital_id ON public.providers USING btree (hospital_id);


--
-- Name: idx_providers_is_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_providers_is_active ON public.providers USING btree (is_active);


--
-- Name: idx_providers_location; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_providers_location ON public.providers USING btree (latitude, longitude);


--
-- Name: idx_providers_online; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_providers_online ON public.providers USING btree (online_status) WHERE (online_status = true);


--
-- Name: idx_providers_specialization; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_providers_specialization ON public.providers USING btree (specialization);


--
-- Name: idx_providers_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_providers_type ON public.providers USING btree (type);


--
-- Name: idx_providers_work_schedule; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_providers_work_schedule ON public.providers USING gin (work_schedule);


--
-- Name: idx_records_appointment_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_records_appointment_id ON public.medical_records USING btree (appointment_id);


--
-- Name: idx_records_doctor; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_records_doctor ON public.medical_records USING btree (doctor_id);


--
-- Name: idx_records_patient; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_records_patient ON public.medical_records USING btree (patient_id);


--
-- Name: idx_records_provider; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_records_provider ON public.medical_records USING btree (doctor_id);


--
-- Name: idx_records_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_records_type ON public.medical_records USING btree (record_type);


--
-- Name: idx_records_visit_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_records_visit_date ON public.medical_records USING btree (visit_date);


--
-- Name: idx_referrals_patient; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_referrals_patient ON public.referrals USING btree (patient_id);


--
-- Name: idx_referrals_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_referrals_status ON public.referrals USING btree (status);


--
-- Name: idx_rx_appointment_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_rx_appointment_id ON public.prescriptions USING btree (appointment_id);


--
-- Name: idx_rx_medical_record_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_rx_medical_record_id ON public.prescriptions USING btree (medical_record_id);


--
-- Name: idx_rx_patient_doctor; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_rx_patient_doctor ON public.prescriptions USING btree (patient_id, doctor_id);


--
-- Name: idx_subscriptions_next_billing; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_subscriptions_next_billing ON public.subscriptions USING btree (next_billing_date);


--
-- Name: idx_subscriptions_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_subscriptions_status ON public.subscriptions USING btree (status);


--
-- Name: idx_subscriptions_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_subscriptions_user ON public.subscriptions USING btree (user_id);


--
-- Name: idx_transactions_reference; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_transactions_reference ON public.transactions USING btree (transaction_reference);


--
-- Name: idx_transactions_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_transactions_status ON public.transactions USING btree (status);


--
-- Name: idx_transactions_subscription; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_transactions_subscription ON public.transactions USING btree (subscription_id);


--
-- Name: idx_transactions_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_transactions_user ON public.transactions USING btree (user_id);


--
-- Name: idx_users_approval_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_approval_status ON public.users USING btree (approval_status);


--
-- Name: idx_users_email; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_email ON public.users USING btree (email);


--
-- Name: idx_users_role; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_role ON public.users USING btree (role);


--
-- Name: idx_users_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_users_user_id ON public.users USING btree (user_id);


--
-- Name: idx_vcc_home; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_vcc_home ON public.virtual_care_centers USING btree (virtual_home_id);


--
-- Name: idx_vcc_template; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_vcc_template ON public.virtual_care_centers USING btree (template_id);


--
-- Name: idx_vce_patient; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_vce_patient ON public.virtual_care_enrollments USING btree (patient_id);


--
-- Name: idx_vcm_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_vcm_unique ON public.virtual_care_members USING btree (virtual_care_id, provider_id) WHERE (is_active = true);


--
-- Name: idx_video_sessions_appointment; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_video_sessions_appointment ON public.video_sessions USING btree (appointment_id);


--
-- Name: idx_video_sessions_room; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_video_sessions_room ON public.video_sessions USING btree (room_id);


--
-- Name: idx_video_sessions_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_video_sessions_status ON public.video_sessions USING btree (status);


--
-- Name: idx_virtual_homes_admin; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_virtual_homes_admin ON public.virtual_homes USING btree (admin_id);


--
-- Name: idx_vitals_appointment_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_vitals_appointment_id ON public.vitals USING btree (appointment_id);


--
-- Name: idx_vitals_doctor_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_vitals_doctor_id ON public.vitals USING btree (doctor_id);


--
-- Name: idx_vitals_medical_record_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_vitals_medical_record_id ON public.vitals USING btree (medical_record_id);


--
-- Name: idx_vitals_patient_doctor; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_vitals_patient_doctor ON public.vitals USING btree (patient_id, doctor_id);


--
-- Name: idx_vitals_patient_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_vitals_patient_id ON public.vitals USING btree (patient_id);


--
-- Name: idx_vitals_provider_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_vitals_provider_id ON public.vitals USING btree (doctor_id);


--
-- Name: departments trg_departments_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_departments_updated_at BEFORE UPDATE ON public.departments FOR EACH ROW EXECUTE FUNCTION public.touch_departments_updated_at();


--
-- Name: appointments update_appointments_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_appointments_updated_at BEFORE UPDATE ON public.appointments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: doctors update_doctors_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_doctors_updated_at BEFORE UPDATE ON public.doctors FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: medical_records update_medical_records_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_medical_records_updated_at BEFORE UPDATE ON public.medical_records FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: nurse_leave_requests update_nurse_leave_requests_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_nurse_leave_requests_updated_at BEFORE UPDATE ON public.nurse_leave_requests FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: nurse_notes update_nurse_notes_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_nurse_notes_updated_at BEFORE UPDATE ON public.nurse_notes FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: nurse_patient_assignments update_nurse_patient_assignments_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_nurse_patient_assignments_updated_at BEFORE UPDATE ON public.nurse_patient_assignments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: nurse_patient_communication update_nurse_patient_communication_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_nurse_patient_communication_updated_at BEFORE UPDATE ON public.nurse_patient_communication FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: nurse_performance update_nurse_performance_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_nurse_performance_updated_at BEFORE UPDATE ON public.nurse_performance FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: nurse_shifts update_nurse_shifts_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_nurse_shifts_updated_at BEFORE UPDATE ON public.nurse_shifts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: nurse_skills update_nurse_skills_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_nurse_skills_updated_at BEFORE UPDATE ON public.nurse_skills FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: nurse_tasks update_nurse_tasks_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_nurse_tasks_updated_at BEFORE UPDATE ON public.nurse_tasks FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: nurse_training update_nurse_training_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_nurse_training_updated_at BEFORE UPDATE ON public.nurse_training FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: providers update_providers_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_providers_updated_at BEFORE UPDATE ON public.providers FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: subscriptions update_subscriptions_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_subscriptions_updated_at BEFORE UPDATE ON public.subscriptions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: users update_users_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: video_sessions update_video_sessions_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_video_sessions_updated_at BEFORE UPDATE ON public.video_sessions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: analytics_events analytics_events_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analytics_events
    ADD CONSTRAINT analytics_events_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: appointments appointments_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.providers(id) ON DELETE SET NULL;


--
-- Name: appointments appointments_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: appointments appointments_virtual_care_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_virtual_care_id_fkey FOREIGN KEY (virtual_care_id) REFERENCES public.virtual_care_centers(id);


--
-- Name: care_plan_enrollments care_plan_enrollments_care_plan_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.care_plan_enrollments
    ADD CONSTRAINT care_plan_enrollments_care_plan_id_fkey FOREIGN KEY (care_plan_id) REFERENCES public.care_plans(id) ON DELETE CASCADE;


--
-- Name: care_plan_enrollments care_plan_enrollments_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.care_plan_enrollments
    ADD CONSTRAINT care_plan_enrollments_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: care_plan_providers care_plan_providers_care_plan_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.care_plan_providers
    ADD CONSTRAINT care_plan_providers_care_plan_id_fkey FOREIGN KEY (care_plan_id) REFERENCES public.care_plans(id) ON DELETE CASCADE;


--
-- Name: care_plans care_plans_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.care_plans
    ADD CONSTRAINT care_plans_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: consents consents_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.consents
    ADD CONSTRAINT consents_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.providers(id) ON DELETE SET NULL;


--
-- Name: consents consents_hospital_provider_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.consents
    ADD CONSTRAINT consents_hospital_provider_id_fkey FOREIGN KEY (hospital_provider_id) REFERENCES public.providers(id) ON DELETE SET NULL;


--
-- Name: consents consents_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.consents
    ADD CONSTRAINT consents_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: consents consents_third_party_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.consents
    ADD CONSTRAINT consents_third_party_id_fkey FOREIGN KEY (third_party_id) REFERENCES public.providers(id) ON DELETE SET NULL;


--
-- Name: department_beds department_beds_department_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_beds
    ADD CONSTRAINT department_beds_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id) ON DELETE CASCADE;


--
-- Name: department_beds department_beds_hospital_provider_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_beds
    ADD CONSTRAINT department_beds_hospital_provider_id_fkey FOREIGN KEY (hospital_provider_id) REFERENCES public.providers(id) ON DELETE CASCADE;


--
-- Name: department_billing_items department_billing_items_department_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_billing_items
    ADD CONSTRAINT department_billing_items_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id) ON DELETE CASCADE;


--
-- Name: department_billing_items department_billing_items_subscription_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_billing_items
    ADD CONSTRAINT department_billing_items_subscription_id_fkey FOREIGN KEY (subscription_id) REFERENCES public.department_subscriptions(id);


--
-- Name: department_revenue department_revenue_department_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_revenue
    ADD CONSTRAINT department_revenue_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id) ON DELETE CASCADE;


--
-- Name: department_revenue department_revenue_invoice_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_revenue
    ADD CONSTRAINT department_revenue_invoice_id_fkey FOREIGN KEY (invoice_id) REFERENCES public.invoices(invoice_id);


--
-- Name: department_subscription_plans department_subscription_plans_department_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_subscription_plans
    ADD CONSTRAINT department_subscription_plans_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id) ON DELETE CASCADE;


--
-- Name: department_subscriptions department_subscriptions_department_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_subscriptions
    ADD CONSTRAINT department_subscriptions_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id) ON DELETE CASCADE;


--
-- Name: department_subscriptions department_subscriptions_hospital_provider_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_subscriptions
    ADD CONSTRAINT department_subscriptions_hospital_provider_id_fkey FOREIGN KEY (hospital_provider_id) REFERENCES public.providers(id);


--
-- Name: department_subscriptions department_subscriptions_last_invoice_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_subscriptions
    ADD CONSTRAINT department_subscriptions_last_invoice_id_fkey FOREIGN KEY (last_invoice_id) REFERENCES public.invoices(invoice_id);


--
-- Name: department_subscriptions department_subscriptions_plan_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_subscriptions
    ADD CONSTRAINT department_subscriptions_plan_id_fkey FOREIGN KEY (plan_id) REFERENCES public.department_subscription_plans(id);


--
-- Name: department_users department_users_hospital_provider_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_users
    ADD CONSTRAINT department_users_hospital_provider_id_fkey FOREIGN KEY (hospital_provider_id) REFERENCES public.providers(id) ON DELETE SET NULL;


--
-- Name: doctors doctors_department_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctors
    ADD CONSTRAINT doctors_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id) ON DELETE SET NULL;


--
-- Name: doctors doctors_hospital_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctors
    ADD CONSTRAINT doctors_hospital_id_fkey FOREIGN KEY (hospital_id) REFERENCES public.providers(id) ON DELETE SET NULL;


--
-- Name: department_users fk_department_users_role; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.department_users
    ADD CONSTRAINT fk_department_users_role FOREIGN KEY (role) REFERENCES public.department_role_policies(role_name);


--
-- Name: home_registrations home_registrations_assigned_virtual_care_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.home_registrations
    ADD CONSTRAINT home_registrations_assigned_virtual_care_id_fkey FOREIGN KEY (assigned_virtual_care_id) REFERENCES public.virtual_care_centers(id);


--
-- Name: home_registrations home_registrations_assigned_virtual_home_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.home_registrations
    ADD CONSTRAINT home_registrations_assigned_virtual_home_id_fkey FOREIGN KEY (assigned_virtual_home_id) REFERENCES public.virtual_homes(id);


--
-- Name: home_registrations home_registrations_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.home_registrations
    ADD CONSTRAINT home_registrations_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: hospital_departments hospital_departments_department_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hospital_departments
    ADD CONSTRAINT hospital_departments_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id) ON DELETE CASCADE;


--
-- Name: hospital_departments hospital_departments_hospital_provider_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hospital_departments
    ADD CONSTRAINT hospital_departments_hospital_provider_id_fkey FOREIGN KEY (hospital_provider_id) REFERENCES public.providers(id) ON DELETE CASCADE;


--
-- Name: lab_combo_package_tests lab_combo_package_tests_package_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_combo_package_tests
    ADD CONSTRAINT lab_combo_package_tests_package_id_fkey FOREIGN KEY (package_id) REFERENCES public.lab_combo_packages(id) ON DELETE CASCADE;


--
-- Name: lab_combo_package_tests lab_combo_package_tests_test_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_combo_package_tests
    ADD CONSTRAINT lab_combo_package_tests_test_id_fkey FOREIGN KEY (test_master_id) REFERENCES public.lab_test_master(id) ON DELETE CASCADE;


--
-- Name: lab_combo_packages lab_combo_packages_lab_provider_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_combo_packages
    ADD CONSTRAINT lab_combo_packages_lab_provider_id_fkey FOREIGN KEY (lab_provider_id) REFERENCES public.providers(id);


--
-- Name: lab_order_audit lab_order_audit_lab_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_order_audit
    ADD CONSTRAINT lab_order_audit_lab_order_id_fkey FOREIGN KEY (lab_order_id) REFERENCES public.lab_orders(id) ON DELETE CASCADE;


--
-- Name: lab_orders lab_orders_appointment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_orders
    ADD CONSTRAINT lab_orders_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES public.appointments(id) ON DELETE SET NULL;


--
-- Name: lab_orders lab_orders_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_orders
    ADD CONSTRAINT lab_orders_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.providers(id) ON DELETE SET NULL;


--
-- Name: lab_orders lab_orders_lab_provider_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_orders
    ADD CONSTRAINT lab_orders_lab_provider_id_fkey FOREIGN KEY (lab_provider_id) REFERENCES public.providers(id) ON DELETE SET NULL;


--
-- Name: lab_orders lab_orders_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_orders
    ADD CONSTRAINT lab_orders_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.users(id);


--
-- Name: lab_orders lab_orders_provider_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_orders
    ADD CONSTRAINT lab_orders_provider_id_fkey FOREIGN KEY (provider_id) REFERENCES public.providers(id) ON DELETE SET NULL;


--
-- Name: lab_ratings lab_ratings_lab_consent_request_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_ratings
    ADD CONSTRAINT lab_ratings_lab_consent_request_id_fkey FOREIGN KEY (lab_consent_request_id) REFERENCES public.lab_consent_requests(id);


--
-- Name: labs labs_assigned_lab_provider_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.labs
    ADD CONSTRAINT labs_assigned_lab_provider_id_fkey FOREIGN KEY (assigned_lab_provider_id) REFERENCES public.providers(id) ON DELETE SET NULL;


--
-- Name: labs labs_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.labs
    ADD CONSTRAINT labs_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.providers(id) ON DELETE SET NULL;


--
-- Name: labs labs_lab_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.labs
    ADD CONSTRAINT labs_lab_order_id_fkey FOREIGN KEY (lab_order_id) REFERENCES public.lab_orders(id) ON DELETE SET NULL;


--
-- Name: labs labs_medical_record_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.labs
    ADD CONSTRAINT labs_medical_record_id_fkey FOREIGN KEY (medical_record_id) REFERENCES public.medical_records(id) ON DELETE CASCADE;


--
-- Name: labs labs_test_master_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.labs
    ADD CONSTRAINT labs_test_master_id_fkey FOREIGN KEY (test_master_id) REFERENCES public.lab_test_master(id) ON DELETE SET NULL;


--
-- Name: medical_records medical_records_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_records
    ADD CONSTRAINT medical_records_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.providers(id) ON DELETE SET NULL;


--
-- Name: medical_records medical_records_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_records
    ADD CONSTRAINT medical_records_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: medical_records medical_records_virtual_care_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_records
    ADD CONSTRAINT medical_records_virtual_care_id_fkey FOREIGN KEY (virtual_care_id) REFERENCES public.virtual_care_centers(id);


--
-- Name: nurse_leave_requests nurse_leave_requests_approved_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_leave_requests
    ADD CONSTRAINT nurse_leave_requests_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: nurse_leave_requests nurse_leave_requests_nurse_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_leave_requests
    ADD CONSTRAINT nurse_leave_requests_nurse_id_fkey FOREIGN KEY (nurse_id) REFERENCES public.nurses(nurse_id) ON DELETE CASCADE;


--
-- Name: nurse_notes nurse_notes_appointment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_notes
    ADD CONSTRAINT nurse_notes_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES public.appointments(id) ON DELETE SET NULL;


--
-- Name: nurse_notes nurse_notes_nurse_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_notes
    ADD CONSTRAINT nurse_notes_nurse_id_fkey FOREIGN KEY (nurse_id) REFERENCES public.nurses(nurse_id) ON DELETE CASCADE;


--
-- Name: nurse_notes nurse_notes_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_notes
    ADD CONSTRAINT nurse_notes_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(patient_id) ON DELETE CASCADE;


--
-- Name: nurse_patient_assignments nurse_patient_assignments_appointment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_patient_assignments
    ADD CONSTRAINT nurse_patient_assignments_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES public.appointments(id) ON DELETE SET NULL;


--
-- Name: nurse_patient_assignments nurse_patient_assignments_assigned_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_patient_assignments
    ADD CONSTRAINT nurse_patient_assignments_assigned_by_fkey FOREIGN KEY (assigned_by) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: nurse_patient_assignments nurse_patient_assignments_department_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_patient_assignments
    ADD CONSTRAINT nurse_patient_assignments_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id) ON DELETE SET NULL;


--
-- Name: nurse_patient_assignments nurse_patient_assignments_hospital_provider_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_patient_assignments
    ADD CONSTRAINT nurse_patient_assignments_hospital_provider_id_fkey FOREIGN KEY (hospital_provider_id) REFERENCES public.providers(id) ON DELETE SET NULL;


--
-- Name: nurse_patient_assignments nurse_patient_assignments_nurse_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_patient_assignments
    ADD CONSTRAINT nurse_patient_assignments_nurse_id_fkey FOREIGN KEY (nurse_id) REFERENCES public.nurses(nurse_id) ON DELETE CASCADE;


--
-- Name: nurse_patient_assignments nurse_patient_assignments_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_patient_assignments
    ADD CONSTRAINT nurse_patient_assignments_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(patient_id) ON DELETE CASCADE;


--
-- Name: nurse_patient_communication nurse_patient_communication_appointment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_patient_communication
    ADD CONSTRAINT nurse_patient_communication_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES public.appointments(id) ON DELETE SET NULL;


--
-- Name: nurse_patient_communication nurse_patient_communication_nurse_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_patient_communication
    ADD CONSTRAINT nurse_patient_communication_nurse_id_fkey FOREIGN KEY (nurse_id) REFERENCES public.nurses(nurse_id) ON DELETE CASCADE;


--
-- Name: nurse_patient_communication nurse_patient_communication_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_patient_communication
    ADD CONSTRAINT nurse_patient_communication_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(patient_id) ON DELETE CASCADE;


--
-- Name: nurse_performance nurse_performance_evaluated_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_performance
    ADD CONSTRAINT nurse_performance_evaluated_by_fkey FOREIGN KEY (evaluated_by) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: nurse_performance nurse_performance_nurse_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_performance
    ADD CONSTRAINT nurse_performance_nurse_id_fkey FOREIGN KEY (nurse_id) REFERENCES public.nurses(nurse_id) ON DELETE CASCADE;


--
-- Name: nurse_shifts nurse_shifts_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_shifts
    ADD CONSTRAINT nurse_shifts_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: nurse_shifts nurse_shifts_department_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_shifts
    ADD CONSTRAINT nurse_shifts_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id) ON DELETE SET NULL;


--
-- Name: nurse_shifts nurse_shifts_hospital_provider_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_shifts
    ADD CONSTRAINT nurse_shifts_hospital_provider_id_fkey FOREIGN KEY (hospital_provider_id) REFERENCES public.providers(id) ON DELETE SET NULL;


--
-- Name: nurse_shifts nurse_shifts_nurse_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_shifts
    ADD CONSTRAINT nurse_shifts_nurse_id_fkey FOREIGN KEY (nurse_id) REFERENCES public.nurses(nurse_id) ON DELETE CASCADE;


--
-- Name: nurse_skills nurse_skills_nurse_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_skills
    ADD CONSTRAINT nurse_skills_nurse_id_fkey FOREIGN KEY (nurse_id) REFERENCES public.nurses(nurse_id) ON DELETE CASCADE;


--
-- Name: nurse_tasks nurse_tasks_appointment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_tasks
    ADD CONSTRAINT nurse_tasks_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES public.appointments(id) ON DELETE SET NULL;


--
-- Name: nurse_tasks nurse_tasks_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_tasks
    ADD CONSTRAINT nurse_tasks_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: nurse_tasks nurse_tasks_nurse_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_tasks
    ADD CONSTRAINT nurse_tasks_nurse_id_fkey FOREIGN KEY (nurse_id) REFERENCES public.nurses(nurse_id) ON DELETE CASCADE;


--
-- Name: nurse_tasks nurse_tasks_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_tasks
    ADD CONSTRAINT nurse_tasks_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(patient_id) ON DELETE SET NULL;


--
-- Name: nurse_training nurse_training_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_training
    ADD CONSTRAINT nurse_training_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: nurse_training nurse_training_nurse_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurse_training
    ADD CONSTRAINT nurse_training_nurse_id_fkey FOREIGN KEY (nurse_id) REFERENCES public.nurses(nurse_id) ON DELETE CASCADE;


--
-- Name: nurses nurses_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurses
    ADD CONSTRAINT nurses_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(user_id);


--
-- Name: nurses nurses_department_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurses
    ADD CONSTRAINT nurses_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id) ON DELETE SET NULL;


--
-- Name: nurses nurses_hospital_provider_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurses
    ADD CONSTRAINT nurses_hospital_provider_id_fkey FOREIGN KEY (hospital_provider_id) REFERENCES public.providers(id) ON DELETE SET NULL;


--
-- Name: nurses nurses_reports_to_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurses
    ADD CONSTRAINT nurses_reports_to_fkey FOREIGN KEY (reports_to) REFERENCES public.nurses(nurse_id);


--
-- Name: nurses nurses_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurses
    ADD CONSTRAINT nurses_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: nurses nurses_verified_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nurses
    ADD CONSTRAINT nurses_verified_by_fkey FOREIGN KEY (verified_by) REFERENCES public.users(user_id);


--
-- Name: patient_admissions patient_admissions_admitting_provider_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patient_admissions
    ADD CONSTRAINT patient_admissions_admitting_provider_id_fkey FOREIGN KEY (admitting_provider_id) REFERENCES public.providers(id) ON DELETE SET NULL;


--
-- Name: patient_admissions patient_admissions_appointment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patient_admissions
    ADD CONSTRAINT patient_admissions_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES public.appointments(id) ON DELETE SET NULL;


--
-- Name: patient_admissions patient_admissions_bed_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patient_admissions
    ADD CONSTRAINT patient_admissions_bed_id_fkey FOREIGN KEY (bed_id) REFERENCES public.department_beds(id) ON DELETE CASCADE;


--
-- Name: patient_admissions patient_admissions_department_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patient_admissions
    ADD CONSTRAINT patient_admissions_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id) ON DELETE RESTRICT;


--
-- Name: patient_admissions patient_admissions_discharged_by_provider_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patient_admissions
    ADD CONSTRAINT patient_admissions_discharged_by_provider_id_fkey FOREIGN KEY (discharged_by_provider_id) REFERENCES public.providers(id) ON DELETE SET NULL;


--
-- Name: patient_admissions patient_admissions_hospital_provider_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patient_admissions
    ADD CONSTRAINT patient_admissions_hospital_provider_id_fkey FOREIGN KEY (hospital_provider_id) REFERENCES public.providers(id) ON DELETE SET NULL;


--
-- Name: patient_admissions patient_admissions_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patient_admissions
    ADD CONSTRAINT patient_admissions_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.users(user_id) ON DELETE RESTRICT;


--
-- Name: patients patients_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patients
    ADD CONSTRAINT patients_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id);


--
-- Name: prescriptions prescriptions_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.prescriptions
    ADD CONSTRAINT prescriptions_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.providers(id) ON DELETE SET NULL;


--
-- Name: prescriptions prescriptions_medical_record_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.prescriptions
    ADD CONSTRAINT prescriptions_medical_record_id_fkey FOREIGN KEY (medical_record_id) REFERENCES public.medical_records(id) ON DELETE CASCADE;


--
-- Name: referrals referrals_appointment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.referrals
    ADD CONSTRAINT referrals_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES public.appointments(id);


--
-- Name: referrals referrals_from_provider_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.referrals
    ADD CONSTRAINT referrals_from_provider_id_fkey FOREIGN KEY (from_provider_id) REFERENCES public.providers(id);


--
-- Name: referrals referrals_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.referrals
    ADD CONSTRAINT referrals_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: referrals referrals_to_provider_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.referrals
    ADD CONSTRAINT referrals_to_provider_id_fkey FOREIGN KEY (to_provider_id) REFERENCES public.providers(id);


--
-- Name: referrals referrals_to_virtual_care_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.referrals
    ADD CONSTRAINT referrals_to_virtual_care_id_fkey FOREIGN KEY (to_virtual_care_id) REFERENCES public.virtual_care_centers(id);


--
-- Name: subscriptions subscriptions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT subscriptions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: transactions transactions_subscription_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.transactions
    ADD CONSTRAINT transactions_subscription_id_fkey FOREIGN KEY (subscription_id) REFERENCES public.subscriptions(id) ON DELETE SET NULL;


--
-- Name: transactions transactions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.transactions
    ADD CONSTRAINT transactions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: users users_approved_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES public.users(id);


--
-- Name: video_sessions video_sessions_appointment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.video_sessions
    ADD CONSTRAINT video_sessions_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES public.appointments(id) ON DELETE CASCADE;


--
-- Name: virtual_care_centers virtual_care_centers_admin_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.virtual_care_centers
    ADD CONSTRAINT virtual_care_centers_admin_id_fkey FOREIGN KEY (admin_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: virtual_care_centers virtual_care_centers_template_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.virtual_care_centers
    ADD CONSTRAINT virtual_care_centers_template_id_fkey FOREIGN KEY (template_id) REFERENCES public.virtual_care_templates(id) ON DELETE SET NULL;


--
-- Name: virtual_care_centers virtual_care_centers_virtual_home_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.virtual_care_centers
    ADD CONSTRAINT virtual_care_centers_virtual_home_id_fkey FOREIGN KEY (virtual_home_id) REFERENCES public.virtual_homes(id) ON DELETE CASCADE;


--
-- Name: virtual_care_enrollments virtual_care_enrollments_enrolled_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.virtual_care_enrollments
    ADD CONSTRAINT virtual_care_enrollments_enrolled_by_fkey FOREIGN KEY (enrolled_by) REFERENCES public.users(id);


--
-- Name: virtual_care_enrollments virtual_care_enrollments_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.virtual_care_enrollments
    ADD CONSTRAINT virtual_care_enrollments_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: virtual_care_enrollments virtual_care_enrollments_virtual_care_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.virtual_care_enrollments
    ADD CONSTRAINT virtual_care_enrollments_virtual_care_id_fkey FOREIGN KEY (virtual_care_id) REFERENCES public.virtual_care_centers(id) ON DELETE CASCADE;


--
-- Name: virtual_care_members virtual_care_members_provider_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.virtual_care_members
    ADD CONSTRAINT virtual_care_members_provider_id_fkey FOREIGN KEY (provider_id) REFERENCES public.providers(id) ON DELETE CASCADE;


--
-- Name: virtual_care_members virtual_care_members_virtual_care_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.virtual_care_members
    ADD CONSTRAINT virtual_care_members_virtual_care_id_fkey FOREIGN KEY (virtual_care_id) REFERENCES public.virtual_care_centers(id) ON DELETE CASCADE;


--
-- Name: virtual_care_templates virtual_care_templates_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.virtual_care_templates
    ADD CONSTRAINT virtual_care_templates_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: virtual_homes virtual_homes_admin_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.virtual_homes
    ADD CONSTRAINT virtual_homes_admin_id_fkey FOREIGN KEY (admin_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: vitals vitals_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vitals
    ADD CONSTRAINT vitals_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.providers(id) ON DELETE SET NULL;


--
-- Name: vitals vitals_medical_record_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vitals
    ADD CONSTRAINT vitals_medical_record_id_fkey FOREIGN KEY (medical_record_id) REFERENCES public.medical_records(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict 9k3zttH81TrYJfElm33jTc0GfLU1BZQeeV03M7kOH0Sy0EkHfzjutbg7BmofRwg

