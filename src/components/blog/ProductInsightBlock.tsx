import { Link } from "react-router-dom";
import { ArrowRight, Cpu } from "lucide-react";
import type { ArticleCategory } from "@/lib/blog-data";

interface ProductInsight {
  heading: string;
  body: string;
  featureName: string;
  featurePath: string;
}

const INSIGHTS_BY_CATEGORY: Record<string, ProductInsight> = {
  "Clinical AI & Decision Support": {
    heading: "How DATAelixAIr Approaches This",
    body: "DATAelixAIr turns pre-visit intake into a one-page draft brief for doctor sign-off. It does not diagnose or prescribe.",
    featureName: "Pre-Visit Brief Demo",
    featurePath: "/previsit-demo",
  },
  "Patient Safety & Clinical Governance": {
    heading: "How DATAelixAIr Addresses Safety",
    body: "The brief flags known interaction pairs and allergy conflicts for doctor review. If a check cannot run, it says so — never a silent all-clear.",
    featureName: "Medication-Safety Checks",
    featurePath: "/#security",
  },
  "Healthcare Operations & Workflow": {
    heading: "How DATAelixAIr Optimises Workflow",
    body: "Intake is collected before the visit in Telugu, Hindi or English, so the consultation does not start from a blank page. Effects on time are being measured, not yet proven.",
    featureName: "Pre-Visit Workflow",
    featurePath: "/#product",
  },
  "Digital Health & Interoperability": {
    heading: "How DATAelixAIr Enables Connectivity",
    body: "Intake is structured rather than free text alone. FHIR/ABDM interoperability is on the roadmap, not yet live.",
    featureName: "Interoperability Roadmap",
    featurePath: "/vision",
  },
  "Research & Evidence": {
    heading: "How DATAelixAIr Uses Evidence",
    body: "We link to external research and label it as such. Third-party papers are not DATAelixAIr evidence, and no guideline endorsement is claimed.",
    featureName: "Our Vision",
    featurePath: "/vision",
  },
};

interface Props {
  category: ArticleCategory;
}

export default function ProductInsightBlock({ category }: Props) {
  const insight = INSIGHTS_BY_CATEGORY[category] || INSIGHTS_BY_CATEGORY["Clinical AI & Decision Support"];

  return (
    <div className="rounded-xl border border-primary/15 bg-primary/[0.03] p-5 my-8">
      <div className="flex items-center gap-2 mb-3">
        <div className="h-6 w-6 rounded-md bg-primary/10 flex items-center justify-center">
          <Cpu className="h-3.5 w-3.5 text-primary" />
        </div>
        <h3 className="font-display text-sm font-bold text-foreground">{insight.heading}</h3>
      </div>
      <p className="text-sm text-muted-foreground leading-relaxed mb-4">
        {insight.body}
      </p>
      <Link
        to={insight.featurePath}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline underline-offset-2 transition-colors"
      >
        Learn about {insight.featureName} <ArrowRight size={12} />
      </Link>
    </div>
  );
}
