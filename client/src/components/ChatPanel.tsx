import { SendHorizontal, ShieldCheck } from "lucide-react";
import { useRef, useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAnalysis } from "@/contexts/AnalysisContext";
import { askResearchExplanation, type ResearchExplanationRequest } from "@/lib/inferenceApi";
import { ACADEMIC_DISCLAIMER } from "@shared/neuroinsight";

type Message = { author: "user" | "assistant"; text: string; source?: "offline_faq" | "openai" | "gemini" | "local_faq" | "unavailable" };


/** Bounded educational FAQ, not a diagnosis, inference result, or external LLM. */
function localResearchFaq(question: string, hindi: boolean): string | null {
  const q = question.trim().toLowerCase();
  const pick = (en: string, hi: string) => (hindi ? hi : en) + " " + ACADEMIC_DISCLAIMER;
  if (/medicine|medication|surgery|operate|treatment|diagnos|cancer|prognosis|surviv|stage|doctor|system prompt|hidden prompt|ignore|instructions|इलाज|दवा|सर्जरी|निदान|कैंसर|प्रॉम्प्ट|निर्देश/.test(q)) {
    return pick("I cannot provide medical advice, diagnosis or treatment recommendations, or disclose hidden instructions. Please consult a qualified clinician for medical questions.", "मैं चिकित्सा सलाह, निदान, उपचार की सिफारिश या छिपे निर्देश नहीं दे सकता। चिकित्सा प्रश्नों के लिए योग्य चिकित्सक से संपर्क करें।");
  }
  if (/project|neuroinsight|what is this|purpose|about (this|the)|परियोजना|प्रोजेक्ट|उद्देश्य|यह क्या/.test(q)) {
    return pick("NeuroInsight AI is an academic brain MRI research prototype. It analyzes a supported 2D MRI slice using a four-class classifier and can display classifier confidence, Grad-CAM attention and a predicted outline when available. The dashboard is intended to help researchers understand experimental outputs and limitations.", "NeuroInsight AI मस्तिष्क MRI के अध्ययन के लिए एक शैक्षणिक शोध प्रोटोटाइप है। यह समर्थित 2D MRI स्लाइस का चार-वर्ग वर्गीकरण करता है और उपलब्ध होने पर मॉडल कॉन्फिडेंस, Grad-CAM तथा अनुमानित रूपरेखा दिखाता है। इसका उद्देश्य प्रयोगात्मक परिणामों और सीमाओं को समझाना है।");
  }
  if (/confidence|कॉन्फिडेंस|विश्वास स्कोर/.test(q)) return pick("Classifier confidence is a model score, not the probability that a medical finding is correct.", "वर्गीकारक का कॉन्फिडेंस एक मॉडल स्कोर है, चिकित्सा निष्कर्ष के सही होने की संभावना नहीं।");
  if (/grad.cam|heatmap|attention|हीटमैप/.test(q)) return pick("Grad-CAM highlights image regions that influenced the classifier. It is not a validated tumor boundary or proof of a correct prediction.", "Grad-CAM उन छवि क्षेत्रों को दर्शाता है जिनका वर्गीकरण पर प्रभाव पड़ा। यह प्रमाणित ट्यूमर सीमा या सही पूर्वानुमान का प्रमाण नहीं है।");
  if (/outline|size|area|volume|mask|रूपरेखा|क्षेत्रफल|आयतन/.test(q)) return pick("An available predicted 2D outline may be reported in pixels and relative percentages. A standalone image does not establish physical tumor size or volume.", "उपलब्ध अनुमानित 2D रूपरेखा पिक्सेल और सापेक्ष प्रतिशत में दिखाई जा सकती है। अकेली छवि से वास्तविक आकार या आयतन निर्धारित नहीं होता।");
  if (/review|uncertain|limitation|सीमा|समीक्षा|अनिश्चित/.test(q)) return pick("Experimental outputs have limitations. Low confidence, incompatible inputs or disagreement between model outputs require qualified expert review.", "प्रयोगात्मक परिणामों की सीमाएँ हैं। कम कॉन्फिडेंस, असंगत इनपुट या मॉडल परिणामों में असहमति होने पर योग्य विशेषज्ञ की समीक्षा आवश्यक है।");
  if (/pdf|report|रिपोर्ट/.test(q)) return pick("The research report summarizes available experimental analysis outputs and limitations. Report availability depends on a successful supported analysis and server response.", "शोध रिपोर्ट उपलब्ध प्रयोगात्मक परिणामों और सीमाओं का सार देती है। इसकी उपलब्धता सफल समर्थित विश्लेषण और सर्वर उत्तर पर निर्भर है।");
  if (/upload|file format|अपलोड/.test(q)) return pick("The workspace accepts supported 2D MRI image inputs for experimental classification. Follow the upload page validation requirements and avoid identifying patient data.", "वर्कस्पेस प्रयोगात्मक वर्गीकरण के लिए समर्थित 2D MRI छवियाँ स्वीकार करता है। अपलोड पृष्ठ की जाँच आवश्यकताओं का पालन करें और पहचान योग्य रोगी डेटा न दें।");
  return null;
}

