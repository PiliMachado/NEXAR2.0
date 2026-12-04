import { useEffect, useState } from "react"
import ActivityCard from "@/components/ActivityCard"
import { ArrowRightIcon, BookmarkIcon } from "@/components/icons"
import { loadInterests, saveInterests, type StoredAccount } from "@/lib/storage"
import { type Activity } from "@/types"

type ProfilePageProps = {
  saved: Activity[]
  onToggle: (activity: Activity) => void
  onOpen: (activity: Activity) => void
  onExplore: () => void
  account: StoredAccount | null
  onCreateAccount: () => void
  onLogout: () => void
}

const interestOptions = [
  "Actividad física",
  "Arte",
  "Ciencia",
  "Cultura",
  "Idiomas",
  "Literatura",
  "Tecnología",
  "Juegos",
]

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const letters = parts.length > 1 ? [parts[0], parts[parts.length - 1]] : parts
  return letters.map((part) => part[0]?.toUpperCase() ?? "").join("") || "?"
}

function memberSince(createdAt?: string) {
  if (!createdAt) return null
  const date = new Date(createdAt)
  if (Number.isNaN(date.getTime())) return null
  const month = date.toLocaleDateString("es-UY", { month: "long" })
  return `Miembro desde ${month} ${date.getFullYear()}`
}

