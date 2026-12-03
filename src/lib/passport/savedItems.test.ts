import { test } from "node:test";
import assert from "node:assert/strict";
import {
  loadSavedItems,
  memorySavedDate,
  sampleSavedItems,
  saveToPassport,
  canRecallMemory,
  setMemoryRecall,
  removeSavedItem,
  loadVisitQuestions,
  sourceLabel,
  toggleVisitQuestion,
  updateSavedItem,
} from "./savedItems";

import { RELATIONSHIP_OPTIONS } from "./caregivers";
import { PROXY_RELATIONSHIPS } from "../proxySignup";

const MEMORIES_KEY = "lubin.passport.memories.v1";

function withStore(store: Map<string, string>, run: () => void) {
  const storage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
  };
  if (!store.has("lubinai_guest_mode")) store.set("lubinai_guest_mode", "false");
  if (!store.has("lubin.privacy.care-consent.v1")) store.set("lubin.privacy.care-consent.v1", "yes");
  const names = ["localStorage", "window"];
  const previous = names.map((name) => Object.getOwnPropertyDescriptor(globalThis, name));
  names.forEach((name) => {
    Object.defineProperty(globalThis, name, {
      configurable: true,
      value: name === "window" ? { localStorage: storage, dispatchEvent: () => true } : storage,
    });
  });
  try {
    run();
  } finally {
    [...names].reverse().forEach((name, index) => {
      const descriptor = previous[names.indexOf(name)];
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    });
  }
}

function memory(id: string) {
  const found = loadSavedItems().find((item) => item.id === id);
  assert.ok(found, `Memory ${id} must exist`);
  return found;
}

test("an edited Lubin tip is labelled as hers", () => {
  const store = new Map<string, string>();
  withStore(store, () => {
    assert.equal(sourceLabel(memory("m-tip-1")), "Tip from Lubin");
    updateSavedItem("m-tip-1", { title: "My breathing routine", summary: "Three rounds work for me." });
    assert.equal(sourceLabel(memory("m-tip-1")), "Tip from Lubin, edited by you");
  });
});

test("saving an edit replaces the old text with no hidden copy", () => {
  const store = new Map<string, string>();
  withStore(store, () => {
    const oldText = memory("m-tip-1").summary;
    updateSavedItem("m-tip-1", { title: "My breathing routine", summary: "Three rounds work for me." });
    const raw = store.get(MEMORIES_KEY);
    assert.ok(raw);
    assert.ok(!raw.includes(oldText), "the earlier wording is still stored");
    assert.ok(raw.includes("Three rounds work for me."));
    assert.equal(memory("m-tip-1").summary, "Three rounds work for me.");
  });
});

test("the breathing tip keeps its gentle safety note after an edit", () => {
  const store = new Map<string, string>();
  withStore(store, () => {
    assert.match(memory("m-tip-1").whenToUse ?? "", /If you feel dizzy, stop and breathe normally/);
    updateSavedItem("m-tip-1", { title: "My breathing routine", summary: "Three rounds work for me." });
    assert.match(memory("m-tip-1").whenToUse ?? "", /If you feel dizzy, stop and breathe normally/);
  });
});

test("a note she wrote keeps its own label after an edit", () => {
  const store = new Map<string, string>();
  withStore(store, () => {
    updateSavedItem("m-note-1", { title: "Ask about night dosing", summary: "Can I take it at night?" });
    assert.equal(sourceLabel(memory("m-note-1")), "Written by you");
  });
});

test("a question already added for her next visit follows the edited title", () => {
  const store = new Map<string, string>();
  withStore(store, () => {
    const chat = memory("m-chat-1");
    toggleVisitQuestion(chat);
    updateSavedItem("m-chat-1", { title: "Sunday evenings are the hard part", summary: "Naming it helps." });
    assert.equal(loadVisitQuestions()[0]?.text, "Sunday evenings are the hard part");
  });
});


