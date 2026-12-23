import { checkAdminLogin } from "@/lib/verification"
import { type InputHTMLAttributes, useEffect, useRef, useState } from "react"
import AccountTypePicker from "@/components/account/AccountTypePicker"
import ChipGroup from "@/components/account/ChipGroup"
import ForgotPasswordPanel from "@/components/account/ForgotPasswordPanel"
import InstitutionCredentials from "@/components/account/InstitutionCredentials"
import {
  SeniorLikesFields,
  SeniorPersonFields,
  StepProgress,
  emptySeniorDraft,
  focusFirstSeniorError,
  seniorFromDraft,
  validateSeniorPerson,
  type SeniorDraft,
  type SeniorErrors,
  type SeniorField,
} from "@/components/account/SeniorFields"
import {
  categoryOptions,
  normalizeUruguayPhone,
  relationshipOptions,
  sortByOptions,
} from "@/components/account/accountOptions"
import {
  type AccountType,
  findInstitution,
  firstName,
  normalizeNexarUser,
  institutionConflict,
  registerInstitution,
  type RegisteredInstitution,
  loginPerson,
  type StoredAccount,
} from "@/lib/storage"
import useDialog from "@/lib/useDialog"
import { type RegistrationData } from "@/types"
import "@/styles/accounts.css"

type TextField =
  | "fullName"
  | "phone"
  | "email"
  | "password"
  | "passwordConfirmation"
  | "institutionName"
  | "nexarUser"
  | "loginPassword"
  | "loginEmail"
type ChipField = "interests" | "relationship"
type FieldName = TextField | ChipField
type FieldErrors = Partial<Record<FieldName, string>>
/** Pasos de la institución: elegir, crear, ingresar o confirmación. */
type InstitutionStep = "choose" | "create" | "login" | "done"
/** Persona mayor y moderador: elegir, crear la cuenta o ingresar. */
type PersonalStep = "choose" | "create" | "login"
/** Pasos del moderador: 1 tus datos, 2 la persona, 3 qué le gusta, 4 contraseña, 5 listo. */
type ModeratorStep = 1 | 2 | 3 | 4 | 5
const MODERATOR_STEPS = 4

const moderatorStepFields: Record<1 | 4, FieldName[]> = {
  1: ["fullName", "phone", "email", "relationship"],
  4: ["password", "passwordConfirmation"],
}

/** Qué pasa al terminar si el registro se abrió desde una actividad. */
export type PendingActivityKind = "inscripcion" | "pago" | "consulta"

