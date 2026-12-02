export function isBlank(value) {
  return typeof value !== 'string' || value.trim().length === 0
}

export function parseDateInput(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '')
  if (!match) return null

  const [, year, month, day] = match
  const date = new Date(Number(year), Number(month) - 1, Number(day))
  if (
    date.getFullYear() !== Number(year)
    || date.getMonth() !== Number(month) - 1
    || date.getDate() !== Number(day)
  ) return null

  return value
}

export function getTodayLocalDate() {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function validateVisibleText(value, label) {
  return isBlank(value) ? `Informe ${label} com pelo menos um caractere visível.` : null
}

export function validatePositiveValue(value, label) {
  if (value === '' || value === null || value === undefined) {
    return `Informe ${label}.`
  }

  const parsedValue = Number(value)
  return Number.isFinite(parsedValue) && parsedValue > 0
    ? null
    : `O campo ${label} deve ser maior que zero.`
}

export function validateDateNotFuture(value, label, today = getTodayLocalDate()) {
  const parsedDate = parseDateInput(value)
  if (!parsedDate) return `Informe uma data válida para ${label}.`
  if (parsedDate > today) return `A data de ${label} não pode ser futura.`
  return null
}

export function validateDateOrder(startDate, endDate, startLabel, endLabel) {
  if (startDate && endDate && endDate < startDate) {
    return `A data de ${endLabel} não pode ser anterior à data de ${startLabel}.`
  }
  return null
}

export function validateUrl(value, label) {
  if (!value) return null

  try {
    new URL(value)
    return null
  } catch {
    return `Informe um endereço válido para ${label}.`
  }
}
