"""
whatsapp.py — WhatsApp Cloud API helpers

This file handles sending and receiving WhatsApp messages through
Meta's Cloud API. When the reminder engine needs to send a message,
it calls functions in this file.

How WhatsApp Business API works:
1. You create "message templates" in Meta's dashboard (pre-approved messages)
2. To START a conversation, you must use a template (Meta requires this)
3. Once the patient replies, you can send free-form messages for 24 hours
4. After 24 hours of no reply, you need a template again

Templates have placeholders like {{1}}, {{2}} that get filled in with
the patient's name, clinic name, appointment time, etc.
"""

import os
import httpx

# Meta's WhatsApp Cloud API base URL
WHATSAPP_API_URL = "https://graph.facebook.com/v21.0"


def get_headers() -> dict:
    """Build the authorization headers for Meta's API."""
    token = os.environ.get("WHATSAPP_ACCESS_TOKEN")
    return {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
    }


async def send_template_message(
    to_phone: str,
    template_name: str,
    language_code: str,
    parameters: list[str],
) -> dict:
    """
    Send a WhatsApp template message to a patient.

    Args:
        to_phone: Patient's phone number with country code (e.g., "+5216641234567")
        template_name: Name of the approved template (e.g., "reminder_24h_en")
        language_code: Template language (e.g., "en" or "es")
        parameters: List of values to fill template placeholders {{1}}, {{2}}, etc.

    Returns:
        Meta's API response as a dictionary

    Example:
        await send_template_message(
            to_phone="+5216641234567",
            template_name="reminder_24h_es",
            language_code="es",
            parameters=["Maria", "Dental Baja", "3:00 PM"]
        )
        # Sends: "Hola Maria, te recordamos tu cita en Dental Baja mañana a las 3:00 PM..."
    """
    phone_number_id = os.environ.get("WHATSAPP_PHONE_NUMBER_ID")

    # Build the template components — this is the format Meta expects
    components = []
    if parameters:
        components.append({
            "type": "body",
            "parameters": [
                {"type": "text", "text": param} for param in parameters
            ],
        })

    payload = {
        "messaging_product": "whatsapp",
        "to": to_phone,
        "type": "template",
        "template": {
            "name": template_name,
            "language": {"code": language_code},
            "components": components,
        },
    }

    async with httpx.AsyncClient() as client:
        response = await client.post(
            f"{WHATSAPP_API_URL}/{phone_number_id}/messages",
            headers=get_headers(),
            json=payload,
        )
        return response.json()


async def send_text_message(to_phone: str, text: str) -> dict:
    """
    Send a free-form text message to a patient.
    Only works within 24 hours of their last reply (WhatsApp policy).

    Args:
        to_phone: Patient's phone number with country code
        text: The message text to send

    Returns:
        Meta's API response as a dictionary
    """
    phone_number_id = os.environ.get("WHATSAPP_PHONE_NUMBER_ID")

    payload = {
        "messaging_product": "whatsapp",
        "to": to_phone,
        "type": "text",
        "text": {"body": text},
    }

    async with httpx.AsyncClient() as client:
        response = await client.post(
            f"{WHATSAPP_API_URL}/{phone_number_id}/messages",
            headers=get_headers(),
            json=payload,
        )
        return response.json()


def parse_incoming_message(payload: dict) -> dict | None:
    """
    Extract the important parts from Meta's webhook payload.

    Meta sends a deeply nested structure. This function digs into it
    and returns a simple dictionary with just what we need:
    - from_phone: who sent the message
    - message_id: Meta's unique ID for this message
    - text: what they said
    - timestamp: when they sent it

    Returns None if the payload doesn't contain an actual message
    (Meta also sends delivery receipts, status updates, etc.).
    """
    try:
        entry = payload.get("entry", [{}])[0]
        changes = entry.get("changes", [{}])[0]
        value = changes.get("value", {})
        messages = value.get("messages", [])

        if not messages:
            return None  # Not an actual message (might be a status update)

        message = messages[0]
        contact = value.get("contacts", [{}])[0]

        return {
            "from_phone": message.get("from"),
            "message_id": message.get("id"),
            "text": message.get("text", {}).get("body", ""),
            "timestamp": message.get("timestamp"),
            "contact_name": contact.get("profile", {}).get("name", ""),
        }
    except (IndexError, KeyError):
        return None
