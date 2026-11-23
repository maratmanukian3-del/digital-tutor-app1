import {
  addDays,
  addPayment,
  iso,
  money,
  recordLesson,
  setLessonStatus,
  type Student,
} from "./tutor-data";

/**
 * Демонстрационные ученики: уроки на этой неделе, прошлые отметки,
 * полная и частичная оплата. Все помечены `demo: true` и удаляются пачкой.
 */
export function createDemoStudents(now = new Date()): Student[] {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const monday = addDays(today, -((today.getDay() + 6) % 7));
  const lastMonday = addDays(monday, -7);
  const lastFriday = addDays(monday, -3);
  const lastSaturday = addDays(monday, -2);
  // расчётный период — текущий месяц, чтобы долги демо-учеников были понятны
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const dueDay = iso(monthStart);

  const base = {
    age: 12,
    note: "",
    homework: "",
    materials: "",
    submitted: false,
    done: false,
    demo: true,
  };

  const anna: Student = {
    ...base,
    id: "demo-anna",
    name: "Анна Ковальчук",
    age: 14,
    level: "Английский · B1",
    price: 350,
    time: "16:00",
    // урок сегодня + два регулярных дня, чтобы демо-кабинет не был пустым
    weekdays: [...new Set([today.getDay(), 1, 3])].sort(),
    durationMin: 60,
    note: "Готовимся к B2, акцент на speaking",
    homework: "Unit 4, exercises 3–5 + essay about travelling",
    homeworkDate: iso(addDays(today, -2)),
    materials: "Gateway B1+, Unit 4",
    since: iso(monthStart),
    payDue: dueDay,
    payAmount: 2800,
    telegram: "",
    phone: "+380501112233",
  };

  const mark: Student = {
    ...base,
    id: "demo-mark",
    name: "Марк Шевченко",
    age: 11,
    level: "Математика · 6 класс",
    price: 300,
    time: "17:30",
    weekdays: [1, 4],
    durationMin: 60,
    note: "Дроби даются тяжело, нужны карточки",
    homework: "№ 124, 125 — дроби",
    homeworkDate: iso(today),
    materials: "Мерзляк, §12",
    since: iso(monthStart),
    payDue: dueDay,
    payAmount: 2400,
    phone: "+380671234567",
  };

  const sofia: Student = {
    ...base,
    id: "demo-sofia",
    name: "София Литвин",
    age: 17,
    level: "Подготовка к НМТ · математика",
    price: 450,
    time: "10:00",
    weekdays: [6],
    durationMin: 90,
    note: "Сильная, нужен разбор сложных задач",
    homework: "Пробный тест №3, часть 2",
    homeworkDate: iso(addDays(today, -1)),
    materials: "Збірник НМТ 2026",
    since: iso(monthStart),
    payDue: dueDay,
    payAmount: 1800,
    telegram: "",
  };

  // прошлые уроки: два проведённых, один пропуск
  const annaDone = recordLesson(anna, true, new Date(`${iso(lastMonday)}T16:00:00`));
  const markDone = recordLesson(mark, true, new Date(`${iso(lastMonday)}T17:30:00`));
  const sofiaAbsent = setLessonStatus(sofia, iso(lastSaturday), "absent");

  // оплаты: Анна закрыла месяц, Марк внёс часть
  const annaPaid = addPayment(annaDone, 2800, new Date(`${iso(lastFriday)}T12:00:00`), {
    note: "Наличные за месяц",
  });
  const markPartial = addPayment(markDone, 900, new Date(`${iso(lastFriday)}T18:00:00`), {
    note: "Первая часть",
  });

  return [annaPaid, markPartial, sofiaAbsent].map((s) => ({ ...s, price: money(s.price) }));
}

/** Удалить только демо-учеников */
export function withoutDemo(students: Student[]): Student[] {
  return students.filter((s) => !s.demo);
}
