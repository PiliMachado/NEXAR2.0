import { useEffect, useRef, useState } from "react"
import {
  addFriend,
  chatMembers,
  chatMessages,
  currentPerson,
  isFriend,
  isPersonEnrolled,
  joinChat,
  sendChatMessage,
  sharedActivities,
  type CommunityPerson,
} from "@/lib/community"
import { firstName, initialsOf, loadAccount } from "@/lib/storage"
import useDialog from "@/lib/useDialog"
import { type Activity } from "@/types"
import useCommunityVersion from "@/components/community/useCommunityVersion"
import "@/styles/community.css"

function timeLabel(iso: string) {
  const date = new Date(iso)
  const sameDay = date.toDateString() === new Date().toDateString()
  const time = date.toLocaleTimeString("es-UY", { hour: "2-digit", minute: "2-digit", hour12: false })
  return sameDay ? time : `${date.toLocaleDateString("es-UY", { day: "numeric", month: "short" })}, ${time}`
}

function MemberProfile({
  member,
  me,
  activity,
  canBefriend,
  onBack,
}: {
  member: CommunityPerson
  me: CommunityPerson | null
  activity: Activity
  canBefriend: boolean
  onBack: () => void
}) {
  const isMe = me?.key === member.key
  const friends = me ? isFriend(me.key, member.key) : false
  const common = me ? sharedActivities(me.key, member.key) : []
  const commonNames = Array.from(new Set([activity.name, ...common.map((item) => item.name)]))
  const backRef = useRef<HTMLButtonElement>(null)
  useEffect(() => backRef.current?.focus(), [])

  return (
    <div className="community-member-profile">
      <button ref={backRef} className="community-ghost-button community-back" onClick={onBack}>
        ← Volver al grupo
      </button>
      <div className="community-member-hero">
        <span className="community-avatar large" aria-hidden="true">
          {initialsOf(member.name)}
        </span>
        <h3 id="community-member-title">{member.name}{isMe ? " (vos)" : ""}</h3>
        <p>{member.neighborhood ?? "Barrio sin indicar"}</p>
      </div>
      <dl className="community-member-facts">
        <div>
          <dt>Intereses</dt>
          <dd>
            {member.interests.length > 0 ? (
              <span className="community-chip-row static">
                {member.interests.map((interest) => (
                  <span key={interest}>{interest}</span>
                ))}
              </span>
            ) : (
              "Sin indicar"
            )}
          </dd>
        </div>
        <div>
          <dt>Actividades en común</dt>
          <dd>{commonNames.join(", ")}</dd>
        </div>
      </dl>
      {!isMe && canBefriend && me && (
        friends ? (
          <p className="community-friend-done" role="status">
            ✓ Ya son amigos
          </p>
        ) : (
          <button className="registration-submit" onClick={() => addFriend(me.key, member, activity.id)}>
            Agregar como amigo
          </button>
        )
      )}
      {!isMe && !canBefriend && (
        <p className="community-muted">Anotate a la actividad para poder agregar amigos del grupo.</p>
      )}
    </div>
  )
}

