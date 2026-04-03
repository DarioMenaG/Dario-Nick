"use client";

/**
 * New Appointment Page — Form to create a new appointment.
 *
 * Redesigned with Crosspoint visual language:
 * - Pill-shaped buttons
 * - Teal accents and eyebrow labels
 * - Clean card styling
 */

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  listPatients,
  createPatient,
  createAppointment,
  type Patient,
} from "@/lib/api";

const DEMO_CLINIC_ID = "344bae67-1597-4fe3-aff9-3a405040d60c";

export default function NewAppointmentPage() {
  const router = useRouter();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state — appointment
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [notes, setNotes] = useState("");

  // Form state — new patient (if creating one)
  const [showNewPatient, setShowNewPatient] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPreference, setNewPreference] = useState("both");
  const [newLanguage, setNewLanguage] = useState("en");

  useEffect(() => {
    listPatients(DEMO_CLINIC_ID)
      .then(setPatients)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      let patientId = selectedPatientId;

      // If creating a new patient, do that first
      if (showNewPatient) {
        const patient = await createPatient({
          clinic_id: DEMO_CLINIC_ID,
          name: newName,
          phone: newPhone || undefined,
          email: newEmail || undefined,
          contact_preference: newPreference,
          language: newLanguage,
        });
        patientId = patient.id;
      }

      if (!patientId) {
        setError("Please select or create a patient.");
        setSubmitting(false);
        return;
      }

      // Combine date + time into ISO datetime
      const datetime = new Date(`${date}T${time}`).toISOString();

      await createAppointment({
        clinic_id: DEMO_CLINIC_ID,
        patient_id: patientId,
        datetime,
        notes: notes || undefined,
      });

      // Redirect to appointments list on success
      router.push("/appointments");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <p className="text-xs font-mono font-semibold uppercase tracking-[1.44px] text-[#004940] mb-2">
          /// New Record
        </p>
        <h2 className="text-3xl font-normal tracking-tight">New Appointment</h2>
        <p className="text-muted-foreground mt-1">
          Schedule a new appointment for a patient.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Patient Selection */}
        <Card className="border border-border/50 shadow-sm">
          <CardHeader>
            <p className="text-xs font-mono font-semibold uppercase tracking-[1.44px] text-[#004940] mb-1">
              /// 01/02
            </p>
            <CardTitle className="text-lg font-normal">Patient</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!showNewPatient ? (
              <>
                <div className="space-y-2">
                  <Label className="font-mono text-xs uppercase tracking-wide">Select Existing Patient</Label>
                  <Select
                    value={selectedPatientId}
                    onValueChange={(v) => setSelectedPatientId(v ?? "")}
                  >
                    <SelectTrigger>
                      <SelectValue
                        placeholder={
                          loading ? "Loading patients..." : "Choose a patient"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {patients.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name}{" "}
                          <span className="text-muted-foreground">
                            ({p.phone || p.email || "no contact"})
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <button
                  type="button"
                  onClick={() => setShowNewPatient(true)}
                  className="rounded-full px-4 py-1.5 text-xs font-mono uppercase tracking-wide border border-[#004940]/30 text-[#004940] hover:bg-[#D6EDD3] transition-colors"
                >
                  + Create New Patient
                </button>
              </>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="font-mono text-xs uppercase tracking-wide">Name *</Label>
                    <Input
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="Maria Garcia"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-mono text-xs uppercase tracking-wide">Language</Label>
                    <Select value={newLanguage} onValueChange={(v) => setNewLanguage(v ?? "en")}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="en">English</SelectItem>
                        <SelectItem value="es">Spanish</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="font-mono text-xs uppercase tracking-wide">Phone (WhatsApp)</Label>
                    <Input
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      placeholder="+5216641234567"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-mono text-xs uppercase tracking-wide">Email</Label>
                    <Input
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder="patient@email.com"
                      type="email"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="font-mono text-xs uppercase tracking-wide">Contact Preference</Label>
                  <Select
                    value={newPreference}
                    onValueChange={(v) => setNewPreference(v ?? "both")}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="both">
                        Both (WhatsApp + Email)
                      </SelectItem>
                      <SelectItem value="whatsapp">WhatsApp only</SelectItem>
                      <SelectItem value="email">Email only</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <button
                  type="button"
                  onClick={() => setShowNewPatient(false)}
                  className="rounded-full px-4 py-1.5 text-xs font-mono uppercase tracking-wide border border-border text-muted-foreground hover:border-[#004940]/40 hover:text-[#004940] transition-colors"
                >
                  Use Existing Patient Instead
                </button>
              </>
            )}
          </CardContent>
        </Card>

        {/* Divider with Crosspoint style */}
        <div className="border-t border-border/50" />

        {/* Appointment Details */}
        <Card className="border border-border/50 shadow-sm">
          <CardHeader>
            <p className="text-xs font-mono font-semibold uppercase tracking-[1.44px] text-[#004940] mb-1">
              /// 02/02
            </p>
            <CardTitle className="text-lg font-normal">Appointment Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="font-mono text-xs uppercase tracking-wide">Date *</Label>
                <Input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label className="font-mono text-xs uppercase tracking-wide">Time *</Label>
                <Input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="font-mono text-xs uppercase tracking-wide">Notes (optional)</Label>
              <Input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Teeth cleaning, Follow-up visit"
              />
            </div>
          </CardContent>
        </Card>

        {/* Error / Submit */}
        {error && (
          <p className="text-sm text-destructive font-mono">Error: {error}</p>
        )}

        <div className="flex gap-4">
          <Button type="submit" disabled={submitting} className="rounded-full font-mono uppercase tracking-wide px-6">
            {submitting ? "Creating..." : "Create Appointment"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/appointments")}
            className="rounded-full font-mono uppercase tracking-wide px-6"
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
