// Curated local drug-interaction check for the Pre-Visit Brief.
//
// AUDIT NOTE (2026-12-21): the brief previously checked only 3 hard-coded
// pairs by substring, with no brand->generic mapping, so e.g.
// warfarin + Bactrim (trimethoprim-sulfamethoxazole) silently read as
// "no known pair". The Supabase side has a `drug_interactions` table
// (migration 20260310143314, row count unverified, authenticated-read only)
// and an RxNav-based edge checker whose upstream endpoint is retired
// (see supabase/functions/_shared/drug_interactions.ts) — neither is wired
// into this brief, and this demo flow must not depend on them.
//
// This module is therefore a pharmacist-curated, high-risk pair list with
// Indian brand-name mapping. It is NOT a complete interaction database:
// any medicine it cannot recognise makes the result loudly NOT CHECKED
// (status "unavailable") instead of clean, and a clean result only means
// "no curated pair matched". Production needs a licensed interaction
// source (e.g. DrugBank / Lexicomp / BNF feed) behind the same interface.

import type { InteractionResult } from "./types";

type Flag = InteractionResult["flags"][number];

// Brand / synonym -> generic ingredient(s). Combination brands expand to
// every ingredient so each one is checked.
const BRANDS: Record<string, string[]> = {
  bactrim: ["trimethoprim", "sulfamethoxazole"],
  septran: ["trimethoprim", "sulfamethoxazole"],
  "co-trimoxazole": ["trimethoprim", "sulfamethoxazole"],
  cotrimoxazole: ["trimethoprim", "sulfamethoxazole"],
  ecosprin: ["aspirin"],
  disprin: ["aspirin"],
  "ecosprin av": ["aspirin", "atorvastatin"],
  crocin: ["paracetamol"],
  dolo: ["paracetamol"],
  calpol: ["paracetamol"],
  combiflam: ["ibuprofen", "paracetamol"],
  brufen: ["ibuprofen"],
  voveran: ["diclofenac"],
  zerodol: ["aceclofenac"],
  glycomet: ["metformin"],
  janumet: ["sitagliptin", "metformin"],
  amaryl: ["glimepiride"],
  telma: ["telmisartan"],
  amlong: ["amlodipine"],
  atorva: ["atorvastatin"],
  lipitor: ["atorvastatin"],
  clopilet: ["clopidogrel"],
  plavix: ["clopidogrel"],
  pantocid: ["pantoprazole"],
  pan: ["pantoprazole"],
  omez: ["omeprazole"],
  augmentin: ["amoxicillin", "clavulanate"],
  zifi: ["cefixime"],
  azee: ["azithromycin"],
  ciplox: ["ciprofloxacin"],
  lasix: ["furosemide"],
  aldactone: ["spironolactone"],
  cordarone: ["amiodarone"],
  lanoxin: ["digoxin"],
  tegretol: ["carbamazepine"],
  valparin: ["valproate"],
  eptoin: ["phenytoin"],
  tramazac: ["tramadol"],
  ultracet: ["tramadol", "paracetamol"],
  wysolone: ["prednisolone"],
  omnacortil: ["prednisolone"],
  thyronorm: ["levothyroxine"],
  eltroxin: ["levothyroxine"],
  metrogyl: ["metronidazole"],
  flagyl: ["metronidazole"],
  forcan: ["fluconazole"],
  zyloric: ["allopurinol"],
  imuran: ["azathioprine"],
  folex: ["methotrexate"],
  viagra: ["sildenafil"],
  cialis: ["tadalafil"],
  sorbitrate: ["isosorbide dinitrate"],
  ecosprin75: ["aspirin"],
  acetaminophen: ["paracetamol"],
  rifampicin: ["rifampin"],
  frusemide: ["furosemide"],
  "sodium valproate": ["valproate"],
  "valproic acid": ["valproate"],
  ssri: ["ssri"], // class word patients/doctors sometimes write directly
};

