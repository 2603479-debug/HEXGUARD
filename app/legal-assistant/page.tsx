
"use client";

import { useState } from "react";
import Link from "next/link";
import BackToDashboard from "../components/BackToDashboard";
import {
  ShieldCheck,
  MessageCircle,
  AlertTriangle,
  ArrowLeft,
  RotateCcw,
  Languages,
} from "lucide-react";

type Language = "english" | "urdu" | "romanUrdu";

type Answers = {
  problem: string;
  cybercrime: string;
  platform: string;
  money: string;
  danger: string;
};

const messages = {
  english: {
    title: "HEX-GUARD Assistant",
    subtitle: "Tell us what happened. Get guided cyber safety information.",
    back: "Back to Dashboard",
    questionsTitle: "Let's understand your situation",
    questions: [
      "1. What happened?",
      "2. Is this related to cybercrime?",
      "3. Which platform was involved?",
      "4. Is money involved?",
      "5. Is anyone in immediate danger?",
    ],
    descriptionPlaceholder:
      "Describe what happened. Do not include passwords, OTPs, PINs or private information.",
    select: "Select an answer",
    yes: "Yes",
    no: "No",
    unsure: "Not sure",
    platformSelect: "Select a platform",
    platforms: [
      "WhatsApp",
      "Instagram",
      "Facebook",
      "TikTok",
      "Email",
      "Phone Call",
      "Website",
      "Banking App",
      "Other",
    ],
    getGuidance: "Get Guidance",
    fillAll: "Please answer all questions before continuing.",
    actionsTitle: "Recommended Actions",
    urgentTitle: "Immediate Safety Concern",
    urgentText:
      "Move to a safer place if possible and contact emergency services. In Pakistan, call Police 15 for police assistance or Rescue 1122 for emergencies. Do not wait for this assistant if someone is in danger.",
    officialTitle: "Official Assistance in Pakistan",
    nccia: "NCCIA Helpline: 1799",
    ncciaPortal: "NCCIA Complaint Portal",
    citizenPortal: "Pakistan Citizen Portal",
    startAgain: "Start Again",
    disclaimer:
      "HEX-GUARD provides general educational information, not professional legal advice or an official complaint service. It does not determine whether a crime occurred. For legal advice, consult a qualified lawyer.",
    privacy:
      "Do not submit passwords, OTPs, PINs, CNIC numbers or private financial credentials.",
    blackmailTitle: "Possible Online Blackmail",
    blackmailMessage:
      "Someone may be using threats or private information to pressure you. You do not have to handle this alone.",
    blackmailActions: [
      "Do not send money or share more private information.",
      "Save screenshots, usernames, profile links and messages.",
      "Keep the original conversations and evidence.",
      "Block and report the account when it is safe to do so.",
      "Seek assistance from NCCIA or the appropriate authorities.",
    ],
    bankTitle: "Possible Banking or OTP Scam",
    bankMessage:
      "A person may be pretending to represent a bank or financial institution to steal your account information.",
    bankActions: [
      "Never share an OTP, PIN, password or banking credentials.",
      "Do not install applications sent by unknown callers.",
      "Contact your bank through its official website or phone number.",
      "If money was transferred, contact your bank immediately.",
      "Preserve call logs, messages and transaction records.",
    ],
    impersonationTitle: "Possible Social Media Impersonation",
    impersonationMessage:
      "Someone may be using a fake profile or pretending to be another person.",
    impersonationActions: [
      "Save the profile URL and screenshots.",
      "Record relevant messages and account details.",
      "Report the profile through the platform's official reporting option.",
      "Warn affected contacts without sharing private information.",
      "Seek official assistance if fraud, threats or harassment occurred.",
    ],
    phishingTitle: "Possible Phishing Attempt",
    phishingMessage:
      "A suspicious link or website may be designed to steal passwords, banking details or personal information.",
    phishingActions: [
      "Do not open the suspicious link.",
      "Never enter your password, OTP or banking details.",
      "Check the sender through an independent official channel.",
      "If you entered credentials, change them using the official website.",
      "Enable multi-factor authentication where available.",
    ],
    bullyingTitle: "Possible Cyberbullying or Online Harassment",
    bullyingMessage:
      "Repeated abusive messages, threats or harassment online should be taken seriously.",
    bullyingActions: [
      "Save screenshots, messages, dates and profile links.",
      "Avoid responding with threats or abusive messages.",
      "Block and report the account if appropriate.",
      "Tell someone you trust and seek support.",
      "Report serious threats or harassment to the relevant authorities.",
    ],
    financialTitle: "Possible Financial Scam",
    financialMessage:
      "You may be dealing with a fraudulent payment request or financial scam.",
    financialActions: [
      "Stop further payments or transfers.",
      "Contact your bank or wallet provider immediately.",
      "Save transaction IDs, receipts, phone numbers and messages.",
      "Do not share OTPs, PINs or passwords.",
      "Report the incident to the relevant authorities.",
    ],
    generalTitle: "General Cyber Safety Guidance",
    generalMessage:
      "Your description needs further assessment. These general steps can help protect you.",
    generalActions: [
      "Do not share passwords, OTPs, PINs or sensitive information.",
      "Save relevant screenshots, messages, URLs and transaction records.",
      "Avoid clicking suspicious links or downloading unknown applications.",
      "Block or report suspicious accounts when appropriate.",
      "Seek help from the relevant platform or official authorities.",
    ],
  },

  urdu: {
    title: "HEX-GUARD معاون",
    subtitle: "ہمیں بتائیں کہ کیا ہوا۔ سائبر تحفظ کے بارے میں رہنمائی حاصل کریں۔",
    back: "ڈیش بورڈ پر واپس جائیں",
    questionsTitle: "آئیے آپ کی صورتحال کو سمجھتے ہیں",
    questions: [
      "1. کیا ہوا؟",
      "2. کیا اس کا تعلق سائبر کرائم سے ہے؟",
      "3. کون سا پلیٹ فارم استعمال ہوا؟",
      "4. کیا اس معاملے میں پیسے شامل ہیں؟",
      "5. کیا کسی کو فوری خطرہ ہے؟",
    ],
    descriptionPlaceholder:
      "بتائیں کہ کیا ہوا۔ اپنا پاس ورڈ، OTP، PIN یا نجی معلومات درج نہ کریں۔",
    select: "جواب منتخب کریں",
    yes: "جی ہاں",
    no: "نہیں",
    unsure: "یقین نہیں",
    platformSelect: "پلیٹ فارم منتخب کریں",
    platforms: [
      "واٹس ایپ",
      "انسٹاگرام",
      "فیس بک",
      "ٹک ٹاک",
      "ای میل",
      "فون کال",
      "ویب سائٹ",
      "بینکنگ ایپ",
      "دیگر",
    ],
    getGuidance: "رہنمائی حاصل کریں",
    fillAll: "آگے بڑھنے سے پہلے تمام سوالات کے جواب دیں۔",
    actionsTitle: "تجویز کردہ اقدامات",
    urgentTitle: "فوری حفاظتی خطرہ",
    urgentText:
      "اگر ممکن ہو تو محفوظ جگہ پر جائیں اور ہنگامی خدمات سے رابطہ کریں۔ پاکستان میں پولیس کی مدد کے لیے 15 اور ریسکیو کے لیے 1122 پر کال کریں۔ اگر کسی کو خطرہ ہے تو اس معاون کے جواب کا انتظار نہ کریں۔",
    officialTitle: "پاکستان میں سرکاری مدد",
    nccia: "NCCIA ہیلپ لائن: 1799",
    ncciaPortal: "NCCIA شکایت پورٹل",
    citizenPortal: "پاکستان سٹیزن پورٹل",
    startAgain: "دوبارہ شروع کریں",
    disclaimer:
      "HEX-GUARD عمومی تعلیمی معلومات فراہم کرتا ہے، پیشہ ورانہ قانونی مشورہ یا سرکاری شکایت درج کرنے کی خدمت نہیں۔ یہ فیصلہ نہیں کرتا کہ کوئی جرم ہوا ہے یا نہیں۔ قانونی مشورے کے لیے مستند وکیل سے رابطہ کریں۔",
    privacy:
      "اپنا پاس ورڈ، OTP، PIN، شناختی کارڈ نمبر یا نجی مالی معلومات درج نہ کریں۔",
    blackmailTitle: "ممکنہ آن لائن بلیک میلنگ",
    blackmailMessage:
      "کوئی شخص دھمکیوں یا نجی معلومات کے ذریعے آپ پر دباؤ ڈال سکتا ہے۔ آپ کو اس صورتحال کا اکیلے سامنا کرنے کی ضرورت نہیں۔",
    blackmailActions: [
      "پیسے نہ بھیجیں اور مزید نجی معلومات شیئر نہ کریں۔",
      "اسکرین شاٹس، صارف نام، پروفائل لنکس اور پیغامات محفوظ کریں۔",
      "اصل گفتگو اور ثبوت محفوظ رکھیں۔",
      "محفوظ ہونے کی صورت میں اکاؤنٹ بلاک اور رپورٹ کریں۔",
      "NCCIA یا متعلقہ حکام سے مدد حاصل کریں۔",
    ],
    bankTitle: "ممکنہ بینک یا OTP فراڈ",
    bankMessage:
      "کوئی شخص بینک کا نمائندہ بن کر آپ کے اکاؤنٹ کی معلومات چرانے کی کوشش کر سکتا ہے۔",
    bankActions: [
      "اپنا OTP، PIN، پاس ورڈ یا بینک کی معلومات کسی کو نہ دیں۔",
      "نامعلوم کال کرنے والوں کی بھیجی ہوئی ایپس انسٹال نہ کریں۔",
      "بینک سے اس کی سرکاری ویب سائٹ یا فون نمبر کے ذریعے رابطہ کریں۔",
      "اگر رقم منتقل ہوئی ہے تو فوراً بینک سے رابطہ کریں۔",
      "کال لاگز، پیغامات اور لین دین کے ریکارڈ محفوظ رکھیں۔",
    ],
    impersonationTitle: "ممکنہ سوشل میڈیا جعلی اکاؤنٹ",
    impersonationMessage:
      "کوئی شخص جعلی پروفائل استعمال کر سکتا ہے یا کسی دوسرے شخص کی نقالی کر سکتا ہے۔",
    impersonationActions: [
      "پروفائل کا لنک اور اسکرین شاٹس محفوظ کریں۔",
      "متعلقہ پیغامات اور اکاؤنٹ کی تفصیلات محفوظ کریں۔",
      "پلیٹ فارم کے سرکاری رپورٹنگ آپشن سے پروفائل رپورٹ کریں۔",
      "نجی معلومات ظاہر کیے بغیر متاثرہ رابطوں کو خبردار کریں۔",
      "فراڈ یا دھمکی کی صورت میں سرکاری مدد حاصل کریں۔",
    ],
    phishingTitle: "ممکنہ فشنگ حملہ",
    phishingMessage:
      "مشکوک لنک یا ویب سائٹ آپ کا پاس ورڈ، بینک کی معلومات یا ذاتی معلومات چرانے کے لیے بنائی گئی ہو سکتی ہے۔",
    phishingActions: [
      "مشکوک لنک نہ کھولیں۔",
      "اپنا پاس ورڈ، OTP یا بینک کی معلومات درج نہ کریں۔",
      "بھیجنے والے کی تصدیق کسی الگ سرکاری ذریعے سے کریں۔",
      "اگر معلومات درج کر دی ہیں تو سرکاری ویب سائٹ سے پاس ورڈ تبدیل کریں۔",
      "جہاں ممکن ہو ملٹی فیکٹر تصدیق فعال کریں۔",
    ],
    bullyingTitle: "ممکنہ سائبر بُلنگ یا آن لائن ہراسانی",
    bullyingMessage:
      "بار بار بدتمیزی، دھمکیوں یا آن لائن ہراسانی کو سنجیدگی سے لینا چاہیے۔",
    bullyingActions: [
      "اسکرین شاٹس، پیغامات، تاریخیں اور پروفائل لنکس محفوظ کریں۔",
      "دھمکی آمیز یا توہین آمیز جواب دینے سے گریز کریں۔",
      "ضرورت کے مطابق اکاؤنٹ بلاک اور رپورٹ کریں۔",
      "کسی قابل اعتماد شخص کو بتائیں اور مدد حاصل کریں۔",
      "سنگین دھمکیوں کی اطلاع متعلقہ حکام کو دیں۔",
    ],
    financialTitle: "ممکنہ مالی فراڈ",
    financialMessage:
      "آپ کو جعلی ادائیگی کی درخواست یا مالی فراڈ کا سامنا ہو سکتا ہے۔",
    financialActions: [
      "مزید ادائیگیاں یا رقم کی منتقلی روک دیں۔",
      "فوراً اپنے بینک یا والٹ سروس سے رابطہ کریں۔",
      "ٹرانزیکشن آئی ڈی، رسیدیں، فون نمبر اور پیغامات محفوظ کریں۔",
      "OTP، PIN یا پاس ورڈ کسی کو نہ دیں۔",
      "متعلقہ حکام کو واقعے کی اطلاع دیں۔",
    ],
    generalTitle: "عمومی سائبر تحفظ کی رہنمائی",
    generalMessage:
      "آپ کی صورتحال کا مزید جائزہ ضروری ہو سکتا ہے۔ یہ عمومی اقدامات آپ کی حفاظت میں مدد کر سکتے ہیں۔",
    generalActions: [
      "پاس ورڈ، OTP، PIN یا حساس معلومات شیئر نہ کریں۔",
      "متعلقہ اسکرین شاٹس، پیغامات، URLs اور ریکارڈ محفوظ کریں۔",
      "مشکوک لنکس نہ کھولیں اور نامعلوم ایپس ڈاؤن لوڈ نہ کریں۔",
      "ضرورت کے مطابق مشکوک اکاؤنٹس بلاک یا رپورٹ کریں۔",
      "متعلقہ پلیٹ فارم یا سرکاری حکام سے مدد حاصل کریں۔",
    ],
  },

  romanUrdu: {
    title: "HEX-GUARD Assistant",
    subtitle: "Humein batayein kya hua. Cyber safety ke bare mein rehnumai hasil karein.",
    back: "Dashboard par wapas jayein",
    questionsTitle: "Aaiye aapki surat-e-haal samajhte hain",
    questions: [
      "1. Kya hua?",
      "2. Kya iska talluq cybercrime se hai?",
      "3. Kaunsa platform istemal hua?",
      "4. Kya is mamlay mein paisay shamil hain?",
      "5. Kya kisi ko foran khatra hai?",
    ],
    descriptionPlaceholder:
      "Batayein kya hua. Apna password, OTP, PIN ya private maloomat na likhein.",
    select: "Jawab select karein",
    yes: "Haan",
    no: "Nahi",
    unsure: "Yaqeen nahi",
    platformSelect: "Platform select karein",
    platforms: [
      "WhatsApp",
      "Instagram",
      "Facebook",
      "TikTok",
      "Email",
      "Phone Call",
      "Website",
      "Banking App",
      "Doosra",
    ],
    getGuidance: "Rehnumai hasil karein",
    fillAll: "Aagay barhne se pehle tamam sawalon ke jawab dein.",
    actionsTitle: "Tajweez shuda iqdamat",
    urgentTitle: "Fori hifazati khatra",
    urgentText:
      "Agar mumkin ho to mehfooz jagah par chale jayein aur emergency services se rabta karein. Pakistan mein police ke liye 15 aur rescue ke liye 1122 par call karein. Agar kisi ko khatra hai to assistant ke jawab ka intezar na karein.",
    officialTitle: "Pakistan mein sarkari madad",
    nccia: "NCCIA Helpline: 1799",
    ncciaPortal: "NCCIA Complaint Portal",
    citizenPortal: "Pakistan Citizen Portal",
    startAgain: "Dobara shuru karein",
    disclaimer:
      "HEX-GUARD aam taleemi maloomat deta hai, professional legal advice ya sarkari complaint service nahi. Yeh faisla nahi karta ke jurm hua hai ya nahi. Qanooni mashwaray ke liye qualified lawyer se rabta karein.",
    privacy:
      "Apna password, OTP, PIN, CNIC number ya private financial maloomat na likhein.",
    blackmailTitle: "Mumkinah Online Blackmail",
    blackmailMessage:
      "Koi shakhs dhamki ya private maloomat ke zariye aap par dabao dal sakta hai. Aapko is surat-e-haal ka akelay samna karne ki zaroorat nahi.",
    blackmailActions: [
      "Paisay na bhejein aur mazeed private maloomat share na karein.",
      "Screenshots, usernames, profile links aur messages save karein.",
      "Asal guftagu aur saboot mehfooz rakhein.",
      "Mehfooz honay par account block aur report karein.",
      "NCCIA ya mutaliqa authorities se madad hasil karein.",
    ],
    bankTitle: "Mumkinah Bank ya OTP Scam",
    bankMessage:
      "Koi shakhs bank ka numainda ban kar aapke account ki maloomat churanay ki koshish kar sakta hai.",
    bankActions: [
      "Apna OTP, PIN, password ya banking details kisi ko na dein.",
      "Anjaan callers ki bheji hui applications install na karein.",
      "Bank ki official website ya phone number se rabta karein.",
      "Agar paisay transfer huay hain to foran bank se rabta karein.",
      "Call logs, messages aur transaction records save karein.",
    ],
    impersonationTitle: "Mumkinah Social Media Fake Account",
    impersonationMessage:
      "Koi shakhs fake profile istemal kar sakta hai ya kisi doosray shakhs ki naqal kar sakta hai.",
    impersonationActions: [
      "Profile URL aur screenshots save karein.",
      "Mutaliqa messages aur account details mehfooz rakhein.",
      "Platform ke official reporting option se profile report karein.",
      "Private maloomat share kiye baghair mutasira contacts ko khabardar karein.",
      "Fraud ya dhamki ki surat mein sarkari madad hasil karein.",
    ],
    phishingTitle: "Mumkinah Phishing Attack",
    phishingMessage:
      "Mashkook link ya website aapka password, banking details ya personal maloomat churanay ke liye banayi gayi ho sakti hai.",
    phishingActions: [
      "Mashkook link open na karein.",
      "Apna password, OTP ya banking details enter na karein.",
      "Sender ki tasdeeq kisi alag official source se karein.",
      "Agar credentials enter kiye hain to official website se password change karein.",
      "Jahan mumkin ho multi-factor authentication on karein.",
    ],
    bullyingTitle: "Mumkinah Cyberbullying ya Online Harassment",
    bullyingMessage:
      "Bar bar abusive messages, dhamki ya online harassment ko sanjeedgi se lena chahiye.",
    bullyingActions: [
      "Screenshots, messages, dates aur profile links save karein.",
      "Dhamki ya abusive jawab dene se gurez karein.",
      "Zaroorat ke mutabiq account block aur report karein.",
      "Kisi bharosaymand shakhs ko batayein aur support hasil karein.",
      "Sangeen dhamkiyon ki report mutaliqa authorities ko karein.",
    ],
    financialTitle: "Mumkinah Financial Scam",
    financialMessage:
      "Aapko fake payment request ya financial scam ka samna ho sakta hai.",
    financialActions: [
      "Mazeed payments ya transfers rok dein.",
      "Foran bank ya wallet provider se rabta karein.",
      "Transaction IDs, receipts, phone numbers aur messages save karein.",
      "OTP, PIN ya password kisi ko na dein.",
      "Waqeay ki report mutaliqa authorities ko karein.",
    ],
    generalTitle: "Aam Cyber Safety Rehnumai",
    generalMessage:
      "Aapki surat-e-haal ka mazeed jaiza zaroori ho sakta hai. Yeh aam iqdamat aapki hifazat mein madad kar sakte hain.",
    generalActions: [
      "Password, OTP, PIN ya sensitive maloomat share na karein.",
      "Screenshots, messages, URLs aur records save karein.",
      "Mashkook links na kholein aur anjaan apps download na karein.",
      "Zaroorat par mashkook accounts block ya report karein.",
      "Mutaliqa platform ya sarkari authorities se madad lein.",
    ],
  },
};

