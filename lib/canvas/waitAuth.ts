/** Run loader when iframe JWT is ready (or already present). */
export function whenCanvasAuthReady(eventName: string, run: () => void): () => void {
  const onAuth = () => run();
  window.addEventListener(eventName, onAuth);
  try {
    if (localStorage.getItem('access_token')) run();
  } catch {
    /* ignore */
  }
  return () => window.removeEventListener(eventName, onAuth);
}
