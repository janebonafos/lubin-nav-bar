import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Pin,
  Check,
  MessageSquarePlus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { hasCareConsent, isMemoryGuest, PRIVACY_CHANGED } from "@/lib/privacy/consent";
import { Switch } from "@/components/ui/switch";
import MemoryPointsEditor from "./MemoryPointsEditor";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter } from "@/components/ui/alert-dialog";
import {
  SAVED_KIND_LABELS,
  SAVED_KIND_SINGULAR,
  loadSavedItems,
  memorySavedDate,
  removeSavedItem,
  sourceLabel,
  setMemoryRecall,
  updateSavedItem,
  isInVisitQuestions,
  toggleVisitQuestion,
  saveToPassport,
  subscribeSavedItems,
  togglePinned,
  type SavedItem,
  type SavedKind,
} from "@/lib/passport/savedItems";

const KINDS = Object.keys(SAVED_KIND_LABELS) as SavedKind[];

function when(ts: number) {
  return memorySavedDate(ts)?.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) ?? "Date unavailable";
}

const dialogCloseStyles = "[&>button]:right-5 [&>button]:top-5 [&>button]:grid [&>button]:h-9 [&>button]:w-9 [&>button]:place-items-center [&>button]:rounded-full [&>button]:bg-background/80 [&>button]:text-brand-purple-dark [&>button]:opacity-100 [&>button]:shadow-sm [&>button]:transition-colors [&>button]:hover:bg-background";

