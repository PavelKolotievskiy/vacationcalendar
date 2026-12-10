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
      {error ? <p className="mt-3 border border-red-300 bg-red-50 p-2 text-red-700">{error}</p> : null}

      {outOfRange ? (
        <p className="mt-3 border border-amber-300 bg-amber-50 p-2 text-amber-800">
          Часть Периодов выходит за пределы доступных лет и не участвует в расчётах.
        </p>
      ) : null}

      {warnings.length > 0 ? (
        <ul className="mt-3 space-y-1">
          {warnings.map((warning) => (
            <li key={warning.code + warning.message} className="border border-amber-300 bg-amber-50 p-2 text-amber-800">
              {warning.message}
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}
