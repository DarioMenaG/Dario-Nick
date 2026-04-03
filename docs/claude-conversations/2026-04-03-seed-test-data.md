# 2026-04-03 — Seed Test Data for Dashboard

## Prompt 1

> Can you Create a test clinic in Supabase so the dashboard can load real data?

### Summary

Claude explored the full project structure to understand the database schema (4 tables: clinics, patients, appointments, messages) and what the dashboard pages expect to display.

The dashboard had a hardcoded `DEMO_CLINIC_ID = "demo"` — just a placeholder string that didn't match any real database record, so nothing would load.

**What was done:**

1. **Created a seed script** ([seed.py](../../clinicabot-backend/seed.py)) that inserts:
   - 1 clinic: "Clinica Dental Sonrisa" (Tijuana, Spanish, trial status)
   - 5 patients: Maria Garcia, John Smith, Ana Lopez, Roberto Mendez, Sarah Johnson (mix of English/Spanish, WhatsApp/email preferences)
   - 8 appointments: 4 today (2 confirmed, 2 scheduled), 2 past (completed + no-show), 1 past completed, 1 future scheduled

2. **Ran the seed script** — all data inserted successfully into Supabase. Clinic ID: `344bae67-1597-4fe3-aff9-3a405040d60c`

3. **Updated 4 dashboard pages** to use the real clinic UUID instead of `"demo"`:
   - `dashboard/page.tsx`
   - `appointments/page.tsx`
   - `appointments/new/page.tsx`
   - `patients/page.tsx`

4. **Verified with screenshots** — all three main pages (Dashboard, Patients, Appointments) load and display real data correctly with color-coded statuses, reminder badges, and proper formatting.