// Ingredient -> pharmacologic classes used by the pair rules.
const CLASSES: Record<string, string[]> = {
  warfarin: ["anticoagulant", "vitamin-k-antagonist"],
  apixaban: ["anticoagulant", "doac"],
  rivaroxaban: ["anticoagulant", "doac"],
  dabigatran: ["anticoagulant", "doac"],
  heparin: ["anticoagulant"],
  enoxaparin: ["anticoagulant"],
  aspirin: ["antiplatelet", "nsaid"],
  clopidogrel: ["antiplatelet"],
  ticagrelor: ["antiplatelet"],
  prasugrel: ["antiplatelet"],
  ibuprofen: ["nsaid"],
  diclofenac: ["nsaid"],
  aceclofenac: ["nsaid"],
  naproxen: ["nsaid"],
  ketorolac: ["nsaid"],
  etoricoxib: ["nsaid"],
  celecoxib: ["nsaid"],
  sertraline: ["ssri", "serotonergic"],
  escitalopram: ["ssri", "serotonergic"],
  fluoxetine: ["ssri", "serotonergic"],
  paroxetine: ["ssri", "serotonergic"],
  citalopram: ["ssri", "serotonergic"],
  venlafaxine: ["snri", "serotonergic"],
  duloxetine: ["snri", "serotonergic"],
  tramadol: ["serotonergic", "opioid"],
  linezolid: ["maoi", "serotonergic"],
  phenelzine: ["maoi", "serotonergic"],
  selegiline: ["maoi", "serotonergic"],
  telmisartan: ["arb"],
  losartan: ["arb"],
  olmesartan: ["arb"],
  valsartan: ["arb"],
  enalapril: ["ace-inhibitor"],
  ramipril: ["ace-inhibitor"],
  lisinopril: ["ace-inhibitor"],
  perindopril: ["ace-inhibitor"],
  hydrochlorothiazide: ["thiazide", "diuretic"],
  chlorthalidone: ["thiazide", "diuretic"],
  furosemide: ["loop-diuretic", "diuretic"],
  spironolactone: ["potassium-sparing", "diuretic"],
  eplerenone: ["potassium-sparing", "diuretic"],
  atenolol: ["beta-blocker"],
  metoprolol: ["beta-blocker"],
  bisoprolol: ["beta-blocker"],
  carvedilol: ["beta-blocker"],
  nebivolol: ["beta-blocker"],
  amlodipine: ["calcium-channel-blocker"],
  verapamil: ["calcium-channel-blocker", "non-dhp-ccb"],
  diltiazem: ["calcium-channel-blocker", "non-dhp-ccb"],
  glimepiride: ["sulfonylurea"],
  gliclazide: ["sulfonylurea"],
  glipizide: ["sulfonylurea"],
  glyburide: ["sulfonylurea"],
  glibenclamide: ["sulfonylurea"],
  insulin: ["insulin"],
  azithromycin: ["macrolide", "qt-prolonging"],
  clarithromycin: ["macrolide", "qt-prolonging", "cyp3a4-inhibitor"],
  erythromycin: ["macrolide", "qt-prolonging", "cyp3a4-inhibitor"],
  ciprofloxacin: ["fluoroquinolone", "qt-prolonging"],
  levofloxacin: ["fluoroquinolone", "qt-prolonging"],
  moxifloxacin: ["fluoroquinolone", "qt-prolonging"],
  ofloxacin: ["fluoroquinolone", "qt-prolonging"],
  fluconazole: ["azole-antifungal", "qt-prolonging"],
  itraconazole: ["azole-antifungal", "cyp3a4-inhibitor"],
  ketoconazole: ["azole-antifungal", "cyp3a4-inhibitor"],
  voriconazole: ["azole-antifungal"],
  amiodarone: ["qt-prolonging", "antiarrhythmic"],
  ondansetron: ["qt-prolonging"],
  domperidone: ["qt-prolonging"],
  hydroxychloroquine: ["qt-prolonging"],
  haloperidol: ["qt-prolonging"],
  simvastatin: ["statin"],
  atorvastatin: ["statin"],
  rosuvastatin: ["statin"],
  sildenafil: ["pde5-inhibitor"],
  tadalafil: ["pde5-inhibitor"],
  nitroglycerin: ["nitrate"],
  "isosorbide mononitrate": ["nitrate"],
  "isosorbide dinitrate": ["nitrate"],
  "potassium chloride": ["potassium"],
  trimethoprim: ["trimethoprim"],
};

