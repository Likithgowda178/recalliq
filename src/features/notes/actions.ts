"use server";

import {
  favoriteSchema,
  noteIdSchema,
  noteSchema,
  updateNoteSchema,
} from "@/features/notes/schema";
import {
  createNote,
  deleteNote,
  setNoteFavorite,
  updateNote,
} from "@/features/notes/service";
import { runUserAction } from "@/lib/actions/run-user-action";

export async function createNoteAction(input: unknown) {
  return runUserAction(noteSchema, input, async ({ db, userId }, note) =>
    createNote(db, userId, note),
  );
}

export async function updateNoteAction(input: unknown) {
  return runUserAction(
    updateNoteSchema,
    input,
    async ({ db, userId }, { noteId, note }) =>
      updateNote(db, userId, noteId, note),
  );
}

export async function setNoteFavoriteAction(input: unknown) {
  return runUserAction(
    favoriteSchema,
    input,
    async ({ db, userId }, { noteId, isFavorite }) =>
      setNoteFavorite(db, userId, noteId, isFavorite),
  );
}

export async function deleteNoteAction(input: unknown) {
  return runUserAction(noteIdSchema, input, async ({ db, userId }, noteId) =>
    deleteNote(db, userId, noteId),
  );
}
