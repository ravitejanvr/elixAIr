import { FileText, ShieldCheck, Globe, AlertTriangle } from "lucide-react";

const items = [
  { icon: FileText, label: "Pre-Visit Brief + Medication Safety" },
  { icon: ShieldCheck, label: "Assistive — Doctor Signs Off" },
  { icon: Globe, label: "Telugu / Hindi / English Intake" },
  { icon: AlertTriangle, label: "Not for Emergency Use" },
];

const TrustBar = () => (
  <div className="bg-foreground/[0.03] border-b border-border">
    <div className="container mx-auto px-4">
      <div className="flex items-center justify-center gap-4 md:gap-8 py-2 overflow-x-auto">
        {items.map((item) => (
          <div key={item.label} className="flex items-center gap-1.5 shrink-0">
            <item.icon size={13} className="text-primary" />
            <span className="text-[0.65rem] font-medium tracking-wide text-muted-foreground whitespace-nowrap">
              {item.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  </div>
);

export default TrustBar;
