import { type KeyboardEvent, useEffect, useState } from "react"
import ActivityCard from "@/components/ActivityCard"
import AccountTypeIcon from "@/components/account/AccountTypeIcon"
import ChangePasswordCard from "@/components/account/ChangePasswordCard"
import {
  categoryOptions,
  dayOptions,
  sortByOptions,
  timeOptions,
} from "@/components/account/accountOptions"
import { ArrowRightIcon, BookmarkIcon } from "@/components/icons"
import {
  accountTypeLabels,
  loadInterests,
  saveInterests,
  type StoredAccount,
} from "@/lib/storage"
import { type Activity } from "@/types"
import "@/styles/accounts.css"

type ProfilePageProps = {
  saved: Activity[]
  onToggle: (activity: Activity) => void
  onOpen: (activity: Activity) => void
  onExplore: () => void
  account: StoredAccount | null
  onCreateAccount: () => void
  onLogout: () => void
  /** Cambios en la cuenta (preferencias del moderador). */
  onUpdateAccount: (patch: Partial<StoredAccount>) => void
  /** Abre el panel de institución. */
  onOpenInstitutionPanel: () => void
}

type TabId = "profile" | "about" | "completed" | "connections"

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
  return `Miembro desde ${month.toLocaleLowerCase("es-UY")} ${date.getFullYear()}`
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

