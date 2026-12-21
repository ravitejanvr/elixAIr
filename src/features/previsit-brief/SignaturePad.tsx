import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import type { DoctorSignature, SigningCertificate } from "./types";

export interface SignatureLabels {
  signAs?: string; draw?: string; type?: string; clear?: string;
  typePlaceholder?: string; drawHint?: string;
  chooseStyle?: string; fullName?: string; initials?: string; preview?: string;
  adoptNote?: string; certificate?: string; signedAt?: string; method?: string;
  acknowledgement?: string; doctorLabel?: string; nameLabel?: string;
  signatureLabel?: string; dateLabel?: string;
}
const DEFAULTS = {
  acknowledgement: "By signing below, the doctor acknowledges that they have reviewed this brief, understood its contents, and agree to be responsible for the clinical decisions that follow.",
  doctorLabel: "DOCTOR", nameLabel: "(Name)", signatureLabel: "(Signature)", dateLabel: "Date",
};
export const SIGNATURE_STYLES = [
  { id: "dancing", label: "Adopted signature", fontFamily: "'Dancing Script','Segoe Script',cursive" },
] as const;
export type SignatureStyleId = (typeof SIGNATURE_STYLES)[number]["id"];
export const styleFont = (_id?: string) => SIGNATURE_STYLES[0].fontFamily;
export const deriveInitials = (name: string) =>
  name.replace(/^(dr\.?|doctor)\s+/i, "").split(/\s+/).filter((w) => /^[A-Za-z]/.test(w))
    .map((w) => w[0]!.toUpperCase()).slice(0, 3).join("");

/** One adopted signature, simple document structure: acknowledgement,
 *  DOCTOR name line, signature line, date line. No style/draw/type options. */
export default function SignaturePad({ doctorName, labels, onChange }: {
  doctorName: string; labels: SignatureLabels;
  onChange: (signature: DoctorSignature | null) => void;
}) {
  const t = { ...DEFAULTS, ...labels };
  const [name, setName] = useState(doctorName);
  const today = new Date().toLocaleDateString("en-GB");
  useEffect(() => {
    const n = name.trim();
    onChange(n ? { method: "style", value: n, styleId: "dancing", fullName: n, initials: deriveInitials(n) } : null);
  }, [name]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="rounded-xl border border-border bg-white px-4 py-3 text-slate-900 shadow-sm">
      <p className="text-xs leading-snug text-slate-600">{t.acknowledgement}</p>
      <div className="mt-3 flex flex-wrap items-end gap-x-6 gap-y-2">
        <div>
          <p className="text-sm font-bold tracking-wide">{t.doctorLabel}:</p>
          <Input aria-label={t.nameLabel} value={name} onChange={(e) => setName(e.target.value)}
            className="h-auto rounded-none border-0 border-b border-slate-900 bg-transparent px-0 pb-1 text-base shadow-none focus-visible:ring-0" />
          <p className="mt-1 text-xs uppercase tracking-wide text-slate-500">{t.nameLabel}</p>
        </div>
        <div>
          <p aria-label="Adopted signature" className="min-h-7 border-b border-slate-900 pb-0.5 text-2xl leading-tight" style={{ fontFamily: styleFont() }}>
            {name.trim() || doctorName}
          </p>
          <p className="mt-1 text-center text-xs text-slate-500">{t.signatureLabel}</p>
        </div>
        <p className="text-sm">{t.dateLabel}: <span className="border-b border-slate-900 px-2">{today}</span></p>
      </div>
    </div>
  );
}

export function SignatureDisplay({ signature }: { signature?: DoctorSignature }) {
  if (!signature) return null;
  return (
    <span className="mt-2 block max-w-sm">
      <span className="block border-b border-current pb-0.5 text-2xl leading-tight" style={{ fontFamily: styleFont() }}>{signature.value}</span>
      <span className="mt-1 block text-center text-xs text-muted-foreground">(Signature)</span>
    </span>
  );
}

export function SigningCertificateDetails({ certificate }: {
  certificate?: SigningCertificate; labels?: Partial<SignatureLabels>;
}) {
  if (!certificate) return null;
  return <p className="mt-2 text-xs text-muted-foreground">Signed {new Date(certificate.signedAt).toLocaleString()} · {certificate.id}</p>;
}
