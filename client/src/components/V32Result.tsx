import { Focus, ScanLine, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { InferenceAnalysisResponse } from "@/lib/inferenceApi";
import { useLanguage } from "@/contexts/LanguageContext";
import type { V32Finding } from "@shared/v32Finding";

const labels = {
  en: {
    glioma: "Glioma",
    meningioma: "Meningioma",
    pituitary: "Pituitary tumor",
    no_tumor: "No tumor detected",
    "possible_tumor (type unclear)": "Possible tumor — type unclear",
  },
  hi: {
    glioma: "ग्लायोमा",
    meningioma: "मेनिन्जियोमा",
    pituitary: "पिट्यूटरी ट्यूमर",
    no_tumor: "ट्यूमर का पता नहीं चला",
    "possible_tumor (type unclear)": "संभावित ट्यूमर — प्रकार अस्पष्ट",
  },
};

export function findingLabel(
  label: V32Finding["final_label"],
  language: "en" | "hi"
) {
  return labels[language][label];
}

type Props = {
  analysis: InferenceAnalysisResponse & { finding: V32Finding };
  previewUrl?: string;
};

export function V32Result({ analysis, previewUrl }: Props) {
  const { language } = useLanguage();
  const finding = analysis.finding;
  const [showOutline, setShowOutline] = useState(true);
  const hindi = language === "hi";
  const text = hindi
    ? {
        original: "मूल MRI स्लाइस",
        outline: "अनुमानित 2D रूपरेखा",
        classifier: "वर्गीकारक का निर्णय",
        noTumor: "ट्यूमर नहीं",
        confidence: "वर्गीकारक का कॉन्फिडेंस",
        confidenceNote: "यह स्कोर चार वर्गों में से चुने गए वर्ग का है।",
        review: "समीक्षा के कारण",
        uncertain: "रूपरेखा अनिश्चित है।",
        unavailable: "2D क्षेत्रफल का अनुमान उपलब्ध नहीं है।",
        pixels: "रूपरेखा के पिक्सेल",
        image: "पूरी छवि का प्रतिशत",
        brain: "अनुमानित मस्तिष्क क्षेत्र का प्रतिशत",
        attention: "वर्गीकारक का अटेंशन",
        attentionNote: "क्रॉप और पैड किए गए वर्गीकारक इनपुट पर अटेंशन।",
        disagreement:
          "वर्गीकारक ने ट्यूमर नहीं बताया, लेकिन सेगमेंटेशन को एक क्षेत्र मिला।",
        noOutline: "वर्गीकारक ने ट्यूमर बताया, लेकिन कोई रूपरेखा नहीं मिली।",
        lowConfidence: "वर्गीकारक का कॉन्फिडेंस कम है।",
      }
    : {
        original: "Original MRI slice",
        outline: "Predicted 2D outline",
        classifier: "Classifier decision",
        noTumor: "No tumor",
        confidence: "Classifier confidence",
        confidenceNote:
          "This score describes the classifier’s four-way decision.",
        review: "Review reasons",
        uncertain: "The predicted outline is uncertain.",
        unavailable: "2D area estimate unavailable.",
        pixels: "Outline area in pixels",
        image: "Percentage of the whole image",
        brain: "Percentage of the estimated brain region",
        attention: "Classifier attention",
        attentionNote:
          "Attention over the classifier’s cropped and padded input.",
        disagreement:
          "The classifier predicted no tumor, but segmentation found a region.",
        noOutline:
          "The classifier predicted a tumor, but segmentation found no outline.",
        lowConfidence: "The classifier confidence is low.",
      };
  const overlay =
    finding.overlay_png_base64 &&
    `data:image/png;base64,${finding.overlay_png_base64}`;
  const showingOverlay = showOutline && Boolean(overlay);
  const displayedSlice = showingOverlay ? overlay : previewUrl;

  function reviewReason(reason: string) {
    if (reason.startsWith("low classifier confidence"))
      return text.lowConfidence;
    if (reason.startsWith("classifier: no_tumor")) return text.disagreement;
    if (reason.includes("segmentation found no tumor region"))
      return text.noOutline;
    return reason;
  }

  return (
    <>
      <section
        className="result-review"
        aria-label={hindi ? "परिणाम समीक्षा" : "Result review"}
      >
        <figure className="research-viewer m-0">
          <div className="research-viewer-bar">
            <span className="inline-flex items-center gap-2">
              <Focus size={15} aria-hidden="true" />
              {showingOverlay ? text.outline : text.original}
            </span>
            {overlay && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="viewer-toggle"
                aria-pressed={showingOverlay}
                onClick={() => setShowOutline(value => !value)}
              >
                <ScanLine aria-hidden="true" />
                {text.outline}
              </Button>
            )}
          </div>
          <div className="research-viewer-image">
            {displayedSlice ? (
              <img
                src={displayedSlice}
                alt={showingOverlay ? text.outline : text.original}
              />
            ) : (
              <p className="p-6 text-sm text-slate-200">
                {hindi ? "छवि उपलब्ध नहीं है।" : "Image unavailable."}
              </p>
            )}
          </div>
          <figcaption className="research-viewer-bar">
            <span>{hindi ? "स्रोत छवि" : "Source image"}</span>
            <span>
              {finding.image.width} × {finding.image.height} px
            </span>
          </figcaption>
        </figure>
        <div className="research-panel research-panel-pad result-readout">
          <p className="research-eyebrow">{analysis.model_version}</p>
          <dl className="result-metrics">
            <div>
              <dt>{text.classifier}</dt>
              <dd>
                {finding.class === "no_tumor"
                  ? text.noTumor
                  : findingLabel(finding.class, language)}
              </dd>
            </div>
            <div>
              <dt>{text.confidence}</dt>
              <dd>
                <strong>{(finding.confidence * 100).toFixed(1)}%</strong>
                <span>{text.confidenceNote}</span>
              </dd>
              <div className="result-score-track" aria-hidden="true">
                <div style={{ width: `${finding.confidence * 100}%` }} />
              </div>
            </div>
            {finding.tumor_area_px !== null && (
              <>
                <div>
                  <dt>{text.pixels}</dt>
                  <dd>{finding.tumor_area_px}</dd>
                </div>
                <div>
                  <dt>{text.image}</dt>
                  <dd>{finding.tumor_pct_of_image?.toFixed(2)}%</dd>
                </div>
                <div>
                  <dt>{text.brain}</dt>
                  <dd>{finding.tumor_pct_of_brain?.toFixed(2)}%</dd>
                </div>
              </>
            )}
          </dl>
          {finding.tumor_area_px === null && (
            <p className="research-copy mt-3">{text.unavailable}</p>
          )}
          {finding.mask_uncertain && (
            <p className="mt-3 text-sm font-semibold text-amber-900">
              {text.uncertain}
            </p>
          )}
          {finding.needs_review && (
            <div className="result-review-note">
              <h2>
                <TriangleAlert size={16} aria-hidden="true" />
                {text.review}
              </h2>
              <ul className="list-disc pl-5">
                {finding.review_reasons.map(reason => (
                  <li key={reason}>{reviewReason(reason)}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {analysis.grad_cam_png_base64 && (
        <section className="research-panel research-panel-pad attention-panel">
          <div>
            <h2 className="research-section-heading">{text.attention}</h2>
            <p className="research-copy mt-2">{text.attentionNote}</p>
            <p className="research-copy mt-2">
              {hindi
                ? "यह वर्गीकारक अटेंशन है। अनुमानित 2D रूपरेखा अलग दिखाई गई है।"
                : "Classifier attention and the predicted 2D outline are shown separately."}
            </p>
          </div>
          <img
            className="attention-image"
            src={`data:image/png;base64,${analysis.grad_cam_png_base64}`}
            alt={text.attention}
          />
        </section>
      )}
    </>
  );
}
