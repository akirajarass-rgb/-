/*
  Автотесты правил приложения. Запуск: npm test
  Каждый тест строит маленький набор данных и проверяет одно правило.
*/
import { describe, expect, it } from "vitest";
import type { AppState } from "@/lib/types";
import {
  bookSession,
  cancelBooking,
  cancelSession,
  createSessions,
  deletePayment,
  DomainError,
  markAttended,
  markNoShow,
  recordPayment,
  registerClient,
  rescheduleBooking,
  revertMark,
} from "./rules";
import { activeMembership, seatsTaken } from "./selectors";

/** «Сейчас» в тестах: вторник 1 декабря 2026, 10:00 по Алматы */
const NOW = new Date("2026-12-01T10:00:00+05:00");

function makeState(): AppState {
  return {
    version: 1,
    trainer: { firstName: "Т", lastName: "Т", email: "trainer@example.com", phone: "+7 700 000 00 00" },
    services: [
      { id: "ind", name: "Силовая", description: "", durationMin: 60, kind: "individual", capacity: 1 },
      { id: "grp", name: "Стретчинг", description: "", durationMin: 60, kind: "group", capacity: 2 },
    ],
    sessions: [
      { id: "g1", serviceId: "grp", date: "2026-12-02", start: "18:00", durationMin: 60, capacity: 2 },
      { id: "i1", serviceId: "ind", date: "2026-12-02", start: "18:30", durationMin: 60, capacity: 1 },
      { id: "i2", serviceId: "ind", date: "2026-12-03", start: "09:00", durationMin: 60, capacity: 1 },
      { id: "soon", serviceId: "ind", date: "2026-12-01", start: "15:00", durationMin: 60, capacity: 1 },
      { id: "past", serviceId: "ind", date: "2026-12-01", start: "08:00", durationMin: 60, capacity: 1 },
      { id: "far", serviceId: "ind", date: "2027-01-20", start: "10:00", durationMin: 60, capacity: 1 },
    ],
    bookings: [],
    clients: ["c1", "c2", "c3"].map((id) => ({
      id,
      firstName: "Тест",
      lastName: id,
      phone: "+7 700 000 00 00",
      email: `${id}@example.com`,
      registeredAt: "2026-11-01",
      trainerNote: "",
    })),
    plans: [{ id: "p4", name: "4 тренировки", sessions: 4, priceKzt: 24000, validityDays: 30 }],
    memberships: [
      { id: "m1", clientId: "c1", planId: "p4", startsAt: "2026-11-20", expiresAt: "2026-12-20", sessionsTotal: 4, sessionsUsed: 0 },
    ],
    payments: [],
    workingHours: [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({ weekday, isWorking: weekday <= 5, from: "08:00", to: "20:00" })),
    daysOff: [],
    settings: { cancelHours: 12, bookingWindowDays: 14, autoConfirm: false, chargeNoShow: true },
  };
}

/** Добавить «прошедшую» запись напрямую, минуя проверку времени */
function withPastBooking(st: AppState, clientId: string): AppState {
  return {
    ...st,
    bookings: [...st.bookings, { id: "bp", sessionId: "past", clientId, status: "confirmed", createdAt: "2026-11-30T10:00:00Z" }],
  };
}

const expectRule = (fn: () => unknown, text: RegExp) => {
  expect(fn).toThrow(DomainError);
  expect(fn).toThrow(text);
};

describe("Запись на тренировку", () => {
  it("создаёт запись со статусом «Забронирована»", () => {
    const st = bookSession(makeState(), { clientId: "c1", sessionId: "g1" }, NOW);
    expect(st.bookings).toHaveLength(1);
    expect(st.bookings[0].status).toBe("booked");
  });

  it("при автоподтверждении сразу «Подтверждена»", () => {
    const base = makeState();
    const st = bookSession({ ...base, settings: { ...base.settings, autoConfirm: true } }, { clientId: "c1", sessionId: "g1" }, NOW);
    expect(st.bookings[0].status).toBe("confirmed");
  });

  it("не даёт записаться дважды на одну тренировку", () => {
    const st = bookSession(makeState(), { clientId: "c1", sessionId: "g1" }, NOW);
    expectRule(() => bookSession(st, { clientId: "c1", sessionId: "g1" }, NOW), /уже записаны/);
  });

  it("не даёт превысить число мест в группе", () => {
    let st = bookSession(makeState(), { clientId: "c1", sessionId: "g1" }, NOW);
    st = bookSession(st, { clientId: "c2", sessionId: "g1" }, NOW);
    expectRule(() => bookSession(st, { clientId: "c3", sessionId: "g1" }, NOW), /мест нет/);
    expect(seatsTaken(st, "g1")).toBe(2);
  });

  it("индивидуальную тренировку может занять только один клиент", () => {
    const st = bookSession(makeState(), { clientId: "c1", sessionId: "i2" }, NOW);
    expectRule(() => bookSession(st, { clientId: "c2", sessionId: "i2" }, NOW), /мест нет/);
  });

  it("не даёт записаться на две тренировки, пересекающиеся по времени", () => {
    const st = bookSession(makeState(), { clientId: "c1", sessionId: "g1" }, NOW);
    expectRule(() => bookSession(st, { clientId: "c1", sessionId: "i1" }, NOW), /на это время/);
  });

  it("не даёт записаться на прошедшую тренировку", () => {
    expectRule(() => bookSession(makeState(), { clientId: "c1", sessionId: "past" }, NOW), /началась/);
  });

  it("не даёт записаться дальше окна записи", () => {
    expectRule(() => bookSession(makeState(), { clientId: "c1", sessionId: "far" }, NOW), /14 дней/);
  });

  it("после отмены место освобождается и можно записаться снова", () => {
    let st = bookSession(makeState(), { clientId: "c1", sessionId: "i2" }, NOW);
    st = cancelBooking(st, { bookingId: st.bookings[0].id, by: "client" }, NOW);
    st = bookSession(st, { clientId: "c2", sessionId: "i2" }, NOW);
    expect(seatsTaken(st, "i2")).toBe(1);
  });

  it("не меняет исходные данные (ошибка не ломает состояние наполовину)", () => {
    const base = makeState();
    const snapshot = JSON.stringify(base);
    bookSession(base, { clientId: "c1", sessionId: "g1" }, NOW);
    expect(JSON.stringify(base)).toBe(snapshot);
  });
});

