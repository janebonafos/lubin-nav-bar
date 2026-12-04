import { test } from "node:test";
import assert from "node:assert/strict";
import { careProfileDisplay } from "./CareProfileSwitcher";
import type { PassportHolder } from "@/lib/passport/holder";
import type { Caregiver } from "@/lib/passport/caregivers";

const holder: PassportHolder = { isProxy: true, firstName: "Anna", legalName: null, registeredName: "Anna Santos", registeredAt: null, relationshipLabel: "Sibling", accountHolderName: "Maria", previousNames: [] };
const helper: Caregiver = { id: "cg_anna", name: "Anna", email: "anna@example.com", relationship: "Sibling", role: "manage", status: "active", invitedAt: "2026-12-04" };

test("another person's registered care is a private non-memory view", () => {
  assert.deepEqual(careProfileDisplay(holder, [], "registered"), { viewingOther: true, name: "Anna" });
});
test("returning to your care restores the own-care display without changing the holder", () => {
  const before = JSON.stringify(holder);
  assert.deepEqual(careProfileDisplay(holder, [], "own"), { viewingOther: false, name: null });
  assert.equal(JSON.stringify(holder), before);
});
test("a selected accepted helper profile is another person's care without changing permissions", () => {
  const before = JSON.stringify(helper);
  assert.deepEqual(careProfileDisplay({ ...holder, isProxy: false }, [helper], helper.id), { viewingOther: true, name: "Anna" });
  assert.equal(JSON.stringify(helper), before);
});