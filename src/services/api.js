// src/services/api.js

const TOKEN_KEY = "token";

// Cambia esto si NO usas el proxy de Vite.
// Si usas Vite proxy, deja "/api".
// Si llamas directo al Worker, pon: "https://tu-worker.tu-dominio.workers.dev"
const API_BASE = "/api";

function getToken() {
  return localStorage.getItem(TOKEN_KEY) || "";
}

function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
}

export function logout() {
  localStorage.removeItem(TOKEN_KEY);
}

function authHeaders(extra = {}) {
  const token = getToken();
  return {
    ...extra,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function readJsonSafe(res) {
  try {
    return await res.json();
  } catch {
    return {};
  }
}

/**
 * POST /login
 * Body: { user, pass }
 * Resp: { ok: true, token }
 */
export async function login(user, pass) {
  const res = await fetch(`${API_BASE}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user, pass }),
  });

  const data = await readJsonSafe(res);

  if (!res.ok || !data?.ok || !data?.token) {
    throw new Error(data?.error || `Login falló (${res.status})`);
  }

  setToken(data.token);
  return data.token;
}

/**
 * GET /label?equipo=...
 */
export async function fetchLabels(equipo) {
  const eq = String(equipo || "").trim();
  if (!eq) throw new Error("Falta número de equipo");

  const url = `${API_BASE}/label?equipo=${encodeURIComponent(eq)}`;

  const res = await fetch(url, {
    method: "GET",
    headers: authHeaders({ Accept: "application/json" }),
  });

  const data = await readJsonSafe(res);

  if (!res.ok) {
    // Si expira token o no existe, el Worker devuelve 401
    if (res.status === 401) {
      throw new Error("Sesión expirada o no autorizado. Inicia sesión nuevamente.");
    }
    throw new Error(data?.error || `Error HTTP ${res.status}`);
  }

  return data;
}