/**
 * Prototype enquiry handling. Nothing leaves the browser.
 * To go live, replace `saveTestEnquiry` with a call to an approved backend,
 * and add consent wording reviewed by the developer.
 */
export const INTERESTS = ['General enquiry', 'Brochure request', 'Site visit', 'Apartment details', 'Price information'] as const
export type Interest = (typeof INTERESTS)[number]

export type Enquiry = { name: string; phone: string; email: string; interest: Interest; date: string; message: string }
export type Saved = Enquiry & { ref: string }

const KEY = 'grand-oak-test-enquiries'
let memory: Saved[] = []

export function readTestEnquiries(): Saved[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]')
  } catch {
    return memory
  }
}
function write(list: Saved[]) {
  memory = list
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    /* storage blocked: the in-memory copy still works for this visit */
  }
}
export function saveTestEnquiry(e: Enquiry): Saved {
  const saved = { ...e, ref: `TEST-${Date.now().toString(36).slice(-5).toUpperCase()}` }
  write([...readTestEnquiries(), saved].slice(-10))
  return saved
}
export const clearTestEnquiries = () => write([])

export function validate(e: Enquiry, today: string) {
  const errors: Partial<Record<keyof Enquiry, string>> = {}
  if (e.name.trim().length < 2) errors.name = 'Enter your full name.'
  const digits = e.phone.replace(/[\s-]/g, '').replace(/^(\+91|0)/, '')
  if (!/^[6-9]\d{9}$/.test(digits)) errors.phone = 'Enter a 10 digit Indian mobile number.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.email.trim())) errors.email = 'Enter an email address like name@example.com.'
  if (e.interest === 'Site visit' && e.date && e.date < today) errors.date = 'Choose today or a later date.'
  return errors
}

export function whatsappText(e: Enquiry) {
  return [
    '[Test message from a concept prototype]',
    `Hello, I am interested in Grand Oak, Sector 8, Haryana (${e.interest.toLowerCase()}).`,
    e.name.trim() && `Name: ${e.name.trim()}`,
    e.interest === 'Site visit' && e.date && `Preferred visit date: ${e.date}`,
    e.message.trim(),
  ].filter(Boolean).join('\n')
}