function SavedSection({
  saved,
  onToggle,
  onOpen,
  onExplore,
  description,
}: {
  saved: Activity[]
  onToggle: (activity: Activity) => void
  onOpen: (activity: Activity) => void
  onExplore: () => void
  description: string
}) {
  return (
    <section className="saved-section">
      <div className="saved-heading">
        <div>
          <h2>Mis actividades guardadas</h2>
          <p>{description}</p>
        </div>
      </div>
      {saved.length > 0 ? (
        <div className="cards-grid profile-cards">
          {saved.map((activity) => (
            <ActivityCard
              key={activity.id}
              activity={activity}
              saved
              onToggle={onToggle}
              onOpen={onOpen}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <div className="empty-icon">
            <BookmarkIcon filled={false} />
          </div>
          <h3>Todavía no guardaste actividades</h3>
          <p>
            Cuando encuentres una que te guste, guardala para tenerla siempre a
            mano.
          </p>
          <button onClick={onExplore}>
            Explorar actividades
            <ArrowRightIcon />
          </button>
        </div>
      )}
    </section>
  )
}

export default function ProfilePage({
  saved,
  onToggle,
  onOpen,
  onExplore,
  account,
  onCreateAccount,
  onLogout,
}: ProfilePageProps) {
  const [activeTab, setActiveTab] = useState<
    "profile" | "about" | "completed" | "connections"
  >("profile")
  const [selectedInterests, setSelectedInterests] =
    useState<string[]>(loadInterests)

  useEffect(() => saveInterests(selectedInterests), [selectedInterests])

  if (!account?.active) {
    return (
      <main className="profile-page">
        <div className="profile-topline">
          <button className="back-button" onClick={onExplore}>
            ←&nbsp;&nbsp; Volver
          </button>
          <span>MIS GUARDADOS</span>
        </div>
        <div className="profile-heading">
          <div>
            <h1>Tus actividades guardadas</h1>
            <p>
              Las guardamos en este dispositivo. Creá tu cuenta para inscribirte
              en actividades y consultar a las instituciones.
            </p>
          </div>
          <button className="edit-button" onClick={onCreateAccount}>
            Crear mi cuenta
          </button>
        </div>
        <div className="profile-content" style={{ gridTemplateColumns: "1fr" }}>
          <div className="profile-main">
            <SavedSection
              saved={saved}
              onToggle={onToggle}
              onOpen={onOpen}
              onExplore={onExplore}
              description="Las actividades que marcaste para ver más tarde."
            />
          </div>
        </div>
      </main>
    )
  }

  const since = memberSince(account.createdAt)

  return (
    <main className="profile-page">
      <div className="profile-topline">
        <button className="back-button" onClick={onExplore}>
          ←&nbsp;&nbsp; Volver
        </button>
        <span>MI CUENTA</span>
      </div>
      <div className="profile-heading">
        <div>
          <h1>Perfil</h1>
          <p>
            Este es tu espacio en NEXAR. Elegí tus intereses y mirá las
            actividades que guardaste.
          </p>
        </div>
      </div>
      <div className="profile-tabs">
        <button
          className={activeTab === "profile" ? "active" : ""}
          onClick={() => setActiveTab("profile")}
        >
          Perfil
        </button>
        <button
          className={activeTab === "about" ? "active" : ""}
          onClick={() => setActiveTab("about")}
        >
          Mis intereses
        </button>
        <button
          className={activeTab === "completed" ? "active" : ""}
          onClick={() => setActiveTab("completed")}
        >
          Actividades realizadas
        </button>
        <button
          className={activeTab === "connections" ? "active" : ""}
          onClick={() => setActiveTab("connections")}
        >
          Conexiones
        </button>
      </div>
      <div className="profile-content">
        <aside className="person-card">
          <span
            className="connection-avatar"
            aria-hidden="true"
            style={{ width: 102, height: 102, fontSize: 32 }}
          >
            {initialsOf(account.name)}
          </span>
          <h2>{account.name}</h2>
          {account.email && <p>{account.email}</p>}
          {since && <span>{since}</span>}
          <div
            className="profile-stats"
            style={{ gridTemplateColumns: "repeat(2, 1fr)" }}
          >
            <div>
              <strong>{saved.length}</strong>
              <small>Guardadas</small>
            </div>
            <div>
              <strong>{selectedInterests.length}</strong>
              <small>Intereses</small>
            </div>
          </div>
          <button
            className="edit-button"
            style={{ marginTop: 16 }}
            onClick={() => {
              if (
                window.confirm(
                  "¿Querés cerrar sesión? Se van a borrar de este dispositivo tu cuenta y tus guardadas.",
                )
              ) {
                saveInterests([])
                onLogout()
              }
            }}
          >
            Cerrar sesión
          </button>
        </aside>
        <div className="profile-main">
          {(activeTab === "profile" || activeTab === "about") && (
            <section className="about-card">
              <div className="about-title">
                <h2>Mis datos</h2>
              </div>
              <p>Estos son los datos que cargaste al crear tu cuenta.</p>
              <div className="about-grid">
                <span>
                  ◉ &nbsp;Nombre
                  <br />
                  <strong>{account.name}</strong>
                </span>
                <span>
                  ✉ &nbsp;Email
                  <br />
                  <strong>{account.email || "Sin email"}</strong>
                </span>
                <span>
                  ☏ &nbsp;Teléfono
                  <br />
                  <strong>{account.phone || "Sin teléfono"}</strong>
                </span>
                <span>
                  ♡ &nbsp;Intereses
                  <br />
                  <strong>
                    {selectedInterests.length
                      ? selectedInterests.join(", ")
                      : "Todavía no elegiste intereses"}
                  </strong>
                </span>
              </div>
              {activeTab === "about" && (
                <div className="interest-editor">
                  <div>
                    <h3>Elegí tus intereses</h3>
                    <p>Seleccioná todos los temas que quieras explorar.</p>
                  </div>
                  <div className="interest-options">
                    {interestOptions.map((interest) => {
                      const selected = selectedInterests.includes(interest)
                      return (
                        <button
                          key={interest}
                          className={selected ? "selected" : ""}
                          onClick={() =>
                            setSelectedInterests((current) =>
                              selected
                                ? current.filter((item) => item !== interest)
                                : [...current, interest],
                            )
                          }
                          aria-pressed={selected}
                        >
                          {selected && <span>✓</span>}
                          {interest}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </section>
          )}

          {activeTab === "profile" && (
            <SavedSection
              saved={saved}
              onToggle={onToggle}
              onOpen={onOpen}
              onExplore={onExplore}
              description="Tus actividades favoritas en NEXAR."
            />
          )}

          {activeTab === "completed" && (
            <div className="empty-state">
              <div className="empty-icon">
                <BookmarkIcon filled={false} />
              </div>
              <h3>Todavía no hay actividades realizadas</h3>
              <p>
                Cuando participes en una actividad a través de NEXAR, la vas a
                ver acá.
              </p>
              <button onClick={onExplore}>
                Explorar actividades
                <ArrowRightIcon />
              </button>
            </div>
          )}

          {activeTab === "connections" && (
            <div className="empty-state">
              <div className="empty-icon">
                <BookmarkIcon filled={false} />
              </div>
              <h3>Todavía no tenés conexiones</h3>
              <p>
                Las personas que conozcas en las actividades van a aparecer
                acá.
              </p>
              <button onClick={onExplore}>
                Explorar actividades
                <ArrowRightIcon />
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