describe("Отмена и перенос", () => {
  it("ранняя отмена — без пометки «поздняя»", () => {
    let st = bookSession(makeState(), { clientId: "c1", sessionId: "i2" }, NOW);
    st = cancelBooking(st, { bookingId: st.bookings[0].id, by: "client" }, NOW);
    expect(st.bookings[0]).toMatchObject({ status: "cancelled", lateCancel: false });
  });

  it("отмена меньше чем за 12 часов помечается как поздняя", () => {
    let st = bookSession(makeState(), { clientId: "c1", sessionId: "soon" }, NOW);
    st = cancelBooking(st, { bookingId: st.bookings[0].id, by: "client" }, NOW);
    expect(st.bookings[0]).toMatchObject({ status: "cancelled", lateCancel: true });
  });

  it("перенос отменяет старую запись и создаёт новую", () => {
    let st = bookSession(makeState(), { clientId: "c1", sessionId: "g1" }, NOW);
    st = rescheduleBooking(st, { bookingId: st.bookings[0].id, newSessionId: "i2" }, NOW);
    expect(st.bookings.map((b) => [b.sessionId, b.status])).toEqual([
      ["g1", "cancelled"],
      ["i2", "booked"],
    ]);
  });

  it("если новое время занято — перенос не происходит, старая запись остаётся", () => {
    let st = bookSession(makeState(), { clientId: "c2", sessionId: "i2" }, NOW);
    st = bookSession(st, { clientId: "c1", sessionId: "g1" }, NOW);
    const before = st;
    expectRule(() => rescheduleBooking(st, { bookingId: st.bookings[1].id, newSessionId: "i2" }, NOW), /мест нет/);
    expect(st).toBe(before);
    expect(st.bookings[1].status).toBe("booked");
  });

  it("поздний перенос запрещён", () => {
    const st = bookSession(makeState(), { clientId: "c1", sessionId: "soon" }, NOW);
    expectRule(() => rescheduleBooking(st, { bookingId: st.bookings[0].id, newSessionId: "i2" }, NOW), /не позднее/);
  });

  it("отмена тренировки тренером отменяет все записи на неё", () => {
    let st = bookSession(makeState(), { clientId: "c1", sessionId: "g1" }, NOW);
    st = bookSession(st, { clientId: "c2", sessionId: "g1" }, NOW);
    st = cancelSession(st, { sessionId: "g1" }, NOW);
    expect(st.bookings.every((b) => b.status === "cancelled")).toBe(true);
    expect(st.sessions.find((s) => s.id === "g1")?.cancelled).toBe(true);
  });
});

