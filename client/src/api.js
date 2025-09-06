const BASE = "http://localhost:4000";
export async function api(path, opts={}) {
  const res = await fetch(BASE+path, { headers: { "Content-Type":"application/json" }, ...opts });
  if (!res.ok) throw new Error(await res.text());
  return res.status === 204 ? null : res.json();
}
export const Projects = {
  list: () => api("/projects"),
  create: (data) => api("/projects", { method:"POST", body: JSON.stringify(data) })
};
export const Labels = {
  list: () => api("/labels"),
  create: (data) => api("/labels", { method:"POST", body: JSON.stringify(data) })
};
export const Tasks = {
  list: (params={}) => {
    const q = new URLSearchParams(params).toString();
    return api("/tasks"+(q ? `?${q}` : ""));
  },
  create: (data) => api("/tasks", { method:"POST", body: JSON.stringify(data)}),
  update: (id, data) => api(`/tasks/${id}`, { method:"PATCH", body: JSON.stringify(data)}),
  remove: (id) => api(`/tasks/${id}`, { method:"DELETE" }),
  move: (id, status) => api(`/tasks/${id}/move`, { method:"POST", body: JSON.stringify({ status })})
};