/** Chat del grupo de una actividad: panel lateral a la derecha (pantalla completa en celular). */
export default function ActivityChatPanel({
  activity,
  joinLabel,
  onJoin,
  onClose,
}: {
  activity: Activity
  joinLabel: string
  onJoin: () => void
  onClose: () => void
}) {
  useCommunityVersion()
  const [tab, setTab] = useState<"messages" | "members">("messages")
  const [selected, setSelected] = useState<CommunityPerson | null>(null)
  const [draft, setDraft] = useState("")
  const listRef = useRef<HTMLOListElement>(null)
  const dialogRef = useDialog<HTMLElement>(() => {
    if (selected) setSelected(null)
    else onClose()
  })

  const account = loadAccount()
  const me = currentPerson(account)
  const enrolled = me ? isPersonEnrolled(me.key, activity.id) : false
  const isInstitution = account?.type === "institution"
  const members = chatMembers(activity.id)
  if (me && enrolled && !members.some((member) => member.key === me.key)) members.unshift(me)

  // Se vuelve a leer en cada cambio (useCommunityVersion), también desde otra pestaña.
  const messages = chatMessages(activity.id)

  useEffect(() => {
    if (me && enrolled) joinChat(activity.id, me)
  }, [activity.id, enrolled, me?.key, me?.name])

  // Mientras el chat está abierto, la página de atrás no se desplaza.
  useEffect(() => {
    const root = document.documentElement
    const previous = root.style.overflow
    root.style.overflow = "hidden"
    return () => {
      root.style.overflow = previous
    }
  }, [])

  useEffect(() => {
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [messages.length, tab])

  function send() {
    if (!me || !enrolled) return
    if (sendChatMessage(activity.id, me, draft)) setDraft("")
  }

  return (
    <div
      className="community-chat-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <aside
        ref={dialogRef}
        className="community-chat"
        role="dialog"
        aria-modal="true"
        aria-labelledby={selected ? "community-member-title" : "community-chat-title"}
      >
        <div className="community-chat-header">
          <div>
            <small>GRUPO DE LA ACTIVIDAD</small>
            <h2 id="community-chat-title">{activity.name}</h2>
            <p>{members.length} integrantes</p>
          </div>
          <button className="registration-close community-chat-close" onClick={onClose} aria-label="Cerrar chat">
            ×
          </button>
        </div>

        {selected ? (
          <MemberProfile
            member={selected}
            me={me}
            activity={activity}
            canBefriend={enrolled}
            onBack={() => setSelected(null)}
          />
        ) : (
          <>
            <div className="community-chat-tabs" role="tablist" aria-label="Secciones del grupo">
              <button
                role="tab"
                id="community-tab-messages"
                aria-selected={tab === "messages"}
                aria-controls="community-panel-messages"
                className={tab === "messages" ? "active" : ""}
                onClick={() => setTab("messages")}
              >
                Mensajes
              </button>
              <button
                role="tab"
                id="community-tab-members"
                aria-selected={tab === "members"}
                aria-controls="community-panel-members"
                className={tab === "members" ? "active" : ""}
                onClick={() => setTab("members")}
              >
                Integrantes ({members.length})
              </button>
            </div>

            {tab === "members" ? (
              <ul
                className="community-member-list"
                id="community-panel-members"
                role="tabpanel"
                aria-labelledby="community-tab-members"
              >
                {members.map((member) => (
                  <li key={member.key}>
                    <button onClick={() => setSelected(member)}>
                      <span className="community-avatar" aria-hidden="true">
                        {initialsOf(member.name)}
                      </span>
                      <span className="community-member-text">
                        <strong>
                          {member.name}
                          {member.key === me?.key ? " (vos)" : ""}
                        </strong>
                        <span>{member.neighborhood ?? "Barrio sin indicar"}</span>
                      </span>
                      <span className="community-member-more">Ver perfil</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <ol
                ref={listRef}
                className="community-messages"
                id="community-panel-messages"
                role="log"
                aria-live="polite"
                aria-labelledby="community-tab-messages"
                tabIndex={0}
              >
                {messages.map((message) => {
                  const own = message.authorKey === me?.key
                  const author = members.find((member) => member.key === message.authorKey) ?? {
                    key: message.authorKey,
                    name: message.authorName,
                    interests: [],
                  }
                  return (
                    <li key={message.id} className={own ? "own" : ""}>
                      {!own && (
                        <button className="community-message-author" onClick={() => setSelected(author)}>
                          {firstName(message.authorName)}
                        </button>
                      )}
                      <p>{message.text}</p>
                      <time dateTime={message.at}>{timeLabel(message.at)}</time>
                    </li>
                  )
                })}
              </ol>
            )}

            <div className="community-chat-footer">
              {enrolled && me ? (
                <form
                  className="community-composer"
                  onSubmit={(event) => {
                    event.preventDefault()
                    send()
                  }}
                >
                  <label htmlFor="community-chat-input" className="community-sr">
                    Escribí un mensaje al grupo
                  </label>
                  <textarea
                    id="community-chat-input"
                    data-autofocus
                    rows={2}
                    value={draft}
                    placeholder="Escribí un mensaje al grupo"
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !event.shiftKey) {
                        event.preventDefault()
                        send()
                      }
                    }}
                  />
                  <button type="submit" className="community-send" disabled={!draft.trim()}>
                    Enviar
                  </button>
                </form>
              ) : isInstitution ? (
                <p className="community-muted">El grupo es para las personas anotadas a la actividad.</p>
              ) : (
                <div className="community-join">
                  <p>
                    <strong>Anotate para sumarte al grupo</strong>
                    Podés leer la conversación. Para escribir y agregar amigos, primero anotate.
                  </p>
                  <button
                    className="detail-primary"
                    data-autofocus
                    onClick={() => {
                      onClose()
                      onJoin()
                    }}
                  >
                    {joinLabel}
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
