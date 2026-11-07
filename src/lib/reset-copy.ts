const copy = {
  ru: {
    forgot: "Забыли пароль?",
    title: "Восстановление пароля",
    sub: "Введите email — мы пришлём письмо со ссылкой для сброса пароля.",
    send: "Отправить письмо",
    sent: "Письмо отправлено. Откройте его и перейдите по ссылке, чтобы придумать новый пароль.",
    back: "Назад ко входу",
    newTitle: "Новый пароль",
    newPh: "Новый пароль (не менее 6 символов)",
    save: "Сохранить пароль",
    done: "Пароль изменён. Теперь можно войти с новым паролем.",
    invalid: "Ссылка устарела или недействительна. Запросите новое письмо.",
  },
  uk: {
    forgot: "Забули пароль?",
    title: "Відновлення пароля",
    sub: "Введіть email — ми надішлемо лист із посиланням для скидання пароля.",
    send: "Надіслати лист",
    sent: "Лист надіслано. Відкрийте його та перейдіть за посиланням, щоб створити новий пароль.",
    back: "Назад до входу",
    newTitle: "Новий пароль",
    newPh: "Новий пароль (не менше 6 символів)",
    save: "Зберегти пароль",
    done: "Пароль змінено. Тепер можна увійти з новим паролем.",
    invalid: "Посилання застаріло або недійсне. Запросіть новий лист.",
  },
  en: {
    forgot: "Forgot password?",
    title: "Reset password",
    sub: "Enter your email and we'll send you a link to reset your password.",
    send: "Send email",
    sent: "Email sent. Open it and follow the link to set a new password.",
    back: "Back to sign in",
    newTitle: "New password",
    newPh: "New password (at least 6 characters)",
    save: "Save password",
    done: "Password changed. You can now sign in with your new password.",
    invalid: "The link has expired or is invalid. Request a new email.",
  },
};

export function resetCopy(lang: string) {
  return copy[lang as keyof typeof copy] ?? copy.en;
}
