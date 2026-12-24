import { notFound } from "next/navigation";
import { z } from "zod";

/** Reads a record id from the address. Anything else is "not found". */
export async function requireIdParam(params: Promise<{ id: string }>) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  return id;
}
