import type { Language } from "../previsit-brief/types";
import type { RedFlagId, StepId } from "./flow";

// Every user-visible string in the intake flow, per language. Selecting
// Telugu/Hindi must translate ALL subsequent steps, buttons, validation,
// consent, review and the brief banner — nothing falls back to English
// except patient-entered text and drug names. The typed interface makes a
// missing translation a compile error.

export interface IntakeStrings {
  pageEyebrow: string;
  pageTitle: string;
  pageIntro: string;
  questionOf: (current: number, total: number) => string;
  progressLabel: string;
  questions: Record<StepId, string>;
  next: string;
  ok: string;
  pressEnter: string;
  chooseOne: string;
  chooseMany: string;
  back: string;
  prepareBrief: string;
  briefPrepared: string;
  speak: string;
  stop: string;
  typePlaceholder: string;
  heard: (text: string) => string;
  voiceUnavailable: string;
  voiceFailed: string;
  chiefComplaintLabel: string;
  suggestionsLabel: string;
  durationLabel: string;
  durationPlaceholder: string;
  severityLabel: string;
  severityHint: string;
  emergencyNote: string;
  placeholders: Record<"symptoms" | "medications" | "allergies" | "conditions" | "familySocial" | "speciality", string>;
  redFlags: Record<RedFlagId, string>;
  addFiles: string;
  uploadDemoNote: string;
  removeFile: (name: string) => string;
  uploadKinds: Record<"prescription" | "report" | "other", string>;
  consent: string;
  consentNotice: string;
  reviewLabels: Record<
    "complaint" | "followups" | "durationSeverity" | "redFlags" | "symptoms" | "medications" | "allergies" | "conditions" | "familySocial" | "speciality" | "documents",
    string
  >;
  noneStatedDoctorConfirm: string;
  none: string;
  confirmRedFlagsNote: string;
  confirmRedFlagsError: string;
  edit: string;
  errors: {
    chiefComplaint: string;
    duration: string;
    severity: string;
    redFlags: string;
    consent: string;
    maxFiles: (max: number) => string;
    uploadType: (name: string) => string;
    uploadSize: (name: string) => string;
    uploadEmpty: (name: string) => string;
  };
}

