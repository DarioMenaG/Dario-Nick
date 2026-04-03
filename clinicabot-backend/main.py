"""
main.py — FastAPI application entry point

This is the heart of the ClinicaBot backend. It defines all the API
endpoints (URLs) that our system responds to:

  - Webhook endpoints: receive messages from WhatsApp
  - CRUD endpoints: create/read patients and appointments
  - Confirmation endpoints: handle email confirm/reschedule clicks
  - Health check: verify the server is running

To run locally:
  cd clinicabot-backend
  pip install -r requirements.txt
  uvicorn main:app --reload

The --reload flag means it restarts automatically when you save a file.
"""

import os
from contextlib import asynccontextmanager
from dotenv import load_dotenv

# Load environment variables from .env file BEFORE importing other modules.
# This is important because database.py reads env vars when it's imported.
load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))

from fastapi import FastAPI, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from apscheduler.schedulers.background import BackgroundScheduler

from database import supabase
from models import PatientCreate, AppointmentCreate, WhatsAppWebhook
from whatsapp import parse_incoming_message
from notification_service import send_reminder
from reminder_service import run_reminder_check


# --- Scheduler Setup ---
# This runs the reminder check every 15 minutes in the background
scheduler = BackgroundScheduler()
scheduler.add_job(run_reminder_check, "interval", minutes=15)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Lifespan events — code that runs when the server starts and stops.
    We start the reminder scheduler on startup and stop it on shutdown.
    """
    scheduler.start()
    print("✓ Reminder scheduler started (runs every 15 minutes)")
    yield
    scheduler.shutdown()
    print("✗ Reminder scheduler stopped")


# --- Create the FastAPI app ---
app = FastAPI(
    title="ClinicaBot API",
    description="AI-powered appointment reminders for private clinics",
    version="0.1.0",
    lifespan=lifespan,
)

# Allow the Next.js dashboard (on a different domain) to call our API.
# CORS = Cross-Origin Resource Sharing — a browser security feature.
# Without this, the browser would block the dashboard from making requests.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, restrict this to your Vercel domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =====================
# Health Check
# =====================

@app.get("/")
def health_check():
    """Simple endpoint to verify the server is running."""
    return {"status": "ok", "service": "ClinicaBot API"}


# =====================
# Patient Endpoints
# =====================

@app.post("/patients")
def create_patient(patient: PatientCreate):
    """
    Create a new patient for a clinic.

    Example request body:
    {
        "clinic_id": "abc-123",
        "name": "Maria Garcia",
        "phone": "+5216641234567",
        "email": "maria@gmail.com",
        "contact_preference": "both",
        "language": "es"
    }
    """
    result = supabase.table("patients").insert(patient.model_dump()).execute()
    return result.data[0]


@app.get("/patients")
def list_patients(clinic_id: str = Query(..., description="The clinic's UUID")):
    """List all patients for a specific clinic."""
    result = supabase.table("patients").select("*").eq(
        "clinic_id", clinic_id
    ).order("created_at", desc=True).execute()
    return result.data


# =====================
# Appointment Endpoints
# =====================

@app.post("/appointments")
def create_appointment(appointment: AppointmentCreate):
    """
    Create a new appointment.

    Example request body:
    {
        "clinic_id": "abc-123",
        "patient_id": "def-456",
        "datetime": "2026-04-10T15:00:00-07:00",
        "notes": "Teeth cleaning"
    }
    """
    data = appointment.model_dump()
    data["datetime"] = data["datetime"].isoformat()
    data["status"] = "scheduled"
    result = supabase.table("appointments").insert(data).execute()
    return result.data[0]


@app.get("/appointments")
def list_appointments(clinic_id: str = Query(..., description="The clinic's UUID")):
    """List all appointments for a specific clinic, newest first."""
    result = supabase.table("appointments").select(
        "*, patients(name, phone, email, contact_preference)"
    ).eq(
        "clinic_id", clinic_id
    ).order("datetime", desc=True).execute()
    return result.data


@app.get("/appointments/today")
def todays_appointments(clinic_id: str = Query(..., description="The clinic's UUID")):
    """Get today's appointments for the dashboard view."""
    from datetime import datetime, timedelta, timezone

    # Get the clinic's timezone (default to Tijuana)
    clinic = supabase.table("clinics").select("timezone").eq(
        "id", clinic_id
    ).single().execute().data

    now = datetime.now(timezone.utc)
    start_of_day = now.replace(hour=0, minute=0, second=0, microsecond=0)
    end_of_day = start_of_day + timedelta(days=1)

    result = supabase.table("appointments").select(
        "*, patients(name, phone, email, contact_preference)"
    ).eq(
        "clinic_id", clinic_id
    ).gte(
        "datetime", start_of_day.isoformat()
    ).lt(
        "datetime", end_of_day.isoformat()
    ).order("datetime").execute()

    return result.data


