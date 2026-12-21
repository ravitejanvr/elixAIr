import { scanCanonical, getCanonicalEntry } from "@/services/canonical";
import { EXTRA_SYMPTOM_TERMS } from "./stabilise";
import type { Language } from "../previsit-brief/types";

// Doctor-style follow-up protocols for the top-25 symptoms. The patient
// never picks a category: complaint voice/text is mapped internally to
// canonical symptoms (with their body-system category from the canonical
// map), and the matching protocol questions are asked one at a time,
// branching on answers. Answers already stated in the complaint are
// pre-filled and skipped — except red-flag probes, which are pre-filled
// but still confirmed by tap (same safety rule as the red-flag checklist).

export type Localised = Record<Language, string>;
const L = (en: string, te: string, hi: string): Localised => ({ en, te, hi });

export interface FollowupOption { value: string; label: Localised }
export interface FollowupQuestion {
  key: string; // `${canonicalId}:${questionId}`
  canonicalId: string;
  category: string; // internal body-system category, never shown as a picker
  symptomLabel: Localised;
  questionId: string;
  text: Localised;
  options: FollowupOption[];
  multi?: boolean;
  showIf?: { questionId: string; equals?: string; notEquals?: string };
  confirmRequired?: boolean;
}

interface Spec {
  id: string; label: Localised;
  associated: [string, string, string][]; // [canonical value, te, hi]
  redFlag: Localised; redFlagKeywords: string[];
}

const A = (value: string, te: string, hi: string): [string, string, string] => [value, te, hi];

