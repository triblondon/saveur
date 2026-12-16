/** Recipe imports from pasted text and web pages using a temporary file store. */

import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { parseImportRequest } from "../src/lib/validation.ts";

const text = "Toast\n1 slice of bread\nToast until golden.";
const url = "https://example.org/toast";

test("imports require one non-empty source and a collection", () => {
  for (const source of [{}, { text: " \n" }, { url, text }, { text: "a".repeat(32001) }]) {
    assert.throws(() => parseImportRequest({ collectionId: "book", ...source }), /Validation failed/);
  }
  assert.throws(() => parseImportRequest({ text }), /Validation failed/);
});

// The warning length limit rejected usable recipes before Saveur could save them.
test("only URL imports use search and snapshots, and long warnings still allow import", async t => {
  const dir = mkdtempSync(join(tmpdir(), "recipe-import-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  t.mock.method(process, "cwd", () => dir);
  delete process.env.DATABASE_URL;
  process.env.OPENAI_API_KEY = "test";
  const { importRecipe } = await import("../src/lib/import/index.ts");
  const { createUser, ensureDefaultCollectionForUser } = await import("../src/lib/store.ts");
  const user = await createUser({ name: "Pat", email: "pat@example.org", passwordHash: "test" });
  const { id: collectionId } = await ensureDefaultCollectionForUser(user.id);
  const prompt = "Use short steps";
  const warnings = ["No photo", "Missing quantities for " + "toppings, ".repeat(24) + "and butter."];
  const requests = [];
  const fetch = t.mock.method(globalThis, "fetch", async (target, options) => {
    if (target === url) return new Response("<p>Toast</p>", { headers: { "content-type": "text/html" } });
    if (target === "https://r.jina.ai/" + url) return Response.json({ data: { content: text } });
    assert.equal(target, "https://api.openai.com/v1/responses");
    const body = JSON.parse(options.body);
    requests.push(body);
    return Response.json({ output_text: JSON.stringify({
      title: "Toast", description: null, heroPhotoUrl: null, servingCount: 1, timeRequiredMinutes: 2,
      tags: [], sourceType: body.tools.length ? "URL" : "MANUAL", sourceRef: body.tools.length ? url : "",
      importPrompt: null, importRunId: null, warnings: body.tools.length ? warnings : [], prepTasks: [],
      ingredients: [{ name: "Bread", quantityText: "1", quantityValue: 1, quantityMin: null,
        quantityMax: null, unit: "UNIT", isWholeItem: true, optional: false, isPantryItem: false }],
      cookSteps: [{ instruction: "Toast bread", detail: null, sourceIngredients: ["Bread"], timerSeconds: null }],
      confidence: { title: 1, ingredients: 1, cookSteps: 1, overall: 1 }
    }) });
  });

  await importRecipe(parseImportRequest({ text, collectionId, prompt }), user.id);
  assert.equal(fetch.mock.callCount(), 1);
  assert.deepEqual(requests[0].tools, []);
  assert.ok(requests[0].input[1].content.includes(text));
  assert.ok(requests[0].input[1].content.includes(prompt));

  const result = await importRecipe(parseImportRequest({ url, collectionId }), user.id);
  assert.equal(result.usable, true);
  assert.equal(result.status, "PARTIAL");
  assert.deepEqual(result.warnings, warnings);
  assert.ok(requests[1].tools.length);
  assert.ok(requests[1].input[1].content.includes("<p>Toast</p>"));
  const data = JSON.parse(readFileSync(join(dir, "data/store.json"), "utf8"));
  const pasted = data.recipes.find(recipe => recipe.sourceType === "MANUAL");
  assert.equal(pasted.collectionId, collectionId);
  assert.equal(pasted.sourceRef, "");
  assert.equal(pasted.importPrompt, prompt);
  assert.equal(data.importRuns.find(run => run.id === pasted.importRunId).snapshotId, null);
  assert.equal(data.recipes.find(recipe => recipe.sourceType === "URL").sourceRef, url);
  assert.deepEqual(data.importRuns.find(run => run.id === result.importRunId).warnings, warnings);
  assert.deepEqual(data.sourceSnapshots.map(snapshot => snapshot.sourceUrl), [url]);
});
