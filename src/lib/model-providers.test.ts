import { describe, expect, it } from "vitest";
import { getContextWindow, getModelProvider } from "./model-providers";

describe("getModelProvider", () => {
  it("maps known providers to a display name and logo, case-insensitively", () => {
    expect(getModelProvider("zai")).toEqual({ name: "Z.ai", logo: "/model-logos/zai.png" });
    expect(getModelProvider("Alibaba")).toEqual({ name: "Alibaba", logo: "/model-logos/alibaba.png" });
  });

  it("keeps unknown providers by name, without a logo", () => {
    expect(getModelProvider("NewLab")).toEqual({ name: "NewLab" });
    expect(getModelProvider(undefined)).toBeNull();
  });
});

describe("getContextWindow", () => {
  it("reads the context window from a description", () => {
    expect(getContextWindow("a **262K-token context window** and tool use")).toBe("262K");
    expect(getContextWindow("It provides a 1M-token context window")).toBe("1M");
    expect(getContextWindow("with a one-million-token context window")).toBe("1M");
  });

  it("returns null when none is stated", () => {
    expect(getContextWindow("A fast vision model.")).toBeNull();
    expect(getContextWindow(undefined)).toBeNull();
  });
});
