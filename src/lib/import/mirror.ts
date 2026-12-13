/** Rendered recipe text and social preview images from Jina Reader. */

/** Check the JSON structure before reading fields from the mirror. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Read the page's preview image even when the Markdown omits it. */
function getPreviewPhoto(metadata: unknown, source: URL): string | null {
  if (!isRecord(metadata)) return null;
  for (const key of ["og:image:secure_url", "og:image", "twitter:image", "twitter:image:src"]) {
    const value = metadata[key];
    if (typeof value !== "string" || !value.trim() || !URL.canParse(value, source)) continue;
    const image = new URL(value, source);
    if (image.protocol === "https:" || image.protocol === "http:") return image.href;
  }
  return null;
}

/** Fetch text and metadata together, allowing imports to continue if rendering fails. */
export async function fetchRecipeMirror(url: string) {
  try {
    const source = new URL(url);
    const response = await fetch(`https://r.jina.ai/${source.href}`, {
      signal: AbortSignal.timeout(20_000),
      headers: {
        accept: "application/json",
        "user-agent": "SaveurBot/0.1 (+https://example.local)"
      }
    });
    if (!response.ok) return null;

    const result: unknown = await response.json();
    if (!isRecord(result) || !isRecord(result.data)) return null;
    const { content, metadata } = result.data;
    return {
      markdown: typeof content === "string" ? content.trim() : "",
      photo: getPreviewPhoto(metadata, source)
    };
  } catch {
    return null;
  }
}
