import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { X } from "lucide-react";

export default function MemoryPointsEditor({ points, onChange }: { points: string[]; onChange: (points: string[]) => void }) {
  return <div className="space-y-3">
    <p className="text-sm font-semibold text-brand-purple-dark">Points to remember <span className="font-normal text-brand-purple-dark/60">({points.length}/3)</span></p>
    {points.map((point, index) => <div key={index} className="flex items-center gap-2">
      <Input aria-label={`Point ${index + 1}`} value={point} onChange={(e) => onChange(points.map((p, i) => i === index ? e.target.value : p))} className="min-w-0 flex-1 border-brand-purple/20" />
      <Button variant="ghost" size="icon" aria-label={`Delete point ${index + 1}`} onClick={() => onChange(points.filter((_, i) => i !== index))} className="shrink-0 text-brand-purple-dark hover:bg-brand-lavender"><X /></Button>
    </div>)}
    {points.length < 3 && <Button variant="link" onClick={() => onChange([...points, ""])} className="h-auto p-0 text-brand-purple-dark">Add a point</Button>}
  </div>;
}