# =====================
# WhatsApp Webhook
# =====================

@app.get("/webhook/whatsapp")
def verify_whatsapp_webhook(
    hub_mode: str = Query(None, alias="hub.mode"),
    hub_verify_token: str = Query(None, alias="hub.verify_token"),
    hub_challenge: str = Query(None, alias="hub.challenge"),
):
    """
    WhatsApp webhook verification endpoint.

    When you register your webhook URL in Meta's dashboard, Meta sends
    a GET request with a challenge token. We verify it matches our
    WHATSAPP_VERIFY_TOKEN and echo back the challenge to prove we own the URL.
    """
    verify_token = os.environ.get("WHATSAPP_VERIFY_TOKEN")

    if hub_mode == "subscribe" and hub_verify_token == verify_token:
        return int(hub_challenge)

    raise HTTPException(status_code=403, detail="Verification failed")


@app.post("/webhook/whatsapp")
async def receive_whatsapp_message(payload: dict):
    """
    Receive incoming WhatsApp messages from patients.

    When a patient sends a message, Meta forwards it here.
    We parse it and handle based on content:
    - "CONFIRM" / "CONFIRMAR" / "yes" / "si" → confirm their appointment
    - "RESCHEDULE" / "REAGENDAR" → start reschedule flow
    - Anything else → log it for now (AI conversation in Phase 4)
    """
    message = parse_incoming_message(payload)

    if not message:
        return {"status": "ok"}  # Not an actual message, just a status update

    from_phone = message["from_phone"]
    text = message["text"].strip().lower()

    # Find the patient by phone number
    patient_result = supabase.table("patients").select("*").eq(
        "phone", f"+{from_phone}"
    ).execute().data

    if not patient_result:
        print(f"  Unknown phone number: {from_phone}")
        return {"status": "ok"}

    patient = patient_result[0]

    # Find their most recent upcoming appointment
    from datetime import datetime, timezone
    now = datetime.now(timezone.utc)

    upcoming = supabase.table("appointments").select("*").eq(
        "patient_id", patient["id"]
    ).gte(
        "datetime", now.isoformat()
    ).order("datetime").limit(1).execute().data

    if not upcoming:
        print(f"  No upcoming appointment for patient {patient['name']}")
        return {"status": "ok"}

    appointment = upcoming[0]

    # Log the inbound message
    supabase.table("messages").insert({
        "appointment_id": appointment["id"],
        "patient_id": patient["id"],
        "channel": "whatsapp",
        "direction": "inbound",
        "content": message["text"],
        "message_type": "other",
        "external_message_id": message["message_id"],
    }).execute()

    # Handle confirmation keywords
    confirm_keywords = {"confirm", "confirmar", "yes", "si", "sí", "ok", "confirmed"}
    reschedule_keywords = {"reschedule", "reagendar", "change", "cambiar", "cancel"}

    if text in confirm_keywords:
        supabase.table("appointments").update(
            {"status": "confirmed"}
        ).eq("id", appointment["id"]).execute()

        # Send confirmation reply
        from whatsapp import send_text_message
        if patient["language"] == "es":
            reply = f"✓ ¡Perfecto, {patient['name']}! Tu cita está confirmada."
        else:
            reply = f"✓ Great, {patient['name']}! Your appointment is confirmed."
        await send_text_message(f"+{from_phone}", reply)

    elif text in reschedule_keywords:
        supabase.table("appointments").update(
            {"status": "rescheduled"}
        ).eq("id", appointment["id"]).execute()

        # For now, send a simple reply. Phase 4 adds AI-powered rescheduling.
        from whatsapp import send_text_message
        if patient["language"] == "es":
            reply = "Entendido. Por favor llama a la clínica para reagendar tu cita."
        else:
            reply = "Understood. Please call the clinic to reschedule your appointment."
        await send_text_message(f"+{from_phone}", reply)

    return {"status": "ok"}


