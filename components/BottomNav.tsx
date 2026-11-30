import { Icon, type IconName } from "@/components/Icon"
import type { UiLang } from "@/lib/i18n"

const ASHA: readonly (readonly [string, string, string, IconName])[] = [
  ["home", "/", "Home", "home"],
  ["inbox", "/inbox", "Inbox", "inbox"],
  ["history", "/history", "History", "history"],
  ["supervisor", "/supervisor", "Supervisor", "chart"],
  ["settings", "/settings", "Settings", "settings"],
] as const

type AshaPage = "home" | "inbox" | "history" | "supervisor" | "settings"

export function AshaNav({ current }: { current: AshaPage }) {
  return (
    <nav className="bottom-nav" id="asha-nav" aria-label="ASHA">
      {ASHA.map(([id, href, label, icon]) => (
        <a key={id} href={href} aria-current={current === id ? "page" : undefined}>
          <Icon name={icon} />
          {label}
        </a>
      ))}
    </nav>
  )
}

const PATIENT_LABELS: Record<UiLang, [string, string, string, string]> = {
  hi: ["Poochho", "Aaj", "Mere sawaal", "Settings"],
  kn: ["Kelu", "Ivattu", "Nanna prashne", "Settings"],
  en: ["Ask", "Today", "My questions", "Settings"],
}

export function PatientNav({ lang = "hi", current }: { lang?: UiLang; current?: "ask" | "settings" }) {
  const [ask, today, mine, settings] = PATIENT_LABELS[lang]
  return (
    <nav className="bottom-nav" id="patient-nav" aria-label="Patient">
      <a href="/patient#patient-dashboard" aria-current={current === "ask" ? "page" : undefined}><Icon name="mic" />{ask}</a>
      <a href="/patient#today"><Icon name="pill" />{today}</a>
      <a href="/patient#my-questions"><Icon name="chat" />{mine}</a>
      <a href="/settings" aria-current={current === "settings" ? "page" : undefined}><Icon name="settings" />{settings}</a>
    </nav>
  )
}
