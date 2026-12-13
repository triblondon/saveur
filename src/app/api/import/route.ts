/** Authenticated imports from a recipe URL or pasted text. */

import { NextResponse } from "next/server";
import { getCurrentUser, touchSession } from "@/lib/auth/current-user";
import { importRecipe } from "@/lib/import";
import { parseImportRequest } from "@/lib/validation";
import { routeErrorResponse, unauthorizedResponse } from "@/lib/api/route-helpers";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return unauthorizedResponse();
  }

  try {
    const payload = parseImportRequest(await request.json());
    const result = await importRecipe(payload, user.id);

    return touchSession(NextResponse.json(result, {
      status: result.status === "FAILED" ? 422 : 200
    }), user);
  } catch (error) {
    return routeErrorResponse(error, "Import failed");
  }
}
