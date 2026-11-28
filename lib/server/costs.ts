// Records what each paid API call cost (estimated), per order.
import { config } from '@/lib/config'
import { getAdminClient } from './admin'

export type CostStage = 'photo' | 'preview' | 'book'
type Usage = { input_tokens?: number | null; output_tokens?: number | null } | undefined | null

export interface CostRow {
  stage: CostStage
  provider: 'claude' | 'image'
  model: string
  input_tokens: number
  output_tokens: number
  images: number
  cost_usd: number
}

export function claudeCost(model: string, usage: Usage): CostRow {
  const input = usage?.input_tokens ?? 0
  const output = usage?.output_tokens ?? 0
  const rate = config.costs.claudePerMTok[model] ?? config.costs.claudeDefault
  return {
    stage: 'book',
    provider: 'claude',
    model,
    input_tokens: input,
    output_tokens: output,
    images: 0,
    cost_usd: round((input * rate.input + output * rate.output) / 1_000_000),
  }
}

export function imageCost(model: string, images: number): CostRow {
  const each = config.costs.perImage[model] ?? config.costs.imageDefault
  return { stage: 'book', provider: 'image', model, input_tokens: 0, output_tokens: 0, images, cost_usd: round(each * images) }
}

function round(n: number) {
  return Math.round(n * 100000) / 100000
}

/**
 * Collects costs during a request, then saves them. Preview and photo calls
 * happen before the order row exists, so they are saved at the end.
 */
export class CostMeter {
  private rows: CostRow[] = []
  constructor(private stage: CostStage) {}

  claude(model: string, usage: Usage) {
    this.rows.push({ ...claudeCost(model, usage), stage: this.stage })
  }

  images(model: string, count: number) {
    if (count > 0) this.rows.push({ ...imageCost(model, count), stage: this.stage })
  }

  /** Never throws: losing a cost row must not fail a book. */
  async save(orderId: string | null) {
    if (this.rows.length === 0) return
    const rows = this.rows.map((r) => ({ ...r, order_id: orderId }))
    this.rows = []
    const { error } = await getAdminClient().from('order_costs').insert(rows)
    if (error) console.error('Cost log failed:', error.code)
  }
}
