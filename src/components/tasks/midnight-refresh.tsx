"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { localDate } from "@/lib/tasks/input";

export function MidnightRefresh({ day, timezone }: { day: string; timezone: string }) {
  const router = useRouter();
  useEffect(() => {
    let requested = false;
    const check = () => {
      if (!requested && localDate(timezone) !== day) { requested = true; router.refresh(); }
    };
    const interval = window.setInterval(check, 15_000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    check();
    return () => { window.clearInterval(interval); document.removeEventListener("visibilitychange", check); window.removeEventListener("focus", check); };
  }, [day, timezone, router]);
  return null;
}
