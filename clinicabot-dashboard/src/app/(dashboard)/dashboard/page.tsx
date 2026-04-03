"use client";

/**
 * Dashboard Page — Shows today's appointments at a glance.
 *
 * This is the main page clinics see when they log in.
 * It shows:
 * 1. Summary cards (total today, confirmed, pending, no-shows)
 * 2. Today's appointment list with color-coded status
 *
 * "use client" means this runs in the browser (not on the server).
 * We need this because we use useState/useEffect to fetch data.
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
import { getTodaysAppointments, type Appointment } from "@/lib/api";

// TODO: Replace with actual clinic ID from auth
const DEMO_CLINIC_ID = "344bae67-1597-4fe3-aff9-3a405040d60c";

/** Map appointment status to a colored badge */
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

/** Format an ISO datetime string to a readable time like "3:00 PM" */
function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export default function DashboardPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getTodaysAppointments(DEMO_CLINIC_ID)
      .then(setAppointments)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  // Count appointments by status
  const total = appointments.length;
  const confirmed = appointments.filter((a) => a.status === "confirmed").length;
  const pending = appointments.filter((a) => a.status === "scheduled").length;
  const noShows = appointments.filter((a) => a.status === "no_show").length;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Dashboard</h2>
        <p className="text-muted-foreground">
          Today&apos;s appointments at a glance.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Today
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold font-mono">
              {loading ? <Skeleton className="h-9 w-12" /> : total}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-green-400">
              Confirmed
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold font-mono text-green-400">
              {loading ? <Skeleton className="h-9 w-12" /> : confirmed}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-yellow-400">
              Pending
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold font-mono text-yellow-400">
              {loading ? <Skeleton className="h-9 w-12" /> : pending}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-red-400">
              No-Shows
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold font-mono text-red-400">
              {loading ? <Skeleton className="h-9 w-12" /> : noShows}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Today's Appointments Table */}
      <Card>
        <CardHeader>
          <CardTitle>Today&apos;s Schedule</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : error ? (
            <p className="text-sm text-red-400 py-4">
              Could not load appointments: {error}
            </p>
          ) : appointments.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">
              No appointments scheduled for today.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {appointments.map((apt) => (
                  <TableRow key={apt.id}>
                    <TableCell className="font-mono text-sm">
                      {formatTime(apt.datetime)}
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
