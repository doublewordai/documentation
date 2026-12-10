import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getModelArtifact, getModelArtifacts } from "@/lib/model-artifacts";
import { getContextWindow, getModelProvider } from "@/lib/model-providers";

// Share card (og:image) for each generated model page, e.g. /og/models/recursivesi-flint.
// Built from the models API like the pages themselves, so new models get a card automatically.

export const revalidate = 300;

export async function generateStaticParams() {
  return (await getModelArtifacts()).map((artifact) => ({ slug: artifact.slug }));
}

const CAPABILITY_LABELS: Record<string, string> = {
  reasoning: "Reasoning",
  vision: "Vision",
  enhanced_structured_generation: "Structured output",
};

const CORAL = "#FF6767";

function font(file: string) {
  return readFile(join(process.cwd(), "src/assets/fonts", file));
}

// Inline images as data URIs: Satori won't fetch from the server's own host, and reading from disk avoids a round trip.
async function publicImage(path: string) {
  const data = await readFile(join(process.cwd(), "public", path));
  return `data:image/png;base64,${data.toString("base64")}`;
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const model = await getModelArtifact(slug);
  if (!model) return new Response("Not found", { status: 404 });

  const provider = getModelProvider(model.providerName);
  const context = getContextWindow(model.description);
  const capabilities = model.capabilities.map((c) => CAPABILITY_LABELS[c]).filter(Boolean);
  // ponytail: length-based sizing, Satori can't measure text; tune the 0.56 if long names clip.
  const nameSize = Math.min(104, Math.floor(1040 / (model.name.length * 0.56)));

  const [regular, medium, mono, logo, wordmark] = await Promise.all([
    font("space-grotesk-400.woff"),
    font("space-grotesk-500.woff"),
    font("jetbrains-mono-400.woff"),
    provider?.logo ? publicImage(provider.logo) : null,
    publicImage("logo-full-white.png"),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 80px",
          background: "#111",
          color: "#fff",
          fontFamily: "Space Grotesk",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} width={120} height={120} style={{ borderRadius: 28 }} alt="" />
          ) : (
            <div
              style={{
                width: 120,
                height: 120,
                borderRadius: 28,
                background: CORAL,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 64,
                fontWeight: 500,
              }}
            >
              {(provider?.name || model.name).charAt(0).toUpperCase()}
            </div>
          )}
          <div style={{ fontSize: 22, color: CORAL, letterSpacing: 3, textTransform: "uppercase" }}>
            {`Model · ${model.type}`}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: nameSize, fontWeight: 500, letterSpacing: -3, lineHeight: 1 }}>{model.name}</div>
          <div style={{ display: "flex", fontSize: 28, marginTop: 20, color: "rgba(255,255,255,.6)" }}>
            {provider && <span style={{ marginRight: 16 }}>{`by ${provider.name} ·`}</span>}
            <span style={{ fontFamily: "JetBrains Mono", fontSize: 26 }}>{model.id}</span>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 40 }}>
            {context && (
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: 44, fontWeight: 500 }}>{context}</span>
                <span style={{ fontSize: 20, letterSpacing: 2, color: "rgba(255,255,255,.55)" }}>CONTEXT</span>
              </div>
            )}
            <div style={{ display: "flex", gap: 12 }}>
              {capabilities.map((label) => (
                <span
                  key={label}
                  style={{
                    fontSize: 22,
                    padding: "8px 18px",
                    borderRadius: 999,
                    border: "2px solid rgba(255,255,255,.25)",
                  }}
                >
                  {label}
                </span>
              ))}
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={wordmark} width={137} height={30} alt="" />
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Space Grotesk", data: regular, weight: 400 },
        { name: "Space Grotesk", data: medium, weight: 500 },
        { name: "JetBrains Mono", data: mono, weight: 400 },
      ],
    },
  );
}
