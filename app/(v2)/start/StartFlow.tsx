'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/app/components/v2'
import { supabase } from '@/lib/supabase'
import { DRAFT_EVENT, ageGroup, readLocalDraft, validAge, type Draft } from '@/lib/drafts'
import { useRegion } from '@/app/components/v2/RegionSwitcher'
import { trackFunnel } from '@/lib/analytics'
import { ART_STYLE_LIST, REGIONS, photoConsentText, type ArtStyle } from '@/lib/regions'

// S7 photo sheet: parent consent, then a photo or "skip, draw from the words".
// The guest gets an anonymous Supabase session here, so no sign-up is needed
// to peek. S8 links that session to a real account at checkout.

function subscribe(cb: () => void) {
  window.addEventListener('storage', cb)
  window.addEventListener(DRAFT_EVENT, cb)
  return () => {
    window.removeEventListener('storage', cb)
    window.removeEventListener(DRAFT_EVENT, cb)
  }
}
function readRaw(): string {
  try {
    return localStorage.getItem('sg-draft') ?? ''
  } catch {
    return ''
  }
}

async function ensureGuest(): Promise<void> {
  const { data } = await supabase.auth.getSession()
  if (data.session) return
  const { error } = await supabase.auth.signInAnonymously()
  if (error) throw new Error('guest')
}