export const INTAKE_STRINGS: Record<Language, IntakeStrings> = {
  en: {
    pageEyebrow: "Pre-Visit Brief intake",
    pageTitle: "One question at a time",
    pageIntro: "Demo only — do not enter real patient details.",
    questionOf: (c, t) => `Question ${c} of ${t}`,
    progressLabel: "Intake progress",
    questions: {
      language: "Which language would you like to use?",
      chiefComplaint: "What is bringing you in today?",
      followups: "A few questions about it, like your doctor would ask",
      durationSeverity: "How long, and how severe?",
      redFlags: "Do any of these apply right now?",
      symptoms: "Any other symptoms? (comma separated, optional)",
      medications: "Medicines you currently take (name and dose, comma separated)",
      allergies: "Allergies, especially to medicines (optional)",
      conditions: "Long-term conditions, e.g. diabetes, BP (optional)",
      familySocial: "Family history, smoking, alcohol, pregnancy if relevant (optional)",
      speciality: "Anything else for your doctor?",
      uploads: "Previous prescriptions or reports (optional)",
      consent: "Your consent",
      review: "Review your answers",
    },
    next: "Continue",
    ok: "OK",
    pressEnter: "press Enter ↵",
    chooseOne: "Choose one",
    chooseMany: "Choose as many as you like",
    back: "Back",
    prepareBrief: "Prepare brief",
    briefPrepared: "Brief prepared for doctor review. Assistive draft only — not a diagnosis.",
    speak: "Tap to speak",
    stop: "Stop",
    typePlaceholder: "Type here…",
    heard: (text) => `Heard: “${text}” — please correct the text above if needed.`,
    voiceUnavailable:
      "Voice is not available in this browser — please type, or tell reception. Voice quality must be evaluated before pilot use.",
    voiceFailed: "Voice capture failed — please type instead.",
    chiefComplaintLabel: "Chief complaint",
    suggestionsLabel: "Suggestions",
    durationLabel: "Duration",
    durationPlaceholder: "e.g. 3 days",
    severityLabel: "Severity 1 to 5",
    severityHint: "1 = mild, 5 = very severe",
    emergencyNote: "If this is an emergency, seek urgent care / call 108 — do not wait for this form.",
    placeholders: {
      symptoms: "e.g. fever, cough",
      medications: "e.g. Metformin 500mg twice daily",
      allergies: "e.g. Penicillin",
      conditions: "e.g. diabetes, high blood pressure",
      familySocial: "e.g. father has diabetes, no smoking",
      speciality: "Type here…",
    },
    redFlags: {
      chestPain: "Chest pain",
      breathingDifficulty: "Breathing difficulty",
      weaknessSlurred: "Weakness or slurred speech",
      bleeding: "Bleeding",
      pregnancyPainBleeding: "Pregnancy with pain or bleeding",
      selfHarm: "Thoughts of self-harm",
      lowBloodSugar: "Low blood sugar episode (shaking, sweating, confusion)",
      footWoundUlcer: "Foot wound or ulcer",
      faintingPalpitations: "Fainting or racing/irregular heartbeat",
      infantFeverPoorFeeding: "Baby/child fever with poor feeding",
      reducedFetalMovement: "Baby movements reduced (pregnancy)",
      severeHeadacheVision: "Severe headache or vision changes",
      none: "None of these",
    },
    addFiles: "Add PDF or photo (max 5, 10 MB each)",
    uploadDemoNote:
      "Demo: files stay on this device and are listed for the doctor. Production upload requires secure storage, scanning and retention controls before pilot use.",
    removeFile: (name) => `Remove ${name}`,
    uploadKinds: { prescription: "prescription", report: "report", other: "other" },
    consent:
      "I consent to my answers and documents being used to prepare a brief for my doctor. I understand this is not a diagnosis and the doctor decides.",
    consentNotice:
      "Your clinic uses your answers only to prepare your visit brief and check medicine safety. The brief is kept for up to 90 days and uploads up to 30 days, unless your clinic must keep your care record longer by law. You may withdraw consent, or ask your clinic to see, correct or delete your information, at any time — tell the clinic desk. Children need a parent or guardian to consent.",
    reviewLabels: {
      complaint: "Complaint",
      followups: "Follow-up answers",
      durationSeverity: "Duration / severity",
      redFlags: "Red-flag checklist",
      symptoms: "Symptoms",
      medications: "Medications",
      allergies: "Allergies",
      conditions: "Conditions",
      familySocial: "Family/social",
      speciality: "Speciality details",
      documents: "Documents",
    },
    noneStatedDoctorConfirm: "none stated — doctor to confirm",
    none: "none",
    confirmRedFlagsNote: "We heard the following — please tap to confirm or correct:",
    confirmRedFlagsError: "Please tap the choices above to confirm or correct what we heard.",
    edit: "Edit",
    errors: {
      chiefComplaint: "Please tell us, in your own words, what is bringing you in today.",
      duration: "How long has this been going on?",
      severity: "Please rate severity from 1 to 5.",
      redFlags: "Please select any that apply, or “None of these”.",
      consent: "Consent is required before we prepare your brief.",
      maxFiles: (max) => `Maximum ${max} files.`,
      uploadType: (name) => `"${name}": only PDF or photo (JPG/PNG/WebP) files are accepted.`,
      uploadSize: (name) => `"${name}" is over 10 MB.`,
      uploadEmpty: (name) => `"${name}" is empty.`,
    },
  },
  te: {
    pageEyebrow: "డాక్టర్‌ను కలిసే ముందు సమాచారం",
    pageTitle: "ఒకోసారి ఒక ప్రశ్న",
    pageIntro: "డెమో మాత్రమే — నిజమైన రోగి వివరాలు నమోదు చేయవద్దు.",
    questionOf: (c, t) => `ప్రశ్న ${c} / ${t}`,
    progressLabel: "సమాచార సేకరణ పురోగతి",
    questions: {
      language: "మీరు ఏ భాషను ఉపయోగించాలనుకుంటున్నారు?",
      chiefComplaint: "ఈరోజు మిమ్మల్ని బాధిస్తున్న సమస్య ఏమిటి?",
      followups: "వైద్యుడు అడిగేలా దీని గురించి కొన్ని ప్రశ్నలు",
      durationSeverity: "ఎంతకాలంగా ఉంది, ఎంత తీవ్రంగా ఉంది?",
      redFlags: "ప్రస్తుతం వీటిలో ఏవైనా మీకు ఉన్నాయా?",
      symptoms: "ఇతర లక్షణాలు ఏవైనా ఉన్నాయా? (కామాతో వేరు చేసి రాయండి, ఐచ్ఛికం)",
      medications: "ప్రస్తుతం మీరు తీసుకుంటున్న మందులు (పేరు, మోతాదు, కామాతో వేరు చేసి రాయండి)",
      allergies: "అలెర్జీలు, ముఖ్యంగా మందులకు (ఐచ్ఛికం)",
      conditions: "దీర్ఘకాలిక ఆరోగ్య సమస్యలు, ఉదా. మధుమేహం, రక్తపోటు (ఐచ్ఛికం)",
      familySocial: "కుటుంబ చరిత్ర, ధూమపానం, మద్యం, సంబంధితమైతే గర్భం (ఐచ్ఛికం)",
      speciality: "మీ వైద్యుడి కోసం ఇంకేమైనా ఉందా?",
      uploads: "పాత ప్రిస్క్రిప్షన్లు లేదా నివేదికలు (ఐచ్ఛికం)",
      consent: "మీ అనుమతి",
      review: "మీ సమాధానాలను చూడండి",
    },
    next: "కొనసాగండి",
    ok: "OK",
    pressEnter: "Enter నొక్కండి ↵",
    chooseOne: "ఒకటి ఎంచుకోండి",
    chooseMany: "వర్తించేవన్నీ ఎంచుకోండి",
    back: "వెనుకకు",
    prepareBrief: "సారాంశం తయారుచేయండి",
    briefPrepared: "వైద్యుడి సమీక్ష కోసం సారాంశం తయారైంది. ఇది సహాయక ముసాయిదా మాత్రమే — రోగ నిర్ధారణ కాదు.",
    speak: "మాట్లాడటానికి నొక్కండి",
    stop: "ఆపండి",
    typePlaceholder: "ఇక్కడ రాయండి…",
    heard: (text) => `విన్నది: “${text}” — అవసరమైతే పైన ఉన్న వచనాన్ని సరిచేయండి.`,
    voiceUnavailable:
      "ఈ బ్రౌజర్‌లో వాయిస్ అందుబాటులో లేదు — దయచేసి రాయండి, లేదా రిసెప్షన్‌కు చెప్పండి. పైలట్ ఉపయోగానికి ముందు వాయిస్ నాణ్యతను పరిశీలించాలి.",
    voiceFailed: "వాయిస్ సేకరణ విఫలమైంది — దయచేసి రాయండి.",
    chiefComplaintLabel: "ప్రధాన సమస్య",
    suggestionsLabel: "సూచనలు",
    durationLabel: "వ్యవధి",
    durationPlaceholder: "ఉదా. 3 రోజులు",
    severityLabel: "తీవ్రత 1 నుండి 5",
    severityHint: "1 = తేలికపాటిది, 5 = చాలా తీవ్రం",
    emergencyNote: "ఇది అత్యవసర పరిస్థితి అయితే, వెంటనే అత్యవసర చికిత్స తీసుకోండి / 108కు కాల్ చేయండి — ఈ ఫారమ్ కోసం వేచి ఉండవద్దు.",
    placeholders: {
      symptoms: "ఉదా. జ్వరం, దగ్గు",
      medications: "ఉదా. Metformin 500mg రోజుకు రెండుసార్లు",
      allergies: "ఉదా. Penicillin",
      conditions: "ఉదా. మధుమేహం, అధిక రక్తపోటు",
      familySocial: "ఉదా. తండ్రికి మధుమేహం, ధూమపానం లేదు",
      speciality: "ఇక్కడ రాయండి…",
    },
    redFlags: {
      chestPain: "ఛాతీ నొప్పి",
      breathingDifficulty: "శ్వాస తీసుకోవడంలో ఇబ్బంది",
      weaknessSlurred: "బలహీనత లేదా మాట తడబడటం",
      bleeding: "రక్తస్రావం",
      pregnancyPainBleeding: "గర్భధారణతో నొప్పి లేదా రక్తస్రావం",
      selfHarm: "ఆత్మహాని ఆలోచనలు",
      lowBloodSugar: "షుగర్ తగ్గిన సందర్భం (వణుకు, చెమట, గందరగోళం)",
      footWoundUlcer: "పాదాల గాయం లేదా పుండు",
      faintingPalpitations: "మూర్ఛపోవడం లేదా గుండె వేగంగా/అక్రమంగా కొట్టుకోవడం",
      infantFeverPoorFeeding: "పిల్లలకు జ్వరం, తినడం తక్కువ",
      reducedFetalMovement: "బిడ్డ కదలికలు తగ్గాయి (గర్భం)",
      severeHeadacheVision: "తీవ్రమైన తలనొప్పి లేదా చూపులో మార్పులు",
      none: "వీటిలో ఏదీ లేదు",
    },
    addFiles: "PDF లేదా ఫోటో జోడించండి (గరిష్ఠం 5, ఒక్కోటి 10 MB)",
    uploadDemoNote:
      "డెమో: ఫైళ్లు ఈ పరికరంలోనే ఉంటాయి, వైద్యుడి కోసం జాబితాలో చూపబడతాయి. పైలట్ ఉపయోగానికి ముందు సురక్షిత నిల్వ, స్కానింగ్, నిలుపుదల నియంత్రణలు అవసరం.",
    removeFile: (name) => `${name} తీసివేయండి`,
    uploadKinds: { prescription: "ప్రిస్క్రిప్షన్", report: "నివేదిక", other: "ఇతరం" },
    consent:
      "నా సమాధానాలు, పత్రాలు నా వైద్యుడి కోసం సారాంశం తయారుచేయడానికి వాడటానికి నేను అంగీకరిస్తున్నాను. ఇది రోగ నిర్ధారణ కాదని, వైద్యుడే నిర్ణయిస్తారని నాకు తెలుసు.",
    consentNotice:
      "మీ క్లినిక్ మీ సమాధానాలను మీ సందర్శన సారాంశం తయారుచేయడానికి, మందుల భద్రత తనిఖీకి మాత్రమే వాడుతుంది. సారాంశం గరిష్ఠంగా 90 రోజులు, అప్‌లోడ్‌లు గరిష్ఠంగా 30 రోజులు ఉంచబడతాయి; చట్టం ప్రకారం క్లినిక్ మీ చికిత్స రికార్డు ఎక్కువ కాలం ఉంచాల్సి రావచ్చు. మీరు ఎప్పుడైనా అనుమతి ఉపసంహరించుకోవచ్చు, లేదా మీ సమాచారం చూడమని, సరిదిద్దమని, తొలగించమని క్లినిక్‌ను అడగవచ్చు — క్లినిక్ డెస్క్‌కు చెప్పండి. పిల్లలకు తల్లిదండ్రులు లేదా సంరక్షకుల అనుమతి అవసరం.",
    reviewLabels: {
      complaint: "ప్రధాన సమస్య",
      followups: "అనుబంధ సమాధానాలు",
      durationSeverity: "వ్యవధి / తీవ్రత",
      redFlags: "ప్రమాద సంకేతాల జాబితా",
      symptoms: "లక్షణాలు",
      medications: "మందులు",
      allergies: "అలెర్జీలు",
      conditions: "ఆరోగ్య సమస్యలు",
      familySocial: "కుటుంబం/సామాజికం",
      speciality: "ప్రత్యేక వివరాలు",
      documents: "పత్రాలు",
    },
    noneStatedDoctorConfirm: "ఏదీ చెప్పలేదు — వైద్యుడు నిర్ధారించాలి",
    none: "ఏదీ లేదు",
    confirmRedFlagsNote: "కింది విషయాలు విన్నాము — దయచేసి నొక్కి నిర్ధారించండి లేదా సరిచేయండి:",
    confirmRedFlagsError: "దయచేసి పైన ఉన్న ఎంపికలను నొక్కి, మేము విన్నదాన్ని నిర్ధారించండి లేదా సరిచేయండి.",
    edit: "సవరించండి",
    errors: {
      chiefComplaint: "దయచేసి మీ మాటల్లో, ఈరోజు మీరు ఎందుకు వచ్చారో చెప్పండి.",
      duration: "ఇది ఎంతకాలంగా ఉంది?",
      severity: "దయచేసి తీవ్రతను 1 నుండి 5 వరకు ఎంచుకోండి.",
      redFlags: "దయచేసి వర్తించేవి ఎంచుకోండి, లేదా “వీటిలో ఏదీ లేదు” ఎంచుకోండి.",
      consent: "మీ సారాంశం తయారుచేయడానికి ముందు మీ అనుమతి అవసరం.",
      maxFiles: (max) => `గరిష్ఠం ${max} ఫైళ్లు మాత్రమే.`,
      uploadType: (name) => `"${name}": PDF లేదా ఫోటో (JPG/PNG/WebP) ఫైళ్లు మాత్రమే అంగీకరించబడతాయి.`,
      uploadSize: (name) => `"${name}" 10 MB కంటే ఎక్కువగా ఉంది.`,
      uploadEmpty: (name) => `"${name}" ఖాళీగా ఉంది.`,
    },
  },
  hi: {
    pageEyebrow: "डॉक्टर से मिलने से पहले का सारांश — जानकारी",
    pageTitle: "एक बार में एक सवाल",
    pageIntro: "केवल डेमो — असली मरीज़ की जानकारी न डालें।",
    questionOf: (c, t) => `सवाल ${c} / ${t}`,
    progressLabel: "जानकारी की प्रगति",
    questions: {
      language: "आप कौन-सी भाषा इस्तेमाल करना चाहेंगे?",
      chiefComplaint: "आज आप किस वजह से आए हैं?",
      followups: "इसके बारे में कुछ सवाल, जैसे आपके डॉक्टर पूछते",
      durationSeverity: "कितने समय से है, और कितना गंभीर है?",
      redFlags: "क्या अभी इनमें से कुछ है?",
      symptoms: "कोई अन्य लक्षण? (कॉमा से अलग करके लिखें, वैकल्पिक)",
      medications: "आप अभी कौन-सी दवाएँ ले रहे हैं (नाम और खुराक, कॉमा से अलग करके)",
      allergies: "एलर्जी, खासकर दवाओं से (वैकल्पिक)",
      conditions: "लंबे समय की बीमारियाँ, जैसे मधुमेह, रक्तचाप (वैकल्पिक)",
      familySocial: "पारिवारिक इतिहास, धूम्रपान, शराब, संबंधित हो तो गर्भावस्था (वैकल्पिक)",
      speciality: "आपके डॉक्टर के लिए कुछ और है?",
      uploads: "पिछले प्रिस्क्रिप्शन या रिपोर्ट (वैकल्पिक)",
      consent: "आपकी सहमति",
      review: "अपने उत्तर देखें",
    },
    next: "जारी रखें",
    ok: "OK",
    pressEnter: "Enter दबाएँ ↵",
    chooseOne: "एक चुनें",
    chooseMany: "जितने लागू हों, चुनें",
    back: "पीछे",
    prepareBrief: "सारांश तैयार करें",
    briefPrepared: "डॉक्टर की समीक्षा के लिए सारांश तैयार है। यह केवल सहायक ड्राफ़्ट है — निदान नहीं।",
    speak: "बोलने के लिए दबाएँ",
    stop: "रोकें",
    typePlaceholder: "यहाँ लिखें…",
    heard: (text) => `सुना: “${text}” — ज़रूरत हो तो ऊपर का पाठ सुधारें।`,
    voiceUnavailable:
      "इस ब्राउज़र में आवाज़ उपलब्ध नहीं है — कृपया लिखें, या रिसेप्शन को बताएँ। पायलट उपयोग से पहले आवाज़ की गुणवत्ता जाँचनी होगी।",
    voiceFailed: "आवाज़ रिकॉर्ड नहीं हो सकी — कृपया लिखें।",
    chiefComplaintLabel: "मुख्य समस्या",
    suggestionsLabel: "सुझाव",
    durationLabel: "अवधि",
    durationPlaceholder: "जैसे 3 दिन",
    severityLabel: "गंभीरता 1 से 5",
    severityHint: "1 = हल्का, 5 = बहुत गंभीर",
    emergencyNote: "अगर यह आपात स्थिति है, तो तुरंत आपातकालीन देखभाल लें / 108 पर कॉल करें — इस फ़ॉर्म का इंतज़ार न करें।",
    placeholders: {
      symptoms: "जैसे बुखार, खाँसी",
      medications: "जैसे Metformin 500mg दिन में दो बार",
      allergies: "जैसे Penicillin",
      conditions: "जैसे मधुमेह, उच्च रक्तचाप",
      familySocial: "जैसे पिता को मधुमेह, धूम्रपान नहीं",
      speciality: "यहाँ लिखें…",
    },
    redFlags: {
      chestPain: "सीने में दर्द",
      breathingDifficulty: "साँस लेने में कठिनाई",
      weaknessSlurred: "कमज़ोरी या बोलने में लड़खड़ाहट",
      bleeding: "रक्तस्राव",
      pregnancyPainBleeding: "गर्भावस्था में दर्द या रक्तस्राव",
      selfHarm: "आत्महानि के विचार",
      lowBloodSugar: "शुगर कम होने की घटना (काँपना, पसीना, भ्रम)",
      footWoundUlcer: "पैर का घाव या अल्सर",
      faintingPalpitations: "बेहोशी या तेज़/अनियमित धड़कन",
      infantFeverPoorFeeding: "बच्चे को बुखार, खाना कम",
      reducedFetalMovement: "बच्चे की हलचल कम (गर्भावस्था)",
      severeHeadacheVision: "तेज़ सिर दर्द या दृष्टि में बदलाव",
      none: "इनमें से कोई नहीं",
    },
    addFiles: "PDF या फ़ोटो जोड़ें (अधिकतम 5, प्रत्येक 10 MB)",
    uploadDemoNote:
      "डेमो: फ़ाइलें इसी डिवाइस पर रहती हैं और डॉक्टर के लिए सूची में दिखती हैं। पायलट उपयोग से पहले सुरक्षित संग्रहण, स्कैनिंग और रखरखाव नियंत्रण ज़रूरी हैं।",
    removeFile: (name) => `${name} हटाएँ`,
    uploadKinds: { prescription: "प्रिस्क्रिप्शन", report: "रिपोर्ट", other: "अन्य" },
    consent:
      "मैं सहमत हूँ कि मेरे उत्तर और दस्तावेज़ मेरे डॉक्टर के लिए सारांश तैयार करने में उपयोग हों। मैं समझता/समझती हूँ कि यह निदान नहीं है और डॉक्टर ही निर्णय लेते हैं।",
    consentNotice:
      "आपका क्लिनिक आपके उत्तरों का उपयोग केवल आपकी विज़िट का सारांश तैयार करने और दवा सुरक्षा जाँचने के लिए करता है। सारांश अधिकतम 90 दिन और अपलोड अधिकतम 30 दिन रखे जाते हैं; कानून के अनुसार क्लिनिक को आपका इलाज रिकॉर्ड अधिक समय तक रखना पड़ सकता है। आप कभी भी सहमति वापस ले सकते हैं, या क्लिनिक से अपनी जानकारी देखने, सुधारने या हटाने को कह सकते हैं — क्लिनिक डेस्क को बताएँ। बच्चों के लिए माता-पिता या अभिभावक की सहमति आवश्यक है।",
    reviewLabels: {
      complaint: "मुख्य समस्या",
      followups: "अनुवर्ती उत्तर",
      durationSeverity: "अवधि / गंभीरता",
      redFlags: "ख़तरे के संकेतों की सूची",
      symptoms: "लक्षण",
      medications: "दवाएँ",
      allergies: "एलर्जी",
      conditions: "बीमारियाँ",
      familySocial: "परिवार/सामाजिक",
      speciality: "विशेष विवरण",
      documents: "दस्तावेज़",
    },
    noneStatedDoctorConfirm: "कुछ नहीं बताया — डॉक्टर पुष्टि करें",
    none: "कोई नहीं",
    confirmRedFlagsNote: "यह सुना — कृपया दबाकर पुष्टि करें या सुधारें:",
    confirmRedFlagsError: "कृपया ऊपर के विकल्प दबाकर, जो सुना उसकी पुष्टि करें या सुधारें।",
    edit: "सुधारें",
    errors: {
      chiefComplaint: "कृपया अपने शब्दों में बताएँ कि आज आप किस वजह से आए हैं।",
      duration: "यह कितने समय से है?",
      severity: "कृपया गंभीरता 1 से 5 तक चुनें।",
      redFlags: "कृपया लागू होने वाले चुनें, या “इनमें से कोई नहीं” चुनें।",
      consent: "आपका सारांश तैयार करने से पहले आपकी सहमति ज़रूरी है।",
      maxFiles: (max) => `अधिकतम ${max} फ़ाइलें।`,
      uploadType: (name) => `"${name}": केवल PDF या फ़ोटो (JPG/PNG/WebP) फ़ाइलें स्वीकार हैं।`,
      uploadSize: (name) => `"${name}" 10 MB से बड़ी है।`,
      uploadEmpty: (name) => `"${name}" खाली है।`,
    },
  },
};
