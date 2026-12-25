/** Calls the API and turns every failure into an Error with a readable message. */
async function request(path, { body, ...options } = {}) {
  let response;
  try {
    response = await fetch(`/api/incidents${path}`, {
      ...options,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new Error('Could not reach the server. Check your connection and try again.');
  }

  if (response.status === 204) return null;

  // A proxy error page is not JSON, so parsing may fail.
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    const error = new Error(data?.error?.message ?? 'The server is not responding. Try again shortly.');
    error.details = data?.error?.details ?? {};
    throw error;
  }
  return data;
}

export const listIncidents = (params, signal) => request(`?${new URLSearchParams(params)}`, { signal });
export const getStats = (signal) => request('/stats', { signal });
export const getIncident = (id, signal) => request(`/${id}`, { signal });
export const createIncident = (body) => request('', { method: 'POST', body });
export const changeStatus = (id, body) => request(`/${id}/status`, { method: 'PATCH', body });
export const addNote = (id, body) => request(`/${id}/notes`, { method: 'POST', body });
export const deleteIncident = (id) => request(`/${id}`, { method: 'DELETE' });
