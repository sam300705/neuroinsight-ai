# Hindi review sheet (blueprint 5 / E12)

Purpose: a fluent Hindi reviewer checks every Hindi string that appears in the PDF report and the chatbot, next to the English original. Until this is approved, the Hindi report keeps its "Draft" label and the chatbot's Hindi answers stay marked as unreviewed.

How to review: fill the last two columns. Mark **Approved** if the Hindi is correct and natural. Otherwise write the correction in **Reviewer correction**. Do not change class names (glioma, meningioma, pituitary, no_tumor) or technical terms such as "Grad-CAM", "DICE" or "mm" unless the reviewer has a standard term to use.

## Review status

Human review is pending. Synthetic English and Hindi reports were used for layout checks. Compare the combined finding with the separate class scores, verify that a negative prediction cannot be read as medical clearance and check that the second page retains the Draft label. Record any mistranslation and recheck the rendered output after changes.

Reviewer name: ______  Date: ______  Revision: ______  Decision: ______

## A. PDF report labels (reporting.py)

| Key | English | Hindi (draft) | Approved | Reviewer correction |
|---|---|---|---|---|
| `title` | NeuroInsight AI Research Report | NeuroInsight AI शोध रिपोर्ट (मसौदा / Draft) |  |  |
| `academic` | Academic and research use only. This system is not a medical diagnosis and must not replace a qualified radiologist. | केवल शैक्षणिक और शोध उपयोग के लिए। यह प्रणाली चिकित्सीय निदान नहीं है और योग्य रेडियोलॉजिस्ट का स्थान नहीं ले सकती। |  |  |
| `generated` | Timestamp (UTC) | समय (UTC) |  |  |
| `scan_id` | Scan UUID | स्कैन UUID |  |  |
| `mode` | Analysis mode | विश्लेषण मोड |  |  |
| `status` | Status | स्थिति |  |  |
| `predicted_class` | Predicted class | अनुमानित वर्ग |  |  |
| `model_score` | Classifier confidence | क्लासिफ़ायर मॉडल स्कोर |  |  |
| `model_score_plain` | Model confidence score | मॉडल स्कोर |  |  |
| `calibration` | Calibration status | कैलिब्रेशन स्थिति |  |  |
| `calibrated` | Calibrated | कैलिब्रेटेड |  |  |
| `not_calibrated` | Not calibrated / unavailable | कैलिब्रेटेड नहीं / उपलब्ध नहीं |  |  |
| `uncertainty` | Uncertainty status | अनिश्चितता की स्थिति |  |  |
| `manual_review` | Manual review | मैन्युअल समीक्षा |  |  |
| `recommended` | Recommended | सुझाई गई |  |  |
| `not_flagged` | Not flagged | चिह्नित नहीं |  |  |
| `model_version` | Model version | मॉडल संस्करण |  |  |
| `manifest_id` | Model build ID (derived from pinned source digest) | मॉडल बिल्ड ID (व्युत्पन्न) |  |  |
| `preprocessing_version` | Preprocessing build (derived from pinned source digest) | प्रीप्रोसेसिंग बिल्ड (व्युत्पन्न) |  |  |
| `class_scores` | Four-class scores (calibrated) | चारों वर्गों के कैलिब्रेट किए गए स्कोर |  |  |
| `processing` | Processing time | प्रोसेसिंग समय |  |  |
| `combined` | Combined finding | संयुक्त निष्कर्ष |  |  |
| `outline_uncertain` | 2D outline uncertain | 2D रूपरेखा अनिश्चित |  |  |
| `review_reasons` | Review reasons | समीक्षा के कारण |  |  |
| `outline_pixels` | Outline area in pixels | रूपरेखा क्षेत्र (पिक्सल) |  |  |
| `outline_image_pct` | Outline percentage of whole image | रूपरेखा का प्रतिशत (पूरी इमेज) |  |  |
| `outline_brain_pct` | Outline percentage of estimated brain region | रूपरेखा का प्रतिशत (अनुमानित मस्तिष्क क्षेत्र) |  |  |
| `summary` | Analysis summary | विश्लेषण सारांश |  |  |
| `measurement` | Measurement | माप |  |  |
| `measurement_kind` | Kind | प्रकार |  |  |
| `measurement_value` | Value | मान |  |  |
| `pixel_count` | Pixel count | पिक्सल की संख्या |  |  |
| `voxel_count` | Voxel count | वॉक्सल की संख्या |  |  |
| `occupancy` | Occupancy | क्षेत्र का प्रतिशत |  |  |
| `metadata_confirmed` | Metadata confirmed | मेटाडेटा की पुष्टि |  |  |
| `limitation` | Limitation | सीमा |  |  |
| `warnings` | Warnings and technical limitations | चेतावनियाँ और तकनीकी सीमाएँ |  |  |
| `warnings_note` |  | (सिस्टम की चेतावनियाँ अंग्रेज़ी में दी गई हैं) |  |  |
| `gradcam` | Grad-CAM = qualitative classifier visualization | Grad-CAM = क्लासिफ़ायर का गुणात्मक दृश्य |  |  |
| `legend_overlay` | White region = model-predicted segmentation region in this slice (2D binary mask on black; not a physical size). | काली पृष्ठभूमि पर सफ़ेद हिस्सा इस स्लाइस के लिए मॉडल का अनुमान है। यह 2D बाइनरी मास्क है। इससे वास्तविक आकार नहीं मापा जा सकता। |  |  |
| `gradcam_text` | Grad-CAM shows regions that influenced the classifier. It is a coarse classifier-attribution map, not an exact tumor boundary and not proof of medically correct reasoning. | Grad-CAM दिखाता है कि क्लासिफ़ायर के निर्णय में कौन से क्षेत्र प्रभावी थे। यह एक मोटा क्लासिफ़ायर-विशेषता मानचित्र है, सटीक ट्यूमर सीमा नहीं और न ही चिकित्सकीय रूप से सही तर्क का प्रमाण। |  |  |
| `outline` | Predicted 2D binary outline | अनुमानित 2D बाइनरी रूपरेखा |  |  |
| `outline_text` | Experimental 2D outline in source-image coordinates. No physical measurement or volume. | प्रायोगिक 2D रूपरेखा, स्रोत इमेज के निर्देशांकों में। कोई भौतिक माप या आयतन नहीं। |  |  |
| `unavailable` | Unavailable | उपलब्ध नहीं |  |  |
| `yes` | Yes | हाँ |  |  |
| `no` | No | नहीं |  |  |
| `unknown_value` | Unavailable | उपलब्ध नहीं |  |  |
| `none` | None | कोई नहीं |  |  |
| `glioma_scope` | Segmentation is limited to compatible glioma-focused volumetric inputs. It is not validated for meningioma, pituitary tumors, or standalone 2D images. | सेगमेंटेशन केवल अनुकूल ग्लायोमा-केंद्रित वॉल्यूमेट्रिक इनपुट तक सीमित है। मेनिंजियोमा, पिट्यूटरी ट्यूमर या स्वतंत्र 2D इमेज के लिए यह मान्य नहीं है। |  |  |
| `grad_cam_scope` | Grad-CAM | Grad-CAM |  |  |
| `class_names.glioma` | Glioma | ग्लायोमा |  |  |
| `class_names.meningioma` | Meningioma | मेनिंजियोमा |  |  |
| `class_names.pituitary` | Pituitary | पिट्यूटरी |  |  |
| `class_names.no_tumor` | No tumor detected | ट्यूमर नहीं |  |  |
| `class_names.possible_tumor (type unclear)` | Possible tumor - type unclear | संभावित ट्यूमर - प्रकार अस्पष्ट |  |  |
| `combined.no_tumor` | No tumor detected | मॉडल को इस स्लाइस में ट्यूमर नहीं दिखा। इससे ट्यूमर की संभावना खारिज नहीं होती। |  |  |
| `footer` | Draft · Research only · page number | मसौदा / Draft · केवल शोध के लिए · पृष्ठ संख्या |  |  |

