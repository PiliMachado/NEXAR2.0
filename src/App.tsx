import { setAdminSession } from "@/lib/verification"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { activityDetails, type ActivityDetail } from "@/activityDetails"
import { catalogActivities } from "@/catalog"
import ConsultationModal, {
  type ConsultationCompanion,
} from "@/components/ConsultationModal"
import CompanionBar from "@/components/account/CompanionBar"
import SeniorDialog from "@/components/account/SeniorDialog"
import Footer from "@/components/Footer"
import Header from "@/components/Header"
import InstitutionPanelPlaceholder from "@/components/account/InstitutionPanelPlaceholder"
import InstitutionPage from "@/pages/InstitutionPage"
import InstitutionDataPage from "@/pages/InstitutionDataPage"
import AdminPage from "@/pages/AdminPage"
import RecoverPasswordPage from "@/pages/RecoverPasswordPage"
import { addEnrollment } from "@/lib/enrollments"
import { recommendFor } from "@/lib/recommendations"
import { syncInstitutionCatalog } from "@/lib/catalogSync"
import { onCloudChange } from "@/lib/cloudSync"
import MapModal from "@/components/MapModal"
import RegistrationModal, {
  type PendingActivityKind,
  type RegistrationInitialMode,
} from "@/components/RegistrationModal"
import Toast from "@/components/Toast"
import {
  emptyCatalogFilters,
  getActivityNeighborhood,
  isMontevideoActivity,
  matchesCatalogFilters,
} from "@/lib/activities"
import {
  activitySlug,
  buildDetail,
  categorySlug,
  findActivityByName,
  findCategoryBySlug,
  findDetailBySlug,
} from "@/lib/activityRoutes"
import {
  parseHash,
  readCurrentRoute,
  replaceHash,
  routeToHash,
  simpleRoute,
  type Route,
} from "@/lib/router"
import {
  activeSenior,
  clearSavedBySenior,
  type ContactPatch,
  deleteAccount,
  firstName,
  type InstitutionPatch,
  loadAccount,
  loadSaved,
  loadSavedFor,
  saveAccount,
  saveInterests,
  saveSaved,
  saveSavedFor,
  registerPerson,
  institutionConflict,
  seniorPersonId,
  stashPersonSession,
  type StoredAccount,
  updateInstitutionData,
  updatePersonContact,
} from "@/lib/storage"
import AboutPage from "@/pages/AboutPage"
import ActivitiesPage from "@/pages/ActivitiesPage"
import AllActivitiesPage from "@/pages/AllActivitiesPage"
import ContactPage from "@/pages/ContactPage"
import DetailPage from "@/pages/DetailPage"
import HomePage from "@/pages/HomePage"
import HowItWorksPage from "@/pages/HowItWorksPage"
import PaymentConfirmationPage from "@/pages/PaymentConfirmationPage"
import PaymentPage from "@/pages/PaymentPage"
import ProfilePage from "@/pages/ProfilePage"
import {
  type Activity,
  type CatalogFilters,
  type MapView,
  type RegistrationData,
  type SeniorProfile,
} from "@/types"

type ToastState = {
  message?: string
  actionLabel?: string
  onAction?: () => void
  tone?: "success" | "info"
}

const HOME: Route = { screen: "home" }

function isPaidDetail(detail: ActivityDetail) {
  return /^\$\s?[\d.]+/.test(detail.detailCost)
}

/**
 * Valida una ruta: si el slug no existe cae al inicio, y el pago/confirmación
 * sin cuenta vuelven a la ficha de la actividad.
 */
function resolveRoute(
  route: Route | null,
  accountActive: boolean,
  isInstitution = false,
): Route {
  // Para una institución con sesión, el inicio es su panel.
  if (isInstitution && (!route || route.screen === "home")) {
    return { screen: "institution" }
  }
  if (!route) return HOME
  if (route.screen === "activities") {
    return findCategoryBySlug(route.category) ? route : HOME
  }
  if (
    route.screen === "detail" ||
    route.screen === "payment" ||
    route.screen === "confirmation"
  ) {
    if (!findDetailBySlug(route.slug)) return HOME
    if (route.screen !== "detail" && !accountActive) {
      return { screen: "detail", slug: route.slug }
    }
  }
  return route
}

