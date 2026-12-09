"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("");

  async function submit() {
    const token = new URLSearchParams(window.location.search).get("token") ?? "";
    const response = await fetch("/api/password-reset/confirm", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token, password }),
    });
    const body = (await response.json()) as { error?: string };
    if (!response.ok) {
      setStatus(body.error ?? "Не получилось");
      return;
    }
    setStatus("Пароль изменён");
    router.push("/login");
  }

  return (
    <main className="mx-auto max-w-sm p-8">
      <h1 className="text-2xl font-semibold">Новый пароль</h1>
      <div className="mt-4 flex flex-col gap-3">
        <input className="border p-2" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Новый пароль" />
        <button className="border p-2" type="button" onClick={submit}>
          Сменить пароль
        </button>
        {status ? <p>{status}</p> : null}
      </div>
    </main>
  );
}