## B. Chatbot knowledge base (knowledge_base.py)

Each section is an answer the chatbot can give. Hindi keywords decide which section is matched, so a wording change may also change matching. Check the keyword column too.

| Section | English | Hindi (draft) | Hindi keywords | Approved | Reviewer correction |
|---|---|---|---|---|---|
| `scope.research_only` | This is an experimental, non-clinical research prototype for 2D MRI analysis. It is not a medical diagnosis and does not replace a qualified radiologist. | यह 2D MRI विश्लेषण के लिए एक प्रायोगिक, गैर-नैदानिक शोध प्रोटोटाइप है। यह चिकित्सीय निदान नहीं है और योग्य रेडियोलॉजिस्ट का स्थान नहीं लेता। | क्या है, उद्देश्य |  |  |
| `scope.no_treatment_advice` | This assistant does not advise on treatment, medication, surgery, prognosis or follow-up. Discuss medical questions with a qualified clinician. | यह सहायक उपचार, दवा, सर्जरी, पूर्वानुमान या फ़ॉलो-अप पर सलाह नहीं देता। चिकित्सा से जुड़े प्रश्न योग्य चिकित्सक से पूछें। | अगला कदम |  |  |
| `score.classifier_confidence` | Classifier confidence is the model's temperature-scaled score for its own four-class decision (glioma, meningioma, pituitary, no tumor). It is not the probability of disease and not clinical certainty. | वर्गीकारक का कॉन्फिडेंस मॉडल का तापमान-समायोजित स्कोर है, जो उसके चार-वर्ग निर्णय (ग्लायोमा, मेनिन्जियोमा, पिट्यूटरी, कोई ट्यूमर नहीं) का है। यह बीमारी की संभावना या चिकित्सीय निश्चितता नहीं है। | कॉन्फिडेंस, स्कोर, संभावना |  |  |
| `review.low_confidence_or_conflict` | A low-confidence result (below 0.90) or a conflict between the classifier and the outline is flagged for qualified expert review. A flag recommends review; it is not a diagnosis. | कम कॉन्फिडेंस (0.90 से कम) या वर्गीकारक और रूपरेखा के बीच असंगति वाले परिणाम को विशेषज्ञ समीक्षा के लिए चिह्नित किया जाता है। यह चिह्न समीक्षा की सलाह है, निदान नहीं। | समीक्षा, अनिश्चित, चेतावनी |  |  |
| `finding.possible_tumor_type_unclear` | 'possible tumor (type unclear)' means the classifier predicted no tumor but segmentation found a region. The tumor type is not determined, and the result needs expert review. | 'संभावित ट्यूमर (प्रकार अस्पष्ट)' का अर्थ है कि वर्गीकारक ने ट्यूमर नहीं बताया, पर सेगमेंटेशन को एक क्षेत्र मिला। ट्यूमर का प्रकार तय नहीं है और परिणाम को विशेषज्ञ समीक्षा चाहिए। | संभावित ट्यूमर, संयुक्त निष्कर्ष |  |  |
| `gradcam.qualitative_only` | Grad-CAM shows regions that influenced the classifier. It is a coarse classifier-attribution map, not an exact tumor boundary and not proof of medically correct reasoning. | Grad-CAM वे क्षेत्र दिखाता है जिन्होंने वर्गीकारक के निर्णय को प्रभावित किया। यह एक मोटा वर्गीकारक-एट्रिब्यूशन मानचित्र है, सटीक ट्यूमर सीमा नहीं, और न ही चिकित्सीय रूप से सही तर्क का प्रमाण। | हीटमैप, ओवरले |  |  |
| `outline.relative_2d_area` | The predicted 2D outline is reported in pixels, and as percentages of the whole image and of the estimated brain region. Physical size and volume are not reported for this 2D image. | अनुमानित 2D रूपरेखा पिक्सेल में, और पूरी इमेज तथा अनुमानित मस्तिष्क क्षेत्र के प्रतिशत के रूप में दी जाती है। इस 2D इमेज के लिए भौतिक आकार या आयतन नहीं दिया जाता। | रूपरेखा, क्षेत्रफल, आकार, आयतन, प्रतिशत |  |  |
| `outline.uncertain` | When the outline is marked uncertain, its boundary may be incomplete or extend beyond the tumor. Treat it only as a qualitative indication. | जब रूपरेखा को अनिश्चित चिह्नित किया गया हो, तो उसकी सीमा अधूरी या ट्यूमर से बाहर तक हो सकती है। इसे केवल गुणात्मक संकेत मानें। | अनिश्चित रूपरेखा, सीमा |  |  |
| `limits.brain_region_heuristic` | The estimated brain region used for percentages is a heuristic 2D mask. It has not been validated as a brain segmentation, so percentages of brain area are approximate. | प्रतिशत के लिए इस्तेमाल किया गया अनुमानित मस्तिष्क क्षेत्र एक ह्यूरिस्टिक 2D मास्क है। इसे मस्तिष्क सेगमेंटेशन के रूप में प्रमाणित नहीं किया गया है, इसलिए मस्तिष्क-क्षेत्र के प्रतिशत अनुमानित हैं। | मस्तिष्क क्षेत्र, मस्तिष्क का प्रतिशत |  |  |
| `limits.upload_checks` | Upload checks are structural and heuristic. Passing them does not confirm that an image is a valid clinical MRI. | अपलोड जाँचें संरचनात्मक और हिस्टिक हैं। इन्हें पास करने का अर्थ यह नहीं कि इमेज वैध क्लिनिकल MRI है। | अपलोड, फ़ाइल |  |  |
| `report.limitations` | Reports repeat the model version, review status and limitations shown on the result. A report does not add new findings. | रिपोर्ट परिणाम पर दिखाए गए मॉडल संस्करण, समीक्षा स्थिति और सीमाओं को दोहराती है। रिपोर्ट कोई नया निष्कर्ष नहीं जोड़ती। | रिपोर्ट, सीमाएँ, सीमाएं |  |  |
