import { Children, isValidElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { sanityFetch } from "@/sanity/lib/client";
import DocPage from "./page";

vi.mock("@/sanity/lib/client", () => ({ sanityFetch: vi.fn() }));

describe("documentation JSON-LD", () => {
  it.each([
    'A "quoted" title & description',
    '</ScRiPt><script>alert("xss")</script><!--<img src=x onerror=alert(1)>',
  ])("keeps metadata as valid inert JSON: %s", async (text) => {
    vi.mocked(sanityFetch).mockResolvedValue({
      title: text,
      description: text,
      product: { name: "Example product" },
    });

    const page = await DocPage({
      params: Promise.resolve({
        product: "inference-api",
        slug: ["integrations", "agno"],
      }),
    });
    // Parse the server-rendered script as HTML, as a crawler or browser does.
    const scripts = Children.toArray(page.props.children).filter(
      (child) => isValidElement(child) && child.type === "script",
    );
    const container = document.createElement("div");
    container.innerHTML = renderToStaticMarkup(<>{scripts}</>);

    expect(container.children).toHaveLength(1);
    const script = container.querySelector('script[type="application/ld+json"]');
    expect(script).not.toBeNull();
    expect(script!.textContent).not.toContain("<");
    expect(JSON.parse(script!.textContent!)).toMatchObject({
      "@type": "TechArticle",
      headline: text,
      description: text,
      url: "https://docs.doubleword.ai/inference-api/integrations/agno",
    });
  });
});
