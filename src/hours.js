const SCHEDULE = {
  weekday: { open: 10, close: 22, lastOrder: 21.5 },
  weekend: { open: 11, close: 23, lastOrder: 22.5 },
};

function jakartaHour() {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    hour: 'numeric',
    minute: 'numeric',
    hour12: false,
    weekday: 'short',
  });
  const parts = formatter.formatToParts(now);
  const hour = parseInt(parts.find(p => p.type === 'hour').value, 10);
  const minute = parseInt(parts.find(p => p.type === 'minute').value, 10);
  const day = parts.find(p => p.type === 'weekday').value;
  return { hour: hour + minute / 60, day };
}

export function isOpen() {
  const { hour, day } = jakartaHour();
  const isWeekend = day === 'Sat' || day === 'Sun';
  const sched = isWeekend ? SCHEDULE.weekend : SCHEDULE.weekday;
  return hour >= sched.open && hour < sched.lastOrder;
}

export function getNextOpenTime() {
  const { hour, day } = jakartaHour();
  const isWeekend = day === 'Sat' || day === 'Sun';
  const sched = isWeekend ? SCHEDULE.weekend : SCHEDULE.weekday;

  if (hour < sched.open) {
    return `hari ini jam ${sched.open}:00`;
  }
  const tomorrowIsWeekend = (day === 'Fri') || (day === 'Sat');
  const tomorrowSched = tomorrowIsWeekend ? SCHEDULE.weekend : SCHEDULE.weekday;
  return `besok jam ${tomorrowSched.open}:00`;
}

export function closedMessage() {
  return `🌙 Halo! Kedai Seblak Teh Wiwin lagi *tutup* nih.

Buka lagi ${getNextOpenTime()} ya.

Kalo mau pre-order, ketik *MENU* — gw catet pesanan kamu, besok pagi langsung di-proses 🙏`;
}
