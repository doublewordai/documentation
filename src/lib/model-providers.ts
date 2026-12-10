// Provider names and logos for model pages and their share cards.
// Keyed by the models API's provider name, lowercased. A provider listed here has a logo at
// public/model-logos/<key>.png (square, opaque, taken from the provider's Hugging Face avatar).
// A new provider that isn't listed still gets a card, with a lettered tile in place of a logo.
const PROVIDERS: Record<string, string> = {
  alibaba: "Alibaba",
  amazon: "Amazon",
  deepseek: "DeepSeek",
  google: "Google",
  lighton: "LightOn",
  meta: "Meta",
  minimax: "MiniMax",
  moonshot: "Moonshot AI",
  nvidia: "NVIDIA",
  recursive: "Recursive",
  zai: "Z.ai",
};

export function getModelProvider(providerName?: string): { name: string; logo?: string } | null {
  if (!providerName) return null;
  const key = providerName.trim().toLowerCase();
  const name = PROVIDERS[key];
  return name ? { name, logo: `/model-logos/${key}.png` } : { name: providerName };
}

const CONTEXT_PATTERN = /\b(\d+(?:\.\d+)?)\s*([KM])[- ]token context|\b(one[- ]million|1[- ]million)[- ]token context/i;

/** Context window, e.g. "262K" or "1M", when the model's description states one. */
export function getContextWindow(description?: string): string | null {
  const match = description?.match(CONTEXT_PATTERN);
  if (!match) return null;
  return match[3] ? "1M" : `${match[1]}${match[2].toUpperCase()}`;
}
