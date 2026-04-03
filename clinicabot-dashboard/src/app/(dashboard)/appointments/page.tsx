"use client";

/**
 * Appointments Page — Shows all appointments (past and future).
 *
 * Redesigned with Crosspoint visual language:
 * - Pill-shaped filter buttons
 * - Teal accents and eyebrow labels
 * - Clean table styling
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
    confirmed: "bg-[#D6EDD3] text-[#004940] border-[#004940]/20",
    scheduled: "bg-yellow-50 text-yellow-700 border-yellow-200",
    rescheduled: "bg-blue-50 text-blue-700 border-blue-200",
    cancelled: "bg-red-50 text-red-700 border-red-200",
    no_show: "bg-red-50 text-red-700 border-red-200",
    completed: "bg-muted text-muted-foreground border-border",
  };

  return (
    <Badge variant="outline" className={`font-mono text-xs uppercase tracking-wide ${styles[status] || ""}`}>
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
          <p className="text-xs font-mono font-semibold uppercase tracking-[1.44px] text-[#004940] mb-2">
            /// All Records
          </p>
          <h2 className="text-3xl font-normal tracking-tight">Appointments</h2>
          <p className="text-muted-foreground mt-1">
            All appointments for your clinic.
          </p>
        </div>
        <Link href="/appointments/new">
          <Button className="rounded-full font-mono uppercase tracking-wide text-sm px-6">
            + New Appointment
          </Button>
        </Link>
      </div>

      {/* Status Filters — pill-shaped, Crosspoint style */}
      <div className="flex gap-2 flex-wrap">
        {statuses.map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`rounded-full px-4 py-1.5 text-xs font-mono uppercase tracking-wide transition-all duration-200 border ${
              statusFilter === s
                ? "bg-[#004940] text-white border-[#004940]"
                : "bg-transparent text-foreground border-border hover:border-[#004940]/40 hover:text-[#004940]"
            }`}
          >
            {s === "all" ? "All" : s.replace("_", " ")}
          </button>
        ))}
      </div>

      <Card className="border border-border/50 shadow-sm">
        <CardHeader>
          <CardTitle className="text-xl font-normal capitalize">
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
            <p className="text-sm text-destructive py-4">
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
                  <TableHead className="font-mono uppercase text-xs tracking-wide">Date & Time</TableHead>
                  <TableHead className="font-mono uppercase text-xs tracking-wide">Patient</TableHead>
                  <TableHead className="font-mono uppercase text-xs tracking-wide">Contact</TableHead>
                  <TableHead className="font-mono uppercase text-xs tracking-wide">Status</TableHead>
                  <TableHead className="font-mono uppercase text-xs tracking-wide">Reminders</TableHead>
                  <TableHead className="font-mono uppercase text-xs tracking-wide">Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((apt) => (
                  <TableRow key={apt.id} className="border-b border-border/30">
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
                        <Badge variant="outline" className="text-xs font-mono">
                          24h sent
                        </Badge>
                      )}
                      {apt.reminder_2h_sent && (
                        <Badge variant="outline" className="text-xs font-mono">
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
