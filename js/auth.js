/**
 * MemberAuth - member signup, login and session helpers
 * Talks to the local Express API (/api) and keeps the session token in localStorage
 */

const MemberAuth = (() => {
  "use strict";

  const API_BASE = window.FITLIFE_API_BASE || "/api";
  const TOKEN_KEY = "fitlife_token";

  function getToken() {
    try {
      return localStorage.getItem(TOKEN_KEY) || "";
    } catch (e) {
      return "";
    }
  }

  function setToken(token) {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch (e) {}
  }

  function clearToken() {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch (e) {}
  }

  async function request(path, options) {
    const settings = options || {};
    const headers = Object.assign({}, settings.headers);
    if (settings.body) {
      headers["Content-Type"] = "application/json";
    }
    const token = getToken();
    if (token) {
      headers.Authorization = "Bearer " + token;
    }

    const response = await fetch(API_BASE + path, Object.assign({}, settings, { headers }));

    let data = null;
    try {
      data = await response.json();
    } catch (e) {}

    if (!response.ok) {
      const error = new Error(
        (data && data.error) || "Something went wrong. Please try again."
      );
      error.status = response.status;
      throw error;
    }
    return data || {};
  }

  async function register(memberData) {
    const result = await request("/auth/register", {
      method: "POST",
      body: JSON.stringify(memberData)
    });
    if (result.token) {
      setToken(result.token);
    }
    return result;
  }

  async function login(email, password) {
    const result = await request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password })
    });
    if (result.token) {
      setToken(result.token);
    }
    return result;
  }

  function logout() {
    clearToken();
    return request("/auth/logout", { method: "POST" }).catch(function () {});
  }

  async function me() {
    if (!getToken()) {
      return null;
    }
    try {
      return await request("/auth/me");
    } catch (e) {
      if (e.status === 401) {
        clearToken();
      }
      return null;
    }
  }

  async function requireSession(redirect) {
    const session = await me();
    if (!session) {
      window.location.href = redirect || "login.html";
      return null;
    }
    return session;
  }

  return {
    getToken,
    register,
    login,
    logout,
    me,
    requireSession
  };
})();
