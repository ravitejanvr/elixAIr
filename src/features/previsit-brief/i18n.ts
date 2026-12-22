import type { Language } from "./types";

// Every user-visible label on the brief card, per intake language. Patient
// answers and drug names stay as entered; only chrome/labels translate.
// Red-flag and interaction text is keyed by engine code/pair so the card can
// localise engine output without changing the engine's canonical English.

export interface BriefStrings {
  eyebrow: string;
  doctorReviewRequired: string;
  readyForReview: string;
  symptoms: string;
  medications: string;
  noneRecordedConfirm: string;
  allergiesConditions: string;
  allergies: string;
  conditions: string;
  noneRecorded: string;
  noneRecordedConfirmShort: string;
  interactionCheck: string;
  notChecked: (error?: string) => string;
  interactionClear: string;
  overrideReason: string;
  requiredFlags: string;
  optional: string;
  overridePlaceholder: string;
  overrideRequiredError: string;
  doctorSignOff: string;
  adoptAndSign: string;
  chooseStyle: string;
  fullName: string;
  initials: string;
  preview: string;
  adoptNote: string;
  certificate: string;
  signedAtLabel: string;
  methodLabel: string;
  signAs: (name: string) => string;
  drawSignature: string;
  typeSignature: string;
  clearSignature: string;
  typeSignaturePlaceholder: string;
  drawSignatureHint: string;
  signatureRequiredError: string;
  signedBy: string;
  assistiveNote: string;
  signOffStatus: Record<string, string>;
  overridePrefix: string;
  auditLedger: string;
  unmappedTitle: string;
  unmappedNote: string;
  lowConfidenceNote: string;
  negatedNote: string;
  auditEvents: Record<string, string>;
  redFlags: Record<string, { label: string; action: string }>;
  interactionDescriptions: Record<string, string>;
  severityWords: Record<string, string>;
  summary: { severity: string; meds: string; allergies: string; noneStated: string };
  acknowledgement: string; doctorLabel: string; nameLabel: string; signatureLabel: string; dateLabel: string;
  quickEditTitle: string; quickEditSave: string; quickEditFields: Record<string,string>; historyTitle: string; newRxTitle: string; newRxPlaceholder: string; newRxCheck: string; newRxClear: string;
}

