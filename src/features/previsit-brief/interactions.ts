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
// PHASE 3 AUDIT (2026-12-22): sources re-checked — (1) this curated list is
// the only checker wired into brief + post-prescription gate; (2) Supabase
// `drug_interactions` table exists in migration only, contents unverified,
// authenticated-read, NOT wired in; (3) RxNav edge checker upstream retired,
// loud-failure only, NOT wired in. Decision: expand curated list + Indian
// brands, version it, pharmacist-review pack in
// docs/PHARMACIST_INTERACTION_REVIEW.md; licensed source (DrugBank /
// Lexicomp / BNF) remains required before scale-up, behind
// InteractionSource below. Do not wire the unverified table in.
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

  // Phase 3 Indian brand expansion (2026-12-22)
  "telma h": ["telmisartan", "hydrochlorothiazide"],
  "telma am": ["telmisartan", "amlodipine"],
  stamlo: ["amlodipine"], "met xl": ["metoprolol"], concor: ["bisoprolol"],
  "ecosprin gold": ["aspirin", "atorvastatin", "clopidogrel"],
  "clopilet a": ["clopidogrel", "aspirin"], deplatt: ["clopidogrel"],
  rozavel: ["rosuvastatin"], januvia: ["sitagliptin"], galvus: ["vildagliptin"],
  forxiga: ["dapagliflozin"], jardiance: ["empagliflozin"],
  "glycomet gp": ["metformin", "glimepiride"], trajenta: ["linagliptin"],
  ozempic: ["semaglutide"], rybelsus: ["semaglutide"], trulicity: ["dulaglutide"],
  "pan d": ["pantoprazole", "domperidone"], "omez d": ["omeprazole", "domperidone"],
  rantac: ["ranitidine"], allegra: ["fexofenadine"], montair: ["montelukast"],
  asthalin: ["salbutamol"], deriphyllin: ["theophylline"], shelcal: ["calcium"],
  urimax: ["tamsulosin"], finpecia: ["finasteride"], dutas: ["dutasteride"],
  silodal: ["silodosin"], niftas: ["nitrofurantoin"], monocef: ["ceftriaxone"],
  taxim: ["cefotaxime"], lizolid: ["linezolid"], dalacin: ["clindamycin"],
  azithral: ["azithromycin"], claribid: ["clarithromycin"], canditral: ["itraconazole"],
  zovirax: ["acyclovir"], hcqs: ["hydroxychloroquine"], mixtard: ["insulin"],
  huminsulin: ["insulin"], lantus: ["insulin glargine"], glargine: ["insulin glargine"],
  "st johns wort": ["st johns wort"], "st john wort": ["st johns wort"],
  nise: ["nimesulide"], meftal: ["mefenamic acid"],
  "meftal spas": ["mefenamic acid", "dicyclomine"],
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
  nimesulide: ["nsaid"],
  "mefenamic acid": ["nsaid"],
  sertraline: ["ssri", "serotonergic"],
  escitalopram: ["ssri", "serotonergic", "qt-prolonging"],
  fluoxetine: ["ssri", "serotonergic"],
  paroxetine: ["ssri", "serotonergic"],
  citalopram: ["ssri", "serotonergic", "qt-prolonging"],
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
  voriconazole: ["azole-antifungal", "cyp3a4-inhibitor", "qt-prolonging"],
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

  // Phase 3 class expansion
  prednisolone: ["corticosteroid"], dexamethasone: ["corticosteroid"],
  methylprednisolone: ["corticosteroid"], deflazacort: ["corticosteroid"],
  betamethasone: ["corticosteroid"], hydrocortisone: ["corticosteroid"],
  clonazepam: ["benzodiazepine"], alprazolam: ["benzodiazepine"],
  lorazepam: ["benzodiazepine"], diazepam: ["benzodiazepine"],
  morphine: ["opioid"], codeine: ["opioid"], tapentadol: ["opioid"],
  fentanyl: ["opioid"], methadone: ["opioid", "qt-prolonging"],
  pregabalin: ["gabapentinoid"], gabapentin: ["gabapentinoid"],
  carbamazepine: ["enzyme-inducer"], phenytoin: ["enzyme-inducer"],
  rifampin: ["enzyme-inducer"], "st johns wort": ["enzyme-inducer"],
  gentamicin: ["aminoglycoside"], amikacin: ["aminoglycoside"],
  tobramycin: ["aminoglycoside"], vancomycin: ["nephrotoxic"],
  tacrolimus: ["calcineurin-inhibitor"], cyclosporine: ["calcineurin-inhibitor"],
  ciclosporin: ["calcineurin-inhibitor"],
  tamsulosin: ["alpha-blocker"], silodosin: ["alpha-blocker"],
  prazosin: ["alpha-blocker"], doxazosin: ["alpha-blocker"],
  clonidine: ["central-antihypertensive"], aliskiren: ["renin-inhibitor"],
  gemfibrozil: ["fibrate"], fenofibrate: ["fibrate"],
  sumatriptan: ["triptan", "serotonergic"], rizatriptan: ["triptan", "serotonergic"],
  leflunomide: ["immunosuppressant"], mycophenolate: ["immunosuppressant"],
  semaglutide: ["glp1"], dulaglutide: ["glp1"], liraglutide: ["glp1"],
  tirzepatide: ["glp1"], dapagliflozin: ["sglt2"], empagliflozin: ["sglt2"],
  canagliflozin: ["sglt2"], ranitidine: ["h2-blocker"],
  sotalol: ["beta-blocker", "qt-prolonging"], flecainide: ["qt-prolonging"],
  chloroquine: ["qt-prolonging"], risperidone: ["antipsychotic", "qt-prolonging"],
  quetiapine: ["antipsychotic", "qt-prolonging"], olanzapine: ["antipsychotic"],
  amitriptyline: ["tca", "serotonergic", "qt-prolonging"],
  nortriptyline: ["tca", "serotonergic"],
  doxycycline: ["tetracycline"], tetracycline: ["tetracycline"],
  "insulin glargine": ["insulin"],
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
  "ranitidine", "deflazacort", "betamethasone", "hydrocortisone", "diazepam",
  "fentanyl", "methadone", "tobramycin", "tacrolimus", "cyclosporine",
  "ciclosporin", "silodosin", "prazosin", "doxazosin", "clonidine",
  "aliskiren", "gemfibrozil", "sumatriptan", "rizatriptan", "leflunomide",
  "mycophenolate", "semaglutide", "dulaglutide", "liraglutide", "tirzepatide",
  "canagliflozin", "sotalol", "flecainide", "tetracycline", "insulin glargine",
  "st johns wort", "cefotaxime", "clindamycin", "valacyclovir", "tenofovir",
  "entecavir", "sofosbuvir", "daclatasvir", "terbinafine", "repaglinide",
  "saxagliptin", "alogliptin", "ertugliflozin", "cholestyramine",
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

  // Phase 3 expansion (2026-12-22) — pharmacist review pack lists every rule.
  { a: "warfarin", b: "ssri", severity: "major", description: "SSRI with warfarin increases major bleeding risk." },
  { a: "warfarin", b: "clarithromycin", severity: "major", description: "Clarithromycin increases warfarin effect — INR rise and bleeding risk." },
  { a: "warfarin", b: "erythromycin", severity: "major", description: "Erythromycin increases warfarin effect — INR rise and bleeding risk." },
  { a: "warfarin", b: "voriconazole", severity: "major", description: "Voriconazole increases warfarin effect — INR rise and bleeding risk." },
  { a: "warfarin", b: "enzyme-inducer", severity: "major", description: "Enzyme inducer (rifampin/carbamazepine/phenytoin/St John's wort) reduces warfarin effect — clotting risk; INR monitoring essential." },
  { a: "doac", b: "antiplatelet", severity: "major", description: "Antiplatelet with a DOAC increases major bleeding risk — confirm intended combination." },
  { a: "doac", b: "enzyme-inducer", severity: "major", description: "Enzyme inducer lowers DOAC levels — clotting risk; combination usually avoided." },
  { a: "dabigatran", b: "verapamil", severity: "major", description: "Verapamil raises dabigatran levels — major bleeding risk." },
  { a: "dabigatran", b: "amiodarone", severity: "moderate", description: "Amiodarone raises dabigatran levels — bleeding risk." },
  { a: "statin", b: "itraconazole", severity: "major", description: "Itraconazole raises statin levels — rhabdomyolysis risk; usually hold statin." },
  { a: "statin", b: "ketoconazole", severity: "major", description: "Ketoconazole raises statin levels — rhabdomyolysis risk; usually hold statin." },
  { a: "statin", b: "gemfibrozil", severity: "major", description: "Gemfibrozil with statin — myopathy/rhabdomyolysis risk." },
  { a: "simvastatin", b: "verapamil", severity: "moderate", description: "Verapamil raises simvastatin levels — simvastatin dose cap applies." },
  { a: "simvastatin", b: "diltiazem", severity: "moderate", description: "Diltiazem raises simvastatin levels — simvastatin dose cap applies." },
  { a: "simvastatin", b: "amiodarone", severity: "moderate", description: "Amiodarone raises simvastatin levels — simvastatin dose cap applies." },
  { a: "aliskiren", b: "ace-inhibitor", severity: "major", description: "Aliskiren with ACE inhibitor — hyperkalaemia, hypotension and renal failure risk." },
  { a: "aliskiren", b: "arb", severity: "major", description: "Aliskiren with ARB — hyperkalaemia, hypotension and renal failure risk." },
  { a: "eplerenone", b: "clarithromycin", severity: "major", description: "Clarithromycin raises eplerenone levels — hyperkalaemia risk." },
  { a: "eplerenone", b: "itraconazole", severity: "major", description: "Itraconazole raises eplerenone levels — hyperkalaemia risk." },
  { a: "potassium", b: "trimethoprim", severity: "major", description: "Potassium supplement with trimethoprim — hyperkalaemia risk." },
  { a: "potassium", b: "potassium-sparing", severity: "major", description: "Potassium supplement with potassium-sparing diuretic — hyperkalaemia risk." },
  { a: "digoxin", b: "diltiazem", severity: "major", description: "Diltiazem raises digoxin levels and slows heart rate — toxicity/bradycardia risk." },
  { a: "digoxin", b: "clarithromycin", severity: "major", description: "Clarithromycin raises digoxin levels — toxicity risk." },
  { a: "digoxin", b: "erythromycin", severity: "major", description: "Erythromycin raises digoxin levels — toxicity risk." },
  { a: "digoxin", b: "loop-diuretic", severity: "moderate", description: "Loop diuretic hypokalaemia increases digoxin toxicity risk — check potassium." },
  { a: "amiodarone", b: "phenytoin", severity: "moderate", description: "Amiodarone raises phenytoin levels — toxicity risk." },
  { a: "amiodarone", b: "beta-blocker", severity: "moderate", description: "Amiodarone with beta-blocker — bradycardia risk." },
  { a: "beta-blocker", b: "clonidine", severity: "moderate", description: "Beta-blocker with clonidine — bradycardia and rebound hypertension risk on withdrawal." },
  { a: "opioid", b: "benzodiazepine", severity: "major", description: "Opioid with benzodiazepine — respiratory depression and death risk." },
  { a: "opioid", b: "gabapentinoid", severity: "major", description: "Opioid with pregabalin/gabapentin — respiratory depression risk." },
  { a: "ssri", b: "triptan", severity: "moderate", description: "SSRI with triptan — serotonin syndrome risk; monitor." },
  { a: "nsaid", b: "corticosteroid", severity: "major", description: "NSAID with corticosteroid — GI bleeding/ulcer risk." },
  { a: "nsaid", b: "ssri", severity: "moderate", description: "NSAID with SSRI increases GI bleeding risk." },
  { a: "fluoroquinolone", b: "corticosteroid", severity: "moderate", description: "Fluoroquinolone with corticosteroid — tendon rupture risk." },
  { a: "fluoroquinolone", b: "theophylline", severity: "major", description: "Fluoroquinolone (esp. ciprofloxacin) raises theophylline levels — toxicity/seizure risk." },
  { a: "fluoroquinolone", b: "iron", severity: "moderate", description: "Iron reduces fluoroquinolone absorption — separate administration." },
  { a: "fluoroquinolone", b: "calcium", severity: "moderate", description: "Calcium reduces fluoroquinolone absorption — separate administration." },
  { a: "fluoroquinolone", b: "antacid", severity: "moderate", description: "Antacid reduces fluoroquinolone absorption — separate administration." },
  { a: "tetracycline", b: "iron", severity: "moderate", description: "Iron reduces tetracycline/doxycycline absorption — separate administration." },
  { a: "tetracycline", b: "calcium", severity: "moderate", description: "Calcium reduces tetracycline/doxycycline absorption — separate administration." },
  { a: "tetracycline", b: "antacid", severity: "moderate", description: "Antacid reduces tetracycline/doxycycline absorption — separate administration." },
  { a: "aminoglycoside", b: "loop-diuretic", severity: "major", description: "Aminoglycoside with loop diuretic — kidney and hearing toxicity risk." },
  { a: "aminoglycoside", b: "vancomycin", severity: "major", description: "Aminoglycoside with vancomycin — kidney toxicity risk." },
  { a: "vancomycin", b: "loop-diuretic", severity: "moderate", description: "Vancomycin with loop diuretic — kidney/hearing toxicity risk." },
  { a: "methotrexate", b: "leflunomide", severity: "major", description: "Methotrexate with leflunomide — liver and marrow toxicity risk." },
  { a: "methotrexate", b: "amoxicillin", severity: "moderate", description: "Penicillin can reduce methotrexate clearance — toxicity risk." },
  { a: "colchicine", b: "clarithromycin", severity: "major", description: "Clarithromycin raises colchicine levels — potentially fatal toxicity, esp. renal impairment." },
  { a: "colchicine", b: "itraconazole", severity: "major", description: "Itraconazole raises colchicine levels — potentially fatal toxicity." },
  { a: "colchicine", b: "verapamil", severity: "major", description: "Verapamil raises colchicine levels — toxicity risk." },
  { a: "colchicine", b: "cyclosporine", severity: "major", description: "Cyclosporine raises colchicine levels — toxicity risk." },
  { a: "carbamazepine", b: "clarithromycin", severity: "major", description: "Clarithromycin raises carbamazepine levels — toxicity risk." },
  { a: "carbamazepine", b: "erythromycin", severity: "major", description: "Erythromycin raises carbamazepine levels — toxicity risk." },
  { a: "valproate", b: "lamotrigine", severity: "major", description: "Valproate raises lamotrigine levels — rash/serious skin reaction risk; dose adjustment needed." },
  { a: "phenytoin", b: "isoniazid", severity: "major", description: "Isoniazid raises phenytoin levels — toxicity risk." },
  { a: "carbamazepine", b: "isoniazid", severity: "moderate", description: "Isoniazid raises carbamazepine levels — toxicity risk." },
  { a: "clozapine", b: "carbamazepine", severity: "major", description: "Clozapine with carbamazepine — agranulocytosis risk. Avoid." },
  { a: "calcineurin-inhibitor", b: "clarithromycin", severity: "major", description: "Clarithromycin raises tacrolimus/cyclosporine levels — toxicity risk." },
  { a: "calcineurin-inhibitor", b: "itraconazole", severity: "major", description: "Itraconazole raises tacrolimus/cyclosporine levels — toxicity risk." },
  { a: "calcineurin-inhibitor", b: "fluconazole", severity: "major", description: "Fluconazole raises tacrolimus/cyclosporine levels — toxicity risk." },
  { a: "calcineurin-inhibitor", b: "nsaid", severity: "moderate", description: "NSAID with tacrolimus/cyclosporine — kidney toxicity risk." },
  { a: "enzyme-inducer", b: "estradiol", severity: "major", description: "Enzyme inducer reduces hormonal contraceptive/HRT effect — contraceptive failure risk." },
  { a: "enzyme-inducer", b: "progesterone", severity: "major", description: "Enzyme inducer reduces progestogen effect — contraceptive failure risk." },
  { a: "enzyme-inducer", b: "sulfonylurea", severity: "moderate", description: "Enzyme inducer reduces sulfonylurea effect — glucose control may worsen." },
  { a: "sulfonylurea", b: "clarithromycin", severity: "major", description: "Clarithromycin increases sulfonylurea effect — hypoglycaemia risk." },
  { a: "sulfonylurea", b: "beta-blocker", severity: "moderate", description: "Beta-blocker can mask sulfonylurea hypoglycaemia warning symptoms." },
  { a: "corticosteroid", b: "insulin", severity: "moderate", description: "Corticosteroid raises blood glucose — insulin needs may increase." },
  { a: "corticosteroid", b: "sulfonylurea", severity: "moderate", description: "Corticosteroid raises blood glucose — glucose control may worsen." },
  { a: "pde5-inhibitor", b: "alpha-blocker", severity: "moderate", description: "PDE5 inhibitor with alpha-blocker — hypotension risk." },
  { a: "lithium", b: "arb", severity: "major", description: "ARB raises lithium levels — toxicity risk." },
  { a: "theophylline", b: "clarithromycin", severity: "moderate", description: "Clarithromycin raises theophylline levels — toxicity risk." },
  { a: "theophylline", b: "erythromycin", severity: "moderate", description: "Erythromycin raises theophylline levels — toxicity risk." },

  // Reviewer-gap fixes (2026-12-22): paracetamol+warfarin was deliberately
  // excluded in phase 3; independent review recommended adding it moderate
  // (dose-dependent INR rise, ubiquitous OTC paracetamol in India).
  // Domperidone is contraindicated with potent CYP3A4 inhibitors regardless
  // of their own QT effect (MHRA) — explicit rule, not just QT stacking.
  { a: "warfarin", b: "paracetamol", severity: "moderate", description: "Paracetamol can increase warfarin effect (dose/duration-dependent INR rise) — monitor INR and bleeding, esp. regular high-dose paracetamol." },
  { a: "domperidone", b: "cyp3a4-inhibitor", severity: "major", description: "Domperidone with a potent CYP3A4 inhibitor (ketoconazole/itraconazole/clarithromycin/erythromycin/voriconazole) — raised domperidone levels and QT prolongation; contraindicated combination." },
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
  const spaced = name.replace(/-/g, " ").replace(/\s+/g, " ").trim();
  if (BRANDS[spaced]) return BRANDS[spaced];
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

