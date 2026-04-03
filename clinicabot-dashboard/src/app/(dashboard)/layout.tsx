"use client";

/**
 * Dashboard Layout — wraps all dashboard pages with a sidebar navigation.
 *
 * This is a "layout" in Next.js — it stays mounted when you navigate
 * between pages inside /dashboard, /appointments, /patients.
 * Only the {children} part swaps out.
 */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Separator } from "@/components/ui/separator";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: "📊" },
  { href: "/appointments", label: "Appointments", icon: "📅" },
  { href: "/appointments/new", label: "New Appointment", icon: "➕" },
  { href: "/patients", label: "Patients", icon: "👥" },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-card flex flex-col">
        {/* Logo / Brand */}
        <div className="p-6">
          <h1 className="text-xl font-bold tracking-tight">ClinicaBot</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Appointment Manager
          </p>
        </div>

        <Separator />

        {/* Navigation Links */}
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname?.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                }`}
              >
                <span>{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <Separator />

        {/* Footer */}
        <div className="p-4">
          <p className="text-xs text-muted-foreground">
            Demo Clinic (trial)
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8 overflow-auto">{children}</main>
    </div>
  );
}
