// Prototype-only: "Lubin Saved Memories" — personal, non-clinical moments a person
// asked Lubin to keep. Scores, prescriptions and documents live in their own
// Passport tabs; a memory may link there via `related`. Browser-local.
import { canSaveMemories, hasCareConsent, isMemoryGuest } from "@/lib/privacy/consent";
export type SavedKind = "chat" | "tip" | "support" | "note";

export type RelatedTab = "progress" | "medications" | "records" | "visits";

export type SavedItem = {
  id: string;
  kind: SavedKind;
  title: string;
  summary: string;
  source: string;
  savedAt: number;
  pinned?: boolean;
  highlights?: string[];
  /** Plain step-by-step instructions, shown as "How to do it". */
  steps?: string[];
  /** One line on when this helps. */
  whenToUse?: string;
  related?: { tab: RelatedTab; label: string };
  /** True once she has saved her own edit of the words. */
  editedByYou?: boolean;
  bringUpInChats?: boolean;
};

export const SAVED_KIND_LABELS: Record<SavedKind, string> = {
  chat: "Chat moments",
  tip: "Helpful tips",
  support: "Support contacts",
  note: "Notes to self",
};

export const SAVED_KIND_SINGULAR: Record<SavedKind, string> = {
  chat: "Chat moment",
  tip: "Helpful tip",
  support: "Support contact",
  note: "Note to self",
};

const PERSONS_OWN_SOURCE = "Written by you";

/** The line shown under a memory's title. Once she edits it, the words are hers. */
export function sourceLabel(item: SavedItem): string {
  if (!item.editedByYou || item.source === PERSONS_OWN_SOURCE) return item.source;
  return `${item.source}, edited by you`;
}

const KEY = "lubin.passport.memories.v1";
const EVENT = "lubin:passport:saved";
const day = 86_400_000;

/** Older browser-local entries may have missing or string dates. Never invent a date. */
export function memorySavedDate(value: unknown): Date | null {
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (value === "") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function sampleSavedItems(now = Date.now()): SavedItem[] {
  return [
    {
      id: "m-chat-1",
      kind: "chat",
      title: "Sunday nights feel heavier",
      summary: "You noticed stress builds before the work week, and that naming it helped it feel smaller.",
      source: "Chat with Lubin",
      savedAt: now - day,
      pinned: true,
      highlights: ["Stress peaks on Sunday evenings", "Naming the feeling made it easier"],
      related: { tab: "progress", label: "See your mood check in Progress" },
    },
    {
      id: "m-tip-1",
      kind: "tip",
      title: "4-7-8 breathing before bed",
      summary: "Breathe in for 4, hold for 7, out for 8. Repeat four times when your mind won't settle.",
      source: "Tip from Lubin",
      savedAt: now - 3 * day,
      steps: [
        "Sit up or lie down comfortably. Rest the tip of your tongue just behind your top front teeth.",
        "Breathe out fully through your mouth.",
        "Close your mouth and breathe in quietly through your nose while you count to 4.",
        "Hold your breath while you count to 7.",
        "Breathe out slowly through your mouth, making a soft whoosh, while you count to 8.",
        "That is one round. Do 4 rounds, then breathe normally.",
      ],
      whenToUse: "In bed when your mind is racing, or any time you feel tense. If you feel dizzy, stop and breathe normally.",
    },
    {
      id: "m-support-1",
      kind: "support",
      title: "Sleep support near you",
      summary: "A list of providers who help with trouble falling asleep, saved for when you're ready.",
      source: "Find support",
      savedAt: now - 8 * day,
    },
    {
      id: "m-note-1",
      kind: "note",
      title: "Question for Dr. Reyes",
      summary: "Can I take my medication at night instead of the morning?",
      source: "Written by you",
      savedAt: now - 10 * day,
    },
  ];
}

export function loadSavedItems(): SavedItem[] {
  if (typeof window === "undefined" || isMemoryGuest()) return [];
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      // Fill in guidance added to the sample tips after a copy was stored.
      const samples = new Map(sampleSavedItems().map((s) => [s.id, s]));
      const stored = (JSON.parse(raw) as SavedItem[]).filter((i) => i.id !== "m-tip-2");
      if (stored.length !== (JSON.parse(raw) as SavedItem[]).length) localStorage.setItem(KEY, JSON.stringify(stored));
      return stored.map((i) => {
        const s = samples.get(i.id);
        // Never re-inject Lubin's original wording into a copy she has edited.
        const next = s && !i.steps && s.steps && !i.editedByYou ? { ...i, steps: s.steps, whenToUse: s.whenToUse } : i;
        // The old "mention at next visit" line is now an explicit button.
        return next.highlights
          ? { ...next, highlights: next.highlights.filter((h) => h !== "Worth mentioning at your next visit") }
          : next;
      });
    }
  } catch {}
  if (!canSaveMemories()) return [];
  const seed = sampleSavedItems();
  localStorage.setItem(KEY, JSON.stringify(seed));
  return seed;
}

