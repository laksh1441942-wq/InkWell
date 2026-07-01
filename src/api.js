export async function api(path, options = {}) {
  let response;

  try {
    response = await fetch(`/api${path}`, {
      credentials: 'include',
      headers: options.body ? { 'Content-Type': 'application/json', ...options.headers } : options.headers,
      ...options,
    });
  } catch (cause) {
    const error = new Error(
      'The diary server is not reachable. Stop the current process and run “npm run dev” so both the React app and Express server start together.',
      { cause },
    );
    error.code = 'SERVER_UNREACHABLE';
    throw error;
  }

  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || 'Request failed.');
    error.status = response.status;
    throw error;
  }
  return data;
}
