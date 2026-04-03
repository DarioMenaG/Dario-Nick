# 2026-04-03 Regulatory Research: Health Data Privacy for ClinicaBot

## Prompt 1 (Nick)

> Research what health data privacy and software regulations apply to clinical/medical software operating in Tijuana, Mexico. The software is an appointment reminder system for private dental, cosmetic, and bariatric clinics serving medical tourism patients. It stores patient names, phone numbers, emails, appointment times, and appointment status -- but NO medical records, diagnoses, or treatment details.
>
> I need to know:
> 1. What Mexican federal laws govern health data privacy?
> 2. Do these laws apply to appointment scheduling software specifically, or only to clinical records systems?
> 3. What are the specific compliance requirements for a SaaS product like this?
> 4. Are there any Baja California state-level regulations that add extra requirements?
> 5. Does COFEPRIS have any requirements for software used by clinics?
> 6. Since the clinics serve US medical tourism patients, are there any cross-border data considerations?

## Claude's Response

Conducted extensive web research across multiple authoritative legal sources (White & Case, Baker McKenzie, DLA Piper, ICLG, Chambers & Partners, Paubox, etc.) and compiled a comprehensive regulatory analysis covering:

- **Primary law**: LFPDPPP (new version effective March 21, 2025) -- the main federal data privacy law. Health data is classified as "sensitive personal data" requiring express consent, even for appointment-level data like names, phones, emails.
- **NOM-024-SSA3 and NOM-004-SSA3**: Apply specifically to electronic medical records (expediente clinico), NOT to appointment scheduling or administrative software. ClinicaBot is outside their scope.
- **COFEPRIS / SaMD**: Software as a Medical Device regulations (since 2023) apply to software with direct impact on diagnosis, treatment, or monitoring. Appointment reminders are NOT medical devices and do NOT require COFEPRIS registration.
- **Baja California**: No state-level data privacy laws that add requirements beyond the federal LFPDPPP. Data protection is regulated at the federal level for private entities.
- **Cross-border / HIPAA**: HIPAA does not apply to Mexican clinics operating independently. It only applies if a US-based covered entity shares PHI with a foreign vendor (making that vendor a business associate). ClinicaBot's clinics are Mexican entities -- HIPAA generally does not reach them unless they have a formal relationship with a US covered entity.
- **Practical compliance**: Privacy notice (aviso de privacidad) required, express consent for health-adjacent data, ARCO rights support, security measures, breach notification to affected individuals, and data processor contracts all required under the new LFPDPPP.

Full detailed findings provided in the response with specific law names, articles, fine amounts, and actionable compliance checklist.
