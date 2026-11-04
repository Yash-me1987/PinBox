'use client';

import { useEffect, useMemo, useState } from 'react';
import { useLinks } from './use-links';

export function useReminders() {
  const { links, isLoading } = useLinks();
  const reminderLinks = useMemo(() => links.filter((link) => link.status !== 'archived' && link.reminder?.enabled && link.reminder.status !== 'dismissed').sort((a, b) => Date.parse(a.reminder?.dueDate ?? '9999-12-31') - Date.parse(b.reminder?.dueDate ?? '9999-12-31')), [links]);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const updateTime = () => setNow(Date.now());
    updateTime();
    const timer = window.setInterval(updateTime, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const overdue = now === null ? [] : reminderLinks.filter((link) => Boolean(link.reminder?.dueDate) && Date.parse(link.reminder!.dueDate!) < now && !Number.isNaN(Date.parse(link.reminder!.dueDate!)));
  overdue.sort((a, b) => Date.parse(a.reminder!.dueDate!) - Date.parse(b.reminder!.dueDate!));
  const dueToday = reminderLinks.filter((link) => {
    if (!link.reminder?.dueDate || now === null) return false;
    const due = new Date(link.reminder.dueDate); const today = new Date(now);
    return due.getFullYear() === today.getFullYear() && due.getMonth() === today.getMonth() && due.getDate() === today.getDate();
  });
  const upcoming = now === null ? [] : reminderLinks.filter((link) => link.reminder?.dueDate && !Number.isNaN(Date.parse(link.reminder.dueDate)) && Date.parse(link.reminder.dueDate) >= now && !dueToday.some((today) => today.id === link.id)).sort((a, b) => Date.parse(a.reminder!.dueDate!) - Date.parse(b.reminder!.dueDate!));
  return { reminderLinks, overdue, dueToday, upcoming, overdueCount: overdue.length, isLoading };
}
