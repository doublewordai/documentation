import cards from "./og-cards.json";

const SITE_URL = "https://docs.doubleword.ai";

/** Share cards (1200x630 PNGs in public/og) keyed by doc slug, e.g. "integrations/superqode". */
export function getOgCard(slug: string) {
  const card = (cards as Record<string, { file: string; title: string; alt: string; description: string }>)[slug];
  return card && { ...card, url: `${SITE_URL}/og/${card.file}` };
}

/** schema.org ImageObject so search engines pick up the card's title, credit and rights. */
export function ogCardJsonLd(slug: string) {
  const card = getOgCard(slug);
  if (!card) return null;
  return {
    "@context": "https://schema.org",
    "@type": "ImageObject",
    contentUrl: card.url,
    url: card.url,
    name: card.title,
    caption: card.alt,
    description: card.description,
    width: 1200,
    height: 630,
    encodingFormat: "image/png",
    creator: { "@type": "Organization", name: "Doubleword", url: "https://www.doubleword.ai" },
    creditText: "Doubleword",
    copyrightNotice: "© 2026 Doubleword",
    acquireLicensePage: `${SITE_URL}/inference-api/${slug}`,
    representativeOfPage: true,
  };
}
