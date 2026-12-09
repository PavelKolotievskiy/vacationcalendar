import Link from "next/link";

export default function Home() {
  return (
    <main className="p-8">
      <h1 className="text-2xl font-semibold">Календарь отпусков</h1>
      <p className="mt-2">
        <Link className="underline" href="/calendar">
          Мой календарь
        </Link>
      </p>
    </main>
  );
}