export const PROTOCOL_SPECS: Spec[] = [
  { id: "FEVER", label: L("Fever", "జ్వరం", "बुखार"),
    associated: [A("chills", "వణుకు", "कँपकँपी"), A("cough", "దగ్గు", "खाँसी"), A("body aches", "ఒళ్లు నొప్పులు", "बदन दर्द"), A("rash", "దద్దుర్లు", "चकत्ते"), A("burning urine", "మూత్రంలో మంట", "पेशाब में जलन")],
    redFlag: L("fever above 39°C, confusion, or fits", "39°C పైన జ్వరం, గందరగోళం లేదా మూర్ఛ", "39°C से ज़्यादा बुखार, भ्रम या दौरे"),
    redFlagKeywords: ["high fever", "fits", "confusion", "మూర్ఛ", "दौरे"] },
  { id: "COUGH", label: L("Cough", "దగ్గు", "खाँसी"),
    associated: [A("fever", "జ్వరం", "बुखार"), A("phlegm", "కఫం", "बलगम"), A("breathlessness", "శ్వాస ఇబ్బంది", "साँस फूलना"), A("chest pain", "ఛాతీ నొప్పి", "सीने में दर्द"), A("runny nose", "జలుబు", "जुकाम")],
    redFlag: L("coughing blood or severe breathlessness", "దగ్గులో రక్తం లేదా తీవ్ర శ్వాస ఇబ్బంది", "खाँसी में खून या तेज़ साँस फूलना"),
    redFlagKeywords: ["blood in cough", "coughing blood", "రక్తం", "खून"] },
  { id: "CHEST_PAIN", label: L("Chest pain", "ఛాతీ నొప్పి", "सीने में दर्द"),
    associated: [A("sweating", "చెమట", "पसीना"), A("breathlessness", "శ్వాస ఇబ్బంది", "साँस फूलना"), A("pain to arm or jaw", "చేయి/దవడకు నొప్పి", "बाँह/जबड़े तक दर्द"), A("nausea", "వికారం", "मतली"), A("palpitations", "గుండె దడ", "धड़कन तेज़")],
    redFlag: L("pain spreading to arm/jaw, sweating, or breathlessness now", "చేయి/దవడకు వ్యాపించే నొప్పి, చెమట లేదా శ్వాస ఇబ్బంది", "बाँह/जबड़े तक फैलता दर्द, पसीना या साँस फूलना"),
    redFlagKeywords: ["left arm", "jaw", "sweating", "చెమట", "पसीना"] },
  { id: "DYSPNEA", label: L("Breathlessness", "శ్వాస ఇబ్బంది", "साँस फूलना"),
    associated: [A("wheezing", "గురక శబ్దం", "सीटी जैसी आवाज़"), A("chest pain", "ఛాతీ నొప్పి", "सीने में दर्द"), A("leg swelling", "కాళ్ల వాపు", "पैरों में सूजन"), A("cannot lie flat", "పడుకోలేకపోవడం", "लेट नहीं पाना"), A("fever", "జ్వరం", "बुखार")],
    redFlag: L("breathless at rest or lips turning blue", "విశ్రాంతిలోనూ శ్వాస ఇబ్బంది లేదా పెదవులు నీలం", "आराम में भी साँस फूलना या होंठ नीले"),
    redFlagKeywords: ["at rest", "blue lips", "నీలం", "नीले"] },
  { id: "ABDOMINAL_PAIN", label: L("Stomach pain", "కడుపు నొప్పి", "पेट दर्द"),
    associated: [A("vomiting", "వాంతులు", "उल्टी"), A("diarrhoea", "విరేచనాలు", "दस्त"), A("fever", "జ్వరం", "बुखार"), A("burning urine", "మూత్రంలో మంట", "पेशाब में जलन"), A("acidity", "అసిడిటీ", "एसिडिटी")],
    redFlag: L("severe pain, vomiting blood, or black stools", "తీవ్ర నొప్పి, రక్త వాంతి లేదా నల్ల మలం", "तेज़ दर्द, खून की उल्टी या काला मल"),
    redFlagKeywords: ["vomiting blood", "black stool", "నల్ల మలం", "काला मल"] },
  { id: "HEADACHE", label: L("Headache", "తలనొప్పి", "सिर दर्द"),
    associated: [A("nausea", "వికారం", "मतली"), A("vomiting", "వాంతులు", "उल्टी"), A("light sensitivity", "వెలుగు చూడలేకపోవడం", "रोशनी से तकलीफ़"), A("vision changes", "చూపు మార్పు", "नज़र में बदलाव"), A("fever", "జ్వరం", "बुखार")],
    redFlag: L("worst-ever sudden headache, weakness, or neck stiffness", "అకస్మాత్తుగా తీవ్ర తలనొప్పి, బలహీనత లేదా మెడ బిగుసు", "अचानक सबसे तेज़ सिर दर्द, कमज़ोरी या गर्दन अकड़न"),
    redFlagKeywords: ["worst", "neck stiffness", "మెడ బిగుసు", "गर्दन"] },
  { id: "VOMITING", label: L("Vomiting", "వాంతులు", "उल्टी"),
    associated: [A("diarrhoea", "విరేచనాలు", "दस्त"), A("fever", "జ్వరం", "बुखार"), A("stomach pain", "కడుపు నొప్పి", "पेट दर्द"), A("headache", "తలనొప్పి", "सिर दर्द"), A("cannot keep fluids", "నీళ్లు కూడా నిలవకపోవడం", "पानी भी न रुकना")],
    redFlag: L("blood in vomit or unable to keep any fluids down", "వాంతిలో రక్తం లేదా ద్రవాలు నిలవకపోవడం", "उल्टी में खून या कोई तरल न रुकना"),
    redFlagKeywords: ["blood", "రక్తం", "खून"] },
  { id: "DIARRHEA", label: L("Diarrhoea", "విరేచనాలు", "दस्त"),
    associated: [A("fever", "జ్వరం", "बुखार"), A("stomach cramps", "కడుపు తిప్పడం", "पेट में मरोड़"), A("vomiting", "వాంతులు", "उल्टी"), A("blood in stool", "మలంలో రక్తం", "मल में खून"), A("thirst/dry mouth", "దాహం/నోరు ఎండిపోవడం", "प्यास/मुँह सूखना")],
    redFlag: L("blood in stool, very little urine, or dizziness", "మలంలో రక్తం, మూత్రం తగ్గడం లేదా తల తిరగడం", "मल में खून, पेशाब बहुत कम या चक्कर"),
    redFlagKeywords: ["blood in stool", "no urine", "రక్తం", "खून"] },
  { id: "BACK_PAIN", label: L("Back pain", "వీపు నొప్పి", "पीठ दर्द"),
    associated: [A("leg pain/numbness", "కాలి నొప్పి/మొద్దుబారడం", "पैर दर्द/सुन्नपन"), A("fever", "జ్వరం", "बुखार"), A("injury/fall", "గాయం/పడిపోవడం", "चोट/गिरना"), A("urine problems", "మూత్ర సమస్యలు", "पेशाब की समस्या")],
    redFlag: L("leg weakness or loss of bladder/bowel control", "కాళ్ల బలహీనత లేదా మూత్రం/మలం ఆపుకోలేకపోవడం", "पैरों में कमज़ोरी या पेशाब/मल पर नियंत्रण न रहना"),
    redFlagKeywords: ["leg weakness", "bladder", "బలహీనత", "कमज़ोरी"] },
  { id: "JOINT_PAIN", label: L("Joint pain", "కీళ్ల నొప్పి", "जोड़ों का दर्द"),
    associated: [A("swelling", "వాపు", "सूजन"), A("morning stiffness", "ఉదయం బిగుసు", "सुबह अकड़न"), A("fever", "జ్వరం", "बुखार"), A("rash", "దద్దుర్లు", "चकत्ते"), A("injury", "గాయం", "चोट")],
    redFlag: L("hot swollen joint with fever, or unable to bear weight", "జ్వరంతో వేడిగా వాచిన కీలు లేదా బరువు మోయలేకపోవడం", "बुखार के साथ गर्म सूजा जोड़ या वज़न न उठा पाना"),
    redFlagKeywords: ["hot joint", "cannot walk", "వాచిన", "सूजा"] },
  { id: "RASH", label: L("Rash", "దద్దుర్లు", "चकत्ते"),
    associated: [A("itching", "దురద", "खुजली"), A("fever", "జ్వరం", "बुखार"), A("swelling of lips/face", "పెదవులు/ముఖం వాపు", "होंठ/चेहरे की सूजन"), A("new medicine/food", "కొత్త మందు/ఆహారం", "नई दवा/खाना"), A("blisters", "బొబ్బలు", "छाले")],
    redFlag: L("lip/tongue swelling or difficulty breathing", "పెదవులు/నాలుక వాపు లేదా శ్వాస ఇబ్బంది", "होंठ/जीभ की सूजन या साँस में तकलीफ़"),
    redFlagKeywords: ["lip swelling", "tongue swelling", "వాపు", "सूजन"] },
  { id: "DYSURIA", label: L("Burning urine", "మూత్రంలో మంట", "पेशाब में जलन"),
    associated: [A("frequent urine", "తరచు మూత్రం", "बार-बार पेशाब"), A("fever", "జ్వరం", "बुखार"), A("back/flank pain", "వీపు పక్క నొప్పి", "पीठ के किनारे दर्द"), A("blood in urine", "మూత్రంలో రక్తం", "पेशाब में खून"), A("discharge", "స్రావం", "स्राव")],
    redFlag: L("unable to pass urine, blood in urine, or high fever", "మూత్రం రాకపోవడం, మూత్రంలో రక్తం లేదా ఎక్కువ జ్వరం", "पेशाब न आना, पेशाब में खून या तेज़ बुखार"),
    redFlagKeywords: ["cannot pass urine", "blood in urine", "రక్తం", "खून"] },
  { id: "DIZZINESS", label: L("Dizziness", "తల తిరగడం", "चक्कर"),
    associated: [A("room spinning", "గది తిరుగుతున్నట్లు", "कमरा घूमता लगना"), A("nausea", "వికారం", "मतली"), A("ear ringing/hearing change", "చెవిలో శబ్దం/వినికిడి మార్పు", "कान में आवाज़/सुनने में बदलाव"), A("fainting", "మూర్ఛపోవడం", "बेहोशी"), A("weakness", "బలహీనత", "कमज़ोरी")],
    redFlag: L("fainting, weakness, slurred speech, or chest pain", "మూర్ఛ, బలహీనత, మాట తడబడడం లేదా ఛాతీ నొప్పి", "बेहोशी, कमज़ोरी, बोलने में लड़खड़ाहट या सीने में दर्द"),
    redFlagKeywords: ["fainted", "slurred", "మూర్ఛ", "बेहोशी"] },
  { id: "WEAKNESS", label: L("Weakness", "బలహీనత", "कमज़ोरी"),
    associated: [A("one-sided", "ఒక వైపు మాత్రమే", "एक तरफ़ ही"), A("numbness", "మొద్దుబారడం", "सुन्नपन"), A("speech difficulty", "మాట ఇబ్బంది", "बोलने में तकलीफ़"), A("fever", "జ్వరం", "बुखार"), A("weight loss", "బరువు తగ్గడం", "वज़न घटना")],
    redFlag: L("sudden one-sided weakness or face droop", "అకస్మాత్తుగా ఒక వైపు బలహీనత లేదా ముఖం వాలడం", "अचानक एक तरफ़ कमज़ोरी या चेहरा लटकना"),
    redFlagKeywords: ["one side", "face droop", "ఒక వైపు", "एक तरफ़"] },
  { id: "PALPITATIONS", label: L("Palpitations", "గుండె దడ", "धड़कन तेज़"),
    associated: [A("chest pain", "ఛాతీ నొప్పి", "सीने में दर्द"), A("breathlessness", "శ్వాస ఇబ్బంది", "साँस फूलना"), A("dizziness", "తల తిరగడం", "चक्कर"), A("fainting", "మూర్ఛపోవడం", "बेहोशी"), A("thyroid problem", "థైరాయిడ్ సమస్య", "थायरॉइड समस्या")],
    redFlag: L("fainting, chest pain, or severe breathlessness with it", "దానితో మూర్ఛ, ఛాతీ నొప్పి లేదా తీవ్ర శ్వాస ఇబ్బంది", "इसके साथ बेहोशी, सीने में दर्द या तेज़ साँस फूलना"),
    redFlagKeywords: ["fainted", "chest pain", "మూర్ఛ", "बेहोशी"] },
  { id: "SWELLING", label: L("Swelling", "వాపు", "सूजन"),
    associated: [A("both legs", "రెండు కాళ్లు", "दोनों पैर"), A("one leg only", "ఒక కాలు మాత్రమే", "एक ही पैर"), A("breathlessness", "శ్వాస ఇబ్బంది", "साँस फूलना"), A("pain/redness", "నొప్పి/ఎరుపు", "दर्द/लाली"), A("face swelling", "ముఖం వాపు", "चेहरे की सूजन")],
    redFlag: L("one painful swollen leg, or swelling with breathlessness", "నొప్పితో వాచిన ఒక కాలు లేదా శ్వాస ఇబ్బందితో వాపు", "दर्द वाला एक सूजा पैर या साँस फूलने के साथ सूजन"),
    redFlagKeywords: ["one leg", "breathless", "ఒక కాలు", "एक पैर"] },
  { id: "SORE_THROAT", label: L("Sore throat", "గొంతు నొప్పి", "गले में दर्द"),
    associated: [A("fever", "జ్వరం", "बुखार"), A("cough", "దగ్గు", "खाँसी"), A("difficulty swallowing", "మింగడం కష్టం", "निगलने में तकलीफ़"), A("voice change", "గొంతు మార్పు", "आवाज़ में बदलाव"), A("ear pain", "చెవి నొప్పి", "कान दर्द")],
    redFlag: L("unable to swallow saliva or difficulty breathing", "లాలాజలం మింగలేకపోవడం లేదా శ్వాస ఇబ్బంది", "लार न निगल पाना या साँस में तकलीफ़"),
    redFlagKeywords: ["cannot swallow", "drooling", "మింగలేక", "निगल"] },
  { id: "NASAL_CONGESTION", label: L("Blocked nose / cold", "జలుబు / ముక్కు దిబ్బడ", "जुकाम / नाक बंद"),
    associated: [A("sneezing", "తుమ్ములు", "छींकें"), A("fever", "జ్వరం", "बुखार"), A("face/sinus pain", "ముఖం/సైనస్ నొప్పి", "चेहरे/साइनस दर्द"), A("cough", "దగ్గు", "खाँसी"), A("loss of smell", "వాసన తెలియకపోవడం", "गंध न आना")],
    redFlag: L("swelling around eye or severe face pain with fever", "కంటి చుట్టూ వాపు లేదా జ్వరంతో తీవ్ర ముఖ నొప్పి", "आँख के आसपास सूजन या बुखार के साथ तेज़ चेहरे का दर्द"),
    redFlagKeywords: ["eye swelling", "కంటి వాపు", "आँख"] },
  { id: "BODY_ACHES", label: L("Body aches", "ఒళ్లు నొప్పులు", "बदन दर्द"),
    associated: [A("fever", "జ్వరం", "बुखार"), A("weakness", "బలహీనత", "कमज़ोरी"), A("joint pain", "కీళ్ల నొప్పి", "जोड़ों का दर्द"), A("rash", "దద్దుర్లు", "चकत्ते"), A("dark urine", "ముదురు మూత్రం", "गहरा पेशाब")],
    redFlag: L("severe weakness, dark/very little urine, or high fever", "తీవ్ర బలహీనత, ముదురు/తక్కువ మూత్రం లేదా ఎక్కువ జ్వరం", "तेज़ कमज़ोरी, गहरा/बहुत कम पेशाब या तेज़ बुखार"),
    redFlagKeywords: ["dark urine", "no urine", "ముదురు మూత్రం", "गहरा पेशाब"] },
  { id: "FATIGUE", label: L("Tiredness", "అలసట", "थकान"),
    associated: [A("weight change", "బరువు మార్పు", "वज़न में बदलाव"), A("poor sleep", "నిద్ర సరిపోకపోవడం", "नींद ठीक न होना"), A("breathlessness", "శ్వాస ఇబ్బంది", "साँस फूलना"), A("low mood", "మనసు బాగోలేకపోవడం", "मन उदास"), A("increased thirst/urine", "ఎక్కువ దాహం/మూత్రం", "ज़्यादा प्यास/पेशाब")],
    redFlag: L("chest pain, severe breathlessness, or fainting", "ఛాతీ నొప్పి, తీవ్ర శ్వాస ఇబ్బంది లేదా మూర్ఛ", "सीने में दर्द, तेज़ साँस फूलना या बेहोशी"),
    redFlagKeywords: ["fainted", "chest pain", "మూర్ఛ", "बेहोशी"] },
  { id: "NAUSEA", label: L("Nausea", "వికారం", "मतली"),
    associated: [A("vomiting", "వాంతులు", "उल्टी"), A("stomach pain", "కడుపు నొప్పి", "पेट दर्द"), A("dizziness", "తల తిరగడం", "चक्कर"), A("headache", "తలనొప్పి", "सिर दर्द"), A("possible pregnancy", "గర్భం అనుమానం", "गर्भावस्था की संभावना")],
    redFlag: L("severe headache, chest pain, or repeated vomiting", "తీవ్ర తలనొప్పి, ఛాతీ నొప్పి లేదా పదేపదే వాంతులు", "तेज़ सिर दर्द, सीने में दर्द या बार-बार उल्टी"),
    redFlagKeywords: ["repeated vomiting", "chest pain", "పదేపదే", "बार-बार"] },
  { id: "CONSTIPATION", label: L("Constipation", "మలబద్ధకం", "कब्ज़"),
    associated: [A("stomach pain/bloating", "కడుపు నొప్పి/ఉబ్బరం", "पेट दर्द/फूलना"), A("blood in stool", "మలంలో రక్తం", "मल में खून"), A("weight loss", "బరువు తగ్గడం", "वज़न घटना"), A("vomiting", "వాంతులు", "उल्टी"), A("new medicine", "కొత్త మందు", "नई दवा")],
    redFlag: L("severe pain, vomiting, blood, or no gas/stool at all", "తీవ్ర నొప్పి, వాంతులు, రక్తం లేదా అసలు మలం/గ్యాస్ రాకపోవడం", "तेज़ दर्द, उल्टी, खून या बिल्कुल मल/गैस न आना"),
    redFlagKeywords: ["blood", "vomiting", "రక్తం", "खून"] },
  { id: "ITCHING", label: L("Itching", "దురద", "खुजली"),
    associated: [A("rash", "దద్దుర్లు", "चकत्ते"), A("yellow eyes/skin", "కళ్లు/చర్మం పసుపు", "आँखें/त्वचा पीली"), A("new medicine/food", "కొత్త మందు/ఆహారం", "नई दवा/खाना"), A("worse at night", "రాత్రి ఎక్కువ", "रात में ज़्यादा"), A("family members itching", "ఇంట్లో ఇతరులకు దురద", "घरवालों को भी खुजली")],
    redFlag: L("lip/tongue swelling or difficulty breathing", "పెదవులు/నాలుక వాపు లేదా శ్వాస ఇబ్బంది", "होंठ/जीभ की सूजन या साँस में तकलीफ़"),
    redFlagKeywords: ["lip swelling", "breathing difficulty", "వాపు", "सूजन"] },
  { id: "INSOMNIA", label: L("Poor sleep", "నిద్ర రాకపోవడం", "नींद न आना"),
    associated: [A("snoring/pauses", "గురక/శ్వాస ఆగడం", "खर्राटे/साँस रुकना"), A("anxiety/low mood", "ఆందోళన/మనసు బాగోలేకపోవడం", "चिंता/मन उदास"), A("pain", "నొప్పి", "दर्द"), A("frequent urine at night", "రాత్రి తరచు మూత్రం", "रात में बार-बार पेशाब"), A("daytime sleepiness", "పగలు నిద్రమత్తు", "दिन में नींद आना")],
    redFlag: L("thoughts of harming yourself", "మీకు హాని చేసుకోవాలనే ఆలోచనలు", "खुद को नुकसान पहुँचाने के विचार"),
    redFlagKeywords: ["suicide", "self harm", "ఆత్మహత్య", "आत्महत्या"] },
  { id: "ANXIETY", label: L("Anxiety", "ఆందోళన", "चिंता"),
    associated: [A("palpitations", "గుండె దడ", "धड़कन तेज़"), A("poor sleep", "నిద్ర సరిపోకపోవడం", "नींद ठीक न होना"), A("low mood", "మనసు బాగోలేకపోవడం", "मन उदास"), A("breathlessness", "శ్వాస ఇబ్బంది", "साँस फूलना"), A("trembling/sweating", "వణుకు/చెమట", "काँपना/पसीना")],
    redFlag: L("thoughts of harming yourself, or chest pain now", "మీకు హాని చేసుకోవాలనే ఆలోచనలు లేదా ఇప్పుడు ఛాతీ నొప్పి", "खुद को नुकसान के विचार या अभी सीने में दर्द"),
    redFlagKeywords: ["suicide", "self harm", "chest pain", "ఆత్మహత్య", "आत्महत्या"] },
];

