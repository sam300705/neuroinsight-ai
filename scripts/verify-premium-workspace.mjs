import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { chromium, expect } from "@playwright/test";

const base = process.env.E2E_BASE_URL ?? "http://127.0.0.1:4174";
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
const screenshots = process.env.E2E_SCREENSHOT_DIR;
if (screenshots) await mkdir(screenshots, { recursive: true });

const scanId = "1302e92e-9b7e-43c7-825b-d767b65ea2ee";
const safety =
  "This system is not a medical diagnosis and must not replace a qualified radiologist.";
const report = "%PDF-1.7\n% Browser contract test fixture\n%%EOF";
const origin = new URL(base).origin;
const requestBase = new URL("/api/trpc/", base).pathname;
const routes = [
  "/",
  "/analyse",
  "/results",
  "/history",
  "/methodology",
  "/performance",
  "/evidence",
  "/limitations",
  "/responsible-use",
  "/verify",
  "/about",
  "/missing-route",
];
const browser = await chromium.launch({
  headless: true,
  ...(executablePath ? { executablePath } : {}),
});

async function screenshot(page, name) {
  if (!screenshots) return;
  await page.evaluate(async () => {
    await document.fonts.ready;
    if (document.activeElement instanceof HTMLElement)
      document.activeElement.blur();
  });
  await page.screenshot({
    path: resolve(screenshots, name + ".png"),
    animations: "disabled",
  });
}

async function audit(page, label) {
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  assert.deepEqual(
    result.violations.map(item => [
      item.id,
      item.nodes.map(node => node.target),
    ]),
    [],
    label
  );
}

