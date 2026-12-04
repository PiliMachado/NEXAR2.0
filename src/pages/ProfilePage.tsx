import { useState } from "react"
import { catalogActivities } from "@/catalog"
import ActivityCard from "@/components/ActivityCard"
import { ArrowRightIcon, BookmarkIcon } from "@/components/icons"
import { type Activity } from "@/types"

type ProfilePageProps = {
  saved: Activity[]
  onToggle: (activity: Activity) => void
  onOpen: (activity: Activity) => void
  onExplore: () => void
  accountName: string
  accountEmail: string
}

export default function ProfilePage({
  saved,
  onToggle,
  onOpen,
  onExplore,
  accountName,
  accountEmail,
}: ProfilePageProps) {
  const [activeTab, setActiveTab] = useState<
    "profile" | "about" | "completed" | "connections"
  >("profile")
  const [selectedInterests, setSelectedInterests] = useState([
    "Arte",
    "Idiomas",
    "Cultura",
  ])
  const [selectedConnection, setSelectedConnection] = useState<string | null>(
    null,
  )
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
  const completedActivities = catalogActivities.slice(0, 3)
  const connections = [
    { initials: "MR", name: "María Rodríguez", detail: "Interés en arte y cultura" },
    { initials: "JC", name: "Jorge Costa", detail: "Interés en actividad física" },
    { initials: "AS", name: "Ana Silva", detail: "Interés en idiomas y literatura" },
  ]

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
            Este es tu espacio en NEXAR. Compartí tus intereses y mantené tus
            datos al día.
          </p>
        </div>
        <button className="edit-button">✎&nbsp;&nbsp; Editar perfil</button>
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
          Información sobre mí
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
          <img src="/assets/38fc2.png" alt={accountName} />
          <h2>{accountName}</h2>
          <p>Cordón, Montevideo</p>
          <span>Miembro desde 2024</span>
          <div className="profile-stats">
            <div>
              <strong>{saved.length}</strong>
              <small>Guardadas</small>
            </div>
            <div>
              <strong>14</strong>
              <small>Conexiones</small>
            </div>
            <div>
              <strong>3</strong>
              <small>Intereses</small>
            </div>
          </div>
        </aside>
        <div className="profile-main">
          {(activeTab === "profile" || activeTab === "about") && (
            <section className="about-card">
              <div className="about-title">
                <h2>Información sobre mí</h2>
                <span>Perfil 85% completo</span>
              </div>
              <p>
                Me interesa aprender cosas nuevas, conocer personas y mantenerme
                activa. Disfruto especialmente de la pintura, los idiomas y las
                actividades culturales de Montevideo.
              </p>
              <div className="about-grid">
                <span>
                  ◉ &nbsp;Zona
                  <br />
                  <strong>Montevideo</strong>
                </span>
                <span>
                  ♡ &nbsp;Intereses
                  <br />
                  <strong>
                    {selectedInterests.length
                      ? selectedInterests.join(", ")
                      : "Sin intereses seleccionados"}
                  </strong>
                </span>
                <span>
                  ▣ &nbsp;Disponibilidad
                  <br />
                  <strong>Mañanas y tardes</strong>
                </span>
                <span>
                  ✉ &nbsp;Contacto
                  <br />
                  <strong>{accountEmail}</strong>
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
            <section className="saved-section">
              <div className="saved-heading">
                <div>
                  <h2>Mis actividades guardadas</h2>
                  <p>Tus actividades favoritas en NEXAR.</p>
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
                    Cuando encuentres una que te guste, guardala para tenerla
                    siempre a mano.
                  </p>
                  <button onClick={onExplore}>
                    Explorar actividades
                    <ArrowRightIcon />
                  </button>
                </div>
              )}
            </section>
          )}

          {activeTab === "completed" && (
            <section className="profile-panel-card">
              <div className="profile-panel-heading">
                <div>
                  <h2>Actividades realizadas</h2>
                  <p>Propuestas en las que ya participaste.</p>
                </div>
                <span>{completedActivities.length} realizadas</span>
              </div>
              <div className="completed-list">
                {completedActivities.map((activity) => (
                  <button
                    key={activity.id}
                    onClick={() => onOpen(activity)}
                  >
                    <img src={activity.image} alt="" />
                    <span>
                      <small>{activity.category}</small>
                      <strong>{activity.name}</strong>
                      <span>{activity.schedule}</span>
                    </span>
                    <span className="completed-badge">Completada</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {activeTab === "connections" && (
            <section className="profile-panel-card">
              <div className="profile-panel-heading">
                <div>
                  <h2>Mis conexiones</h2>
                  <p>Personas que conociste a través de Nexar.</p>
                </div>
                <span>{connections.length} conexiones</span>
              </div>
              <div className="connections-list">
                {connections.map((connection) => (
                  <article
                    key={connection.name}
                    className={
                      selectedConnection === connection.name ? "active" : ""
                    }
                  >
                    <span className="connection-avatar">
                      {connection.initials}
                    </span>
                    <div>
                      <strong>{connection.name}</strong>
                      <p>{connection.detail}</p>
                      {selectedConnection === connection.name && (
                        <span>Conexión creada a través de Nexar</span>
                      )}
                    </div>
                    <button
                      onClick={() =>
                        setSelectedConnection((current) =>
                          current === connection.name ? null : connection.name,
                        )
                      }
                    >
                      {selectedConnection === connection.name
                        ? "Cerrar"
                        : "Ver conexión"}
                    </button>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </main>
  )
}
