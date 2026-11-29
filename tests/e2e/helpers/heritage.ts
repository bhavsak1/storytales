import { expect, type APIRequestContext } from '@playwright/test'
import { PARENT, serviceClient } from './auth'

type Headers = Record<string, string>

/** A paid, ready Heritage book for the signed-in parent (mock AI). */
export async function readyHeritageBook(request: APIRequestContext, headers: Headers, lang: 'hi' | 'gu' | 'ta' = 'hi') {
  const heritage = { lang, elder: lang === 'gu' ? 'Ba' : lang === 'ta' ? 'Paatti' : 'Nani', home: 'New Jersey', elderHome: 'Ahmedabad', together: 'making laddoos', moment: 'Diwali', mode: 'both' }
  const form = { childName: 'Meera', age: '4-5 years', storyLength: 'recommended', flavour: 'heritage', heritage, email: PARENT }
  const preview = await (await request.post('/api/generate-preview', { headers, data: form, timeout: 60_000 })).json()
  expect(preview.success, JSON.stringify(preview)).toBe(true)
  return { preview, form, pay: () => payAndWait(request, headers, form, preview.orderId) }
}

export async function payAndWait(request: APIRequestContext, headers: Headers, form: object, orderId: string) {
  const order = await (await request.post('/api/create-order', { headers, data: { ...form, orderId } })).json()
  expect(order.success, JSON.stringify(order)).toBe(true)
  const pay = `pay_her_${orderId.slice(0, 8)}`
  const { signature } = await (await request.post('/api/dev/mock-sign', { data: { orderId: order.razorpayOrderId, paymentId: pay } })).json()
  const v = await request.post('/api/verify-payment', { headers, data: { razorpay_order_id: order.razorpayOrderId, razorpay_payment_id: pay, razorpay_signature: signature } })
  expect(v.ok()).toBe(true)
  const db = serviceClient()
  await expect
    .poll(async () => (await db.from('orders').select('status').eq('id', orderId).single()).data?.status, { timeout: 120_000, intervals: [500, 1000, 2000] })
    .toBe('ready')
  return orderId
}

/** One second of silence as a WAV file, for upload tests. */
export function silentWav(ms = 1000): Buffer {
  const rate = 8000
  const n = Math.floor((rate * ms) / 1000)
  const b = Buffer.alloc(44 + n)
  b.write('RIFF', 0)
  b.writeUInt32LE(36 + n, 4)
  b.write('WAVE', 8)
  b.write('fmt ', 12)
  b.writeUInt32LE(16, 16)
  b.writeUInt16LE(1, 20)
  b.writeUInt16LE(1, 22)
  b.writeUInt32LE(rate, 24)
  b.writeUInt32LE(rate, 28)
  b.writeUInt16LE(1, 32)
  b.writeUInt16LE(8, 34)
  b.write('data', 36)
  b.writeUInt32LE(n, 40)
  b.fill(128, 44)
  return b
}