try {
  const errors = [];
  for (const [width, height] of [
    [320, 740],
    [390, 844],
    [768, 1024],
    [1440, 1000],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: 1,
      reducedMotion: "reduce",
    });
    await context.route(`${origin}/api/trpc/**`, route =>
      route.fulfill({ json: [{ result: { data: { json: null } } }] })
    );
    for (const path of routes) {
      const page = await context.newPage();
      page.on("pageerror", error =>
        errors.push({ path, width, message: error.message })
      );
      await page.goto(new URL(path, base).href);
      await expect(page.locator("main h1")).toBeVisible();
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth
        ),
        true,
        `${path} overflows at ${width}px`
      );
      await page.keyboard.press("Tab");
      await expect(
        page.getByRole("link", { name: "Skip to main content" })
      ).toBeFocused();
      if (width === 390 || width === 1440) {
        await audit(page, `${path} at ${width}px`);
        if (["/", "/analyse", "/evidence"].includes(path)) {
          await screenshot(
            page,
            `${path === "/" ? "overview" : path.slice(1)}-${width === 390 ? "mobile" : "desktop"}`
          );
        }
      }
      await page.close();
    }
    await context.close();
  }
  assert.deepEqual(errors, []);
  console.log(
    "48 route/viewport renders, 24 axe scans, skip navigation and document overflow checks passed."
  );

  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    acceptDownloads: true,
  });
  const page = await context.newPage();
  const calls = {
    analysis: 0,
    chatLanguages: [],
    reports: 0,
    saves: 0,
    deletes: 0,
    registered: 0,
    login: 0,
    download: 0,
  };
  let session = false;
  let saved = false;
  let shouldRejectUpload = true;
  const fixture = {
    id: 7,
    scanId,
    mode: "classification",
    status: "complete",
    modelVersion: "neuroinsight-ai-v3.2",
    predictedClass: "glioma",
    confidenceScore: 0.91,
    manualReviewRecommended: true,
    createdAt: "2026-01-10T00:00:00.000Z",
    artifacts: [],
  };
  await context.route(`${origin}/api/trpc/**`, async route => {
    const url = new URL(route.request().url());
    const procedures = url.pathname.slice(requestBase.length).split(",");
    const inputs = JSON.parse(
      url.searchParams.get("input") ?? route.request().postData() ?? "{}"
    );
    const responses = procedures.map((procedure, index) => {
      const input = inputs[index]?.json;
      let payload;
      switch (procedure) {
        case "auth.me":
          payload = session ? { id: 1, name: "Browser fixture" } : null;
          break;
        case "scans.saveResult":
          assert.equal(input.scanId, scanId);
          assert.equal(input.measurement.finding.final_label, "glioma");
          calls.saves++;
          saved = true;
          payload = { id: fixture.id };
          break;
        case "scans.registerArtifact":
          assert.equal(input.scanId, scanId);
          assert.equal(input.artifactType, "report");
          assert.ok(
            Buffer.from(input.base64, "base64").toString().startsWith("%PDF-")
          );
          calls.registered++;
          fixture.artifacts = [
            { id: 8, artifactType: "report", contentType: "application/pdf" },
          ];
          payload = { id: 8 };
          break;
        case "scans.list":
          payload = {
            items:
              saved &&
              !input?.search &&
              (!input?.predictedClass || input.predictedClass === "glioma")
                ? [fixture]
                : [],
            nextCursor: null,
            omittedCorruptRecords: 0,
          };
          break;
        case "scans.getArtifactDownload":
          assert.equal(input.artifactId, 8);
          calls.download++;
          payload = { storageUrl: `${origin}/fixture-report.pdf` };
          break;
        case "scans.deleteOne":
        case "scans.deleteAll":
          calls.deletes++;
          saved = false;
          payload = { success: true };
          break;
        default:
          throw new Error(`Unexpected tRPC procedure: ${procedure}`);
      }
      return { result: { data: { json: payload } } };
    });
    await route.fulfill({ json: responses });
  });
  await context.route(
    "https://login.example.invalid/app-auth?*",
    async route => {
      const url = new URL(route.request().url());
      assert.equal(url.searchParams.get("appId"), "browser-fixture");
      assert.equal(
        url.searchParams.get("redirectUri"),
        `${origin}/api/oauth/callback`
      );
      assert.ok(url.searchParams.get("state"));
      session = true;
      calls.login++;
      await route.fulfill({
        status: 302,
        headers: { location: `${origin}/history` },
      });
    }
  );
  await context.route(`${origin}/fixture-report.pdf`, route =>
    route.fulfill({
      body: report,
      headers: {
        "content-type": "application/pdf",
        "content-disposition": "attachment; filename=fixture-report.pdf",
      },
    })
  );

  await page.goto(`${origin}/history`);
  await expect(
    page.getByRole("heading", { name: "Sign in to access private history" })
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Sign in to access private history" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Sign in to access private history" })
  ).toHaveCount(0);
  assert.equal(calls.login, 1);
  await page.goto(`${origin}/`);
  const assets = await page.evaluate(async () => {
    const image = document.querySelector(".overview-viewer-image img");
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 448;
    canvas.height = 336;
    const paint = canvas.getContext("2d");
    paint.drawImage(image, 0, 0, 448, 336);
    const png = canvas.toDataURL().split(",")[1];
    paint.strokeStyle = "#ffb855";
    paint.lineWidth = 2;
    paint.beginPath();
    paint.ellipse(264, 183, 24, 18, 0.18, 0, Math.PI * 2);
    paint.stroke();
    const outline = canvas.toDataURL().split(",")[1];
    const attention = paint.createRadialGradient(261, 185, 4, 261, 185, 49);
    attention.addColorStop(0, "rgba(241, 72, 26, 0.78)");
    attention.addColorStop(0.55, "rgba(235, 194, 35, 0.51)");
    attention.addColorStop(1, "rgba(24, 71, 162, 0.05)");
    paint.fillStyle = attention;
    paint.fillRect(0, 0, 448, 336);
    return { png, outline, attention: canvas.toDataURL().split(",")[1] };
  });
  await context.route(`${origin}/api/v1/analyze`, async route => {
    calls.analysis++;
    assert.equal(route.request().method(), "POST");
    assert.ok(route.request().headers()["x-request-id"]);
    assert.match(
      route.request().postDataBuffer().toString("latin1"),
      /name="mode"\r\n\r\nclassification/
    );
    if (shouldRejectUpload)
      return route.fulfill({
        status: 422,
        json: { detail: "Synthetic validation rejection." },
      });
    return route.fulfill({
      json: {
        request_id: "browser-fixture",
        scan_id: scanId,
        mode: "classification",
        status: "complete",
        model_version: "neuroinsight-ai-v3.2",
        processing_time_ms: 85,
        manual_review_recommended: true,
        predicted_class: "glioma",
        model_confidence_score: 0.91,
        calibrated: false,
        measurement: {
          kind: "relative_area",
          metadata_confirmed: false,
          limitation: "Synthetic review fixture.",
        },
        grad_cam_png_base64: assets.attention,
        analysis_receipt: "synthetic.fixture.receipt",
        warnings: ["Synthetic browser test fixture. No model ran."],
        limitations: [safety],
        finding: {
          schema_version: "neuroinsight-finding/v1",
          final_label: "glioma",
          tumor_detected: true,
          needs_review: true,
          review_reasons: ["Synthetic fixture review."],
          mask_uncertain: false,
          mask_notes: [],
          image: { width: 448, height: 336 },
          bbox: { x_min: 240, x_max: 288, y_min: 165, y_max: 201 },
          tumor_area_px: 1300,
          tumor_pct_of_image: 0.86,
          tumor_pct_of_brain: 2.1,
          class: "glioma",
          confidence: 0.91,
          mask_png_base64: assets.png,
          overlay_png_base64: assets.outline,
        },
      },
    });
  });
  await context.route(`${origin}/api/v1/report`, async route => {
    const input = route.request().postDataJSON();
    assert.equal(input.analysis_receipt, "synthetic.fixture.receipt");
    assert.equal(input.segmentation_png_base64, assets.png);
    calls.reports++;
    await route.fulfill({ body: report, contentType: "application/pdf" });
  });
  await context.route(`${origin}/api/v1/chat`, async route => {
    const input = route.request().postDataJSON();
    calls.chatLanguages.push(input.language);
    assert.equal(input.model_version, "neuroinsight-ai-v3.2");
    for (const key of [
      "file",
      "filename",
      "scan_id",
      "image",
      "analysis_receipt",
    ])
      assert.ok(!(key in input));
    await route.fulfill({
      json: {
        answer:
          input.language === "hi"
            ? "यह कृत्रिम शोध परीक्षण उत्तर है।"
            : "Synthetic research explanation.",
        source: "offline_faq",
        category: "grad_cam",
        medical_advice_refused: false,
        manual_review_reminder: true,
        disclaimer_required: true,
        safety_notice: safety,
      },
    });
  });

  await page.getByRole("link", { name: "Analyse a scan" }).click();
  const submit = page.getByRole("button", { name: "Validate and continue" });
  await expect(submit).toBeDisabled();
  await page.getByRole("checkbox").check();
  const upload = page.locator("#mri-file-input");
  await upload.setInputFiles({
    name: "corrupt.png",
    mimeType: "image/png",
    buffer: Buffer.from("invalid"),
  });
  await expect(
    page
      .getByText(
        "The selected image does not have a valid PNG or JPEG signature."
      )
      .first()
  ).toBeVisible();
  await expect(submit).toBeDisabled();
  await upload.setInputFiles({
    name: "synthetic-review.png",
    mimeType: "image/png",
    buffer: Buffer.from(assets.png, "base64"),
  });
  await expect(submit).toBeEnabled();
  await submit.click();
  await expect(page.getByRole("alert")).toContainText(
    "Synthetic validation rejection."
  );
  shouldRejectUpload = false;
  await submit.click();
  await page.waitForURL("**/results");
  await expect(
    page.getByRole("heading", { level: 1, name: "Glioma" })
  ).toBeVisible();
  await expect(
    page.getByRole("img", { name: "Predicted 2D outline" })
  ).toBeVisible();
  await page.getByRole("button", { name: "Predicted 2D outline" }).click();
  await expect(
    page.getByRole("img", { name: "Original MRI slice" })
  ).toBeVisible();
  await expect(
    page.getByRole("img", { name: "Classifier attention" })
  ).toBeVisible();
  await page.getByRole("button", { name: "Predicted 2D outline" }).click();
  await audit(page, "populated synthetic Results");
  await screenshot(page, "results-synthetic-desktop");

  await page.getByRole("button", { name: "Explain this result" }).click();
  await expect(
    page.getByText("Synthetic research explanation.", { exact: false })
  ).toBeVisible();
  await page.getByRole("button", { name: "Switch language to Hindi" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await page.locator("#chat-question").fill("Grad-CAM क्या है?");
  await page.locator("#chat-question").press("Enter");
  await expect(
    page.getByText("यह कृत्रिम शोध परीक्षण उत्तर है।", { exact: false })
  ).toBeVisible();
  await page
    .getByRole("button", { name: "भाषा को अंग्रेज़ी में बदलें" })
    .click();

  await page.getByRole("button", { name: "Save to protected history" }).click();
  await expect.poll(() => calls.registered).toBe(1);
  await page
    .getByRole("navigation", { name: "Navigation" })
    .getByRole("link", { name: "Scan history" })
    .click();
  await expect(page.getByRole("table")).toBeVisible();
  await audit(page, "authenticated synthetic History");
  const historySearch = page.getByRole("textbox", { name: /search/i });
  await historySearch.fill("no matching record");
  await expect(page.getByRole("table")).toHaveCount(0);
  await historySearch.clear();
  await expect(page.getByRole("table")).toBeVisible();
  await page.getByRole("combobox").selectOption("pituitary");
  await expect(page.getByRole("table")).toHaveCount(0);
  await page.getByRole("combobox").selectOption("all");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: /download report/i }).click(),
  ]);
  assert.equal(download.suggestedFilename(), "fixture-report.pdf");
  await page.getByRole("button", { name: /delete all|clear history/i }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: /delete|confirm/i })
  ).toBeDisabled();
  await dialog.getByRole("textbox").fill("DELETE_ALL_RESEARCH_HISTORY");
  await dialog.getByRole("button", { name: /delete|confirm/i }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("table")).toHaveCount(0);

  const mainNavigation = page.getByRole("navigation", {
    name: "Navigation",
    exact: true,
  });
  await expect(mainNavigation.getByRole("link")).toHaveCount(5);
  await expect(
    mainNavigation.getByRole("link", { name: "Methodology" })
  ).toHaveCount(0);
  await expect(
    mainNavigation.getByRole("link", { name: "Model performance" })
  ).toHaveCount(0);
  await mainNavigation
    .getByRole("link", { name: "Project information" })
    .click();
  await expect(page).toHaveURL(/\/about$/);
  const referenceLinks = page.getByRole("navigation", {
    name: "Research and safeguards",
  });
  await expect(referenceLinks.getByRole("link")).toHaveCount(6);
  await referenceLinks.getByRole("link", { name: "Model performance" }).click();
  await expect(page).toHaveURL(/\/performance$/);
  await mainNavigation
    .getByRole("link", { name: "Project information" })
    .click();
  await referenceLinks.getByRole("link", { name: "Evidence ledger" }).click();
  await expect(page).toHaveURL(/\/evidence$/);
  await page.getByRole("button", { name: /^Conditional/ }).click();
  await expect(
    page.getByRole("button", { name: /^Conditional/ })
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByText("Declared relationships", { exact: true }).click();
  for (const name of ["Export ledger JSON", "Export evidence graph"]) {
    const [exported] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name }).click(),
    ]);
    assert.match(exported.suggestedFilename(), /\.json$/);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  const menu = page.getByRole("button", { name: "Toggle navigation" });
  await menu.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await audit(page, "open mobile navigation");
  const mobileNavigation = page.getByRole("dialog").getByRole("navigation");
  await expect(mobileNavigation.getByRole("link")).toHaveCount(5);
  await expect(
    mobileNavigation.getByRole("link", { name: "Methodology" })
  ).toHaveCount(0);
  await mobileNavigation
    .getByRole("link", { name: "Project information" })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(/\/about$/);
  await referenceLinks.getByRole("link", { name: "Methodology" }).click();
  await expect(page).toHaveURL(/\/methodology$/);
  assert.deepEqual(calls, {
    analysis: 2,
    chatLanguages: ["en", "hi"],
    reports: 1,
    saves: 1,
    deletes: 1,
    registered: 1,
    login: 1,
    download: 1,
  });
  console.log(
    "Synthetic OAuth, upload rejection/retry, Results, explainability, English/Hindi chat, PDF request and download, History search/filter/deletion, evidence exports, and mobile navigation passed."
  );
  await context.close();
} finally {
  await browser.close();
}
