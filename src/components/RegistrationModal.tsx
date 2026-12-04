import { type InputHTMLAttributes, useEffect, useRef, useState } from "react"
import AccountTypePicker from "@/components/account/AccountTypePicker"
import ChipGroup from "@/components/account/ChipGroup"
import InstitutionCredentials from "@/components/account/InstitutionCredentials"
import {
  categoryOptions,
  dayOptions,
  normalizeUruguayPhone,
  relationshipOptions,
  sortByOptions,
  timeOptions,
} from "@/components/account/accountOptions"
import {
  type AccountType,
  findInstitution,
  normalizeNexarUser,
  registerInstitution,
  type RegisteredInstitution,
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
  | "seniorName"
  | "institutionName"
  | "nexarUser"
  | "loginPassword"
type ChipField =
  | "interests"
  | "relationship"
  | "preferredCategories"
  | "preferredDays"
  | "preferredTimes"
type FieldName = TextField | ChipField
type FieldErrors = Partial<Record<FieldName, string>>
/** Pasos de la institución: elegir, crear, ingresar o confirmación. */
type InstitutionStep = "choose" | "create" | "login" | "done"

/** Orden de los campos de cada perfil: el foco va al primer error en este orden. */
const fieldOrder: Record<AccountType, FieldName[]> = {
  senior: ["fullName", "phone", "email", "password", "passwordConfirmation"],
  moderator: [
    "fullName",
    "phone",
    "email",
    "relationship",
    "seniorName",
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
    if (values.seniorName.trim().length < 2) {
      errors.seniorName = "Escribí el nombre de la persona que acompañás."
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
  moderator: "Creá tu cuenta para participar",
  institution: "Cuenta de institución",
}

const intros: Record<AccountType, string> = {
  senior:
    "Si querés ser parte de esta actividad tenés que registrarte. Para eso te pedimos los siguientes datos:",
  moderator:
    "Vas a usar NEXAR en nombre de una persona mayor. Te pedimos tus datos de contacto y algunos datos de la persona que acompañás:",
  institution:
    "Te pedimos estos datos. Al enviarlos, te mandamos por mail tu usuario NEXAR y una contraseña provisoria.",
}

export default function RegistrationModal({
  onClose,
  onRegister,
  activityName,
}: {
  onClose: () => void
  onRegister: (data: RegistrationData) => void
  activityName?: string
}) {
  const dialogRef = useDialog<HTMLFormElement>(onClose)
  const [type, setType] = useState<AccountType>("senior")
  const [values, setValues] = useState<Record<TextField, string>>({
    fullName: "",
    phone: "",
    email: "",
    password: "",
    passwordConfirmation: "",
    seniorName: "",
    institutionName: "",
    nexarUser: "",
    loginPassword: "",
  })
  const [chips, setChips] = useState<Record<ChipField, string[]>>({
    interests: [],
    relationship: [],
    preferredCategories: [],
    preferredDays: [],
    preferredTimes: [],
  })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [institutionStep, setInstitutionStep] =
    useState<InstitutionStep>("choose")
  const [created, setCreated] = useState<RegisteredInstitution | null>(null)
  const [loginError, setLoginError] = useState("")
  const [showForgot, setShowForgot] = useState(false)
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
    setLoginError("")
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

  const seniorName = values.seniorName.trim()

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
        interests: sortByOptions(chips.interests, categoryOptions),
      })
      return
    }
    if (type === "moderator") {
      onRegister({
        ...base,
        relationship: chips.relationship[0],
        seniorName,
        preferredCategories: sortByOptions(
          chips.preferredCategories,
          categoryOptions,
        ),
        preferredDays: sortByOptions(
          chips.preferredDays,
          dayOptions.map((day) => day.value),
        ),
        preferredTimes: sortByOptions(chips.preferredTimes, timeOptions),
      })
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

  const isInstitution = type === "institution"
  const institutionDone = isInstitution && institutionStep === "done"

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
          if (!isInstitution) {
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
            onClick={onClose}
            aria-label="Cerrar registro"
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
                {institutionDone ? "¡Listo! Te enviamos un mail" : titles[type]}
              </h2>
            </div>
          </div>
          {activityName && type === "moderator" && (
            <p className="registration-intro registration-activity">
              Te estás registrando para anotar a{" "}
              <strong>{seniorName || "la persona que acompañás"}</strong> en:{" "}
              <strong>{activityName}</strong>
            </p>
          )}
          {activityName && type !== "moderator" && (
            <p className="registration-intro registration-activity">
              Te estás registrando para: <strong>{activityName}</strong>
            </p>
          )}

          {!institutionDone && (
            <AccountTypePicker
              value={type}
              onChange={changeType}
              institutionDisabled={Boolean(activityName)}
            />
          )}

          {!activityName && !isInstitution && (
            <button
              type="button"
              className="account-link-button"
              onClick={() => {
                changeType("institution")
                goToStep("login")
              }}
            >
              ¿Sos una institución y ya tenés cuenta? Ingresá acá
            </button>
          )}

          {!isInstitution && (
            <p className="registration-intro">
              {type === "senior" && !activityName
                ? "Creá tu cuenta para guardar actividades y anotarte. Te pedimos estos datos:"
                : intros[type]}
            </p>
          )}

          {type === "senior" && (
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

          {type === "moderator" && (
            <div className="registration-fields">
              <h3 className="account-form-section">Tus datos</h3>
              {field("fullName", "Tu nombre y apellido", {
                autoComplete: "name",
                placeholder: "Escribí tu nombre completo",
              })}
              <div>
                {field("phone", "Tu celular de contacto", {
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
              <h3 className="account-form-section">
                La persona que acompañás
              </h3>
              {chipGroup(
                "relationship",
                "¿Qué relación tenés con ella?",
                relationshipOptions,
                false,
              )}
              {field("seniorName", "Nombre de la persona mayor", {
                autoComplete: "off",
                placeholder: "Ej.: María Rodríguez",
              })}
              {chipGroup(
                "preferredCategories",
                "Actividades que prefiere (opcional)",
                categoryOptions,
                true,
                "Podés elegir varias.",
              )}
              {chipGroup(
                "preferredDays",
                "Días que le quedan bien (opcional)",
                dayOptions,
                true,
              )}
              {chipGroup(
                "preferredTimes",
                "Momento del día (opcional)",
                timeOptions,
                true,
              )}
              <h3 className="account-form-section">Contraseña</h3>
              {passwordFields}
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

          {isInstitution && institutionStep === "login" && (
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
                className="account-link-button"
                aria-expanded={showForgot}
                onClick={() => setShowForgot((current) => !current)}
              >
                Olvidé mi contraseña
              </button>
              {showForgot && (
                <p className="account-notice" role="status">
                  Esto es un prototipo: en la versión final te mandaríamos un
                  mail para crear una contraseña nueva. Si recién creaste la
                  cuenta, usá la contraseña provisoria que te mostramos.
                </p>
              )}
            </>
          )}

          {institutionDone && created && (
            <InstitutionCredentials institution={created} />
          )}
        </div>
        <div className="account-registration-footer">
          {!(isInstitution && institutionStep === "choose") && (
            <button type="submit" className="registration-submit">
              {!isInstitution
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
