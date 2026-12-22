import { getAllCanonicalIds, getCanonicalEntry, similarity, foldTransliteration } from "@/services/canonical";
import { medicationVocabulary } from "../previsit-brief/interactions";
import type { Language } from "../previsit-brief/types";
import type { SpecialityId } from "../speciality-config/config";

// One-letter typeahead for intake free-text steps: typing the first letter
// (English, Telugu, Hindi or transliteration) shows suggestions the patient
// can tap or pick with arrow keys + Enter, instead of typing full clinical
// terms. Vocabularies reuse existing sources — canonical symptom map,
// interaction-checker brand/generic list — plus curated localised terms.
// Suggestions only complete text; nothing is auto-submitted, and free text
// remains allowed for anything not listed.

export type SuggestionStep =
  | "chiefComplaint" | "symptoms" | "medications" | "allergies" | "conditions" | "speciality";

export interface Suggestion {
  /** Text shown in the dropdown (patient's language where available). */
  label: string;
  /** Text inserted into the field. */
  insert: string;
  /** Small secondary text, e.g. generic name behind a brand. */
  hint?: string;
}

interface Term {
  en: string;
  te?: string;
  hi?: string;
  /** Extra match strings: transliterations, synonyms. */
  aliases?: string[];
  hint?: string;
  /** Insert English canonical form even in te/hi UI (medicines). */
  insertEn?: boolean;
}

const term = (en: string, te: string, hi: string, aliases: string[] = []): Term =>
  ({ en, te, hi, aliases });

// Curated localised symptoms (canonical map is mostly English synonyms).
const LOCAL_SYMPTOMS: Term[] = [
  term("Fever", "జ్వరం", "बुखार", ["jvaram", "bukhar"]),
  term("Cough", "దగ్గు", "खाँसी", ["daggu", "khansi"]),
  term("Cold / running nose", "జలుబు", "जुकाम", ["jalubu", "jukam"]),
  term("Headache", "తలనొప్పి", "सिर दर्द", ["tala noppi", "sir dard"]),
  term("Body aches", "ఒళ్లు నొప్పులు", "बदन दर्द", ["ollu noppulu", "badan dard"]),
  term("Stomach pain", "కడుపు నొప్పి", "पेट दर्द", ["kadupu noppi", "pet dard"]),
  term("Chest pain", "ఛాతీ నొప్పి", "सीने में दर्द", ["chhati noppi", "seene mein dard"]),
  term("Breathing difficulty", "శ్వాస ఇబ్బంది", "सांस लेने में तकलीफ", ["swasa ibbandi", "saans takleef"]),
  term("Vomiting", "వాంతులు", "उल्टी", ["vantulu", "ulti"]),
  term("Diarrhoea / loose motions", "విరేచనాలు", "दस्त", ["virechanalu", "dast"]),
  term("Weakness / tiredness", "బలహీనత", "कमजोरी", ["balahinatha", "kamjori"]),
  term("Dizziness", "తల తిరగడం", "चक्कर", ["tala tiragadam", "chakkar"]),
  term("Sore throat", "గొంతు నొప్పి", "गले में दर्द", ["gontu noppi", "gale mein dard"]),
  term("Back pain", "వెన్ను నొప్పి", "कमर दर्द", ["vennu noppi", "kamar dard"]),
  term("Joint pain", "కీళ్ల నొప్పులు", "जोड़ों का दर्द", ["keella noppulu", "jodon ka dard"]),
  term("Burning while passing urine", "మూత్రంలో మంట", "पेशाब में जलन", ["mutramlo manta", "peshab mein jalan"]),
  term("Skin rash / itching", "దద్దుర్లు / దురద", "दाने / खुजली", ["daddurlu", "durada", "khujli"]),
  term("Swelling of feet", "కాళ్లు వాపు", "पैरों में सूजन", ["kaallu vaapu", "pairon mein sujan"]),
  term("Loss of appetite", "ఆకలి లేకపోవడం", "भूख न लगना", ["aakali lekapovadam", "bhookh na lagna"]),
  term("Weight loss", "బరువు తగ్గడం", "वज़न घटना", ["baruvu taggadam", "vazan ghatna"]),
  term("Bleeding", "రక్తస్రావం", "रक्तस्राव", ["raktasravam", "raktasraav"]),
  term("Fainting", "మూర్ఛపోవడం", "बेहोशी", ["moorchapovadam", "behosi"]),
  term("Palpitations", "గుండె దడ", "धड़कन तेज़", ["gunde dada", "dhadkan"]),
  term("Constipation", "మలబద్ధకం", "कब्ज़", ["malabaddakam", "kabz"]),
  term("Acidity / heartburn", "ఆమ్లత్వం / గుండెల్లో మంట", "एसिडिटी / सीने में जलन", ["acidity", "gundello manta"]),
];

