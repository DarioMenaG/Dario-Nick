# ClinicaBot - Implementation Plan

## Context

Private clinics in Tijuana serving medical tourism patients (dental, cosmetic, bariatric) lose $28,800 USD/year per dentist due to 25-35% no-show rates. Receptionists manually call patients to confirm appointments, and post-visit follow-up rarely happens. ClinicaBot is an AI-powered WhatsApp assistant that automates appointment reminders, handles rescheduling via conversational AI, and gives clinics a real-time dashboard. This MVP focuses on **reminders only** — the simplest, highest-ROI feature.

---

## Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| Frontend | Next.js on Vercel | Clinic dashboard — view appointments, confirmation status |
| Backend | Python + FastAPI on Railway | API server, WhatsApp webhooks, cron jobs, AI logic |
| Database | Supabase (PostgreSQL) | Appointments, patients, clinics, message logs |
| Messaging (WhatsApp) | Meta WhatsApp Business API | Send/receive patient messages via WhatsApp |
| Messaging (Email) | Resend | Send appointment reminder emails as an alternative to WhatsApp |
| AI | Claude (Anthropic) | Understand free-text reschedule requests in Spanish/English |
| Billing | Stripe | Monthly clinic subscriptions |

### Architecture Diagram

```
[Patient's WhatsApp]          [Patient's Email]
       |  ^                        |  ^
       v  |                        v  |
[Meta WhatsApp Cloud API]      [Resend API]
       |  ^                        |  ^
       v  |                        v  |
       +--------- MERGE -----------+
                   |
          [FastAPI Backend — Railway]
           |    |    |    |
           v    v    v    v
         [Supabase] [Claude AI] [Stripe] [Cron Scheduler]
           ^
           |
         [Next.js Dashboard — Vercel]
```

---

## Database Schema (Supabase)

### `clinics`
- `id` (uuid, PK)
- `name` (text) — e.g., "Dental Baja Clinic"
- `phone` (text) — clinic WhatsApp number
- `language` (text) — default language: "es" or "en"
- `timezone` (text) — e.g., "America/Tijuana"
- `stripe_customer_id` (text, nullable)
- `subscription_status` (text) — "trial", "active", "cancelled"
- `created_at` (timestamptz)

### `patients`
- `id` (uuid, PK)
- `clinic_id` (uuid, FK → clinics)
- `name` (text)
- `phone` (text, nullable) — WhatsApp number with country code
- `email` (text, nullable) — patient email address
- `contact_preference` (text) — "whatsapp", "email", or "both"
- `language` (text) — "es" or "en"
- `created_at` (timestamptz)

### `appointments`
- `id` (uuid, PK)
- `clinic_id` (uuid, FK → clinics)
- `patient_id` (uuid, FK → patients)
- `datetime` (timestamptz) — appointment date/time
- `status` (text) — "scheduled", "confirmed", "rescheduled", "cancelled", "no_show", "completed"
- `reminder_24h_sent` (boolean, default false)
- `reminder_2h_sent` (boolean, default false)
- `notes` (text, nullable)
- `created_at` (timestamptz)

### `messages`
- `id` (uuid, PK)
- `appointment_id` (uuid, FK → appointments, nullable)
- `patient_id` (uuid, FK → patients)
- `channel` (text) — "whatsapp" or "email"
- `direction` (text) — "inbound" or "outbound"
- `content` (text)
- `message_type` (text) — "reminder_24h", "reminder_2h", "confirmation", "reschedule", "other"
- `external_message_id` (text, nullable) — WhatsApp message ID or Resend email ID
- `created_at` (timestamptz)

---

## Build Phases

### Phase 1: Project Setup & Database
**What**: Scaffold both projects, set up Supabase, configure environment variables.

1. Create `clinicabot-backend/` (FastAPI project)
   - `main.py` — FastAPI app entry point
   - `models.py` — Pydantic models for request/response
   - `database.py` — Supabase client setup
   - `requirements.txt` — fastapi, uvicorn, supabase, anthropic, stripe, httpx
2. Create `clinicabot-dashboard/` (Next.js project via `npx create-next-app`)
3. Create Supabase project + run table creation SQL
4. Set up environment variables for both projects

**Deliverable**: Both projects running locally, Supabase tables created.

---

### Phase 2: Messaging Setup (WhatsApp + Email)
**What**: Set up both messaging channels — Meta WhatsApp Business API and Resend for email.

#### 2A: WhatsApp (Meta Business API)
1. Create Meta Business account + WhatsApp Business app
2. Get a test phone number (Meta provides one for free in sandbox)
3. Create WhatsApp message templates (these need Meta approval):
   - `reminder_24h_en`: "Hi {{1}}, this is a reminder that you have an appointment at {{2}} tomorrow at {{3}}. Reply CONFIRM or RESCHEDULE."
   - `reminder_24h_es`: "Hola {{1}}, te recordamos tu cita en {{2}} manana a las {{3}}. Responde CONFIRMAR o REAGENDAR."
   - `reminder_2h_en` / `reminder_2h_es`: Similar, "in 2 hours"
