"use client";

/**
 * Patients Page — Shows all patients registered at the clinic.
 *
 * Redesigned with Crosspoint visual language:
 * - Teal accents and eyebrow labels
 * - Clean table with mono headers
 * - Pill-shaped badges
 */

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { listPatients, type Patient } from "@/lib/api";

const DEMO_CLINIC_ID = "344bae67-1597-4fe3-aff9-3a405040d60c";

function PreferenceBadge({ preference }: { preference: string }) {
  const styles: Record<string, string> = {
    whatsapp: "bg-[#D6EDD3] text-[#004940] border-[#004940]/20",
    email: "bg-blue-50 text-blue-700 border-blue-200",
    both: "bg-purple-50 text-purple-700 border-purple-200",
  };

  return (
    <Badge variant="outline" className={`font-mono text-xs uppercase tracking-wide ${styles[preference] || ""}`}>
      {preference}
    </Badge>
  );
}

export default function PatientsPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listPatients(DEMO_CLINIC_ID)
      .then(setPatients)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-mono font-semibold uppercase tracking-[1.44px] text-[#004940] mb-2">
          /// Patient Records
        </p>
        <h2 className="text-3xl font-normal tracking-tight">Patients</h2>
        <p className="text-muted-foreground mt-1">
          All patients registered at your clinic ({patients.length}).
        </p>
      </div>

      <Card className="border border-border/50 shadow-sm">
        <CardHeader>
          <p className="text-xs font-mono font-semibold uppercase tracking-[1.44px] text-[#004940] mb-1">
            /// Directory
          </p>
          <CardTitle className="text-xl font-normal">Patient List</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : error ? (
            <p className="text-sm text-destructive py-4">
              Could not load patients: {error}
            </p>
          ) : patients.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">
              No patients yet. Create one when scheduling a new appointment.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="font-mono uppercase text-xs tracking-wide">Name</TableHead>
                  <TableHead className="font-mono uppercase text-xs tracking-wide">Phone</TableHead>
                  <TableHead className="font-mono uppercase text-xs tracking-wide">Email</TableHead>
                  <TableHead className="font-mono uppercase text-xs tracking-wide">Preference</TableHead>
                  <TableHead className="font-mono uppercase text-xs tracking-wide">Language</TableHead>
                  <TableHead className="font-mono uppercase text-xs tracking-wide">Added</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {patients.map((p) => (
                  <TableRow key={p.id} className="border-b border-border/30">
                    <TableCell className="font-medium">{p.name}</TableCell>
                    <TableCell className="text-sm font-mono text-muted-foreground">
                      {p.phone || "-"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {p.email || "-"}
                    </TableCell>
                    <TableCell>
                      <PreferenceBadge preference={p.contact_preference} />
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-mono text-xs">
                        {p.language === "es" ? "Espanol" : "English"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(p.created_at).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