export function StartFlow() {
  const router = useRouter()
  const raw = useSyncExternalStore(subscribe, readRaw, () => null)
  const draft: Draft | null = raw === null ? null : raw ? readLocalDraft() : null
  const region = REGIONS[useRegion()]
  const [pickedStyle, setPickedStyle] = useState<ArtStyle | null>(null)
  const artStyle = pickedStyle ?? region.defaultStyle
  const [consent, setConsent] = useState(false)
  const [gender, setGender] = useState<'' | 'Girl' | 'Boy'>('')
  // After a photo is checked: the parent's own photo (shown from the device
  // only) beside the storybook version, then a button to make the story.
  const [photoPreview, setPhotoPreview] = useState('')
  const [avatar, setAvatar] = useState<{ path: string; url: string } | null>(null)
  const [busy, setBusy] = useState<'' | 'photo' | 'start'>('')
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  useEffect(() => () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview)
  }, [photoPreview])

  if (raw === null) return <div className="min-h-[60vh]" />
  if (!draft || !draft.name || !validAge(draft.age)) {
    return (
      <div className="max-w-[560px] mx-auto px-4 py-16 flex flex-col gap-5">
        <h1 className="m-0 font-serif text-[32px]">Let&apos;s start with their name</h1>
        <p className="m-0">Fill in the sentence on the home page first. It takes a few seconds.</p>
        <Link href={draft?.helper ? `/helpers/${draft.helper.topic}` : draft?.post ? `/post/new/${draft.post.occasion}` : draft?.heritage ? '/heritage/start' : '/'} className="font-bold">
          {draft?.helper || draft?.post || draft?.heritage ? 'Go back to the questions' : 'Go to the home page'}
        </Link>
      </div>
    )
  }

  const name = draft.name

  const start = async (photoPath: string | null) => {
    setBusy('start')
    const res = await fetch('/api/generate-preview', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        childName: name,
        age: ageGroup(draft.age),
        interests: draft.helper || draft.heritage ? '' : draft.loves,
        theme: draft.helper ? '' : draft.place,
        ...(draft.helper ? { flavour: 'helper', helper: draft.helper } : {}),
        ...(draft.post ? { flavour: 'post', post: draft.post } : {}),
        ...(draft.heritage ? { flavour: 'heritage', heritage: draft.heritage } : {}),
        gender,
        storyLength: 'recommended',
        artStyle,
        photoPath,
        background: true,
      }),
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok || !json.orderId) {
      setBusy('')
      setError(
        res.status === 429
          ? 'That is all the free previews for today. Please come back tomorrow.'
          : 'We could not start the painting. Please try again.'
      )
      return
    }
    trackFunnel('start_preview', json.orderId, {
      flavour: draft.helper ? 'helper' : draft.post ? 'post' : draft.heritage ? 'heritage' : 'story',
      region: region.code,
      with_photo: photoPath ? 1 : 0,
    })
    router.push(`/preview/${json.orderId}`)
  }

  const skip = async () => {
    setError('')
    try {
      await ensureGuest()
      await start(null)
    } catch {
      setBusy('')
      setError('We could not start. Please check your connection and try again.')
    }
  }

  const choose = () => {
    setError('')
    if (!consent) {
      setError('Please tick the box first.')
      return
    }
    fileRef.current?.click()
  }

  const upload = async (file: File | undefined) => {
    if (!file) return
    if (file.size > 5 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please use a JPG, PNG or WebP photo under 5 MB.')
      return
    }
    setBusy('photo')
    setAvatar(null)
    setPhotoPreview(URL.createObjectURL(file))
    try {
      await ensureGuest()
      // Consent is recorded on the server before the photo leaves the device.
      const c = await fetch('/api/consent', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ agree: consent }),
      })
      if (!c.ok) throw new Error('consent')
      const form = new FormData()
      form.append('photo', file)
      const res = await fetch('/api/validate-photo', { method: 'POST', body: form })
      const json = await res.json().catch(() => ({}))
      if (!json.valid) {
        setBusy('')
        setPhotoPreview('')
        setError(json.error || 'Please use a clear photo of your child’s face.')
        return
      }
      setAvatar({ path: json.photoPath, url: json.photoUrl || '' })
      setBusy('')
    } catch {
      setBusy('')
      setPhotoPreview('')
      setError('We could not use that photo. Please try again, or skip it.')
    }
  }

  const makeStory = async () => {
    if (!avatar) return
    setError('')
    try {
      await start(avatar.path)
    } catch {
      setBusy('')
      setError('We could not start the painting. Please try again.')
    }
  }

  return (
    <div className="max-w-[560px] mx-auto px-4 pb-10">
      <p aria-hidden="true" className="m-0 pt-6 pb-10 font-serif text-[30px] leading-[1.4] text-muted/50">
        {draft.helper ? `Once upon a time, ${name}, age ${draft.age}…` : `Once upon a time, ${name}, age ${draft.age}, who loved ${draft.loves}…`}
      </p>

      <section aria-labelledby="photo-heading" className="bg-paper-light rounded-t-[20px] -mx-4 px-5 pt-3 pb-8 shadow-[0_-10px_30px_rgba(30,42,90,0.08)] flex flex-col gap-5">
        <span aria-hidden="true" className="mx-auto w-11 h-1 rounded bg-paper-dark" />
        <h1 id="photo-heading" className="m-0 font-serif text-[30px] leading-tight">
          Put {name} in the pictures
        </h1>

        <div className="flex items-center gap-4" aria-live="polite">
          <span className="w-[110px] h-[120px] bg-paper p-2 pb-6 shadow-[4px_4px_0_var(--color-rule)] -rotate-3 flex-none">
            {photoPreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoPreview} alt={`Your photo of ${name}`} className="block w-full h-full object-cover" />
            ) : (
              <span aria-hidden="true" className="block w-full h-full bg-paper-dark" />
            )}
          </span>
          <span aria-hidden="true" className="text-vermilion-strong text-3xl">⟶</span>
          <span className="relative w-[110px] h-[130px] rounded-[50%] overflow-hidden bg-green-strong text-paper font-hand text-sm flex items-center justify-center text-center px-3 flex-none">
            {avatar?.url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatar.url} alt={`Storybook ${name}`} className="absolute inset-0 w-full h-full object-cover" data-testid="avatar-preview" />
            ) : busy === 'photo' ? (
              <span className="animate-pulse">drawing {name}…</span>
            ) : (
              <span aria-hidden="true">storybook {name}</span>
            )}
          </span>
        </div>

        <ol className="m-0 p-0 list-none flex flex-col gap-2 text-[15px]">
          <li><span className="font-bold text-vermilion-strong mr-2">1</span>One clear face, good light, no sunglasses.</li>
          <li><span className="font-bold text-vermilion-strong mr-2">2</span>Used once to draw {name}, then deleted within 7 days.</li>
          <li><span className="font-bold text-vermilion-strong mr-2">3</span>Never shown to anyone else or used to train AI.</li>
        </ol>

        <label className="flex gap-3 items-start border-2 border-ink rounded-[6px] p-3.5 text-[15px] cursor-pointer">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-1 w-5 h-5 accent-[var(--color-ink)] flex-none"
          />
          <span>
            {photoConsentText(region.privacyLaw, name)}{' '}
            <Link href="/privacy" className="font-bold">Read the privacy page</Link>
          </span>
        </label>

        {!draft.post && (
          <fieldset className="m-0 p-0 border-0 flex flex-col gap-2">
            <legend className="text-[15px] font-bold mb-2">In the story, {name} is</legend>
            <div className="flex flex-wrap gap-2">
              {([['Girl', 'a girl (she)'], ['Boy', 'a boy (he)'], ['', 'prefer not to say (they)']] as const).map(([v, label]) => (
                <label key={label} className={`min-h-11 px-3 inline-flex items-center gap-2 rounded-full border-2 cursor-pointer text-[14px] ${gender === v ? 'border-ink bg-paper font-bold' : 'border-rule'}`}>
                  <input type="radio" name="gender" value={v} checked={gender === v} onChange={() => setGender(v)} className="w-4 h-4 accent-[var(--color-ink)]" />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <fieldset className="m-0 p-0 border-0 flex flex-col gap-2">
          <legend className="text-[15px] font-bold mb-2">Picture style</legend>
          <div className="grid grid-cols-2 gap-2">
            {ART_STYLE_LIST.map((s) => (
              <label
                key={s.id}
                className={`flex flex-col gap-0.5 p-3 rounded-[6px] border-2 cursor-pointer text-[14px] ${
                  artStyle === s.id ? 'border-ink bg-paper' : 'border-rule'
                }`}
              >
                <span className="flex items-center gap-2 font-bold">
                  <input
                    type="radio"
                    name="art-style"
                    value={s.id}
                    checked={artStyle === s.id}
                    onChange={() => setPickedStyle(s.id)}
                    className="w-4 h-4 accent-[var(--color-ink)]"
                  />
                  {s.name}
                </span>
                <span className="text-muted">{s.desc}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          data-testid="photo-input"
          onChange={(e) => upload(e.target.files?.[0])}
        />
        {avatar ? (
          <>
            <Button size="lg" onClick={makeStory} disabled={!!busy} aria-describedby="start-status" className="w-full">
              {busy === 'start' ? 'Starting the story…' : `Make ${name}’s story`}
            </Button>
            <button
              type="button"
              onClick={choose}
              disabled={!!busy}
              className="mx-auto min-h-11 bg-transparent border-0 font-bold underline cursor-pointer text-ink"
            >
              Try a different photo
            </button>
          </>
        ) : (
          <Button size="lg" onClick={choose} disabled={!!busy} aria-describedby="start-status" className="w-full">
            {busy === 'photo' ? `Drawing storybook ${name}…` : busy === 'start' ? 'Starting the painting…' : 'Choose a photo'}
          </Button>
        )}
        {!avatar && (
          <button
            type="button"
            onClick={skip}
            disabled={!!busy}
            className="mx-auto min-h-11 bg-transparent border-0 font-bold underline cursor-pointer text-ink"
          >
            Skip, draw {name} from the words
          </button>
        )}
        <p id="start-status" role="status" className="m-0 min-h-6 text-center font-bold text-vermilion-strong">
          {error}
        </p>
      </section>
    </div>
  )
}
