"""
models.py — Pydantic models for request/response validation

Pydantic models define the "shape" of data flowing in and out of our API.
When someone sends a request to our endpoint, FastAPI uses these models
to validate the data — if something is missing or the wrong type,
it automatically returns a helpful error message.

Think of these like forms: they define what fields are required and what
type each field should be (text, number, date, etc.).
"""

from pydantic import BaseModel
from typing import Optional
from datetime import datetime


# ---- Request Models (data coming IN to our API) ----

class PatientCreate(BaseModel):
    """Data needed to create a new patient."""
    clinic_id: str
    name: str
    phone: Optional[str] = None       # WhatsApp number (optional if email-only)
    email: Optional[str] = None       # Email address (optional if WhatsApp-only)
    contact_preference: str = "both"  # "whatsapp", "email", or "both"
    language: str = "en"              # "en" or "es"


class AppointmentCreate(BaseModel):
    """Data needed to create a new appointment."""
    clinic_id: str
    patient_id: str
    datetime: datetime                # When the appointment is scheduled
    notes: Optional[str] = None       # Optional notes about the appointment


class WhatsAppWebhook(BaseModel):
    """
    Incoming webhook payload from Meta's WhatsApp Cloud API.
    This is what Meta sends us when a patient sends a WhatsApp message.
    The structure is nested — Meta wraps the actual message in several layers.
    We'll parse the important parts in our webhook handler.
    """
    object: str
    entry: list


# ---- Response Models (data going OUT from our API) ----

class PatientResponse(BaseModel):
    """What we return when someone asks for patient data."""
    id: str
    clinic_id: str
    name: str
    phone: Optional[str] = None
    email: Optional[str] = None
    contact_preference: str
    language: str
    created_at: str


class AppointmentResponse(BaseModel):
    """What we return when someone asks for appointment data."""
    id: str
    clinic_id: str
    patient_id: str
    datetime: str
    status: str
    reminder_24h_sent: bool
    reminder_2h_sent: bool
    notes: Optional[str] = None
    created_at: str


class MessageResponse(BaseModel):
    """What we return when someone asks for message history."""
    id: str
    appointment_id: Optional[str] = None
    patient_id: str
    channel: str           # "whatsapp" or "email"
    direction: str         # "inbound" or "outbound"
    content: str
    message_type: str
    external_message_id: Optional[str] = None
    created_at: str