function write(items: SavedItem[]) {
  localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(EVENT));
}

export function saveToPassport(item: Omit<SavedItem, "id" | "savedAt">): SavedItem {
  if (!canSaveMemories()) throw new Error("Turn on saving and sign in to save memories.");
  const next: SavedItem = { ...item, highlights: (item.highlights ?? []).filter((point) => point.trim()).slice(0, 3), bringUpInChats: true, id: `s-${crypto.randomUUID()}`, savedAt: Date.now() };
  write([next, ...loadSavedItems()]);
  return next;
}

export function removeSavedItem(id: string) {
  write(loadSavedItems().filter((i) => i.id !== id));
  localStorage.setItem(VISIT_KEY, JSON.stringify(loadVisitQuestions().filter((q) => q.memoryId !== id)));
}

export function setMemoryRecall(id: string, enabled: boolean) {
  write(loadSavedItems().map((item) => item.id === id ? { ...item, bringUpInChats: enabled } : item));
}

export function canRecallMemory(item: SavedItem): boolean {
  return !isMemoryGuest() && hasCareConsent() && item.bringUpInChats !== false;
}

export function togglePinned(id: string) {
  write(loadSavedItems().map((i) => (i.id === id ? { ...i, pinned: !i.pinned } : i)));
}

export function subscribeSavedItems(cb: () => void) {
  window.addEventListener(EVENT, cb);
  const onStorage = (e: StorageEvent) => e.key === KEY && cb();
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", onStorage);
  };
}

// Saving an edit replaces the stored words completely; no earlier version is kept.
export function updateSavedItem(id: string, patch: Pick<SavedItem, "title" | "summary"> & { highlights?: string[] }) {
  write(loadSavedItems().map((i) => (i.id === id ? { ...i, ...patch, editedByYou: true } : i)));
  // A question she already added for her next visit must not keep the old wording.
  const questions = loadVisitQuestions();
  if (questions.some((q) => q.memoryId === id)) {
    localStorage.setItem(
      VISIT_KEY,
      JSON.stringify(questions.map((q) => (q.memoryId === id ? { ...q, text: patch.title } : q))),
    );
  }
}

// Questions the patient chose to bring to their next visit. Browser-local only;
// nothing reaches a provider unless the patient adds it here herself.
const VISIT_KEY = "lubin.passport.visit-questions.v1";
export type VisitQuestion = { memoryId: string; text: string; addedAt: number };

export function loadVisitQuestions(): VisitQuestion[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(VISIT_KEY) ?? "[]") as VisitQuestion[]; } catch { return []; }
}

export function isInVisitQuestions(memoryId: string) {
  return loadVisitQuestions().some((q) => q.memoryId === memoryId);
}

export function toggleVisitQuestion(item: SavedItem): boolean {
  const list = loadVisitQuestions();
  const has = list.some((q) => q.memoryId === item.id);
  const next = has ? list.filter((q) => q.memoryId !== item.id) : [...list, { memoryId: item.id, text: item.title, addedAt: Date.now() }];
  localStorage.setItem(VISIT_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(EVENT));
  return !has;
}
