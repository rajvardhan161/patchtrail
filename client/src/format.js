const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export const formatDate = (value) => dateFormat.format(new Date(value));

export function formatMinutes(total) {
  if (total < 60) return `${total}m`;
  const hours = Math.floor(total / 60);
  if (hours < 24) return `${hours}h ${total % 60}m`;
  return `${Math.floor(hours / 24)}d ${hours % 24}h`;
}

export function duration(from, to = new Date()) {
  return formatMinutes(Math.max(0, Math.round((new Date(to) - new Date(from)) / 60_000)));
}