/** Chips de selección múltiple con el estilo de "Elegí tus intereses". */
function ChipEditor({
  title,
  description,
  options,
  selected,
  onChange,
}: {
  title: string
  description?: string
  options: { value: string; label: string }[]
  selected: string[]
  onChange: (next: string[]) => void
}) {
  return (
    <div>
      <h3>{title}</h3>
      {description && (
        <p className="account-chip-hint" style={{ marginTop: 6 }}>
          {description}
        </p>
      )}
      <div className="interest-options" role="group" aria-label={title}>
        {options.map((option) => {
          const isSelected = selected.includes(option.value)
          return (
            <button
              key={option.value}
              type="button"
              className={isSelected ? "selected" : ""}
              aria-pressed={isSelected}
              aria-label={option.label !== option.value ? option.value : undefined}
              onClick={() =>
                onChange(
                  isSelected
                    ? selected.filter((item) => item !== option.value)
                    : [...selected, option.value],
                )
              }
            >
              {isSelected && <span aria-hidden="true">✓</span>}
              {option.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

const asOptions = (values: string[]) =>
  values.map((value) => ({ value, label: value }))

function listOrEmpty(values: string[] | undefined, empty: string) {
  return values && values.length ? values.join(", ") : empty
}

/** Pestañas accesibles: role="tablist", flechas para moverse entre pestañas. */
function ProfileTabs({
  tabs,
  active,
  onChange,
}: {
  tabs: { id: TabId; label: string }[]
  active: TabId
  onChange: (tab: TabId) => void
}) {
  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const index = tabs.findIndex((tab) => tab.id === active)
    let next = -1
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      next = (index + 1) % tabs.length
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      next = (index - 1 + tabs.length) % tabs.length
    } else if (event.key === "Home") {
      next = 0
    } else if (event.key === "End") {
      next = tabs.length - 1
    }
    if (next < 0) return
    event.preventDefault()
    onChange(tabs[next].id)
    document.getElementById(`profile-tab-${tabs[next].id}`)?.focus()
  }

  return (
    <div className="profile-tabs" role="tablist" aria-label="Secciones del perfil">
      {tabs.map((tab) => {
        const selected = tab.id === active
        return (
          <button
            key={tab.id}
            id={`profile-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls="profile-tabpanel"
            tabIndex={selected ? 0 : -1}
            className={selected ? "active" : ""}
            onClick={() => onChange(tab.id)}
            onKeyDown={onKeyDown}
          >
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}

function EmptyTab({
  title,
  text,
  onExplore,
}: {
  title: string
  text: string
  onExplore: () => void
}) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <BookmarkIcon filled={false} />
      </div>
      <h3>{title}</h3>
      <p>{text}</p>
      <button onClick={onExplore}>
        Explorar actividades
        <ArrowRightIcon />
      </button>
    </div>
  )
}

function confirmLogout(onLogout: () => void, isInstitution = false) {
  if (
    window.confirm(
      isInstitution
        ? "¿Querés cerrar sesión? Podés volver a ingresar con tu usuario y contraseña."
        : "¿Querés cerrar sesión? Se van a borrar de este dispositivo tu cuenta y tus guardadas.",
    )
  ) {
    saveInterests([])
    onLogout()
  }
}

export default function ProfilePage({
  saved,
  onToggle,
  onOpen,
  onExplore,
  account,
  onCreateAccount,
  onLogout,
  onUpdateAccount,
  onOpenInstitutionPanel,
}: ProfilePageProps) {
  const [activeTab, setActiveTab] = useState<TabId>("profile")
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
  const type = account.type

  const logoutButton = (
    <button
      className="edit-button"
      style={{ marginTop: 16 }}
      onClick={() => confirmLogout(onLogout, type === "institution")}
    >
      Cerrar sesión
    </button>
  )

  const typeBadge = (
    <span className="account-type-badge">
      <AccountTypeIcon type={type} />
      {accountTypeLabels[type]}
    </span>
  )

  /* ---------------- Institución ---------------- */
  if (type === "institution") {
    const institutionName = account.institutionName || account.name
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
            <h1>Perfil de la institución</h1>
            <p>
              Estos son los datos de tu institución en NEXAR. Las actividades se
              gestionan desde el panel de institución.
            </p>
          </div>
        </div>
        <div className="profile-content">
          <aside className="person-card">
            <span
              className="connection-avatar"
              aria-hidden="true"
              style={{ width: 102, height: 102, fontSize: 32 }}
            >
              {initialsOf(institutionName)}
            </span>
            <h2>{institutionName}</h2>
            {account.email && <p>{account.email}</p>}
            {typeBadge}
            {since && <span className="account-since">{since}</span>}
            <button
              type="button"
              className="account-panel-button"
              onClick={onOpenInstitutionPanel}
            >
              Ir al panel de institución
              <ArrowRightIcon />
            </button>
            {logoutButton}
          </aside>
          <div className="profile-main">
            <section className="about-card">
              <div className="about-title">
                <h2>Datos de la institución</h2>
              </div>
              <p>Estos son los datos que cargaste al crear la cuenta.</p>
              <div className="about-grid">
                <span>
                  ⌂ &nbsp;Institución
                  <br />
                  <strong>{institutionName}</strong>
                </span>
                <span>
                  ◉ &nbsp;Persona responsable
                  <br />
                  <strong>{account.name}</strong>
                </span>
                <span>
                  ☏ &nbsp;Celular de contacto
                  <br />
                  <strong>{account.phone || "Sin teléfono"}</strong>
                </span>
                <span>
                  ✉ &nbsp;Email
                  <br />
                  <strong>{account.email || "Sin email"}</strong>
                </span>
                <span>
                  ⌘ &nbsp;Usuario NEXAR
                  <br />
                  <strong>{account.nexarUser || "Sin usuario"}</strong>
                </span>
              </div>
              <button
                type="button"
                className="account-panel-button"
                style={{ marginTop: 24 }}
                onClick={onOpenInstitutionPanel}
              >
                Ir al panel de institución
                <ArrowRightIcon />
              </button>
            </section>
            <ChangePasswordCard nexarUser={account.nexarUser} />
          </div>
        </div>
      </main>
    )
  }

  /* ---------------- Moderador ---------------- */
  if (type === "moderator") {
    const seniorName = account.seniorName || "la persona que acompañás"
    const seniorFirstName = account.seniorName?.trim().split(/\s+/)[0]
    const categories = account.preferredCategories ?? []
    const days = account.preferredDays ?? []
    const times = account.preferredTimes ?? []
    const prefTab = seniorFirstName
      ? `Preferencias de ${seniorFirstName}`
      : "Sus preferencias"
    const tabs: { id: TabId; label: string }[] = [
      { id: "profile", label: "Perfil" },
      { id: "about", label: prefTab },
      { id: "completed", label: "Actividades realizadas" },
      { id: "connections", label: "Conexiones" },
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
              Desde acá acompañás a {seniorName} en NEXAR: sus preferencias y
              las actividades que guardaste.
            </p>
          </div>
        </div>
        <ProfileTabs tabs={tabs} active={activeTab} onChange={setActiveTab} />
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
            {typeBadge}
            {since && <span className="account-since">{since}</span>}
            <p className="account-accompanies">
              Acompañás a <strong>{seniorName}</strong>
              {account.relationship && (
                <>
                  <br />
                  Relación: {account.relationship}
                </>
              )}
            </p>
            <div
              className="profile-stats"
              style={{ gridTemplateColumns: "repeat(2, 1fr)" }}
            >
              <div>
                <strong>{saved.length}</strong>
                <small>Guardadas</small>
              </div>
              <div>
                <strong>{categories.length}</strong>
                <small>Preferencias</small>
              </div>
            </div>
            {logoutButton}
          </aside>
          <div
            className="profile-main"
            id="profile-tabpanel"
            role="tabpanel"
            aria-labelledby={`profile-tab-${activeTab}`}
          >
            {(activeTab === "profile" || activeTab === "about") && (
              <section className="about-card">
                <div className="about-title">
                  <h2>
                    {activeTab === "about"
                      ? `Preferencias de ${seniorName}`
                      : "Datos de la cuenta"}
                  </h2>
                </div>
                <p>
                  {activeTab === "about"
                    ? "Tocá las opciones para cambiarlas. Se guardan solas."
                    : "Tus datos de contacto y lo que prefiere la persona que acompañás."}
                </p>
                {activeTab === "profile" && (
                  <div className="about-grid">
                    <span>
                      ♡ &nbsp;Acompañás a
                      <br />
                      <strong>{seniorName}</strong>
                    </span>
                    <span>
                      ◎ &nbsp;Relación
                      <br />
                      <strong>{account.relationship || "Sin indicar"}</strong>
                    </span>
                    <span>
                      ☏ &nbsp;Tu celular de contacto
                      <br />
                      <strong>{account.phone || "Sin teléfono"}</strong>
                    </span>
                    <span>
                      ✉ &nbsp;Tu email
                      <br />
                      <strong>{account.email || "Sin email"}</strong>
                    </span>
                    <span>
                      ★ &nbsp;Actividades que prefiere
                      <br />
                      <strong>
                        {listOrEmpty(categories, "Todavía no elegiste")}
                      </strong>
                    </span>
                    <span>
                      ◷ &nbsp;Días y momento
                      <br />
                      <strong>
                        {days.length || times.length
                          ? [days.join(", "), times.join(" y ").toLowerCase()]
                              .filter(Boolean)
                              .join(" · ")
                          : "Sin preferencia"}
                      </strong>
                    </span>
                  </div>
                )}
                {activeTab === "about" && (
                  <div className="account-pref-list" style={{ marginTop: 0 }}>
                    <ChipEditor
                      title="Actividades que prefiere"
                      options={asOptions(categoryOptions)}
                      selected={categories}
                      onChange={(next) =>
                        onUpdateAccount({
                          preferredCategories: sortByOptions(
                            next,
                            categoryOptions,
                          ),
                        })
                      }
                    />
                    <ChipEditor
                      title="Días que le quedan bien"
                      options={dayOptions}
                      selected={days}
                      onChange={(next) =>
                        onUpdateAccount({
                          preferredDays: sortByOptions(
                            next,
                            dayOptions.map((day) => day.value),
                          ),
                        })
                      }
                    />
                    <ChipEditor
                      title="Momento del día"
                      options={asOptions(timeOptions)}
                      selected={times}
                      onChange={(next) =>
                        onUpdateAccount({
                          preferredTimes: sortByOptions(next, timeOptions),
                        })
                      }
                    />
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
                description={`Las actividades que guardaste para ${seniorName}.`}
              />
            )}
            {activeTab === "completed" && (
              <EmptyTab
                title="Todavía no hay actividades realizadas"
                text={`Cuando anotes a ${seniorName} en una actividad a través de NEXAR, la vas a ver acá.`}
                onExplore={onExplore}
              />
            )}
            {activeTab === "connections" && (
              <EmptyTab
                title="Todavía no hay conexiones"
                text="Las personas que conozca en las actividades van a aparecer acá."
                onExplore={onExplore}
              />
            )}
          </div>
        </div>
      </main>
    )
  }

  /* ---------------- Persona mayor ---------------- */
  const interestOptions = [
    ...categoryOptions,
    // Intereses guardados con nombres anteriores: se siguen mostrando.
    ...selectedInterests.filter((item) => !categoryOptions.includes(item)),
  ]
  const tabs: { id: TabId; label: string }[] = [
    { id: "profile", label: "Perfil" },
    { id: "about", label: "Mis intereses" },
    { id: "completed", label: "Actividades realizadas" },
    { id: "connections", label: "Conexiones" },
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
            Este es tu espacio en NEXAR. Elegí tus intereses y mirá las
            actividades que guardaste.
          </p>
        </div>
      </div>
      <ProfileTabs tabs={tabs} active={activeTab} onChange={setActiveTab} />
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
          {since && <span className="account-since">{since}</span>}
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
          {logoutButton}
        </aside>
        <div
          className="profile-main"
          id="profile-tabpanel"
          role="tabpanel"
          aria-labelledby={`profile-tab-${activeTab}`}
        >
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
                  <ChipEditor
                    title="Elegí tus intereses"
                    description="Seleccioná todos los temas que quieras explorar."
                    options={asOptions(interestOptions)}
                    selected={selectedInterests}
                    onChange={(next) =>
                      setSelectedInterests(sortByOptions(next, interestOptions))
                    }
                  />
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
            <EmptyTab
              title="Todavía no hay actividades realizadas"
              text="Cuando participes en una actividad a través de NEXAR, la vas a ver acá."
              onExplore={onExplore}
            />
          )}

          {activeTab === "connections" && (
            <EmptyTab
              title="Todavía no tenés conexiones"
              text="Las personas que conozcas en las actividades van a aparecer acá."
              onExplore={onExplore}
            />
          )}
        </div>
      </div>
    </main>
  )
}
