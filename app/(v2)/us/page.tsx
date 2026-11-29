import type { Metadata } from 'next'
import { RegionLanding, regionMetadata } from '@/app/components/home/RegionLanding'

export const metadata: Metadata = regionMetadata('us')
// Prices come from the database: refresh at most once a minute, no deploy needed.
export const revalidate = 60

export default function Page() {
  return <RegionLanding code="us" />
}