export default function SavedToPassport() {
  const [items, setItems] = useState<SavedItem[]>([]);
  const [filter, setFilter] = useState<SavedKind | "all">("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState("");
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [guest, setGuest] = useState(true);
  const [savingOn, setSavingOn] = useState(false);

  useEffect(() => {
    const refresh = () => { setItems(loadSavedItems()); setGuest(isMemoryGuest()); setSavingOn(hasCareConsent()); };
    refresh();
    const stop = subscribeSavedItems(refresh);
    window.addEventListener(PRIVACY_CHANGED, refresh);
    window.addEventListener("lubin:auth-change", refresh);
    return () => { stop(); window.removeEventListener(PRIVACY_CHANGED, refresh); window.removeEventListener("lubin:auth-change", refresh); };
  }, []);

  const shown = useMemo(() => {
    const term = query.trim().toLowerCase();
    const list = items.filter((item) =>
      (filter === "all" || item.kind === filter) &&
      (!pinnedOnly || item.pinned) &&
      (!term || [item.title, item.summary, item.source, ...(item.highlights ?? [])].join(" ").toLowerCase().includes(term))
    );
    return [...list].sort((a, b) => (memorySavedDate(b.savedAt)?.getTime() ?? 0) - (memorySavedDate(a.savedAt)?.getTime() ?? 0));
  }, [items, filter, query, pinnedOnly]);

  const pageSize = 8;
  const pages = Math.max(1, Math.ceil(shown.length / pageSize));
  const currentPage = Math.min(page, pages);
  const visible = useMemo(() => shown.slice((currentPage - 1) * pageSize, currentPage * pageSize), [shown, currentPage]);
  const changePage = (next: number) => {
    setPage(next);
    setOpenId(null);
    document.getElementById("saved-memories-list")?.scrollIntoView({ block: "start" });
  };

  const openItem = items.find((item) => item.id === openId) ?? null;

  return (
    <section
      id="saved-memories-list"
      aria-label="Lubin Saved Memories"
      className="scroll-mt-24 overflow-hidden rounded-[1.75rem] bg-card shadow-[0_18px_60px_-32px_color-mix(in_oklab,var(--color-brand-purple)_45%,transparent)] ring-1 ring-brand-purple/10"
    >
      <header className="relative overflow-hidden border-b border-brand-purple/10 bg-brand-lavender/45 px-6 py-7 md:px-9 md:py-9">
        <div aria-hidden className="absolute -right-12 -top-20 h-56 w-56 rounded-full border-[36px] border-brand-purple/[0.035]" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-purple">Lubin &amp; you</p>
            <h2 className="mt-2 font-display text-3xl font-light leading-tight text-brand-purple-dark md:text-4xl">
              Lubin Saved Memories
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-brand-purple-dark/70">
              Things you chose to save from your chats, plus your own notes. Only you can see these.
            </p>
          </div>
          <Button
            type="button"
            disabled={guest || !savingOn}
            onClick={() => setAdding(true)}
            className="h-11 shrink-0 rounded-xl bg-brand-purple-dark px-5 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-brand-purple-deep"
          >
            Add a note
          </Button>
        </div>
      </header>

      <div className="px-5 pb-6 pt-6 md:px-9 md:pb-8">
        {guest && <div className="mb-6 border-b border-brand-purple/15 pb-5"><p className="text-sm leading-6 text-brand-purple-dark">Sign in to keep memories. Nothing is saved for guests.</p><Button asChild variant="link" className="mt-2 h-auto p-0 text-brand-purple-dark"><Link to="/my-health-passport" search={{ auth: "signin", tab: "memories" }}>Sign in</Link></Button></div>}
        {!guest && !savingOn && <div role="status" className="mb-6 rounded-lg bg-brand-lavender/45 p-4 text-sm leading-6 text-brand-purple-dark">Saving is off, so nothing new is added. Your saved memories stay here until you delete them. Lubin won't bring them up in chats while saving is off. <Link to="/settings/privacy" className="font-semibold underline">Privacy settings</Link></div>}
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative min-w-0 flex-1">
            <Search aria-hidden className="absolute left-4 top-3.5 h-4 w-4 text-brand-purple/60" />
            <Input
              aria-label="Search memories"
              placeholder="Search by word, topic or source"
              value={query}
              onChange={(event) => { setQuery(event.target.value); setPage(1); setOpenId(null); }}
              className="h-11 rounded-xl border-brand-purple/15 bg-background pl-11 pr-10 text-sm text-brand-purple-dark shadow-none placeholder:text-brand-purple-dark/45 focus-visible:ring-brand-purple/25"
            />
            {query && (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Clear memory search"
                onClick={() => { setQuery(""); setPage(1); }}
                className="absolute right-1.5 top-1.5 text-brand-purple-dark hover:bg-brand-lavender"
              >
                <X />
              </Button>
            )}
          </div>
          <Button
            variant="outline"
            aria-pressed={pinnedOnly}
            onClick={() => { setPinnedOnly(!pinnedOnly); setPage(1); setOpenId(null); }}
            className={`h-11 shrink-0 rounded-xl border-brand-purple/15 px-4 shadow-none ${
              pinnedOnly
                ? "bg-brand-purple-dark text-primary-foreground hover:bg-brand-purple-deep hover:text-primary-foreground"
                : "bg-background text-brand-purple-dark hover:bg-brand-lavender hover:text-brand-purple-dark"
            }`}
          >
            <Pin className="h-4 w-4" /> {pinnedOnly ? "Showing pinned" : "Pinned only"}
          </Button>
        </div>

        <div className="mt-6 overflow-x-auto border-b border-brand-purple/10" role="tablist" aria-label="Filter memories by type">
          <div className="flex min-w-max gap-6">
            {(["all", ...KINDS] as const).map((kind) => {
              const active = filter === kind;
              const count = kind === "all" ? items.length : items.filter((item) => item.kind === kind).length;
              return (
                <Button
                  variant="ghost"
                  key={kind}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => { setFilter(kind); setPage(1); setOpenId(null); }}
                  className={`relative h-auto rounded-none bg-transparent px-0 pt-0 pb-3 text-sm font-semibold shadow-none transition-colors hover:bg-transparent hover:text-brand-purple-dark after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full ${
                    active
                      ? "text-brand-purple-dark after:bg-brand-purple"
                      : "text-brand-purple-dark/50 after:bg-transparent hover:text-brand-purple-dark"
                  }`}
                >
                  {kind === "all" ? "All memories" : SAVED_KIND_LABELS[kind]}
                  <span className="ml-1.5 text-xs font-medium opacity-60">{count}</span>
                </Button>
              );
            })}
          </div>
        </div>

        {!guest && shown.length === 0 && (
          <div className="py-14 text-center">
            <p className="font-display text-xl text-brand-purple-dark">Nothing to show here yet</p>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-brand-purple-dark/60">
              {items.length === 0
                ? "Nothing saved yet. Save a moment from a chat, or add a note of your own."
                : "Try another search or clear one of the filters."}
            </p>
          </div>
        )}

        {visible.length > 0 && (
          <ul className="divide-y divide-brand-purple/10">
            {visible.map((item) => (
              <li key={item.id}>
                <Button
                  variant="ghost"
                  type="button"
                  onClick={() => setOpenId(item.id)}
                  className="group grid h-auto w-full whitespace-normal gap-2 rounded-xl px-2 py-5 text-left transition-colors hover:bg-brand-lavender/35 hover:text-brand-purple-dark sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-6 sm:px-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-purple">
                        {SAVED_KIND_SINGULAR[item.kind]}
                      </span>
                      {item.pinned && (
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-brand-purple-dark/65">
                          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-brand-purple" /> Pinned
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold leading-6 text-brand-purple-dark transition-colors group-hover:text-brand-purple">
                      {item.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 max-w-3xl text-sm leading-6 text-brand-purple-dark/60">
                      {item.summary}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <time className="whitespace-nowrap text-xs text-brand-purple-dark/50" {...(memorySavedDate(item.savedAt) ? { dateTime: memorySavedDate(item.savedAt)?.toISOString() } : {})}>
                      {when(item.savedAt)}
                    </time>
                    <ChevronRight aria-hidden className="h-4 w-4 text-brand-purple/45 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-purple" />
                  </div>
                </Button>
              </li>
            ))}
          </ul>
        )}

        {shown.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-brand-purple/10 pt-5">
            <p role="status" className="text-xs text-brand-purple-dark/55">
              {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, shown.length)} of {shown.length} memories
            </p>
            {pages > 1 && (
              <nav aria-label="Memory pages" className="flex items-center gap-2">
                <Button variant="outline" size="icon-sm" aria-label="Previous memories" disabled={currentPage === 1} onClick={() => changePage(currentPage - 1)} className="border-brand-purple/20 text-brand-purple-dark"><ChevronLeft /></Button>
                <span className="min-w-16 text-center text-xs text-brand-purple-dark">{currentPage} / {pages}</span>
                <Button variant="outline" size="icon-sm" aria-label="Next memories" disabled={currentPage === pages} onClick={() => changePage(currentPage + 1)} className="border-brand-purple/20 text-brand-purple-dark"><ChevronRight /></Button>
              </nav>
            )}
          </div>
        )}
      </div>

      {openItem && <MemoryDetail item={openItem} onClose={() => setOpenId(null)} />}
      {adding && <SaveSheet onClose={() => setAdding(false)} onSaved={(item) => {
        setQuery("");
        setFilter("all");
        setPinnedOnly(false);
        setPage(1);
        setAdding(false);
        setOpenId(item.id);
      }} />}
    </section>
  );
}

function SaveSheet({ onClose, onSaved }: { onClose: () => void; onSaved: (item: SavedItem) => void }) {
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const ok = title.trim().length > 1;

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className={`z-[10000] max-h-[92dvh] w-[calc(100%-2rem)] max-w-[580px] gap-0 overflow-y-auto rounded-[1.75rem] border-brand-purple/10 bg-card p-0 shadow-2xl ${dialogCloseStyles}`}>
        <DialogHeader className="border-b border-brand-purple/10 bg-brand-lavender/45 px-6 py-7 text-left md:px-8">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-purple">Lubin Saved Memories</p>
          <DialogTitle className="pr-10 font-display text-3xl font-light leading-tight text-brand-purple-dark">Add a note</DialogTitle>
          <DialogDescription className="pt-1 text-sm leading-6 text-brand-purple-dark/65">
            A thought, reminder or question you want to keep.
          </DialogDescription>
        </DialogHeader>

        <div className="px-6 py-6 md:px-8 md:py-7">
          <label className="block text-sm font-semibold text-brand-purple-dark">
            Give it a title
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. What helped me sleep better"
              className="mt-2 h-12 w-full rounded-xl border border-brand-purple/15 bg-background px-4 text-sm font-normal text-brand-purple-dark outline-none placeholder:text-brand-purple-dark/40 focus:border-brand-purple focus:ring-2 focus:ring-brand-purple/15"
            />
          </label>
          <label className="mt-5 block text-sm font-semibold text-brand-purple-dark">
            Add the details <span className="font-normal text-brand-purple-dark/50">(optional)</span>
            <textarea
              value={summary}
              onChange={(event) => setSummary(event.target.value)}
              rows={4}
              placeholder="Write the part you want to remember…"
              className="mt-2 w-full resize-none rounded-xl border border-brand-purple/15 bg-background px-4 py-3 text-sm font-normal leading-6 text-brand-purple-dark outline-none placeholder:text-brand-purple-dark/40 focus:border-brand-purple focus:ring-2 focus:ring-brand-purple/15"
            />
          </label>
          <Button
            type="button"
            disabled={!ok}
            onClick={() => {
              try {
                const saved = saveToPassport({ kind: "note", title: title.trim(), summary: summary.trim(), source: "Written by you" });
                toast.success("Saved to Lubin Saved Memories");
                onSaved(saved);
              } catch { toast.error("Saving is off. Turn it on in Privacy settings to add a note."); }
            }}
            className="mt-6 h-12 w-full rounded-xl bg-brand-purple-dark text-sm font-semibold text-primary-foreground hover:bg-brand-purple-deep"
          >
            Save note
          </Button>
          <Button variant="ghost" type="button" onClick={onClose} className="mt-2 w-full text-brand-purple-dark hover:bg-brand-lavender hover:text-brand-purple-dark">Cancel</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function MemoryDetail({ item, onClose }: { item: SavedItem; onClose: () => void }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(item.title);
  const [summary, setSummary] = useState(item.summary);
  const [points, setPoints] = useState(item.highlights ?? []);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [inVisit, setInVisit] = useState(false);
  const [consented, setConsented] = useState(false);
  useEffect(() => {
    setInVisit(isInVisitQuestions(item.id));
    const refresh = () => setConsented(hasCareConsent());
    refresh(); window.addEventListener(PRIVACY_CHANGED, refresh);
    return () => window.removeEventListener(PRIVACY_CHANGED, refresh);
  }, [item.id]);
  // Progress only holds mood checks saved after the person turned saving on.
  const showRelated = item.related && (item.related.tab !== "progress" || consented);
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className={`z-[10000] max-h-[90dvh] w-[calc(100%-2rem)] max-w-[620px] gap-0 overflow-y-auto rounded-[1.75rem] border-brand-purple/10 bg-card p-0 shadow-2xl ${dialogCloseStyles}`}>
        <DialogHeader className="relative overflow-hidden border-b border-brand-purple/10 bg-brand-lavender/45 px-6 py-8 text-left md:px-9 md:py-9">
          <div aria-hidden className="absolute -bottom-16 -right-8 h-40 w-40 rounded-full border-[24px] border-brand-purple/[0.04]" />
          <div className="relative">
            <p className="pr-10 text-[10px] font-bold uppercase tracking-[0.18em] text-brand-purple">
              {SAVED_KIND_SINGULAR[item.kind]} · {when(item.savedAt)}
            </p>
            <DialogTitle className="mt-3 pr-8 font-display text-3xl font-light leading-tight text-brand-purple-dark md:text-4xl">
              {item.title}
            </DialogTitle>
            <DialogDescription className="mt-3 text-sm text-brand-purple-dark/60">{sourceLabel(item)}</DialogDescription>
          </div>
        </DialogHeader>

        <div className="px-6 py-7 md:px-9 md:py-8">
          {editing ? (
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-brand-purple-dark/70">Title
                <Input value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1.5 h-11 rounded-xl border-brand-purple/20 text-base" />
              </label>
              <label className="block text-xs font-semibold text-brand-purple-dark/70">Details
                <textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={4} className="mt-1.5 w-full rounded-xl border border-brand-purple/20 bg-background px-3 py-2.5 text-base leading-7 text-brand-purple-dark focus:outline-none focus:ring-2 focus:ring-brand-purple/30" />
              </label>
              <MemoryPointsEditor points={points} onChange={setPoints} />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => { setTitle(item.title); setSummary(item.summary); setPoints(item.highlights ?? []); setEditing(false); }} className="rounded-xl text-brand-purple-dark hover:bg-brand-lavender hover:text-brand-purple-dark">Cancel</Button>
                <Button type="button" disabled={!title.trim() || (item.kind !== "note" && !summary.trim())} onClick={() => { updateSavedItem(item.id, { title: title.trim(), summary: summary.trim(), highlights: points.map((p) => p.trim()).filter(Boolean).slice(0, 3) }); setEditing(false); toast.success("Memory updated"); }} className="rounded-xl bg-brand-purple-dark text-primary-foreground hover:bg-brand-purple-deep">Save changes</Button>
              </div>
            </div>
          ) : (
            <p className="text-base leading-8 text-brand-purple-dark/85 md:text-lg">{item.summary}</p>
          )}

          {item.steps && item.steps.length > 0 && (
            <section className="mt-7" aria-labelledby="memory-steps">
              <h5 id="memory-steps" className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-purple">How to do it</h5>
              <ol className="mt-4 space-y-3">
                {item.steps.map((step, index) => (
                  <li key={step} className="flex gap-3 text-[15px] leading-7 text-brand-purple-dark/85">
                    <span aria-hidden className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-lavender text-xs font-bold text-brand-purple-deep">{index + 1}</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {item.whenToUse && (
            <div className="mt-6 rounded-2xl bg-brand-lavender/45 p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-purple">When to use it</p>
              <p className="mt-2 text-sm leading-6 text-brand-purple-dark/80">{item.whenToUse}</p>
            </div>
          )}

          {!editing && item.highlights && item.highlights.length > 0 && (
            <section className="mt-7 rounded-2xl bg-brand-lavender/45 p-5 md:p-6" aria-labelledby="memory-highlights">
              <h5 id="memory-highlights" className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-purple">Points to remember</h5>
              <ul className="mt-4 space-y-3">
                {item.highlights.map((highlight, index) => (
                  <li key={highlight} className="flex gap-3 text-sm leading-6 text-brand-purple-dark/80">
                    <span aria-hidden className="mt-0.5 w-5 shrink-0 font-display text-sm italic text-brand-purple">0{index + 1}</span>
                    <span>{highlight}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="mt-6 flex items-center justify-between gap-4 border-t border-brand-purple/15 pt-5">
            <div><label htmlFor="memory-recall" className="text-sm font-semibold text-brand-purple-dark">Lubin can bring this up in chats</label>{!consented && <p className="mt-1 text-xs text-brand-purple-dark/65">Paused while saving is off.</p>}</div>
            <Switch id="memory-recall" checked={item.bringUpInChats !== false} disabled={!consented} onCheckedChange={(enabled) => setMemoryRecall(item.id, enabled)} className="shrink-0 data-[state=checked]:bg-brand-purple-dark" />
          </div>
          {item.kind === "chat" && (
            <Button
              type="button"
              variant="outline"
              aria-pressed={inVisit}
              onClick={() => {
                const added = toggleVisitQuestion(item);
                setInVisit(added);
                toast(added ? "Added to your questions for your next visit. Only you can see it until you share it." : "Removed from your visit questions");
              }}
              className={`mt-6 h-auto w-full justify-start gap-3 rounded-xl px-4 py-3.5 text-sm font-semibold ${inVisit ? "border-brand-purple-dark bg-brand-purple-dark text-primary-foreground hover:bg-brand-purple-deep hover:text-primary-foreground" : "border-brand-purple/15 text-brand-purple-dark hover:border-brand-purple/30 hover:bg-brand-lavender/30 hover:text-brand-purple-deep"}`}
            >
              {inVisit ? <Check className="h-4 w-4" /> : <MessageSquarePlus className="h-4 w-4" />}
              {inVisit ? "Added to questions for my next visit" : "Add to questions for my next visit"}
            </Button>
          )}

          {showRelated && item.related && (
            <Link
              to="/my-health-passport"
              search={{ tab: item.related.tab }}
              onClick={onClose}
              className="group mt-6 flex items-center justify-between gap-4 rounded-xl border border-brand-purple/15 px-4 py-3.5 text-sm font-semibold text-brand-purple transition-colors hover:border-brand-purple/30 hover:bg-brand-lavender/30 hover:text-brand-purple-deep"
            >
              {item.related.label}
              <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
            </Link>
          )}
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-brand-purple/10 px-6 py-5 sm:flex-row sm:items-center sm:justify-between md:px-9">
          <div className="flex items-center justify-center gap-1">
          <Button
            variant="ghost"
            type="button"
            onClick={() => setConfirmRemove(true)}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl px-3 text-sm font-medium text-brand-purple-dark/55 transition-colors hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" /> Remove memory
          </Button>
          <Button
            variant="ghost"
            type="button"
            onClick={() => setEditing(true)}
            disabled={editing}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl px-3 text-sm font-medium text-brand-purple-dark/70 hover:bg-brand-lavender hover:text-brand-purple-deep"
          >
            <Pencil className="h-4 w-4" /> Edit
          </Button>
          </div>
          <Button
            type="button"
            variant="outline"
            aria-pressed={Boolean(item.pinned)}
            onClick={() => togglePinned(item.id)}
            className="h-10 rounded-xl border-brand-purple-dark bg-brand-purple-dark px-4 text-primary-foreground hover:bg-brand-purple-deep hover:text-primary-foreground"
          >
            <Pin className="h-4 w-4" /> {item.pinned ? "Unpin memory" : "Pin memory"}
          </Button>
        </div>
        <AlertDialog open={confirmRemove} onOpenChange={setConfirmRemove}>
          <AlertDialogContent className="z-[10002] w-[calc(100%-2rem)] border-brand-purple/15 bg-card text-brand-purple-dark">
            <AlertDialogHeader><AlertDialogTitle>Remove this memory for good?</AlertDialogTitle><AlertDialogDescription>This can't be undone.</AlertDialogDescription></AlertDialogHeader>
            <AlertDialogFooter><Button variant="outline" onClick={() => setConfirmRemove(false)} className="border-brand-purple/20 text-brand-purple-dark hover:bg-brand-lavender">Keep</Button><Button onClick={() => { removeSavedItem(item.id); toast.success("Memory removed"); onClose(); }} className="bg-brand-purple-dark text-primary-foreground hover:bg-brand-purple-deep">Remove</Button></AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DialogContent>
    </Dialog>
  );
}
