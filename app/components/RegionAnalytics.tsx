'use client'

import { GoogleAnalytics } from '@next/third-parties/google'
import { useKnownRegion } from '@/app/components/v2/RegionSwitcher'

// S12: Google Analytics sets cookies, which the UK and EU only allow after the
// visitor agrees. Until a consent banner exists, it doesn't load there at all.
export function RegionAnalytics({ gaId }: { gaId: string }) {
  const region = useKnownRegion()
  if (!region || region === 'uk' || region === 'eu') return null
  return <GoogleAnalytics gaId={gaId} />
}