const CONDITIONS: Term[] = [
  term("Diabetes", "మధుమేహం (షుగర్)", "मधुमेह (शुगर)", ["sugar", "madhumeham", "shugar"]),
  term("High blood pressure", "రక్తపోటు (BP)", "उच्च रक्तचाप (BP)", ["bp", "hypertension", "raktapotu", "rakta chaap"]),
  term("Asthma", "ఆస్తమా", "अस्थमा", ["dama", "aasthama"]),
  term("Thyroid disorder", "థైరాయిడ్", "थायरॉयड", ["thyroid"]),
  term("Heart disease", "గుండె జబ్బు", "हृदय रोग", ["gunde jabbu", "hriday rog"]),
  term("Kidney disease", "మూత్రపిండాల జబ్బు", "गुर्दे की बीमारी", ["kidney", "mutrapindala jabbu", "gurde ki bimari"]),
  term("High cholesterol", "కొలెస్ట్రాల్", "कोलेस्ट्रॉल", ["cholesterol"]),
  term("Epilepsy / fits", "మూర్ఛ", "मिर्गी", ["fits", "moorcha", "mirgi"]),
  term("Arthritis", "కీళ్లవాతం", "गठिया", ["keellavatam", "gathiya"]),
  term("COPD / chronic lung disease", "దీర్ఘకాలిక ఊపిరితిత్తుల జబ్బు", "पुरानी फेफड़ों की बीमारी", ["copd"]),
  term("Liver disease", "కాలేయ జబ్బు", "जिगर की बीमारी", ["kaleya jabbu", "jigar ki bimari"]),
  term("Stroke (past)", "పక్షవాతం (గతంలో)", "लकवा (पहले हुआ)", ["pakshavatam", "lakwa", "paralysis"]),
  term("Cancer", "క్యాన్సర్", "कैंसर", ["cancer"]),
  term("Tuberculosis (TB)", "క్షయ (TB)", "क्षय रोग (TB)", ["tb", "kshaya"]),
  term("Anaemia / low blood", "రక్తహీనత", "खून की कमी", ["raktahinatha", "khoon ki kami", "anemia"]),
  term("PCOS", "PCOS", "PCOS", ["pcod"]),
  term("Depression / anxiety", "నిరాశ / ఆందోళన", "अवसाद / चिंता", ["nirasa", "aandolana", "chinta"]),
  term("Migraine", "పార్శ్వపు నొప్పి (మైగ్రేన్)", "माइग्रेन", ["migraine", "parsvapu noppi"]),
  term("Gastritis / ulcer", "గ్యాస్ట్రిక్ / అల్సర్", "गैस्ट्रिक / अल्सर", ["gastric", "ulcer", "acidity"]),
  term("Prostate enlargement", "ప్రోస్టేట్ వాపు", "प्रोस्टेट बढ़ना", ["prostate"]),
];

