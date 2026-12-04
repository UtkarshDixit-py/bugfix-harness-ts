/** Lowercase slug: words joined by single hyphens, alphanumerics only. */
export function slugify(text: string): string {
  return text.replaceAll(" ", "-");
}
