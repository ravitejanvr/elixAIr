import type { Language } from "../previsit-brief/types";
import { RED_FLAG_OPTIONS, STEPS, type RedFlagId, type StepId } from "../intake-flow/flow";

// Speciality presets + clinic/doctor customisation.
//
// Config is plain versioned JSON so the same document can later live in a
// database row per clinic/doctor and travel with a visit token. Resolution
// order (most specific wins):
//   built-in defaults  <-  clinic layer  <-  speciality preset  <-  doctor layer
// i.e. inheritance clinic -> speciality -> doctor, doctor override last.
//
// Safety guardrails are enforced in resolveConfig(), not just the admin UI:
// consent/review/red-flag steps, the red-flag + interaction + sign-off brief
// sections, and at least one language / red-flag choice can never be
// configured away. Customisation changes presentation and questions; it
// never disables a safety check.

export type SpecialityId = "gp" | "diabetes" | "cardiology" | "paediatrics" | "gynae";
export type BriefSectionId =
  | "summary" | "redFlags" | "symptoms" | "medications"
  | "allergiesConditions" | "interaction" | "timeline" | "signOff" | "audit";

export const BRIEF_SECTIONS: BriefSectionId[] = [
  "summary", "redFlags", "symptoms", "medications",
  "allergiesConditions", "interaction", "timeline", "signOff", "audit",
];
export const LOCKED_STEPS: StepId[] = ["language", "chiefComplaint", "redFlags", "consent", "review"];
export const LOCKED_BRIEF_SECTIONS: BriefSectionId[] = ["redFlags", "interaction", "signOff"];
export const ALL_LANGUAGES: Language[] = ["en", "te", "hi"];

export interface LocalisedText { en: string; te: string; hi: string }

/** One config layer. Every field optional; absent = inherit. */
export interface ConfigLayer {
  speciality?: SpecialityId;
  clinicName?: string;
  doctorName?: string;
  languages?: Language[];
  defaultLanguage?: Language;
  enabledSteps?: StepId[];
  redFlagOptions?: RedFlagId[];
  briefSections?: BriefSectionId[];
  specialityQuestion?: LocalisedText;
  specialityPlaceholder?: LocalisedText;
  focusAreas?: string[];
}

export interface ResolvedConfig {
  version: 1;
  speciality: SpecialityId;
  clinicName: string;
  doctorName: string;
  languages: Language[];
  defaultLanguage: Language;
  enabledSteps: StepId[];
  redFlagOptions: RedFlagId[];
  briefSections: BriefSectionId[];
  specialityQuestion: LocalisedText;
  specialityPlaceholder: LocalisedText;
  focusAreas: string[];
}

export interface SpecialityPreset extends Required<Omit<ConfigLayer, "clinicName" | "doctorName">> {
  id: SpecialityId;
  label: string;
  description: string;
}

const q = (en: string, te: string, hi: string): LocalisedText => ({ en, te, hi });
const ALL_STEPS = [...STEPS];
const ALL_SECTIONS = [...BRIEF_SECTIONS];

