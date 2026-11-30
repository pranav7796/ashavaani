const ASHA = [
  ["home", "/", "Home"],
  ["inbox", "/inbox", "Inbox"],
  ["history", "/history", "History"],
  ["supervisor", "/supervisor", "Supervisor"],
  ["settings", "/settings", "Settings"],
] as const

export function AshaNav({ current }: { current: (typeof ASHA)[number][0] }) {
  return (
    <nav className="bottom-nav" id="asha-nav" aria-label="ASHA">
      {ASHA.map(([id, href, label]) => (
        <a key={id} href={href} aria-current={current === id ? "page" : undefined}>{label}</a>
      ))}
    </nav>
  )
}

export function PatientNav() {
  return (
    <nav className="bottom-nav" id="patient-nav" aria-label="Patient">
      <a href="/patient#patient-dashboard">Ask</a>
      <a href="/patient#today">Today</a>
      <a href="/patient#my-questions">Status</a>
      <a href="/settings">Settings</a>
    </nav>
  )
}