const ALLERGENS: Term[] = [
  term("Penicillin", "పెనిసిలిన్", "पेनिसिलिन", ["penicillin"]),
  term("Sulfa drugs", "సల్ఫా మందులు", "सल्फा दवाएँ", ["sulfa", "sulpha"]),
  term("Aspirin", "ఆస్పిరిన్", "एस्पिरिन", ["aspirin", "ecosprin"]),
  term("Ibuprofen / painkillers (NSAID)", "ఇబుప్రోఫెన్ / నొప్పి మందులు", "आइबुप्रोफेन / दर्द की दवा", ["ibuprofen", "nsaid", "brufen", "combiflam"]),
  term("Amoxicillin", "అమోక్సిసిలిన్", "एमोक्सिसिलिन", ["amoxicillin", "augmentin"]),
  term("Cephalosporin antibiotics", "సెఫలోస్పోరిన్", "सेफालोस्पोरिन", ["cephalosporin", "cefixime", "zifi"]),
  term("Contrast dye (scan)", "కాంట్రాస్ట్ డై", "कॉन्ट्रास्ट डाई", ["contrast"]),
  term("Peanuts", "వేరుశనగలు", "मूंगफली", ["peanut", "verusenagalu", "moongphali"]),
  term("Dust", "దుమ్ము", "धूल", ["dust", "dummu", "dhool"]),
  term("Pollen", "పుప్పొడి", "पराग", ["pollen", "puppodi"]),
  term("Latex / gloves", "లేటెక్స్", "लेटेक्स", ["latex"]),
  term("Egg", "గుడ్డు", "अंडा", ["egg", "guddu", "anda"]),
  term("Milk", "పాలు", "दूध", ["milk", "paalu", "doodh"]),
  term("Seafood / prawns", "రొయ్యలు / సముద్ర ఆహారం", "झींगा / समुद्री भोजन", ["prawns", "royyalu", "jhinga"]),
  term("No known allergies", "తెలిసిన అలెర్జీలు లేవు", "कोई ज्ञात एलर्जी नहीं", ["none", "no allergies", "levu", "nahi"]),
];

