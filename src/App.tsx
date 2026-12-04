import { useEffect, useRef, useState } from "react"
import { catalogActivities } from "@/catalog"
import { activityDetails, findActivityDetail, type ActivityDetail } from "@/activityDetails"
import ConsultationModal from "@/components/ConsultationModal"
import Footer from "@/components/Footer"
import Header from "@/components/Header"
import MapModal from "@/components/MapModal"
import RegistrationModal from "@/components/RegistrationModal"
import Toast from "@/components/Toast"
import { emptyCatalogFilters, getActivityNeighborhood, isMontevideoActivity, matchesCatalogFilters } from "@/lib/activities"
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
import { type Activity, type CatalogFilters, type MapView, type RegistrationData, type Screen } from "@/types"

export default function App() {
  const [screen, setScreen] = useState<Screen>("home")
  const [selectedCategory, setSelectedCategory] = useState("Actividad física")
  const [selectedDetail, setSelectedDetail] = useState<ActivityDetail>(
    activityDetails[1],
  )
  const [saved, setSaved] = useState<Activity[]>([])
  const [showToast, setShowToast] = useState(false)
  const [mapView, setMapView] = useState<MapView | null>(null)
  const [showConsultation, setShowConsultation] = useState(false)
  const [catalogFilters, setCatalogFilters] =
    useState<CatalogFilters>(emptyCatalogFilters)
  const [accountActive, setAccountActive] = useState(false)
  const [showRegistration, setShowRegistration] = useState(false)
  const [pendingActivity, setPendingActivity] = useState<Activity | null>(null)
  const [accountName, setAccountName] = useState("Marta Fernández")
  const [accountEmail, setAccountEmail] = useState(
    "marta.fernandez@email.com",
  )
  const toastTimer = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
    }
  }, [])

  function navigate(next: Screen) {
    setScreen(next)
    setShowToast(false)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function showCategory(category: string) {
    setSelectedCategory(category)
    navigate("activities")
  }

  function openDetail(activity: Activity) {
    const documentedDetail = findActivityDetail(activity.name)
    const detail: ActivityDetail = documentedDetail ?? {
      activity,
      description:
        "Conocé la propuesta, el lugar y el horario de esta actividad. Podés guardarla en tu perfil o contactar a la institución para recibir más información.",
      detailPlace: activity.place,
      detailSchedule: activity.schedule,
      detailCost: activity.cost === "Consultar $" ? "Consultar" : activity.cost,
      cta: activity.cost.includes("Consultar")
        ? "Consultar precio de la actividad"
        : "Contratar actividad",
    }
    setSelectedDetail(detail)
    navigate("detail")
  }

  function openDetailByName(name: string) {
    const detail = findActivityDetail(name)
    if (detail) {
      setSelectedDetail(detail)
      navigate("detail")
      return
    }

    const activity = catalogActivities.find((item) => item.name === name)
    if (activity) openDetail(activity)
  }

  function completeRegistration(data: RegistrationData) {
    setAccountName(data.fullName)
    setAccountEmail(data.email)
    setAccountActive(true)
    setShowRegistration(false)

    if (pendingActivity) {
      const activity = pendingActivity
      setPendingActivity(null)
      openDetail(activity)
      return
    }
    navigate("profile")
  }

  function toggleSaved(activity: Activity) {
    const isSaved = saved.some((item) => item.id === activity.id)
    if (isSaved) {
      setSaved((current) => current.filter((item) => item.id !== activity.id))
      setShowToast(false)
      return
    }

    setSaved((current) => [activity, ...current])
    setShowToast(true)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setShowToast(false), 3500)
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
    const isPaidActivity = /^\$\s?[\d.]+/.test(selectedDetail.detailCost)
    if (isPaidActivity) {
      navigate("payment")
      return
    }
    setShowConsultation(true)
  }

  return (
    <div className="app-shell">
      <Header
        screen={screen}
        onNavigate={navigate}
        accountActive={accountActive}
        onAccount={() => {
          if (accountActive) {
            navigate("profile")
            return
          }
          setPendingActivity(null)
          setShowRegistration(true)
        }}
      />
      {screen === "home" ? (
        <HomePage
          onViewAll={() => navigate("allActivities")}
          onCategory={showCategory}
          onOpen={openDetailByName}
        />
      ) : screen === "allActivities" ? (
        <AllActivitiesPage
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
          onBack={() => navigate("home")}
          onShowAll={() => navigate("allActivities")}
          selectedCategory={selectedCategory}
          onCategoryChange={showCategory}
          filters={catalogFilters}
          onFiltersChange={setCatalogFilters}
          onShowMap={(activities, neighborhoods) =>
            showActivitiesMap(
              activities,
              selectedCategory,
              neighborhoods,
            )
          }
        />
      ) : screen === "detail" ? (
        <DetailPage
          detail={selectedDetail}
          saved={saved.some((item) => item.id === selectedDetail.activity.id)}
          onBack={() => navigate("allActivities")}
          onHome={() => navigate("home")}
          onShowAll={() => navigate("allActivities")}
          onOpen={openDetail}
          onToggle={toggleSaved}
          filters={catalogFilters}
          onFiltersChange={(filters) => {
            setCatalogFilters(filters)
            navigate("allActivities")
          }}
          onCategoryChange={(category) =>
            category ? showCategory(category) : navigate("allActivities")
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
          onConfirm={() => navigate("confirmation")}
        />
      ) : screen === "confirmation" ? (
        <PaymentConfirmationPage
          detail={selectedDetail}
          onHome={() => navigate("home")}
        />
      ) : screen === "about" ? (
        <AboutPage
          onBack={() => navigate("home")}
          onContact={() => navigate("contact")}
        />
      ) : screen === "how" ? (
        <HowItWorksPage
          onBack={() => navigate("home")}
          onExplore={() => navigate("allActivities")}
        />
      ) : screen === "contact" ? (
        <ContactPage onBack={() => navigate("home")} />
      ) : (
        <ProfilePage
          saved={saved}
          onToggle={toggleSaved}
          onOpen={openDetail}
          onExplore={() => navigate("allActivities")}
          accountName={accountName}
          accountEmail={accountEmail}
        />
      )}
      <Footer />
      {showToast && <Toast onView={() => navigate("profile")} />}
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
            navigate("home")
          }}
        />
      )}
    </div>
  )
}
