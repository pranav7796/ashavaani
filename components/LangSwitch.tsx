"use client"

import type { UiLang } from "@/lib/i18n"

/** Each language names itself, in its own script. */
export function LangSwitch({ lang, onChange }: { lang: UiLang; onChange: (lang: UiLang) => void }) {
  const options: [UiLang, string][] = [["hi", "हिंदी"], ["kn", "ಕನ್ನಡ"], ["en", "English"]]
  return (
    <div className="seg" id="language-switch" role="group" aria-label="Language">
      {options.map(([value, label]) => (
        <button key={value} type="button" id={`lang-${value}`} className={lang === value ? "on" : undefined} aria-pressed={lang === value} onClick={() => onChange(value)}>
          {label}
        </button>
      ))}
    </div>
  )
}
