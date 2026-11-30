/** Small line icons drawn inline, so they work offline and take the text colour. */

const PATHS = {
  mic: "M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Z M5 11a7 7 0 0 0 14 0 M12 18v3 M8 21h8",
  stop: "M7 7h10v10H7z",
  phone: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z",
  keyboard: "M3 7h18v10H3z M7 11h.01 M11 11h.01 M15 11h.01 M8 14h8",
  speaker: "M4 10v4h4l5 4V6L8 10H4Z M16 9a4 4 0 0 1 0 6 M18.5 6.5a8 8 0 0 1 0 11",
  pill: "M10.5 3.5a5 5 0 0 1 7 7l-7 7a5 5 0 0 1-7-7Z M7 7l7 7",
  baby: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z M10.5 8h.01 M13.5 8h.01 M10.8 9.8a2 2 0 0 0 2.4 0 M6 21v-2a6 6 0 0 1 12 0v2",
  bowl: "M3 11h18a9 9 0 0 1-18 0Z M8 7c0-1.5 1-1.5 1-3 M12 7c0-1.5 1-1.5 1-3 M16 7c0-1.5 1-1.5 1-3",
  fever: "M14 14.5V5a2 2 0 0 0-4 0v9.5a4 4 0 1 0 4 0Z M12 9v7",
  home: "M3 11 12 4l9 7 M5 10v10h14V10 M10 20v-5h4v5",
  inbox: "M4 13l2-8h12l2 8 M4 13v6h16v-6 M4 13h4l1.5 2h5L16 13h4",
  history: "M3 12a9 9 0 1 0 3-6.7 M3 4v4h4 M12 8v4l3 2",
  chart: "M4 20V10 M10 20V4 M16 20v-7 M22 20H2",
  settings: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7 7 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z",
  check: "M5 12.5 10 17 19 7",
  alert: "M12 3 2 20h20L12 3Z M12 10v4 M12 17h.01",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z M12 7v5l3 2",
  leaf: "M5 19C5 10 11 5 20 4c0 9-5 15-14 15Z M5 19l7-7",
  chat: "M4 5h16v11H9l-5 4V5Z",
  calendar: "M4 6h16v14H4z M4 10h16 M8 3v4 M16 3v4",
  person: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z M4 21a8 8 0 0 1 16 0",
  globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z M3 12h18 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18",
} as const

export type IconName = keyof typeof PATHS

export function Icon({ name, size = 24, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      className={className ? `icon ${className}` : "icon"}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
