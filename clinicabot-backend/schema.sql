-- ============================================================
-- ClinicaBot Database Schema
-- ============================================================
-- Run this SQL in your Supabase SQL Editor to create all tables.
-- Go to: Supabase Dashboard → SQL Editor → New Query → paste this → Run
--
-- This creates 4 tables:
--   1. clinics    - The medical clinics using ClinicaBot
--   2. patients   - Patients belonging to each clinic
--   3. appointments - Scheduled appointments
--   4. messages   - Log of all WhatsApp/email messages sent and received
-- ============================================================

-- Enable the uuid-ossp extension for generating UUIDs
-- (Supabase usually has this enabled already, but just in case)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- 1. CLINICS TABLE
-- ============================================================
-- Each row = one medical clinic that uses ClinicaBot.
-- A clinic has a name, WhatsApp number, and subscription info.
CREATE TABLE clinics (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name            TEXT NOT NULL,
    phone           TEXT,                    -- Clinic's WhatsApp number
    language        TEXT DEFAULT 'en',       -- Default language: 'en' or 'es'
    timezone        TEXT DEFAULT 'America/Tijuana',
    stripe_customer_id   TEXT,              -- Links to Stripe for billing
    subscription_status  TEXT DEFAULT 'trial',  -- 'trial', 'active', 'cancelled'
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 2. PATIENTS TABLE
-- ============================================================
-- Each row = one patient. Patients belong to a clinic.
-- They can be contacted via WhatsApp, email, or both.
CREATE TABLE patients (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinic_id           UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
    name                TEXT NOT NULL,
    phone               TEXT,               -- WhatsApp number with country code (e.g., +5216641234567)
    email               TEXT,               -- Email address
    contact_preference  TEXT DEFAULT 'both', -- 'whatsapp', 'email', or 'both'
    language            TEXT DEFAULT 'en',   -- 'en' or 'es'
    created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 3. APPOINTMENTS TABLE
-- ============================================================
-- Each row = one scheduled appointment between a patient and clinic.
-- The status tracks where the appointment is in its lifecycle.
CREATE TABLE appointments (
    id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinic_id         UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
    patient_id        UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    datetime          TIMESTAMPTZ NOT NULL,  -- When the appointment is scheduled
    status            TEXT DEFAULT 'scheduled',
        -- Possible values: 'scheduled', 'confirmed', 'rescheduled',
        --                   'cancelled', 'no_show', 'completed'
    reminder_24h_sent BOOLEAN DEFAULT FALSE, -- Has the 24-hour reminder been sent?
    reminder_2h_sent  BOOLEAN DEFAULT FALSE, -- Has the 2-hour reminder been sent?
    notes             TEXT,                  -- Optional notes (e.g., "Teeth cleaning")
    created_at        TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 4. MESSAGES TABLE
-- ============================================================
-- Logs every message sent to or received from patients.
-- Useful for debugging, auditing, and building conversation history.
CREATE TABLE messages (
    id                   UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    appointment_id       UUID REFERENCES appointments(id) ON DELETE SET NULL,
    patient_id           UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    channel              TEXT NOT NULL,      -- 'whatsapp' or 'email'
    direction            TEXT NOT NULL,      -- 'inbound' (from patient) or 'outbound' (from us)
    content              TEXT NOT NULL,      -- The message content
    message_type         TEXT NOT NULL,      -- 'reminder_24h', 'reminder_2h', 'confirmation', 'reschedule', 'other'
    external_message_id  TEXT,              -- WhatsApp message ID or Resend email ID
    created_at           TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- INDEXES
-- ============================================================
-- Indexes speed up common queries. Think of them like a book's index —
-- instead of reading every page, you jump straight to what you need.

-- Speed up looking up patients by clinic
CREATE INDEX idx_patients_clinic ON patients(clinic_id);

-- Speed up looking up appointments by clinic and date
CREATE INDEX idx_appointments_clinic ON appointments(clinic_id);
CREATE INDEX idx_appointments_datetime ON appointments(datetime);
CREATE INDEX idx_appointments_status ON appointments(status);

-- Speed up the reminder query (find un-sent reminders for scheduled appointments)
CREATE INDEX idx_appointments_reminders ON appointments(status, reminder_24h_sent, reminder_2h_sent, datetime);

-- Speed up looking up messages by appointment and patient
CREATE INDEX idx_messages_appointment ON messages(appointment_id);
CREATE INDEX idx_messages_patient ON messages(patient_id);

-- Speed up looking up patients by phone number (for WhatsApp webhook)
CREATE INDEX idx_patients_phone ON patients(phone);

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================
-- Supabase uses RLS to control who can access what data.
-- For now, we enable RLS but allow all operations through the service role key.
-- The dashboard will use the publishable key with proper RLS policies.

ALTER TABLE clinics ENABLE ROW LEVEL SECURITY;
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Allow full access when using the service role key (our backend server)
CREATE POLICY "Service role full access" ON clinics FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access" ON patients FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access" ON appointments FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access" ON messages FOR ALL USING (true) WITH CHECK (true);
