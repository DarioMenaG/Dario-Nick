"""
test_email.py — Send a single test reminder email

Usage:
    cd clinicabot-backend
    python test_email.py
"""

import os
import asyncio
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))

from email_service import send_reminder_email


async def main():
    print("Sending test reminder email...")
    result = await send_reminder_email(
        to_email="nwagner@learningjourneyai.com",
        patient_name="Dario",
        clinic_name="Clínica Dental Sonrisa",
        appointment_time="April 4, 2026 at 10:00 AM",
        confirm_url="https://clinicabot-backend-production.up.railway.app/confirm/test",
        reschedule_url="https://clinicabot-backend-production.up.railway.app/reschedule/test",
        language="en",
    )
    print(f"Result: {result}")
    print("Check your inbox!")


if __name__ == "__main__":
    asyncio.run(main())
