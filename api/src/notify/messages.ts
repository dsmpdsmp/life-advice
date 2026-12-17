import type { Locale } from "../content/structure.js";

export type Purpose = "verify" | "reset" | "change";

const texts: Record<Locale, { subject: Record<Purpose, string>; body: (code: string) => string }> = {
  ru: {
    subject: {
      verify: "Код подтверждения life advice",
      reset: "Сброс пароля life advice",
      change: "Подтверждение контакта life advice",
    },
    body: (code) => `Код life advice: ${code}. Действует 10 минут. Никому его не сообщайте.`,
  },
  en: {
    subject: {
      verify: "Your life advice confirmation code",
      reset: "Reset your life advice password",
      change: "Confirm your contact for life advice",
    },
    body: (code) => `Your life advice code: ${code}. It expires in 10 minutes. Don't share it with anyone.`,
  },
  kk: {
    subject: {
      verify: "life advice растау коды",
      reset: "life advice құпиясөзін қалпына келтіру",
      change: "life advice байланысын растау",
    },
    body: (code) => `life advice коды: ${code}. 10 минут жарамды. Оны ешкімге айтпаңыз.`,
  },
  uk: {
    subject: {
      verify: "Код підтвердження life advice",
      reset: "Скидання пароля life advice",
      change: "Підтвердження контакту life advice",
    },
    body: (code) => `Код life advice: ${code}. Діє 10 хвилин. Нікому його не повідомляйте.`,
  },
};

export function codeMessage(locale: Locale, purpose: Purpose, code: string) {
  const t = texts[locale];
  return { subject: t.subject[purpose], text: t.body(code) };
}
