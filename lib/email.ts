import nodemailer from "nodemailer";
import type { SendEmail } from "./password-reset";

export const sendEmail: SendEmail = async (to, link) => {
  const baseUrl = process.env.APP_BASE_URL ?? "http://localhost:3000";
  const resetLink = `${baseUrl}${link}`;

  if (!process.env.SMTP_URL) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SMTP_URL не задан: письмо со ссылкой для смены пароля не отправлено");
    }
    console.log(`[email] сброс пароля для ${to}: ${resetLink}`);
    return;
  }

  const transport = nodemailer.createTransport(process.env.SMTP_URL);
  await transport.sendMail({
    from: process.env.EMAIL_FROM ?? "no-reply@example.com",
    to,
    subject: "Ссылка для смены пароля",
    text: `Открой ссылку, чтобы сменить пароль: ${resetLink}`,
  });
};