export const INTERACTION_RULESET_VERSION = "curated-2026.12.22-3";
export const CURATED_RULE_COUNT = RULES.length;
export const CURATED_BRAND_COUNT = Object.keys(BRANDS).length;
export const CURATED_GENERIC_COUNT = KNOWN_GENERICS.size;
/** Every rule, for the pharmacist review pack (docs/PHARMACIST_INTERACTION_REVIEW.md). */
export const INTERACTION_RULES: readonly Rule[] = RULES;
/** Ingredient universe + class tags, exported so tests can prove every
 *  rule has a real witness pair and actually fires (no dead rules). */
export const CURATED_INGREDIENTS: readonly string[] = [...KNOWN_GENERICS];
export const INTERACTION_CLASSES: Readonly<Record<string, readonly string[]>> = CLASSES;

/** Interface a licensed interaction source must implement to replace/extend
 *  the curated list. Same loud-failure contract: unknown/unavailable is
 *  never a clean result. */
export interface InteractionSource {
  readonly name: string;
  readonly version: string;
  check(meds: { name: string }[]): InteractionResult | Promise<InteractionResult>;
}
export const curatedInteractionSource: InteractionSource = {
  name: "DATAelixAIr curated high-risk list (not a complete database)",
  version: INTERACTION_RULESET_VERSION,
  check: (meds) => checkInteractionsLocal(meds),
};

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
