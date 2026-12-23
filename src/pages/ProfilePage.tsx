import { askConfirm } from "@/components/ConfirmDialog"
import { type KeyboardEvent, useEffect, useState } from "react"
import { catalogActivities } from "@/catalog"
import ActivityCard from "@/components/ActivityCard"
import ListingActivityCard from "@/components/ListingActivityCard"
import AccountTypeIcon from "@/components/account/AccountTypeIcon"
import AccountDataForm, {
  type AccountDataError,
  type AccountDataField,
} from "@/components/account/AccountDataForm"
import ChangePasswordCard from "@/components/account/ChangePasswordCard"
import DeleteAccountSection from "@/components/account/DeleteAccountSection"
import ProfileActivitiesTab from "@/components/community/ProfileActivitiesTab"
import ProfileConnectionsTab from "@/components/community/ProfileConnectionsTab"
import {
  categoryOptions,
  dayOptions,
  sortByOptions,
  timeOptions,
} from "@/components/account/accountOptions"
import { ArrowRightIcon, BookmarkIcon } from "@/components/icons"
import { enrollmentsForSenior, type Enrollment } from "@/lib/enrollments"
import {
  accountTypeLabels,
  activeSenior,
  firstName,
  initialsOf,
  type ContactPatch,
  type InstitutionPatch,
  loadInterests,
  saveInterests,
  type StoredAccount,
} from "@/lib/storage"
import { type Activity, type SeniorProfile } from "@/types"
import "@/styles/accounts.css"

type ProfilePageProps = {
  saved: Activity[]
  onToggle: (activity: Activity) => void
  onOpen: (activity: Activity) => void
  onExplore: () => void
  account: StoredAccount | null
  onCreateAccount: () => void
  onLogout: () => void
  /** Cambios en la cuenta. */
  onUpdateAccount: (patch: Partial<StoredAccount>) => void
  /** Persona mayor / moderador: editar nombre, correo y celular. */
  onUpdateContact: (patch: ContactPatch) => AccountDataError
  /** Institución: editar nombre, responsable, email y celular. */
  onUpdateInstitution: (patch: InstitutionPatch) => AccountDataError
  /** Eliminar la cuenta (los 3 tipos). */
  onDeleteAccount: () => void
  /** Abre el panel de institución. */
  onOpenInstitutionPanel: () => void
  /** Moderador: elegir la persona activa. */
  onSelectSenior?: (id: string) => void
  onAddSenior?: () => void
  onEditSenior?: (senior: SeniorProfile) => void
  onRemoveSenior?: (id: string) => void
  /** Moderador: cambiar preferencias de una persona. */
  onUpdateSenior?: (id: string, patch: Partial<SeniorProfile>) => void
}

type TabId = "profile" | "about" | "completed" | "connections"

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

const personFields: AccountDataField[] = [
  { name: "name", label: "Nombre y apellido", kind: "name", autoComplete: "name" },
  {
    name: "email",
    label: "Correo electrónico",
    kind: "email",
    autoComplete: "email",
    placeholder: "nombre@correo.com",
  },
  {
    name: "phone",
    label: "Número de celular",
    kind: "phone",
    autoComplete: "tel",
    placeholder: "Ej.: 099 123 456",
  },
]

const institutionFields: AccountDataField[] = [
  {
    name: "institutionName",
    label: "Nombre de la institución o fundación",
    kind: "name",
    emptyMessage: "Escribí el nombre de la institución o fundación.",
    autoComplete: "organization",
  },
  {
    name: "responsibleName",
    label: "Nombre de la persona responsable",
    kind: "name",
    emptyMessage: "Escribí el nombre y apellido de la persona responsable.",
    autoComplete: "name",
  },
  {
    name: "email",
    label: "Email de contacto",
    kind: "email",
    autoComplete: "email",
    placeholder: "nombre@correo.com",
  },
  {
    name: "phone",
    label: "Celular de contacto",
    kind: "phone",
    autoComplete: "tel",
    placeholder: "Ej.: 099 123 456",
  },
]

/** Botón "Editar mis datos" y aviso de guardado, para las tarjetas de datos. */
function useEditing() {
  const [editing, setEditing] = useState(false)
  const [savedNotice, setSavedNotice] = useState(false)
  return {
    editing,
    savedNotice,
    start() {
      setSavedNotice(false)
      setEditing(true)
    },
    cancel() {
      setEditing(false)
      window.setTimeout(() => document.getElementById("edit-data-button")?.focus(), 0)
    },
    finish() {
      setEditing(false)
      setSavedNotice(true)
      window.setTimeout(() => document.getElementById("edit-data-button")?.focus(), 0)
    },
  }
}

