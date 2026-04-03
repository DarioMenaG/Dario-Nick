"""
database.py — Supabase client setup

This file creates a single Supabase client that all other files import.
Think of it like opening a connection to your database that stays open
while the app is running.

We use the SECRET key (not the publishable key) because this is a backend
server — it needs full access to read/write all tables.
"""

import os
from supabase import create_client, Client

# Load the Supabase URL and secret key from environment variables.
# These come from your .env file (loaded by main.py at startup).
SUPABASE_URL = os.environ.get("SUPABASE_URL")
SUPABASE_SECRET_KEY = os.environ.get("SUPABASE_SECRET_KEY")

# Create the Supabase client — this is what we import in other files
# to talk to the database. Example: from database import supabase
supabase: Client = create_client(SUPABASE_URL, SUPABASE_SECRET_KEY)
