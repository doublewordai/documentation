/**
 * Types and utilities for fetching model data from the Doubleword API
 */
import { cache } from "react"

import { doublewordApiKey } from "./doubleword-api-key"

export interface ModelPricing {
  input: number   // price per token
  output: number  // price per token
}

export interface ModelCachePricing {
  enabled: boolean
  readMultiplier: number | null
  writeMultiplier5m: number | null
  writeMultiplier1h: number | null
  writeMultiplier24h: number | null
  minPrefixTokens: number | null
  validFrom: string | null
  validUntil: string | null
}

export interface ModelReasoningEfforts {
  chatCompletions: string[]
  responses: string[]
}

export interface Model {
  id: string
  name: string
  displayName: string
  iconUrl?: string
  providerName?: string
  description?: string
  type: string
  capabilities: string[]
  supportedReasoningEfforts?: ModelReasoningEfforts
  pricing: {
    async: ModelPricing | null     // Async batch
    batch24h: ModelPricing | null  // 24 hour SLA batch
    realtime: ModelPricing | null  // Real-time API
  }
  cachePricing?: ModelCachePricing | null
  /** Weight precision the model is served at, e.g. "FP8". */
  quantization?: string
}

export interface ModelsResponse {
  models: Model[]
  fetchedAt: string
}

const DEFAULT_MODEL_ID = 'Qwen/Qwen3-VL-235B-A22B-Instruct-FP8'
const DOUBLEWORD_API_URL = 'https://app.doubleword.ai/admin/api/v1/models'
const EVERYONE_GROUP_ID = '00000000-0000-0000-0000-000000000000'
function getInternalDocsBaseUrl(): string | null {
  const configuredBaseUrl =
    process.env.INTERNAL_DOCS_BASE_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null)

  if (!configuredBaseUrl) return null
  if (!/^https?:\/\//.test(configuredBaseUrl)) return null

  return configuredBaseUrl.replace(/\/$/, '')
}

interface RawTariff {
  name: string
  input_price_per_token: string
  output_price_per_token: string
  api_key_purpose: string
  completion_window?: string
}

interface RawCachePricing {
  enabled: boolean
  read_multiplier: number | string | null
  write_multiplier_5m: number | string | null
  write_multiplier_1h: number | string | null
  write_multiplier_24h: number | string | null
  min_prefix_tokens: number | string | null
  valid_from: string | null
  valid_until: string | null
}

function parseNullableNumber(value: number | string | null): number | null {
  if (value === null) return null
  const parsed = typeof value === 'number' ? value : Number.parseFloat(value)
  return Number.isFinite(parsed) ? parsed : null
}

interface RawModel {
  model_name: string
  alias: string
  display_name?: string
  icon_url?: string
  description?: string
  model_type: string
  overwrite_type?: string
  provider_id?: string
  provider_slug?: string
  provider_name?: string
  provider_key?: string
  capabilities?: string[]
  tariffs?: RawTariff[]
  cache_pricing?: RawCachePricing
  metadata?: {
    display_category?: string
    quantization?: string
    provider?: string
    provider_id?: string
    provider_slug?: string
    provider_name?: string
    provider_key?: string
  }
  provider?: {
    id?: string
    slug?: string
    key?: string
    name?: string
    display_name?: string
    icon_url?: string
  } | string
  supported_reasoning_efforts?: {
    chat_completions?: string[]
    responses?: string[]
  }
}
function formatModelType(type: string): string {
  const normalized = type.trim().toLowerCase()

  if (normalized.includes('ocr')) return 'OCR'
  if (normalized.includes('embed')) return 'Embedding'
  if (
    normalized.includes('generation') ||
    normalized.includes('chat') ||
    normalized.includes('completion') ||
    normalized.includes('text')
  ) {
    return 'Generation'
  }

  return type
}

