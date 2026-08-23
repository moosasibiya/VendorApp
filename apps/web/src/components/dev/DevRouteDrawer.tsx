"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import styles from "./DevRouteDrawer.module.css";

type DevRoute = {
  label: string;
  href: string;
};

type DevRouteGroup = {
  title: string;
  routes: DevRoute[];
};

const ROUTE_GROUPS: DevRouteGroup[] = [
  {
    title: "Prelaunch",
    routes: [
      { label: "Landing", href: "/" },
      // /confirmed is a static, parameter-free acknowledgement page (see its
      // own file comment) — no preview query string needed to view it.
      { label: "Confirmed", href: "/confirmed" },
    ],
  },
  {
    // The app shell (explore/services/creators/saved/messages/bookings/
    // profile/settings) is deliberately not linked from the (landing)
    // funnel yet — see docs/ARCHIVE.md. This drawer is its only in-app
    // entry point until it's ready to be wired into production.
    title: "App (unlinked — dev preview)",
    routes: [
      { label: "Explore", href: "/explore" },
      { label: "Category", href: "/explore/photography" },
      { label: "Service detail", href: "/services/editorial-portrait-session" },
      { label: "Creator profile", href: "/creators/lindiwe.m" },
      { label: "Saved", href: "/saved" },
      { label: "Messages", href: "/messages" },
      { label: "Conversation", href: "/messages/conv-thabo-films" },
      { label: "Bookings", href: "/bookings" },
      { label: "Booking detail", href: "/bookings/bk-1042" },
      { label: "Profile", href: "/profile" },
      { label: "Settings", href: "/settings" },
    ],
  },
];

export function DevRouteDrawer() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key.toLowerCase() === "d" &&
        (event.metaKey || event.ctrlKey) &&
        event.shiftKey
      ) {
        event.preventDefault();
        setOpen((current) => !current);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (process.env.NODE_ENV === "production") {
    return null;
  }

  return (
    <aside className={styles.root} aria-label="Development route navigation">
      {!open && (
        <button
          type="button"
          className={styles.toggle}
          onClick={() => setOpen(true)}
          aria-label="Open page navigation drawer"
        >
          <Menu size={18} aria-hidden="true" />
          <span className={styles.toggleLabel}>Pages</span>
        </button>
      )}

      {open && (
        <div className={styles.panel}>
          <div className={styles.header}>
            <div className={styles.title}>
              <span className={styles.eyebrow}>Temporary</span>
              <span className={styles.heading}>Page Drawer</span>
            </div>
            <button
              type="button"
              className={styles.close}
              onClick={() => setOpen(false)}
              aria-label="Close page navigation drawer"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <div className={styles.content}>
            {ROUTE_GROUPS.map((group) => (
              <section key={group.title} className={styles.section}>
                <h2 className={styles.sectionTitle}>{group.title}</h2>
                {group.routes.map((route) => {
                  const targetPath = route.href.split("?")[0];
                  const isActive = pathname === targetPath;

                  return (
                    <Link
                      key={route.href}
                      className={`${styles.link} ${isActive ? styles.active : ""}`}
                      href={route.href}
                      onClick={() => setOpen(false)}
                    >
                      <span className={styles.label}>{route.label}</span>
                      <span className={styles.path}>{route.href}</span>
                    </Link>
                  );
                })}
              </section>
            ))}

          </div>
        </div>
      )}
    </aside>
  );
}
