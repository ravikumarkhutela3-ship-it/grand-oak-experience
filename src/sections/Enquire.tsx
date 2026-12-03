import { CalendarDays, Check, Copy, ExternalLink, FileText, Mail, MessageCircle, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { KNOWN_FACTS } from '../data/project'
import { clearTestEnquiries, INTERESTS, readTestEnquiries, saveTestEnquiry, validate, whatsappText, type Enquiry, type Interest, type Saved } from '../lib/enquiry'

const blank: Enquiry = { name: '', phone: '', email: '', interest: 'General enquiry', date: '', message: '' }

function Field({ label, error, children, id }: { label: string; error?: string; children: ReactNode; id: string }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-[0.82rem] font-medium">{label}</label>
      {children}
      {error && <p id={`${id}-error`} className="mt-1 text-[0.8rem] text-[#8a3724]">{error}</p>}
    </div>
  )
}

export function Enquire() {
  const [data, setData] = useState<Enquiry>(blank)
  const [errors, setErrors] = useState<ReturnType<typeof validate>>({})
  const [sent, setSent] = useState<Saved | null>(null)
  const [count, setCount] = useState(0)
  const [whatsapp, setWhatsapp] = useState(false)
  const [copied, setCopied] = useState<'' | 'ok' | 'manual'>('')
  const nameRef = useRef<HTMLInputElement>(null)
  const textRef = useRef<HTMLTextAreaElement>(null)
  const now = new Date()
  const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10)

  useEffect(() => setCount(readTestEnquiries().length), [])

  const edit = (k: keyof Enquiry) => (e: { target: { value: string } }) => {
    setData((d) => ({ ...d, [k]: e.target.value }))
    setErrors((x) => ({ ...x, [k]: undefined }))
    setCopied('')
  }
  const props = (k: keyof Enquiry) => ({
    id: `f-${k}`, name: k, value: data[k], onChange: edit(k), className: 'field',
    'aria-invalid': errors[k] ? true : undefined,
    'aria-describedby': errors[k] ? `f-${k}-error` : undefined,
  })

  const intent = (interest: Interest) => {
    setSent(null)
    setWhatsapp(false)
    setData((d) => ({ ...d, interest }))
    requestAnimationFrame(() => {
      nameRef.current?.focus({ preventScroll: true })
      nameRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    })
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const found = validate(data, today)
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) {
      document.getElementById(`f-${first}`)?.focus()
      return
    }
    setSent(saveTestEnquiry(data))
    setCount(readTestEnquiries().length)
    setData(blank)
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(whatsappText(data))
      setCopied('ok')
    } catch {
      textRef.current?.select()
      setCopied('manual')
    }
  }

  const actions: [string, typeof Mail, () => void, boolean][] = [
    ['Request a Brochure', FileText, () => intent('Brochure request'), !whatsapp && data.interest === 'Brochure request'],
    ['Enquire Now', Mail, () => intent('General enquiry'), !whatsapp && data.interest === 'General enquiry'],
    ['Schedule a Site Visit', CalendarDays, () => intent('Site visit'), !whatsapp && data.interest === 'Site visit'],
    ['WhatsApp Enquiry', MessageCircle, () => { setWhatsapp(true); setSent(null) }, whatsapp],
  ]

  return (
    <section id="enquire" data-shot="enquire" aria-label="Enquire" className="relative">
      <div className="shell flex min-h-[125svh] flex-col justify-center py-24 max-md:justify-end max-md:pt-[58svh] max-md:pb-8 md:items-end">
        <div className="glass w-full max-w-[38rem] !bg-limewash/92 p-5 md:p-10">
          <h2 className="title">Your Next Chapter Starts Here.</h2>
          <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {actions.map(([label, Icon, run, on]) => (
              <button key={label} className="btn btn-line !justify-start" aria-pressed={on} onClick={run}><Icon size={17} /> {label}</button>
            ))}
          </div>
          <p className="mt-4 border-l-2 border-bronze pl-3 text-sm leading-snug">
            Prototype only. Test entries stay in this browser. Nothing is sent to RPS Rudrom and no booking is made.
          </p>

          {whatsapp ? (
            <div className="mt-5">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl text-oak">WhatsApp message preview</h3>
                <button className="grid size-11 place-items-center" aria-label="Close preview" onClick={() => setWhatsapp(false)}><X size={19} /></button>
              </div>
              <textarea ref={textRef} readOnly aria-label="Message preview" rows={6} className="field mt-2 !text-sm" value={whatsappText(data)} />
              <p className="note mt-2">No developer number is set. WhatsApp will ask you to pick the recipient, so you can send the test to yourself.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a className="btn btn-solid" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(whatsappText(data))}`}>Open WhatsApp <ExternalLink size={14} /></a>
                <button className="btn btn-line" onClick={copy}>{copied === 'ok' ? <Check size={16} /> : <Copy size={16} />}{copied === 'ok' ? 'Copied' : 'Copy message'}</button>
              </div>
              {copied === 'manual' && <p className="note mt-2" role="status">Copying is blocked here. The message is selected, so copy it with your keyboard or touch menu.</p>}
            </div>
          ) : sent ? (
            <div className="mt-6 bg-sand/75 p-5" role="status">
              <h3 className="flex items-center gap-2 text-2xl text-oak"><Check size={22} /> Test enquiry saved</h3>
              <p className="mt-2 text-sm leading-relaxed">
                Reference {sent.ref}: {sent.interest.toLowerCase()} for {sent.name}. It is stored only in this browser. Nothing was sent
                {sent.interest === 'Site visit' ? ' and no visit is scheduled.' : sent.interest === 'Brochure request' ? ', and no official brochure is attached to this prototype yet.' : '.'}
              </p>
              <button className="btn btn-solid mt-4" onClick={() => setSent(null)}>Write another test enquiry</button>
            </div>
          ) : (
            <form noValidate onSubmit={submit} className="mt-5 grid gap-3.5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="Full Name" id="f-name" error={errors.name}><input ref={nameRef} autoComplete="name" {...props('name')} /></Field>
              </div>
              <Field label="Phone Number" id="f-phone" error={errors.phone}><input type="tel" inputMode="tel" autoComplete="tel" {...props('phone')} /></Field>
              <Field label="Email" id="f-email" error={errors.email}><input type="email" autoComplete="email" {...props('email')} /></Field>
              <div className={data.interest === 'Site visit' ? '' : 'sm:col-span-2'}>
                <Field label="Interested In" id="f-interest">
                  <select {...props('interest')}>{INTERESTS.map((i) => <option key={i}>{i}</option>)}</select>
                </Field>
              </div>
              {data.interest === 'Site visit' && (
                <Field label="Preferred date (optional)" id="f-date" error={errors.date}><input type="date" min={today} {...props('date')} /></Field>
              )}
              <div className="sm:col-span-2">
                <Field label="Message" id="f-message"><textarea rows={3} maxLength={600} {...props('message')} /></Field>
              </div>
              <button type="submit" className="btn btn-solid sm:col-span-2">Save test enquiry</button>
            </form>
          )}
          {count > 0 && (
            <p className="note mt-3 flex items-center justify-between gap-3">
              {count} test {count === 1 ? 'entry' : 'entries'} saved in this browser
              <button className="min-h-11 font-semibold text-bronze-deep underline" onClick={() => { clearTestEnquiries(); setCount(0); setSent(null) }}>Delete test entries</button>
            </p>
          )}
        </div>
      </div>
      <footer className="pointer-events-auto bg-oak text-limewash">
        <div className="shell grid gap-6 py-10 md:grid-cols-[1fr_1.4fr]">
          <div>
            <p className="font-display text-3xl">Grand Oak</p>
            <p className="mt-2 text-sm text-limewash/80">{KNOWN_FACTS[1].value}<br />{KNOWN_FACTS[2].value}<br />RERA {KNOWN_FACTS[4].value}</p>
          </div>
          <p className="max-w-[40rem] self-end text-[0.82rem] leading-relaxed text-limewash/80">
            This is a concept prototype and not an official website of the developer. The building, landscape, apartment interiors, floor plans and lifestyle ideas are illustrative and do not describe the actual project. Confirm all details against official documents and the Haryana RERA record.
          </p>
        </div>
      </footer>
    </section>
  )
}
