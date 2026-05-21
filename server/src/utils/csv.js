export function toCsv(rows) {
  const headers = ["date", "description", "category", "paymentMode", "amount", "type", "classification", "notes"];
  const escapeValue = (value) => {
    const text = value == null ? "" : String(value);
    return `"${text.replaceAll('"', '""')}"`;
  };

  return [
    headers.join(","),
    ...rows.map((row) =>
      headers
        .map((header) => {
          if (header === "category") return escapeValue(row.category?.name);
          if (header === "date") return escapeValue(row.date?.toISOString?.().slice(0, 10) || row.date);
          return escapeValue(row[header]);
        })
        .join(",")
    )
  ].join("\n");
}