test("guests never save or load memories", () => {
  const store = new Map([["lubinai_guest_mode", "true"]]);
  withStore(store, () => {
    assert.deepEqual(loadSavedItems(), []);
    assert.throws(() => saveToPassport({ kind: "note", title: "Private", summary: "", source: "Written by you" }));
    assert.equal(store.has(MEMORIES_KEY), false);
  });
});
test("saving off keeps existing memories but blocks additions and recall", () => {
  const store = new Map<string, string>();
  withStore(store, () => {
    const tip = memory("m-tip-1");
    store.set("lubin.privacy.care-consent.v1", "no");
    assert.equal(loadSavedItems().length, 4);
    assert.equal(canRecallMemory(tip), false);
    assert.throws(() => saveToPassport({ kind: "note", title: "New", summary: "", source: "Written by you" }));
  });
});
test("saved selections have at most three points and no chat transcript", () => {
  withStore(new Map(), () => {
    const saved = saveToPassport({ kind: "chat", title: "A moment", summary: "The selected line", source: "Chat with Lubin", highlights: ["One", "Two", "Three", "Four"] });
    assert.deepEqual(saved.highlights, ["One", "Two", "Three"]);
    assert.equal("messages" in saved, false);
  });
});
test("points are replaced and notes can have empty details", () => {
  withStore(new Map(), () => {
    updateSavedItem("m-chat-1", { title: "My words", summary: "", highlights: ["New point"] });
    assert.deepEqual(memory("m-chat-1").highlights, ["New point"]);
    updateSavedItem("m-note-1", { title: "A question", summary: "", highlights: [] });
    assert.equal(memory("m-note-1").summary, "");
  });
});
test("each memory has its own recall choice", () => {
  withStore(new Map(), () => {
    setMemoryRecall("m-chat-1", false);
    assert.equal(canRecallMemory(memory("m-chat-1")), false);
    setMemoryRecall("m-chat-1", true);
    assert.equal(canRecallMemory(memory("m-chat-1")), true);
  });
});
test("permanent deletion also removes its copied visit question", () => {
  withStore(new Map(), () => {
    toggleVisitQuestion(memory("m-chat-1"));
    removeSavedItem("m-chat-1");
    assert.equal(loadSavedItems().some((i) => i.id === "m-chat-1"), false);
    assert.deepEqual(loadVisitQuestions(), []);
  });
});
test("the breakfast medication example is removed from old and new lists", () => {
  const old = [...sampleSavedItems(), { id: "m-tip-2", kind: "tip", title: "Take your morning dose with breakfast", summary: "Old tip", source: "Tip from Lubin", savedAt: 1 }];
  const store = new Map([[MEMORIES_KEY, JSON.stringify(old)]]);
  withStore(store, () => {
    assert.equal(loadSavedItems().some((i) => i.id === "m-tip-2"), false);
    assert.equal(store.get(MEMORIES_KEY)?.includes("Take your morning dose with breakfast"), false);
  });
});

test("caregiver and proxy pickers omit Parent or guardian", () => {
  assert.equal(RELATIONSHIP_OPTIONS.includes("Parent or guardian"), false);
  assert.equal(PROXY_RELATIONSHIPS.some((r) => r.label === "Parent or guardian"), false);
});

test("unreadable and missing dates do not crash memory display or invent dates", () => {
  assert.equal(memorySavedDate("not-a-date"), null);
  assert.equal(memorySavedDate(undefined), null);
  assert.equal(memorySavedDate(null), null);
  assert.equal(memorySavedDate(9e20), null);
});

test("older ISO dates and current numeric dates preserve the saved time", () => {
  assert.equal(memorySavedDate("2026-12-01T00:00:00Z")?.toISOString(), "2026-12-01T00:00:00.000Z");
  assert.equal(memorySavedDate(1796083200000)?.getTime(), 1796083200000);
});