export const SPECIALITY_PRESETS: Record<SpecialityId, SpecialityPreset> = {
  gp: {
    id: "gp", label: "General practice (GP)",
    description: "Undifferentiated presentations: complaint, duration, red flags, medicines, allergies.",
    speciality: "gp", languages: [...ALL_LANGUAGES], defaultLanguage: "te",
    enabledSteps: ALL_STEPS,
    redFlagOptions: ["chestPain", "breathingDifficulty", "weaknessSlurred", "bleeding", "selfHarm", "none"],
    briefSections: ALL_SECTIONS,
    specialityQuestion: q(
      "Anything else the doctor should know before you meet?",
      "వైద్యుడిని కలిసే ముందు ఇంకేమైనా తెలియజేయాలా?",
      "डॉक्टर से मिलने से पहले कुछ और बताना है?",
    ),
    specialityPlaceholder: q("e.g. previous treatment, what worries you most", "ఉదా. మునుపటి చికిత్స, మీకు ఎక్కువ ఆందోళన ఏమిటి", "जैसे पिछला इलाज, सबसे ज़्यादा चिंता क्या है"),
    focusAreas: ["Chief complaint", "Red flags", "Medicines & allergies"],
  },
  diabetes: {
    id: "diabetes", label: "Diabetes / endocrinology",
    description: "Sugar/BP readings, medicines and adherence, low-sugar episodes, foot problems, reports.",
    speciality: "diabetes", languages: [...ALL_LANGUAGES], defaultLanguage: "te",
    enabledSteps: ALL_STEPS,
    redFlagOptions: ["chestPain", "breathingDifficulty", "lowBloodSugar", "footWoundUlcer", "bleeding", "none"],
    briefSections: ALL_SECTIONS,
    specialityQuestion: q(
      "Recent sugar / BP readings, low-sugar episodes, or foot wounds? (values if you know them)",
      "ఇటీవలి షుగర్ / BP విలువలు, షుగర్ తగ్గిన సందర్భాలు, లేదా పాదాల గాయాలు ఉన్నాయా? (తెలిస్తే విలువలు రాయండి)",
      "हाल की शुगर / BP रीडिंग, शुगर कम होने की घटनाएँ, या पैर के घाव? (पता हो तो मान लिखें)",
    ),
    specialityPlaceholder: q("e.g. fasting 160, after food 240, BP 140/90, HbA1c 8.2", "ఉదా. ఖాళీ కడుపుతో 160, తిన్న తర్వాత 240, BP 140/90, HbA1c 8.2", "जैसे खाली पेट 160, खाने के बाद 240, BP 140/90, HbA1c 8.2"),
    focusAreas: ["Glucose / BP / HbA1c", "Medicine adherence", "Hypoglycaemia", "Foot risk"],
  },
  cardiology: {
    id: "cardiology", label: "Cardiology",
    description: "Chest pain character, breathlessness, palpitations/fainting, BP, cardiac medicines, ECG reports.",
    speciality: "cardiology", languages: [...ALL_LANGUAGES], defaultLanguage: "te",
    enabledSteps: ALL_STEPS,
    redFlagOptions: ["chestPain", "breathingDifficulty", "faintingPalpitations", "weaknessSlurred", "bleeding", "none"],
    briefSections: ALL_SECTIONS,
    specialityQuestion: q(
      "Chest pain / breathlessness details: when it comes, what brings it on, BP readings, previous ECG or heart tests?",
      "ఛాతీ నొప్పి / శ్వాస ఇబ్బంది వివరాలు: ఎప్పుడు వస్తుంది, దేనివల్ల వస్తుంది, BP విలువలు, మునుపటి ECG లేదా గుండె పరీక్షలు?",
      "सीने के दर्द / साँस की तकलीफ़ का विवरण: कब होता है, किससे बढ़ता है, BP रीडिंग, पिछली ECG या हृदय जाँच?",
    ),
    specialityPlaceholder: q("e.g. pain on walking uphill, eases with rest, BP 150/95", "ఉదా. నడిచినప్పుడు నొప్పి, విశ్రాంతితో తగ్గుతుంది, BP 150/95", "जैसे चलने पर दर्द, आराम से कम, BP 150/95"),
    focusAreas: ["Chest-pain character", "Exertional symptoms", "BP", "Anticoagulant / antiplatelet medicines"],
  },
  paediatrics: {
    id: "paediatrics", label: "Paediatrics",
    description: "Caregiver answers for the child: fever, feeding, urine, immunisation, weight, medicines given.",
    speciality: "paediatrics", languages: [...ALL_LANGUAGES], defaultLanguage: "te",
    enabledSteps: ALL_STEPS,
    redFlagOptions: ["infantFeverPoorFeeding", "breathingDifficulty", "bleeding", "weaknessSlurred", "none"],
    briefSections: ALL_SECTIONS,
    specialityQuestion: q(
      "Child's age and weight, feeding/urine today, immunisations up to date, any medicine already given?",
      "పిల్లల వయస్సు, బరువు, ఈరోజు తినడం/మూత్రం, టీకాలు పూర్తయ్యాయా, ఇప్పటికే ఏదైనా మందు ఇచ్చారా?",
      "बच्चे की उम्र और वज़न, आज खाना/पेशाब, टीके पूरे हैं क्या, कोई दवा पहले से दी है?",
    ),
    specialityPlaceholder: q("e.g. 2 years, 11 kg, eating less, paracetamol given at 8am", "ఉదా. 2 సంవత్సరాలు, 11 kg, తక్కువ తింటున్నాడు, ఉదయం 8 గంటలకు paracetamol ఇచ్చాము", "जैसे 2 साल, 11 kg, कम खा रहा है, सुबह 8 बजे paracetamol दिया"),
    focusAreas: ["Age / weight", "Feeding & hydration", "Immunisation", "Caregiver concern"],
  },
  gynae: {
    id: "gynae", label: "Gynaecology / obstetrics",
    description: "Periods, pregnancy details, pain/bleeding, baby movements, previous scans and reports.",
    speciality: "gynae", languages: [...ALL_LANGUAGES], defaultLanguage: "te",
    enabledSteps: ALL_STEPS,
    redFlagOptions: ["pregnancyPainBleeding", "reducedFetalMovement", "severeHeadacheVision", "bleeding", "breathingDifficulty", "none"],
    briefSections: ALL_SECTIONS,
    specialityQuestion: q(
      "Last period date, pregnancy weeks if pregnant, pain/bleeding, baby movements, previous scan reports?",
      "చివరి నెలసరి తేదీ, గర్భవతి అయితే ఎన్ని వారాలు, నొప్పి/రక్తస్రావం, బిడ్డ కదలికలు, మునుపటి స్కాన్ నివేదికలు?",
      "आखिरी माहवारी की तारीख़, गर्भवती हैं तो कितने हफ़्ते, दर्द/रक्तस्राव, बच्चे की हलचल, पिछली स्कैन रिपोर्ट?",
    ),
    specialityPlaceholder: q("e.g. 24 weeks pregnant, baby moving normally, scan report uploaded", "ఉదా. 24 వారాల గర్భం, బిడ్డ కదలికలు సాధారణం, స్కాన్ నివేదిక అప్‌లోడ్ చేశాను", "जैसे 24 हफ़्ते की गर्भावस्था, बच्चे की हलचल सामान्य, स्कैन रिपोर्ट अपलोड की"),
    focusAreas: ["LMP / gestation", "Pain & bleeding", "Fetal movements", "Scans & reports"],
  },
};