// Speciality-step terms per preset.
const SPECIALITY_TERMS: Record<SpecialityId, Term[]> = {
  gp: [
    term("Previous treatment taken", "ముందు తీసుకున్న చికిత్స", "पहले लिया इलाज", ["previous treatment"]),
    term("Medicine already taken today", "ఈరోజు ఇప్పటికే తీసుకున్న మందు", "आज पहले से ली दवा", ["already taken"]),
    term("What worries me most", "నాకు ఎక్కువ ఆందోళన", "मुझे सबसे ज़्यादा चिंता", ["worried", "concern"]),
    term("Symptoms getting worse", "లక్షణాలు పెరుగుతున్నాయి", "लक्षण बढ़ रहे हैं", ["worse", "increasing"]),
    term("Symptoms getting better", "లక్షణాలు తగ్గుతున్నాయి", "लक्षण घट रहे हैं", ["better", "improving"]),
    term("Recent travel", "ఇటీవలి ప్రయాణం", "हाल की यात्रा", ["travel"]),
    term("Sick contact at home", "ఇంట్లో అనారోగ్యంతో ఉన్నవారు", "घर में बीमार व्यक्ति", ["contact"]),
    term("Report uploaded", "నివేదిక అప్‌లోడ్ చేశాను", "रिपोर्ट अपलोड की", ["report", "uploaded"]),
  ],
  diabetes: [
    term("Fasting sugar", "ఖాళీ కడుపుతో షుగర్", "खाली पेट शुगर", ["fasting", "fbs"]),
    term("After-food sugar", "తిన్న తర్వాత షుగర్", "खाने के बाद शुगर", ["ppbs", "after food", "postprandial"]),
    term("HbA1c", "HbA1c", "HbA1c", ["hba1c", "a1c"]),
    term("BP reading", "BP విలువ", "BP रीडिंग", ["bp", "blood pressure"]),
    term("Low-sugar episode", "షుగర్ తగ్గిన సందర్భం", "शुगर कम होने की घटना", ["hypo", "low sugar", "sugar dropped"]),
    term("Foot wound / ulcer", "పాదాల గాయం", "पैर का घाव", ["foot wound", "foot ulcer"]),
    term("Numbness in feet", "పాదాల్లో తిమ్మిరి", "पैरों में सुन्नपन", ["numbness", "tingling"]),
    term("Missed medicines", "మందులు మిస్ అయ్యాను", "दवा छूटी", ["missed", "skipped"]),
    term("Blurred vision", "చూపు మసక", "धुंधली नज़र", ["vision", "blurred"]),
    term("Weight change", "బరువు మార్పు", "वज़न में बदलाव", ["weight"]),
  ],
  cardiology: [
    term("Chest pain on walking", "నడిచినప్పుడు ఛాతీ నొప్పి", "चलने पर सीने में दर्द", ["exertional", "walking"]),
    term("Pain eases with rest", "విశ్రాంతితో నొప్పి తగ్గుతుంది", "आराम से दर्द घटता है", ["rest", "eases"]),
    term("Breathlessness lying flat", "పడుకున్నప్పుడు శ్వాస ఇబ్బంది", "लेटने पर सांस की तकलीफ", ["lying flat", "orthopnea"]),
    term("Palpitations", "గుండె దడ", "धड़कन तेज़", ["palpitations", "racing"]),
    term("Fainting", "మూర్ఛపోవడం", "बेहोशी", ["fainting", "fainted"]),
    term("BP reading", "BP విలువ", "BP रीडिंग", ["bp"]),
    term("Previous ECG", "మునుపటి ECG", "पिछली ECG", ["ecg"]),
    term("Previous angiogram / stent", "మునుపటి యాంజియోగ్రామ్ / స్టెంట్", "पिछला एंजियोग्राम / स्टेंट", ["angiogram", "stent", "angioplasty"]),
    term("Swelling of feet", "కాళ్లు వాపు", "पैरों में सूजन", ["swelling", "edema"]),
    term("Blood thinner medicine", "రక్తం పలుచన చేసే మందు", "खून पतला करने की दवा", ["blood thinner", "anticoagulant"]),
  ],
  paediatrics: [
    term("Age", "వయస్సు", "उम्र", ["age", "years", "months"]),
    term("Weight", "బరువు", "वज़न", ["weight", "kg"]),
    term("Feeding less", "తక్కువ తింటున్నాడు/తింటోంది", "कम खा रहा है", ["feeding", "eating less"]),
    term("Urine passed today", "ఈరోజు మూత్రం పోశాడు/పోసింది", "आज पेशाब किया", ["urine"]),
    term("Immunisations up to date", "టీకాలు పూర్తయ్యాయి", "टीके पूरे हैं", ["vaccine", "immunisation", "immunization"]),
    term("Medicine already given", "ఇప్పటికే ఇచ్చిన మందు", "पहले से दी दवा", ["paracetamol given", "already given"]),
    term("Fever since", "జ్వరం ఎప్పటి నుండి", "बुखार कब से", ["fever since"]),
    term("Loose motions", "విరేచనాలు", "दस्त", ["loose motions", "diarrhoea"]),
    term("Vomiting", "వాంతులు", "उल्टी", ["vomiting"]),
    term("Birth weight", "పుట్టినప్పుడు బరువు", "जन्म के समय वज़न", ["birth weight"]),
  ],
  gynae: [
    term("Last period date", "చివరి నెలసరి తేదీ", "आखिरी माहवारी की तारीख़", ["lmp", "last period"]),
    term("Weeks pregnant", "గర్భం వారాలు", "गर्भावस्था के हफ़्ते", ["weeks pregnant", "pregnant"]),
    term("Baby movements normal", "బిడ్డ కదలికలు సాధారణం", "बच्चे की हलचल सामान्य", ["baby movements", "fetal movement"]),
    term("Reduced baby movements", "బిడ్డ కదలికలు తగ్గాయి", "बच्चे की हलचल कम", ["reduced movements"]),
    term("Pain / bleeding", "నొప్పి / రక్తస్రావం", "दर्द / रक्तस्राव", ["bleeding", "pain"]),
    term("White discharge", "తెల్లబట్ట", "सफेद पानी", ["white discharge", "tella batta"]),
    term("Previous scan report", "మునుపటి స్కాన్ నివేదిక", "पिछली स्कैन रिपोर्ट", ["scan", "ultrasound"]),
    term("Previous delivery / caesarean", "మునుపటి ప్రసవం / సిజేరియన్", "पिछला प्रसव / सिज़ेरियन", ["caesarean", "cesarean", "delivery"]),
    term("BP reading", "BP విలువ", "BP रीडिंग", ["bp"]),
    term("Swelling / headache / vision", "వాపు / తలనొప్పి / చూపు", "सूजन / सिर दर्द / नज़र", ["swelling", "headache", "vision"]),
  ],
};

