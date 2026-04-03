"use client";

/**
 * Dashboard Layout — wraps all dashboard pages with a sidebar navigation.
 *
 * Redesigned with the Crosspoint visual language:
 * - Dark teal (#004940) sidebar
 * - IBM Plex Mono for nav labels (uppercase, tracked)
 * - Poppins for headings
 * - Pill-shaped active indicators
 */

import Link from "next/link";
import { usePathname } from "next/navigation";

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
      {/* Sidebar — dark teal, Crosspoint-style */}
      <aside className="w-72 bg-[#004940] flex flex-col text-white">
        {/* Logo / Brand */}
        <div className="p-6 pb-4">
          <div className="flex items-center gap-3">
            {/* Starburst-inspired icon */}
            <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="12" y1="2" x2="12" y2="22" />
                <line x1="2" y1="12" x2="22" y2="12" />
                <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
                <line x1="19.07" y1="4.93" x2="4.93" y2="19.07" />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight font-sans">
                ClinicaBot
              </h1>
              <p className="text-xs font-mono uppercase tracking-wider text-white/60">
                Appointment Manager
              </p>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="mx-4 border-t border-white/15" />

        {/* Section label */}
        <div className="px-6 pt-6 pb-2">
          <span className="text-[11px] font-mono font-semibold uppercase tracking-[1.44px] text-white/40">
            /// Navigation
          </span>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-4 space-y-1">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname?.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-mono uppercase tracking-wide transition-all duration-200 ${
                  isActive
                    ? "bg-[#D6EDD3] text-[#004940] font-semibold"
                    : "text-white/70 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="text-base">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Divider */}
        <div className="mx-4 border-t border-white/15" />

        {/* Footer */}
        <div className="p-4 px-6">
          <p className="text-[11px] font-mono uppercase tracking-[1.44px] text-white/40">
            Demo Clinic (trial)
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8 overflow-auto bg-background">{children}</main>
    </div>
  );
}
