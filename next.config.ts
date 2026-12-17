import type {NextConfig} from 'next'

// Static browser security response headers applied to every route.
//
// Content-Security-Policy is intentionally NOT here — it carries a per-request
// nonce and is set in src/middleware.ts. These headers are static, so they stay
// in the config where they can be CDN-cached with the rest of the response.
//
// HSTS: HTTPS-only is served by Vercel. includeSubDomains + preload is a
// hard-to-reverse commitment for every *.doubleword.ai host — kept in step with
// the ingress-nginx HSTS config in the internal repo.
const securityHeaders = [
  {key: 'X-Content-Type-Options', value: 'nosniff'},
  {key: 'X-Frame-Options', value: 'DENY'},
  {key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin'},
  {
    key: 'Permissions-Policy',
    value:
      'accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=(), interest-cohort=()',
  },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=31536000; includeSubDomains; preload',
  },
]

const nextConfig: NextConfig = {
  reactCompiler: true,
  // The model share card route reads its fonts and logos from disk; ship them with the function.
  outputFileTracingIncludes: {
    "/og/models/[slug]": ["./src/assets/fonts/**", "./public/model-logos/**", "./public/logo-full-white.png"],
  },

  // Apply security response headers to every route.
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ]
  },

  // Enable detailed logging for cache debugging
  logging: {
    fetches: {
      fullUrl: true,
    },
  },

  // PostHog reverse proxy configuration
  async rewrites() {
    return [
      {
        source: "/ingest/static/:path*",
        destination: "https://eu-assets.i.posthog.com/static/:path*",
      },
      {
        source: "/ingest/:path*",
        destination: "https://eu.i.posthog.com/:path*",
      },
      // Markdown: /product.md → /api/markdown/product (aggregated)
      {
        source: "/:product.md",
        destination: "/api/markdown/:product",
      },
      // Markdown: /product/slug.md → /api/markdown/product/slug
      {
        source: "/:product/:path*.md",
        destination: "/api/markdown/:product/:path*",
      },
    ];
  },
  // Required to support PostHog trailing slash API requests
  skipTrailingSlashRedirect: true,

  // Allow images from Sanity CDN
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cdn.sanity.io',
      },
    ],
  },

  // Redirects for URL migration from old Docusaurus site
  async redirects() {
    return [
      // =====================================================
      // BLOG POSTS: /conceptual/* → blog.doubleword.ai/*
      // Old Docusaurus used filename as slug (e.g., /conceptual/15-07-2025-bts-8)
      // =====================================================

      // Behind the Stack episodes
      {
        source: '/conceptual/28-05-2025-bts-1',
        destination: 'https://blog.doubleword.ai/behind-the-stack-ep-1-what-should-i-be-observing-in-my-llm-stack',
        permanent: true,
      },
      {
        source: '/conceptual/10-06-2025-bts-2',
        destination: 'https://blog.doubleword.ai/behind-the-stack-ep-2-how-many-users-can-my-gpu-serve',
        permanent: true,
      },
      {
        source: '/conceptual/04-06-2025-bts-3',
        destination: 'https://blog.doubleword.ai/behind-the-stack-ep-3-how-to-serve-100-models-on-a-single-gpu-with-no-cold-starts',
        permanent: true,
      },
      {
        source: '/conceptual/18-06-2025-bts-4',
        destination: 'https://blog.doubleword.ai/behind-the-stack-ep-4-making-your-load-balancer-llm-aware',
        permanent: true,
      },
      {
        source: '/conceptual/24-06-2025-bts-5',
        destination: 'https://blog.doubleword.ai/behind-the-stack-ep-5-making-rag-work-for-multimodal-documents',
        permanent: true,
      },
      {
        source: '/conceptual/01-07-2025-bts-6',
        destination: 'https://blog.doubleword.ai/behind-the-stack-ep-6-how-to-speed-up-the-inference-of-ai-agents',
        permanent: true,
      },
      {
        source: '/conceptual/09-07-2025-bts-7',
        destination: 'https://blog.doubleword.ai/behind-the-stack-ep-7-choosing-the-right-quantization-for-self-hosted-llms',
        permanent: true,
      },
      {
        source: '/conceptual/15-07-2025-bts-8',
        destination: 'https://blog.doubleword.ai/behind-the-stack-ep-8-choosing-the-right-inference-engine-for-your-llm-deployment',
        permanent: true,
      },
      {
        source: '/conceptual/03-09-2025-bts-9',
        destination: 'https://blog.doubleword.ai/behind-the-stack-ep-9-how-to-evaluate-open-source-llms',
        permanent: true,
      },
      {
        source: '/conceptual/03-09-2025-bts-10',
        destination: 'https://blog.doubleword.ai/behind-the-stack-ep-10-batched-endpoints',
        permanent: true,
      },

      // Other blog posts
      {
        source: '/conceptual/06-10-2025-chargeback',
        destination: 'https://blog.doubleword.ai/understanding-chargeback-in-the-context-of-self-hosted-systems',
        permanent: true,
      },
      {
        source: '/conceptual/06-10-2025-picking-a-model',
        destination: 'https://blog.doubleword.ai/choosing-the-right-model-for-the-use-case',
        permanent: true,
      },
      {
        source: '/conceptual/08-12-2025-batch-usecase',
        destination: 'https://blog.doubleword.ai/1-for-a-year-of-research-digests',
        permanent: true,
      },
      {
        source: '/conceptual/08-12-2025-batch',
        destination: 'https://blog.doubleword.ai/why-batch-inference-matters',
        permanent: true,
      },
      {
        source: '/conceptual/21-19-2025-dwctl-benchmark',
        destination: 'https://blog.doubleword.ai/benchmarking-doubleword-control-layer',
        permanent: true,
      },

      // Catch-all for /conceptual index
      {
        source: '/conceptual',
        destination: 'https://blog.doubleword.ai',
        permanent: true,
      },

      // =====================================================
      // PRODUCT SLUG MIGRATION: /batches → /inference-api
      // =====================================================
      {
        source: '/batches',
        destination: '/inference-api',
        permanent: true,
      },
      {
        source: '/batches/:path*',
        destination: '/inference-api/:path*',
        permanent: true,
      },

      // =====================================================
      // CHANGED DOC SLUGS
      // =====================================================
      {
        source: '/inference-api/real-time-api',
        destination: '/inference-api/realtime-inference',
        permanent: true,
      },
      {
        source: '/inference-api/getting-started-with-batched-api',
        destination: '/inference-api/batch-inference',
        permanent: true,
      },
      {
        source: '/inference-api/model-pricing',
        destination: '/inference-api/models',
        permanent: true,
      },
      {
        source: '/inference-api/models/qwen-qwen3-5-9b-dotjson',
        destination: '/inference-api/models/qwen-qwen3-5-9b-dottxt',
        permanent: true,
      },
      {
        source: '/inference-api/models/qwen-qwen3-5-9b-dotjson.md',
        destination: '/inference-api/models/qwen-qwen3-5-9b-dottxt.md',
        permanent: true,
      },
      {
        source: '/inference-api/models/qwen-qwen3-5-35b-a3b-fp8-dotjson',
        destination: '/inference-api/models/qwen-qwen3-5-35b-a3b-fp8-dottxt',
        permanent: true,
      },
      {
        source: '/inference-api/models/qwen-qwen3-5-35b-a3b-fp8-dotjson.md',
        destination: '/inference-api/models/qwen-qwen3-5-35b-a3b-fp8-dottxt.md',
        permanent: true,
      },
      {
        source: '/inference-api/models/qwen-qwen3-5-397b-a17b',
        destination: '/inference-api/models/qwen-qwen3-5-397b-a17b-fp8',
        permanent: true,
      },
      {
        source: '/inference-api/models/qwen-qwen3-5-397b-a17b.md',
        destination: '/inference-api/models/qwen-qwen3-5-397b-a17b-fp8.md',
        permanent: true,
      },
      {
        source: '/inference-stack/deployment/first',
        destination: '/inference-stack/deployment/first-deployment',
        permanent: true,
      },
      {
        source: '/inference-stack/deployment/loading',
        destination: '/inference-stack/deployment/faster-model-loading',
        permanent: true,
      },
      {
        source: '/inference-stack/usage/active',
        destination: '/inference-stack/usage/active-monitoring',
        permanent: true,
      },

      // =====================================================
      // MISSING INDEX PAGES → redirect to first doc in section
      // =====================================================
      {
        source: '/control-layer/usage',
        destination: '/control-layer/usage/models-and-access',
        permanent: true,
      },
      {
        source: '/control-layer/reference',
        destination: '/control-layer/reference/configuration',
        permanent: true,
      },
      {
        source: '/control-layer/usage/admin',
        destination: '/control-layer/admin/model-sources',
        permanent: true,
      },
      {
        source: '/inference-stack/deployment',
        destination: '/inference-stack/deployment/first-deployment',
        permanent: true,
      },
      {
        source: '/inference-stack/usage',
        destination: '/inference-stack/usage/metrics',
        permanent: true,
      },

      // Old nested admin paths → new flat admin paths
      {
        source: '/control-layer/usage/admin/model-sources',
        destination: '/control-layer/admin/model-sources',
        permanent: true,
      },
      {
        source: '/control-layer/usage/admin/model-monitoring',
        destination: '/control-layer/admin/model-monitoring',
        permanent: true,
      },
      {
        source: '/control-layer/usage/admin/users-and-groups',
        destination: '/control-layer/how-to/users-and-groups',
        permanent: true,
      },

      // Old paths Google still crawls (CON-177)
      {
        source: '/control-layer/how-to/how-to/health-monitoring',
        destination: '/control-layer/how-to/health-monitoring',
        permanent: true,
      },
      {
        source: '/docs/control-layer/admin/users-and-groups',
        destination: '/control-layer/how-to/users-and-groups',
        permanent: true,
      },
      {
        source: '/docs/control-layer/admin/endpoints',
        destination: '/control-layer/how-to/endpoints',
        permanent: true,
      },
      {
        source: '/docs/control-layer/reference/configuration',
        destination: '/control-layer/reference/configuration',
        permanent: true,
      },
      {
        source: '/inference-api/guides/autobatcher',
        destination: '/inference-api/autobatcher',
        permanent: true,
      },
      {
        source: '/inference-api/guides/batch-api',
        destination: '/inference-api/batch-inference',
        permanent: true,
      },
      {
        source: '/control-layer/admin/users-and-groups',
        destination: '/control-layer/how-to/users-and-groups',
        permanent: true,
      },
      {
        source: '/inference-api/openclaw-setup',
        destination: '/inference-api/integrations/openclaw',
        permanent: true,
      },

      // RL data curation workbook became the HarborRL integration page
      {
        source: '/inference-api/rl-data-curation',
        destination: '/inference-api/integrations/harborrl',
        permanent: true,
      },
      {
        source: '/inference-api/rl-data-curation.md',
        destination: '/inference-api/integrations/harborrl.md',
        permanent: true,
      },
    ]
  },
}

export default nextConfig
