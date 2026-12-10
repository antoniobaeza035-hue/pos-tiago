"use strict";

let posStaffSession = null;
let posStaffLocalProof = null;

function usePosStaffSession() {
  return supabaseRemoteEnabled();
}

async function posStaffRequest(endpoint, args) {
  let response;
  try {
    response = await fetch(`${supabaseRemote.url}/rest/v1/rpc/${endpoint}`, {
      method: "POST",
      headers: supabaseHeaders(),
      body: JSON.stringify(args),
      cache: "no-store",
      signal: AbortSignal.timeout(9000),
    });
  } catch {
    throw Object.assign(new Error("No hay conexión con el servicio de acceso del POS."), { offline: true });
  }
  if (!response.ok) {
    throw Object.assign(new Error("El servicio de acceso del POS no está disponible."), { offline: response.status >= 500 });
  }
  return response.status === 204 ? null : response.json();
}

function posStaffProofKey(userId) {
  return `pos-staff-offline:${supabaseRemote.url}:${userId}`;
}

async function posPasswordProof(password, salt) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: Uint8Array.from(salt), iterations: 600000, hash: "SHA-256" }, key, 256);
  return Array.from(new Uint8Array(bits)).join(",");
}

async function posSaveOfflineProof(userId, password) {
  try {
    const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)));
    const proof = { userId, salt, value: await posPasswordProof(password, salt) };
    localStorage.setItem(posStaffProofKey(userId), JSON.stringify(proof));
    return proof;
  } catch {
    return null;
  }
}

async function posStaffSignIn(username, password) {
  const name = String(username || "").trim();
  const secret = String(password || "").trim();
  if (!name || !secret) throw new Error("Captura el usuario y su contraseña.");

  try {
    const session = await posStaffRequest("pos_staff_login", { p_username: name, p_password: secret });
    if (session?.limited) throw new Error("Espera un minuto antes de intentar nuevamente.");
    if (!session?.id || !session?.token) throw new Error("Usuario o contraseña incorrectos.");
    posStaffSession = session;
    posStaffLocalProof = await posSaveOfflineProof(session.id, secret);
    return session.id;
  } catch (error) {
    if (!error.offline) throw error;
    const user = state.users.find((entry) => String(entry.name || "").trim().toLowerCase() === name.toLowerCase());
    let proof = null;
    if (user) {
      try { proof = JSON.parse(localStorage.getItem(posStaffProofKey(user.id))); } catch { /* Cache unavailable. */ }
    }
    if (user && !proof && user.password === secret) {
      // An existing offline journal can still be used during its first cutover.
      proof = await posSaveOfflineProof(user.id, secret);
    }
    if (!user || proof?.userId !== user.id || (await posPasswordProof(secret, proof.salt)) !== proof.value) {
      throw new Error("Para entrar sin conexión, usa una cuenta que ya inició sesión en esta caja.");
    }
    posStaffSession = null;
    posStaffLocalProof = proof;
    return user.id;
  }
}

function posStaffToken(userId = activeUser()?.id) {
  return posStaffSession?.id === userId && Date.parse(posStaffSession.expiresAt) > Date.now()
    ? posStaffSession.token : "";
}

function posStaffSignOut() {
  const token = posStaffSession?.token;
  posStaffSession = null;
  posStaffLocalProof = null;
  if (token) posStaffRequest("pos_staff_logout", { p_token: token }).catch(() => {});
}

function posForgetOfflineProof(userId) {
  try { localStorage.removeItem(posStaffProofKey(userId)); } catch { /* Cache unavailable. */ }
}

async function posVerifyStaffPassword(password, manager = false) {
  const secret = String(password || "").trim();
  const user = activeUser();
  const token = posStaffToken(user?.id);
  if (!user || !secret || secret.length > 512) return false;
  if (token) {
    try {
      return await posStaffRequest("pos_staff_verify", { p_token: token, p_password: secret, p_manager: manager }) === true;
    } catch (error) {
      if (!error.offline) throw error;
    }
  }
  if ((!manager || user.role === "manager") && posStaffLocalProof?.userId === user.id) {
    return (await posPasswordProof(secret, posStaffLocalProof.salt)) === posStaffLocalProof.value;
  }
  return false;
}

async function posManageStaff(action, user, password = "", previous = "") {
  const response = await posStaffRequest("pos_staff_manage", {
    p_token: posStaffToken() || null,
    p_action: action,
    p_user: { id: user.id, name: user.name, role: user.role, createdAt: user.createdAt },
    p_password: password || null,
    p_previous_password: previous || null,
  });
  if (!Array.isArray(response?.users)) throw new Error(response?.error || "No se pudo guardar el usuario.");
  // Profile changes are acknowledged by the account endpoint. Let the sync
  // engine adopt the server snapshot without enqueuing a second operation.
  posLiveStateRefresh = true;
  return response.users;
}
