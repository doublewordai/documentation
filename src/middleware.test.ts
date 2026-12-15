import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { config, middleware } from "./middleware";

// Pull the CSP off the response middleware emits for a normal document request.
function cspFor(
  url = "https://docs.doubleword.ai/inference-api/api-reference",
): string {
  const res = middleware(new NextRequest(url));
  return res.headers.get("content-security-policy") ?? "";
}

// Return the directive (e.g. "connect-src ...") as a single trimmed string.
function directive(csp: string, name: string): string {
  return (
    csp
      .split(";")
      .map((d) => d.trim())
      .find((d) => d === name || d.startsWith(`${name} `)) ?? ""
  );
}

describe("CSP middleware", () => {
  it("allows the inference API host so Scalar's Test Request works", () => {
    // The OpenAPI spec's server is https://api.doubleword.ai/v1, so Scalar fires
    // its try-it fetch at that host from the browser. Without this entry the
    // request is blocked and the user sees "Failed to fetch".
    expect(directive(cspFor(), "connect-src")).toContain(
      "https://api.doubleword.ai",
    );
  });

  it("keeps the other connect-src allowances intact", () => {
    const connectSrc = directive(cspFor(), "connect-src");
    expect(connectSrc).toContain("'self'"); // PostHog via /ingest rewrite
    expect(connectSrc).toContain("https://app.doubleword.ai"); // SSO session check
    expect(connectSrc).toContain("https://status.doubleword.ai"); // StatusWidget
  });

  it("does not allowlist a font host — fonts stay self/data only", () => {
    // We fixed the Scalar font violation by disabling its default fonts, not by
    // opening font-src. Guard against a future regression that re-opens it.
    expect(directive(cspFor(), "font-src")).toBe("font-src 'self' data:");
  });

  it("emits a per-request nonce in script-src", () => {
    expect(cspFor()).toMatch(/script-src[^;]*'nonce-[^']+'/);
  });

  it("uses a unique nonce per response", () => {
    const first = cspFor().match(/'nonce-([^']+)'/)?.[1];
    const second = cspFor().match(/'nonce-([^']+)'/)?.[1];
    expect(first).toBeTruthy();
    expect(first).not.toBe(second);
  });
});

describe("middleware matcher", () => {
  const matches = (url: string) =>
    unstable_doesMiddlewareMatch({ config, nextConfig: {}, url });

  it("runs on documents and markdown routes", () => {
    expect(matches("/inference-api/integrations/openclaw")).toBe(true);
    expect(matches("/")).toBe(true);
    expect(matches("/inference-api/prompt-caching.md")).toBe(true);
  });

  it("skips share cards and image files so the CDN can cache them", () => {
    expect(matches("/og/openclaw-doubleword-integration.png")).toBe(false);
    expect(matches("/og/models/glm-5-3")).toBe(false);
    expect(matches("/logo-full-black.png")).toBe(false);
    expect(matches("/model-logos/zai.png")).toBe(false);
    expect(matches("/doubleword.svg")).toBe(false);
  });
});

describe("ZeroClick agent storefront", () => {
  const req = (url: string, accept?: string, method = "GET") =>
    middleware(
      new NextRequest(url, {
        method,
        headers: accept ? { accept } : {},
      }),
    );
  const rewrite = (res: Response) => res.headers.get("x-middleware-rewrite");

  it("allows the ZeroClick hosts in the CSP", () => {
    const csp = cspFor();
    expect(directive(csp, "script-src")).toContain("https://cdn.zeroclick.io");
    expect(directive(csp, "connect-src")).toContain("https://api.zeroclick.io");
    expect(directive(csp, "frame-src")).toContain("https://agents.doubleword.ai");
    expect(directive(csp, "img-src")).toContain("https://agents.doubleword.ai");
  });

  it("sets the storefront link header", () => {
    expect(req("https://docs.doubleword.ai/inference-api").headers.get("link")).toBe(
      '<https://agents.doubleword.ai/llms.txt?src=link-header>; rel="alternate"; type="text/plain"; title="llms.txt"',
    );
  });

  it("rewrites pages to llms.txt when markdown is preferred", () => {
    for (const accept of ["text/markdown", "text/markdown, text/html;q=0.9"]) {
      expect(rewrite(req("https://docs.doubleword.ai/inference-api/batch-inference", accept))).toBe(
        "https://docs.doubleword.ai/llms.txt",
      );
    }
  });

  it("leaves HTML, .md, llms.txt, API and non-GET requests alone", () => {
    const base = "https://docs.doubleword.ai";
    expect(rewrite(req(`${base}/inference-api`, "text/html,text/markdown"))).toBeNull();
    expect(rewrite(req(`${base}/inference-api`))).toBeNull();
    expect(rewrite(req(`${base}/inference-api/batch-inference.md`, "text/markdown"))).toBeNull();
    expect(rewrite(req(`${base}/llms.txt`, "text/markdown"))).toBeNull();
    expect(rewrite(req(`${base}/api/models`, "text/markdown"))).toBeNull();
    expect(rewrite(req(`${base}/inference-api`, "text/markdown", "POST"))).toBeNull();
  });
});
