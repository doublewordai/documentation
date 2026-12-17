import { describe, expect, it } from "vitest";
import nextConfig from "./next.config";

describe("model page redirects", () => {
  it("preserves model pages whose canonical slug now comes from the API alias", async () => {
    const redirects = await nextConfig.redirects?.();

    expect(redirects).toEqual(
      expect.arrayContaining([
        {
          source: "/inference-api/models/qwen-qwen3-5-9b-dotjson",
          destination: "/inference-api/models/qwen-qwen3-5-9b-dottxt",
          permanent: true,
        },
        {
          source: "/inference-api/models/qwen-qwen3-5-9b-dotjson.md",
          destination: "/inference-api/models/qwen-qwen3-5-9b-dottxt.md",
          permanent: true,
        },
        {
          source: "/inference-api/models/qwen-qwen3-5-35b-a3b-fp8-dotjson",
          destination:
            "/inference-api/models/qwen-qwen3-5-35b-a3b-fp8-dottxt",
          permanent: true,
        },
        {
          source:
            "/inference-api/models/qwen-qwen3-5-35b-a3b-fp8-dotjson.md",
          destination:
            "/inference-api/models/qwen-qwen3-5-35b-a3b-fp8-dottxt.md",
          permanent: true,
        },
        {
          source: "/inference-api/models/qwen-qwen3-5-397b-a17b",
          destination: "/inference-api/models/qwen-qwen3-5-397b-a17b-fp8",
          permanent: true,
        },
        {
          source: "/inference-api/models/qwen-qwen3-5-397b-a17b.md",
          destination:
            "/inference-api/models/qwen-qwen3-5-397b-a17b-fp8.md",
          permanent: true,
        },
      ]),
    );
  });
});

describe("HarborRL redirects", () => {
  it("sends the old RL data curation workbook URL to the integration page", async () => {
    const redirects = await nextConfig.redirects?.();

    expect(redirects).toEqual(
      expect.arrayContaining([
        {
          source: "/inference-api/rl-data-curation",
          destination: "/inference-api/integrations/harborrl",
          permanent: true,
        },
        {
          source: "/inference-api/rl-data-curation.md",
          destination: "/inference-api/integrations/harborrl.md",
          permanent: true,
        },
      ]),
    );
  });
});

describe("redirects", () => {
  it("never point at another redirect's source (CON-177)", async () => {
    const redirects = (await nextConfig.redirects?.()) ?? [];
    const sources = new Set(redirects.map((r) => r.source));

    const chained = redirects.filter((r) => sources.has(r.destination));
    expect(chained).toEqual([]);
  });
});
