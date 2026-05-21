import cron from "node-cron";
import { sendScheduledDailyExpenseReports } from "./dailyExpenseReportService.js";
import { isEmailConfigured } from "./emailService.js";

let scheduledTask = null;

export function startReportScheduler() {
  if (scheduledTask) return scheduledTask;

  const schedule = process.env.DAILY_REPORT_CRON || "0 8 * * *";
  const timezone = process.env.REPORT_TIMEZONE || "Asia/Karachi";

  scheduledTask = cron.schedule(
    schedule,
    async () => {
      if (!isEmailConfigured()) {
        console.warn("Daily expense email skipped: SMTP is not configured");
        return;
      }

      const results = await sendScheduledDailyExpenseReports();
      console.log(`Daily expense email job completed for ${results.length} user(s)`);
    },
    { timezone }
  );

  console.log(`Daily expense email scheduler active: ${schedule} (${timezone})`);
  return scheduledTask;
}