# =====================
# Email Confirmation Endpoints
# =====================

@app.get("/confirm/{appointment_id}")
def confirm_via_email(appointment_id: str):
    """
    Handle the "Confirm" button click from a reminder email.

    When a patient clicks the green "Confirm Appointment" button in their
    email, it opens this URL in their browser. We update the appointment
    status and show them a simple confirmation page.
    """
    # Look up the appointment
    result = supabase.table("appointments").select("*, patients(name, language)").eq(
        "id", appointment_id
    ).single().execute()

    if not result.data:
        raise HTTPException(status_code=404, detail="Appointment not found")

    appointment = result.data

    # Update status to confirmed
    supabase.table("appointments").update(
        {"status": "confirmed"}
    ).eq("id", appointment_id).execute()

    # Log the confirmation
    supabase.table("messages").insert({
        "appointment_id": appointment_id,
        "patient_id": appointment["patient_id"],
        "channel": "email",
        "direction": "inbound",
        "content": "Confirmed via email link",
        "message_type": "confirmation",
    }).execute()

    # Return a simple HTML confirmation page
    name = appointment["patients"]["name"]
    lang = appointment["patients"]["language"]

    if lang == "es":
        html = f"""
        <html><body style="font-family: sans-serif; text-align: center; padding: 60px;">
            <h1>✓ ¡Cita Confirmada!</h1>
            <p>Gracias, {name}. Tu cita ha sido confirmada.</p>
        </body></html>
        """
    else:
        html = f"""
        <html><body style="font-family: sans-serif; text-align: center; padding: 60px;">
            <h1>✓ Appointment Confirmed!</h1>
            <p>Thank you, {name}. Your appointment has been confirmed.</p>
        </body></html>
        """

    from fastapi.responses import HTMLResponse
    return HTMLResponse(content=html)


@app.get("/reschedule/{appointment_id}")
def reschedule_via_email(appointment_id: str):
    """
    Handle the "Reschedule" button click from a reminder email.

    For MVP, this shows a simple page asking them to call the clinic.
    Phase 4 will replace this with an AI-powered rescheduling form.
    """
    result = supabase.table("appointments").select(
        "*, patients(name, language), clinics(name, phone)"
    ).eq(
        "id", appointment_id
    ).single().execute()

    if not result.data:
        raise HTTPException(status_code=404, detail="Appointment not found")

    appointment = result.data
    patient_name = appointment["patients"]["name"]
    clinic_name = appointment["clinics"]["name"]
    clinic_phone = appointment["clinics"]["phone"]
    lang = appointment["patients"]["language"]

    # Mark as needing reschedule
    supabase.table("appointments").update(
        {"status": "rescheduled"}
    ).eq("id", appointment_id).execute()

    if lang == "es":
        html = f"""
        <html><body style="font-family: sans-serif; text-align: center; padding: 60px;">
            <h1>↻ Reagendar Cita</h1>
            <p>Hola {patient_name}, para reagendar tu cita, por favor contacta a {clinic_name}:</p>
            <p style="font-size: 24px;"><a href="https://wa.me/{clinic_phone}">{clinic_phone}</a></p>
        </body></html>
        """
    else:
        html = f"""
        <html><body style="font-family: sans-serif; text-align: center; padding: 60px;">
            <h1>↻ Reschedule Appointment</h1>
            <p>Hi {patient_name}, to reschedule your appointment, please contact {clinic_name}:</p>
            <p style="font-size: 24px;"><a href="https://wa.me/{clinic_phone}">{clinic_phone}</a></p>
        </body></html>
        """

    from fastapi.responses import HTMLResponse
    return HTMLResponse(content=html)
