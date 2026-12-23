/** Elegir una contraseña nueva desde el link del mail o WhatsApp (lo completa el equipo de cuentas). */
export default function RecoverPasswordPage({ token }: { token?: string; onDone?: () => void }) {
  return (
    <main className="public-page">
      <h1>Recuperar contraseña</h1>
      <p>{token}</p>
    </main>
  )
}
