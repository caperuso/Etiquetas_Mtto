import React, { useState } from "react";

export default function Login({ onSubmit, loading, error }) {
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [showPass, setShowPass] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    await onSubmit(user, pass);
  }

  return (
    <div className="login-screen">
      <div className="login-card">
        {/* Logo (pon tu archivo en /public, ej: public/flixer.png) */}
        <img
          className="login-logo"
          src="/flixer.png"
          alt="FLIXER"
          onError={(e) => (e.currentTarget.style.display = "none")}
        />

        <div className="login-title">FLIXER</div>
        <div className="login-sub">Ingresa usuario y clave para continuar</div>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="field">
            <input
              className="login-input"
              autoComplete="username"
              placeholder="Usuario"
              value={user}
              onChange={(e) => setUser(e.target.value)}
            />
          </div>

          <div className="field pass-field">
            <input
              className="login-input"
              type={showPass ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Contraseña"
              value={pass}
              onChange={(e) => setPass(e.target.value)}
            />

            <button
              type="button"
              className="eye-btn"
              aria-label={showPass ? "Ocultar contraseña" : "Mostrar contraseña"}
              onClick={() => setShowPass((v) => !v)}
              title={showPass ? "Ocultar" : "Mostrar"}
            >
              {showPass ? "🙈" : "👁️"}
            </button>
          </div>

          {error ? <div className="login-error">{error}</div> : null}

          <button className="login-btn" type="submit" disabled={loading}>
            {loading ? "Ingresando..." : "Ingresar"}
          </button>
        </form>
      </div>
    </div>
  );
}