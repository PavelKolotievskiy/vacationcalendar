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
    <section className="mt-4 border border-red-200 p-3">
      <h2 className="font-medium text-red-700">Удаление аккаунта</h2>
      <p className="mt-1 text-sm text-neutral-600">Удалит Пользователя, профиль, Периоды отпуска и сессии. Отменить нельзя.</p>
      <button
        type="button"
        className="mt-2 border border-red-400 bg-red-50 px-3 py-1 text-red-700"
        onClick={deleteAccount}
      >
        Удалить аккаунт
      </button>
    </section>
  );
}
