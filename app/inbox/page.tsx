import { AshaNav } from "@/components/BottomNav"
import { Icon } from "@/components/Icon"
import { DEMO_VILLAGE } from "@/lib/households"
import { listQueries } from "@/lib/server/store"
import { topicById } from "@/lib/triage/content"
import type { PatientQuery } from "@/lib/triage/types"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const LEVEL_LABEL = { emergency: "Emergency", urgent: "Urgent", visit: "Visit", self_care: "AI answered" } as const

function when(iso: string): string {
  return new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
}

function Action({ id, action, label, primary }: { id: string; action: string; label: string; primary?: boolean }) {
  return (
    <form method="post" action="/api/asha/queries" className="inline-form">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="action" value={action} />
      <button type="submit" className={primary ? "primary" : "ghost"}>{label}</button>
    </form>
  )
}

function Item({ query, actions }: { query: PatientQuery; actions: React.ReactNode }) {
  const topic = topicById(query.triage.topic)
  return (
    <li className={`inbox-item level-${query.triage.level}`}>
      <div>
        <strong>{query.household_name}</strong>
        <span className={`tag level-${query.triage.level}`}>{LEVEL_LABEL[query.triage.level]}</span>
        {query.asha_escalated ? <span className="tag">Moved by ASHA</span> : null}
      </div>
      <div className="meta">
        {when(query.created_at)}{query.ward ? ` · ward ${query.ward}` : ""} · {query.triage.source === "rules" ? "rules" : "rules + AI"}
        {topic ? ` · ${topic.title}` : ""}
      </div>
      <p className="quote">“{query.text}”</p>
      {query.triage.reasons.length > 0 ? <p className="fine">Why: {query.triage.reasons.join("; ")}</p> : null}
      <details>
        <summary className="fine">What the patient was told</summary>
        <p className="fine">{query.triage.reply}</p>
      </details>
      <div className="row">{actions}</div>
    </li>
  )
}

export default async function InboxPage() {
  const all = await listQueries({ since: new Date(Date.now() - 7 * 86400000).toISOString() })
  const open = all.filter((query) => query.status === "open")
  const now = open.filter((query) => query.triage.notify === "now")
  const week = open.filter((query) => query.triage.notify === "this_week")
  const seen = all.filter((query) => query.status === "seen")
  const ai = all.filter((query) => query.status === "open" && query.triage.level === "self_care")
  const resolved = all.filter((query) => query.status === "resolved")
  const handledShare = all.length > 0 ? Math.round((all.filter((query) => query.triage.level === "self_care" && !query.asha_escalated).length / all.length) * 100) : 0

  return (
    <main className="app">
      <header className="top">
        <p className="brand">AshaVaani</p>
        <h1 className="hello">Patient inbox</h1>
        <p className="hello-sub">Questions from the last 7 days</p>
      </header>
      <div className="counts">
        <div className="count now"><b>{now.length}</b>Need you now</div>
        <div className="count week"><b>{week.length}</b>Visit this week</div>
        <div className="count ai"><b>{handledShare}%</b>Answered by AshaVaani</div>
      </div>
      <p className="fine" id="inbox-counts" hidden>
        Questions: {all.length}. Need you now: {now.length}. Visit this week: {week.length}. Answered by AshaVaani: {handledShare}%.
      </p>

      <section className="panel urgent-panel" id="inbox-now">
        <h2><Icon name="alert" />Need you now ({now.length})</h2>
        {now.length === 0 ? <p className="fine">Nothing urgent.</p> : null}
        <ul className="visits">
          {now.map((query) => (
            <Item key={query.id} query={query} actions={<><Action id={query.id} action="seen" label="I'm on it" primary /><Action id={query.id} action="resolve" label="Resolved" /></>} />
          ))}
        </ul>
      </section>

      <section className="panel" id="inbox-week">
        <h2><Icon name="home" />Visit this week ({week.length})</h2>
        {week.length === 0 ? <p className="fine">No visits requested.</p> : null}
        <ul className="visits">
          {week.map((query) => (
            <Item key={query.id} query={query} actions={<><Action id={query.id} action="seen" label="Planned" primary /><Action id={query.id} action="resolve" label="Resolved" /></>} />
          ))}
        </ul>
      </section>

      {seen.length > 0 ? (
        <section className="panel" id="inbox-seen">
          <h2>In progress ({seen.length})</h2>
          <ul className="visits">
            {seen.map((query) => (
              <Item key={query.id} query={query} actions={<Action id={query.id} action="resolve" label="Resolved" primary />} />
            ))}
          </ul>
        </section>
      ) : null}

      <section className="panel" id="inbox-ai">
        <details className="more">
          <summary><Icon name="leaf" />Answered by AshaVaani ({ai.length})</summary>
          <p className="fine">Check these. Move any that need you to a visit.</p>
          {ai.length === 0 ? <p className="fine">None.</p> : null}
          <ul className="visits">
            {ai.map((query) => (
              <Item key={query.id} query={query} actions={<><Action id={query.id} action="escalate" label="Needs a visit" /><Action id={query.id} action="resolve" label="Looks right" /></>} />
            ))}
          </ul>
        </details>
      </section>

      {resolved.length > 0 ? (
        <section className="panel" id="inbox-resolved">
          <details className="more">
            <summary><Icon name="check" />Resolved ({resolved.length})</summary>
            <ul className="visits">
              {resolved.map((query) => (
                <Item key={query.id} query={query} actions={<Action id={query.id} action="reopen" label="Reopen" />} />
              ))}
            </ul>
          </details>
        </section>
      ) : null}

      <p className="foot">Patients are told to call 108 for danger signs before you see this. Triage rules are a draft and need medical review before real use.</p>
      <p className="demo-strip"><strong>DEMO</strong> fictional households, not real patients. {DEMO_VILLAGE}.</p>
      <AshaNav current="inbox" />
    </main>
  )
}