export const TOP_PROTOCOL_IDS = PROTOCOL_SPECS.map((s) => s.id);

const OPT = {
  yes: { value: "yes", label: L("Yes", "అవును", "हाँ") },
  no: { value: "no", label: L("No", "కాదు", "नहीं") },
  notSure: { value: "not_sure", label: L("Not sure", "తెలియదు", "पता नहीं") },
} satisfies Record<string, FollowupOption>;

function questionsFor(spec: Spec): FollowupQuestion[] {
  const category = getCanonicalEntry(spec.id)?.category ?? "unknown";
  const base = { canonicalId: spec.id, category, symptomLabel: spec.label };
  const q = (questionId: string, text: Localised, options: FollowupOption[], extra: Partial<FollowupQuestion> = {}): FollowupQuestion =>
    ({ ...base, key: `${spec.id}:${questionId}`, questionId, text, options: [...options, OPT.notSure], ...extra });
  return [
    q("onset", L(`Did the ${spec.label.en.toLowerCase()} start suddenly or slowly?`,
      `${spec.label.te} అకస్మాత్తుగా మొదలైందా, మెల్లగా మొదలైందా?`,
      `${spec.label.hi} अचानक शुरू हुआ या धीरे-धीरे?`),
      [{ value: "sudden", label: L("Suddenly", "అకస్మాత్తుగా", "अचानक") },
       { value: "gradual", label: L("Slowly", "మెల్లగా", "धीरे-धीरे") }]),
    q("pattern", L("Is it constant, or does it come and go? Is it getting worse or better?",
      "ఎప్పుడూ ఉంటుందా, వచ్చి పోతుందా? ఎక్కువవుతోందా, తగ్గుతోందా?",
      "लगातार है या आता-जाता है? बढ़ रहा है या घट रहा है?"),
      [{ value: "constant", label: L("Constant", "ఎప్పుడూ ఉంటుంది", "लगातार") },
       { value: "comes_and_goes", label: L("Comes and goes", "వచ్చి పోతుంది", "आता-जाता है") },
       { value: "worsening", label: L("Getting worse", "ఎక్కువవుతోంది", "बढ़ रहा है") },
       { value: "improving", label: L("Getting better", "తగ్గుతోంది", "घट रहा है") }]),
    q("associated", L("Do you have any of these with it?", "దీనితో పాటు ఇవేవైనా ఉన్నాయా?", "इसके साथ इनमें से कुछ है?"),
      [OPT.yes, OPT.no]),
    q("associatedDetail", L("Which ones?", "ఏవి ఉన్నాయి?", "कौन-से हैं?"),
      spec.associated.map(([value, te, hi]) => ({ value, label: L(value, te, hi) })),
      { multi: true, showIf: { questionId: "associated", equals: "yes" } }),
    q("treatment", L("Have you taken any medicine or home remedy for it?",
      "దీని కోసం ఏదైనా మందు లేదా ఇంటి చిట్కా వాడారా?",
      "इसके लिए कोई दवा या घरेलू उपाय लिया है?"),
      [{ value: "none", label: L("No medicine taken", "మందు వేసుకోలేదు", "कोई दवा नहीं ली") },
       { value: "paracetamol", label: L("Paracetamol / Dolo / Crocin", "పారాసిటమాల్ / డోలో / క్రోసిన్", "पैरासिटामोल / डोलो / क्रोसिन") },
       { value: "other_medicine", label: L("Another medicine", "వేరే మందు", "कोई और दवा") },
       { value: "home_remedy", label: L("Home remedy", "ఇంటి చిట్కా", "घरेलू उपाय") }]),
    q("treatmentHelped", L("Did it help?", "అది ఉపయోగపడిందా?", "क्या उससे आराम मिला?"),
      [OPT.yes, OPT.no, { value: "partial", label: L("A little", "కొంచెం", "थोड़ा") }],
      { showIf: { questionId: "treatment", notEquals: "none" } }),
    q("redFlagProbe", L(`Do you have: ${spec.redFlag.en}?`,
      `మీకు ఇది ఉందా: ${spec.redFlag.te}?`,
      `क्या आपको यह है: ${spec.redFlag.hi}?`),
      [OPT.yes, OPT.no], { confirmRequired: true }),
  ];
}

