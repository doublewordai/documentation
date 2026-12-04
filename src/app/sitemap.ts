import type {MetadataRoute} from 'next'
import {sanityFetch} from '@/sanity/lib/client'
import {getModelArtifacts} from '@/lib/model-artifacts'
import {getOgCard} from '@/lib/og-cards'

const SITE_URL = 'https://docs.doubleword.ai'

// Query all doc pages with their product slugs
const ALL_DOCS_QUERY = `*[_type == "docPage" && defined(slug.current) && defined(product->slug.current)] {
  "productSlug": product->slug.current,
  "slug": slug.current,
  _updatedAt,
  body,
  "imageUrls": images[].asset->url
}`

// Sanity CDN image links written straight into the markdown body
const CDN_IMAGE = /https:\/\/cdn\.sanity\.io\/images\/[^\s)"'<>]+/g

// Query all products
const ALL_PRODUCTS_QUERY = `*[_type == "product" && defined(slug.current)] {
  "slug": slug.current,
  _updatedAt
}`

type DocPageResult = {
  productSlug: string
  slug: string
  _updatedAt: string
  body?: string | null
  imageUrls?: (string | null)[] | null
}

type ProductResult = {
  slug: string
  _updatedAt: string
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Fetch all docs and products from Sanity
  const [docs, products, modelArtifacts] = await Promise.all([
    sanityFetch({query: ALL_DOCS_QUERY, tags: ['docPage']}) as Promise<DocPageResult[]>,
    sanityFetch({query: ALL_PRODUCTS_QUERY, tags: ['product']}) as Promise<ProductResult[]>,
    getModelArtifacts(),
  ])

  // Homepage
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
  ]

  // Product index pages
  const productRoutes: MetadataRoute.Sitemap = products.map((product) => ({
    url: `${SITE_URL}/${product.slug}`,
    lastModified: new Date(product._updatedAt),
    changeFrequency: 'weekly' as const,
    priority: 0.9,
  }))

  // Documentation pages
  const docRoutes: MetadataRoute.Sitemap = docs.map((doc) => ({
    url: `${SITE_URL}/${doc.productSlug}/${doc.slug}`,
    lastModified: new Date(doc._updatedAt),
    changeFrequency: 'monthly' as const,
    priority: 0.8,
    images: [
      ...new Set([
        ...[getOgCard(doc.slug)?.url].filter((u): u is string => !!u),
        ...(doc.imageUrls ?? []).filter((u): u is string => !!u),
        ...(typeof doc.body === 'string' ? doc.body.match(CDN_IMAGE) ?? [] : []),
      ]),
    ],
  }))

  const modelRoutes: MetadataRoute.Sitemap = [
    ...modelArtifacts.map((artifact) => ({
      url: `${SITE_URL}/inference-api/models/${artifact.slug}`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.75,
    })),
  ]

  return [...staticRoutes, ...productRoutes, ...docRoutes, ...modelRoutes]
}
