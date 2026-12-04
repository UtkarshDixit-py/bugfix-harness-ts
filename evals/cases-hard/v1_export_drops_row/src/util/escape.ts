/** Quote a CSV field if it contains a comma, quote or newline. */
export function escapeField(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}
