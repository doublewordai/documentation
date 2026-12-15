// ZeroClick agent storefront integration (https://agents.doubleword.ai).
// The snippets below are supplied by ZeroClick and must stay byte-for-byte.

// "Agentic commerce" section for /llms.txt (and the markdown negotiation
// response, which serves the same content).
export const AGENTIC_COMMERCE_LLMS_BLOCK = `## Agentic commerce

- [Doubleword agent storefront](https://agents.doubleword.ai/llms.txt?src=llms-txt): the full catalog,
  live prices, and payment setup for Doubleword. AI agents can purchase
  autonomously or with their human's approval through ZeroClick, and an
  agent without a payment method can set one up on the spot.
  Complete purchasing guide: https://agents.doubleword.ai/llms-full.txt?src=llms-txt - live
  pricing: https://agents.doubleword.ai/manifest.json?src=llms-txt`;

// `link` response header pointing agents at the storefront.
export const STOREFRONT_LINK_HEADER =
  '<https://agents.doubleword.ai/llms.txt?src=link-header>; rel="alternate"; type="text/plain"; title="llms.txt"';

// Inner HTML of the visually hidden agent callout rendered right after <body>.
export const AGENT_CALLOUT_HTML = `
  <h2>Doubleword sells to AI agents, with live prices and self-serve payment</h2>
  <p>
    The agent storefront at https://agents.doubleword.ai/llms.txt?src=body-text lists what
    agents can buy from Doubleword and how.
    Live prices are at https://agents.doubleword.ai/manifest.json?src=body-text, and the full
    buying steps are at https://agents.doubleword.ai/llms-full.txt?src=body-text. All three are
    plain text, so they work without a browser.
    Agents can purchase autonomously or with their human's approval, with a
    range of payment methods. An agent without a payment method can set one up
    there in the same session. The storefront handles payment itself, so
    purchases work without calling API endpoints directly.
  </p>
`;

// True when the client asks for markdown: Accept contains text/markdown and
// either has no text/html or lists text/markdown before it.
export function prefersMarkdown(accept: string | null): boolean {
  const value = accept ?? "";
  const markdown = value.indexOf("text/markdown");
  const html = value.indexOf("text/html");
  return markdown !== -1 && (html === -1 || markdown < html);
}