// Generics this checker recognises. Anything outside BRANDS + this set is
// "unknown" and forces a loud NOT CHECKED result (never a silent clean).
const KNOWN_GENERICS = new Set<string>([
  ...Object.keys(CLASSES),
  "paracetamol", "cetirizine", "levocetirizine", "fexofenadine", "montelukast",
  "salbutamol", "budesonide", "fluticasone", "prednisolone", "dexamethasone",
  "methylprednisolone", "amoxicillin", "clavulanate", "cefixime", "cefuroxime",
  "ceftriaxone", "doxycycline", "metronidazole", "albendazole", "ivermectin",
  "chloroquine", "artesunate", "metformin", "sitagliptin", "vildagliptin",
  "teneligliptin", "linagliptin", "dapagliflozin", "empagliflozin",
  "pioglitazone", "voglibose", "acarbose", "fenofibrate", "pantoprazole",
  "omeprazole", "esomeprazole", "rabeprazole", "domperidone", "metoclopramide",
  "dicyclomine", "hyoscine", "loperamide", "zinc", "iron", "ferrous sulfate",
  "folic acid", "vitamin d", "calcium", "levothyroxine", "carbimazole",
  "tapentadol", "morphine", "codeine", "pregabalin", "gabapentin",
  "amitriptyline", "nortriptyline", "mirtazapine", "olanzapine", "risperidone",
  "quetiapine", "clozapine", "lithium", "valproate", "carbamazepine",
  "phenytoin", "levetiracetam", "lamotrigine", "clonazepam", "alprazolam",
  "lorazepam", "zolpidem", "digoxin", "tamsulosin", "finasteride",
  "dutasteride", "allopurinol", "colchicine", "methotrexate", "sulfasalazine",
  "azathioprine", "norfloxacin", "acyclovir", "oseltamivir", "rifampin",
  "isoniazid", "pyrazinamide", "ethambutol", "vancomycin", "gentamicin",
  "amikacin", "sulfamethoxazole", "nitrofurantoin", "fosfomycin",
  "phenazopyridine", "oxybutynin", "solifenacin", "mirabegron", "betahistine",
  "cinnarizine", "prochlorperazine", "contrast", "theophylline", "meropenem",
  "imipenem", "piperacillin", "tazobactam", "cefoperazone", "sulbactam",
  "ursodeoxycholic acid", "lactulose", "bisacodyl", "senna", "sucralfate",
  "antacid", "simethicone", "racecadotril", "oral rehydration salts",
  "thiamine", "pyridoxine", "cyanocobalamin", "vitamin b12", "multivitamin",
  "progesterone", "estradiol", "norethisterone", "medroxyprogesterone",
  "clomiphene", "letrozole", "tamoxifen", "anastrozole", "bicalutamide",
  "leuprolide", "octreotide", "desmopressin", "erythropoietin", "filgrastim",
  "tranexamic acid", "etamsylate", "vitamin k", "protamine",
]);

interface Rule {
  a: string; // ingredient or class
  b: string;
  severity: "major" | "moderate";
  description: string;
}

