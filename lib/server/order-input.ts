// Turns the browser's form into order columns. Prices and owner always come
// from the server; text fields are trimmed and length-capped.
import { COLORBOOK_PLAN, getActivePlan } from '@/lib/pricing'
import { isOwnPhotoPath } from './storage'
import type { BookType } from './orders'

const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

export function parseOrderInput(body: Record<string, unknown>, userId: string, userEmail?: string) {
  const bookType: BookType = body.bookType === 'coloringbook' ? 'coloringbook' : 'storybook'
  const mode = body.mode === '123' ? '123' : 'abc'
  return {
    user_id: userId,
    child_name: str(body.childName, 60),
    child_age: str(body.age, 40),
    interests: str(body.interests, 300),
    theme: bookType === 'coloringbook' ? (mode === 'abc' ? 'ABC Adventure' : '123 World') : str(body.theme, 200),
    delivery_type: 'digital',
    book_type: bookType,
    amount: bookType === 'coloringbook' ? COLORBOOK_PLAN.amountPaise : getActivePlan().amountPaise,
    details: {
      gender: str(body.gender, 40),
      storyLength: str(body.storyLength, 10),
      dedication: str(body.dedication, 500),
      email: str(body.email, 200) || userEmail || '',
      photoPath: isOwnPhotoPath(userId, body.photoPath) ? (body.photoPath as string) : null,
      ...(bookType === 'coloringbook' ? { mode, pageCount: Number(body.pageCount) || (mode === 'abc' ? 26 : 10) } : {}),
    },
  }
}

export type OrderInput = ReturnType<typeof parseOrderInput>
