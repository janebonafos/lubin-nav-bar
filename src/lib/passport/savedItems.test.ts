import { test } from "node:test";
import assert from "node:assert/strict";
import {
  loadSavedItems,
  loadVisitQuestions,
  sourceLabel,
  toggleVisitQuestion,
  updateSavedItem,
} from "./savedItems";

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
  return loadSavedItems().find((item) => item.id === id);
}

test("an edited Lubin tip is labelled as hers", () => {
  const store = new Map<string, string>();
  withStore(store, () => {
    assert.equal(sourceLabel(memory("m-tip-1")!), "Tip from Lubin");
    updateSavedItem("m-tip-1", { title: "My breathing routine", summary: "Three rounds work for me." });
    assert.equal(sourceLabel(memory("m-tip-1")!), "Tip from Lubin, edited by you");
  });
});

test("saving an edit replaces the old text with no hidden copy", () => {
  const store = new Map<string, string>();
  withStore(store, () => {
    const oldText = memory("m-tip-1")!.summary;
    updateSavedItem("m-tip-1", { title: "My breathing routine", summary: "Three rounds work for me." });
    const raw = store.get(MEMORIES_KEY)!;
    assert.ok(!raw.includes(oldText), "the earlier wording is still stored");
    assert.ok(raw.includes("Three rounds work for me."));
    assert.equal(memory("m-tip-1")!.summary, "Three rounds work for me.");
  });
});

test("the breathing tip keeps its gentle safety note after an edit", () => {
  const store = new Map<string, string>();
  withStore(store, () => {
    assert.match(memory("m-tip-1")!.whenToUse ?? "", /If you feel dizzy, stop and breathe normally/);
    updateSavedItem("m-tip-1", { title: "My breathing routine", summary: "Three rounds work for me." });
    assert.match(memory("m-tip-1")!.whenToUse ?? "", /If you feel dizzy, stop and breathe normally/);
  });
});

test("a note she wrote keeps its own label after an edit", () => {
  const store = new Map<string, string>();
  withStore(store, () => {
    updateSavedItem("m-note-1", { title: "Ask about night dosing", summary: "Can I take it at night?" });
    assert.equal(sourceLabel(memory("m-note-1")!), "Written by you");
  });
});

test("a question already added for her next visit follows the edited title", () => {
  const store = new Map<string, string>();
  withStore(store, () => {
    const chat = memory("m-chat-1")!;
    toggleVisitQuestion(chat);
    updateSavedItem("m-chat-1", { title: "Sunday evenings are the hard part", summary: "Naming it helps." });
    assert.equal(loadVisitQuestions()[0]?.text, "Sunday evenings are the hard part");
  });
});
