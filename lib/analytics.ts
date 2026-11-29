export const trackEvent = (
  eventName: string,
  params?: Record<string, string | number>
) => {
  if (typeof window !== 'undefined' && window.gtag) {
    window.gtag('event', eventName, params)
  }
}

// S13 funnel: home → preview → unlock → paid, with GA4's own event names so
// GA builds the funnel report without custom setup. Never send a child's
// name, an email or a user id; an order is sent only as a short reference.
export type FunnelStep = 'start_preview' | 'preview_ready' | 'begin_checkout' | 'purchase'

/** Fires a funnel step once per order per browser tab, so reloads don't double count. */
export function trackFunnel(step: FunnelStep, orderRef: string | null, params: Record<string, string | number> = {}) {
  if (typeof window === 'undefined') return
  const key = `sg-funnel:${step}:${orderRef ?? ''}`
  try {
    if (orderRef && sessionStorage.getItem(key)) return
    if (orderRef) sessionStorage.setItem(key, '1')
  } catch {}
  trackEvent(step, { ...params, ...(orderRef ? { order_ref: orderRef.slice(0, 8) } : {}) })
}
