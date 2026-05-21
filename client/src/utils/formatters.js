export function currency(value = 0, code = "USD") {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: code,
    maximumFractionDigits: 0
  }).format(value);
}

export function shortDate(value) {
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(value));
}

export function percent(value = 0) {
  return `${Math.round(value)}%`;
}
