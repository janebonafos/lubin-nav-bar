import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { DEFAULT_CHOICES, hasCareConsent, loadPrivacyChoices, PRIVACY_CHANGED, requestCareConsent, savePrivacyChoices, setHealthActivitySaving, isMemoryGuest, type PrivacyChoices } from "@/lib/privacy/consent";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

export const Route = createFileRoute("/settings/privacy")({
  head: () => ({ meta: [
    { title: "Privacy settings — Lubin" },
    { name: "description", content: "Choose how Lubin saves your health activity, manage research preferences, and review Passport download and deletion." },
    { property: "og:title", content: "Privacy settings — Lubin" },
    { property: "og:description", content: "Your choices for health activity saving, research and your Health Passport." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: PrivacySettings,
});

function PrivacySettings() {
  const [choices, setChoices] = useState<PrivacyChoices>(DEFAULT_CHOICES);
  const [consented, setConsented] = useState(false);
  const [guest, setGuest] = useState(true);
  const [passportAction, setPassportAction] = useState<"download" | "delete" | null>(null);
  useEffect(() => {
    setChoices(loadPrivacyChoices());
    const update = () => { setConsented(hasCareConsent()); setGuest(isMemoryGuest()); };
    update();
    window.addEventListener(PRIVACY_CHANGED, update);
    return () => window.removeEventListener(PRIVACY_CHANGED, update);
  }, []);
  const change = (key: keyof PrivacyChoices, value: boolean) => {
    const next = { ...choices, [key]: value };
    try { savePrivacyChoices(next); setChoices(next); }
    catch { toast.error("Couldn't save, try again"); }
  };
  return <div className="min-h-screen bg-background text-brand-purple-dark">
    <Navbar />
    <main className="mx-auto max-w-2xl px-5 pb-16 pt-32">
      <Button asChild variant="link" className="mb-8 h-auto p-0 text-brand-purple-dark"><Link to="/profile"><ArrowLeft /> My profile</Link></Button>
      <p className="text-sm text-brand-purple">Settings</p>
      <h1 className="mt-2 text-3xl font-semibold">Privacy</h1>
      <section className="mt-8 border-b border-brand-purple/15 pb-8">
        <div className="flex items-center justify-between gap-6">
          <div><label htmlFor="save-health-activity" className="text-lg font-semibold">Save my health activity</label><p className="mt-2 text-sm leading-relaxed text-brand-purple-dark/70">Private to you and the doctor you choose.</p></div>
          <Switch id="save-health-activity" checked={consented} disabled={guest} onCheckedChange={(enabled) => { if (enabled) requestCareConsent(); else setHealthActivitySaving(false); }} className="shrink-0 data-[state=checked]:bg-brand-purple-dark" />
        </div>
        <p className="mt-4 text-sm leading-relaxed text-brand-purple-dark/70">{consented ? "Turning this off stops new saving. Anything already saved stays until you delete it." : "Saving is off. Nothing new is added, and anything saved before stays until you delete it."}</p>
        {guest && <p className="mt-4 text-sm text-brand-purple-dark/70">Sign in to turn on saving.</p>}
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3">
          <Button variant="link" onClick={() => setPassportAction("download")} className="h-auto p-0 text-brand-purple-dark">Download my Passport</Button>
          <Button variant="link" onClick={() => setPassportAction("delete")} className="h-auto p-0 text-brand-purple-dark">Delete my Passport</Button>
        </div>
      </section>
      <section className="pt-8">
        <h2 className="text-lg font-semibold">Optional choices</h2>
        <p className="mt-2 text-sm text-brand-purple-dark/70">Saying no never limits your care.</p>
        {([
          ["research", "Research", "Allow your information to be used for health research."],
        ] as const).map(([key, label, description]) => <div key={key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-6 border-b border-brand-purple/10 py-6">
          <div className="min-w-0"><label htmlFor={key} className="font-medium">{label}</label><p className="mt-1 text-sm leading-relaxed text-brand-purple-dark/70">{description}</p></div>
          <Switch id={key} checked={choices[key]} onCheckedChange={(value) => change(key, value)} className="shrink-0 data-[state=checked]:bg-brand-purple-dark" />
        </div>)}
      </section>
      <Dialog open={passportAction !== null} onOpenChange={(open) => { if (!open) setPassportAction(null); }}>
        <DialogContent className="z-[10000] border-brand-purple/15 bg-card text-brand-purple-dark">
          <DialogHeader><DialogTitle>{passportAction === "download" ? "Download my Passport" : "Delete my Passport"}</DialogTitle><DialogDescription>{passportAction === "download" ? "Your health details, visits, medications, results and saved memories in one private copy." : "Deleting your Passport would permanently remove its saved information and memories. This can't be undone."}</DialogDescription></DialogHeader>
          <p className="text-sm leading-6 text-brand-purple-dark/70">This is a design preview. No download is created and no information is deleted.</p>
          <Button onClick={() => setPassportAction(null)} className="bg-brand-purple-dark text-primary-foreground hover:bg-brand-purple-deep">{passportAction === "delete" ? "Keep my Passport" : "Done"}</Button>
        </DialogContent>
      </Dialog>
    </main>
  </div>;
}