export const SPECIALITY_IDS = Object.keys(SPECIALITY_PRESETS) as SpecialityId[];

const uniq = <T,>(xs: T[]): T[] => [...new Set(xs)];

/** Apply safety guardrails + canonical ordering to any resolved config. */
export function enforceGuardrails(c: ResolvedConfig): ResolvedConfig {
  const languages = uniq(c.languages.filter((l) => ALL_LANGUAGES.includes(l)));
  const enabledSteps = STEPS.filter((s) => LOCKED_STEPS.includes(s) || c.enabledSteps.includes(s));
  const redFlagOptions = RED_FLAG_OPTIONS.filter(
    (r) => r === "none" || c.redFlagOptions.includes(r),
  );
  const briefSections = BRIEF_SECTIONS.filter(
    (s) => LOCKED_BRIEF_SECTIONS.includes(s) || c.briefSections.includes(s),
  );
  return {
    ...c,
    languages: languages.length ? languages : ["en"],
    defaultLanguage: languages.includes(c.defaultLanguage) ? c.defaultLanguage : (languages[0] ?? "en"),
    enabledSteps,
    // Never present an empty checklist: keep at least the core GP flags.
    redFlagOptions: redFlagOptions.length > 1
      ? redFlagOptions
      : ["chestPain", "breathingDifficulty", "bleeding", "none"],
    briefSections,
  };
}

/**
 * Resolve effective config: defaults <- clinic <- speciality preset <- doctor.
 * The speciality is taken from the most specific layer that names one
 * (doctor, then clinic), defaulting to GP.
 */