function EditDataButton({ onClick, label = "Editar mis datos" }: { onClick: () => void; label?: string }) {
  return (
    <button type="button" id="edit-data-button" className="account-edit-button" onClick={onClick}>
      <span aria-hidden="true">✎</span> {label}
    </button>
  )
}

/** Pestañas accesibles: role="tablist", flechas para moverse entre pestañas. */
function ProfileTabs<T extends string>({
  tabs,
  active,
  onChange,
  idPrefix = "profile-tab",
  panelId = "profile-tabpanel",
  label = "Secciones del perfil",
}: {
  tabs: { id: T; label: string }[]
  active: T
  onChange: (tab: T) => void
  idPrefix?: string
  panelId?: string
  label?: string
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
    document.getElementById(`${idPrefix}-${tabs[next].id}`)?.focus()
  }

  return (
    <div className="profile-tabs" role="tablist" aria-label={label}>
      {tabs.map((tab) => {
        const selected = tab.id === active
        return (
          <button
            key={tab.id}
            id={`${idPrefix}-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={panelId}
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

async function confirmLogout(onLogout: () => void, isInstitution = false) {
  const yes = await askConfirm({
    label: "CERRAR SESIÓN",
    title: "¿Querés cerrar sesión?",
    text: isInstitution
      ? "Podés volver a ingresar cuando quieras con tu usuario y contraseña."
      : "No se borra nada: tu cuenta, tus guardadas y tus actividades quedan guardadas. Para volver, ingresás con tu correo y contraseña.",
    confirm: "Cerrar sesión",
    cancel: "Seguir en mi cuenta",
  })
  if (yes) onLogout()
}

export default function ProfilePage({
  saved,
  onToggle,
  onOpen,
  onExplore,
  account,
  onCreateAccount,
  onLogout,
  onUpdateContact,
  onUpdateInstitution,
  onDeleteAccount,
  onOpenInstitutionPanel,
  onSelectSenior,
  onAddSenior,
  onEditSenior,
  onRemoveSenior,
  onUpdateSenior,
}: ProfilePageProps) {
  const [activeTab, setActiveTab] = useState<TabId>("profile")
  const [selectedInterests, setSelectedInterests] =
    useState<string[]>(loadInterests)
  const edit = useEditing()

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
                {!edit.editing && (
                  <EditDataButton onClick={edit.start} label="Editar datos" />
                )}
              </div>
              {edit.editing ? (
                <>
                  <p>Cambiá lo que necesites y tocá “Guardar cambios”.</p>
                  <AccountDataForm
                    idPrefix="edit-institution"
                    fields={institutionFields}
                    initial={{
                      institutionName,
                      responsibleName: account.name,
                      email: account.email,
                      phone: account.phone,
                    }}
                    note={`El usuario para ingresar (${account.nexarUser || "@nexar.com"}) no cambia, aunque cambies el nombre de la institución.`}
                    onCancel={edit.cancel}
                    onSave={(values) => {
                      const error = onUpdateInstitution({
                        institutionName: values.institutionName,
                        responsibleName: values.responsibleName,
                        email: values.email,
                        phone: values.phone,
                      })
                      if (!error) edit.finish()
                      return error
                    }}
                  />
                </>
              ) : (
              <>
              <p>Estos son los datos de contacto que ven las personas y el equipo de NEXAR.</p>
              {edit.savedNotice && (
                <p className="account-success account-data-saved" role="status">
                  ✓ Guardamos los cambios.
                </p>
              )}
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
                  <br />
                  <small className="account-data-fixed">No se puede cambiar.</small>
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
              </>
              )}
            </section>
            <ChangePasswordCard nexarUser={account.nexarUser} />
            <DeleteAccountSection type="institution" onDelete={onDeleteAccount} />
          </div>
        </div>
      </main>
    )
  }

  /* ---------------- Moderador ---------------- */
  if (type === "moderator") {
    return (
      <ModeratorProfile
        account={account}
        saved={saved}
        onToggle={onToggle}
        onOpen={onOpen}
        onExplore={onExplore}
        since={since}
        typeBadge={typeBadge}
        logoutButton={logoutButton}
        onUpdateContact={onUpdateContact}
        onDeleteAccount={onDeleteAccount}
        onSelectSenior={onSelectSenior}
        onAddSenior={onAddSenior}
        onEditSenior={onEditSenior}
        onRemoveSenior={onRemoveSenior}
        onUpdateSenior={onUpdateSenior}
      />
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
                {activeTab === "profile" && !edit.editing && (
                  <EditDataButton onClick={edit.start} />
                )}
              </div>
              {activeTab === "profile" && edit.editing ? (
                <>
                  <p>Cambiá lo que necesites y tocá “Guardar cambios”.</p>
                  <AccountDataForm
                    idPrefix="edit-senior"
                    fields={personFields}
                    initial={{ name: account.name, email: account.email, phone: account.phone }}
                    note="Con el correo nuevo vas a ingresar a tu cuenta la próxima vez."
                    onCancel={edit.cancel}
                    onSave={(values) => {
                      const error = onUpdateContact({
                        name: values.name,
                        email: values.email,
                        phone: values.phone,
                      })
                      if (!error) edit.finish()
                      return error
                    }}
                  />
                </>
              ) : (
              <>
              <p>Estos son los datos que cargaste al crear tu cuenta.</p>
              {edit.savedNotice && activeTab === "profile" && (
                <p className="account-success account-data-saved" role="status">
                  ✓ Guardamos tus datos.
                </p>
              )}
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
              </>
              )}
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
            <>
              <SavedSection
                saved={saved}
                onToggle={onToggle}
                onOpen={onOpen}
                onExplore={onExplore}
                description="Tus actividades favoritas en NEXAR."
              />
              <ChangePasswordCard email={account.email} />
              <DeleteAccountSection type="senior" onDelete={onDeleteAccount} />
            </>
          )}

          {activeTab === "completed" && (
            <ProfileActivitiesTab account={account} onOpenActivity={onOpen} />
          )}

          {activeTab === "connections" && <ProfileConnectionsTab account={account} />}
        </div>
      </div>
    </main>
  )
}

/* ---------------- Perfil del moderador ---------------- */

const statusLabels: Record<Enrollment["kind"], string> = {
  inscripcion: "✓ Anotada",
  pago: "✓ Pagada",
  consulta: "Precio consultado",
}

const statusRank: Record<Enrollment["kind"], number> = {
  pago: 3,
  inscripcion: 2,
  consulta: 1,
}

/** Una tarjeta por actividad, con el estado más importante (pagada > anotada > consulta). */
function enrolledActivities(seniorId: string) {
  const byActivity = new Map<string, Enrollment>()
  for (const item of enrollmentsForSenior(seniorId)) {
    const current = byActivity.get(item.activityId)
    if (!current || statusRank[item.kind] > statusRank[current.kind]) {
      byActivity.set(item.activityId, item)
    }
  }
  return Array.from(byActivity.values())
    .map((enrollment) => ({
      enrollment,
      activity: catalogActivities.find((item) => item.id === enrollment.activityId),
    }))
    .filter(
      (item): item is { enrollment: Enrollment; activity: Activity } =>
        item.activity !== undefined,
    )
}

function formatDate(iso: string) {
  const date = new Date(iso)
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString("es-UY", { day: "numeric", month: "long" })
}

function seniorSummary(senior: SeniorProfile, moderatorPhone: string) {
  const place = senior.neighborhood ?? "Barrio sin indicar"
  const contact =
    senior.contact === "direct"
      ? `Llaman a ${firstName(senior.name)}${senior.phone ? ` (${senior.phone})` : ""}`
      : `Te llaman a vos${moderatorPhone ? ` (${moderatorPhone})` : ""}`
  return `${place} · ${contact}`
}

type SeniorTab = "enrolled" | "saved" | "completed"

function ModeratorProfile({
  account,
  saved,
  onToggle,
  onOpen,
  onExplore,
  since,
  typeBadge,
  logoutButton,
  onUpdateContact,
  onDeleteAccount,
  onSelectSenior,
  onAddSenior,
  onEditSenior,
  onRemoveSenior,
  onUpdateSenior,
}: {
  account: StoredAccount
  onUpdateContact: (patch: ContactPatch) => AccountDataError
  onDeleteAccount: () => void
  saved: Activity[]
  onToggle: (activity: Activity) => void
  onOpen: (activity: Activity) => void
  onExplore: () => void
  since: string | null
  typeBadge: React.ReactNode
  logoutButton: React.ReactNode
  onSelectSenior?: (id: string) => void
  onAddSenior?: () => void
  onEditSenior?: (senior: SeniorProfile) => void
  onRemoveSenior?: (id: string) => void
  onUpdateSenior?: (id: string, patch: Partial<SeniorProfile>) => void
}) {
  const [tab, setTab] = useState<SeniorTab>("enrolled")
  const edit = useEditing()
  const seniors = account.seniors ?? []
  const active = activeSenior(account)
  if (!active) return null
  const short = firstName(active.name)
  const enrolled = enrolledActivities(active.id)

  function confirmRemove(senior: SeniorProfile) {
    void askConfirm({
      label: "QUITAR PERSONA",
      title: `¿Querés quitar a ${senior.name} de tu cuenta?`,
      text: "Se borran sus preferencias y sus guardadas.",
      confirm: `Quitar a ${firstName(senior.name)}`,
      danger: true,
    }).then((yes) => {
      if (yes) onRemoveSenior?.(senior.id)
    })
  }

  function updatePrefs(patch: Partial<SeniorProfile>) {
    onUpdateSenior?.(active!.id, patch)
  }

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
            Desde acá acompañás a{" "}
            {seniors.length > 1
              ? `${seniors.length} personas`
              : active.name}{" "}
            en NEXAR: lo que anotaste, lo que guardaste y lo que le gusta a cada
            persona.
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
            {initialsOf(account.name)}
          </span>
          <h2>{account.name}</h2>
          {account.email && <p>{account.email}</p>}
          {typeBadge}
          {since && <span className="account-since">{since}</span>}
          <p className="account-accompanies">
            Ahora acompañás a <strong>{active.name}</strong>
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
              <strong>{seniors.length}</strong>
              <small>{seniors.length === 1 ? "Persona" : "Personas"}</small>
            </div>
            <div>
              <strong>{enrolled.length}</strong>
              <small>Anotadas</small>
            </div>
          </div>
          {logoutButton}
        </aside>
        <div className="profile-main">
          <section className="about-card" aria-labelledby="seniors-title">
            <div className="about-title">
              <h2 id="seniors-title">Personas que acompañás</h2>
            </div>
            <p style={{ marginBottom: 0 }}>
              Elegí a quién acompañás ahora: lo que anotes y guardes queda a su
              nombre.
            </p>
            <ul className="senior-list">
              {seniors.map((senior) => {
                const isActive = senior.id === active.id
                const short = firstName(senior.name)
                return (
                  <li
                    key={senior.id}
                    className={isActive ? "senior-row active" : "senior-row"}
                  >
                    <span
                      className="connection-avatar"
                      aria-hidden="true"
                      style={{ width: 48, height: 48, fontSize: 17, flex: "none" }}
                    >
                      {initialsOf(senior.name)}
                    </span>
                    <div className="senior-row-info">
                      <strong>{senior.name}</strong>
                      <span>{seniorSummary(senior, account.phone)}</span>
                    </div>
                    {isActive && (
                      <span className="senior-active-tag">✓ Acompañando ahora</span>
                    )}
                    <div className="senior-row-actions">
                      {!isActive && (
                        <button
                          type="button"
                          className="primary"
                          onClick={() => onSelectSenior?.(senior.id)}
                        >
                          Acompañar a {short}
                        </button>
                      )}
                      <button type="button" onClick={() => onEditSenior?.(senior)}>
                        Editar datos de {short}
                      </button>
                      {seniors.length > 1 && (
                        <button
                          type="button"
                          className="danger"
                          onClick={() => confirmRemove(senior)}
                        >
                          Quitar a {short}
                        </button>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
            <button type="button" className="senior-add-button" onClick={onAddSenior}>
              + Agregar otra persona
            </button>
          </section>

          <section className="senior-activities" aria-labelledby="senior-activities-title">
            <div className="saved-heading">
              <div>
                <h2 id="senior-activities-title">Actividades de {short}</h2>
                <p>Las que anotaste a su nombre y las que guardaste para ver después.</p>
              </div>
            </div>
            <ProfileTabs<SeniorTab>
              tabs={[
                { id: "enrolled", label: `Anotadas (${enrolled.length})` },
                { id: "saved", label: `Guardadas (${saved.length})` },
                { id: "completed", label: "Realizadas" },
              ]}
              active={tab}
              onChange={setTab}
              idPrefix="senior-tab"
              panelId="senior-tabpanel"
              label={`Actividades de ${short}`}
            />
            <div
              id="senior-tabpanel"
              role="tabpanel"
              aria-labelledby={`senior-tab-${tab}`}
            >
              {tab === "enrolled" &&
                (enrolled.length > 0 ? (
                  <div className="cards-grid profile-cards">
                    {enrolled.map(({ enrollment, activity }) => (
                      <div className="enrolled-item" key={activity.id}>
                        <span
                          className={
                            enrollment.kind === "consulta"
                              ? "enrolled-status consulta"
                              : "enrolled-status"
                          }
                        >
                          {statusLabels[enrollment.kind]}
                          {formatDate(enrollment.date) &&
                            ` · ${formatDate(enrollment.date)}`}
                        </span>
                        <ListingActivityCard activity={activity} onOpen={onOpen} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyTab
                    title={`Todavía no anotaste a ${short}`}
                    text={`Entrá a una actividad y tocá "Anotar a ${short}". Va a aparecer acá.`}
                    onExplore={onExplore}
                  />
                ))}
              {tab === "saved" &&
                (saved.length > 0 ? (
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
                  <EmptyTab
                    title={`Todavía no guardaste actividades para ${short}`}
                    text="Cuando encuentres una que le pueda gustar, guardala para tenerla a mano."
                    onExplore={onExplore}
                  />
                ))}
              {tab === "completed" && (
                <ProfileActivitiesTab account={account} onOpenActivity={onOpen} />
              )}
            </div>
          </section>

          <section className="about-card" style={{ marginTop: 24 }}>
            <div className="about-title">
              <h2>Lo que le gusta a {short}</h2>
            </div>
            <p>
              Tocá las opciones para cambiarlas. Se guardan solas y cambian las
              recomendadas del inicio.
            </p>
            <div className="account-pref-list" style={{ marginTop: 0 }}>
              <ChipEditor
                title="Actividades que le gustan"
                options={asOptions(categoryOptions)}
                selected={active.preferredCategories}
                onChange={(next) =>
                  updatePrefs({ preferredCategories: sortByOptions(next, categoryOptions) })
                }
              />
              <ChipEditor
                title="Días que le quedan bien"
                options={dayOptions}
                selected={active.preferredDays}
                onChange={(next) =>
                  updatePrefs({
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
                selected={active.preferredTimes}
                onChange={(next) =>
                  updatePrefs({ preferredTimes: sortByOptions(next, timeOptions) })
                }
              />
            </div>
          </section>

          <section className="about-card" style={{ marginTop: 24 }}>
            <div className="about-title">
              <h2>Tus datos de contacto</h2>
              {!edit.editing && <EditDataButton onClick={edit.start} />}
            </div>
            {edit.editing ? (
              <>
                <p>Cambiá lo que necesites y tocá “Guardar cambios”.</p>
                <AccountDataForm
                  idPrefix="edit-moderator"
                  fields={personFields}
                  initial={{ name: account.name, email: account.email, phone: account.phone }}
                  note="Con el correo nuevo vas a ingresar a tu cuenta la próxima vez. Los datos de cada persona que acompañás se cambian con “Editar datos de…”, arriba."
                  onCancel={edit.cancel}
                  onSave={(values) => {
                    const error = onUpdateContact({
                      name: values.name,
                      email: values.email,
                      phone: values.phone,
                    })
                    if (!error) edit.finish()
                    return error
                  }}
                />
              </>
            ) : (
            <>
            <p>Las instituciones usan estos datos cuando la persona no atiende directamente.</p>
            {edit.savedNotice && (
              <p className="account-success account-data-saved" role="status">
                ✓ Guardamos tus datos.
              </p>
            )}
            <div className="about-grid">
              <span>
                ◉ &nbsp;Nombre
                <br />
                <strong>{account.name}</strong>
              </span>
              <span>
                ◎ &nbsp;Relación
                <br />
                <strong>{account.relationship || "Sin indicar"}</strong>
              </span>
              <span>
                ☏ &nbsp;Tu celular
                <br />
                <strong>{account.phone || "Sin teléfono"}</strong>
              </span>
              <span>
                ✉ &nbsp;Tu email
                <br />
                <strong>{account.email || "Sin email"}</strong>
              </span>
            </div>
            </>
            )}
          </section>
          <ChangePasswordCard email={account.email} />
          <DeleteAccountSection type="moderator" onDelete={onDeleteAccount} />
        </div>
      </div>
    </main>
  )
}
