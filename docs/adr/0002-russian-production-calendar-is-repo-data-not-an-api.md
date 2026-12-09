# The Russian production calendar is JSON data in this repo

Every calculation depends on working days per month (5/2, with public holidays from art. 112 of the Russian Labour Code and government-approved transfers). We decided to keep the calendar as reviewed JSON files in this repository and update them once a year by hand, rather than calling a third-party calendar API at runtime.

## Considered Options

- External production-calendar API: no yearly manual update, but adds a runtime dependency, rate limits, and silent source changes that would alter computed money.
- Computing holidays in code: rejected because holiday transfers are decided per year by the government and cannot be derived algorithmically.

## Consequences

- Each new year needs a deliberate data update; a missing update shows up as wrong working-day counts, so calendar coverage is asserted in tests.
- Calculations are reproducible offline and testable against fixed fixtures.
