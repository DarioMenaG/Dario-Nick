"use client";

/**
 * Patients Page — Shows all patients registered at the clinic.
 *
 * Displays a table with patient name, phone, email, preferred
 * contact method, and language. Clinic staff can see all their
 * patients at a glance.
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
    whatsapp: "bg-green-600/20 text-green-400 border-green-600/30",
    email: "bg-blue-600/20 text-blue-400 border-blue-600/30",
    both: "bg-purple-600/20 text-purple-400 border-purple-600/30",
  };

  return (
    <Badge variant="outline" className={styles[preference] || ""}>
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
        <h2 className="text-2xl font-bold tracking-tight">Patients</h2>
        <p className="text-muted-foreground">
          All patients registered at your clinic ({patients.length}).
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Patient List</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : error ? (
            <p className="text-sm text-red-400 py-4">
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
                  <TableHead>Name</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Preference</TableHead>
                  <TableHead>Language</TableHead>
                  <TableHead>Added</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {patients.map((p) => (
                  <TableRow key={p.id}>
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
                      <Badge variant="outline">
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
