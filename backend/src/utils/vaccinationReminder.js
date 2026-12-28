export const getVaccinationReminderWindowDays = () => (
  Math.min(Math.max(Number(process.env.VACCINATION_REMINDER_DAYS || 30), 1), 365)
);
