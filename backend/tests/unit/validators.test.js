const {
  isValidPassword, validateRegistration, isValidDateString, validateAvailability,
  generateSlots, isPastSlot, canCancel, canTransition, weekdayOf,
} = require("../../src/utils/validators");

describe("registration validation", () => {
  test("accepts valid data", () => {
    expect(validateRegistration({ name: "Minahil", email: "m@test.com", password: "Passw0rd1" })).toEqual([]);
  });
  test("rejects missing/invalid fields", () => {
    const errors = validateRegistration({ name: "", email: "bad", password: "123" });
    expect(errors).toHaveLength(3);
  });
});

describe("password validation", () => {
  test.each([["short1", false], ["onlyletters", false], ["12345678", false], ["Passw0rd1", true]])("%s -> %s", (p, ok) => {
    expect(isValidPassword(p)).toBe(ok);
  });
});

describe("date/time validation", () => {
  test("valid and invalid dates", () => {
    expect(isValidDateString("2030-02-28")).toBe(true);
    expect(isValidDateString("2030-02-30")).toBe(false);
    expect(isValidDateString("28-02-2030")).toBe(false);
  });
  test("past slots are detected", () => {
    const now = new Date(2030, 0, 10, 12, 0);
    expect(isPastSlot("2030-01-09", "15:00", now)).toBe(true);
    expect(isPastSlot("2030-01-10", "11:30", now)).toBe(true);
    expect(isPastSlot("2030-01-10", "12:30", now)).toBe(false);
    expect(isPastSlot("2030-01-11", "08:00", now)).toBe(false);
  });
});

describe("availability and slots", () => {
  const availability = [{ day: "Monday", startTime: "09:00", endTime: "11:00" }];
  test("2030-01-07 is a Monday", () => expect(weekdayOf("2030-01-07")).toBe("Monday"));
  test("generates 30-minute slots on matching day", () => {
    expect(generateSlots(availability, "2030-01-07")).toEqual(["09:00", "09:30", "10:00", "10:30"]);
  });
  test("no slots on other days", () => expect(generateSlots(availability, "2030-01-08")).toEqual([]));
  test("validates availability entries", () => {
    expect(validateAvailability(availability)).toEqual([]);
    expect(validateAvailability([{ day: "Funday", startTime: "09:00", endTime: "10:00" }])).toHaveLength(1);
    expect(validateAvailability([{ day: "Monday", startTime: "11:00", endTime: "09:00" }])).toHaveLength(1);
  });
});

describe("appointment cancellation / status logic", () => {
  test("only active appointments can be cancelled", () => {
    expect(canCancel("booked")).toBe(true);
    expect(canCancel("confirmed")).toBe(true);
    expect(canCancel("completed")).toBe(false);
    expect(canCancel("cancelled")).toBe(false);
  });
  test("status transitions", () => {
    expect(canTransition("booked", "confirmed")).toBe(true);
    expect(canTransition("confirmed", "completed")).toBe(true);
    expect(canTransition("cancelled", "confirmed")).toBe(false);
    expect(canTransition("completed", "cancelled")).toBe(false);
  });
});
