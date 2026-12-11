"use client";

import { useRouter } from "next/navigation";

export function AccountPanel() {
  const router = useRouter();

  async function deleteAccount() {
    const response = await fetch("/api/account", {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ confirm: window.confirm("Удалить аккаунт со всеми данными?") ? "DELETE" : "" }),
    });
    if (response.ok) router.push("/login");
  }

  return (
    <section className="mt-4 rounded-lg border border-red-200 bg-white p-4 text-sm shadow-[0_1px_2px_rgba(16,24,40,0.05)]">
      <h2 className="text-[15px] font-semibold text-red-700">Удаление аккаунта</h2>
      <p className="mt-1 text-muted">Удалит Пользователя, профиль, Периоды отпуска и сессии. Отменить нельзя.</p>
      <button
        type="button"
        className="mt-3 rounded-md border border-red-300 bg-red-50 px-3 py-1.5 text-red-700 transition-colors hover:border-red-400 hover:bg-red-100"
        onClick={deleteAccount}
      >
        Удалить аккаунт
      </button>
    </section>
  );
}
