import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Bookmark } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";
import MemoryPointsEditor from "./MemoryPointsEditor";
import { saveToPassport } from "@/lib/passport/savedItems";
import { canSaveMemories, isMemoryGuest, PRIVACY_CHANGED } from "@/lib/privacy/consent";

export default function ChatMemorySave({ content, suggest = false }: { content: string; suggest?: boolean }) {
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [points, setPoints] = useState<string[]>([]);
  const [allowed, setAllowed] = useState(false);
  const [guest, setGuest] = useState(true);
  useEffect(() => {
    const refresh = () => { setAllowed(canSaveMemories()); setGuest(isMemoryGuest()); };
    refresh();
    window.addEventListener(PRIVACY_CHANGED, refresh);
    window.addEventListener("lubin:auth-change", refresh);
    return () => { window.removeEventListener(PRIVACY_CHANGED, refresh); window.removeEventListener("lubin:auth-change", refresh); };
  }, []);
  const preview = () => {
    // Preview only this message, never the surrounding conversation or a hidden transcript.
    const sentences = content.replace(/\s+/g, " ").split(/(?<=[.!?])\s+/).filter(Boolean);
    setTitle((sentences[0] ?? content).slice(0, 70));
    setSummary((sentences[0] ?? content).slice(0, 220));
    setPoints(sentences.slice(1, 4));
    setOpen(true);
  };
  return <TooltipProvider><div className="mt-2 whitespace-normal text-brand-purple-dark">
    <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-sm" aria-label="Save to memories" onClick={preview} className="text-brand-purple hover:bg-brand-lavender hover:text-brand-purple-deep"><Bookmark className="h-4 w-4" /></Button></TooltipTrigger><TooltipContent>Save to memories</TooltipContent></Tooltip>
    {suggest && !dismissed && <div className="mt-1 flex flex-wrap items-center gap-2 text-sm"><span>Want to save this?</span><Button variant="link" onClick={preview} className="h-auto p-1 text-brand-purple-dark">Save</Button><Button variant="link" onClick={() => setDismissed(true)} className="h-auto p-1 text-brand-purple-dark/65">Not now</Button></div>}
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="z-[10000] max-h-[90dvh] overflow-y-auto border-brand-purple/15 bg-card text-brand-purple-dark max-sm:bottom-0 max-sm:left-0 max-sm:top-auto max-sm:w-full max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-b-none">
      <DialogHeader><p className="text-xs font-semibold text-brand-purple">Lubin Saved Memories</p><DialogTitle className="font-display text-2xl">Save this moment</DialogTitle><DialogDescription>Only the words below will be saved. Change or remove anything.</DialogDescription></DialogHeader>
      <label className="text-sm font-semibold">Title<Input value={title} onChange={(e) => setTitle(e.target.value)} className="mt-2 border-brand-purple/20" /></label>
      <label className="text-sm font-semibold">One-line summary<Input value={summary} onChange={(e) => setSummary(e.target.value)} className="mt-2 border-brand-purple/20" /></label>
      <MemoryPointsEditor points={points} onChange={setPoints} />
      {!allowed && <p className="text-sm leading-6">{guest ? "Sign in to keep memories. Nothing is saved for guests." : "Saving is off, so nothing new is added."} <Link to={guest ? "/my-health-passport" : "/settings/privacy"} search={guest ? { auth: "signin" } : {}} className="underline">{guest ? "Sign in" : "Privacy settings"}</Link></p>}
      <Button disabled={!allowed || !title.trim() || !summary.trim()} className="bg-brand-purple-dark text-primary-foreground hover:bg-brand-purple-deep" onClick={() => {
        try { saveToPassport({ kind: "chat", title: title.trim(), summary: summary.trim(), highlights: points.map((p) => p.trim()).filter(Boolean), source: "Chat with Lubin" }); toast.success("Saved to Lubin Saved Memories"); setOpen(false); setDismissed(true); }
        catch { toast.error("Couldn't save, try again"); }
      }}>Save</Button>
      <Button variant="ghost" onClick={() => setOpen(false)} className="text-brand-purple-dark hover:bg-brand-lavender">Not now</Button>
      <p className="text-xs leading-5 text-brand-purple-dark/65">Lubin can bring this up in future chats so you don't have to repeat yourself. Remove it anytime.</p>
    </DialogContent></Dialog>
  </div></TooltipProvider>;
}