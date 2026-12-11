import type { VacationWarning } from "@/lib/vacation-warnings";

/** Предупреждения над сеткой: ошибка сохранения, Периоды вне календаря и правила отпуска. */
export function CalendarNotices({
  error,
  outOfRange,
  warnings,
}: {
  error: string;
  outOfRange: boolean;
  warnings: VacationWarning[];
}) {
  return (
    <>
      {error ? (
        <p className="mt-4 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      ) : null}

      {outOfRange ? (
        <p className="mt-4 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Часть Периодов выходит за пределы доступных лет и не участвует в расчётах.
        </p>
      ) : null}

      {warnings.length > 0 ? (
        <ul className="mt-4 space-y-1">
          {warnings.map((warning) => (
            <li
              key={warning.code + warning.message}
              className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800"
            >
              {warning.message}
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}
