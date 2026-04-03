"""
notification_service.py — Unified notification routing

This is the "traffic controller" for reminders. Instead of the reminder
engine needing to know HOW to send WhatsApp vs email, it just calls
send_reminder() and this file figures out the right channel based on
the patient's contact_preference setting.

Flow:
  reminder_service.py → notification_service.py → whatsapp.py OR email_service.py

This pattern is called the "Strategy Pattern" — one interface,
multiple implementations behind the scenes.
"""

from database import supabase
from whatsapp import send_template_message
from email_service import send_reminder_email


async def send_reminder(
    appointment_id: str,
    reminder_type: str,  # "24h" or "2h"
) -> dict:
    """
    Send a reminder for an appointment through the patient's preferred channel(s).

    This function:
    1. Looks up the appointment, patient, and clinic from the database
    2. Checks the patient's contact_preference
    3. Sends via WhatsApp, email, or both
    4. Logs each message in the messages table

    Args:
        appointment_id: The UUID of the appointment
        reminder_type: "24h" for day-before reminder, "2h" for same-day

    Returns:
        Dictionary with results from each channel that was used
    """
    # Step 1: Fetch the appointment details
    appointment = supabase.table("appointments").select("*").eq(
        "id", appointment_id
    ).single().execute().data

    # Step 2: Fetch the patient's info (name, phone, email, preference)
    patient = supabase.table("patients").select("*").eq(
        "id", appointment["patient_id"]
    ).single().execute().data

    # Step 3: Fetch the clinic's info (name, for the message)
    clinic = supabase.table("clinics").select("*").eq(
        "id", appointment["clinic_id"]
    ).single().execute().data

    # Step 4: Format the appointment time nicely
    from datetime import datetime
    apt_dt = datetime.fromisoformat(appointment["datetime"])
    if patient["language"] == "es":
        time_str = apt_dt.strftime("%d/%m/%Y a las %H:%M")
    else:
        time_str = apt_dt.strftime("%B %d, %Y at %I:%M %p")

    results = {}
    preference = patient["contact_preference"]
    message_type = f"reminder_{reminder_type}"

    # Step 5: Send via WhatsApp if preferred
    if preference in ("whatsapp", "both") and patient.get("phone"):
        template_name = f"reminder_{reminder_type}_{patient['language']}"
        wa_result = await send_template_message(
            to_phone=patient["phone"],
            template_name=template_name,
            language_code=patient["language"],
            parameters=[patient["name"], clinic["name"], time_str],
        )
        results["whatsapp"] = wa_result

        # Log the outbound WhatsApp message
        _log_message(
            appointment_id=appointment_id,
            patient_id=patient["id"],
            channel="whatsapp",
            content=f"Reminder ({reminder_type}): {clinic['name']} - {time_str}",
            message_type=message_type,
            external_id=wa_result.get("messages", [{}])[0].get("id"),
        )

    # Step 6: Send via email if preferred
    if preference in ("email", "both") and patient.get("email"):
        # Build confirmation/reschedule URLs
        # These point to our FastAPI endpoints that handle the action
        base_url = _get_base_url()
        confirm_url = f"{base_url}/confirm/{appointment_id}"
        reschedule_url = f"{base_url}/reschedule/{appointment_id}"

        email_result = await send_reminder_email(
            to_email=patient["email"],
            patient_name=patient["name"],
            clinic_name=clinic["name"],
            appointment_time=time_str,
            confirm_url=confirm_url,
            reschedule_url=reschedule_url,
            language=patient["language"],
        )
        results["email"] = email_result

        # Log the outbound email
        _log_message(
            appointment_id=appointment_id,
            patient_id=patient["id"],
            channel="email",
            content=f"Reminder email ({reminder_type}): {clinic['name']} - {time_str}",
            message_type=message_type,
            external_id=email_result.get("id"),
        )

    # Step 7: Mark the reminder as sent on the appointment
    flag_field = f"reminder_{reminder_type}_sent"
    supabase.table("appointments").update(
        {flag_field: True}
    ).eq("id", appointment_id).execute()

    return results


def _log_message(
    appointment_id: str,
    patient_id: str,
    channel: str,
    content: str,
    message_type: str,
    external_id: str = None,
):
    """Save a record of the sent message to the messages table."""
    supabase.table("messages").insert({
        "appointment_id": appointment_id,
        "patient_id": patient_id,
        "channel": channel,
        "direction": "outbound",
        "content": content,
        "message_type": message_type,
        "external_message_id": external_id,
    }).execute()


def _get_base_url() -> str:
    """
    Get the base URL of our API server.
    In production this will be the Railway URL.
    Locally it's http://localhost:8000.
    """
    import os
    return os.environ.get("API_BASE_URL", "http://localhost:8000")