/** Qué acción retoma el registro: pagar, consultar precio o anotarse. */
function pendingActivityKind(activity: Activity | null): PendingActivityKind | undefined {
  if (!activity) return undefined
  const detail = buildDetail(activity)
  if (isPaidDetail(detail)) return "pago"
  return activity.cost === "Gratis" ? "inscripcion" : "consulta"
}

const MISSING_ACTIVITY_MESSAGE =
  "Esa actividad no está disponible por ahora. Mirá otras parecidas en el inicio."

function isMissingActivity(parsed: Route | null, resolved: Route) {
  return Boolean(
    parsed && parsed.screen === "detail" && resolved.screen !== "detail" && !findDetailBySlug(parsed.slug),
  )
}

export default function App() {
  const [account, setAccount] = useState<StoredAccount | null>(loadAccount)
  const accountActive = Boolean(account?.active)
  const accountActiveRef = useRef(accountActive)
  accountActiveRef.current = accountActive
  const isInstitution = Boolean(accountActive && account?.type === "institution")
  const isInstitutionRef = useRef(isInstitution)
  isInstitutionRef.current = isInstitution

  // Link a una actividad que ya no está publicada (p. ej. volvió a revisión).
  const missingActivityAtStart = useRef(false)
  const [route, setRoute] = useState<Route>(() => {
    const initial = readCurrentRoute()
    const resolved = resolveRoute(initial, accountActive, isInstitution)
    missingActivityAtStart.current = isMissingActivity(initial, resolved)
    if (typeof window !== "undefined") {
      const hash = routeToHash(resolved)
      if (window.location.hash !== hash) replaceHash(hash)
    }
    return resolved
  })
  // Moderador: la persona acompañada activa (a nombre de quién se anota).
  const senior = activeSenior(account)
  const seniorId = senior?.id
  const seniorShort = senior ? firstName(senior.name) : undefined
  // Las guardadas del moderador son de cada persona que acompaña.
  const [saved, setSaved] = useState<Activity[]>(() =>
    seniorId ? loadSavedFor(seniorId) : loadSaved(),
  )
  const [toast, setToast] = useState<ToastState | null>(null)
  const [mapView, setMapView] = useState<MapView | null>(null)
  const [showConsultation, setShowConsultation] = useState(false)
  const [consultationCompanion, setConsultationCompanion] =
    useState<ConsultationCompanion | null>(null)
  /** Agregar ("new") o editar una persona acompañada. */
  const [seniorDialog, setSeniorDialog] = useState<SeniorProfile | "new" | null>(null)
  const [catalogFilters, setCatalogFilters] =
    useState<CatalogFilters>(emptyCatalogFilters)
  const [showRegistration, setShowRegistration] = useState(false)
  /** Abrir el registro directo en Ingresar / "Olvidé mi contraseña". */
  const [registrationMode, setRegistrationMode] = useState<RegistrationInitialMode | undefined>()
  const [pendingActivity, setPendingActivity] = useState<Activity | null>(null)
  const toastTimer = useRef<number | null>(null)
  const internalHash = useRef<string | null>(null)

  useEffect(() => {
    if (seniorId) saveSavedFor(seniorId, saved)
    else saveSaved(saved)
  }, [saved, seniorId])
  useEffect(() => saveAccount(account), [account])

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
    }
  }, [])

  // Llegaron actividades nuevas o aprobadas desde otro dispositivo: redibujar.
  const [, setCloudTick] = useState(0)
  useEffect(
    () =>
      onCloudChange((key) => {
        if (key === "nexar:actividades-institucion") setCloudTick((value) => value + 1)
      }),
    [],
  )

  // Atrás / adelante del navegador y links con hash.
  useEffect(() => {
    function onHashChange() {
      syncInstitutionCatalog()
      const parsed = parseHash(window.location.hash)
      const resolved = resolveRoute(
        parsed,
        accountActiveRef.current,
        isInstitutionRef.current,
      )
      const hash = routeToHash(resolved)
      if (!parsed || routeToHash(parsed) !== hash) replaceHash(hash)

      const fromApp = internalHash.current === window.location.hash
      internalHash.current = null
      if (!fromApp) {
        // Navegación del navegador: cerramos lo que estuviera abierto encima.
        setMapView(null)
        setShowConsultation(false)
        setShowRegistration(false)
        setPendingActivity(null)
        setToast(null)
      }
      setRoute(resolved)
      window.scrollTo({ top: 0, behavior: "smooth" })
      if (isMissingActivity(parsed, resolved)) {
        window.setTimeout(() => showToastMessage({ message: MISSING_ACTIVITY_MESSAGE, tone: "info" }), 0)
      }
    }
    if (missingActivityAtStart.current) {
      missingActivityAtStart.current = false
      window.setTimeout(() => showToastMessage({ message: MISSING_ACTIVITY_MESSAGE, tone: "info" }), 0)
    }
    window.addEventListener("hashchange", onHashChange)
    return () => window.removeEventListener("hashchange", onHashChange)
  }, [])

  const selectedDetail = useMemo<ActivityDetail>(() => {
    if ("slug" in route) {
      return findDetailBySlug(route.slug) ?? activityDetails[1]
    }
    return activityDetails[1]
  }, [route])

  const selectedCategory =
    route.screen === "activities"
      ? (findCategoryBySlug(route.category) ?? "Actividad física")
      : "Actividad física"

  const navigate = useCallback((next: Route) => {
    setToast(null)
    const hash = routeToHash(next)
    if (window.location.hash === hash) {
      setRoute(next)
      window.scrollTo({ top: 0, behavior: "smooth" })
      return
    }
    internalHash.current = hash
    window.location.hash = hash
  }, [])

  function navigateScreen(screen: Parameters<typeof simpleRoute>[0]) {
    navigate(simpleRoute(screen) ?? HOME)
  }

  function showToastMessage(next: ToastState) {
    setToast(next)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 3500)
  }

  function showCategory(category: string) {
    navigate({ screen: "activities", category: categorySlug(category) })
  }

  function openDetail(activity: Activity) {
    const detail = buildDetail(activity)
    navigate({ screen: "detail", slug: activitySlug(detail.activity) })
  }

  function openDetailByName(name: string, place?: string) {
    const activity = findActivityByName(name, place)
    if (activity) openDetail(activity)
  }

  function viewAll(query?: string) {
    const text = query?.trim() ?? ""
    navigate(text ? { screen: "allActivities", query: text } : { screen: "allActivities" })
  }

  /** Datos del moderador para el aviso de "¡Listo! Anotaste a María…". */
  function companionFor(
    activityName: string,
    kind: ConsultationCompanion["kind"],
    current: StoredAccount | null = account,
  ): ConsultationCompanion | null {
    if (current?.type === "senior" && current.active) {
      return {
        seniorName: firstName(current.name),
        activityName,
        kind,
        contactIsSenior: true,
        contactPhone: current.phone || undefined,
        self: true,
      }
    }
    const person = activeSenior(current)
    if (!person || !current) return null
    const direct = person.contact === "direct"
    return {
      seniorName: firstName(person.name),
      activityName,
      kind,
      contactIsSenior: direct,
      contactPhone: direct ? person.phone : current.phone || undefined,
    }
  }

  function openConsultation(companion: ConsultationCompanion | null) {
    setConsultationCompanion(companion)
    setShowConsultation(true)
  }

  /**
   * Sigue con la acción de la actividad: pago si es paga, consulta si no.
   * `current` permite pasar la cuenta recién creada (antes de que se guarde).
   */
  function continueActivityFlow(
    detail: ActivityDetail,
    current: StoredAccount | null = account,
  ) {
    const person = activeSenior(current)
    const by = current?.type === "moderator" ? "moderator" : "senior"
    if (isPaidDetail(detail)) {
      navigate({ screen: "payment", slug: activitySlug(detail.activity) })
      return
    }
    // Gratis: queda anotada (ocupa lugar). "Consultar precio": es una consulta.
    const kind = detail.activity.cost === "Gratis" ? "inscripcion" : "consulta"
    addEnrollment(
      detail.activity.id,
      kind,
      by,
      undefined,
      enrollmentPerson(current),
    )
    openConsultation(companionFor(detail.activity.name, kind, current))
  }

  /** A nombre de quién queda la inscripción (persona acompañada o la persona mayor de la cuenta). */
  function enrollmentPerson(current: StoredAccount | null) {
    if (!current) return undefined
    const person = activeSenior(current)
    if (person) return { id: person.id, name: person.name }
    if (current.type === "senior") return { id: seniorPersonId(current.email), name: current.name }
    return undefined
  }

  function accountFromRegistration(data: RegistrationData): StoredAccount {
    const base: StoredAccount = {
      active: true,
      type: data.type,
      name: data.fullName.trim(),
      email: data.email.trim(),
      phone: data.phone.trim(),
      createdAt: new Date().toISOString(),
    }
    if (data.type === "moderator") {
      const person: SeniorProfile = data.senior ?? {
        id: `p-${Date.now().toString(36)}`,
        name: data.seniorName || "La persona que acompañás",
        contact: "moderator",
        preferredCategories: data.preferredCategories ?? [],
        preferredDays: data.preferredDays ?? [],
        preferredTimes: data.preferredTimes ?? [],
      }
      return {
        ...base,
        relationship: data.relationship,
        seniors: [person],
        activeSeniorId: person.id,
      }
    }
    if (data.type === "institution") {
      return {
        ...base,
        institutionName: data.institutionName,
        nexarUser: data.nexarUser,
      }
    }
    return base
  }

  function completeRegistration(data: RegistrationData) {
    const nextAccount = accountFromRegistration(data)
    if (data.type !== "institution" && data.password) registerPerson(nextAccount, data.password)
    setAccount(nextAccount)
    // Los intereses de la persona mayor van donde los lee el perfil.
    saveInterests(data.type === "senior" ? (data.interests ?? []) : [])
    accountActiveRef.current = true
    setShowRegistration(false)

    const activity = pendingActivity
    setPendingActivity(null)
    if (activity && data.type !== "institution") {
      // Retomamos la acción que quedó pendiente al pedir la cuenta.
      const detail = buildDetail(activity)
      const slug = activitySlug(detail.activity)
      const onThisDetail = route.screen === "detail" && route.slug === slug
      if (!isPaidDetail(detail) && !onThisDetail) {
        navigate({ screen: "detail", slug })
      }
      continueActivityFlow(detail, nextAccount)
    } else if (data.type === "institution") {
      navigate({ screen: "institution" })
    } else if (data.type === "moderator") {
      // "Ver actividades para María": el inicio muestra sus recomendadas.
      navigate(HOME)
    } else {
      navigate({ screen: "profile" })
    }
    const person = activeSenior(nextAccount)
    showToastMessage({
      message:
        data.type === "institution"
          ? data.isLogin
            ? `¡Hola! Ingresaste como ${data.institutionName}.`
            : "¡Listo, ya podés usar el panel de tu institución!"
          : person
            ? `¡Listo! Ya podés anotar a ${firstName(person.name)}.`
            : "¡Listo, tu cuenta está creada!",
    })
  }

  /** Persona mayor o moderador que vuelve a ingresar con correo y contraseña. */
  function loginPersonAccount(nextAccount: StoredAccount) {
    const person = activeSenior(nextAccount)
    setAccount(nextAccount)
    setSaved(person ? loadSavedFor(person.id) : loadSaved())
    accountActiveRef.current = true
    setShowRegistration(false)
    const activity = pendingActivity
    setPendingActivity(null)
    if (activity) {
      const detail = buildDetail(activity)
      continueActivityFlow(detail, nextAccount)
    }
    showToastMessage({
      message: person
        ? `¡Hola, ${firstName(nextAccount.name)}! Estás acompañando a ${firstName(person.name)}.`
        : `¡Hola, ${firstName(nextAccount.name)}! Ingresaste a tu cuenta.`,
    })
  }

  /* ---------- Moderador: personas que acompaña ---------- */

  function selectSenior(id: string, announce = true) {
    if (!account || account.type !== "moderator" || id === seniorId) return
    const person = account.seniors?.find((item) => item.id === id)
    if (!person) return
    setAccount({ ...account, activeSeniorId: id })
    setSaved(loadSavedFor(id))
    if (announce) {
      showToastMessage({ message: `Ahora acompañás a ${firstName(person.name)}.` })
    }
  }

  function saveSenior(person: SeniorProfile) {
    if (!account || account.type !== "moderator") return
    const list = account.seniors ?? []
    const exists = list.some((item) => item.id === person.id)
    setSeniorDialog(null)
    if (exists) {
      setAccount({
        ...account,
        seniors: list.map((item) => (item.id === person.id ? person : item)),
      })
      showToastMessage({ message: `Guardamos los cambios de ${firstName(person.name)}.` })
      return
    }
    // Persona nueva: arranca sin guardadas y pasa a ser la activa.
    saveSavedFor(person.id, [])
    setAccount({ ...account, seniors: [...list, person], activeSeniorId: person.id })
    setSaved([])
    showToastMessage({
      message: `Agregaste a ${firstName(person.name)}. Ahora la cuenta acompaña a ${firstName(person.name)}.`,
    })
  }

  function updateSenior(id: string, patch: Partial<SeniorProfile>) {
    setAccount((current) =>
      current && current.type === "moderator"
        ? {
            ...current,
            seniors: (current.seniors ?? []).map((item) =>
              item.id === id ? { ...item, ...patch } : item,
            ),
          }
        : current,
    )
  }

  function removeSenior(id: string) {
    if (!account || account.type !== "moderator") return
    const list = account.seniors ?? []
    if (list.length <= 1) return
    const remaining = list.filter((item) => item.id !== id)
    const removed = list.find((item) => item.id === id)
    const nextActive = id === seniorId ? remaining[0].id : seniorId
    setAccount({ ...account, seniors: remaining, activeSeniorId: nextActive })
    if (id === seniorId && nextActive) setSaved(loadSavedFor(nextActive))
    if (removed) {
      showToastMessage({ message: `Quitaste a ${firstName(removed.name)} de tu cuenta.` })
    }
  }

  function toggleSaved(activity: Activity) {
    const isSaved = saved.some((item) => item.id === activity.id)
    if (isSaved) {
      setSaved((current) => current.filter((item) => item.id !== activity.id))
      setToast(null)
      return
    }

    setSaved((current) => [activity, ...current])
    showToastMessage({
      actionLabel: "Ver mis guardados",
      onAction: () => navigate({ screen: "profile" }),
    })
  }

  function showActivitiesMap(
    activities: Activity[],
    title = "Actividades en Montevideo",
    neighborhoods: string[] = [],
  ) {
    const locatedActivities = activities
      .filter(isMontevideoActivity)
      .filter(
        (activity) =>
          neighborhoods.length === 0 ||
          neighborhoods.includes(getActivityNeighborhood(activity)),
      )
    setMapView({
      activities: locatedActivities,
      title: neighborhoods.length === 1 ? neighborhoods[0] : title,
      zone:
        neighborhoods.length > 0
          ? `${neighborhoods.length} ${
              neighborhoods.length === 1 ? "barrio" : "barrios"
            } · Montevideo`
          : "Montevideo",
    })
  }

  function showDetailMap() {
    setMapView({
      activities: [selectedDetail.activity],
      selectedId: selectedDetail.activity.id,
      title: selectedDetail.activity.name,
      zone: selectedDetail.detailPlace,
    })
  }

  function startActivityFlow() {
    if (!accountActive) {
      setPendingActivity(selectedDetail.activity)
      setRegistrationMode(undefined)
      setShowRegistration(true)
      return
    }
    continueActivityFlow(selectedDetail)
  }

  function openRegistration(mode?: RegistrationInitialMode) {
    setPendingActivity(null)
    setRegistrationMode(mode)
    setShowRegistration(true)
  }

  /* ---------- Editar y eliminar la cuenta ---------- */

  function updateOwnContact(patch: ContactPatch) {
    if (!account || account.type === "institution") return null
    if (updatePersonContact(account, patch) === "taken") {
      return {
        field: "email",
        message: "Ese correo ya lo usa otra cuenta de NEXAR. Escribí otro.",
      }
    }
    setAccount({ ...account, ...patch })
    return null
  }

  function updateOwnInstitution(patch: InstitutionPatch) {
    if (!account || account.type !== "institution" || !account.nexarUser) return null
    const conflict = institutionConflict(patch.institutionName, patch.email, account.nexarUser)
    if (conflict === "name") {
      return {
        field: "institutionName",
        message: "Ya hay otra institución con ese nombre en NEXAR. Escribí otro.",
      }
    }
    if (conflict === "email") {
      return { field: "email", message: "Ese correo ya lo usa otra cuenta de NEXAR. Escribí otro." }
    }
    updateInstitutionData(account.nexarUser, patch)
    setAccount({
      ...account,
      name: patch.responsibleName,
      institutionName: patch.institutionName,
      email: patch.email,
      phone: patch.phone,
    })
    // Las actividades cargadas pasan a mostrar el nombre nuevo en el catálogo.
    syncInstitutionCatalog()
    return null
  }

  function deleteOwnAccount() {
    if (!account) return
    deleteAccount(account)
    syncInstitutionCatalog()
    setAccount(null)
    setSaved([])
    accountActiveRef.current = false
    isInstitutionRef.current = false
    navigate(HOME)
    // navigate borra el toast: se muestra después.
    window.setTimeout(() => showToastMessage({ message: "Tu cuenta fue eliminada." }), 0)
  }

  const detailSlug = activitySlug(selectedDetail.activity)
  const screen = route.screen

  return (
    <div className="app-shell">
      <Header
        screen={screen}
        onNavigate={navigateScreen}
        accountActive={accountActive}
        accountType={account?.type}
        onAccount={() => {
          if (account?.active && account.type === "institution") {
            navigate({ screen: "institution" })
            return
          }
          if (accountActive) {
            navigate({ screen: "profile" })
            return
          }
          openRegistration()
        }}
      />
      {senior &&
        account?.type === "moderator" &&
        screen !== "institution" &&
        screen !== "institutionData" && (
          <CompanionBar
            seniors={account.seniors ?? []}
            activeId={senior.id}
            onSelect={(id) => selectSenior(id)}
            onAdd={() => setSeniorDialog("new")}
          />
        )}
      {screen === "home" ? (
        <HomePage
          onViewAll={viewAll}
          onCategory={showCategory}
          onOpen={openDetailByName}
          recommended={
            senior && seniorShort
              ? { name: seniorShort, ...recommendFor(senior) }
              : undefined
          }
          onOpenActivity={openDetail}
          onEditPreferences={() => navigate({ screen: "profile" })}
        />
      ) : screen === "allActivities" ? (
        <AllActivitiesPage
          // La key remonta la página si cambia la búsqueda de la URL.
          key={route.screen === "allActivities" ? (route.query ?? "") : ""}
          initialQuery={
            route.screen === "allActivities" ? route.query : undefined
          }
          highlight={
            route.screen === "allActivities" ? route.highlight : undefined
          }
          onCategory={showCategory}
          onOpen={openDetail}
          filters={catalogFilters}
          onFiltersChange={setCatalogFilters}
          onShowMap={(activities, neighborhoods) =>
            showActivitiesMap(
              activities,
              "Actividades en Montevideo",
              neighborhoods,
            )
          }
        />
      ) : screen === "activities" ? (
        <ActivitiesPage
          savedIds={saved.map((item) => item.id)}
          onToggle={toggleSaved}
          onOpen={openDetail}
          onBack={() => navigate(HOME)}
          onShowAll={() => navigate({ screen: "allActivities" })}
          selectedCategory={selectedCategory}
          onCategoryChange={showCategory}
          filters={catalogFilters}
          onFiltersChange={setCatalogFilters}
          onShowMap={(activities, neighborhoods) =>
            showActivitiesMap(activities, selectedCategory, neighborhoods)
          }
        />
      ) : screen === "detail" ? (
        <DetailPage
          detail={selectedDetail}
          saved={saved.some((item) => item.id === selectedDetail.activity.id)}
          onBack={() => navigate({ screen: "allActivities" })}
          onHome={() => navigate(HOME)}
          onShowAll={() => navigate({ screen: "allActivities" })}
          onOpen={openDetail}
          onToggle={toggleSaved}
          filters={catalogFilters}
          onFiltersChange={(filters) => {
            setCatalogFilters(filters)
            navigate({ screen: "allActivities" })
          }}
          onCategoryChange={(category) =>
            category
              ? showCategory(category)
              : navigate({ screen: "allActivities" })
          }
          onShowMap={(neighborhoods = []) => {
            const mapFilters = {
              ...catalogFilters,
              neighborhoods,
            }
            showActivitiesMap(
              catalogActivities.filter((activity) =>
                matchesCatalogFilters(activity, mapFilters),
              ),
              "Actividades en Montevideo",
              neighborhoods,
            )
          }}
          onShowActivityMap={showDetailMap}
          onPrimaryAction={startActivityFlow}
          actingFor={seniorShort}
          onChat={() =>
            accountActive
              ? openConsultation(companionFor(selectedDetail.activity.name, "chat"))
              : startActivityFlow()
          }
        />
      ) : screen === "payment" ? (
        <PaymentPage
          detail={selectedDetail}
          onConfirm={() => {
            addEnrollment(
              selectedDetail.activity.id,
              "pago",
              account?.type === "moderator" ? "moderator" : "senior",
              undefined,
              enrollmentPerson(account),
            )
            navigate({ screen: "confirmation", slug: detailSlug })
          }}
        />
      ) : screen === "confirmation" ? (
        <PaymentConfirmationPage
          detail={selectedDetail}
          onHome={() => navigate(HOME)}
          actingFor={seniorShort}
        />
      ) : screen === "about" ? (
        <AboutPage
          onBack={() => navigate(HOME)}
          onContact={() => navigate({ screen: "contact" })}
        />
      ) : screen === "how" ? (
        <HowItWorksPage
          onBack={() => navigate(HOME)}
          onExplore={() => navigate({ screen: "allActivities" })}
        />
      ) : screen === "contact" ? (
        <ContactPage onBack={() => navigate(HOME)} />
      ) : screen === "admin" ? (
        <AdminPage />
      ) : screen === "recover" ? (
        <RecoverPasswordPage
          key={route.screen === "recover" ? route.token : "recover"}
          token={route.screen === "recover" ? route.token : undefined}
          onDone={(mode) => {
            navigate(HOME)
            if (mode) openRegistration(mode)
          }}
        />
      ) : screen === "institutionData" && account?.type === "institution" && account.institutionName ? (
        <InstitutionDataPage
          institutionName={account.institutionName}
          onViewActivity={(slug) =>
            navigate({ screen: "allActivities", highlight: slug })
          }
          onBack={() => navigate({ screen: "institution" })}
        />
      ) : screen === "institution" || screen === "institutionData" ? (
        account?.type === "institution" && account.institutionName ? (
          <InstitutionPage
            institutionName={account.institutionName}
            nexarUser={account.nexarUser}
            onViewActivity={(activity) => {
              syncInstitutionCatalog()
              openDetail(activity)
            }}
            onBack={() => {
              syncInstitutionCatalog()
              navigate(HOME)
            }}
            onLogout={() => {
              setAccount(null)
              setSaved([])
              navigate(HOME)
            }}
            onOpenProfile={() => navigate({ screen: "profile" })}
          />
        ) : (
        // Sin cuenta de institución: aviso para crearla o ingresar.
        <InstitutionPanelPlaceholder
          account={account}
          onBack={() => navigate(HOME)}
          onProfile={() => navigate({ screen: "profile" })}
          onCreateAccount={() => openRegistration()}
        />
        )
      ) : (
        <ProfilePage
          // Se remonta al cambiar de cuenta, para leer los intereses nuevos.
          key={account?.createdAt ?? "sin-cuenta"}
          saved={saved}
          onToggle={toggleSaved}
          onOpen={openDetail}
          onExplore={() => navigate({ screen: "allActivities" })}
          account={account}
          onCreateAccount={() => openRegistration()}
          onLogout={() => {
            if (account) stashPersonSession(account)
            saveInterests([])
            clearSavedBySenior()
            setAccount(null)
            setSaved([])
            navigate({ screen: "home" })
          }}
          onUpdateContact={updateOwnContact}
          onUpdateInstitution={updateOwnInstitution}
          onDeleteAccount={deleteOwnAccount}
          onUpdateAccount={(patch) =>
            setAccount((current) => (current ? { ...current, ...patch } : current))
          }
          onSelectSenior={(id) => selectSenior(id)}
          onAddSenior={() => setSeniorDialog("new")}
          onEditSenior={(person) => setSeniorDialog(person)}
          onRemoveSenior={removeSenior}
          onUpdateSenior={updateSenior}
          onOpenInstitutionPanel={() => navigate({ screen: "institution" })}
        />
      )}
      <Footer />
      {toast && (
        <Toast
          message={toast.message}
          tone={toast.tone}
          actionLabel={toast.actionLabel}
          onAction={toast.onAction}
        />
      )}
      {mapView && (
        <MapModal
          view={mapView}
          onClose={() => setMapView(null)}
          onOpenActivity={(activity) => {
            setMapView(null)
            openDetail(activity)
          }}
        />
      )}
      {showRegistration && (
        <RegistrationModal
          activityName={pendingActivity?.name}
          activityKind={pendingActivityKind(pendingActivity)}
          initialMode={registrationMode}
          onClose={() => {
            setShowRegistration(false)
            setRegistrationMode(undefined)
            setPendingActivity(null)
          }}
          onRegister={completeRegistration}
          onLogin={loginPersonAccount}
          onAdminLogin={() => {
            setAdminSession(true)
            setShowRegistration(false)
            setRegistrationMode(undefined)
            setPendingActivity(null)
            navigate({ screen: "admin" })
          }}
        />
      )}
      {showConsultation && (
        <ConsultationModal
          companion={consultationCompanion ?? undefined}
          onClose={() => setShowConsultation(false)}
          onHome={() => {
            setShowConsultation(false)
            navigate(HOME)
          }}
        />
      )}
      {seniorDialog && (
        <SeniorDialog
          senior={seniorDialog === "new" ? undefined : seniorDialog}
          onClose={() => setSeniorDialog(null)}
          onSave={saveSenior}
        />
      )}
    </div>
  )
}
