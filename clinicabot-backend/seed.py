"""
seed.py — Insert test data into Supabase

Run this once to create a demo clinic with patients and appointments
so the dashboard has real data to display.

Usage:
    cd clinicabot-backend
    python seed.py
"""

import os
import sys
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

from dotenv import load_dotenv

# Load .env from the project root (one folder up)
load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))

from database import supabase

# Tijuana timezone — matches the clinic's timezone setting
TZ = ZoneInfo("America/Tijuana")


def seed():
    """Insert one clinic, five patients, and eight appointments."""

    # ---- Step 1: Create the clinic ----
    print("Creating test clinic...")
    clinic = (
        supabase.table("clinics")
        .insert({
            "name": "Clínica Dental Sonrisa",
            "phone": "+5216641234567",
            "language": "es",
            "timezone": "America/Tijuana",
            "subscription_status": "trial",
        })
        .execute()
    )
    clinic_id = clinic.data[0]["id"]
    print(f"  Clinic created: {clinic_id}")

    # ---- Step 2: Create patients ----
    print("Creating test patients...")
    patients_data = [
        {
            "clinic_id": clinic_id,
            "name": "María García",
            "phone": "+5216649876543",
            "email": "maria.garcia@example.com",
            "contact_preference": "both",
            "language": "es",
        },
        {
            "clinic_id": clinic_id,
            "name": "John Smith",
            "phone": "+16195551234",
            "email": "john.smith@example.com",
            "contact_preference": "email",
            "language": "en",
        },
        {
            "clinic_id": clinic_id,
            "name": "Ana López",
            "phone": "+5216645559999",
            "email": None,
            "contact_preference": "whatsapp",
            "language": "es",
        },
        {
            "clinic_id": clinic_id,
            "name": "Roberto Méndez",
            "phone": "+5216647778888",
            "email": "roberto.m@example.com",
            "contact_preference": "both",
            "language": "es",
        },
        {
            "clinic_id": clinic_id,
            "name": "Sarah Johnson",
            "phone": "+16195559876",
            "email": "sarah.j@example.com",
            "contact_preference": "email",
            "language": "en",
        },
    ]

    patients = supabase.table("patients").insert(patients_data).execute()
    patient_ids = [p["id"] for p in patients.data]
    print(f"  {len(patient_ids)} patients created")

    # ---- Step 3: Create appointments ----
    # We'll make some for today so the dashboard page shows data,
    # plus some past and future ones for the full appointments list.
    print("Creating test appointments...")

    now = datetime.now(TZ)
    today_9am = now.replace(hour=9, minute=0, second=0, microsecond=0)

    appointments_data = [
        # --- Today's appointments (show up on the dashboard) ---
        {
            "clinic_id": clinic_id,
            "patient_id": patient_ids[0],  # María
            "datetime": (today_9am).isoformat(),
            "status": "confirmed",
            "reminder_24h_sent": True,
            "reminder_2h_sent": True,
            "notes": "Limpieza dental / Teeth cleaning",
        },
        {
            "clinic_id": clinic_id,
            "patient_id": patient_ids[1],  # John
            "datetime": (today_9am + timedelta(hours=1)).isoformat(),
            "status": "scheduled",
            "reminder_24h_sent": True,
            "reminder_2h_sent": False,
            "notes": "Crown fitting",
        },
        {
            "clinic_id": clinic_id,
            "patient_id": patient_ids[2],  # Ana
            "datetime": (today_9am + timedelta(hours=2, minutes=30)).isoformat(),
            "status": "confirmed",
            "reminder_24h_sent": True,
            "reminder_2h_sent": True,
            "notes": "Revisión general / General checkup",
        },
        {
            "clinic_id": clinic_id,
            "patient_id": patient_ids[3],  # Roberto
            "datetime": (today_9am + timedelta(hours=4)).isoformat(),
            "status": "scheduled",
            "reminder_24h_sent": False,
            "reminder_2h_sent": False,
            "notes": "Consulta inicial / Initial consultation",
        },
        # --- Past appointments ---
        {
            "clinic_id": clinic_id,
            "patient_id": patient_ids[4],  # Sarah
            "datetime": (today_9am - timedelta(days=3)).isoformat(),
            "status": "completed",
            "reminder_24h_sent": True,
            "reminder_2h_sent": True,
            "notes": "Wisdom tooth extraction",
        },
        {
            "clinic_id": clinic_id,
            "patient_id": patient_ids[0],  # María (return visit)
            "datetime": (today_9am - timedelta(days=7)).isoformat(),
            "status": "completed",
            "reminder_24h_sent": True,
            "reminder_2h_sent": True,
            "notes": "Empaste / Filling",
        },
        {
            "clinic_id": clinic_id,
            "patient_id": patient_ids[1],  # John (missed one)
            "datetime": (today_9am - timedelta(days=1)).isoformat(),
            "status": "no_show",
            "reminder_24h_sent": True,
            "reminder_2h_sent": True,
            "notes": "Root canal consultation",
        },
        # --- Future appointment ---
        {
            "clinic_id": clinic_id,
            "patient_id": patient_ids[4],  # Sarah (follow-up)
            "datetime": (today_9am + timedelta(days=5)).isoformat(),
            "status": "scheduled",
            "reminder_24h_sent": False,
            "reminder_2h_sent": False,
            "notes": "Follow-up checkup",
        },
    ]

    appointments = (
        supabase.table("appointments").insert(appointments_data).execute()
    )
    print(f"  {len(appointments.data)} appointments created")

    # ---- Done! ----
    print()
    print("=" * 50)
    print("Seed data created successfully!")
    print(f"Clinic ID: {clinic_id}")
    print(f"Clinic name: Clínica Dental Sonrisa")
    print(f"Patients: {len(patient_ids)}")
    print(f"Appointments: {len(appointments.data)}")
    print("=" * 50)
    print()
    print(f"Update your dashboard DEMO_CLINIC_ID to: \"{clinic_id}\"")

    return clinic_id


if __name__ == "__main__":
    try:
        clinic_id = seed()
    except Exception as e:
        print(f"Error: {e}", file=sys.stderr)
        sys.exit(1)
