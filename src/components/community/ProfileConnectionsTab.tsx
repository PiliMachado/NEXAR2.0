import { askConfirm } from "@/components/ConfirmDialog"
import { currentPerson, findActivityById, loadFriends, removeFriend, sharedActivities } from "@/lib/community"
import { type StoredAccount, firstName, initialsOf } from "@/lib/storage"
import useCommunityVersion from "@/components/community/useCommunityVersion"
import "@/styles/community.css"

/** Pestaña "Conexiones": amigos agregados desde el chat de las actividades. */
export default function ProfileConnectionsTab({ account }: { account: StoredAccount }) {
  useCommunityVersion()
  const person = currentPerson(account)
  const friends = person ? loadFriends(person.key) : []
  const isModerator = account.type === "moderator"

  if (!person || friends.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon" aria-hidden="true">
          <span className="community-empty-emoji">🤝</span>
        </div>
        <h3>{isModerator && person ? `${firstName(person.name)} todavía no tiene amigos` : "Todavía no tenés amigos"}</h3>
        <p>Agregá amigos desde el chat de tus actividades: tocá a una persona del grupo y elegí "Agregar como amigo".</p>
      </div>
    )
  }

  return (
    <section className="profile-panel-card">
      <div className="profile-panel-heading community-panel-heading">
        <div>
          <h2>Conexiones</h2>
          <p>Personas que conociste en el chat de tus actividades.</p>
        </div>
        <span>{friends.length}</span>
      </div>
      <ul className="community-friend-list">
        {friends.map((friend) => {
          const common = sharedActivities(person.key, friend.key)
          const met = friend.metAt ? findActivityById(friend.metAt) : null
          const names = Array.from(new Set([...(met ? [met.name] : []), ...common.map((item) => item.name)]))
          return (
            <li key={friend.key}>
              <span className="community-avatar" aria-hidden="true">
                {initialsOf(friend.name)}
              </span>
              <div className="community-friend-text">
                <strong>{friend.name}</strong>
                <span>{friend.neighborhood ?? "Barrio sin indicar"}</span>
                {names.length > 0 && <span>En común: {names.join(", ")}</span>}
              </div>
              <button
                className="community-ghost-button"
                onClick={() => {
                  void askConfirm({
                    label: "CONEXIONES",
                    title: `¿Querés quitar a ${friend.name} de tus amigos?`,
                    confirm: "Quitar",
                    cancel: "Dejar como está",
                  }).then((yes) => {
                    if (yes) removeFriend(person.key, friend.key)
                  })
                }}
              >
                Quitar
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