export const PROTOCOLS: Record<string, FollowupQuestion[]> =
  Object.fromEntries(PROTOCOL_SPECS.map((s) => [s.id, questionsFor(s)]));

/** Internal category mapping from complaint text. Patient never picks. */
export function detectProtocolSymptoms(text: string, max = 3): string[] {
  const seen: string[] = [];
  for (const m of scanCanonical(text, EXTRA_SYMPTOM_TERMS)) {
    if (m.negated || m.confidence < 0.8) continue;
    if (PROTOCOLS[m.canonicalId] && !seen.includes(m.canonicalId)) seen.push(m.canonicalId);
    if (seen.length >= max) break;
  }
  return seen;
}

const has = (text: string, phrases: string[]) => {
  const t = text.toLowerCase();
  return phrases.some((p) => t.includes(p.toLowerCase()));
};

/** Answers already stated in the complaint: pre-fill and skip asking again.
 *  Red-flag probes are pre-filled but returned in confirmKeys, never skipped. */
export function prefillFollowups(
  text: string, symptomIds: string[],
): { answers: Record<string, string>; skippedKeys: string[]; confirmKeys: string[] } {
  const answers: Record<string, string> = {};
  const skippedKeys: string[] = [];
  const confirmKeys: string[] = [];
  for (const id of symptomIds) {
    const spec = PROTOCOL_SPECS.find((s) => s.id === id)!;
    const put = (qid: string, value: string, confirm = false) => {
      const key = `${id}:${qid}`;
      answers[key] = value;
      (confirm ? confirmKeys : skippedKeys).push(key);
    };
    if (has(text, ["suddenly", "sudden", "అకస్మాత్తుగా", "अचानक"])) put("onset", "sudden");
    else if (has(text, ["slowly", "gradually", "మెల్లగా", "धीरे"])) put("onset", "gradual");
    if (has(text, ["getting worse", "worsening", "ఎక్కువవుతోంది", "बढ़ रहा"])) put("pattern", "worsening");
    else if (has(text, ["getting better", "improving", "తగ్గుతోంది", "घट रहा"])) put("pattern", "improving");
    else if (has(text, ["comes and goes", "on and off", "వచ్చి పోతోంది", "आता जाता"])) put("pattern", "comes_and_goes");
    else if (has(text, ["constant", "continuously", "ఎప్పుడూ", "लगातार"])) put("pattern", "constant");
    const assoc = spec.associated
      .filter(([value, te, hi]) => has(text, [value, te, hi]))
      .map(([value]) => value);
    if (assoc.length) { put("associated", "yes"); put("associatedDetail", assoc.join(",")); }
    if (has(text, ["paracetamol", "dolo", "crocin", "పారాసిటమాల్", "पैरासिटामोल"])) put("treatment", "paracetamol");
    else if (has(text, ["no medicine", "haven't taken", "have not taken", "మందు వేసుకోలేదు", "दवा नहीं ली"])) {
      put("treatment", "none");
    }
    if (has(text, spec.redFlagKeywords)) put("redFlagProbe", "yes", true);
  }
  return { answers, skippedKeys, confirmKeys };
}

