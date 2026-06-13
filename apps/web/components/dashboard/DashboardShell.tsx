"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { apiClient } from "@/lib/api-client";

type IconProps = {
  className?: string;
};

const HomeIcon = ({ className }: IconProps) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1V10Z" fill="currentColor" />
  </svg>
);

const DepositIcon = ({ className }: IconProps) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="3" y="5" width="18" height="16" rx="3" fill="currentColor" />
    <path d="M7 5V3h10v2M8 10h8M12 8v8m0 0-3-3m3 3 3-3" stroke="white" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const WithdrawIcon = ({ className }: IconProps) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="2" y="5" width="20" height="15" rx="3" fill="currentColor" />
    <circle cx="12" cy="12.5" r="3.5" fill="white" />
    <path d="M6 8h2M16 17h2M12 16v-7m0 0-2.5 2.5M12 9l2.5 2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ProfileIcon = ({ className }: IconProps) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="8" r="5" fill="currentColor" />
    <path d="M3.5 21a8.5 8.5 0 0 1 17 0H3.5Z" fill="currentColor" />
  </svg>
);

const AdminIcon = ({ className }: IconProps) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12 2 4 5.5v6.2c0 5 3.4 8.6 8 10.3 4.6-1.7 8-5.3 8-10.3V5.5L12 2Z" fill="currentColor" />
    <path d="M9 12.2 11 14l4-4.5" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const BellIcon = ({ className }: IconProps) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const navItems = [
  { href: "/home", label: "Home", Icon: HomeIcon },
  { href: "/deposit", label: "Deposit", Icon: DepositIcon },
  { href: "/withdraw", label: "Withdraw", Icon: WithdrawIcon },
  { href: "/admin", label: "Admin", Icon: AdminIcon },
  { href: "/profile", label: "Profile", Icon: ProfileIcon },
];

export default function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState(apiClient.getCachedUser()?.role === "ADMIN");
  const isAdminRoute = pathname.startsWith("/admin");

  useEffect(() => {
    if (isAdminRoute) return;

    const id = window.setTimeout(() => {
      void apiClient.me().then((res) => {
        const hasAdminRole = res.success && res.data?.role === "ADMIN";
        setIsAdmin(hasAdminRole);
        if (hasAdminRole) {
          router.replace("/admin");
        }
      });
    }, 0);

    return () => window.clearTimeout(id);
  }, [isAdminRoute, router]);

  if (isAdminRoute) {
    return <main className="admin-route-main">{children}</main>;
  }

  return (
    <div className="dashboard-shell">
      <header className="dashboard-header">
        <div className="dashboard-header-inner">
          <Link href="/home" className="dashboard-logo" aria-label="NaviPay home">
            <span className="dashboard-logo-mark">N</span>
            <span>Navi<span>Pay</span></span>
          </Link>
          <div className="header-actions">
            <button className="notification-button" type="button" aria-label="Notifications">
              <BellIcon />
              <i />
            </button>
            <button className="app-button" type="button" aria-label="Download app">
              <span aria-hidden="true">↓</span>
              <span>Get the app</span>
            </button>
          </div>
        </div>
      </header>

      <main className="dashboard-main">{children}</main>

      <nav className="bottom-nav" aria-label="Primary navigation">
        {navItems.filter((item) => item.href !== "/admin" || isAdmin).map(({ href, label, Icon }) => {
          const isActive = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`bottom-nav-item ${isActive ? "active" : ""}`}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon className="bottom-nav-icon" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
