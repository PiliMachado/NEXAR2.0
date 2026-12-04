import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { activityDetails, type ActivityDetail } from "@/activityDetails"
import { catalogActivities } from "@/catalog"
import ConsultationModal from "@/components/ConsultationModal"
import Footer from "@/components/Footer"
import Header from "@/components/Header"
import MapModal from "@/components/MapModal"
import RegistrationModal from "@/components/RegistrationModal"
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
  loadAccount,
  loadSaved,
  saveAccount,
  saveSaved,
  type StoredAccount,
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
} from "@/types"

type ToastState = {
  message?: string
  actionLabel?: string
  onAction?: () => void
}

const HOME: Route = { screen: "home" }

function isPaidDetail(detail: ActivityDetail) {
  return /^\$\s?[\d.]+/.test(detail.detailCost)
}

/**
 * Valida una ruta: si el slug no existe cae al inicio, y el pago/confirmación
 * sin cuenta vuelven a la ficha de la actividad.
 */
function resolveRoute(route: Route | null, accountActive: boolean): Route {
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

export default function App() {
  const [account, setAccount] = useState<StoredAccount | null>(loadAccount)
  const accountActive = Boolean(account?.active)
  const accountActiveRef = useRef(accountActive)
  accountActiveRef.current = accountActive

  const [route, setRoute] = useState<Route>(() => {
    const resolved = resolveRoute(readCurrentRoute(), accountActive)
    if (typeof window !== "undefined") {
      const hash = routeToHash(resolved)
      if (window.location.hash !== hash) replaceHash(hash)
    }
    return resolved
  })
  const [saved, setSaved] = useState<Activity[]>(loadSaved)
  const [toast, setToast] = useState<ToastState | null>(null)
  const [mapView, setMapView] = useState<MapView | null>(null)
  const [showConsultation, setShowConsultation] = useState(false)
  const [catalogFilters, setCatalogFilters] =
    useState<CatalogFilters>(emptyCatalogFilters)
  const [showRegistration, setShowRegistration] = useState(false)
  const [pendingActivity, setPendingActivity] = useState<Activity | null>(null)
  const toastTimer = useRef<number | null>(null)
  const internalHash = useRef<string | null>(null)

  useEffect(() => saveSaved(saved), [saved])
  useEffect(() => saveAccount(account), [account])

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
    }
  }, [])

  // Atrás / adelante del navegador y links con hash.
  useEffect(() => {
    function onHashChange() {
      const parsed = parseHash(window.location.hash)
      const resolved = resolveRoute(parsed, accountActiveRef.current)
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

  function openDetailByName(name: string) {
    const activity = findActivityByName(name)
    if (activity) openDetail(activity)
  }

  function viewAll(query?: unknown) {
    // HomePage puede llamar onViewAll desde un onClick (recibe el evento):
    // solo tomamos la búsqueda si es texto.
    const text = typeof query === "string" ? query.trim() : ""
    navigate(text ? { screen: "allActivities", query: text } : { screen: "allActivities" })
  }

  /** Sigue con la acción de la actividad: pago si es paga, consulta si no. */
  function continueActivityFlow(detail: ActivityDetail) {
    if (isPaidDetail(detail)) {
      navigate({ screen: "payment", slug: activitySlug(detail.activity) })
      return
    }
    setShowConsultation(true)
  }

  function completeRegistration(data: RegistrationData) {
    setAccount({
      active: true,
      name: data.fullName.trim(),
      email: data.email.trim(),
      phone: data.phone.trim(),
      createdAt: new Date().toISOString(),
    })
    accountActiveRef.current = true
    setShowRegistration(false)

    const activity = pendingActivity
    setPendingActivity(null)
    if (activity) {
      // Retomamos la acción que quedó pendiente al pedir la cuenta.
      const detail = buildDetail(activity)
      const slug = activitySlug(detail.activity)
      const onThisDetail = route.screen === "detail" && route.slug === slug
      if (!isPaidDetail(detail) && !onThisDetail) {
        navigate({ screen: "detail", slug })
      }
      continueActivityFlow(detail)
    } else {
      navigate({ screen: "profile" })
    }
    showToastMessage({ message: "¡Listo, tu cuenta está creada!" })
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
      setShowRegistration(true)
      return
    }
    continueActivityFlow(selectedDetail)
  }

  function openRegistration() {
    setPendingActivity(null)
    setShowRegistration(true)
  }

  const detailSlug = activitySlug(selectedDetail.activity)
  const screen = route.screen

  return (
    <div className="app-shell">
      <Header
        screen={screen}
        onNavigate={navigateScreen}
        accountActive={accountActive}
        onAccount={() => {
          if (accountActive) {
            navigate({ screen: "profile" })
            return
          }
          openRegistration()
        }}
      />
      {screen === "home" ? (
        <HomePage
          onViewAll={viewAll}
          onCategory={showCategory}
          onOpen={openDetailByName}
        />
      ) : screen === "allActivities" ? (
        <AllActivitiesPage
          // Contrato con el agente de búsqueda: AllActivitiesPage va a aceptar
          // initialQuery. Se pasa con spread para que compile antes del merge.
          // La key remonta la página si cambia la búsqueda de la URL.
          key={route.screen === "allActivities" ? (route.query ?? "") : ""}
          {...({
            initialQuery:
              route.screen === "allActivities" ? route.query : undefined,
          } as object)}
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
        />
      ) : screen === "payment" ? (
        <PaymentPage
          detail={selectedDetail}
          onConfirm={() =>
            navigate({ screen: "confirmation", slug: detailSlug })
          }
        />
      ) : screen === "confirmation" ? (
        <PaymentConfirmationPage
          detail={selectedDetail}
          onHome={() => navigate(HOME)}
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
      ) : (
        <ProfilePage
          saved={saved}
          onToggle={toggleSaved}
          onOpen={openDetail}
          onExplore={() => navigate({ screen: "allActivities" })}
          account={account}
          onCreateAccount={openRegistration}
        />
      )}
      <Footer />
      {toast && (
        <Toast
          message={toast.message}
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
          // Contrato con el agente de modales: RegistrationModal va a aceptar
          // activityName. Se pasa con spread para que compile antes del merge.
          {...({ activityName: pendingActivity?.name } as object)}
          onClose={() => {
            setShowRegistration(false)
            setPendingActivity(null)
          }}
          onRegister={completeRegistration}
        />
      )}
      {showConsultation && (
        <ConsultationModal
          onClose={() => setShowConsultation(false)}
          onHome={() => {
            setShowConsultation(false)
            navigate(HOME)
          }}
        />
      )}
    </div>
  )
}
