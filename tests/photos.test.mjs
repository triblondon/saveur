/** Recipe photos from JavaScript cookbooks and reimports. */

import test from "node:test";
import assert from "node:assert/strict";
import { fetchRecipeMirror } from "../src/lib/import/mirror.ts";
import { updateRecipeFromDraft } from "../src/lib/store-shared.ts";

const source = "https://example.org/recipes/bean-stew";

// The Markdown response omitted the dish photo on pages rendered with JavaScript.
test("the mirror supplies the page photo alongside Markdown containing only ingredient images", async t => {
  const content = "![Beans](/beans.jpg)";
  const metadata = { "og:image": "/stew.jpg", "twitter:image": "/small.jpg" };
  const request = t.mock.method(globalThis, "fetch", async () => Response.json({ data: { content, metadata } }));
  assert.deepEqual(await fetchRecipeMirror(source), { markdown: content, photo: "https://example.org/stew.jpg" });
  assert.equal(request.mock.calls[0].arguments[1].headers.accept, "application/json");
});

test("the mirror skips invalid image schemes and keeps the published URL", async t => {
  const photo = "https://images.example.org/stew-x200.jpg?size=large";
  const metadata = { "og:image": "data:,invalid", "twitter:image": photo };
  t.mock.method(globalThis, "fetch", async () => Response.json({ data: { metadata } }));
  assert.equal((await fetchRecipeMirror(source)).photo, photo);
});

// Reimports replaced the previous photo with null when the model found no image.
test("reimport without a photo keeps the saved photo", () => {
  const draft = {
    title: "Bean stew", heroPhotoUrl: null, tags: [], ingredients: [], prepTasks: [], cookSteps: [], warnings: []
  };
  const updated = updateRecipeFromDraft({ heroPhotoUrl: "/stew.jpg" }, { draft, sourceUrl: source });
  assert.equal(updated.heroPhotoUrl, "/stew.jpg");
});
