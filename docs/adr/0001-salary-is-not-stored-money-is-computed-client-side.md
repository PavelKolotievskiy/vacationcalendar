# Salary is never stored; money is computed in the browser

The service calculates vacation pay and unfavorable-month losses, but users were reluctant to type a real salary into a server we don't control. We decided the monthly salary lives only in the browser session: money calculations run in pure client-side TypeScript, and Postgres stores email and password hash, employment date, main vacation length, and vacation periods (start/end dates) only. No salary, no averages, no computed sums.

## Considered Options

- Store the salary per user and compute server-side: better for repeat visits and paid features, rejected over privacy concerns and because re-entering one number per session is cheap.
- Encrypt the salary at rest: rejected as a heavier mechanism for a number we decided not to keep at all.

## Consequences

- Money results are ephemeral: CSV and JPEG exports never contain sums; the PDF export with sums is available only in a session where the salary was entered.
- Any future paid feature that needs remembered salary history requires reversing this decision and writing a superseding ADR.
- Money logic must stay in pure functions so it can run in the browser and still be unit tested.
