// Sends a browser error to /api/client-error (S13). The server scrubs it;
// only the path, message and digest are sent, never page content.
export function reportClientError(error: Error & { digest?: string }) {
  try {
    const body = JSON.stringify({ path: window.location.pathname, message: error.message, digest: error.digest })
    if (navigator.sendBeacon) navigator.sendBeacon('/api/client-error', new Blob([body], { type: 'application/json' }))
    else fetch('/api/client-error', { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true })
  } catch {}
}