export function transformModels(
  rawModels: RawModel[],
): Model[] {
  return rawModels.map((m) => {
    const asyncTariff = m.tariffs?.find(t => t.api_key_purpose === 'batch' && t.completion_window?.includes('1h'))
    const batch24hTariff = m.tariffs?.find(t => t.api_key_purpose === 'batch' && t.completion_window?.includes('24h'))
    const realtimeTariff = m.tariffs?.find(t => t.api_key_purpose === 'realtime')
    const providerObject =
      m.provider && typeof m.provider === 'object' ? m.provider : undefined
    const chatCompletions = m.supported_reasoning_efforts?.chat_completions || []
    const responses = m.supported_reasoning_efforts?.responses || []
    const supportedReasoningEfforts = chatCompletions.length > 0 || responses.length > 0
      ? { chatCompletions, responses }
      : undefined

    return {
      id: m.alias || m.model_name,
      name: m.model_name,
      displayName: providerObject?.display_name || m.display_name || m.model_name,
      iconUrl: providerObject?.icon_url || m.icon_url,
      providerName: providerObject?.name || m.metadata?.provider || m.provider_name,
      description: m.description,
      type: formatModelType(m.metadata?.display_category || m.overwrite_type || m.model_type),
      capabilities: m.capabilities || [],
      quantization: m.metadata?.quantization || undefined,
      supportedReasoningEfforts,
      pricing: {
        async: asyncTariff ? {
          input: parseFloat(asyncTariff.input_price_per_token),
          output: parseFloat(asyncTariff.output_price_per_token),
        } : null,
        batch24h: batch24hTariff ? {
          input: parseFloat(batch24hTariff.input_price_per_token),
          output: parseFloat(batch24hTariff.output_price_per_token),
        } : null,
        realtime: realtimeTariff ? {
          input: parseFloat(realtimeTariff.input_price_per_token),
          output: parseFloat(realtimeTariff.output_price_per_token),
        } : null,
      },
      cachePricing: m.cache_pricing ? {
        enabled: m.cache_pricing.enabled,
        readMultiplier: parseNullableNumber(m.cache_pricing.read_multiplier),
        writeMultiplier5m: parseNullableNumber(m.cache_pricing.write_multiplier_5m),
        writeMultiplier1h: parseNullableNumber(m.cache_pricing.write_multiplier_1h),
        writeMultiplier24h: parseNullableNumber(m.cache_pricing.write_multiplier_24h),
        minPrefixTokens: parseNullableNumber(m.cache_pricing.min_prefix_tokens),
        validFrom: m.cache_pricing.valid_from ?? null,
        validUntil: m.cache_pricing.valid_until ?? null,
      } : null,
    }
  })
}

/**
 * Fetch models data server-side with caching
 * Used during SSR/SSG for templating
 */
export const fetchModelsServer = cache(async (): Promise<ModelsResponse> => {
  const apiKey = doublewordApiKey()

  if (!apiKey) {
    // No API key configured - return empty (can't cache non-existent data)
    console.warn('DOUBLEWORD_API_KEY not set, returning empty models')
    return { models: [], fetchedAt: new Date().toISOString() }
  }

  // Throw on errors so ISR keeps serving stale cached data instead of caching empty results
  const response = await fetch(`${DOUBLEWORD_API_URL}?group=${EVERYONE_GROUP_ID}&include=pricing,reasoning_capabilities&sort=released_at&sort_direction=desc&limit=100`, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Accept': 'application/json',
    },
    next: {
      revalidate: 300, // 5 minutes
      tags: ['models'],
    },
  })

  if (!response.ok) {
    throw new Error(`Failed to fetch models: ${response.status}`)
  }

  const rawData = await response.json()
  const models = transformModels(rawData.data || [])

  return {
    models,
    fetchedAt: new Date().toISOString(),
  }
})

/**
 * Fetch models data client-side
 * Used for dynamic updates and model selection
 */
export async function fetchModelsClient(): Promise<ModelsResponse> {
  try {
    const response = await fetch('/api/models')

    if (!response.ok) {
      console.error('Failed to fetch models:', response.status)
      return { models: [], fetchedAt: new Date().toISOString() }
    }

    const data = await response.json()

    return {
      models: data.models || [],
      fetchedAt: new Date().toISOString(),
    }
  } catch (error) {
    console.error('Error fetching models:', error)
    return { models: [], fetchedAt: new Date().toISOString() }
  }
}

/**
 * Fetch models via the app's internal API route so page generation and UI
 * consume the same response shape. Falls back to direct server fetch during
 * build/local environments where the route URL is not available.
 */
export const fetchModelsFromApiRoute = cache(async (): Promise<ModelsResponse> => {
  const baseUrl = getInternalDocsBaseUrl()

  if (!baseUrl) {
    return fetchModelsServer()
  }

  try {
    const response = await fetch(`${baseUrl}/api/models`, {
      headers: {
        Accept: 'application/json',
      },
      next: {
        revalidate: 300,
        tags: ['models'],
      },
    })

    if (!response.ok) {
      throw new Error(`Failed to fetch internal models API: ${response.status}`)
    }

    const data = await response.json()
    return {
      models: data.models || [],
      fetchedAt: new Date().toISOString(),
    }
  } catch (error) {
    console.warn('Falling back to direct model fetch:', error)
    return fetchModelsServer()
  }
})

/**
 * Get the default model
 */
export function getDefaultModel(models: Model[]): Model | null {
  if (!Array.isArray(models) || models.length === 0) return null

  // Use the preferred default model
  const defaultModel = models.find(m => m.id === DEFAULT_MODEL_ID)

  return defaultModel || models[0]
}

export { DEFAULT_MODEL_ID }