4. Build FastAPI endpoints:
   - `POST /webhook/whatsapp` — receives incoming messages from Meta
   - `GET /webhook/whatsapp` — Meta verification endpoint
   - Helper function: `send_whatsapp_message(phone, template, params)`

#### 2B: Email (Resend)
1. Create Resend account, verify a sending domain (e.g., `notifications@clinicabot.com`)
2. Build email templates (HTML):
   - `reminder_24h` — bilingual appointment reminder with Confirm / Reschedule buttons
   - `reminder_2h` — bilingual "your appointment is in 2 hours" with Confirm button
   - Responsive design (many patients check email on mobile)
3. Build FastAPI endpoints:
   - Helper function: `send_reminder_email(email, template, params)`
   - `GET /confirm/{appointment_id}` — landing page when patient clicks "Confirm" in email
   - `GET /reschedule/{appointment_id}` — landing page when patient clicks "Reschedule" in email
4. Email confirmation flow: since email isn't conversational like WhatsApp, confirmation/reschedule happens via clickable links that lead to a simple web page

#### 2C: Unified Notification Service
- Build `notification_service.py` — a single interface that checks the patient's `contact_preference` and routes to the correct channel:
  - `"whatsapp"` → sends via WhatsApp
  - `"email"` → sends via Resend
  - `"both"` → sends via both channels

**Deliverable**: Can send a test reminder via WhatsApp AND email, receive confirmations from both.

---

### Phase 3: Reminder Engine
**What**: Cron job that checks upcoming appointments and sends reminders.