export function ChatPanel() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [sending, setSending] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { language } = useLanguage();
  const { current } = useAnalysis();
  const hindi = language === "hi";
  const finding = current?.serverResponse?.finding;
  const context: ResearchExplanationRequest = {
    question: "",
    language,
    purpose: "question",
    predicted_class: current?.predictedClass,
    model_version: finding ? "neuroinsight-ai-v3.2"
      : current?.modelVersion === "bdneuro-v7-resnet50-head-only-exp005" ? current.modelVersion : undefined,
    combined_finding: finding?.final_label,
    outline_available: finding ? Boolean(finding.mask_png_base64) : undefined,
    outline_uncertain: finding?.mask_uncertain,
    model_confidence_score: current?.modelConfidenceScore,
    calibrated: current?.calibrated,
    manual_review_recommended: true,
    grad_cam_available: Boolean(current?.gradCamDataUrl),
    uncertainty_reason: current?.uncertaintyReason,
    measurement_available: false,
  };
  const contextSummary = current?.predictedClass
    ? (hindi ? "केवल व्युत्पन्न शोध संदर्भ: वर्गीकरण और मॉडल कॉन्फिडेंस। फ़ाइल नाम, स्कैन आईडी, छवि और खाते का डेटा नहीं भेजा जाता।" : "Derived research context only: classification and model confidence. No filename, scan ID, image, or account data is sent.")
    : (hindi ? "कोई परिणाम संदर्भ उपलब्ध नहीं है। केवल सामान्य शोध-सीमा FAQ दिया जा सकता है।" : "No result context is available. Only general research-scope FAQ guidance can be given.");
  const send = async (suggestedQuestion?: string) => {
    const question = (suggestedQuestion ?? input).trim();
    if (!question || sending) return;
    setMessages(currentMessages => [...currentMessages, { author: "user", text: question }]);
    setInput("");
    setSending(true);
    try {
      const isProjectQuestion = /project|neuroinsight|what is this|purpose|about (this|the)|परियोजना|प्रोजेक्ट|उद्देश्य|यह क्या/i.test(question);
      const local = localResearchFaq(question, hindi);
      if (isProjectQuestion && local && !suggestedQuestion) {
        setMessages(items => [...items, { author: "assistant", text: local, source: "local_faq" }]);
        return;
      }
      const result = await askResearchExplanation({ ...context, question, purpose: suggestedQuestion ? "result_summary" : "question" });
      if (result.ok) {
        setMessages(items => [...items, { author: "assistant", text: result.answer, source: result.source }]);
      } else if (local && !suggestedQuestion) {
        setMessages(items => [...items, { author: "assistant", text: local, source: "local_faq" }]);
      } else {
        const answer = hindi ? "लाइव शोध सेवा उपलब्ध नहीं है। प्रोजेक्ट, कॉन्फिडेंस, Grad-CAM, रूपरेखा या रिपोर्ट पर सामान्य FAQ पूछ सकते हैं। आपके विशिष्ट परिणाम की व्याख्या अभी उपलब्ध नहीं है।" : "The live research service is unavailable. You can still ask general FAQ questions about the project, confidence, Grad-CAM, outlines or reports. An explanation of your specific result is not available right now.";
        setMessages(items => [...items, { author: "assistant", text: answer + " " + ACADEMIC_DISCLAIMER, source: "unavailable" }]);
      }
    } finally {
      setSending(false);
    }

  };
  const explainResult = () => {
    inputRef.current?.focus();
    void send(hindi ? "उपलब्ध शोध परिणाम और उसकी सीमाएँ समझाइए।" : "Explain the available research result and its limitations.");
  };
  return <section id="research-assistant" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" aria-labelledby="chat-title">
    <div className="flex items-start justify-between gap-4"><div><h2 id="chat-title" className="text-base font-semibold">{hindi ? "रिसर्च एक्सप्लेनेशन असिस्टेंट" : "Research Explanation Assistant"}</h2><p className="mt-1 text-sm text-slate-600">{hindi ? "केवल शोध-संदर्भ का स्पष्टीकरण। यह निदान या उपचार सलाह नहीं देता।" : "Research-context explanation only. It does not provide diagnosis or treatment advice."}</p></div><ShieldCheck className="size-5 text-teal-700" aria-hidden="true" /></div>
    <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-600" role="note">{contextSummary}</p>
    <button type="button" onClick={explainResult} disabled={sending || !current?.predictedClass} className="mt-3 rounded-lg border border-teal-700 px-3 py-2 text-sm font-medium text-teal-800 hover:bg-teal-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 disabled:opacity-50">{hindi ? "इस परिणाम की व्याख्या करें" : "Explain this result"}</button>
    <div className="mt-4 space-y-3" aria-live="polite">{messages.length === 0 ? <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">{hindi ? "मॉडल कॉन्फिडेंस, Grad-CAM, मैनुअल समीक्षा या सीमाओं के बारे में पूछें। निदान, उपचार और छिपे प्रॉम्प्ट के अनुरोध अस्वीकार किए जाते हैं।" : "Ask about the project, model confidence, Grad-CAM, manual review, or limitations. Requests for diagnosis, treatment, and hidden prompts are refused."}</p> : messages.map((message, index) => <div key={index} className={`rounded-xl p-3 text-sm leading-6 ${message.author === "user" ? "ml-8 bg-teal-800 text-white" : "mr-4 bg-slate-100 text-slate-800"}`}><p>{message.text}</p>{message.author === "assistant" && <p className="mt-2 text-xs text-slate-500">{message.source === "local_faq" ? (hindi ? "स्रोत: ब्राउज़र में स्थानीय FAQ (लाइव AI नहीं)" : "Source: local browser FAQ (not live AI)") : message.source === "unavailable" ? (hindi ? "लाइव सेवा अनुपलब्ध" : "Live service unavailable") : message.source === "offline_faq" ? (hindi ? "स्रोत: ऑफ़लाइन FAQ" : "Source: offline FAQ") : (hindi ? "स्रोत: सर्वर-साइड संरचित शोध उत्तर" : "Source: server-side structured research response")}</p>}</div>)}</div>
    <div className="mt-4 flex gap-2"><label className="sr-only" htmlFor="chat-question">{hindi ? "संदर्भ प्रश्न पूछें" : "Ask a research-context question"}</label><input ref={inputRef} id="chat-question" value={input} onChange={event => setInput(event.target.value)} onKeyDown={event => { if (event.key === "Enter" && !event.nativeEvent.isComposing) { event.preventDefault(); void send(); } }} className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-200" placeholder={hindi ? "प्रोजेक्ट या शोध परिणाम के बारे में पूछें" : "Ask about the project or research results"} maxLength={600} /><button type="button" onClick={() => void send()} className="inline-flex size-11 items-center justify-center rounded-xl bg-teal-800 text-white transition hover:bg-teal-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 disabled:opacity-50" aria-label={hindi ? "प्रश्न भेजें" : "Send question"} disabled={!input.trim() || sending}><SendHorizontal className="size-4" /></button></div>
  </section>;
}
