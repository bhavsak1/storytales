// Reads the sign-in code that local Supabase "sent" (Mailpit, from
// `npx supabase start`). Local only: production email goes out for real.
const MAILPIT = process.env.MAILPIT_URL || 'http://127.0.0.1:55424'

export async function latestCode(email: string, after: number, timeoutMs = 15_000): Promise<string> {
  const until = Date.now() + timeoutMs
  while (Date.now() < until) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`)
    const json = (await res.json()) as { messages: { ID: string; Created: string }[] }
    const fresh = json.messages.filter((m) => new Date(m.Created).getTime() >= after - 2000)
    if (fresh.length) {
      const msg = (await (await fetch(`${MAILPIT}/api/v1/message/${fresh[0].ID}`)).json()) as { Text: string; HTML: string }
      const m = (msg.Text || msg.HTML).match(/\b(\d{6})\b/)
      if (m) return m[1]
    }
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error(`no sign-in code for ${email}`)
}
