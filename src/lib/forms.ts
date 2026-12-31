/* Small readers for form fields. Everything from a browser is untrusted. */
export const formText = (form: FormData, key: string, limit: number) => String(form.get(key) ?? '').trim().slice(0, limit)

export const formId = (value: FormDataEntryValue | null) => {
  const n = Number(value)
  return Number.isInteger(n) && n > 0 && n <= 2_147_483_647 ? n : 0
}
