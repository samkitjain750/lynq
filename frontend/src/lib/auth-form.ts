/** Strip Windows paste/autofill stray carriage returns without trimming password bytes. */
export function normalizeAuthPassword(value: string) {
  return value.replace(/\r/g, "");
}

export function readFormString(form: HTMLFormElement, name: string, fallback = "") {
  const raw = form.elements.namedItem(name);
  if (raw instanceof HTMLInputElement) return raw.value;
  return fallback;
}