// ── vocabulary assembly (cached) ────────────────────────────────────────────
let symptomTerms: Term[] | null = null;
function symptoms(): Term[] {
  if (symptomTerms) return symptomTerms;
  const byLabel = new Map<string, Term>();
  for (const t of LOCAL_SYMPTOMS) byLabel.set(t.en.toLowerCase(), t);
  for (const id of getAllCanonicalIds()) {
    const e = getCanonicalEntry(id);
    if (!e) continue;
    const key = e.label.toLowerCase();
    const existing = byLabel.get(key);
    if (existing) existing.aliases = [...(existing.aliases ?? []), ...e.synonyms];
    else byLabel.set(key, { en: e.label, aliases: e.synonyms });
  }
  symptomTerms = [...byLabel.values()];
  return symptomTerms;
}

let medTerms: Term[] | null = null;
function medicines(): Term[] {
  if (medTerms) return medTerms;
  medTerms = medicationVocabulary().map((m) => ({
    en: m.name, hint: m.hint, aliases: m.aliases, insertEn: true,
  }));
  return medTerms;
}

function vocabulary(step: SuggestionStep, speciality: SpecialityId): Term[] {
  switch (step) {
    case "chiefComplaint":
    case "symptoms": return symptoms();
    case "medications": return medicines();
    // Drug allergies are common: allergens first, then medicine names.
    case "allergies": return [...ALLERGENS, ...medicines()];
    case "conditions": return CONDITIONS;
    case "speciality": return SPECIALITY_TERMS[speciality] ?? SPECIALITY_TERMS.gp;
  }
}

// ── matching ────────────────────────────────────────────────────────────────
const norm = (s: string) => s.toLowerCase().trim().replace(/\s+/g, " ");

function matchScore(t: Term, q: string): number {
  // 0 exact, 1 prefix, 2 word-prefix, 3 substring; -1 no match.
  let best = -1;
  const candidates: { text: string; alias: boolean }[] = [
    ...[t.en, t.te, t.hi].filter(Boolean).map((text) => ({ text: text as string, alias: false })),
    ...(t.aliases ?? []).map((text) => ({ text, alias: true })),
  ];
  candidates.forEach(({ text: c, alias }) => {
    const n = norm(c);
    // Name prefix beats alias prefix, so "met" surfaces Metformin
    // ahead of brands whose generic alias starts with "met".
    const prefixScore = alias ? 1.5 : 1;
    if (n === q) best = 0;
    else if (n.startsWith(q)) best = best < 0 ? prefixScore : Math.min(best, prefixScore);
    else if (n.split(/[\s/]+/).some((w) => w.startsWith(q))) best = best < 0 ? 2 : Math.min(best, 2);
    else if (q.length >= 2 && n.includes(q)) best = best < 0 ? 3 : Math.min(best, 3);
    // Typo-tolerant: "fevre" → Fever, "metformn" → Metformin.
    else if (q.length >= 4 && Math.max(similarity(q, n), similarity(foldTransliteration(q), foldTransliteration(n))) >= 0.75)
      best = best < 0 ? 4 : Math.min(best, 4);
  });
  return best;
}

