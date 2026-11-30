import type { Language } from "./app-settings";

type ResetAccountCopy = {
  clearTitle: string;
  clearHint: string;
  clearBtn: string;
  clearConfirm: string;
  clearCancel: string;
  clearDone: string;
};

const COPY: Record<Language, ResetAccountCopy> = {
  ru: {
    clearTitle: "Очистить все данные аккаунта",
    clearHint: "Удалит всех учеников, уроки, оплаты и заметки, чтобы начать с нуля.",
    clearBtn: "Очистить всё",
    clearConfirm: "Удалить все данные?",
    clearCancel: "Отмена",
    clearDone: "Все данные очищены — теперь везде 0.",
  },
  uk: {
    clearTitle: "Очистити всі дані акаунта",
    clearHint: "Видалить усіх учнів, уроки, оплати та нотатки, щоб почати з нуля.",
    clearBtn: "Очистити все",
    clearConfirm: "Видалити всі дані?",
    clearCancel: "Скасувати",
    clearDone: "Усі дані очищено — тепер всюди 0.",
  },
  en: {
    clearTitle: "Clear all account data",
    clearHint: "Removes all students, lessons, payments, and notes to start from zero.",
    clearBtn: "Clear all",
    clearConfirm: "Delete all data?",
    clearCancel: "Cancel",
    clearDone: "All data cleared — everything is at 0.",
  },
  zh: {
    clearTitle: "清空账户全部数据",
    clearHint: "删除所有学生、课程、付款和笔记，从零开始。",
    clearBtn: "全部清空",
    clearConfirm: "确定删除全部数据？",
    clearCancel: "取消",
    clearDone: "全部数据已清空，现在一切归零。",
  },
  fr: {
    clearTitle: "Effacer toutes les données du compte",
    clearHint: "Supprime tous les élèves, cours, paiements et notes pour repartir à zéro.",
    clearBtn: "Tout effacer",
    clearConfirm: "Supprimer toutes les données ?",
    clearCancel: "Annuler",
    clearDone: "Toutes les données ont été effacées.",
  },
  es: {
    clearTitle: "Borrar todos los datos de la cuenta",
    clearHint: "Elimina todos los alumnos, clases, pagos y notas para empezar desde cero.",
    clearBtn: "Borrar todo",
    clearConfirm: "¿Eliminar todos los datos?",
    clearCancel: "Cancelar",
    clearDone: "Todos los datos borrados: ahora todo está en 0.",
  },
  de: {
    clearTitle: "Alle Kontodaten löschen",
    clearHint: "Entfernt alle Schüler, Stunden, Zahlungen und Notizen für einen Neustart.",
    clearBtn: "Alles löschen",
    clearConfirm: "Alle Daten wirklich löschen?",
    clearCancel: "Abbrechen",
    clearDone: "Alle Daten gelöscht — jetzt steht alles auf 0.",
  },
};

export function resetAccountCopy(lang: Language): ResetAccountCopy {
  return COPY[lang] ?? COPY.ru;
}