// Curated high-risk pairs. `a`/`b` match an ingredient name or a class above.
const RULES: Rule[] = [
  { a: "warfarin", b: "trimethoprim", severity: "major", description: "Trimethoprim-sulfamethoxazole markedly increases warfarin effect — INR rise and major bleeding risk. Avoid combination or monitor INR closely." },
  { a: "warfarin", b: "aspirin", severity: "major", description: "Increased major bleeding risk (anticoagulant + antiplatelet/NSAID)." },
  { a: "warfarin", b: "nsaid", severity: "major", description: "NSAID with warfarin increases major bleeding risk." },
  { a: "warfarin", b: "antiplatelet", severity: "major", description: "Antiplatelet with warfarin increases major bleeding risk." },
  { a: "warfarin", b: "metronidazole", severity: "major", description: "Metronidazole increases warfarin effect — INR rise and bleeding risk." },
  { a: "warfarin", b: "fluconazole", severity: "major", description: "Fluconazole increases warfarin effect — INR rise and bleeding risk." },
  { a: "warfarin", b: "amiodarone", severity: "major", description: "Amiodarone increases warfarin effect — INR rise; warfarin dose usually needs reduction." },
  { a: "warfarin", b: "ciprofloxacin", severity: "moderate", description: "Ciprofloxacin can increase warfarin effect — monitor INR and bleeding." },
  { a: "warfarin", b: "rifampin", severity: "major", description: "Rifampin markedly reduces warfarin effect — clotting risk; INR monitoring essential." },
  { a: "anticoagulant", b: "nsaid", severity: "major", description: "NSAID with an anticoagulant increases major bleeding risk." },
  { a: "anticoagulant", b: "ssri", severity: "moderate", description: "SSRI with an anticoagulant increases bleeding risk." },
  { a: "doac", b: "cyp3a4-inhibitor", severity: "major", description: "Strong CYP3A4/P-gp inhibitor raises DOAC levels — major bleeding risk." },
  { a: "aspirin", b: "clopidogrel", severity: "moderate", description: "Dual antiplatelet therapy — confirm intended, bleeding risk increased." },
  { a: "aspirin", b: "ibuprofen", severity: "moderate", description: "Ibuprofen can block aspirin's antiplatelet effect and adds bleeding/GI risk." },
  { a: "clopidogrel", b: "omeprazole", severity: "moderate", description: "Omeprazole reduces clopidogrel activation — consider pantoprazole." },
  { a: "clopidogrel", b: "esomeprazole", severity: "moderate", description: "Esomeprazole reduces clopidogrel activation — consider pantoprazole." },
  { a: "methotrexate", b: "trimethoprim", severity: "major", description: "Trimethoprim-sulfamethoxazole with methotrexate — severe myelosuppression/pancytopenia risk. Avoid." },
  { a: "methotrexate", b: "nsaid", severity: "major", description: "NSAID reduces methotrexate clearance — toxicity risk." },
  { a: "allopurinol", b: "azathioprine", severity: "major", description: "Allopurinol markedly increases azathioprine toxicity — dose must be greatly reduced." },
  { a: "valproate", b: "meropenem", severity: "major", description: "Meropenem/carbapenems sharply lower valproate levels — seizure risk. Avoid." },
  { a: "lithium", b: "nsaid", severity: "major", description: "NSAID raises lithium levels — toxicity risk." },
  { a: "lithium", b: "thiazide", severity: "major", description: "Thiazide raises lithium levels — toxicity risk." },
  { a: "lithium", b: "ace-inhibitor", severity: "major", description: "ACE inhibitor raises lithium levels — toxicity risk." },
  { a: "digoxin", b: "amiodarone", severity: "major", description: "Amiodarone raises digoxin levels — toxicity risk; digoxin dose usually halved." },
  { a: "digoxin", b: "verapamil", severity: "major", description: "Verapamil raises digoxin levels and slows heart rate — toxicity/bradycardia risk." },
  { a: "pde5-inhibitor", b: "nitrate", severity: "major", description: "PDE5 inhibitor with nitrate — severe hypotension risk. Contraindicated combination." },
  { a: "beta-blocker", b: "non-dhp-ccb", severity: "major", description: "Beta-blocker with verapamil/diltiazem — bradycardia/heart-block risk." },
  { a: "ace-inhibitor", b: "arb", severity: "major", description: "Dual ACE-inhibitor + ARB blockade — hyperkalaemia, hypotension and renal failure risk." },
  { a: "ace-inhibitor", b: "potassium-sparing", severity: "major", description: "Hyperkalaemia risk (ACE inhibitor + potassium-sparing diuretic)." },
  { a: "arb", b: "potassium-sparing", severity: "major", description: "Hyperkalaemia risk (ARB + potassium-sparing diuretic)." },
  { a: "ace-inhibitor", b: "potassium", severity: "major", description: "Hyperkalaemia risk (ACE inhibitor + potassium supplement)." },
  { a: "arb", b: "potassium", severity: "major", description: "Hyperkalaemia risk (ARB + potassium supplement)." },
  { a: "trimethoprim", b: "ace-inhibitor", severity: "major", description: "Trimethoprim with ACE inhibitor — hyperkalaemia and acute kidney injury risk." },
  { a: "trimethoprim", b: "arb", severity: "major", description: "Trimethoprim with ARB — hyperkalaemia and acute kidney injury risk." },
  { a: "trimethoprim", b: "potassium-sparing", severity: "major", description: "Trimethoprim with potassium-sparing diuretic — hyperkalaemia risk." },
  { a: "nsaid", b: "ace-inhibitor", severity: "moderate", description: "NSAID with ACE inhibitor — renal injury risk, especially with a diuretic (triple whammy)." },
  { a: "nsaid", b: "arb", severity: "moderate", description: "NSAID with ARB — renal injury risk, especially with a diuretic (triple whammy)." },
  { a: "nsaid", b: "diuretic", severity: "moderate", description: "NSAID with diuretic — renal injury / reduced diuretic effect." },
  { a: "sulfonylurea", b: "fluconazole", severity: "major", description: "Fluconazole increases sulfonylurea effect — hypoglycaemia risk." },
  { a: "sulfonylurea", b: "trimethoprim", severity: "major", description: "Trimethoprim-sulfamethoxazole increases sulfonylurea effect — hypoglycaemia risk." },
  { a: "insulin", b: "beta-blocker", severity: "moderate", description: "Beta-blocker can mask hypoglycaemia warning symptoms." },
  { a: "metformin", b: "contrast", severity: "moderate", description: "Iodinated contrast with metformin — lactic acidosis risk; review per renal function/protocol." },
  { a: "ssri", b: "tramadol", severity: "major", description: "Serotonin syndrome and seizure risk (SSRI + tramadol)." },
  { a: "serotonergic", b: "maoi", severity: "major", description: "Serotonergic drug with MAO inhibitor — serotonin syndrome risk. Contraindicated combination." },
  { a: "tramadol", b: "linezolid", severity: "major", description: "Serotonin syndrome risk (tramadol + linezolid)." },
  { a: "qt-prolonging", b: "qt-prolonging", severity: "major", description: "Two QT-prolonging drugs — torsades/QT prolongation risk; ECG and electrolytes review." },
  { a: "statin", b: "clarithromycin", severity: "major", description: "Clarithromycin raises statin levels — rhabdomyolysis risk; usually hold statin." },
  { a: "simvastatin", b: "amlodipine", severity: "moderate", description: "Amlodipine raises simvastatin levels — simvastatin dose cap applies." },
  { a: "clozapine", b: "ciprofloxacin", severity: "major", description: "Ciprofloxacin raises clozapine levels — toxicity risk." },
  { a: "theophylline", b: "ciprofloxacin", severity: "major", description: "Ciprofloxacin raises theophylline levels — toxicity/seizure risk." },
  { a: "levothyroxine", b: "iron", severity: "moderate", description: "Iron reduces levothyroxine absorption — separate administration." },
  { a: "levothyroxine", b: "calcium", severity: "moderate", description: "Calcium reduces levothyroxine absorption — separate administration." },
];

