"use client";

/**
 * Dashboard Page — Shows today's appointments at a glance.
 *
 * Redesigned with Crosspoint visual language:
 * - Teal stat cards with IBM Plex Mono labels
 * - Clean table with subtle dividers
 * - Eyebrow labels with /// prefix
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
      {/* Page Header — Crosspoint eyebrow style */}
      <div>
        <p className="text-xs font-mono font-semibold uppercase tracking-[1.44px] text-[#004940] mb-2">
          /// Today&apos;s Overview
        </p>
        <h2 className="text-3xl font-normal tracking-tight text-foreground">
          Dashboard
        </h2>
        <p className="text-muted-foreground mt-1">
          Today&apos;s appointments at a glance.
        </p>
      </div>

      {/* Stats Bar — Crosspoint-style teal bar */}
      <div className="bg-[#004940] rounded-xl p-6">
        <div className="grid gap-6 grid-cols-2 lg:grid-cols-4">
          <div className="text-center">
            <p className="text-3xl font-light text-white font-sans">
              {loading ? <Skeleton className="h-9 w-16 mx-auto bg-white/20" /> : total}
            </p>
            <p className="text-xs font-mono font-semibold uppercase tracking-[1.44px] text-white/50 mt-1">
              Total Today
            </p>
          </div>

          <div className="text-center">
            <p className="text-3xl font-light text-[#D6EDD3] font-sans">
              {loading ? <Skeleton className="h-9 w-16 mx-auto bg-white/20" /> : confirmed}
            </p>
            <p className="text-xs font-mono font-semibold uppercase tracking-[1.44px] text-white/50 mt-1">
              Confirmed
            </p>
          </div>

          <div className="text-center">
            <p className="text-3xl font-light text-yellow-300 font-sans">
              {loading ? <Skeleton className="h-9 w-16 mx-auto bg-white/20" /> : pending}
            </p>
            <p className="text-xs font-mono font-semibold uppercase tracking-[1.44px] text-white/50 mt-1">
              Pending
            </p>
          </div>

          <div className="text-center">
            <p className="text-3xl font-light text-red-300 font-sans">
              {loading ? <Skeleton className="h-9 w-16 mx-auto bg-white/20" /> : noShows}
            </p>
            <p className="text-xs font-mono font-semibold uppercase tracking-[1.44px] text-white/50 mt-1">
              No-Shows
            </p>
          </div>
        </div>
      </div>

      {/* Today's Appointments Table */}
      <Card className="border border-border/50 shadow-sm">
        <CardHeader>
          <p className="text-xs font-mono font-semibold uppercase tracking-[1.44px] text-[#004940] mb-1">
            /// Schedule
          </p>
          <CardTitle className="text-xl font-normal">Today&apos;s Appointments</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : error ? (
            <p className="text-sm text-destructive py-4">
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
                  <TableHead className="font-mono uppercase text-xs tracking-wide">Time</TableHead>
                  <TableHead className="font-mono uppercase text-xs tracking-wide">Patient</TableHead>
                  <TableHead className="font-mono uppercase text-xs tracking-wide">Contact</TableHead>
                  <TableHead className="font-mono uppercase text-xs tracking-wide">Status</TableHead>
                  <TableHead className="font-mono uppercase text-xs tracking-wide">Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {appointments.map((apt) => (
                  <TableRow key={apt.id} className="border-b border-border/30">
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
