const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

/** Возвращает текст ошибки или null, если email годится. */
export function validateEmail(email: string): string | null {
  if (!EMAIL.test(email.trim())) return "Email должен быть вида name@example.com";
  return null;
}

/** Возвращает текст ошибки или null, если пароль годится. */
export function validatePassword(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Пароль должен быть не короче ${PASSWORD_MIN_LENGTH} символов`;
  }
  if (password.length > PASSWORD_MAX_LENGTH) {
    return `Пароль должен быть не длиннее ${PASSWORD_MAX_LENGTH} символов`;
  }
  return null;
}