type Guidance = {
  title: string;
  message: string;
  actions: string[];
};

function getGuidance(
  answers: Answers,
  language: Language
): Guidance {
  const m = messages[language];
  const problem = answers.problem.toLowerCase();

  if (
    problem.includes("blackmail") ||
    problem.includes("extort") ||
    problem.includes("threaten") ||
    problem.includes("بلیک میل") ||
    problem.includes("dhamki")
  ) {
    return {
      title: m.blackmailTitle,
      message: m.blackmailMessage,
      actions: m.blackmailActions,
    };
  }

  if (
    problem.includes("bank") ||
    problem.includes("otp") ||
    problem.includes("pin") ||
    problem.includes("account blocked")
  ) {
    return {
      title: m.bankTitle,
      message: m.bankMessage,
      actions: m.bankActions,
    };
  }

  if (
    problem.includes("instagram") ||
    problem.includes("fake account") ||
    problem.includes("impersonat") ||
    problem.includes("جعلی اکاؤنٹ")
  ) {
    return {
      title: m.impersonationTitle,
      message: m.impersonationMessage,
      actions: m.impersonationActions,
    };
  }

  if (
    problem.includes("phishing") ||
    problem.includes("suspicious link") ||
    problem.includes("fake website") ||
    problem.includes("email link")
  ) {
    return {
      title: m.phishingTitle,
      message: m.phishingMessage,
      actions: m.phishingActions,
    };
  }

  if (
    problem.includes("cyberbullying") ||
    problem.includes("harass") ||
    problem.includes("bully") ||
    problem.includes("ہراسانی")
  ) {
    return {
      title: m.bullyingTitle,
      message: m.bullyingMessage,
      actions: m.bullyingActions,
    };
  }

  if (
    problem.includes("scam") ||
    problem.includes("payment") ||
    problem.includes("transfer") ||
    problem.includes("fraud") ||
    answers.money === "Yes"
  ) {
    return {
      title: m.financialTitle,
      message: m.financialMessage,
      actions: m.financialActions,
    };
  }

  return {
    title: m.generalTitle,
    message: m.generalMessage,
    actions: m.generalActions,
  };
}

