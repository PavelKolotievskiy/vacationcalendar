import { describe, expect, it } from "vitest";
import { validateEmail, validatePassword } from "../lib/credentials";

describe("требования к учётным данным", () => {
  it("пароль короче восьми символов отклоняется", () => {
    expect(validatePassword("1234567")).toMatch(/8/);
    expect(validatePassword("12345678")).toBeNull();
  });

  it("пароль длиннее 128 символов отклоняется", () => {
    expect(validatePassword("a".repeat(129))).toMatch(/128/);
    expect(validatePassword("a".repeat(128))).toBeNull();
  });

  it("email проверяется по формату", () => {
    expect(validateEmail("pavel@example.com")).toBeNull();
    expect(validateEmail("pavel")).not.toBeNull();
    expect(validateEmail("pavel@example")).not.toBeNull();
    expect(validateEmail("pavel @example.com")).not.toBeNull();
  });
});