/** Orden de los campos de cada perfil: el foco va al primer error en este orden. */
const fieldOrder: Record<AccountType, FieldName[]> = {
  senior: ["fullName", "phone", "email", "password", "passwordConfirmation"],
  moderator: [
    "fullName",
    "phone",
    "email",
    "relationship",
    "password",
    "passwordConfirmation",
  ],
  institution: ["fullName", "institutionName", "email", "phone"],
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/

function validate(
  type: AccountType,
  values: Record<TextField, string>,
  chips: Record<ChipField, string[]>,
): FieldErrors {
  const errors: FieldErrors = {}
  const name = values.fullName.trim()
  if (name.length < 2) {
    errors.fullName =
      type === "institution"
        ? "Escribí el nombre y apellido de la persona responsable."
        : "Escribí tu nombre y apellido."
  }
  if (!values.phone.trim()) {
    errors.phone =
      type === "senior"
        ? "Escribí tu número de celular."
        : "Escribí un número de celular de contacto."
  } else if (!normalizeUruguayPhone(values.phone)) {
    errors.phone =
      "Revisá el número: tiene que tener 9 dígitos y empezar con 09, por ejemplo 099 123 456."
  }
  if (!values.email.trim()) {
    errors.email =
      type === "institution"
        ? "Escribí un correo de contacto: ahí te mandamos el usuario y la contraseña."
        : "Escribí el correo electrónico."
  } else if (!emailPattern.test(values.email.trim())) {
    errors.email = "Revisá el correo: tiene que ser como nombre@correo.com."
  }
  if (type !== "institution") {
    if (values.password.length < 6) {
      errors.password = "La contraseña tiene que tener al menos 6 caracteres."
    }
    if (!values.passwordConfirmation) {
      errors.passwordConfirmation = "Repetí la contraseña."
    } else if (values.password !== values.passwordConfirmation) {
      errors.passwordConfirmation = "Las contraseñas no coinciden."
    }
  }
  if (type === "moderator") {
    if (chips.relationship.length === 0) {
      errors.relationship = "Elegí qué relación tenés con la persona mayor."
    }
  }
  if (type === "institution") {
    if (values.institutionName.trim().length < 2) {
      errors.institutionName = "Escribí el nombre de la institución o fundación."
    }
  }
  return errors
}

const titles: Record<AccountType, string> = {
  senior: "Creá tu cuenta para participar",
  moderator: "Creá tu cuenta para acompañar a alguien",
  institution: "Cuenta de institución",
}

const intros: Record<AccountType, string> = {
  senior:
    "Si querés ser parte de esta actividad tenés que registrarte. Para eso te pedimos los siguientes datos:",
  moderator:
    "Vas a usar NEXAR en nombre de una persona mayor (después podés sumar a otras). Son 4 pasos cortos.",
  institution:
    "Te pedimos estos datos. Al enviarlos, te mandamos por mail tu usuario NEXAR y una contraseña provisoria.",
}

/** Abrir el registro directo en "Ingresar" (o en "Olvidé mi contraseña"). */
export type RegistrationInitialMode = {
  type: AccountType
  step: "login" | "forgot"
}

export default function RegistrationModal({
  onClose,
  onRegister,
  onLogin,
  onAdminLogin,
  activityName,
  activityKind,
  initialMode,
}: {
  onClose: () => void
  onRegister: (data: RegistrationData) => void
  /** Persona mayor o moderador que ya tenía cuenta. */
  onLogin?: (account: StoredAccount) => void
  /** Astur ingresa desde "Institución › Ingresar" con su usuario de administración. */
  onAdminLogin?: () => void
  activityName?: string
  /** Acción que se retoma al terminar (para el texto del botón final). */
  activityKind?: PendingActivityKind
  initialMode?: RegistrationInitialMode
}) {
  // En la pantalla de éxito del moderador, cerrar también termina el registro.
  const dialogRef = useDialog<HTMLFormElement>(() => closeOrFinish())
  const [type, setType] = useState<AccountType>(initialMode?.type ?? "senior")
  const [values, setValues] = useState<Record<TextField, string>>({
    fullName: "",
    phone: "",
    email: "",
    password: "",
    passwordConfirmation: "",
    institutionName: "",
    nexarUser: "",
    loginPassword: "",
    loginEmail: "",
  })
  const [personalStep, setPersonalStep] = useState<PersonalStep>(
    initialMode && initialMode.type !== "institution" ? "login" : "choose",
  )
  const [chips, setChips] = useState<Record<ChipField, string[]>>({
    interests: [],
    relationship: [],
  })
  const [modStep, setModStep] = useState<ModeratorStep>(1)
  const [seniorDraft, setSeniorDraft] = useState<SeniorDraft>(emptySeniorDraft)
  const [seniorErrors, setSeniorErrors] = useState<SeniorErrors>({})
  const modStepChanged = useRef(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [institutionStep, setInstitutionStep] =
    useState<InstitutionStep>(initialMode?.type === "institution" ? "login" : "choose")
  const [created, setCreated] = useState<RegisteredInstitution | null>(null)
  const [loginError, setLoginError] = useState("")
  /** "Olvidé mi contraseña": reemplaza el formulario de Ingresar. */
  const [showForgot, setShowForgot] = useState(initialMode?.step === "forgot")
  const stepChanged = useRef(false)

  // Al cambiar de paso, el foco va al primer elemento del paso nuevo.
  useEffect(() => {
    if (!stepChanged.current) return
    stepChanged.current = false
    const target = {
      choose: "institution-step-choose",
      create: "registration-fullName",
      login: "registration-nexarUser",
      done: "registration-title",
    }[institutionStep]
    const element = document.getElementById(target)
    element?.focus()
    element?.scrollIntoView({ block: "center" })
  }, [institutionStep])

  // Moderador: al cambiar de paso, el foco va al título del paso.
  useEffect(() => {
    if (!modStepChanged.current) return
    modStepChanged.current = false
    const element = document.getElementById(
      modStep === 5 ? "registration-title" : "registration-step-heading",
    )
    element?.focus()
    element?.scrollIntoView({ block: "center" })
  }, [modStep])

  function goToModeratorStep(step: ModeratorStep) {
    modStepChanged.current = true
    setErrors({})
    setSeniorErrors({})
    setModStep(step)
  }

  function changeSenior(patch: Partial<SeniorDraft>, fieldName?: SeniorField) {
    setSeniorDraft((current) => ({ ...current, ...patch }))
    if (fieldName && seniorErrors[fieldName]) {
      setSeniorErrors((current) => ({ ...current, [fieldName]: undefined }))
    }
  }

  function focusField(name: FieldName) {
    const element = document.getElementById(`registration-${name}`)
    element?.focus()
    element?.scrollIntoView({ block: "center", behavior: "smooth" })
  }

  function moderatorNext() {
    if (modStep === 1 || modStep === 4) {
      const fields = moderatorStepFields[modStep]
      const all = validate("moderator", values, chips)
      const stepErrors: FieldErrors = {}
      for (const name of fields) if (all[name]) stepErrors[name] = all[name]
      setErrors(stepErrors)
      const first = fields.find((name) => stepErrors[name])
      if (first) {
        focusField(first)
        return
      }
      goToModeratorStep(modStep === 1 ? 2 : 5)
      return
    }
    if (modStep === 2) {
      const nextErrors = validateSeniorPerson(seniorDraft)
      setSeniorErrors(nextErrors)
      if (focusFirstSeniorError(nextErrors, "registration")) return
      goToModeratorStep(3)
      return
    }
    if (modStep === 3) {
      goToModeratorStep(4)
      return
    }
    finishModerator()
  }

  function finishModerator() {
    onRegister({
      type: "moderator",
      fullName: values.fullName.trim(),
      phone: normalizeUruguayPhone(values.phone) ?? values.phone.trim(),
      email: values.email.trim(),
      relationship: chips.relationship[0],
      senior: seniorFromDraft(seniorDraft),
      password: values.password,
    })
  }

  function closeOrFinish() {
    if (type === "moderator" && modStep === 5) {
      finishModerator()
      return
    }
    onClose()
  }

  function goToStep(step: InstitutionStep) {
    stepChanged.current = true
    setErrors({})
    setLoginError("")
    setShowForgot(false)
    setInstitutionStep(step)
  }

  function clearError(name: FieldName) {
    if (errors[name]) {
      setErrors((current) => ({ ...current, [name]: undefined }))
    }
  }

  function update(name: TextField, value: string) {
    setValues((current) => ({ ...current, [name]: value }))
    clearError(name)
    if (name === "nexarUser" || name === "loginPassword") setLoginError("")
  }

  function updateChips(name: ChipField, next: string[]) {
    setChips((current) => ({ ...current, [name]: next }))
    clearError(name)
  }

  function changeType(next: AccountType) {
    if (next === type) return
    setType(next)
    setErrors({})
    setSeniorErrors({})
    setModStep(1)
    setLoginError("")
    setShowForgot(false)
    setPersonalStep("choose")
    if (next === "institution") setInstitutionStep("choose")
  }

  function field(
    name: TextField,
    label: string,
    input: InputHTMLAttributes<HTMLInputElement>,
  ) {
    const error = errors[name]
    const errorId = `registration-${name}-error`
    return (
      <label>
        {label}
        <input
          {...input}
          id={`registration-${name}`}
          name={name}
          value={values[name]}
          onChange={(event) => update(name, event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          required
        />
        {error && (
          <span className="registration-field-error" id={errorId} role="alert">
            {error}
          </span>
        )}
      </label>
    )
  }

  function chipGroup(
    name: ChipField,
    legend: string,
    options: Parameters<typeof ChipGroup>[0]["options"],
    multiple: boolean,
    hint?: string,
  ) {
    return (
      <ChipGroup
        id={`registration-${name}`}
        legend={legend}
        hint={hint}
        options={options}
        selected={chips[name]}
        multiple={multiple}
        onChange={(next) => updateChips(name, next)}
        error={errors[name]}
      />
    )
  }

  const passwordFields = (
    <div>
      {field("password", "Contraseña", {
        type: "password",
        autoComplete: "new-password",
        placeholder: "Mínimo 6 caracteres",
      })}
      {field("passwordConfirmation", "Confirmación de contraseña", {
        type: "password",
        autoComplete: "new-password",
        placeholder: "Repetí tu contraseña",
      })}
    </div>
  )

  const seniorFirst = seniorDraft.name.trim() ? firstName(seniorDraft.name) : ""
  const seniorLabel = seniorFirst || "la persona"

  function submit() {
    const nextErrors = validate(type, values, chips)
    setErrors(nextErrors)
    const firstInvalid = fieldOrder[type].find((name) => nextErrors[name])
    if (firstInvalid) {
      const element = document.getElementById(`registration-${firstInvalid}`)
      element?.focus()
      element?.scrollIntoView({ block: "center", behavior: "smooth" })
      return
    }
    const base = {
      type,
      fullName: values.fullName.trim(),
      phone: normalizeUruguayPhone(values.phone) ?? values.phone.trim(),
      email: values.email.trim(),
    }
    if (type === "senior") {
      onRegister({
        ...base,
        password: values.password,
        interests: sortByOptions(chips.interests, categoryOptions),
      })
      return
    }
    if (type === "moderator") {
      moderatorNext()
      return
    }
    const conflict = institutionConflict(values.institutionName, base.email)
    if (conflict) {
      const field = conflict === "name" ? "institutionName" : "email"
      setErrors({
        [field]:
          conflict === "name"
            ? "Ya hay una institución con ese nombre en NEXAR. Si es la tuya, ingresá con tu usuario."
            : "Ese correo ya lo usa otra cuenta de NEXAR. Escribí otro.",
      })
      document.getElementById(`registration-${field}`)?.focus()
      return
    }
    const institution = registerInstitution({
      institutionName: values.institutionName.trim(),
      responsibleName: base.fullName,
      email: base.email,
      phone: base.phone,
    })
    setCreated(institution)
    goToStep("done")
  }

  function enterInstitution(institution: RegisteredInstitution, isLogin: boolean) {
    onRegister({
      type: "institution",
      fullName: institution.responsibleName,
      phone: institution.phone,
      email: institution.email,
      institutionName: institution.institutionName,
      nexarUser: institution.nexarUser,
      isLogin,
    })
  }

  function submitLogin() {
    // Usuario de Astur: va al panel de verificación (administración).
    if (checkAdminLogin(values.nexarUser, values.loginPassword)) {
      onAdminLogin?.()
      return
    }
    const nextErrors: FieldErrors = {}
    if (!normalizeNexarUser(values.nexarUser)) {
      nextErrors.nexarUser = "Escribí tu usuario, por ejemplo fundacionastur@nexar.com."
    }
    if (!values.loginPassword) {
      nextErrors.loginPassword = "Escribí tu contraseña."
    }
    setErrors(nextErrors)
    const first = (["nexarUser", "loginPassword"] as const).find(
      (name) => nextErrors[name],
    )
    if (first) {
      document.getElementById(`registration-${first}`)?.focus()
      return
    }
    const institution = findInstitution(values.nexarUser, values.loginPassword)
    if (!institution) {
      setLoginError(
        "El usuario o la contraseña no coinciden. Revisalos e intentá de nuevo.",
      )
      document.getElementById("registration-loginPassword")?.focus()
      return
    }
    enterInstitution(institution, true)
  }

  function goToPersonalStep(step: PersonalStep) {
    setErrors({})
    setLoginError("")
    setShowForgot(false)
    setPersonalStep(step)
    window.setTimeout(() => {
      const target =
        step === "login" ? "registration-loginEmail" : step === "create" ? "registration-fullName" : "personal-step-choose"
      document.getElementById(target)?.focus()
    }, 0)
  }

  function submitPersonalLogin() {
    const nextErrors: FieldErrors = {}
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.loginEmail.trim())) {
      nextErrors.loginEmail = "Escribí el correo con el que creaste tu cuenta."
    }
    if (!values.loginPassword) nextErrors.loginPassword = "Escribí tu contraseña."
    setErrors(nextErrors)
    const first = (["loginEmail", "loginPassword"] as const).find((name) => nextErrors[name])
    if (first) {
      document.getElementById(`registration-${first}`)?.focus()
      return
    }
    const account = loginPerson(values.loginEmail, values.loginPassword)
    if (!account || account.type === "institution") {
      setLoginError("El correo o la contraseña no coinciden. Revisalos e intentá de nuevo.")
      document.getElementById("registration-loginPassword")?.focus()
      return
    }
    onLogin?.(account)
  }

  const isInstitution = type === "institution"
  const personalChoosing = !isInstitution && personalStep !== "create"
  const institutionDone = isInstitution && institutionStep === "done"
  const isModerator = type === "moderator"
  const moderatorDone = isModerator && modStep === 5
  const moderatorTitles: Record<1 | 2 | 3 | 4, string> = {
    1: "Tus datos",
    2: "La persona que acompañás",
    3: seniorFirst ? `¿Qué le gusta a ${seniorFirst}?` : "¿Qué le gusta?",
    4: "Elegí una contraseña",
  }
  const finalLabel = !activityName
    ? `Ver actividades para ${seniorLabel}`
    : activityKind === "pago"
      ? `Ir a pagar para ${seniorLabel}`
      : activityKind === "consulta"
        ? `Consultar precio para ${seniorLabel}`
        : `Anotar a ${seniorLabel} en ${activityName}`

  return (
    <div
      className="registration-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="registration-title"
    >
      <form
        ref={dialogRef}
        className="registration-modal account-registration"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          if (showForgot) {
            return
          } else if (!isInstitution && personalStep === "login") {
            submitPersonalLogin()
          } else if (!isInstitution && personalStep === "choose") {
            return
          } else if (isModerator) {
            moderatorNext()
          } else if (!isInstitution) {
            submit()
          } else if (institutionStep === "create") {
            submit()
          } else if (institutionStep === "login") {
            submitLogin()
          } else if (institutionStep === "done" && created) {
            enterInstitution(created, false)
          }
        }}
      >
        <div className="account-registration-body">
          <button
            type="button"
            className="registration-close"
            onClick={closeOrFinish}
            aria-label={moderatorDone ? "Cerrar y empezar a usar NEXAR" : "Cerrar registro"}
          >
            ×
          </button>
          <div className="registration-heading">
            <span>
              <img src="/assets/06909.svg" alt="" />
            </span>
            <div>
              <small>NEXAR COMUNIDAD</small>
              <h2 id="registration-title" tabIndex={-1}>
                {institutionDone
                  ? "¡Listo! Te enviamos un mail"
                  : moderatorDone
                    ? `¡Listo! Ya podés anotar a ${seniorLabel} en actividades`
                    : !isInstitution && personalStep === "login"
                      ? "Ingresá a tu cuenta"
                      : titles[type]}
              </h2>
            </div>
          </div>
          {activityName && isModerator && !moderatorDone && !personalChoosing && (
            <p className="registration-intro registration-activity">
              Te estás registrando para anotar a{" "}
              <strong>{seniorFirst || "la persona que acompañás"}</strong> en:{" "}
              <strong>{activityName}</strong>
            </p>
          )}
          {activityName && type !== "moderator" && (
            <p className="registration-intro registration-activity">
              Te estás registrando para: <strong>{activityName}</strong>
            </p>
          )}

          {!institutionDone && !(isModerator && modStep > 1) && (
            <AccountTypePicker
              value={type}
              onChange={changeType}
              institutionDisabled={Boolean(activityName)}
            />
          )}


          {!isInstitution && !personalChoosing && !(isModerator && modStep > 1) && (
            <p className="registration-intro">
              {type === "senior" && !activityName
                ? "Creá tu cuenta para guardar actividades y anotarte. Te pedimos estos datos:"
                : intros[type]}
            </p>
          )}

          {type === "senior" && !personalChoosing && (
            <div className="registration-fields">
              {field("fullName", "Nombre y apellido", {
                autoComplete: "name",
                placeholder: "Escribí tu nombre completo",
              })}
              {field("phone", "Número de celular", {
                type: "tel",
                inputMode: "tel",
                autoComplete: "tel",
                placeholder: "Ej.: 099 123 456",
              })}
              {field("email", "Correo electrónico", {
                type: "email",
                autoComplete: "email",
                placeholder: "nombre@correo.com",
              })}
              {passwordFields}
              {chipGroup(
                "interests",
                "Tus intereses (opcional)",
                categoryOptions,
                true,
                "Tocá los temas que te gustan. Podés cambiarlos después en tu perfil.",
              )}
            </div>
          )}

          {isModerator && !personalChoosing && !moderatorDone && (
            <>
              <StepProgress
                step={modStep}
                total={MODERATOR_STEPS}
                title={moderatorTitles[modStep as 1 | 2 | 3 | 4]}
              />
              <h3
                className="account-step-heading"
                id="registration-step-heading"
                tabIndex={-1}
              >
                {moderatorTitles[modStep as 1 | 2 | 3 | 4]}
              </h3>
            </>
          )}

          {isModerator && !personalChoosing && modStep === 1 && (
            <div className="registration-fields">
              {field("fullName", "Tu nombre y apellido", {
                autoComplete: "name",
                placeholder: "Escribí tu nombre completo",
              })}
              <div>
                {field("phone", "Tu celular", {
                  type: "tel",
                  inputMode: "tel",
                  autoComplete: "tel",
                  placeholder: "Ej.: 099 123 456",
                })}
                {field("email", "Tu correo electrónico", {
                  type: "email",
                  autoComplete: "email",
                  placeholder: "nombre@correo.com",
                })}
              </div>
              {chipGroup(
                "relationship",
                "¿Qué relación tenés con la persona que acompañás?",
                relationshipOptions,
                false,
              )}
            </div>
          )}

          {isModerator && !personalChoosing && modStep === 2 && (
            <SeniorPersonFields
              idPrefix="registration"
              draft={seniorDraft}
              onChange={changeSenior}
              errors={seniorErrors}
            />
          )}

          {isModerator && !personalChoosing && modStep === 3 && (
            <SeniorLikesFields
              idPrefix="registration"
              draft={seniorDraft}
              onChange={changeSenior}
            />
          )}

          {isModerator && !personalChoosing && modStep === 4 && (
            <div className="registration-fields">
              <p className="account-notice account-notice-plain">
                Con tu correo y esta contraseña vas a poder entrar a tu cuenta.
              </p>
              {passwordFields}
            </div>
          )}

          {moderatorDone && (
            <div className="account-mod-success">
              <span className="account-mod-success-icon" aria-hidden="true">
                ✓
              </span>
              <p>
                Tu cuenta está creada. Arriba de cada pantalla vas a ver{" "}
                <strong>“Acompañando a {seniorLabel}”</strong>: todo lo que
                anotes queda a su nombre.
              </p>
              <ul>
                <li>En el inicio te mostramos actividades recomendadas para {seniorLabel}.</li>
                <li>
                  {seniorDraft.contact === "direct"
                    ? `Las instituciones van a llamar a ${seniorLabel} directamente.`
                    : "Las instituciones te van a contactar a vos."}
                </li>
                <li>Si acompañás a más personas, las podés agregar desde tu perfil.</li>
              </ul>
            </div>
          )}

          {!isInstitution && personalStep === "choose" && (
            <div className="account-type-picker">
              <p className="account-type-question" id="personal-step-choose" tabIndex={-1}>
                ¿Ya tenés cuenta?
              </p>
              <div className="account-type-options account-access-options">
                <button
                  type="button"
                  className="account-type-option"
                  onClick={() => goToPersonalStep("login")}
                >
                  <span className="account-type-text">
                    <strong>Ingresar</strong>
                    <span>Ya tengo cuenta: entro con mi correo y contraseña.</span>
                  </span>
                </button>
                <button
                  type="button"
                  className="account-type-option"
                  onClick={() => goToPersonalStep("create")}
                >
                  <span className="account-type-text">
                    <strong>{isModerator ? "Crear cuenta de moderador" : "Crear mi cuenta"}</strong>
                    <span>
                      {isModerator
                        ? "Para anotar a la persona que acompañás."
                        : "Es gratis y lleva un minuto."}
                    </span>
                  </span>
                </button>
              </div>
            </div>
          )}

          {!isInstitution && personalStep === "login" && showForgot && (
            <ForgotPasswordPanel
              kind="person"
              initialValue={values.loginEmail}
              onBack={() => goToPersonalStep("login")}
            />
          )}

          {!isInstitution && personalStep === "login" && !showForgot && (
            <div className="registration-fields">
              <button
                type="button"
                className="account-step-back"
                onClick={() => goToPersonalStep("choose")}
              >
                ← Volver
              </button>
              {field("loginEmail", "Correo electrónico", {
                type: "email",
                autoComplete: "email",
                placeholder: "nombre@correo.com",
              })}
              {field("loginPassword", "Contraseña", {
                type: "password",
                autoComplete: "current-password",
              })}
              {loginError && (
                <p className="registration-error" role="alert">
                  {loginError}
                </p>
              )}
              <button
                type="button"
                className="account-link-button account-forgot-link"
                onClick={() => {
                  setLoginError("")
                  setErrors({})
                  setShowForgot(true)
                  window.setTimeout(() => document.getElementById("forgot-identifier")?.focus(), 0)
                }}
              >
                Olvidé mi contraseña
              </button>
            </div>
          )}

          {isInstitution && institutionStep === "choose" && (
            <div className="account-type-picker">
              <p
                className="account-type-question"
                id="institution-step-choose"
                tabIndex={-1}
              >
                ¿Ya tenés cuenta?
              </p>
              <div className="account-type-options account-access-options">
                <button
                  type="button"
                  className="account-type-option"
                  onClick={() => goToStep("login")}
                >
                  <span className="account-type-text">
                    <strong>Ingresar</strong>
                    <span>Ya tengo usuario @nexar.com y contraseña.</span>
                  </span>
                </button>
                <button
                  type="button"
                  className="account-type-option"
                  onClick={() => goToStep("create")}
                >
                  <span className="account-type-text">
                    <strong>Crear cuenta de institución</strong>
                    <span>Te mandamos usuario y contraseña por mail.</span>
                  </span>
                </button>
              </div>
            </div>
          )}

          {isInstitution && institutionStep === "create" && (
            <>
              <button
                type="button"
                className="account-step-back"
                onClick={() => goToStep("choose")}
              >
                ← Volver
              </button>
              <p className="registration-intro">{intros.institution}</p>
              <div className="registration-fields">
                {field("fullName", "Nombre de la persona responsable", {
                  autoComplete: "name",
                  placeholder: "Nombre y apellido",
                })}
                {field("institutionName", "Nombre de la institución o fundación", {
                  autoComplete: "organization",
                  placeholder: "Ej.: Fundación Astur",
                })}
                <div>
                  {field("email", "Email de contacto", {
                    type: "email",
                    autoComplete: "email",
                    placeholder: "nombre@correo.com",
                  })}
                  {field("phone", "Celular de contacto", {
                    type: "tel",
                    inputMode: "tel",
                    autoComplete: "tel",
                    placeholder: "Ej.: 099 123 456",
                  })}
                </div>
              </div>
            </>
          )}

          {isInstitution && institutionStep === "login" && showForgot && (
            <ForgotPasswordPanel
              kind="institution"
              initialValue={values.nexarUser}
              onBack={() => {
                setShowForgot(false)
                window.setTimeout(() => document.getElementById("registration-nexarUser")?.focus(), 0)
              }}
            />
          )}

          {isInstitution && institutionStep === "login" && !showForgot && (
            <>
              <button
                type="button"
                className="account-step-back"
                onClick={() => goToStep("choose")}
              >
                ← Volver
              </button>
              <p className="registration-intro">
                Ingresá con el usuario NEXAR y la contraseña que te mandamos por
                mail.
              </p>
              <div className="registration-fields">
                {field("nexarUser", "Usuario", {
                  type: "text",
                  autoComplete: "username",
                  autoCapitalize: "none",
                  spellCheck: false,
                  placeholder: "Ej.: fundacionastur@nexar.com",
                })}
                {field("loginPassword", "Contraseña", {
                  type: "password",
                  autoComplete: "current-password",
                  placeholder: "Tu contraseña",
                })}
              </div>
              {loginError && (
                <p className="account-login-error" role="alert">
                  {loginError}
                </p>
              )}
              <button
                type="button"
                className="account-link-button account-forgot-link"
                onClick={() => {
                  setLoginError("")
                  setErrors({})
                  setShowForgot(true)
                  window.setTimeout(() => document.getElementById("forgot-identifier")?.focus(), 0)
                }}
              >
                Olvidé mi contraseña
              </button>
            </>
          )}

          {institutionDone && created && (
            <InstitutionCredentials institution={created} />
          )}
        </div>
        <div className="account-registration-footer">
          {isModerator && !personalChoosing && (
            <div className="account-step-nav">
              {modStep > 1 && modStep < 5 && (
                <button
                  type="button"
                  className="account-step-secondary"
                  onClick={() => goToModeratorStep((modStep - 1) as ModeratorStep)}
                >
                  <span aria-hidden="true">←</span> Atrás
                </button>
              )}
              <button type="submit" className="registration-submit">
                {modStep === 5 ? (
                  finalLabel
                ) : modStep === 4 ? (
                  "Crear cuenta"
                ) : (
                  <>
                    Siguiente <span aria-hidden="true">→</span>
                  </>
                )}
              </button>
            </div>
          )}
          {!(isModerator && !personalChoosing) &&
            !showForgot &&
            !(isInstitution && institutionStep === "choose") &&
            !(!isInstitution && personalStep === "choose") && (
            <button type="submit" className="registration-submit">
              {!isInstitution && personalStep === "login"
                ? "Ingresar"
                : !isInstitution
                ? "Confirmar y crear cuenta"
                : institutionStep === "create"
                  ? "Crear cuenta de institución"
                  : institutionStep === "login"
                    ? "Ingresar"
                    : "Ingresar al panel"}
            </button>
          )}
          <small className="registration-note">
            Este registro es simbólico para recorrer el prototipo.
          </small>
        </div>
      </form>
    </div>
  )
}
