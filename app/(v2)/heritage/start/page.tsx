import type { Metadata } from 'next'
import { FlowFrame } from '@/app/components/v2'
import { isHeritageLang } from '@/lib/heritage'
import { HeritageAsk } from './HeritageAsk'

export const metadata: Metadata = { title: 'Your family language · StoryGennie Heritage', robots: { index: false } }

export default async function HeritageStartPage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const { lang } = await searchParams
  return (
    <FlowFrame>
      <HeritageAsk initialLang={isHeritageLang(lang) ? lang : 'hi'} />
    </FlowFrame>
  )
}