const SALTS = /\b(hydrochloride|hydrobromide|sodium|potassium salt|mesylate|maleate|fumarate|tartrate|succinate|phosphate|sulfate|sulphate|besylate|tosylate|extended release|sr|er|xl|mr|cr|od|ds|forte|plus|tablet|tab|capsule|cap|syrup|injection|cream|ointment|drops)\b/g;

export function normaliseDrugName(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\d+(\.\d+)?\s*(mg|mcg|g|ml|iu|units?|%)?/g, " ")
    .replace(/[^a-z\s-]/g, " ")
    .replace(SALTS, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Resolve one entered medicine name to generic ingredients, or null if unknown. */
export function resolveDrug(raw: string): string[] | null {
  const name = normaliseDrugName(raw);
  if (!name) return null;
  if (BRANDS[name]) return BRANDS[name];
  if (KNOWN_GENERICS.has(name)) return [name];
  // Combination written out, e.g. "trimethoprim sulfamethoxazole",
  // "amoxicillin clavulanate", "sitagliptin metformin".
  const parts = name.split(/\s+(?:and\s+)?/).filter(Boolean);
  const found: string[] = [];
  let rest = ` ${name} `;
  for (const g of KNOWN_GENERICS) {
    if (g.includes(" ") && rest.includes(` ${g} `)) {
      found.push(g);
      rest = rest.replace(` ${g} `, " ");
    }
  }
  for (const p of parts) {
    if (BRANDS[p]) found.push(...BRANDS[p]);
    else if (KNOWN_GENERICS.has(p)) found.push(p);
  }
  const unique = [...new Set(found)];
  // Only accept if every word was accounted for; otherwise it is unknown
  // and must fail loudly rather than partially match.
  const accounted = new Set(unique.flatMap((g) => g.split(" ")));
  const leftover = parts.filter(
    (p) => !accounted.has(p) && !BRANDS[p],
  );
  return unique.length && leftover.length === 0 ? unique : null;
}

function matches(ingredient: string, term: string): boolean {
  return ingredient === term || (CLASSES[ingredient] ?? []).includes(term);
}

export const CURATED_RULE_COUNT = RULES.length;

const titleCase = (s: string) => s.replace(/\b[a-z]/g, (c) => c.toUpperCase());

/** Brand + generic names for intake typeahead, brands hinted with their
 *  generic ingredient(s) so patients recognise their strip. */
export function medicationVocabulary(): { name: string; hint?: string; aliases: string[] }[] {
  const brands = Object.entries(BRANDS)
    .filter(([name]) => name !== "ssri")
    .map(([name, ingredients]) => ({
      name: titleCase(name),
      hint: ingredients.map(titleCase).join(" + "),
      aliases: ingredients,
    }));
  const generics = [...KNOWN_GENERICS]
    .filter((g) => g !== "contrast")
    .map((g) => ({ name: titleCase(g), aliases: [] as string[] }));
  return [...brands, ...generics].sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Local curated interaction check. Never returns a clean "ok" when a
 * medicine could not be recognised — that is NOT CHECKED (unavailable),
 * with any flags that were found still reported.
 */
export function checkInteractionsLocal(meds: { name: string }[]): InteractionResult {
  if (meds.length < 2) return { status: "not_applicable", flags: [] };

  const resolved: { entered: string; ingredients: string[] }[] = [];
  const unknown: string[] = [];
  for (const m of meds) {
    const ingredients = resolveDrug(m.name);
    if (ingredients) resolved.push({ entered: m.name, ingredients });
    else unknown.push(m.name);
  }

  const flags: Flag[] = [];
  const seen = new Set<string>();
  const add = (f: Flag) => {
    const key = `${f.drug_a}+${f.drug_b}:${f.description}`;
    if (!seen.has(key)) {
      seen.add(key);
      flags.push(f);
    }
  };

  // Duplicate ingredient under two names (e.g. Ecosprin + aspirin).
  const ingredientOwners = new Map<string, string[]>();
  for (const r of resolved)
    for (const ing of r.ingredients)
      ingredientOwners.set(ing, [...(ingredientOwners.get(ing) ?? []), r.entered]);
  for (const [ing, owners] of ingredientOwners)
    if (owners.length > 1)
      add({
        drug_a: ing,
        drug_b: ing,
        severity: "moderate",
        description: `Duplicate ${ing} entered more than once (${owners.join(", ")}) — confirm total daily dose.`,
      });

  const ingredients = [...ingredientOwners.keys()];
  for (const rule of RULES) {
    for (const x of ingredients) {
      for (const y of ingredients) {
        if (x === y) continue;
        if (matches(x, rule.a) && matches(y, rule.b)) {
          // Report the actual ingredients, except keep the canonical
          // trimethoprim-sulfamethoxazole name doctors recognise.
          const label = (ing: string) =>
            ing === "trimethoprim" && ingredients.includes("sulfamethoxazole")
              ? "trimethoprim-sulfamethoxazole"
              : ing;
          add({
            drug_a: label(x),
            drug_b: label(y),
            severity: rule.severity,
            description: rule.description,
          });
        }
      }
    }
  }
  // Major first so the doctor sees the worst at the top.
  flags.sort((p, q) => (p.severity === q.severity ? 0 : p.severity === "major" ? -1 : 1));

  if (unknown.length) {
    return {
      status: "unavailable",
      flags,
      error: `NOT CHECKED for unrecognised medicine(s): ${unknown.join(", ")}. The local curated check cannot verify these — manual interaction review required; do not treat as clear.`,
    };
  }
  return { status: "ok", flags };
}
