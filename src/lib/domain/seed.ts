/*
  НАЧАЛЬНЫЕ ТЕСТОВЫЕ ДАННЫЕ.
  Все люди, телефоны и почты вымышлены (домен example.com зарезервирован для примеров).
  Данные строятся относительно переданной даты «сегодня», поэтому календарь всегда заполнен.
  Кнопка «Сбросить демо-данные» заново вызывает createSeed().
*/
import { addDays, weekday } from "@/lib/date";
import type {
  AppState,
  Booking,
  BookingStatus,
  Client,
  ClientMembership,
  MembershipPlan,
  Payment,
  PaymentMethod,
  Service,
  Session,
} from "@/lib/types";

export const DEMO_TRAINER_EMAIL = "trainer@example.com";

const services: Service[] = [
  { id: "strength", name: "Силовая тренировка", description: "Работа со свободными весами и тренажёрами", durationMin: 60, kind: "individual", capacity: 1 },
  { id: "stretch", name: "Стретчинг", description: "Растяжка и мобильность в мини-группе", durationMin: 60, kind: "group", capacity: 8 },
  { id: "pilates", name: "Пилатес", description: "Мышцы кора, осанка и контроль движения", durationMin: 55, kind: "group", capacity: 6 },
  { id: "lfk", name: "ЛФК", description: "Лечебная физкультура и восстановление", durationMin: 45, kind: "individual", capacity: 1 },
  { id: "mfr", name: "МФР", description: "Миофасциальный релиз, работа с роллом и мячами", durationMin: 45, kind: "individual", capacity: 1 },
];

const plans: MembershipPlan[] = [
  { id: "single", name: "Разовая тренировка", sessions: 1, priceKzt: 7000, validityDays: 14 },
  { id: "p4", name: "Абонемент на 4 тренировки", sessions: 4, priceKzt: 24000, validityDays: 30 },
  { id: "p8", name: "Абонемент на 8 тренировок", sessions: 8, priceKzt: 44000, validityDays: 45 },
  { id: "p12", name: "Абонемент на 12 тренировок", sessions: 12, priceKzt: 60000, validityDays: 60 },
];

/** Шаблон недели: какие тренировки идут в какой день */
const weekTemplate: Record<number, Array<{ serviceId: string; start: string }>> = {
  1: [{ serviceId: "strength", start: "08:00" }, { serviceId: "lfk", start: "10:00" }, { serviceId: "strength", start: "12:00" }, { serviceId: "stretch", start: "18:00" }, { serviceId: "pilates", start: "19:00" }],
  2: [{ serviceId: "mfr", start: "09:00" }, { serviceId: "strength", start: "11:00" }, { serviceId: "pilates", start: "17:00" }, { serviceId: "strength", start: "18:30" }],
  3: [{ serviceId: "strength", start: "08:00" }, { serviceId: "lfk", start: "10:00" }, { serviceId: "mfr", start: "14:00" }, { serviceId: "stretch", start: "18:00" }, { serviceId: "pilates", start: "19:00" }],
  4: [{ serviceId: "mfr", start: "09:00" }, { serviceId: "strength", start: "11:00" }, { serviceId: "pilates", start: "17:00" }, { serviceId: "strength", start: "18:30" }],
  5: [{ serviceId: "strength", start: "08:00" }, { serviceId: "lfk", start: "10:00" }, { serviceId: "stretch", start: "18:00" }],
  6: [{ serviceId: "stretch", start: "10:00" }, { serviceId: "strength", start: "12:00" }, { serviceId: "mfr", start: "13:30" }],
  7: [],
};

