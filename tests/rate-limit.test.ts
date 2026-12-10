import { beforeEach, describe, expect, it } from "vitest";
import { rateLimit, rateLimitAll, resetRateLimits } from "../lib/rate-limit";

describe("лимит попыток", () => {
  beforeEach(() => resetRateLimits());

  it("пропускает до лимита и блокирует следующую попытку", () => {
    const now = 1_000_000;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      expect(rateLimit("k", 3, 60_000, now)).toEqual({ ok: true });
    }

    const blocked = rateLimit("k", 3, 60_000, now);
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.retryAfterSeconds).toBe(60);
  });

  it("окно истекает и счётчик начинается заново", () => {
    const now = 1_000_000;
    rateLimit("k", 1, 60_000, now);
    expect(rateLimit("k", 1, 60_000, now).ok).toBe(false);
    expect(rateLimit("k", 1, 60_000, now + 60_000)).toEqual({ ok: true });
  });

  it("разные ключи не мешают друг другу", () => {
    rateLimit("first", 1, 60_000, 0);
    expect(rateLimit("second", 1, 60_000, 0).ok).toBe(true);
  });

  it("несколько лимитов проверяются вместе", () => {
    const checks = [
      { key: "address:email", limit: 2, windowMs: 60_000 },
      { key: "address", limit: 5, windowMs: 60_000 },
    ];
    const now = 1_000_000;
    expect(rateLimitAll(checks, now)).toEqual({ ok: true });
    expect(rateLimitAll(checks, now)).toEqual({ ok: true });

    const blocked = rateLimitAll(checks, now);
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.retryAfterSeconds).toBe(60);
    // Общий лимит по адресу тоже пополнялся: три вызова уже израсходованы.
    expect(rateLimit("address", 3, 60_000, now).ok).toBe(false);
  });
});