1. Build `reminder_service.py`:
   - Query Supabase for appointments in next 24h where `reminder_24h_sent = false`
   - Query for appointments in next 2h where `reminder_2h_sent = false`
   - For each appointment, call the unified notification service (checks patient's `contact_preference` → sends via WhatsApp, email, or both)
   - Update `reminder_*_sent` flags
2. Set up a scheduled task (Railway cron or APScheduler) to run every 15 minutes
3. Build confirmation handler:
   - When patient replies "CONFIRM" / "CONFIRMAR" / "yes" / "si" → update appointment status to "confirmed"
   - When patient replies "RESCHEDULE" / "REAGENDAR" / "change" / "cambiar" → trigger reschedule flow (Phase 4)

**Deliverable**: Reminders automatically sent, confirmations tracked.

---

### Phase 4: AI-Powered Reschedule Flow
**What**: Use Claude to understand free-text reschedule requests and offer available slots.

1. Build `ai_conversation.py`:
   - When patient wants to reschedule, Claude interprets their message
   - Example: "no puedo ese dia, y el jueves?" → Claude extracts intent (reschedule to Thursday)
   - Look up available slots for that day
   - Reply with options: "We have openings Thursday at 10am, 2pm, or 4pm. Which works?"
2. Conversation state management:
   - Track conversation state in `messages` table
   - States: `awaiting_confirmation`, `awaiting_reschedule_date`, `awaiting_slot_selection`
3. Claude system prompt:
   - Bilingual (respond in patient's language)
   - Extract: desired date, time preference, urgency
   - Keep responses short and friendly (WhatsApp style)

**Deliverable**: Patient can reschedule in natural language in Spanish or English.

---

### Phase 5: Clinic Dashboard (Next.js)
**What**: Simple web dashboard for clinics to manage appointments.

1. Pages:
   - `/login` — clinic login (Supabase Auth)
   - `/dashboard` — today's appointments with status (confirmed/pending/no-show)
   - `/appointments` — full appointment list with filters
   - `/appointments/new` — add new appointment (patient name, phone/email, contact preference, date/time)
   - `/patients` — patient list
2. Features:
   - Real-time status updates (Supabase realtime)
   - Color-coded status: green = confirmed, yellow = pending, red = no-show
   - Simple stats: confirmation rate, no-show rate
3. Bilingual UI: toggle between Spanish/English

**Deliverable**: Clinic staff can add appointments and see live confirmation status.

---

### Phase 6: Stripe Billing
**What**: Monthly subscription for clinics.

1. Stripe products:
   - Solo ($60 USD/mo)
   - Small Clinic ($125 USD/mo)
   - Multi-specialty ($250 USD/mo)
2. Build:
   - `/api/billing/checkout` — create Stripe checkout session
   - `/api/billing/webhook` — handle subscription events
   - `/billing` page in dashboard — manage subscription
3. Trial: 14-day free trial for new clinics

**Deliverable**: Clinics can subscribe and manage billing.

---

## MVP Definition (What We Build First)

**Phases 1-3 are the true MVP.** This gets a working product:
- Clinic adds appointments via Supabase dashboard (no custom UI yet)
- Reminders go out automatically via WhatsApp
- Patients can confirm by replying

**Then layer on**: Phase 4 (AI reschedule) → Phase 5 (Dashboard) → Phase 6 (Billing)

---

## Key Files to Create

```
clinicabot-backend/
  main.py                # FastAPI app, webhook endpoints
  database.py            # Supabase client
  models.py              # Pydantic models
  whatsapp.py            # WhatsApp send/receive helpers
  email_service.py       # Resend email send helpers + HTML templates
  notification_service.py # Unified interface — routes to WhatsApp or email based on patient preference
  reminder_service.py    # Cron logic for sending reminders
  ai_conversation.py     # Claude-powered reschedule flow
  requirements.txt       # adds: resend
  .env.example

clinicabot-dashboard/
  app/
    layout.tsx
    page.tsx             # Landing/login
    dashboard/
      page.tsx           # Today's appointments
    appointments/
      page.tsx           # All appointments
      new/page.tsx       # Add appointment
    patients/
      page.tsx           # Patient list
    billing/
      page.tsx           # Stripe subscription
  .env.local.example
```

---

## Accounts & Services Needed

Before we start coding, you'll need to create accounts for:

1. **Supabase** (free) — https://supabase.com — database
2. **Railway** (free tier) — https://railway.app — backend hosting
3. **Vercel** (free) — https://vercel.com — frontend hosting
4. **Meta Business** — https://business.facebook.com — WhatsApp Business API
5. **Resend** (free tier: 3,000 emails/mo) — https://resend.com — email reminders
6. **Stripe** (free to set up) — https://stripe.com — billing
7. **Anthropic** — https://console.anthropic.com — Claude AI API key

---

## Verification & Testing

1. **Phase 1**: Run `uvicorn main:app --reload` locally, confirm Supabase tables exist
2. **Phase 2**: Send a test WhatsApp message to your own phone, reply, confirm webhook receives it. Also send a test email via Resend, click Confirm link, verify appointment status updates.
3. **Phase 3**: Create a test appointment 1 hour from now, confirm reminder arrives
4. **Phase 4**: Reply "can we do Thursday instead?" in Spanish, verify Claude responds with available slots
5. **Phase 5**: Open dashboard, add an appointment, watch status update in real-time after WhatsApp confirmation
6. **Phase 6**: Complete a test Stripe checkout, verify subscription status updates in dashboard

---

## Data Privacy & Regulatory Compliance

### What applies

The primary law is **Mexico's LFPDPPP** (Federal Law on the Protection of Personal Data Held by Private Parties, updated March 2025). Even though ClinicaBot only stores names, phone numbers, and appointment times, this data is collected in a healthcare context — which makes it **sensitive personal data** under the LFPDPPP, requiring the highest level of protection.

### What does NOT apply

| Regulation | Why |
|---|---|
| NOM-024-SSA3 | Only for electronic medical record systems — not scheduling software |
| NOM-004-SSA3 | Only for clinical records (patient charts) — clinics must comply, not ClinicaBot |
| COFEPRIS registration | Only for "Software as a Medical Device" that diagnoses/monitors — not appointment reminders |
| HIPAA | Only for US-based healthcare entities — Tijuana clinics aren't covered (unless they have a formal relationship with a US healthcare organization) |

### Important rules

- **Do not store clinical/medical data** — only scheduling info (name, phone, appointment date/time). No diagnosis, treatment details, or medical history.
- **Notes field risk**: Clinic staff must not enter medical details in the notes field (e.g., "root canal for abscess"). Keep it to procedure type only.
- **International data transfers**: Since Supabase stores data on US servers, patients must be informed and consent to this in the privacy notice.
- **Penalties**: Fines range from ~$565 to ~$1.8M USD and **double** for sensitive data violations. Severe violations can carry 3 months to 5 years imprisonment.

---

### Phase 7: LFPDPPP Compliance (Pre-Launch Requirement)
**What**: Build the privacy and consent features required by Mexican law before onboarding real clinics.

1. **Privacy notice template** (bilingual English/Spanish):
   - What data is collected and why
   - That data is stored on servers outside Mexico (Supabase)
   - How patients can exercise their ARCO rights
   - Contact info for the data controller (the clinic)
   - Each clinic customizes and displays this to their patients

2. **Patient consent mechanism**:
   - Consent checkbox or signature when a patient is first entered into the system
   - Must be explicit opt-in (silence ≠ consent for sensitive data)
   - Record when and how consent was given

3. **ARCO rights support** (Access, Rectify, Cancel, Oppose):
   - Patients can request to see all their data (20 business day response deadline)
   - Patients can request correction of inaccurate data
   - Patients can request permanent deletion of their data
   - Patients can object to processing
   - Build "export patient data" and "delete patient" features in dashboard

4. **Data processor agreement (DPA) template**:
   - Written contract between ClinicaBot and each clinic
   - Defines who is the data controller (clinic) vs processor (ClinicaBot)
   - Specifies that ClinicaBot acts only per clinic's instructions
   - Requires data deletion when relationship ends

5. **Breach notification procedure**:
   - Document incident response plan
   - If data is exposed, affected patients must be notified
   - Build admin notification system for security incidents

6. **Data retention policy**:
   - Define retention period (e.g., 2 years after last appointment)
   - Auto-delete or archive data after retention period
   - Document the policy in privacy notice

**Deliverable**: Privacy notice template, consent flow in the app, ARCO rights features, DPA template. Consult a Mexican data privacy attorney to review all templates before launch.
