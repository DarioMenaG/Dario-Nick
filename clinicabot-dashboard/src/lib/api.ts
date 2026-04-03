/**
 * api.ts — Helper for calling the FastAPI backend
 *
 * This file provides simple functions to talk to our Python backend.
 * All API calls go through these helpers so we have one place to
 * change the backend URL, add auth headers, handle errors, etc.
 *
 * The NEXT_PUBLIC_ prefix means this env var is available in the browser.
 * Without that prefix, Next.js keeps env vars server-side only.
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

/**
 * Generic fetch wrapper that handles JSON and errors.
 */
async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(error.detail || `API error: ${res.status}`);
  }

  return res.json();
}

// ---- Clinic ----

export async function getClinic(clinicId: string) {
  return apiFetch(`/clinics/${clinicId}`);
}

// ---- Patients ----

export interface Patient {
  id: string;
  clinic_id: string;
  name: string;
  phone: string | null;
  email: string | null;
  contact_preference: string;
  language: string;
  created_at: string;
}

export async function listPatients(clinicId: string): Promise<Patient[]> {
  return apiFetch(`/patients?clinic_id=${clinicId}`);
}

export async function createPatient(data: {
  clinic_id: string;
  name: string;
  phone?: string;
  email?: string;
  contact_preference: string;
  language: string;
}): Promise<Patient> {
  return apiFetch("/patients", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// ---- Appointments ----

export interface Appointment {
  id: string;
  clinic_id: string;
  patient_id: string;
  datetime: string;
  status: string;
  reminder_24h_sent: boolean;
  reminder_2h_sent: boolean;
  notes: string | null;
  created_at: string;
  patients?: {
    name: string;
    phone: string | null;
    email: string | null;
    contact_preference: string;
  };
}

export async function listAppointments(clinicId: string): Promise<Appointment[]> {
  return apiFetch(`/appointments?clinic_id=${clinicId}`);
}

export async function getTodaysAppointments(clinicId: string): Promise<Appointment[]> {
  return apiFetch(`/appointments/today?clinic_id=${clinicId}`);
}

export async function createAppointment(data: {
  clinic_id: string;
  patient_id: string;
  datetime: string;
  notes?: string;
}): Promise<Appointment> {
  return apiFetch("/appointments", {
    method: "POST",
    body: JSON.stringify(data),
  });
}
