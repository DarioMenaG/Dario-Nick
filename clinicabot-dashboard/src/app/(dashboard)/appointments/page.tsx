"use client";

/**
 * Appointments Page — Shows all appointments (past and future).
 *
 * This page displays a full table of all appointments for the clinic,
 * with filters by status. It's the "master list" — whereas the dashboard
 * only shows today.
 */

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { listAppointments, type Appointment } from "@/lib/api";

const DEMO_CLINIC_ID = "344bae67-1597-4fe3-aff9-3a405040d60c";

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    confirmed: "bg-green-600/20 text-green-400 border-green-600/30",
    scheduled: "bg-yellow-600/20 text-yellow-400 border-yellow-600/30",
    rescheduled: "bg-blue-600/20 text-blue-400 border-blue-600/30",
    cancelled: "bg-red-600/20 text-red-400 border-red-600/30",
    no_show: "bg-red-600/20 text-red-400 border-red-600/30",
    completed: "bg-muted text-muted-foreground border-border",
  };

  return (
    <Badge variant="outline" className={styles[status] || ""}>
      {status.replace("_", " ")}
    </Badge>
  );
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");

  useEffect(() => {
    listAppointments(DEMO_CLINIC_ID)
      .then(setAppointments)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered =
    statusFilter === "all"
      ? appointments
      : appointments.filter((a) => a.status === statusFilter);

  const statuses = ["all", "scheduled", "confirmed", "rescheduled", "cancelled", "no_show", "completed"];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Appointments</h2>
          <p className="text-muted-foreground">
            All appointments for your clinic.
          </p>
        </div>
        <Link href="/appointments/new">
          <Button>+ New Appointment</Button>
        </Link>
      </div>

      {/* Status Filters */}
      <div className="flex gap-2 flex-wrap">
        {statuses.map((s) => (
          <Button
            key={s}
            variant={statusFilter === s ? "default" : "outline"}
            size="sm"
            onClick={() => setStatusFilter(s)}
          >
            {s === "all" ? "All" : s.replace("_", " ")}
          </Button>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {statusFilter === "all" ? "All" : statusFilter.replace("_", " ")}{" "}
            Appointments ({filtered.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : error ? (
            <p className="text-sm text-red-400 py-4">
              Could not load appointments: {error}
            </p>
          ) : filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">
              No appointments found.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date & Time</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Reminders</TableHead>
                  <TableHead>Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((apt) => (
                  <TableRow key={apt.id}>
                    <TableCell className="font-mono text-sm">
                      {formatDateTime(apt.datetime)}
                    </TableCell>
                    <TableCell className="font-medium">
                      {apt.patients?.name || "Unknown"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {apt.patients?.phone || apt.patients?.email || "-"}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={apt.status} />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground space-x-1">
                      {apt.reminder_24h_sent && (
                        <Badge variant="outline" className="text-xs">
                          24h sent
                        </Badge>
                      )}
                      {apt.reminder_2h_sent && (
                        <Badge variant="outline" className="text-xs">
                          2h sent
                        </Badge>
                      )}
                      {!apt.reminder_24h_sent && !apt.reminder_2h_sent && "-"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                      {apt.notes || "-"}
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