describe("Посещения и списание с абонемента", () => {
  it("отметка «Пришёл» списывает одно занятие", () => {
    const st = markAttended(withPastBooking(makeState(), "c1"), { bookingId: "bp" }, NOW);
    expect(st.bookings[0]).toMatchObject({ status: "completed", membershipId: "m1" });
    expect(st.memberships[0].sessionsUsed).toBe(1);
  });

  it("повторно отметить посещение нельзя (нет двойного списания)", () => {
    const st = markAttended(withPastBooking(makeState(), "c1"), { bookingId: "bp" }, NOW);
    expectRule(() => markAttended(st, { bookingId: "bp" }, NOW), /уже отмечено/);
  });

  it("нельзя отметить посещение до начала тренировки", () => {
    const st = bookSession(makeState(), { clientId: "c1", sessionId: "g1" }, NOW);
    expectRule(() => markAttended(st, { bookingId: st.bookings[0].id }, NOW), /после начала/);
  });

  it("без абонемента посещение фиксируется без списания", () => {
    const st = markAttended(withPastBooking(makeState(), "c2"), { bookingId: "bp" }, NOW);
    expect(st.bookings[0]).toMatchObject({ status: "completed", membershipId: null });
  });

  it("исправление отметки возвращает занятие на абонемент", () => {
    let st = markAttended(withPastBooking(makeState(), "c1"), { bookingId: "bp" }, NOW);
    st = revertMark(st, { bookingId: "bp" });
    expect(st.memberships[0].sessionsUsed).toBe(0);
    expect(st.bookings[0].status).toBe("confirmed");
  });

  it("неявка по поздней отмене списывает занятие", () => {
    let st = bookSession(makeState(), { clientId: "c1", sessionId: "soon" }, NOW);
    st = cancelBooking(st, { bookingId: st.bookings[0].id, by: "client" }, NOW);
    st = markNoShow(st, { bookingId: st.bookings[0].id }, NOW);
    expect(st.bookings[0].status).toBe("no_show");
    expect(st.memberships[0].sessionsUsed).toBe(1);
  });

  it("неявка без списания, если так настроено", () => {
    const base = withPastBooking(makeState(), "c1");
    const st = markNoShow({ ...base, settings: { ...base.settings, chargeNoShow: false } }, { bookingId: "bp" }, NOW);
    expect(st.memberships[0].sessionsUsed).toBe(0);
  });

  it("закончившийся абонемент не считается действующим", () => {
    const base = makeState();
    const st = { ...base, memberships: [{ ...base.memberships[0], sessionsUsed: 4 }] };
    expect(activeMembership(st, "c1", "2026-12-01")).toBeUndefined();
  });
});

describe("Расписание тренера", () => {
  const input = { serviceId: "ind", date: "2026-12-04", start: "10:00", durationMin: 60, capacity: 1, repeatWeeks: 0 };

  it("создаёт тренировку", () => {
    const st = createSessions(makeState(), input, NOW);
    expect(st.sessions).toHaveLength(7);
  });

  it("серия с 4 повторами создаёт 5 тренировок", () => {
    const st = createSessions(makeState(), { ...input, repeatWeeks: 4 }, NOW);
    expect(st.sessions.length - makeState().sessions.length).toBe(5);
  });

  it("не даёт создать пересекающиеся тренировки", () => {
    expectRule(() => createSessions(makeState(), { ...input, date: "2026-12-02", start: "18:15" }, NOW), /пересекается/);
  });

  it("не даёт создать тренировку в выходной или вне рабочих часов", () => {
    expectRule(() => createSessions(makeState(), { ...input, date: "2026-12-05" }, NOW), /вне рабочих часов/);
    expectRule(() => createSessions(makeState(), { ...input, start: "19:30" }, NOW), /вне рабочих часов/);
  });

  it("серия создаётся целиком или не создаётся вовсе", () => {
    // Первая дата свободна, но через неделю (10.12) в 18:00 уже стоит тренировка → вся серия отклоняется
    const base = makeState();
    const st = { ...base, sessions: [...base.sessions, { id: "x", serviceId: "grp", date: "2026-12-10", start: "18:00", durationMin: 60, capacity: 2 }] };
    expectRule(() => createSessions(st, { ...input, date: "2026-12-03", start: "18:00", repeatWeeks: 2 }, NOW), /10\.12\.2026 18:00: пересекается/);
  });
});

describe("Оплаты и регистрация", () => {
  it("оплата по тарифу выдаёт абонемент", () => {
    const st = recordPayment(makeState(), { clientId: "c2", planId: "p4", amountKzt: 24000, date: "2026-12-01", method: "cash", comment: "" });
    expect(st.payments).toHaveLength(1);
    expect(activeMembership(st, "c2", "2026-12-01")).toMatchObject({ sessionsTotal: 4, expiresAt: "2026-12-31" });
  });

  it("сумма должна быть положительным целым числом", () => {
    expectRule(
      () => recordPayment(makeState(), { clientId: "c2", planId: null, amountKzt: -5, date: "2026-12-01", method: "cash", comment: "" }),
      /Сумма/,
    );
  });

  it("нельзя удалить оплату, если по её абонементу уже списаны занятия", () => {
    let st = recordPayment(makeState(), { clientId: "c2", planId: "p4", amountKzt: 24000, date: "2026-12-01", method: "cash", comment: "" });
    st = markAttended(withPastBooking(st, "c2"), { bookingId: "bp" }, NOW);
    expectRule(() => deletePayment(st, { id: st.payments[0].id }), /уже списаны/);
  });

  it("регистрация проверяет почту и не допускает дублей", () => {
    const ok = { id: "new", firstName: "Новый", lastName: "Клиент", phone: "+7 700 111 22 33", email: "new@example.com" };
    expect(registerClient(makeState(), ok, NOW).clients).toHaveLength(4);
    expectRule(() => registerClient(makeState(), { ...ok, email: "c1@example.com" }, NOW), /уже зарегистрирована/);
    expectRule(() => registerClient(makeState(), { ...ok, email: "плохая-почта" }, NOW), /почта/);
  });
});
