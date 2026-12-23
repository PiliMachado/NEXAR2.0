import { createRoot } from "react-dom/client"
import useDialog from "@/lib/useDialog"

type ConfirmOptions = {
  label?: string
  title: string
  text?: string
  confirm: string
  cancel?: string
  /** true: la acción borra algo (botón en rojo). */
  danger?: boolean
}

function ConfirmDialog({
  options,
  onAnswer,
}: {
  options: ConfirmOptions
  onAnswer: (value: boolean) => void
}) {
  const dialogRef = useDialog<HTMLDivElement>(() => onAnswer(false))
  return (
    <div
      className="registration-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onAnswer(false)
      }}
    >
      <div
        ref={dialogRef}
        className="registration-modal account-registration account-delete-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby={options.text ? "confirm-dialog-text" : undefined}
      >
        <div className="account-registration-body">
          <div className="account-delete-heading">
            {options.label && <small>{options.label}</small>}
            <h2 id="confirm-dialog-title">{options.title}</h2>
          </div>
          {options.text && (
            <div id="confirm-dialog-text" className="account-delete-text">
              <p>{options.text}</p>
            </div>
          )}
        </div>
        <div className="account-registration-footer">
          <div className="account-step-nav">
            <button
              type="button"
              className="account-step-secondary"
              data-autofocus
              onClick={() => onAnswer(false)}
            >
              {options.cancel ?? "Cancelar"}
            </button>
            <button
              type="button"
              className={
                options.danger ? "registration-submit account-delete-submit" : "registration-submit"
              }
              onClick={() => onAnswer(true)}
            >
              {options.confirm}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/** Pregunta con un diálogo del sitio (en vez del cartel del navegador). */
export function askConfirm(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    const host = document.createElement("div")
    document.body.appendChild(host)
    const root = createRoot(host)
    const answer = (value: boolean) => {
      root.unmount()
      host.remove()
      resolve(value)
    }
    root.render(<ConfirmDialog options={options} onAnswer={answer} />)
  })
}
