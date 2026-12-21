import { useEffect, useMemo, useRef, useState } from "react";
import { BadgeCheck, Eraser, Keyboard, PenLine, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { DoctorSignature, SigningCertificate } from "./types";

export interface SignatureLabels {
  signAs: string; draw: string; type: string; clear: string;
  typePlaceholder: string; drawHint: string;
  chooseStyle?: string; fullName?: string; initials?: string; preview?: string;
  adoptNote?: string; certificate?: string; signedAt?: string; method?: string;
}
const DEFAULTS = {
  chooseStyle: "Choose style", fullName: "Full name", initials: "Initials",
  preview: "Preview", certificate: "Signing certificate", signedAt: "Signed",
  method: "Method",
  adoptNote: "By adopting, you agree this signature and initials are the electronic representation of your signature for this brief.",
};

/** Handwriting styles offered in the adopt-signature flow (DocuSign/Adobe
 *  style). Fonts are loaded in index.css; each falls back to cursive. */
export const SIGNATURE_STYLES = [
  { id: "dancing", label: "Dancing Script", fontFamily: "'Dancing Script','Segoe Script',cursive" },
  { id: "great-vibes", label: "Great Vibes", fontFamily: "'Great Vibes','Brush Script MT',cursive" },
  { id: "caveat", label: "Caveat", fontFamily: "'Caveat','Comic Sans MS',cursive" },
  { id: "satisfy", label: "Satisfy", fontFamily: "'Satisfy','Apple Chancery',cursive" },
  { id: "sacramento", label: "Sacramento", fontFamily: "'Sacramento','Snell Roundhand',cursive" },
  { id: "kalam", label: "Kalam", fontFamily: "'Kalam','Segoe Print',cursive" },
] as const;
export type SignatureStyleId = (typeof SIGNATURE_STYLES)[number]["id"];
export const styleFont = (id?: string) =>
  SIGNATURE_STYLES.find((s) => s.id === id)?.fontFamily ?? SIGNATURE_STYLES[0].fontFamily;
export const deriveInitials = (name: string) =>
  name.replace(/^(dr\.?|doctor)\s+/i, "").split(/\s+/).filter((w) => /^[A-Za-z]/.test(w))
    .map((w) => w[0]!.toUpperCase()).slice(0, 3).join("");

type Mode = "style" | "drawn" | "typed";

/** Modern adopt-signature flow: choose a handwriting style, draw, or type;
 *  set full name + initials; live preview. The caller renders the
 *  "Adopt and Sign" button; the chosen signature is emitted on every change. */
export default function SignaturePad({ doctorName, labels, onChange }: {
  doctorName: string; labels: SignatureLabels;
  onChange: (signature: DoctorSignature | null) => void;
}) {
  const t = { ...DEFAULTS, ...labels };
  const [mode, setMode] = useState<Mode>("style");
  const [styleId, setStyleId] = useState<SignatureStyleId>("dancing");
  const [fullName, setFullName] = useState(doctorName);
  const [initials, setInitials] = useState(() => deriveInitials(doctorName));
  const [typed, setTyped] = useState("");
  const [drawnValue, setDrawnValue] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const hasInk = useRef(false);

  const signature = useMemo<DoctorSignature | null>(() => {
    const base = { fullName: fullName.trim(), initials: initials.trim().toUpperCase() };
    if (!base.fullName || !base.initials) return null;
    if (mode === "style") return { method: "style", value: base.fullName, styleId, ...base };
    if (mode === "typed") return typed.trim() ? { method: "typed", value: typed.trim(), styleId, ...base } : null;
    return drawnValue ? { method: "drawn", value: drawnValue, ...base } : null;
  }, [mode, styleId, fullName, initials, typed, drawnValue]);

  useEffect(() => { onChange(signature); }, [signature]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (mode !== "drawn") return;
    const canvas = canvasRef.current; if (!canvas) return;
    const ratio = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (canvas.width !== Math.round(rect.width * ratio)) {
      canvas.width = Math.max(1, Math.round(rect.width * ratio));
      canvas.height = Math.max(1, Math.round(rect.height * ratio));
    }
    const ctx = canvas.getContext("2d"); if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.lineWidth = 2.2; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#1e3a8a";
  }, [mode]);

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };
  const clear = () => {
    const canvas = canvasRef.current; const ctx = canvas?.getContext("2d");
    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    hasInk.current = false; setDrawnValue(null);
  };
  const tab = (m: Mode, icon: React.ReactNode, label: string) => (
    <Button type="button" size="sm" variant={mode === m ? "default" : "outline"}
      aria-pressed={mode === m} onClick={() => setMode(m)}>{icon} {label}</Button>
  );

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-background p-4">
      <Label>{labels.signAs}</Label>
      <div className="flex flex-wrap gap-2" role="group" aria-label={labels.signAs}>
        {tab("style", <Sparkles className="mr-1 h-4 w-4" />, t.chooseStyle)}
        {tab("drawn", <PenLine className="mr-1 h-4 w-4" />, labels.draw)}
        {tab("typed", <Keyboard className="mr-1 h-4 w-4" />, labels.type)}
        {mode === "drawn" && (
          <Button type="button" size="sm" variant="ghost" onClick={clear}>
            <Eraser className="mr-1 h-4 w-4" /> {labels.clear}
          </Button>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_7rem]">
        <div className="space-y-1">
          <Label htmlFor="sig-full-name">{t.fullName}</Label>
          <Input id="sig-full-name" value={fullName} autoComplete="name"
            onChange={(e) => { setFullName(e.target.value); setInitials(deriveInitials(e.target.value)); }} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="sig-initials">{t.initials}</Label>
          <Input id="sig-initials" value={initials} maxLength={4} className="uppercase"
            onChange={(e) => setInitials(e.target.value.toUpperCase().replace(/[^A-Z]/g, ""))} />
        </div>
      </div>

      {mode === "style" && (
        <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label={t.chooseStyle}>
          {SIGNATURE_STYLES.map((s) => (
            <button key={s.id} type="button" role="radio" aria-checked={styleId === s.id}
              onClick={() => setStyleId(s.id)}
              className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2 text-left transition hover:border-primary/60 ${styleId === s.id ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border bg-white"}`}>
              <span className="truncate text-2xl leading-tight text-slate-900" style={{ fontFamily: s.fontFamily }}>
                {fullName.trim() || doctorName}
              </span>
              <span className="shrink-0 rounded-md border px-2 py-0.5 text-lg text-slate-900" style={{ fontFamily: s.fontFamily }}>
                {initials || "—"}
              </span>
            </button>
          ))}
        </div>
      )}

      {mode === "drawn" && (
        <>
          <canvas ref={canvasRef} aria-label={`${labels.draw} — ${doctorName}`}
            className="h-32 w-full touch-none rounded-xl border border-dashed border-border bg-white"
            onPointerDown={(e) => { drawing.current = true; e.currentTarget.setPointerCapture(e.pointerId);
              const ctx = e.currentTarget.getContext("2d"); const p = point(e);
              ctx?.beginPath(); ctx?.moveTo(p.x, p.y); }}
            onPointerMove={(e) => { if (!drawing.current) return;
              const ctx = e.currentTarget.getContext("2d"); const p = point(e);
              ctx?.lineTo(p.x, p.y); ctx?.stroke(); hasInk.current = true; }}
            onPointerUp={(e) => { drawing.current = false;
              if (hasInk.current) setDrawnValue(e.currentTarget.toDataURL("image/png")); }}
            onPointerCancel={() => { drawing.current = false; }} />
          <p className="text-xs text-muted-foreground">{labels.drawHint}</p>
        </>
      )}

      {mode === "typed" && (
        <Input aria-label={`${labels.type} — ${doctorName}`} value={typed}
          placeholder={labels.typePlaceholder} className="h-14 text-3xl"
          style={{ fontFamily: styleFont(styleId) }}
          onChange={(e) => setTyped(e.target.value)} />
      )}

      <div aria-label={t.preview} className="rounded-xl border bg-white px-4 py-3">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{t.preview}</p>
        <div className="flex flex-wrap items-end justify-between gap-3">
          {signature?.method === "drawn"
            ? <img src={signature.value} alt="Doctor signature" className="h-14 max-w-64 object-contain" />
            : <span className="text-4xl leading-tight text-slate-900" style={{ fontFamily: styleFont(styleId) }}>
                {(mode === "typed" ? typed.trim() : fullName.trim()) || doctorName}
              </span>}
          <span className="rounded-md border px-2 py-0.5 text-2xl text-slate-900" style={{ fontFamily: styleFont(styleId) }}>
            {initials || "—"}
          </span>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">{t.adoptNote}</p>
    </div>
  );
}

