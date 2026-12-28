import test from "node:test";
import assert from "node:assert/strict";
import { getVaccinationReminderWindowDays } from "../src/utils/vaccinationReminder.js";

test("uses the default vaccination reminder window and clamps its configured bounds", () => {
  const previousValue = process.env.VACCINATION_REMINDER_DAYS;
  try {
    delete process.env.VACCINATION_REMINDER_DAYS;
    assert.equal(getVaccinationReminderWindowDays(), 30);

    process.env.VACCINATION_REMINDER_DAYS = "0";
    assert.equal(getVaccinationReminderWindowDays(), 1);

    process.env.VACCINATION_REMINDER_DAYS = "500";
    assert.equal(getVaccinationReminderWindowDays(), 365);
  } finally {
    if (previousValue === undefined) delete process.env.VACCINATION_REMINDER_DAYS;
    else process.env.VACCINATION_REMINDER_DAYS = previousValue;
  }
});
