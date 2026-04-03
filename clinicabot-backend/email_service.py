"""
email_service.py — Resend email helpers + HTML templates

This file handles sending reminder emails through Resend.
Resend is an email API — you give it an HTML email and a recipient,
and it delivers it. Much simpler than setting up your own email server.

For email-based reminders, patients can't "reply" like WhatsApp.
Instead, we include clickable buttons (links) in the email:
  - "Confirm" → takes them to a web page that confirms the appointment
  - "Reschedule" → takes them to a page where they can pick a new time
"""

import os
import resend


def _get_client():
    """Initialize the Resend client with our API key."""
    resend.api_key = os.environ.get("RESEND_API_KEY")


def _build_reminder_html(
    patient_name: str,
    clinic_name: str,
    appointment_time: str,
    confirm_url: str,
    reschedule_url: str,
    language: str = "en",
) -> str:
    """
    Build the HTML for a reminder email.

    This creates a simple, mobile-friendly email with:
    - A greeting with the patient's name
    - The appointment details
    - Two buttons: Confirm and Reschedule

    Args:
        patient_name: The patient's first name
        clinic_name: The clinic's name
        appointment_time: Human-readable time (e.g., "Thursday, April 10 at 3:00 PM")
        confirm_url: URL the "Confirm" button links to
        reschedule_url: URL the "Reschedule" button links to
        language: "en" for English, "es" for Spanish
    """
    if language == "es":
        subject_line = f"Recordatorio de cita — {clinic_name}"
        greeting = f"Hola {patient_name},"
        body_text = f"Te recordamos que tienes una cita en <strong>{clinic_name}</strong> el <strong>{appointment_time}</strong>."
        confirm_text = "Confirmar Cita"
        reschedule_text = "Reagendar"
        footer_text = "Si necesitas ayuda, contacta directamente a la clínica."
    else:
        subject_line = f"Appointment Reminder — {clinic_name}"
        greeting = f"Hi {patient_name},"
        body_text = f"This is a reminder that you have an appointment at <strong>{clinic_name}</strong> on <strong>{appointment_time}</strong>."
        confirm_text = "Confirm Appointment"
        reschedule_text = "Reschedule"
        footer_text = "If you need help, please contact the clinic directly."

    html = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #333;">
        <div style="background: #f8f9fa; border-radius: 12px; padding: 32px; text-align: center;">
            <h2 style="color: #1a1a1a; margin-bottom: 8px;">🏥 {clinic_name}</h2>
            <p style="font-size: 16px; line-height: 1.6;">{greeting}</p>
            <p style="font-size: 16px; line-height: 1.6;">{body_text}</p>

            <div style="margin: 32px 0;">
                <a href="{confirm_url}"
                   style="display: inline-block; background: #22c55e; color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px; margin: 8px;">
                    ✓ {confirm_text}
                </a>
                <a href="{reschedule_url}"
                   style="display: inline-block; background: #f59e0b; color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px; margin: 8px;">
                    ↻ {reschedule_text}
                </a>
            </div>

            <p style="font-size: 13px; color: #888;">{footer_text}</p>
        </div>
    </body>
    </html>
    """
    return html, subject_line


async def send_reminder_email(
    to_email: str,
    patient_name: str,
    clinic_name: str,
    appointment_time: str,
    confirm_url: str,
    reschedule_url: str,
    language: str = "en",
) -> dict:
    """
    Send a reminder email to a patient via Resend.

    Args:
        to_email: Patient's email address
        patient_name: Patient's name (for the greeting)
        clinic_name: Clinic name (shown in the email)
        appointment_time: Formatted appointment time string
        confirm_url: URL for the confirm button
        reschedule_url: URL for the reschedule button
        language: "en" or "es"

    Returns:
        Resend API response with the email ID
    """
    _get_client()

    html, subject = _build_reminder_html(
        patient_name=patient_name,
        clinic_name=clinic_name,
        appointment_time=appointment_time,
        confirm_url=confirm_url,
        reschedule_url=reschedule_url,
        language=language,
    )

    # The "from" address must use a domain you've verified in Resend.
    # During development, Resend lets you send from "onboarding@resend.dev"
    params: resend.Emails.SendParams = {
        "from": "ClinicaBot <onboarding@resend.dev>",
        "to": [to_email],
        "subject": subject,
        "html": html,
    }

    response = resend.Emails.send(params)
    return response
