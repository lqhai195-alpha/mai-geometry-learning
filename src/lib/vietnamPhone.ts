const VIETNAM_MOBILE_PATTERN = /^0(?:3|5|7|8|9)\d{8}$/

export function normalizeVietnamMobileNumber(value: string): string | null {
  const digits = value.trim().replace(/\D/g, '')
  const national = digits.startsWith('84')
    ? `0${digits.slice(2)}`
    : digits

  if (!VIETNAM_MOBILE_PATTERN.test(national)) return null
  return `+84${national.slice(1)}`
}

export function formatVietnamMobileNumber(value: string): string | null {
  const normalized = normalizeVietnamMobileNumber(value)
  if (!normalized) return null
  const national = `0${normalized.slice(3)}`
  return `${national.slice(0, 4)} ${national.slice(4, 7)} ${national.slice(7)}`
}

export function vietnamMobileContact(value: string | null | undefined) {
  const normalized = value ? normalizeVietnamMobileNumber(value) : null
  if (!normalized) {
    return {
      phoneNumber: null,
      displayPhone: null,
      telHref: null,
      zaloHref: null,
    }
  }

  return {
    phoneNumber: normalized,
    displayPhone: formatVietnamMobileNumber(normalized),
    telHref: `tel:${normalized}`,
    zaloHref: `https://zalo.me/${normalized.slice(1)}`,
  }
}