/** Questions still to ask, honouring branching and prefill-skip. */
export function visibleFollowups(
  symptomIds: string[], answers: Record<string, string>, skippedKeys: string[],
): FollowupQuestion[] {
  const out: FollowupQuestion[] = [];
  for (const id of symptomIds) {
    for (const q of PROTOCOLS[id] ?? []) {
      if (skippedKeys.includes(q.key)) continue;
      if (q.showIf) {
        const dep = answers[`${id}:${q.showIf.questionId}`];
        if (q.showIf.equals && dep !== q.showIf.equals) continue;
        if (q.showIf.notEquals && (!dep || dep === q.showIf.notEquals)) continue;
      }
      out.push(q);
    }
  }
  return out;
}

export interface HistoryLine {
  symptom: string; category: string; question: string; answer: string;
}

/** Canonical-English history lines for the doctor brief. */
export function historyLines(
  symptomIds: string[], answers: Record<string, string>,
): HistoryLine[] {
  const lines: HistoryLine[] = [];
  for (const id of symptomIds) {
    for (const q of PROTOCOLS[id] ?? []) {
      const raw = answers[q.key];
      if (!raw) continue;
      const answer = raw.split(",").map((v) =>
        q.options.find((o) => o.value === v.trim())?.label.en ?? v.trim()).join(", ");
      lines.push({ symptom: q.symptomLabel.en, category: q.category, question: q.text.en, answer });
    }
  }
  return lines;
}
