import { useEffect, useRef, useState } from "react";
import { Eraser, Keyboard, PenLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { DoctorSignature } from "./types";

export interface SignatureLabels {
  signAs: string;
  draw: string;
  type: string;
  clear: string;
  typePlaceholder: string;
  drawHint: string;
}

/** Named-doctor digital signature: draw on canvas or type. The value is
 *  returned to the caller and stored with the sign-off timestamp/audit. */
export default function SignaturePad({
  doctorName,
  labels,
  onChange,
}: {
  doctorName: string;
  labels: SignatureLabels;
  onChange: (signature: DoctorSignature | null) => void;
}) {
  const [mode, setMode] = useState<"drawn" | "typed">("drawn");
  const [typed, setTyped] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const hasInk = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ratio = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(rect.width * ratio));
    canvas.height = Math.max(1, Math.round(rect.height * ratio));
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#0f172a";
  }, []);

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const clear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    hasInk.current = false;
    if (mode === "drawn") onChange(null);
  };

  const switchMode = (next: "drawn" | "typed") => {
    setMode(next);
    onChange(
      next === "typed"
        ? typed.trim()
          ? { method: "typed", value: typed.trim() }
          : null
        : hasInk.current && canvasRef.current
          ? { method: "drawn", value: canvasRef.current.toDataURL("image/png") }
          : null,
    );
  };

  return (
    <div className="space-y-2">
      <Label>{labels.signAs}</Label>
      <div className="flex gap-2" role="group" aria-label={labels.signAs}>
        <Button type="button" size="sm" variant={mode === "drawn" ? "default" : "outline"} onClick={() => switchMode("drawn")}>
          <PenLine className="mr-1 h-4 w-4" /> {labels.draw}
        </Button>
        <Button type="button" size="sm" variant={mode === "typed" ? "default" : "outline"} onClick={() => switchMode("typed")}>
          <Keyboard className="mr-1 h-4 w-4" /> {labels.type}
        </Button>
        {mode === "drawn" && (
          <Button type="button" size="sm" variant="ghost" onClick={clear}>
            <Eraser className="mr-1 h-4 w-4" /> {labels.clear}
          </Button>
        )}
      </div>
      {mode === "drawn" ? (
        <>
          <canvas
            ref={canvasRef}
            aria-label={`${labels.draw} — ${doctorName}`}
            className="h-28 w-full touch-none rounded-xl border border-dashed border-border bg-white"
            onPointerDown={(e) => {
              drawing.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              const ctx = e.currentTarget.getContext("2d");
              const p = point(e);
              ctx?.beginPath();
              ctx?.moveTo(p.x, p.y);
            }}
            onPointerMove={(e) => {
              if (!drawing.current) return;
              const ctx = e.currentTarget.getContext("2d");
              const p = point(e);
              ctx?.lineTo(p.x, p.y);
              ctx?.stroke();
              hasInk.current = true;
            }}
            onPointerUp={(e) => {
              drawing.current = false;
              if (hasInk.current) onChange({ method: "drawn", value: e.currentTarget.toDataURL("image/png") });
            }}
            onPointerCancel={() => { drawing.current = false; }}
          />
          <p className="text-xs text-muted-foreground">{labels.drawHint}</p>
        </>
      ) : (
        <Input
          aria-label={`${labels.type} — ${doctorName}`}
          value={typed}
          placeholder={labels.typePlaceholder}
          className="font-serif text-xl italic"
          onChange={(e) => {
            setTyped(e.target.value);
            onChange(e.target.value.trim() ? { method: "typed", value: e.target.value.trim() } : null);
          }}
        />
      )}
    </div>
  );
}

export function SignatureDisplay({ signature }: { signature?: DoctorSignature }) {
  if (!signature) return null;
  return signature.method === "drawn" ? (
    <img src={signature.value} alt="Doctor signature" className="mt-1 h-12 max-w-56 rounded bg-white object-contain" />
  ) : (
    <span className="block font-serif text-2xl italic">{signature.value}</span>
  );
}
