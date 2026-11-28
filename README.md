# NeuroInsight AI

**An academic workspace for explainable analysis of a single 2D brain MRI slice.**

[Open the live demo](https://neuroinsight.us.ci/) · [Analyse a scan](https://neuroinsight.us.ci/analyse) · [View the Figma design](https://www.figma.com/design/PiGIGYZgxrBv4lGDMhf2by?node-id=1-53) · [Read the model handoff](docs/V32_HANDOFF.md)

> **Research use only.** NeuroInsight AI is an academic prototype. Its outputs are not a medical diagnosis and must not replace a qualified radiologist.

[![NeuroInsight AI overview with a synthetic MRI illustration](docs/images/neuroinsight-overview.webp)](https://neuroinsight.us.ci/)

## From scan to result

1. Open **Analyse scan**, confirm the data-use notice, and choose one authorised, non-sensitive **PNG or JPEG**. The upload checks accept up to **50 MB** and **4 megapixels**.
2. Select **Validate and continue**. Your browser sends the file directly to the Azure inference API.
3. Review the combined finding, classifier confidence, predicted outline and area when available, Grad-CAM, and any reasons for manual review.

Use an authorised research image outside locked evaluation splits. DICOM and NIfTI inputs are outside this demo's supported scope. The dashboard keeps the current image and analysis result in browser memory for the session.

![NeuroInsight AI results for a synthetic scan, showing the predicted outline, classifier confidence, relative area and review flags](docs/images/neuroinsight-results.webp)

*The screenshot uses a synthetic test image and a real v3.2 response. The finding and confidence describe this example alone.*

| Result | How to read it |
| --- | --- |
| **Combined finding** | The classifier considers glioma, meningioma, pituitary tumour, and no tumour. The combined result also considers the outline model and can flag an unclear finding. |
| **Classifier confidence** | The classifier's score for its selected class. It does not estimate clinical risk. |
| **Predicted outline and 2D area** | Switch between the original image and the outline. Area is expressed in source-image pixels and as percentages of the whole image and estimated brain region when available. |
| **Grad-CAM and review flags** | Grad-CAM shows regions that influenced classification. Review flags explain cases such as low confidence or disagreement between the models. |

## Deployment at a glance

| Capability | Status |
| --- | --- |
| **Public website and 2D analysis** | Live at [neuroinsight.us.ci](https://neuroinsight.us.ci/). A synthetic upload through the public site returned an outline and Grad-CAM. |
| **Signed PDF generation** | Verified against the Azure API. Saving a report from the public website still requires an account backend. |
| **Sign-in, saved history and report storage** | Pending deployment of the dashboard's account API and configuration of authentication, database, and object storage. |
| **Full-volume segmentation and 3D outputs** | Unavailable. The 2D outline does not provide physical area, tumour volume, or 3D geometry. |

## How the system fits together

```mermaid
flowchart TB
    Vercel["Vercel · React dashboard"]
    Browser["Researcher's browser"]
    API["Azure VM · FastAPI"]
    Worker["Private v3.2 inference worker"]
    Vercel -->|"Serves the interface"| Browser
    Browser -->|"Sends an authorised 2D image"| API
    API -->|"Returns finding and visual outputs"| Browser
    API <-->|"Private Unix socket"| Worker
```

The frontend uses **React, TypeScript, Vite, and Tailwind CSS**. FastAPI validates uploads, coordinates inference, and issues signed research reports. The worker loads the TensorFlow/Keras classifier and PyTorch outline ensemble. Model weights and handoff fixtures are provisioned privately on Azure. [Architecture](docs/ARCHITECTURE.md) · [Azure provisioning](docs/V32_HANDOFF.md)

The repository also implements protected account history through **Express, tRPC, and Drizzle**. When configured, it stores source-image-free result metadata and owner-scoped artifact references. v3.2 outlines and classifier attention remain transient. [Artifact lifecycle](docs/ARTIFACT_LIFECYCLE_RECOVERY.md) · [Database migrations](docs/MIGRATIONS.md)

## Run locally

Use Node.js 22 and pnpm 10.4.1. To run the dashboard against a locally provisioned API:

```bash
pnpm install --frozen-lockfile
VITE_INFERENCE_API_BASE_URL=http://127.0.0.1:8000 pnpm dev
```

Open [localhost:3000](http://localhost:3000). Follow the [v3.2 handoff guide](docs/V32_HANDOFF.md) to start FastAPI and the model worker. Set the inference URL at dashboard build time and in the running Node environment for a hosted deployment. [Environment variables](docs/ENVIRONMENT.md)

## Verification and research evidence

```bash
pnpm check
pnpm test
pnpm build
pnpm check:bundle
pnpm release:verify
```

- The redesign was checked at six viewport widths, with keyboard navigation, reduced motion, and automated accessibility checks.
- Public-domain verification covered upload, v3.2 results, switching between the original and outline, and a signed PDF returned by the Azure API.
- The historical EXP-005 model card documents the BDNeuro-MRI v7 evaluation. The v3.2 handoff used a different dataset, so those figures cannot compare the two models directly.

[CI workflow](.github/workflows/verify.yml) · [Test report](docs/TEST_REPORT.md) · [EXP-005 model card](ml/classification/MODEL_CARD.md) · [Research limitations](docs/CAPABILITY_MANIFEST.md)

## Maintain and contribute

- [Deployment and operations](docs/OPERATIONS_RUNBOOK.md) and [owner release checks](MANUAL_GATES.md)
- [Artifact recovery](docs/ARTIFACT_LIFECYCLE_RECOVERY.md) and [migration prerequisites](docs/MIGRATIONS.md)
- [Research explanation assistant](docs/RESEARCH_ASSISTANT_TECHNICAL_NOTE.md) and [acceptable use](docs/ACCEPTABLE_USE.md)
- [Contributing](CONTRIBUTING.md), [security reporting](SECURITY.md), and [license](LICENSE)

Keep raw scans, credentials, signed URLs, and personal data out of GitHub issues, pull requests, and logs.
