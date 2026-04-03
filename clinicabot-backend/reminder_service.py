"""
reminder_service.py — Cron logic for sending reminders

This file runs on a schedule (every 15 minutes) and checks:
  1. Are there any appointments in the next 24 hours that haven't
     gotten a 24h reminder yet? → Send one.
  2. Are there any appointments in the next 2 hours that haven't
     gotten a 2h reminder yet? → Send one.

It uses the notification_service to actually deliver the messages,
so it doesn't need to know whether the patient prefers WhatsApp or email.

"Cron" is a term from Unix systems — it means "run this task on a schedule."
APScheduler is a Python library that handles the scheduling for us.
"""

import asyncio
from datetime import datetime, timedelta, timezone
from database import supabase
from notification_service import send_reminder


async def check_and_send_reminders():
    """
    Main reminder loop. Called every 15 minutes by the scheduler.

    Logic:
    1. Get current time in UTC
    2. Find appointments in the next 24h window where reminder_24h_sent = false
    3. Find appointments in the next 2h window where reminder_2h_sent = false
    4. Send reminders for each one
    """
    now = datetime.now(timezone.utc)
    print(f"[{now.isoformat()}] Checking for reminders to send...")

    # --- 24-hour reminders ---
    # Find appointments between 23h and 25h from now
    # (we use a window so we don't miss any if the cron runs slightly late)
    window_24h_start = now + timedelta(hours=23)
    window_24h_end = now + timedelta(hours=25)

    appointments_24h = supabase.table("appointments").select("id").eq(
        "reminder_24h_sent", False
    ).eq(
        "status", "scheduled"
    ).gte(
        "datetime", window_24h_start.isoformat()
    ).lte(
        "datetime", window_24h_end.isoformat()
    ).execute().data

    print(f"  Found {len(appointments_24h)} appointments needing 24h reminder")

    for apt in appointments_24h:
        try:
            result = await send_reminder(apt["id"], "24h")
            print(f"  ✓ Sent 24h reminder for appointment {apt['id']}")
        except Exception as e:
            print(f"  ✗ Failed 24h reminder for {apt['id']}: {e}")

    # --- 2-hour reminders ---
    # Find appointments between 1.5h and 2.5h from now
    window_2h_start = now + timedelta(hours=1, minutes=30)
    window_2h_end = now + timedelta(hours=2, minutes=30)

    appointments_2h = supabase.table("appointments").select("id").eq(
        "reminder_2h_sent", False
    ).eq(
        "status", "scheduled"
    ).gte(
        "datetime", window_2h_start.isoformat()
    ).lte(
        "datetime", window_2h_end.isoformat()
    ).execute().data

    # Also send 2h reminders for confirmed appointments (they still want the heads-up)
    appointments_2h_confirmed = supabase.table("appointments").select("id").eq(
        "reminder_2h_sent", False
    ).eq(
        "status", "confirmed"
    ).gte(
        "datetime", window_2h_start.isoformat()
    ).lte(
        "datetime", window_2h_end.isoformat()
    ).execute().data

    all_2h = appointments_2h + appointments_2h_confirmed
    print(f"  Found {len(all_2h)} appointments needing 2h reminder")

    for apt in all_2h:
        try:
            result = await send_reminder(apt["id"], "2h")
            print(f"  ✓ Sent 2h reminder for appointment {apt['id']}")
        except Exception as e:
            print(f"  ✗ Failed 2h reminder for {apt['id']}: {e}")

    print(f"  Reminder check complete.\n")


def run_reminder_check():
    """
    Wrapper to run the async function from the sync scheduler.
    APScheduler calls sync functions, but our send_reminder is async,
    so we need this bridge.
    """
    asyncio.run(check_and_send_reminders())
