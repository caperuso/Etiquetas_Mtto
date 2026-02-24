import React, { useEffect, useMemo, useState } from "react";
import { login, fetchLabels, logout } from "./services/api";

const API = import.meta.env.VITE_API_URL;

function normalizeCeco(s) {
  return String(s || "")
    .replace(/\s+/g, " ")
    .replace(/\(\s*/g, "(")
    .replace(/\s*\)/g, ")")
    .replace(/\s*:\s*/g, ":")
    .trim()
    .toUpperCase();
}

function dash(v) {
  const s = (v ?? "").toString().trim();
  return s ? s : "—";
}

function formatKm(value) {
  if (value === null || value === undefined) return "—";
  const num = Number(String(value).replace(/\./g, "").replace(/[^\d]/g, ""));
  if (Number.isNaN(num)) return String(value);
  return num.toLocaleString("es-CL");
}

function joinMarcaModelo(marca, modelo) {
  const a = (marca ?? "").toString().trim();
  const b = (modelo ?? "").toString().trim();
  return dash([a, b].filter(Boolean).join(" "));
}

export default function App() {
  // ===== auth state =====
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [showPass, setShowPass] = useState(false);

  // ===== app state =====
  const [equipo, setEquipo] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [data, setData] = useState(null);

  // --- Debug: API base (puedes borrarlo después) ---
  useEffect(() => {
    console.log("API =", API);
  }, []);

  // --- Health check al iniciar (para validar conexión a Worker) ---
  useEffect(() => {
    const controller = new AbortController();

    (async () => {
      try {
        const res = await fetch(`${API}/health`, { signal: controller.signal });
        const txt = await res.text();
        console.log("health:", txt);
      } catch (e) {
        // si es abort por recarga, ignoramos
        if (e?.name === "AbortError") return;
        console.error("health error:", e);
      }
    })();

    return () => controller.abort();
  }, []);

  useEffect(() => {
    setAuthReady(!!localStorage.getItem("token"));
  }, []);

  async function onLoginSubmit(e) {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      await login(user, pass);
      setAuthReady(true);
      setPass(""); // opcional: limpiar
    } catch (e2) {
      setErr(e2?.message || "Login falló");
    } finally {
      setLoading(false);
    }
  }

  function onLogout() {
    logout();
    setAuthReady(false);
    setData(null);
    setEquipo("");
    setUser("");
    setPass("");
  }

  async function onBuscar() {
    setErr("");
    setData(null);

    const eq = equipo.trim();
    if (!eq) {
      setErr("Falta número de equipo.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetchLabels(eq);
      setData(res);
    } catch (e) {
      setErr(e?.message || "Error consultando API");
    } finally {
      setLoading(false);
    }
  }

  function printLabel(which) {
    document.body.setAttribute("data-print", which);
    window.print();
    setTimeout(() => document.body.removeAttribute("data-print"), 200);
  }

  const asset = data?.asset || {};
  const mayor = data?.mayor || {};
  const mec = data?.mecanica || {};

  const CECO_OBJETIVO = "CODELCO ANDINA 2022 (6170400008:0001)";
  const logoSrc = useMemo(() => {
    const ceco = normalizeCeco(asset?.ceco);
    return ceco === CECO_OBJETIVO ? "/jm.png" : "/jm1.png";
  }, [asset?.ceco]);

  const canPrint = !!data && !loading && !err;

  const statusText = useMemo(() => {
    if (loading) return "Procesando...";
    if (err) return err;
    if (!data) return "Ingresa un equipo y presiona Buscar.";
    return "OK. Puedes imprimir.";
  }, [loading, err, data]);

  // ============================
  // 1) SI NO ESTÁ LOGUEADO: LOGIN (ÚNICO)
  // ============================
  if (!authReady) {
    return (
      <div className="login-screen">
        <div className="login-card">
          <img
            className="login-logo"
            src="/flixer.png"
            alt="FLIXER"
            onError={(e) => (e.currentTarget.style.display = "none")}
          />

          <div className="login-title">FLIXER</div>
          <div className="login-sub">Ingresa usuario y clave para continuar</div>

          <form onSubmit={onLoginSubmit} className="login-form">
            <div className="field">
              <input
                className="login-input"
                autoComplete="username"
                placeholder="Usuario"
                value={user}
                onChange={(e) => setUser(e.target.value)}
                autoFocus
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

            {err ? <div className="login-error">{err}</div> : null}

            <button
              className="login-btn"
              type="submit"
              disabled={loading || !user || !pass}
            >
              {loading ? "Ingresando..." : "Ingresar"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ============================
  // 2) LOGUEADO: APP NORMAL
  // ============================
  return (
    <div className="wrap">
      <div className="topbar">
        <div>
          <h1>Etiquetas de Mantenimiento</h1>
          <div className="sub">Busca por Numero de Equipo</div>
        </div>
      </div>

      <div className="panel">
        <div className="controls">
          <div className="input">
            <span style={{ color: "var(--muted)", fontWeight: 700 }}>EQ</span>
            <input
              inputMode="numeric"
              placeholder="Ej: 1340"
              value={equipo}
              onChange={(e) => setEquipo(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && onBuscar()}
            />
          </div>

          <button
            className="btn primary"
            type="button"
            onClick={onBuscar}
            disabled={loading}
          >
            🔎 {loading ? "Buscando..." : "Buscar"}
          </button>

          <button
            className="btn secondary"
            type="button"
            disabled={!canPrint}
            onClick={() => printLabel("mayor")}
          >
            🖨️ Imprimir Pauta Mayor
          </button>

          <button
            className="btn secondary"
            type="button"
            disabled={!canPrint}
            onClick={() => printLabel("mec")}
          >
            🖨️ Imprimir Pauta Mecánica
          </button>

          <button className="btn secondary" type="button" onClick={onLogout}>
            Salir
          </button>
        </div>

        <div className="status" id="statusBox">
          <div className="pill" id="statusPill"></div>
          <div id="statusText">{statusText}</div>
        </div>

        <div className="preview-area">
          {/* ===== MAYOR ===== */}
          <div className="label-wrap">
            <div className="label" id="labelMayor" data-label="mayor">
              <div className="label-header">
                <img
                  className="jm-logo"
                  src={logoSrc}
                  alt="Logo"
                  onError={(e) => (e.currentTarget.style.display = "none")}
                />
                <div className="label-title">
                  REGISTRO DE<br />
                  MANTENIMIENTO
                </div>
              </div>

              <div className="label-body">
                <div className="box eq">
                  <div className="k">Equipo</div>
                  <div className="v">{dash(data?.nroEquipo ?? equipo)}</div>
                </div>

                <div className="box right marca">
                  <div className="k">Marca / Modelo</div>
                  <div className="v">{joinMarcaModelo(asset.marca, asset.modelo)}</div>
                </div>

                <div className="box vin">
                  <div className="k">VIN / Chasis</div>
                  <div className="v">{dash(asset.vin)}</div>
                </div>

                <div className="box right ppu">
                  <div className="k">PPU</div>
                  <div className="v">{dash(asset.ppu)}</div>
                </div>

                <div className="box pauta">
                  <div className="k">Pauta</div>
                  <div className="v">{dash(mayor.pauta)}</div>
                </div>

                <div className="box right ot">
                  <div className="k">OT</div>
                  <div className="v">{dash(mayor.ot)}</div>
                </div>

                <div className="box fecha">
                  <div className="k">Fecha pauta</div>
                  <div className="v">{dash(mayor.fechaPauta)}</div>
                </div>

                <div className="box right ciclo">
                  <div className="k">Ciclo (KM)</div>
                  <div className="v">{dash(mayor.cicloKm)}</div>
                </div>

                <div className="box kmpauta">
                  <div className="k">KM pauta</div>
                  <div className="v">{formatKm(mayor.kmPauta)}</div>
                </div>

                <div className="box right kmprox">
                  <div className="k">KM Próxima Pauta</div>
                  <div className="v">{formatKm(mayor.kmProxPauta)}</div>
                </div>

                <div className="box resp">
                  <div className="k">Responsable</div>
                  <div className="v">{dash(mayor.responsable)}</div>
                </div>
              </div>
            </div>
          </div>

          {/* ===== MECÁNICA ===== */}
          <div className="label-wrap">
            <div className="label" id="labelMec" data-label="mec">
              <div className="label-header">
                <img
                  className="jm-logo"
                  src={logoSrc}
                  alt="Logo"
                  onError={(e) => (e.currentTarget.style.display = "none")}
                />
                <div className="label-title">
                  REGISTRO DE<br />
                  MANTENIMIENTO
                </div>
              </div>

              <div className="label-body">
                <div className="box eq">
                  <div className="k">Equipo</div>
                  <div className="v">{dash(data?.nroEquipo ?? equipo)}</div>
                </div>

                <div className="box right marca">
                  <div className="k">Marca / Modelo</div>
                  <div className="v">{joinMarcaModelo(asset.marca, asset.modelo)}</div>
                </div>

                <div className="box vin">
                  <div className="k">VIN / Chasis</div>
                  <div className="v">{dash(asset.vin)}</div>
                </div>

                <div className="box right ppu">
                  <div className="k">PPU</div>
                  <div className="v">{dash(asset.ppu)}</div>
                </div>

                <div className="box pauta">
                  <div className="k">Pauta</div>
                  <div className="v">{dash(mec.pauta)}</div>
                </div>

                <div className="box right ot">
                  <div className="k">OT</div>
                  <div className="v">{dash(mec.ot)}</div>
                </div>

                <div className="box fecha">
                  <div className="k">Fecha pauta</div>
                  <div className="v">{dash(mec.fechaPauta)}</div>
                </div>

                <div className="box right ciclo">
                  <div className="k">Ciclo (DÍAS)</div>
                  <div className="v">{dash(mec.cicloDias)}</div>
                </div>

                <div className="box kmpauta">
                  <div className="k">Km Pauta</div>
                  <div className="v">{formatKm(mec.kmPauta)}</div>
                </div>

                <div className="box right kmprox">
                  <div className="k">Próxima pauta</div>
                  <div className="v">{dash(mec.diaProxPauta)}</div>
                </div>

                <div className="box resp">
                  <div className="k">Responsable</div>
                  <div className="v">{dash(mec.responsable)}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
        {/* preview-area */}
      </div>
      {/* panel */}
    </div>
  );
}