export const BRIEF_STRINGS: Record<Language, BriefStrings> = {
  en: {
    eyebrow: "Pre-Visit Brief + Medication Safety",
    doctorReviewRequired: "Doctor review required",
    readyForReview: "Ready for review",
    symptoms: "Symptoms",
    medications: "Medications",
    noneRecordedConfirm: "None recorded — confirm with patient",
    allergiesConditions: "Allergies & conditions",
    allergies: "Allergies",
    conditions: "Conditions",
    noneRecorded: "none recorded",
    noneRecordedConfirmShort: "none recorded — confirm",
    interactionCheck: "Medication interaction check",
    notChecked: (error) =>
      `NOT CHECKED — ${error ?? "interaction service unavailable"}. Manual review required; do not treat as clear.`,
    interactionClear:
      "No curated high-risk pair matched in the local check. This is not a complete interaction database and not a guarantee — confirm the full medication list.",
    overrideReason: "Override reason",
    requiredFlags: "(required — flags present)",
    optional: "(optional)",
    overridePlaceholder: "Why is it safe to proceed despite the flags?",
    overrideRequiredError: "Override reason required when red flags / interaction issues present",
    doctorSignOff: "Doctor sign-off",
    adoptAndSign: "Adopt and Sign",
    chooseStyle: "Choose style",
    fullName: "Full name",
    initials: "Initials",
    preview: "Preview",
    adoptNote: "By adopting, you agree this signature and initials are the electronic representation of your signature for this brief.",
    certificate: "Signing certificate",
    signedAtLabel: "Signed",
    methodLabel: "Method",
    signAs: (name) => `Digital signature — ${name}`,
    drawSignature: "Draw",
    typeSignature: "Type",
    clearSignature: "Clear",
    typeSignaturePlaceholder: "Type your signature",
    drawSignatureHint: "Draw with finger, stylus or mouse. Stored with the sign-off time in the audit trail.",
    signatureRequiredError: "Please draw or type your signature before signing off.",
    signedBy: "Signed by",
    assistiveNote: "Assistive draft only — the doctor remains responsible for clinical decisions.",
    signOffStatus: { signed: "Signed", overridden: "Signed with override" },
    overridePrefix: "Override",
    auditLedger: "Audit ledger",
    unmappedTitle: "Patient's own words — please review",
    unmappedNote: "Not matched to a known medical term, so shown exactly as the patient entered it.",
    lowConfidenceNote: "Possible match, please confirm",
    negatedNote: "Patient denied",
    auditEvents: { brief_created: "brief_created", signed: "signed", overridden: "overridden" },
    redFlags: {
      "RF-CHEST-PAIN": { label: "Chest pain — rule out ACS", action: "ECG, vitals, escalate per protocol" },
      "RF-BREATHLESS": { label: "Breathing difficulty", action: "SpO2, respiratory exam, urgent review" },
      "RF-STROKE": { label: "Possible stroke symptoms", action: "FAST assessment, immediate escalation" },
      "RF-SELF-HARM": { label: "Self-harm risk disclosed", action: "Safety assessment, do not leave alone" },
      "RF-BLEED": { label: "Bleeding reported", action: "Assess severity/source urgently" },
      "RF-PREG": { label: "Pregnancy with pain/bleeding", action: "Urgent obstetric review" },
      "RF-HYPOGLYCAEMIA": { label: "Low blood sugar episode reported", action: "Check glucose, review diabetes medicines urgently" },
      "RF-FOOT-ULCER": { label: "Foot wound/ulcer in diabetes context", action: "Examine foot, assess infection and circulation" },
      "RF-SYNCOPE": { label: "Fainting or palpitations reported", action: "ECG, BP lying/standing, urgent cardiac review" },
      "RF-CHILD-FEVER": { label: "Child fever with poor feeding", action: "Assess hydration and danger signs urgently" },
      "RF-FETAL-MOVEMENT": { label: "Reduced fetal movements", action: "Urgent obstetric assessment today" },
      "RF-HEADACHE-VISION": { label: "Severe headache / vision changes", action: "Check BP, urgent review (pre-eclampsia if pregnant)" },
    },
    interactionDescriptions: {
      "warfarin+aspirin": "Increased major bleeding risk (anticoagulant + antiplatelet/NSAID).",
      "warfarin+trimethoprim-sulfamethoxazole": "Trimethoprim-sulfamethoxazole markedly increases warfarin effect — INR rise and major bleeding risk. Avoid combination or monitor INR closely.",
      "metformin+contrast": "Lactic acidosis risk — review",
      "ssri+tramadol": "Serotonin syndrome risk",
    },
    severityWords: { major: "major", moderate: "moderate", high: "high", low: "low" },
    acknowledgement: "By signing below, the doctor acknowledges that they have reviewed this brief, understood its contents, and agree to be responsible for the clinical decisions that follow.",
    doctorLabel: "DOCTOR", nameLabel: "(Name)", signatureLabel: "(Signature)", dateLabel: "Date",
    quickEditTitle: "Complete in seconds — tap, type, done", quickEditSave: "Save", quickEditFields: {patient_age:"Age",patient_sex:"Sex",duration:"Duration",severity:"Severity 1-5",medications:"Add medicine",allergies:"Allergy / None"}, historyTitle: "History — follow-up answers", newRxTitle: "New prescription check (after prescribing)", newRxPlaceholder: "New medicine(s), comma separated", newRxCheck: "Check new prescription", newRxClear: "No curated high-risk pair with current medicines/allergies matched. Not a complete database — confirm before finalising.",
    summary: { severity: "severity", meds: "Meds", allergies: "Allergies", noneStated: "none stated" },
  },
  te: {
    eyebrow: "వైద్యుడిని కలిసే ముందు వివరాలు · మందుల భద్రత",
    doctorReviewRequired: "వైద్యుడి సమీక్ష అవసరం",
    readyForReview: "సమీక్షకు సిద్ధం",
    symptoms: "లక్షణాలు",
    medications: "మందులు",
    noneRecordedConfirm: "ఏమీ రాయలేదు — రోగిని అడిగి నిర్ధారించండి",
    allergiesConditions: "అలెర్జీలు, ఆరోగ్య సమస్యలు",
    allergies: "అలెర్జీలు",
    conditions: "ఆరోగ్య సమస్యలు",
    noneRecorded: "ఏమీ రాయలేదు",
    noneRecordedConfirmShort: "ఏమీ రాయలేదు — నిర్ధారించండి",
    interactionCheck: "మందులు కలిసి వాడటం సురక్షితమేనా?",
    notChecked: (error) =>
      `పరిశీలన జరగలేదు — ${error ?? "మందుల పరిశీలన సేవ అందుబాటులో లేదు"}. వైద్యుడు స్వయంగా చూడాలి; సురక్షితమని అనుకోవద్దు.`,
    interactionClear:
      "ప్రమాదకరమైన మందుల కలయిక ఏదీ కనబడలేదు. అయినా ఇది పూర్తి హామీ కాదు — మందుల జాబితా మొత్తం మళ్లీ చూడండి.",
    overrideReason: "హెచ్చరిక ఉన్నా ముందుకు వెళ్లడానికి కారణం",
    requiredFlags: "(తప్పనిసరి — హెచ్చరికలు ఉన్నాయి)",
    optional: "(ఐచ్ఛికం)",
    overridePlaceholder: "హెచ్చరికలు ఉన్నా ముందుకు వెళ్లడం ఎందుకు సురక్షితం?",
    overrideRequiredError: "హెచ్చరికలు ఉన్నప్పుడు కారణం తప్పనిసరిగా రాయాలి",
    doctorSignOff: "వైద్యుడి సంతకం",
    adoptAndSign: "సంతకం చేయండి",
    chooseStyle: "శైలిని ఎంచుకోండి",
    fullName: "పూర్తి పేరు",
    initials: "మొదటి అక్షరాలు",
    preview: "ముందస్తు వీక్షణ",
    adoptNote: "స్వీకరించడం ద్వారా, ఈ సంతకం మరియు మొదటి అక్షరాలు ఈ సారాంశం కోసం మీ సంతకం యొక్క ఎలక్ట్రానిక్ రూపమని మీరు అంగీకరిస్తున్నారు.",
    certificate: "సంతకం ధృవీకరణ పత్రం",
    signedAtLabel: "సంతకం చేసిన సమయం",
    methodLabel: "విధానం",
    signAs: (name) => `డిజిటల్ సంతకం — ${name}`,
    drawSignature: "గీయండి",
    typeSignature: "రాయండి",
    clearSignature: "తుడిచేయండి",
    typeSignaturePlaceholder: "మీ సంతకం రాయండి",
    drawSignatureHint: "వేలు, స్టైలస్ లేదా మౌస్‌తో గీయండి. ఆమోద సమయంతో ఆడిట్‌లో నిల్వ అవుతుంది.",
    signatureRequiredError: "సంతకం చేయడానికి ముందు మీ పేరు రాయండి.",
    signedBy: "సంతకం చేసినవారు",
    assistiveNote: "ఇది సహాయం కోసం తయారుచేసిన సారాంశం మాత్రమే — వైద్య నిర్ణయాలు వైద్యుడివే.",
    signOffStatus: { signed: "సంతకం చేశారు", overridden: "హెచ్చరిక ఉన్నా సంతకం చేశారు" },
    overridePrefix: "కారణం",
    auditLedger: "నమోదు వివరాలు",
    unmappedTitle: "అర్థం కాని మాటలు — దయచేసి చూడండి",
    unmappedNote: "ఈ మాటలు అర్థం కాలేదు. ఉన్నవి ఉన్నట్టే చూపించాం.",
    lowConfidenceNote: "ఇదే కావచ్చు, నిర్ధారించండి",
    negatedNote: "రోగి లేదని చెప్పారు",
    auditEvents: { brief_created: "సారాంశం తయారైంది", signed: "ఆమోదించారు", overridden: "అధిగమించారు" },
    redFlags: {
      "RF-CHEST-PAIN": { label: "ఛాతీ నొప్పి — గుండె సమస్య కాదని నిర్ధారించండి", action: "ECG, BP/నాడి చూడండి, వెంటనే చికిత్స మొదలుపెట్టండి" },
      "RF-BREATHLESS": { label: "శ్వాస తీసుకోవడంలో ఇబ్బంది", action: "SpO2, శ్వాస పరీక్ష, అత్యవసర సమీక్ష" },
      "RF-STROKE": { label: "పక్షవాతం లక్షణాలు ఉండవచ్చు", action: "FAST పరీక్ష, వెంటనే అత్యవసర చికిత్సకు పంపండి" },
      "RF-SELF-HARM": { label: "తనకు హాని చేసుకునే ఆలోచనలు చెప్పారు", action: "భద్రతా అంచనా, ఒంటరిగా వదలవద్దు" },
      "RF-BLEED": { label: "రక్తస్రావం ఉందని చెప్పారు", action: "ఎంత రక్తం, ఎక్కడి నుంచి అనేది వెంటనే చూడండి" },
      "RF-PREG": { label: "గర్భంలో నొప్పి లేదా రక్తస్రావం", action: "అత్యవసర ప్రసూతి సమీక్ష" },
      "RF-HYPOGLYCAEMIA": { label: "షుగర్ బాగా తగ్గిందని చెప్పారు", action: "షుగర్ చూడండి, మధుమేహం మందులు మళ్లీ పరిశీలించండి" },
      "RF-FOOT-ULCER": { label: "మధుమేహంలో పాదాల గాయం/పుండు", action: "పాదాన్ని పరీక్షించండి, ఇన్ఫెక్షన్ మరియు రక్తప్రసరణ అంచనా వేయండి" },
      "RF-SYNCOPE": { label: "మూర్ఛపోవడం లేదా గుండె దడ ఉందని చెప్పారు", action: "ECG, పడుకుని/నిలబడి BP చూడండి, గుండె పరీక్ష వెంటనే చేయండి" },
      "RF-CHILD-FEVER": { label: "పిల్లవాడికి జ్వరం, పాలు/ఆహారం తీసుకోవడం తక్కువ", action: "శరీరంలో నీరు తగ్గిందా, ప్రమాద సంకేతాలు ఉన్నాయా వెంటనే చూడండి" },
      "RF-FETAL-MOVEMENT": { label: "బిడ్డ కదలికలు తగ్గాయి", action: "ఈరోజే అత్యవసర ప్రసూతి అంచనా" },
      "RF-HEADACHE-VISION": { label: "తీవ్రమైన తలనొప్పి / చూపులో మార్పులు", action: "BP చూడండి, అత్యవసర సమీక్ష (గర్భవతి అయితే ప్రీ-ఎక్లాంప్సియా)" },
    },
    interactionDescriptions: {
      "warfarin+aspirin": "తీవ్రమైన రక్తస్రావం వచ్చే ప్రమాదం పెరుగుతుంది.",
      "warfarin+trimethoprim-sulfamethoxazole": "ట్రైమెథోప్రిమ్-సల్ఫామెథోక్సాజోల్ వార్ఫరిన్ ప్రభావాన్ని బాగా పెంచుతుంది — INR పెరిగి తీవ్రమైన రక్తస్రావం రావచ్చు. ఈ కలయిక వాడవద్దు, లేదా INR తరచూ చూడండి.",
      "metformin+contrast": "లాక్టిక్ అసిడోసిస్ ప్రమాదం — సమీక్షించండి",
      "ssri+tramadol": "సెరోటోనిన్ సిండ్రోమ్ ప్రమాదం",
    },
    severityWords: { major: "తీవ్రం", moderate: "మధ్యస్థం", high: "ఎక్కువ", low: "తక్కువ" },
    acknowledgement: "కింద సంతకం చేయడం ద్వారా, వైద్యుడు ఈ సారాంశాన్ని చూశారని, దాని వివరాలు అర్థం చేసుకున్నారని, తదుపరి వైద్య నిర్ణయాలకు తామే బాధ్యత వహిస్తారని అంగీకరిస్తున్నారు.",
    doctorLabel: "వైద్యుడు", nameLabel: "(పేరు)", signatureLabel: "(సంతకం)", dateLabel: "తేదీ",
    quickEditTitle: "కొన్ని సెకన్లలో పూర్తి చేయండి", quickEditSave: "సేవ్ చేయండి", quickEditFields: {patient_age:"వయసు",patient_sex:"లింగం",duration:"ఎన్ని రోజులు",severity:"తీవ్రత 1-5",medications:"మందు జోడించండి",allergies:"అలెర్జీ / లేదు"}, historyTitle: "వివరాలు — అనుబంధ సమాధానాలు", newRxTitle: "కొత్త మందు తనిఖీ (రాసిన తర్వాత)", newRxPlaceholder: "కొత్త మందు(లు), కామాతో వేరు చేయండి", newRxCheck: "కొత్త మందును తనిఖీ చేయండి", newRxClear: "ప్రస్తుత మందులు/అలెర్జీలతో తీవ్ర జత ఏదీ కలవలేదు. ఇది పూర్తి జాబితా కాదు — ఖరారు చేసే ముందు నిర్ధారించండి.",
    summary: { severity: "తీవ్రత", meds: "మందులు", allergies: "అలెర్జీలు", noneStated: "ఏదీ చెప్పలేదు" },
  },
  hi: {
    eyebrow: "डॉक्टर से मिलने से पहले का सारांश + दवा सुरक्षा",
    doctorReviewRequired: "डॉक्टर की समीक्षा ज़रूरी",
    readyForReview: "समीक्षा के लिए तैयार",
    symptoms: "लक्षण",
    medications: "दवाएँ",
    noneRecordedConfirm: "कुछ दर्ज नहीं — मरीज़ से पुष्टि करें",
    allergiesConditions: "एलर्जी और बीमारियाँ",
    allergies: "एलर्जी",
    conditions: "बीमारियाँ",
    noneRecorded: "कुछ दर्ज नहीं",
    noneRecordedConfirmShort: "कुछ दर्ज नहीं — पुष्टि करें",
    interactionCheck: "दवाओं के आपसी प्रभाव की जाँच",
    notChecked: (error) =>
      `जाँच नहीं हुई — ${error ?? "आपसी प्रभाव सेवा उपलब्ध नहीं"}. मैनुअल समीक्षा ज़रूरी है; सुरक्षित न मानें।`,
    interactionClear:
      "स्थानीय जाँच में ज्ञात जोड़ी नहीं मिली। यह गारंटी नहीं है — पूरी दवाओं की सूची की पुष्टि करें।",
    overrideReason: "आगे बढ़ने का कारण",
    requiredFlags: "(ज़रूरी — चेतावनियाँ हैं)",
    optional: "(वैकल्पिक)",
    overridePlaceholder: "चेतावनियों के बावजूद आगे बढ़ना क्यों सुरक्षित है?",
    overrideRequiredError: "चेतावनियाँ / आपसी प्रभाव की समस्या होने पर आगे बढ़ने का कारण ज़रूरी है",
    doctorSignOff: "डॉक्टर की स्वीकृति",
    adoptAndSign: "अपनाएँ और हस्ताक्षर करें",
    chooseStyle: "शैली चुनें",
    fullName: "पूरा नाम",
    initials: "आद्याक्षर",
    preview: "पूर्वावलोकन",
    adoptNote: "अपनाकर आप सहमत हैं कि यह हस्ताक्षर और आद्याक्षर इस सारांश के लिए आपके हस्ताक्षर का इलेक्ट्रॉनिक रूप हैं।",
    certificate: "हस्ताक्षर प्रमाणपत्र",
    signedAtLabel: "हस्ताक्षर समय",
    methodLabel: "तरीका",
    signAs: (name) => `डिजिटल हस्ताक्षर — ${name}`,
    drawSignature: "बनाएँ",
    typeSignature: "लिखें",
    clearSignature: "मिटाएँ",
    typeSignaturePlaceholder: "अपना हस्ताक्षर लिखें",
    drawSignatureHint: "उँगली, स्टाइलस या माउस से हस्ताक्षर करें। स्वीकृति समय के साथ ऑडिट में दर्ज होगा।",
    signatureRequiredError: "स्वीकृति से पहले कृपया हस्ताक्षर बनाएँ या लिखें।",
    signedBy: "हस्ताक्षरकर्ता",
    assistiveNote: "केवल सहायक ड्राफ़्ट — चिकित्सकीय निर्णयों की ज़िम्मेदारी डॉक्टर की है।",
    signOffStatus: { signed: "स्वीकृत", overridden: "चेतावनी के बावजूद स्वीकृत" },
    overridePrefix: "आगे बढ़ने का कारण",
    auditLedger: "ऑडिट लेजर",
    unmappedTitle: "पहचाना नहीं गया — मरीज़ के शब्द देखें",
    unmappedNote: "यह समझ नहीं आया। जैसा लिखा था वैसा दिखाया है, हटाया नहीं।",
    lowConfidenceNote: "संभावित मिलान, कृपया पुष्टि करें",
    negatedNote: "मरीज़ ने मना किया",
    auditEvents: { brief_created: "सारांश तैयार", signed: "स्वीकृत", overridden: "आगे बढ़े" },
    redFlags: {
      "RF-CHEST-PAIN": { label: "सीने में दर्द — ACS की संभावना दूर करें", action: "ECG, वाइटल्स, प्रोटोकॉल के अनुसार आगे भेजें" },
      "RF-BREATHLESS": { label: "साँस लेने में कठिनाई", action: "SpO2, श्वसन जाँच, तत्काल समीक्षा" },
      "RF-STROKE": { label: "स्ट्रोक के संभावित लक्षण", action: "FAST मूल्यांकन, तुरंत आगे भेजें" },
      "RF-SELF-HARM": { label: "आत्महानि का जोखिम बताया गया", action: "सुरक्षा मूल्यांकन, अकेला न छोड़ें" },
      "RF-BLEED": { label: "रक्तस्राव बताया गया", action: "गंभीरता/स्रोत का तत्काल मूल्यांकन करें" },
      "RF-PREG": { label: "गर्भावस्था में दर्द/रक्तस्राव", action: "तत्काल प्रसूति समीक्षा" },
      "RF-HYPOGLYCAEMIA": { label: "शुगर कम होने की घटना बताई गई", action: "ग्लूकोज़ जाँचें, मधुमेह की दवाओं की तत्काल समीक्षा करें" },
      "RF-FOOT-ULCER": { label: "मधुमेह में पैर का घाव/अल्सर", action: "पैर की जाँच करें, संक्रमण और रक्त संचार का मूल्यांकन करें" },
      "RF-SYNCOPE": { label: "बेहोशी या धड़कन तेज़ होना बताया गया", action: "ECG, लेटकर/खड़े होकर BP, तत्काल हृदय समीक्षा" },
      "RF-CHILD-FEVER": { label: "बच्चे को बुखार, खाना कम", action: "निर्जलीकरण और ख़तरे के संकेतों का तत्काल मूल्यांकन करें" },
      "RF-FETAL-MOVEMENT": { label: "बच्चे की हलचल कम", action: "आज ही तत्काल प्रसूति मूल्यांकन" },
      "RF-HEADACHE-VISION": { label: "तेज़ सिर दर्द / दृष्टि में बदलाव", action: "BP जाँचें, तत्काल समीक्षा (गर्भवती हों तो प्री-एक्लेम्पसिया)" },
    },
    interactionDescriptions: {
      "warfarin+aspirin": "गंभीर रक्तस्राव का जोखिम बढ़ता है।",
      "warfarin+trimethoprim-sulfamethoxazole": "ट्राइमेथोप्रिम-सल्फामेथोक्साज़ोल वारफारिन का प्रभाव बहुत बढ़ाता है — INR बढ़ना और गंभीर रक्तस्राव का जोखिम। संयोजन से बचें या INR की कड़ी निगरानी करें।",
      "metformin+contrast": "लैक्टिक एसिडोसिस का जोखिम — समीक्षा करें",
      "ssri+tramadol": "सेरोटोनिन सिंड्रोम का जोखिम",
    },
    severityWords: { major: "गंभीर", moderate: "मध्यम", high: "अधिक", low: "कम" },
    acknowledgement: "नीचे हस्ताक्षर करके डॉक्टर स्वीकार करते हैं कि उन्होंने यह सारांश देखा है, इसकी जानकारी समझी है, और आगे के चिकित्सकीय निर्णयों की ज़िम्मेदारी उनकी है।",
    doctorLabel: "डॉक्टर", nameLabel: "(नाम)", signatureLabel: "(हस्ताक्षर)", dateLabel: "तारीख़",
    quickEditTitle: "कुछ सेकंड में पूरा करें", quickEditSave: "सहेजें", quickEditFields: {patient_age:"उम्र",patient_sex:"लिंग",duration:"अवधि",severity:"गंभीरता 1-5",medications:"दवा जोड़ें",allergies:"एलर्जी / नहीं"}, historyTitle: "विवरण — अनुवर्ती उत्तर", newRxTitle: "नई दवा की जाँच (लिखने के बाद)", newRxPlaceholder: "नई दवा(एँ), कॉमा से अलग करें", newRxCheck: "नई दवा जाँचें", newRxClear: "मौजूदा दवाओं/एलर्जी के साथ कोई गंभीर जोड़ी नहीं मिली। यह पूरी सूची नहीं है — अंतिम करने से पहले पुष्टि करें।",
    summary: { severity: "गंभीरता", meds: "दवाएँ", allergies: "एलर्जी", noneStated: "कुछ नहीं बताया" },
  },
};