export interface TypeaheadResult {
  /** Fragment being completed ("" when no suggestions should show). */
  query: string;
  /** Index in `value` where the fragment starts. */
  replaceStart: number;
  suggestions: Suggestion[];
}

const LIST_STEPS: SuggestionStep[] = ["symptoms", "medications", "allergies", "conditions"];

/**
 * Suggestions for the fragment at the end of `value`. Works from a single
 * letter. For list steps the fragment is the current comma-separated item;
 * for free text (chief complaint / speciality) the longest trailing phrase
 * that matches is completed, so "chest p" → "Chest pain" and
 * "fever and c" → "Cough".
 */
export function getTypeahead(
  step: SuggestionStep,
  value: string,
  language: Language,
  speciality: SpecialityId = "gp",
  limit = 6,
): TypeaheadResult {
  const empty: TypeaheadResult = { query: "", replaceStart: value.length, suggestions: [] };
  if (!value || /\s$/.test(value)) return empty;

  const vocab = vocabulary(step, speciality);
  // Items already entered (earlier comma segments) are not re-suggested.
  const segments = value.split(/[,;\n]/);
  const entered = new Set(segments.slice(0, -1).map(norm).filter(Boolean));

  // Candidate fragments, longest first.
  const segStart = value.length - segments[segments.length - 1].length;
  const seg = segments[segments.length - 1];
  const leading = seg.length - seg.trimStart().length;
  const body = seg.trimStart();
  const words = body.split(/\s+/).filter(Boolean);
  const maxWords = LIST_STEPS.includes(step) ? words.length : Math.min(3, words.length);
  const fragments: { query: string; replaceStart: number }[] = [];
  for (let n = maxWords; n >= 1; n--) {
    const frag = words.slice(words.length - n).join(" ");
    fragments.push({ query: frag, replaceStart: value.length - frag.length });
  }
  void segStart; void leading;

  for (const { query, replaceStart } of fragments) {
    const q = norm(query);
    if (!q) continue;
    const scored = vocab
      .map((t, i) => ({ t, i, score: matchScore(t, q) }))
      .filter(({ t, score }) => score >= 0 && !entered.has(norm(t.en)) &&
        !(t.te && entered.has(norm(t.te))) && !(t.hi && entered.has(norm(t.hi))));
    if (!scored.length) continue;
    // A longer fragment that only substring-matches is probably a sentence,
    // not a term being typed — fall through to the shorter fragment.
    if (query.includes(" ") && scored.every(({ score }) => score >= 3)) continue; // fuzzy single-word still allowed below
    // Vocabulary order is curated (common/localised terms first), so it
    // breaks ties before length — e.g. Penicillin before Pan for allergies.
    scored.sort((x, y) => x.score - y.score || x.i - y.i);
    const seen = new Set<string>();
    const suggestions: Suggestion[] = [];
    for (const { t } of scored) {
      const label = t.insertEn ? t.en : (language === "te" ? t.te : language === "hi" ? t.hi : t.en) ?? t.en;
      if (seen.has(norm(label))) continue;
      seen.add(norm(label));
      suggestions.push({
        label,
        insert: label,
        hint: t.hint ?? (label !== t.en ? t.en : undefined),
      });
      if (suggestions.length >= limit) break;
    }
    if (suggestions.length) return { query, replaceStart, suggestions };
  }
  return empty;
}

/** Replace the fragment with the chosen suggestion; list steps get a
 *  trailing ", " ready for the next item, free text a trailing space. */
export function applySuggestion(
  step: SuggestionStep,
  value: string,
  result: TypeaheadResult,
  suggestion: Suggestion,
): string {
  const head = value.slice(0, result.replaceStart);
  const sep = LIST_STEPS.includes(step) ? ", " : " ";
  return `${head}${suggestion.insert}${sep}`;
}