/** Генератор псевдослучайных чисел — одинаковый результат при каждом запуске */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function createSeed(today: string): AppState {
  const clients: Client[] = [
    { id: "c1", firstName: "Айгерим", lastName: "Тестова", phone: "+7 700 000 00 01", email: "client1@example.com", registeredAt: addDays(today, -120), trainerNote: "Цель — осанка и общий тонус. Беречь поясницу." },
    { id: "c2", firstName: "Данияр", lastName: "Примеров", phone: "+7 700 000 00 02", email: "client2@example.com", registeredAt: addDays(today, -95), trainerNote: "Готовится к полумарафону." },
    { id: "c3", firstName: "Мария", lastName: "Образцова", phone: "+7 700 000 00 03", email: "client3@example.com", registeredAt: addDays(today, -80), trainerNote: "" },
    { id: "c4", firstName: "Арман", lastName: "Демонов", phone: "+7 700 000 00 04", email: "client4@example.com", registeredAt: addDays(today, -60), trainerNote: "После травмы колена — только ЛФК до января." },
    { id: "c5", firstName: "Елена", lastName: "Пробная", phone: "+7 700 000 00 05", email: "client5@example.com", registeredAt: addDays(today, -45), trainerNote: "" },
    { id: "c6", firstName: "Тимур", lastName: "Шаблонов", phone: "+7 700 000 00 06", email: "client6@example.com", registeredAt: addDays(today, -30), trainerNote: "Предпочитает утро." },
    { id: "c7", firstName: "Дина", lastName: "Макетова", phone: "+7 700 000 00 07", email: "client7@example.com", registeredAt: addDays(today, -14), trainerNote: "" },
    { id: "c8", firstName: "Ержан", lastName: "Черновиков", phone: "+7 700 000 00 08", email: "client8@example.com", registeredAt: addDays(today, -5), trainerNote: "Новый клиент, пробная тренировка." },
  ];

  /* ---------- Расписание и записи ---------- */
  const sessions: Session[] = [];
  const bookings: Booking[] = [];
  const rand = seeded(42);
  const serviceById = Object.fromEntries(services.map((s) => [s.id, s]));

  for (let offset = -35; offset <= 21; offset++) {
    const date = addDays(today, offset);
    for (const item of weekTemplate[weekday(date)]) {
      const service = serviceById[item.serviceId];
      const session: Session = {
        id: `s-${date}-${item.start.replace(":", "")}`,
        serviceId: service.id,
        date,
        start: item.start,
        durationMin: service.durationMin,
        capacity: service.capacity,
      };
      sessions.push(session);

      // Чем дальше в будущее — тем меньше записей
      const fill = offset < 0 ? 0.85 : offset < 7 ? 0.5 : 0.25;
      const wanted =
        service.kind === "individual" ? (rand() < fill ? 1 : 0) : Math.round(service.capacity * fill * (0.5 + rand() * 0.6));

      // Демо-клиента c1 записываем отдельно ниже, чтобы его данные были предсказуемыми
      const pool = clients.filter((c) => c.id !== "c1" && c.registeredAt <= date).map((c) => c.id);
      const chosen = new Set<string>();
      while (chosen.size < Math.min(wanted, session.capacity, pool.length)) {
        chosen.add(pool[Math.floor(rand() * pool.length)]);
      }

      for (const clientId of chosen) {
        let status: BookingStatus;
        if (offset < 0) {
          const r = rand();
          status = r < 0.84 ? "completed" : r < 0.93 ? "cancelled" : "no_show";
        } else {
          status = rand() < 0.55 ? "confirmed" : "booked";
        }
        bookings.push({
          id: `b-${session.id}-${clientId}`,
          sessionId: session.id,
          clientId,
          status,
          createdAt: `${addDays(date, -3)}T10:00:00+05:00`,
        });
      }
    }
  }

  // Записи демо-клиента — только на групповые тренировки, где есть места
  const groupSessions = sessions.filter((s) => serviceById[s.serviceId].kind === "group");
  const taken = (id: string) => bookings.filter((b) => b.sessionId === id && b.status !== "cancelled").length;
  const pastForC1 = groupSessions.filter((s) => s.date < today && s.date >= addDays(today, -20)).slice(-6);
  const futureForC1 = groupSessions.filter((s) => s.date > today && s.date <= addDays(today, 7)).slice(0, 3);
  pastForC1.forEach((s, i) => {
    if (taken(s.id) < s.capacity)
      bookings.push({ id: `b-${s.id}-c1`, sessionId: s.id, clientId: "c1", status: i === 2 ? "cancelled" : "completed", createdAt: `${addDays(s.date, -2)}T10:00:00+05:00` });
  });
  futureForC1.forEach((s, i) => {
    if (taken(s.id) < s.capacity)
      bookings.push({ id: `b-${s.id}-c1`, sessionId: s.id, clientId: "c1", status: i === 0 ? "confirmed" : "booked", createdAt: `${today}T09:00:00+05:00` });
  });

  /* ---------- Абонементы и оплаты ---------- */
  const membershipSeed: Array<{ clientId: string; planId: string; startOffset: number; used: number }> = [
    { clientId: "c1", planId: "p8", startOffset: -20, used: 5 },
    { clientId: "c2", planId: "p12", startOffset: -30, used: 9 },
    { clientId: "c3", planId: "p4", startOffset: -26, used: 3 },
    { clientId: "c4", planId: "p8", startOffset: -10, used: 2 },
    { clientId: "c5", planId: "p4", startOffset: -40, used: 4 },
    { clientId: "c6", planId: "p12", startOffset: -8, used: 2 },
    { clientId: "c7", planId: "p4", startOffset: -6, used: 1 },
    { clientId: "c8", planId: "single", startOffset: -1, used: 0 },
  ];
  const memberships: ClientMembership[] = membershipSeed.map((m, i) => {
    const plan = plans.find((p) => p.id === m.planId)!;
    const startsAt = addDays(today, m.startOffset);
    return {
      id: `m${i + 1}`,
      clientId: m.clientId,
      planId: plan.id,
      startsAt,
      expiresAt: addDays(startsAt, plan.validityDays),
      sessionsTotal: plan.sessions,
      sessionsUsed: m.used,
    };
  });
  memberships.push({ id: "m-old-1", clientId: "c1", planId: "p4", startsAt: addDays(today, -60), expiresAt: addDays(today, -30), sessionsTotal: 4, sessionsUsed: 4 });

  const methods: PaymentMethod[] = ["transfer", "card", "cash"];
  const payments: Payment[] = [
    ...memberships.map((m, i) => {
      const plan = plans.find((p) => p.id === m.planId)!;
      return { id: `pay-${m.id}`, clientId: m.clientId, amountKzt: plan.priceKzt, date: m.startsAt, method: methods[i % 3], comment: plan.name, membershipId: m.id };
    }),
    { id: "pay-x1", clientId: "c3", amountKzt: 7000, date: today, method: "cash" as const, comment: "Разовая тренировка" },
    { id: "pay-x2", clientId: "c5", amountKzt: 7000, date: addDays(today, -2), method: "transfer" as const, comment: "Разовая тренировка" },
  ];

  return {
    version: 1,
    trainer: { firstName: "Тренер", lastName: "Демо", email: DEMO_TRAINER_EMAIL, phone: "+7 700 000 00 00" },
    services,
    sessions,
    bookings,
    clients,
    plans,
    memberships,
    payments,
    workingHours: [
      { weekday: 1, isWorking: true, from: "08:00", to: "20:00" },
      { weekday: 2, isWorking: true, from: "08:00", to: "20:00" },
      { weekday: 3, isWorking: true, from: "08:00", to: "20:00" },
      { weekday: 4, isWorking: true, from: "08:00", to: "20:00" },
      { weekday: 5, isWorking: true, from: "08:00", to: "20:00" },
      { weekday: 6, isWorking: true, from: "10:00", to: "15:00" },
      { weekday: 7, isWorking: false, from: "10:00", to: "15:00" },
    ],
    daysOff: [],
    settings: { cancelHours: 12, bookingWindowDays: 14, autoConfirm: false, chargeNoShow: true },
  };
}
