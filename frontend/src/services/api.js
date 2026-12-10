const API_BASE_URL = import.meta.env.VITE_API_URL || "/api";

async function request(path, options = {}) {
  const token = typeof window !== "undefined"
    ? window.localStorage.getItem("smartcampus360.token") || window.sessionStorage.getItem("smartcampus360.token")
    : null;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (response.status === 401 && path !== "/auth/login" && typeof window !== "undefined") {
    window.dispatchEvent(new Event("smartcampus360:session-expired"));
  }

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || `API request failed (${response.status})`);
  }
  return response.json();
}

export const getHealth = () => request("/health");
export const signIn = (email, password) => request("/auth/login", {
  method: "POST",
  body: JSON.stringify({ email, password }),
});
export const signUp = (collegeName, email, password) => request("/auth/signup", {
  method: "POST",
  body: JSON.stringify({ collegeName, email, password }),
});
export const getDashboard = () => request("/dashboard");
export const searchCampus = (query) => request(`/search?q=${encodeURIComponent(query)}`);
export const listRecords = (collection) => request(`/${encodeURIComponent(collection)}`);
export const createRecord = (collection, record) => request(`/${encodeURIComponent(collection)}`, {
  method: "POST",
  body: JSON.stringify(record),
});
export const updateRecord = (collection, id, changes) => request(`/${encodeURIComponent(collection)}/${encodeURIComponent(id)}`, {
  method: "PATCH",
  body: JSON.stringify(changes),
});
export const deleteRecord = (collection, id) => request(`/${encodeURIComponent(collection)}/${encodeURIComponent(id)}`, {
  method: "DELETE",
});
