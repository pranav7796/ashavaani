const ASHA = [
  ["home", "/", "Home"],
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
      <a href="#patient-dashboard">Home</a>
      <a href="#saved-cards">Cards</a>
      <a href="#patient-escalations">Status</a>
    </nav>
  )
}