export default function LegalAssistantPage() {
  const [language, setLanguage] = useState<Language>("english");
  const [answers, setAnswers] = useState<Answers>({
    problem: "",
    cybercrime: "",
    platform: "",
    money: "",
    danger: "",
  });

  const [guidance, setGuidance] = useState<Guidance | null>(null);
  const [error, setError] = useState("");

  const m = messages[language];
  const isUrdu = language === "urdu";

  const selectClass =
    "w-full rounded-xl border border-[#14532D] bg-[#07110E] px-4 py-3 text-white outline-none focus:border-[#EAB308]";

  function updateAnswer(field: keyof Answers, value: string) {
    setAnswers((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function getAdvice() {
    if (
      !answers.problem.trim() ||
      !answers.cybercrime ||
      !answers.platform ||
      !answers.money ||
      !answers.danger
    ) {
      setError(m.fillAll);
      return;
    }

    setError("");
    setGuidance(getGuidance(answers, language));
  }

  function resetAssistant() {
    setAnswers({
      problem: "",
      cybercrime: "",
      platform: "",
      money: "",
      danger: "",
    });
    setGuidance(null);
    setError("");
  }

  return (
    <main
      dir={isUrdu ? "rtl" : "ltr"}
      className="relative min-h-screen overflow-hidden bg-[#07110E] px-5 py-12 text-white"
    >
      {/* Imperial Pine & Champagne Gold Ambient Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="hg-dot-grid absolute inset-0 opacity-30" />
        <div className="hg-float absolute -left-36 top-0 h-[28rem] w-[28rem] rounded-full bg-[#EAB308]/14 blur-[145px]" />
        <div className="hg-float-slow absolute -right-36 bottom-0 h-[26rem] w-[26rem] rounded-full bg-[#34D399]/16 blur-[145px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-3xl">
        <div className="hg-fade-down mb-8 flex flex-wrap items-center justify-between gap-4">
          <BackToDashboard
            href="/dashboard"
            label={m.back}
            borderColor="rgba(234, 179, 8, 0.35)"
            bgColor="rgba(234, 179, 8, 0.1)"
            textColor="#FDE047"
          />

          <div className="flex items-center gap-2">
            <Languages size={19} className="text-[#EAB308]" />
            <select
              aria-label="Select language"
              value={language}
              onChange={(e) =>
                setLanguage(e.target.value as Language)
              }
              className="rounded-xl border border-[#EAB308]/30 bg-[#0F241D] px-3 py-2 text-sm text-white outline-none transition focus:border-[#EAB308]"
            >
              <option value="english">English</option>
              <option value="urdu">اردو</option>
              <option value="romanUrdu">Roman Urdu</option>
            </select>
          </div>
        </div>

        <div className="hg-fade-up mb-8 text-center">
          <div className="hg-icon-bob mx-auto mb-5 flex h-18 w-18 items-center justify-center rounded-2xl border border-[#EAB308]/35 bg-[#EAB308]/15 shadow-lg shadow-[#EAB308]/15">
            <ShieldCheck size={36} className="text-[#EAB308]" />
          </div>

          <h1 className="hg-gradient-text bg-gradient-to-r from-[#FEF9C3] via-[#EAB308] to-[#34D399] bg-clip-text text-4xl font-extrabold text-transparent">
            {m.title}
          </h1>

          <p className="mt-3 text-emerald-100/70">
            {m.subtitle}
          </p>
        </div>

        {!guidance ? (
          <section className="hg-fade-up hg-delay-2 hg-card rounded-2xl border border-[#EAB308]/25 bg-[#0F241D]/80 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl md:p-8">
            <div className="mb-6 flex items-center gap-3">
              <MessageCircle className="text-[#EAB308]" size={25} />
              <h2 className="text-xl font-semibold">
                {m.questionsTitle}
              </h2>
            </div>

            <div className="space-y-6">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-200">
                  {m.questions[0]}
                </label>
                <textarea
                  value={answers.problem}
                  onChange={(e) =>
                    updateAnswer("problem", e.target.value)
                  }
                  placeholder={m.descriptionPlaceholder}
                  rows={5}
                  className={`${selectClass} resize-y`}
                />
              </div>

              {[
                { field: "cybercrime" as const, question: 1 },
                { field: "platform" as const, question: 2 },
                { field: "money" as const, question: 3 },
                { field: "danger" as const, question: 4 },
              ].map((item) => (
                <div key={item.field}>
                  <label className="mb-2 block text-sm font-medium text-gray-200">
                    {m.questions[item.question]}
                  </label>

                  <select
                    value={answers[item.field]}
                    onChange={(e) =>
                      updateAnswer(item.field, e.target.value)
                    }
                    className={selectClass}
                  >
                    <option value="">
                      {item.field === "platform"
                        ? m.platformSelect
                        : m.select}
                    </option>

                    {item.field === "platform" ? (
                      <>
                        {[
                          "WhatsApp",
                          "Instagram",
                          "Facebook",
                          "TikTok",
                          "Email",
                          "Phone Call",
                          "Website",
                          "Banking App",
                          "Other",
                        ].map((platform, index) => (
                          <option key={platform} value={platform}>
                            {m.platforms[index]}
                          </option>
                        ))}
                      </>
                    ) : (
                      <>
                        <option value="Yes">{m.yes}</option>
                        <option value="No">{m.no}</option>
                        <option value="Not sure">{m.unsure}</option>
                      </>
                    )}
                  </select>
                </div>
              ))}
            </div>

            {error && (
              <p className="mt-5 text-sm text-red-400">{error}</p>
            )}

            <button
              onClick={getAdvice}
              className="mt-7 w-full rounded-xl bg-[#EAB308] px-5 py-4 font-bold text-[#07110E] transition hover:bg-white"
            >
              {m.getGuidance}
            </button>

            <p className="mt-5 text-center text-xs leading-5 text-gray-500">
              {m.privacy}
            </p>
          </section>
        ) : (
          <section className="rounded-2xl border border-[#14532D] bg-white/[0.04] p-6 md:p-8">
            <div className="mb-6 flex items-center gap-3">
              <ShieldCheck size={28} className="text-[#EAB308]" />
              <h2 className="text-2xl font-bold">
                {guidance.title}
              </h2>
            </div>

            <p className="mb-6 leading-7 text-gray-300">
              {guidance.message}
            </p>

            {answers.danger === "Yes" && (
              <div className="mb-6 rounded-xl border border-red-500/40 bg-red-500/10 p-5">
                <div className="mb-2 flex items-center gap-2 font-semibold text-red-300">
                  <AlertTriangle size={20} />
                  {m.urgentTitle}
                </div>
                <p className="text-sm leading-6 text-gray-200">
                  {m.urgentText}
                </p>
              </div>
            )}

            <h3 className="mb-4 font-semibold text-[#EAB308]">
              {m.actionsTitle}
            </h3>

            <ol className="space-y-3">
              {guidance.actions.map((action, index) => (
                <li
                  key={index}
                  className="flex gap-3 rounded-xl border border-white/10 bg-[#14532D]/20 p-4"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EAB308]/15 text-sm font-bold text-[#EAB308]">
                    {index + 1}
                  </span>
                  <span className="text-sm leading-6 text-gray-200">
                    {action}
                  </span>
                </li>
              ))}
            </ol>

            <div className="mt-7 rounded-xl border border-[#EAB308]/30 bg-[#EAB308]/5 p-5">
              <h3 className="mb-3 font-semibold text-[#EAB308]">
                {m.officialTitle}
              </h3>

              <div className="space-y-3 text-sm">
                <p>{m.nccia}</p>
                <p>
                  <a
                    href="https://complaint.nccia.gov.pk/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#EAB308] underline"
                  >
                    {m.ncciaPortal}
                  </a>
                </p>
                <p>
                  <a
                    href="https://web.citizenportal.gov.pk/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#EAB308] underline"
                  >
                    {m.citizenPortal}
                  </a>
                </p>
              </div>
            </div>

            <button
              onClick={resetAssistant}
              className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl border border-[#EAB308]/40 bg-[#14532D]/30 px-5 py-4 font-semibold text-[#EAB308] hover:bg-[#14532D]/60"
            >
              <RotateCcw size={18} />
              {m.startAgain}
            </button>
          </section>
        )}

        <p className="mt-7 text-center text-xs leading-6 text-gray-500">
          {m.disclaimer}
        </p>
      </div>
    </main>
  );
}