export function resolveConfig(layers: {
  clinic?: ConfigLayer;
  doctor?: ConfigLayer;
} = {}): ResolvedConfig {
  const speciality = layers.doctor?.speciality ?? layers.clinic?.speciality ?? "gp";
  const preset = SPECIALITY_PRESETS[speciality] ?? SPECIALITY_PRESETS.gp;
  const merged: ResolvedConfig = {
    version: 1,
    speciality: preset.id,
    clinicName: "Demo Clinic (synthetic)",
    doctorName: "Dr Demo (synthetic)",
    languages: [...ALL_LANGUAGES],
    defaultLanguage: "te",
    enabledSteps: ALL_STEPS,
    redFlagOptions: [...RED_FLAG_OPTIONS],
    briefSections: ALL_SECTIONS,
    specialityQuestion: SPECIALITY_PRESETS.gp.specialityQuestion,
    specialityPlaceholder: SPECIALITY_PRESETS.gp.specialityPlaceholder,
    focusAreas: SPECIALITY_PRESETS.gp.focusAreas,
  };
  // Clinic base first, then the speciality preset refines clinical content
  // (questions / red flags / brief sections) without overriding clinic
  // languages or names, then the doctor layer overrides anything.
  const presetLayer: ConfigLayer = {
    enabledSteps: preset.enabledSteps,
    redFlagOptions: preset.redFlagOptions,
    briefSections: preset.briefSections,
    specialityQuestion: preset.specialityQuestion,
    specialityPlaceholder: preset.specialityPlaceholder,
    focusAreas: preset.focusAreas,
  };
  for (const layer of [layers.clinic, presetLayer, layers.doctor]) {
    if (!layer) continue;
    if (layer.clinicName) merged.clinicName = layer.clinicName;
    if (layer.doctorName) merged.doctorName = layer.doctorName;
    if (layer.languages) merged.languages = layer.languages;
    if (layer.defaultLanguage) merged.defaultLanguage = layer.defaultLanguage;
    if (layer.enabledSteps) merged.enabledSteps = layer.enabledSteps;
    if (layer.redFlagOptions) merged.redFlagOptions = layer.redFlagOptions;
    if (layer.briefSections) merged.briefSections = layer.briefSections;
    if (layer.specialityQuestion) merged.specialityQuestion = layer.specialityQuestion;
    if (layer.specialityPlaceholder) merged.specialityPlaceholder = layer.specialityPlaceholder;
    if (layer.focusAreas) merged.focusAreas = layer.focusAreas;
  }
  return enforceGuardrails(merged);
}

/** Steps the patient actually sees, in flow order. */
export const stepsForConfig = (c: ResolvedConfig): StepId[] =>
  STEPS.filter((s) => c.enabledSteps.includes(s));

export const sectionEnabled = (c: ResolvedConfig, s: BriefSectionId): boolean =>
  c.briefSections.includes(s);

// ── persistence / transport (demo: localStorage + URL; production: DB row) ──
export const CONFIG_STORAGE_KEY = "dataelixair.specialityConfig.v1";

export interface StoredConfig { clinic: ConfigLayer; doctor: ConfigLayer }

export function loadStoredConfig(storage: Pick<Storage, "getItem"> | undefined =
  typeof window !== "undefined" ? window.localStorage : undefined): StoredConfig {
  try {
    const raw = storage?.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return { clinic: {}, doctor: {} };
    const parsed = JSON.parse(raw) as Partial<StoredConfig>;
    return { clinic: parsed.clinic ?? {}, doctor: parsed.doctor ?? {} };
  } catch {
    return { clinic: {}, doctor: {} };
  }
}

export function saveStoredConfig(stored: StoredConfig, storage: Pick<Storage, "setItem"> | undefined =
  typeof window !== "undefined" ? window.localStorage : undefined): void {
  try { storage?.setItem(CONFIG_STORAGE_KEY, JSON.stringify(stored)); } catch { /* demo only */ }
}

export const effectiveStoredConfig = (): ResolvedConfig => resolveConfig(loadStoredConfig());

/** URL-safe encoding so an admin preview link carries the exact config. */
export function encodeConfigParam(c: ResolvedConfig): string {
  const json = JSON.stringify(c);
  const b64 = typeof btoa !== "undefined"
    ? btoa(unescape(encodeURIComponent(json)))
    : Buffer.from(json, "utf8").toString("base64");
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeConfigParam(param: string | null | undefined): ResolvedConfig | null {
  if (!param) return null;
  try {
    const b64 = param.replace(/-/g, "+").replace(/_/g, "/");
    const json = typeof atob !== "undefined"
      ? decodeURIComponent(escape(atob(b64)))
      : Buffer.from(b64, "base64").toString("utf8");
    const parsed = JSON.parse(json) as Partial<ResolvedConfig>;
    if (parsed.version !== 1 || !parsed.speciality || !(parsed.speciality in SPECIALITY_PRESETS)) return null;
    // Re-resolve through guardrails: a hand-edited link cannot disable safety.
    return enforceGuardrails({ ...resolveConfig({ doctor: { speciality: parsed.speciality } }), ...parsed, version: 1 });
  } catch {
    return null;
  }
}
