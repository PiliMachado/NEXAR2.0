import { type InstitutionActivityForm } from "@/lib/institutionActivities"

export const wizardSteps = [
  { key: "what", title: "Qué", heading: "¿Qué actividad es?" },
  { key: "when", title: "Cuándo", heading: "¿Cuándo es?" },
  { key: "where", title: "Dónde", heading: "¿Dónde es?" },
  { key: "cost", title: "Costo y cupos", heading: "¿Cuánto cuesta y cuántos lugares hay?" },
  { key: "photo", title: "Foto y descripción", heading: "Elegí una foto y contá un poco más" },
  { key: "review", title: "Revisar y enviar", heading: "Revisá y enviá a Astur" },
] as const

export type StepErrors = Record<string, string>

export type FormUpdater = (patch: Partial<InstitutionActivityForm>) => void

/** Validación amable por paso. Devuelve un mensaje por campo. */
export function validateStep(step: number, form: InstitutionActivityForm): StepErrors {
  const errors: StepErrors = {}

  if (step === 0) {
    if (form.name.trim().length < 3) {
      errors.name = "Escribí el nombre de la actividad (por ejemplo, «Yoga suave»)."
    }
    if (form.categories.length === 0) {
      errors.categories = "Tocá al menos una categoría."
    }
  }

  if (step === 1) {
    if (!form.kind) {
      errors.kind = "Elegí si es un solo día, un curso o todo el año."
    } else {
      if (form.kind === "single" && !form.date) {
        errors.dates = "Tocá en el calendario el día de la actividad."
      }
      if (form.kind === "course") {
        if (!form.startDate) errors.dates = "Tocá en el calendario el día de inicio."
        else if (!form.endDate) errors.dates = "Ahora tocá el día en que termina el curso."
      }
      if (form.kind !== "single" && form.days.length === 0) {
        errors.days = "Elegí qué días de la semana se hace."
      }
      if (form.kind !== "single" && form.perDaySchedule && form.days.length > 1) {
        const missing = form.days.some((day) => !form.daySlots[String(day)])
        if (missing) errors.time = "Elegí la hora de inicio de cada día."
      } else if (!form.startTime) {
        errors.time = "Elegí a qué hora empieza."
      }
    }
  }

  if (step === 2) {
    if (!form.modality) {
      errors.modality = "Elegí si es presencial o virtual."
    } else if (form.modality === "presencial") {
      if (form.useCustomVenue ? form.customVenue.trim().length < 3 : !form.venue) {
        errors.venue = form.useCustomVenue
          ? "Escribí el nombre o la dirección de la sede."
          : "Elegí la sede o tocá «Otra sede» y escribila."
      }
      if (!form.outside && !form.neighborhood) {
        errors.area = "Elegí el barrio o tocá «Fuera de Montevideo»."
      }
      if (form.outside) {
        if (!form.outsideCity) errors.area = "Elegí la ciudad."
        else if (form.outsideCity === "Otra" && form.otherCity.trim().length < 2) {
          errors.area = "Escribí el nombre de la ciudad."
        }
      }
    } else if (!form.platform) {
      errors.platform = "Elegí por dónde se conectan."
    }
    if (form.modality === "presencial" && (form.venuePhotos ?? []).length === 0) {
      errors.venuePhotos = "Subí al menos una foto del lugar (la entrada o el salón)."
    }
  }

  if (step === 3) {
    if (!form.costType) {
      errors.cost = "Elegí si es gratis, paga o a consultar."
    } else if (form.costType === "paid" && !Number(form.amount)) {
      errors.amount = "Escribí el monto o tocá uno de los sugeridos."
    }
    if (!form.spotsMode) {
      errors.spots = "Elegí cuántos cupos hay o tocá «Sin límite»."
    }
  }

  if (step === 4) {
    if (!form.image) errors.image = "Elegí una foto de la galería o subí una tuya."
  }

  return errors
}
