import { Minus, Plus, RotateCcw, SlidersHorizontal } from "lucide-react";
import { useRef, useState, type PointerEvent } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

type View = "original" | "outline" | "side" | "swipe" | "attention";
type Props = {
  original?: string;
  outline?: string | null;
  attention?: string | null;
  dimensions: { width: number; height: number };
  labels: {
    original: string;
    outline: string;
    attention: string;
    slice: string;
    unavailableValue: string;
  };
};

const limit = (value: number, max: number) =>
  Math.max(-max, Math.min(max, value));

export function SliceViewer({
  original,
  outline,
  attention,
  dimensions,
  labels,
}: Props) {
  const { language } = useLanguage();
  const hi = language === "hi";
  const [view, setView] = useState<View>(
    outline ? "outline" : original ? "original" : "attention"
  );
  const [opacity, setOpacity] = useState(100);
  const [split, setSplit] = useState(50);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [panning, setPanning] = useState(false);
  const anchor = useRef<{
    x: number;
    y: number;
    pointer: number;
    startX: number;
    startY: number;
  } | null>(null);
  const canCompare = Boolean(original && outline);
  const modes = [
    { id: "original", name: labels.original, available: Boolean(original) },
    { id: "outline", name: labels.outline, available: Boolean(outline) },
    { id: "attention", name: labels.attention, available: Boolean(attention) },
    {
      id: "side",
      name: hi ? "साथ-साथ" : "Side by side",
      available: canCompare,
    },
    {
      id: "swipe",
      name: hi ? "स्वाइप तुलना" : "Swipe compare",
      available: canCompare,
    },
  ] as const;
  const current =
    modes.find(mode => mode.id === view && mode.available) ??
    modes.find(mode => mode.available);
  const selected = current?.id;

  function resetPosition() {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }

  function updatePan(x: number, y: number) {
    const bound = ((zoom - 1) / 2) * 100;
    setPan({ x: limit(x, bound), y: limit(y, bound) });
  }

  function releasePointer(event: PointerEvent<HTMLElement>) {
    if (anchor.current?.pointer !== event.pointerId) return;
    anchor.current = null;
    setPanning(false);
  }

  function controls() {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="viewer-control"
            aria-label={hi ? "ज़ूम घटाएँ" : "Zoom out"}
            disabled={zoom <= 1}
            onClick={() => {
              setZoom(value => Math.max(1, value - 0.25));
              setPan({ x: 0, y: 0 });
            }}
          >
            <Minus className="size-4" aria-hidden="true" />
          </button>
          <span className="workspace-metric min-w-12 text-center text-xs">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            className="viewer-control"
            aria-label={hi ? "ज़ूम बढ़ाएँ" : "Zoom in"}
            disabled={zoom >= 3}
            onClick={() => setZoom(value => Math.min(3, value + 0.25))}
          >
            <Plus className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            className="viewer-control"
            aria-label={hi ? "दृश्य रीसेट करें" : "Reset view"}
            onClick={resetPosition}
          >
            <RotateCcw className="size-4" aria-hidden="true" />
          </button>
        </div>
        {canCompare &&
          (selected === "outline" ||
            selected === "swipe" ||
            selected === "side") && (
            <label className="grid flex-1 gap-1 text-xs">
              <span>
                {hi ? "रूपरेखा की अपारदर्शिता" : "Outline opacity"}{" "}
                <span className="workspace-metric">{opacity}%</span>
              </span>
              <input
                type="range"
                aria-label={hi ? "रूपरेखा की अपारदर्शिता" : "Outline opacity"}
                min="0"
                max="100"
                value={opacity}
                onChange={event =>
                  setOpacity(event.currentTarget.valueAsNumber)
                }
                className="h-6 w-full min-w-24"
              />
            </label>
          )}
        {selected === "swipe" && (
          <label className="grid flex-1 gap-1 text-xs">
            <span>
              {hi ? "तुलना विभाजक" : "Compare divider"}{" "}
              <span className="workspace-metric">{split}%</span>
            </span>
            <input
              type="range"
              aria-label={hi ? "तुलना विभाजक" : "Compare divider"}
              min="0"
              max="100"
              value={split}
              onChange={event => setSplit(event.currentTarget.valueAsNumber)}
              className="h-6 w-full min-w-24"
            />
          </label>
        )}
      </div>
    );
  }

  function imagePair(showOutline: boolean, wipe: boolean, showSingle: boolean) {
    return (
      <div
        className="grid h-full min-w-0 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] overflow-hidden"
        style={{ transform: `translate(${pan.x}%, ${pan.y}%) scale(${zoom})` }}
      >
        {original && (
          <img
            draggable={false}
            src={original}
            alt={labels.original}
            aria-hidden={showOutline && !wipe && showSingle}
            className="col-start-1 row-start-1"
          />
        )}
        {outline && (showOutline || showSingle) && (
          <img
            draggable={false}
            src={outline}
            alt={labels.outline}
            aria-hidden={!showOutline}
            className="workspace-outline col-start-1 row-start-1"
            style={{
              opacity: !showOutline ? 0 : original ? opacity / 100 : 1,
              ...(wipe ? { clipPath: `inset(0 ${100 - split}% 0 0)` } : {}),
            }}
          />
        )}
      </div>
    );
  }

  const controlTitle = hi ? "दृश्य नियंत्रण" : "Viewer controls";
  return (
    <section className="workspace-viewer min-w-0" aria-label={labels.slice}>
      <div className="border-b border-white/15 px-4 py-3">
        <h2 className="text-sm font-semibold">{labels.slice}</h2>
        <div
          className="mt-2 flex flex-wrap gap-1"
          role="group"
          aria-label={hi ? "छवि दृश्य" : "Image views"}
        >
          {modes
            .filter(mode => mode.available)
            .map(mode => (
              <button
                key={mode.id}
                type="button"
                className="viewer-control px-2 text-xs"
                aria-pressed={selected === mode.id}
                onClick={() => {
                  setView(
                    mode.id === "outline" && selected === "outline" && original
                      ? "original"
                      : mode.id
                  );
                  resetPosition();
                }}
              >
                {mode.name}
              </button>
            ))}
        </div>
      </div>
      {selected ? (
        <>
          <figure>
            <div
              role={zoom > 1 ? "group" : undefined}
              aria-label={
                zoom > 1
                  ? hi
                    ? "दृश्य खिसकाने के लिए तीर कुंजियाँ दबाएँ"
                    : "Use arrow keys to pan the view"
                  : undefined
              }
              tabIndex={zoom > 1 ? 0 : undefined}
              className="workspace-image-stage"
              data-pannable={zoom > 1}
              data-panning={panning}
              onKeyDown={event => {
                if (zoom <= 1) return;
                const delta = {
                  ArrowLeft: [-5, 0],
                  ArrowRight: [5, 0],
                  ArrowUp: [0, -5],
                  ArrowDown: [0, 5],
                }[event.key];
                if (!delta) return;
                event.preventDefault();
                updatePan(pan.x + delta[0]!, pan.y + delta[1]!);
              }}
              onPointerDown={event => {
                if (zoom <= 1 || !event.isPrimary || event.button !== 0) return;
                const { currentTarget, pointerId, clientX, clientY } = event;
                currentTarget.setPointerCapture(pointerId);
                anchor.current = {
                  x: pan.x,
                  y: pan.y,
                  pointer: pointerId,
                  startX: clientX,
                  startY: clientY,
                };
                setPanning(true);
              }}
              onPointerMove={event => {
                const start = anchor.current;
                if (!start || start.pointer !== event.pointerId) return;
                const { width, height } =
                  event.currentTarget.getBoundingClientRect();
                updatePan(
                  start.x + ((event.clientX - start.startX) / width) * 100,
                  start.y + ((event.clientY - start.startY) / height) * 100
                );
              }}
              onPointerUp={releasePointer}
              onPointerCancel={releasePointer}
              onLostPointerCapture={releasePointer}
            >
              {selected === "attention" ? (
                <img
                  draggable={false}
                  src={attention ?? undefined}
                  alt={
                    hi ? "वर्गीकारक अटेंशन दृश्य" : "Classifier attention view"
                  }
                  style={{
                    transform: `translate(${pan.x}%, ${pan.y}%) scale(${zoom})`,
                  }}
                />
              ) : selected === "side" ? (
                <div className="grid h-full grid-cols-2 divide-x divide-white/25">
                  <div className="min-w-0 overflow-hidden">
                    {imagePair(false, false, false)}
                  </div>
                  <div className="min-w-0 overflow-hidden">
                    {imagePair(true, false, true)}
                  </div>
                </div>
              ) : (
                imagePair(selected !== "original", selected === "swipe", true)
              )}
            </div>
            <figcaption className="flex flex-wrap justify-between gap-2 border-y border-white/15 px-4 py-3 text-xs text-[var(--viewer-muted)]">
              <span aria-live="polite">{current?.name}</span>
              {selected === "attention" ? (
                <span className="flex flex-wrap items-center gap-2">
                  {hi ? "कम अटेंशन" : "Lower attention"}
                  <span
                    aria-hidden="true"
                    className="h-2 w-20 rounded-full bg-[linear-gradient(90deg,#001077,#007dff,#00d579,#f6e028,#cf2626)]"
                  />
                  {hi ? "अधिक अटेंशन" : "Higher attention"}
                </span>
              ) : (
                <span className="workspace-metric">
                  {dimensions.width} × {dimensions.height} px
                </span>
              )}
            </figcaption>
          </figure>
          <p className="px-4 pt-3 text-xs text-[var(--viewer-muted)]">
            {hi
              ? "आउटलाइन और अटेंशन दृश्य अस्थायी हैं।"
              : "Outline and attention views are temporary."}
          </p>
          <div className="hidden px-4 py-2 sm:block">{controls()}</div>
          <div className="px-4 py-2 sm:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <button
                  type="button"
                  className="viewer-control flex items-center gap-2 px-2"
                >
                  <SlidersHorizontal className="size-4" aria-hidden="true" />
                  {controlTitle}
                </button>
              </SheetTrigger>
              <SheetContent side="bottom" className="pb-6">
                <SheetHeader>
                  <SheetTitle>{controlTitle}</SheetTitle>
                  <SheetDescription>
                    {hi
                      ? "ज़ूम और तुलना समायोजित करें।"
                      : "Adjust zoom and comparison."}
                  </SheetDescription>
                </SheetHeader>
                <div className="px-4">{controls()}</div>
              </SheetContent>
            </Sheet>
          </div>
        </>
      ) : (
        <p className="p-5 text-sm text-[var(--viewer-muted)]">
          {labels.unavailableValue}
        </p>
      )}
    </section>
  );
}
