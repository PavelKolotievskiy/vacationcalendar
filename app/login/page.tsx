"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function requestReset() {
    setError("");
    setNotice("");
    const response = await fetch("/api/password-reset/request", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const body = (await response.json()) as { message?: string };
    setNotice(body.message ?? "Ссылка отправлена, если такой email есть");
  }

  async function submit(mode: "register" | "login") {
    setError("");
    const response = await fetch(`/api/${mode}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!response.ok) {
      const body = (await response.json()) as { error?: string };
      setError(body.error ?? "Не получилось");
      return;
    }
    if (mode === "register") {
      const login = await fetch("/api/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!login.ok) {
        setError("Аккаунт создан, но войти не удалось");
        return;
      }
    }
    router.push("/calendar");
  }

  return (
    <main className="mx-auto max-w-sm p-8">
      <h1 className="text-2xl font-semibold">Вход</h1>
      <form
        className="mt-4 flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          submit("login");
        }}
      >
        <label className="flex flex-col gap-1">
          <span className="text-sm text-neutral-600">Email</span>
          <input
            className="border p-2"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Email"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-neutral-600">Пароль</span>
          <input
            className="border p-2"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Пароль"
          />
        </label>
        <button className="border p-2" type="submit">
          Войти
        </button>
        <button className="border p-2" type="button" onClick={() => submit("register")}>
          Зарегистрироваться
        </button>
        <button className="border p-2" type="button" onClick={requestReset}>
          Забыли пароль?
        </button>
        <a className="text-sm underline" href="/reset-password">
          У меня уже есть ссылка
        </a>
        {error ? <p className="text-red-700">{error}</p> : null}
        {notice ? <p className="text-neutral-600">{notice}</p> : null}
      </form>
    </main>
  );
}
