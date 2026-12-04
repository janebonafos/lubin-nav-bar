import { useEffect, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { loadActingAs, loadCaregivers, subscribeCaregivers, type Caregiver } from "@/lib/passport/caregivers";
import type { PassportHolder } from "@/lib/passport/holder";

// Presentation state only: switching never changes identity, grants or storage.
let selection: string | null = null;
const listeners = new Set<() => void>();
function subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
function select(value: string) { selection = value; listeners.forEach((listener) => listener()); }

export function careProfileDisplay(holder: PassportHolder, caregivers: Caregiver[], value: string) {
  const person = caregivers.find((caregiver) => caregiver.id === value && caregiver.status === "active");
  const viewingOther = value === "registered" ? holder.isProxy : Boolean(person);
  const name = value === "registered" ? holder.firstName ?? holder.registeredName ?? "Your loved one" : person?.name ?? null;
  return { viewingOther, name };
}

export function useCareProfileView(holder: PassportHolder) {
  const selected = useSyncExternalStore(subscribe, () => selection, () => null);
  const [caregivers, setCaregivers] = useState<Caregiver[]>([]);
  const [legacySelection, setLegacySelection] = useState<string | null>(null);
  useEffect(() => {
    const refresh = () => { setCaregivers(loadCaregivers()); setLegacySelection(loadActingAs()); };
    refresh();
    return subscribeCaregivers(refresh);
  }, []);
  const value = selected ?? (holder.isProxy ? "registered" : legacySelection ?? "own");
  const { viewingOther, name } = careProfileDisplay(holder, caregivers, value);
  return { value, viewingOther, name, caregivers, select };
}

export default function CareProfileSwitcher({ holder }: { holder: PassportHolder }) {
  const view = useCareProfileView(holder);
  return <div className="mb-5 flex flex-wrap items-center gap-3">
    <label className="sr-only" htmlFor="care-profile-view">Care profile</label>
    <select id="care-profile-view" value={view.value} onChange={(event) => view.select(event.target.value)} className="min-h-11 max-w-full rounded-lg border border-brand-purple/20 bg-card px-3 py-2 text-sm font-semibold text-brand-purple-dark focus:outline-none focus:ring-2 focus:ring-brand-purple/30">
      <option value="own">Viewing your care</option>
      {holder.isProxy && <option value="registered">Viewing {holder.firstName ?? holder.registeredName ?? "your loved one"}'s care</option>}
      {view.caregivers.filter((caregiver) => caregiver.status === "active").map((caregiver) => <option key={caregiver.id} value={caregiver.id}>Viewing {caregiver.name}'s care</option>)}
    </select>
    {view.viewingOther && <Button variant="link" onClick={() => view.select("own")} className="h-auto whitespace-normal p-0 text-sm text-brand-purple-dark">Viewing your care</Button>}
  </div>;
}