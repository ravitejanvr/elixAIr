# Pharmacist Interaction Review Pack — DATAelixAIr

**Ruleset:** `curated-2026.12.22-3` · **Source file:** `src/features/previsit-brief/interactions.ts`

## Purpose
Independent pharmacist review of every curated interaction rule before pilot.
This list is **not a complete interaction database**. Unrecognised medicines
force a loud NOT CHECKED result; a clean result means only that no curated
pair matched. A licensed source (DrugBank / Lexicomp / BNF) is required
before scale-up, behind the `InteractionSource` interface.

## Reviewer instructions
For each rule tick Approve / Amend / Remove, note severity or wording changes,
and flag missing high-risk pairs common in Indian primary care (incl. brands).
Sign-off at the end is required before pilot use with real patients.

## Rules (125)

| # | Drug/class A | Drug/class B | Severity | Doctor-facing description | Review |
|---|---|---|---|---|---|
| 1 | warfarin | trimethoprim | major | Trimethoprim-sulfamethoxazole markedly increases warfarin effect — INR rise and major bleeding risk. Avoid combination or monitor INR closely. | ☐ Approve ☐ Amend ☐ Remove |
| 2 | warfarin | aspirin | major | Increased major bleeding risk (anticoagulant + antiplatelet/NSAID). | ☐ Approve ☐ Amend ☐ Remove |
| 3 | warfarin | nsaid | major | NSAID with warfarin increases major bleeding risk. | ☐ Approve ☐ Amend ☐ Remove |
| 4 | warfarin | antiplatelet | major | Antiplatelet with warfarin increases major bleeding risk. | ☐ Approve ☐ Amend ☐ Remove |
| 5 | warfarin | metronidazole | major | Metronidazole increases warfarin effect — INR rise and bleeding risk. | ☐ Approve ☐ Amend ☐ Remove |
| 6 | warfarin | fluconazole | major | Fluconazole increases warfarin effect — INR rise and bleeding risk. | ☐ Approve ☐ Amend ☐ Remove |
| 7 | warfarin | amiodarone | major | Amiodarone increases warfarin effect — INR rise; warfarin dose usually needs reduction. | ☐ Approve ☐ Amend ☐ Remove |
| 8 | warfarin | ciprofloxacin | moderate | Ciprofloxacin can increase warfarin effect — monitor INR and bleeding. | ☐ Approve ☐ Amend ☐ Remove |
| 9 | warfarin | rifampin | major | Rifampin markedly reduces warfarin effect — clotting risk; INR monitoring essential. | ☐ Approve ☐ Amend ☐ Remove |
| 10 | anticoagulant | nsaid | major | NSAID with an anticoagulant increases major bleeding risk. | ☐ Approve ☐ Amend ☐ Remove |
| 11 | anticoagulant | ssri | moderate | SSRI with an anticoagulant increases bleeding risk. | ☐ Approve ☐ Amend ☐ Remove |
| 12 | doac | cyp3a4-inhibitor | major | Strong CYP3A4/P-gp inhibitor raises DOAC levels — major bleeding risk. | ☐ Approve ☐ Amend ☐ Remove |
| 13 | aspirin | clopidogrel | moderate | Dual antiplatelet therapy — confirm intended, bleeding risk increased. | ☐ Approve ☐ Amend ☐ Remove |
| 14 | aspirin | ibuprofen | moderate | Ibuprofen can block aspirin's antiplatelet effect and adds bleeding/GI risk. | ☐ Approve ☐ Amend ☐ Remove |
| 15 | clopidogrel | omeprazole | moderate | Omeprazole reduces clopidogrel activation — consider pantoprazole. | ☐ Approve ☐ Amend ☐ Remove |
| 16 | clopidogrel | esomeprazole | moderate | Esomeprazole reduces clopidogrel activation — consider pantoprazole. | ☐ Approve ☐ Amend ☐ Remove |
| 17 | methotrexate | trimethoprim | major | Trimethoprim-sulfamethoxazole with methotrexate — severe myelosuppression/pancytopenia risk. Avoid. | ☐ Approve ☐ Amend ☐ Remove |
| 18 | methotrexate | nsaid | major | NSAID reduces methotrexate clearance — toxicity risk. | ☐ Approve ☐ Amend ☐ Remove |
| 19 | allopurinol | azathioprine | major | Allopurinol markedly increases azathioprine toxicity — dose must be greatly reduced. | ☐ Approve ☐ Amend ☐ Remove |
| 20 | valproate | meropenem | major | Meropenem/carbapenems sharply lower valproate levels — seizure risk. Avoid. | ☐ Approve ☐ Amend ☐ Remove |
| 21 | lithium | nsaid | major | NSAID raises lithium levels — toxicity risk. | ☐ Approve ☐ Amend ☐ Remove |
| 22 | lithium | thiazide | major | Thiazide raises lithium levels — toxicity risk. | ☐ Approve ☐ Amend ☐ Remove |
| 23 | lithium | ace-inhibitor | major | ACE inhibitor raises lithium levels — toxicity risk. | ☐ Approve ☐ Amend ☐ Remove |
| 24 | digoxin | amiodarone | major | Amiodarone raises digoxin levels — toxicity risk; digoxin dose usually halved. | ☐ Approve ☐ Amend ☐ Remove |
| 25 | digoxin | verapamil | major | Verapamil raises digoxin levels and slows heart rate — toxicity/bradycardia risk. | ☐ Approve ☐ Amend ☐ Remove |
| 26 | pde5-inhibitor | nitrate | major | PDE5 inhibitor with nitrate — severe hypotension risk. Contraindicated combination. | ☐ Approve ☐ Amend ☐ Remove |
| 27 | beta-blocker | non-dhp-ccb | major | Beta-blocker with verapamil/diltiazem — bradycardia/heart-block risk. | ☐ Approve ☐ Amend ☐ Remove |
| 28 | ace-inhibitor | arb | major | Dual ACE-inhibitor + ARB blockade — hyperkalaemia, hypotension and renal failure risk. | ☐ Approve ☐ Amend ☐ Remove |
| 29 | ace-inhibitor | potassium-sparing | major | Hyperkalaemia risk (ACE inhibitor + potassium-sparing diuretic). | ☐ Approve ☐ Amend ☐ Remove |
| 30 | arb | potassium-sparing | major | Hyperkalaemia risk (ARB + potassium-sparing diuretic). | ☐ Approve ☐ Amend ☐ Remove |
| 31 | ace-inhibitor | potassium | major | Hyperkalaemia risk (ACE inhibitor + potassium supplement). | ☐ Approve ☐ Amend ☐ Remove |
| 32 | arb | potassium | major | Hyperkalaemia risk (ARB + potassium supplement). | ☐ Approve ☐ Amend ☐ Remove |
| 33 | trimethoprim | ace-inhibitor | major | Trimethoprim with ACE inhibitor — hyperkalaemia and acute kidney injury risk. | ☐ Approve ☐ Amend ☐ Remove |
| 34 | trimethoprim | arb | major | Trimethoprim with ARB — hyperkalaemia and acute kidney injury risk. | ☐ Approve ☐ Amend ☐ Remove |
| 35 | trimethoprim | potassium-sparing | major | Trimethoprim with potassium-sparing diuretic — hyperkalaemia risk. | ☐ Approve ☐ Amend ☐ Remove |
| 36 | nsaid | ace-inhibitor | moderate | NSAID with ACE inhibitor — renal injury risk, especially with a diuretic (triple whammy). | ☐ Approve ☐ Amend ☐ Remove |
| 37 | nsaid | arb | moderate | NSAID with ARB — renal injury risk, especially with a diuretic (triple whammy). | ☐ Approve ☐ Amend ☐ Remove |
| 38 | nsaid | diuretic | moderate | NSAID with diuretic — renal injury / reduced diuretic effect. | ☐ Approve ☐ Amend ☐ Remove |
| 39 | sulfonylurea | fluconazole | major | Fluconazole increases sulfonylurea effect — hypoglycaemia risk. | ☐ Approve ☐ Amend ☐ Remove |
| 40 | sulfonylurea | trimethoprim | major | Trimethoprim-sulfamethoxazole increases sulfonylurea effect — hypoglycaemia risk. | ☐ Approve ☐ Amend ☐ Remove |
| 41 | insulin | beta-blocker | moderate | Beta-blocker can mask hypoglycaemia warning symptoms. | ☐ Approve ☐ Amend ☐ Remove |
| 42 | metformin | contrast | moderate | Iodinated contrast with metformin — lactic acidosis risk; review per renal function/protocol. | ☐ Approve ☐ Amend ☐ Remove |
| 43 | ssri | tramadol | major | Serotonin syndrome and seizure risk (SSRI + tramadol). | ☐ Approve ☐ Amend ☐ Remove |
| 44 | serotonergic | maoi | major | Serotonergic drug with MAO inhibitor — serotonin syndrome risk. Contraindicated combination. | ☐ Approve ☐ Amend ☐ Remove |
| 45 | tramadol | linezolid | major | Serotonin syndrome risk (tramadol + linezolid). | ☐ Approve ☐ Amend ☐ Remove |
| 46 | qt-prolonging | qt-prolonging | major | Two QT-prolonging drugs — torsades/QT prolongation risk; ECG and electrolytes review. | ☐ Approve ☐ Amend ☐ Remove |
| 47 | statin | clarithromycin | major | Clarithromycin raises statin levels — rhabdomyolysis risk; usually hold statin. | ☐ Approve ☐ Amend ☐ Remove |
| 48 | simvastatin | amlodipine | moderate | Amlodipine raises simvastatin levels — simvastatin dose cap applies. | ☐ Approve ☐ Amend ☐ Remove |
| 49 | clozapine | ciprofloxacin | major | Ciprofloxacin raises clozapine levels — toxicity risk. | ☐ Approve ☐ Amend ☐ Remove |
| 50 | theophylline | ciprofloxacin | major | Ciprofloxacin raises theophylline levels — toxicity/seizure risk. | ☐ Approve ☐ Amend ☐ Remove |
| 51 | levothyroxine | iron | moderate | Iron reduces levothyroxine absorption — separate administration. | ☐ Approve ☐ Amend ☐ Remove |
| 52 | levothyroxine | calcium | moderate | Calcium reduces levothyroxine absorption — separate administration. | ☐ Approve ☐ Amend ☐ Remove |
| 53 | warfarin | ssri | major | SSRI with warfarin increases major bleeding risk. | ☐ Approve ☐ Amend ☐ Remove |
| 54 | warfarin | clarithromycin | major | Clarithromycin increases warfarin effect — INR rise and bleeding risk. | ☐ Approve ☐ Amend ☐ Remove |
| 55 | warfarin | erythromycin | major | Erythromycin increases warfarin effect — INR rise and bleeding risk. | ☐ Approve ☐ Amend ☐ Remove |
| 56 | warfarin | voriconazole | major | Voriconazole increases warfarin effect — INR rise and bleeding risk. | ☐ Approve ☐ Amend ☐ Remove |
| 57 | warfarin | enzyme-inducer | major | Enzyme inducer (rifampin/carbamazepine/phenytoin/St John's wort) reduces warfarin effect — clotting risk; INR monitoring essential. | ☐ Approve ☐ Amend ☐ Remove |
| 58 | doac | antiplatelet | major | Antiplatelet with a DOAC increases major bleeding risk — confirm intended combination. | ☐ Approve ☐ Amend ☐ Remove |
| 59 | doac | enzyme-inducer | major | Enzyme inducer lowers DOAC levels — clotting risk; combination usually avoided. | ☐ Approve ☐ Amend ☐ Remove |
| 60 | dabigatran | verapamil | major | Verapamil raises dabigatran levels — major bleeding risk. | ☐ Approve ☐ Amend ☐ Remove |
| 61 | dabigatran | amiodarone | moderate | Amiodarone raises dabigatran levels — bleeding risk. | ☐ Approve ☐ Amend ☐ Remove |
| 62 | statin | itraconazole | major | Itraconazole raises statin levels — rhabdomyolysis risk; usually hold statin. | ☐ Approve ☐ Amend ☐ Remove |
| 63 | statin | ketoconazole | major | Ketoconazole raises statin levels — rhabdomyolysis risk; usually hold statin. | ☐ Approve ☐ Amend ☐ Remove |
| 64 | statin | gemfibrozil | major | Gemfibrozil with statin — myopathy/rhabdomyolysis risk. | ☐ Approve ☐ Amend ☐ Remove |
| 65 | simvastatin | verapamil | moderate | Verapamil raises simvastatin levels — simvastatin dose cap applies. | ☐ Approve ☐ Amend ☐ Remove |
| 66 | simvastatin | diltiazem | moderate | Diltiazem raises simvastatin levels — simvastatin dose cap applies. | ☐ Approve ☐ Amend ☐ Remove |
| 67 | simvastatin | amiodarone | moderate | Amiodarone raises simvastatin levels — simvastatin dose cap applies. | ☐ Approve ☐ Amend ☐ Remove |
| 68 | aliskiren | ace-inhibitor | major | Aliskiren with ACE inhibitor — hyperkalaemia, hypotension and renal failure risk. | ☐ Approve ☐ Amend ☐ Remove |
| 69 | aliskiren | arb | major | Aliskiren with ARB — hyperkalaemia, hypotension and renal failure risk. | ☐ Approve ☐ Amend ☐ Remove |
| 70 | eplerenone | clarithromycin | major | Clarithromycin raises eplerenone levels — hyperkalaemia risk. | ☐ Approve ☐ Amend ☐ Remove |
| 71 | eplerenone | itraconazole | major | Itraconazole raises eplerenone levels — hyperkalaemia risk. | ☐ Approve ☐ Amend ☐ Remove |
| 72 | potassium | trimethoprim | major | Potassium supplement with trimethoprim — hyperkalaemia risk. | ☐ Approve ☐ Amend ☐ Remove |
| 73 | potassium | potassium-sparing | major | Potassium supplement with potassium-sparing diuretic — hyperkalaemia risk. | ☐ Approve ☐ Amend ☐ Remove |
| 74 | digoxin | diltiazem | major | Diltiazem raises digoxin levels and slows heart rate — toxicity/bradycardia risk. | ☐ Approve ☐ Amend ☐ Remove |
| 75 | digoxin | clarithromycin | major | Clarithromycin raises digoxin levels — toxicity risk. | ☐ Approve ☐ Amend ☐ Remove |
| 76 | digoxin | erythromycin | major | Erythromycin raises digoxin levels — toxicity risk. | ☐ Approve ☐ Amend ☐ Remove |
| 77 | digoxin | loop-diuretic | moderate | Loop diuretic hypokalaemia increases digoxin toxicity risk — check potassium. | ☐ Approve ☐ Amend ☐ Remove |
| 78 | amiodarone | phenytoin | moderate | Amiodarone raises phenytoin levels — toxicity risk. | ☐ Approve ☐ Amend ☐ Remove |
| 79 | amiodarone | beta-blocker | moderate | Amiodarone with beta-blocker — bradycardia risk. | ☐ Approve ☐ Amend ☐ Remove |
| 80 | beta-blocker | clonidine | moderate | Beta-blocker with clonidine — bradycardia and rebound hypertension risk on withdrawal. | ☐ Approve ☐ Amend ☐ Remove |
| 81 | opioid | benzodiazepine | major | Opioid with benzodiazepine — respiratory depression and death risk. | ☐ Approve ☐ Amend ☐ Remove |
| 82 | opioid | gabapentinoid | major | Opioid with pregabalin/gabapentin — respiratory depression risk. | ☐ Approve ☐ Amend ☐ Remove |
| 83 | ssri | triptan | moderate | SSRI with triptan — serotonin syndrome risk; monitor. | ☐ Approve ☐ Amend ☐ Remove |
| 84 | nsaid | corticosteroid | major | NSAID with corticosteroid — GI bleeding/ulcer risk. | ☐ Approve ☐ Amend ☐ Remove |
| 85 | nsaid | ssri | moderate | NSAID with SSRI increases GI bleeding risk. | ☐ Approve ☐ Amend ☐ Remove |
| 86 | fluoroquinolone | corticosteroid | moderate | Fluoroquinolone with corticosteroid — tendon rupture risk. | ☐ Approve ☐ Amend ☐ Remove |
| 87 | fluoroquinolone | theophylline | major | Fluoroquinolone (esp. ciprofloxacin) raises theophylline levels — toxicity/seizure risk. | ☐ Approve ☐ Amend ☐ Remove |
| 88 | fluoroquinolone | iron | moderate | Iron reduces fluoroquinolone absorption — separate administration. | ☐ Approve ☐ Amend ☐ Remove |
| 89 | fluoroquinolone | calcium | moderate | Calcium reduces fluoroquinolone absorption — separate administration. | ☐ Approve ☐ Amend ☐ Remove |
| 90 | fluoroquinolone | antacid | moderate | Antacid reduces fluoroquinolone absorption — separate administration. | ☐ Approve ☐ Amend ☐ Remove |
| 91 | tetracycline | iron | moderate | Iron reduces tetracycline/doxycycline absorption — separate administration. | ☐ Approve ☐ Amend ☐ Remove |
| 92 | tetracycline | calcium | moderate | Calcium reduces tetracycline/doxycycline absorption — separate administration. | ☐ Approve ☐ Amend ☐ Remove |
| 93 | tetracycline | antacid | moderate | Antacid reduces tetracycline/doxycycline absorption — separate administration. | ☐ Approve ☐ Amend ☐ Remove |
| 94 | aminoglycoside | loop-diuretic | major | Aminoglycoside with loop diuretic — kidney and hearing toxicity risk. | ☐ Approve ☐ Amend ☐ Remove |
| 95 | aminoglycoside | vancomycin | major | Aminoglycoside with vancomycin — kidney toxicity risk. | ☐ Approve ☐ Amend ☐ Remove |
| 96 | vancomycin | loop-diuretic | moderate | Vancomycin with loop diuretic — kidney/hearing toxicity risk. | ☐ Approve ☐ Amend ☐ Remove |
| 97 | methotrexate | leflunomide | major | Methotrexate with leflunomide — liver and marrow toxicity risk. | ☐ Approve ☐ Amend ☐ Remove |
| 98 | methotrexate | amoxicillin | moderate | Penicillin can reduce methotrexate clearance — toxicity risk. | ☐ Approve ☐ Amend ☐ Remove |
| 99 | colchicine | clarithromycin | major | Clarithromycin raises colchicine levels — potentially fatal toxicity, esp. renal impairment. | ☐ Approve ☐ Amend ☐ Remove |
| 100 | colchicine | itraconazole | major | Itraconazole raises colchicine levels — potentially fatal toxicity. | ☐ Approve ☐ Amend ☐ Remove |
| 101 | colchicine | verapamil | major | Verapamil raises colchicine levels — toxicity risk. | ☐ Approve ☐ Amend ☐ Remove |
| 102 | colchicine | cyclosporine | major | Cyclosporine raises colchicine levels — toxicity risk. | ☐ Approve ☐ Amend ☐ Remove |
| 103 | carbamazepine | clarithromycin | major | Clarithromycin raises carbamazepine levels — toxicity risk. | ☐ Approve ☐ Amend ☐ Remove |
| 104 | carbamazepine | erythromycin | major | Erythromycin raises carbamazepine levels — toxicity risk. | ☐ Approve ☐ Amend ☐ Remove |
| 105 | valproate | lamotrigine | major | Valproate raises lamotrigine levels — rash/serious skin reaction risk; dose adjustment needed. | ☐ Approve ☐ Amend ☐ Remove |
| 106 | phenytoin | isoniazid | major | Isoniazid raises phenytoin levels — toxicity risk. | ☐ Approve ☐ Amend ☐ Remove |
| 107 | carbamazepine | isoniazid | moderate | Isoniazid raises carbamazepine levels — toxicity risk. | ☐ Approve ☐ Amend ☐ Remove |
| 108 | clozapine | carbamazepine | major | Clozapine with carbamazepine — agranulocytosis risk. Avoid. | ☐ Approve ☐ Amend ☐ Remove |
| 109 | calcineurin-inhibitor | clarithromycin | major | Clarithromycin raises tacrolimus/cyclosporine levels — toxicity risk. | ☐ Approve ☐ Amend ☐ Remove |
| 110 | calcineurin-inhibitor | itraconazole | major | Itraconazole raises tacrolimus/cyclosporine levels — toxicity risk. | ☐ Approve ☐ Amend ☐ Remove |
| 111 | calcineurin-inhibitor | fluconazole | major | Fluconazole raises tacrolimus/cyclosporine levels — toxicity risk. | ☐ Approve ☐ Amend ☐ Remove |
| 112 | calcineurin-inhibitor | nsaid | moderate | NSAID with tacrolimus/cyclosporine — kidney toxicity risk. | ☐ Approve ☐ Amend ☐ Remove |
| 113 | enzyme-inducer | estradiol | major | Enzyme inducer reduces hormonal contraceptive/HRT effect — contraceptive failure risk. | ☐ Approve ☐ Amend ☐ Remove |
| 114 | enzyme-inducer | progesterone | major | Enzyme inducer reduces progestogen effect — contraceptive failure risk. | ☐ Approve ☐ Amend ☐ Remove |
| 115 | enzyme-inducer | sulfonylurea | moderate | Enzyme inducer reduces sulfonylurea effect — glucose control may worsen. | ☐ Approve ☐ Amend ☐ Remove |
| 116 | sulfonylurea | clarithromycin | major | Clarithromycin increases sulfonylurea effect — hypoglycaemia risk. | ☐ Approve ☐ Amend ☐ Remove |
| 117 | sulfonylurea | beta-blocker | moderate | Beta-blocker can mask sulfonylurea hypoglycaemia warning symptoms. | ☐ Approve ☐ Amend ☐ Remove |
| 118 | corticosteroid | insulin | moderate | Corticosteroid raises blood glucose — insulin needs may increase. | ☐ Approve ☐ Amend ☐ Remove |
| 119 | corticosteroid | sulfonylurea | moderate | Corticosteroid raises blood glucose — glucose control may worsen. | ☐ Approve ☐ Amend ☐ Remove |
| 120 | pde5-inhibitor | alpha-blocker | moderate | PDE5 inhibitor with alpha-blocker — hypotension risk. | ☐ Approve ☐ Amend ☐ Remove |
| 121 | lithium | arb | major | ARB raises lithium levels — toxicity risk. | ☐ Approve ☐ Amend ☐ Remove |
| 122 | theophylline | clarithromycin | moderate | Clarithromycin raises theophylline levels — toxicity risk. | ☐ Approve ☐ Amend ☐ Remove |
| 123 | theophylline | erythromycin | moderate | Erythromycin raises theophylline levels — toxicity risk. | ☐ Approve ☐ Amend ☐ Remove |
| 124 | warfarin | paracetamol | moderate | Paracetamol can increase warfarin effect (dose/duration-dependent INR rise) — monitor INR and bleeding, esp. regular high-dose paracetamol. | ☐ Approve ☐ Amend ☐ Remove |
| 125 | domperidone | cyp3a4-inhibitor | major | Domperidone with a potent CYP3A4 inhibitor (ketoconazole/itraconazole/clarithromycin/erythromycin/voriconazole) — raised domperidone levels and QT prolongation; contraindicated combination. | ☐ Approve ☐ Amend ☐ Remove |

## Also review
- [ ] Brand→generic mapping (Indian brands incl. combinations) — spot-check strips
- [ ] Duplicate-ingredient flag wording
- [ ] NOT CHECKED wording for unrecognised medicines
- [ ] Post-prescription gate: new drug checked against current meds/allergies
- [ ] Missing pairs / classes to add: ______________________

## Sign-off

| Field | Entry |
|---|---|
| Pharmacist name / registration no. | |
| Date | |
| Decision | ☐ Approved for pilot ☐ Approved with amendments ☐ Not approved |
| Amendments required | |

Amendments must be applied, ruleset version bumped, tests updated, and this
pack regenerated before pilot.