export function SignatureDisplay({ signature }: { signature?: DoctorSignature }) {
  if (!signature) return null;
  return (
    <span className="flex flex-wrap items-end gap-3">
      {signature.method === "drawn"
        ? <img src={signature.value} alt="Doctor signature" className="mt-1 h-12 max-w-56 rounded bg-white object-contain" />
        : <span className="block text-3xl leading-tight" style={{ fontFamily: styleFont(signature.styleId) }}>{signature.value}</span>}
      {signature.initials && (
        <span className="rounded-md border px-2 py-0.5 text-xl" style={{ fontFamily: styleFont(signature.styleId) }}>
          {signature.initials}
        </span>
      )}
    </span>
  );
}

/** Certificate-of-completion style details shown after Adopt and Sign. */
export function SigningCertificateDetails({ certificate, labels }: {
  certificate?: SigningCertificate; labels?: Partial<SignatureLabels>;
}) {
  if (!certificate) return null;
  const t = { ...DEFAULTS, ...labels };
  const method = certificate.method === "style"
    ? `${t.chooseStyle} · ${SIGNATURE_STYLES.find((s) => s.id === certificate.styleId)?.label ?? certificate.styleId}`
    : certificate.method;
  return (
    <div className="mt-2 rounded-xl border bg-muted/40 p-3 text-xs text-muted-foreground">
      <p className="flex items-center gap-1.5 font-semibold text-foreground">
        <BadgeCheck className="h-4 w-4 text-primary" /> {t.certificate}
      </p>
      <dl className="mt-1 grid gap-x-4 gap-y-0.5 sm:grid-cols-2">
        <div>{t.fullName}: {certificate.signerName} ({certificate.signerRef})</div>
        <div>{t.initials}: {certificate.initials ?? "—"}</div>
        <div>{t.method}: {method}</div>
        <div>{t.signedAt}: {new Date(certificate.signedAt).toLocaleString()}</div>
        <div className="font-mono">ID: {certificate.id}</div>
        <div className="font-mono">Brief: {certificate.briefId}</div>
      </dl>
    </div>
  );
}
