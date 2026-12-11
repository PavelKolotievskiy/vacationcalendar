"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function LogoutButton() {
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);

  async function logout() {
    setLeaving(true);
    await fetch("/api/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      className="rounded-md border border-white/40 px-3 py-1 text-sm text-white transition-colors hover:border-white/70 hover:bg-white/10 disabled:opacity-60"
      onClick={logout}
      disabled={leaving}
    >
      {leaving ? "Выхожу…" : "Выйти"}
    </button>
  );
}
