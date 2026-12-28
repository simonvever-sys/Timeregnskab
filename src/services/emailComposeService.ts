import type { MonthlyReport, PeriodReport, WeeklyReport } from './reportService';
import { monthlyReportText, periodReportText, periodTitle, weeklyReportText } from './reportService';
export interface ComposedEmail {
  recipient: string;
  subject: string;
  body: string;
  mailto: string;
}
export function composeWeeklyEmail(recipient: string, report: WeeklyReport): ComposedEmail {
  const subject = `Timeregnskab – Uge ${report.weekNumber} / ${report.startDate.slice(0, 4)}`;
  const body = weeklyReportText(report);
  return createEmail(recipient, subject, body);
}
export function composeMonthlyEmail(recipient: string, report: MonthlyReport): ComposedEmail {
  const month = new Intl.DateTimeFormat('da-DK', { month: 'long', year: 'numeric' }).format(
    new Date(report.year, report.month, 1),
  );
  return createEmail(recipient, `Timeregnskab – ${month}`, monthlyReportText(report));
}
export function composePeriodEmail(recipient: string, report: PeriodReport): ComposedEmail {
  return createEmail(recipient, `Timeregnskab – ${periodTitle(report)}`, periodReportText(report));
}
export function createEmail(recipient: string, subject: string, body: string): ComposedEmail {
  if (!recipient.trim()) throw new Error('Du mangler at angive modtagerens e-mailadresse.');
  const cleanRecipient = recipient.trim();
  return {
    recipient: cleanRecipient,
    subject,
    body,
    mailto: `mailto:${encodeURIComponent(cleanRecipient)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
  };
}
export function openMailClient(email: ComposedEmail): void {
  try {
    window.location.href = email.mailto;
  } catch {
    throw new Error(
      'Vi kunne ikke åbne din mail-app. Kontrollér, at der er konfigureret en standardmail-app.',
    );
  }
}
