import "server-only";
import { Prisma } from "@/src/generated/prisma/client";
import type { FieldErrors, FormState } from "./validation";

/**
 * Turns database errors into form feedback: unique-constraint clashes become a message on the
 * field that clashed; anything else is logged and reported without internals.
 */
export function dbErrorState(error: unknown, values: Record<string, unknown>, uniqueFields: Record<string, string>): FormState {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    const detail = JSON.stringify(error.meta ?? {});
    if (error.code === "P2002") {
      const fieldErrors: FieldErrors = {};
      for (const [field, message] of Object.entries(uniqueFields)) {
        const column = field.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
        if (detail.includes(`"${field}"`) || detail.includes(column)) fieldErrors[field] = [message];
      }
      return { ok: false, message: "Something with these details already exists.", fieldErrors, values };
    }
    if (error.code === "P2003") {
      return { ok: false, message: "A linked provider or category no longer exists. Reload the page and try again.", values };
    }
    if (error.code === "P2025") {
      return { ok: false, message: "This record was deleted by someone else. Go back to the list.", values };
    }
  }
  const text = error instanceof Error ? error.message : "";
  const check = /violates check constraint "([a-z_]+)"/.exec(text);
  if (check) return { ok: false, message: `The database rejected a value (${check[1].replace(/_/g, " ")}). Check the fields and save again.`, values };
  console.error("admin write failed", error);
  return { ok: false, message: "Saving failed because the database didn’t respond. Try again in a moment.", values };
}
