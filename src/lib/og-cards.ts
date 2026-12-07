import cards from "./og-cards.json";

const SITE_URL = "https://docs.doubleword.ai";

/** Share cards (1200x630 PNGs in public/og) keyed by doc slug, e.g. "integrations/superqode". */
export function getOgCard(slug: string) {
  const card = (cards as Record<string, { file: string; title: string; alt: string; description: string }>)[slug];
  return card && { ...card, url: `${SITE_URL}/og/${card.file}` };
}

/** schema.org TechArticle with the card as its image, so search engines treat the card as the page's main image. */
export function ogCardJsonLd(slug: string, page: { headline: string; description: string; url: string }) {
  const card = getOgCard(slug);
  if (!card) return null;
  const doubleword = { "@type": "Organization", name: "Doubleword", url: "https://www.doubleword.ai" };
  return {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: page.headline,
    description: page.description,
    url: page.url,
    mainEntityOfPage: page.url,
    author: doubleword,
    publisher: doubleword,
    image: {
      "@type": "ImageObject",
      contentUrl: card.url,
      url: card.url,
      name: card.title,
      caption: card.alt,
      description: card.description,
      width: 1200,
      height: 630,
      encodingFormat: "image/png",
      creator: doubleword,
      creditText: "Doubleword",
      copyrightNotice: "© 2026 Doubleword",
      acquireLicensePage: page.url,
      representativeOfPage: true,
    },
  };
}
