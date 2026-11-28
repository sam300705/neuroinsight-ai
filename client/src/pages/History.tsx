import { findingLabel } from "@/components/V32Result";
import {
  Download,
  FileWarning,
  History as HistoryIcon,
  LoaderCircle,
  LogIn,
  Search,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { loginConfigured, startLogin } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { copyFor } from "@/contexts/pageCopy";
import { useLanguage } from "@/contexts/LanguageContext";

const CLEAR_PHRASE = "DELETE_ALL_RESEARCH_HISTORY";

function displayClass(value: string | null, noClass: string) {
  return value ? value.replace("_", " ") : noClass;
}

export default function History() {
  const { language } = useLanguage();
  const text = copyFor(language).history;
  const { isAuthenticated, loading } = useAuth();
  const [query, setQuery] = useState("");
  const [classFilter, setClassFilter] = useState("all");
  const [page, setPage] = useState(0);
  const [cursors, setCursors] = useState<Array<number | undefined>>([
    undefined,
  ]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const resetPagination = () => {
    setPage(0);
    setCursors([undefined]);
  };
  const historyInput = useMemo(
    () => ({
      limit: 20,
      cursor: cursors[page],
      search: query || undefined,
      predictedClass:
        classFilter === "all"
          ? undefined
          : (classFilter as "glioma" | "meningioma" | "pituitary" | "no_tumor"),
    }),
    [classFilter, cursors, page, query]
  );
  const utils = trpc.useUtils();
  const recordsQuery = trpc.scans.list.useQuery(historyInput, {
    enabled: isAuthenticated,
  });
  const deleteOne = trpc.scans.deleteOne.useMutation({
    onSuccess: () => utils.scans.list.invalidate(),
  });
  const artifactDownload = trpc.scans.getArtifactDownload.useQuery;
  const deleteAll = trpc.scans.deleteAll.useMutation({
    onSuccess: () => {
      resetPagination();
      setConfirmOpen(false);
      setConfirmation("");
      utils.scans.list.invalidate();
    },
  });
  const records = recordsQuery.data?.items ?? [];
  return (
    <div className="space-y-6">
      <header className="workspace-heading">
        <h1 className="text-3xl font-semibold tracking-tight">{text.title}</h1>
        <p className="mt-2 text-sm leading-6 text-[var(--workspace-muted)]">
          {language === "hi"
            ? "सहेजे गए शोध परिणाम और रिपोर्ट।"
            : "Saved research results and reports."}
        </p>
      </header>
      <aside
        className="workspace-panel border-l-2 border-l-ring px-4 py-3 text-sm text-muted-foreground"
        role="note"
      >
        {text.intro}
      </aside>
      {!loading && !isAuthenticated ? (
        <section className="workspace-panel p-8 text-center">
          <LogIn className="mx-auto size-8 text-[var(--workspace-accent)]" />
          {loginConfigured ? (
            <>
              <h2 className="mt-4 text-lg font-semibold">{text.signIn}</h2>
              <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-muted-foreground">
                {text.signInDetail}
              </p>
              <button
                type="button"
                onClick={() => startLogin()}
                className="workspace-action workspace-action-primary mt-5"
              >
                <LogIn className="size-4" />
                {text.signIn}
              </button>
            </>
          ) : (
            <h2 className="mt-4 text-lg font-semibold">
              {language === "hi"
                ? "यहाँ स्कैन इतिहास उपलब्ध नहीं है।"
                : "Scan history is unavailable on this deployment."}
            </h2>
          )}
        </section>
      ) : (
        <section className="workspace-panel p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-1 flex-col gap-3 sm:flex-row">
              <label className="relative block max-w-md flex-1">
                <span className="sr-only">{text.search}</span>
                <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" />
                <input
                  maxLength={64}
                  value={query}
                  onChange={event => {
                    setQuery(event.target.value);
                    resetPagination();
                  }}
                  className="w-full rounded-xl border border-input py-2.5 pl-9 pr-3 text-sm focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring"
                  placeholder={text.search}
                />
              </label>
              <label>
                <span className="sr-only">{text.result}</span>
                <select
                  value={classFilter}
                  onChange={event => {
                    setClassFilter(event.target.value);
                    resetPagination();
                  }}
                  className="w-full rounded-xl border border-input bg-card px-3 py-2.5 text-sm focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="all">{text.outcomes}</option>
                  <option value="glioma">Glioma</option>
                  <option value="meningioma">Meningioma</option>
                  <option value="pituitary">Pituitary</option>
                  <option value="no_tumor">No tumor</option>
                </select>
              </label>
            </div>
            {records.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-error-border px-3 py-2.5 text-sm font-semibold text-error-foreground hover:bg-error"
              >
                <Trash2 className="size-4" />
                {text.deleteAll}
              </button>
            )}
          </div>
          {confirmOpen && (
            <div
              className="mt-5 rounded-xl border border-error-border bg-error p-4"
              role="alertdialog"
              aria-labelledby="clear-history-title"
            >
              <h2
                id="clear-history-title"
                className="font-semibold text-error-foreground"
              >
                {text.remove}
              </h2>
              <p className="mt-2 text-sm leading-6 text-error-foreground">
                {text.removeDetail}{" "}
                <code className="rounded bg-card px-1.5 py-0.5">
                  {CLEAR_PHRASE}
                </code>
              </p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input
                  value={confirmation}
                  onChange={event => setConfirmation(event.target.value)}
                  className="min-w-0 flex-1 rounded-lg border border-error-border bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
                  aria-label={text.remove}
                />
                <button
                  type="button"
                  disabled={
                    confirmation !== CLEAR_PHRASE || deleteAll.isPending
                  }
                  onClick={() =>
                    deleteAll.mutate({ confirmation: CLEAR_PHRASE })
                  }
                  className="rounded-lg bg-error text-error-foreground border border-error-border px-3 py-2 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:bg-muted"
                >
                  {deleteAll.isPending ? text.preparing : text.confirm}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmOpen(false);
                    setConfirmation("");
                  }}
                  className="rounded-lg border border-input px-3 py-2 text-sm font-semibold text-foreground"
                >
                  {text.cancel}
                </button>
              </div>
              {deleteAll.error && (
                <p className="mt-2 text-sm text-error-foreground">
                  {text.deleteError}
                </p>
              )}
            </div>
          )}
          {!!recordsQuery.data?.omittedCorruptRecords && (
            <div
              className="mt-6 rounded-xl border border-review-border bg-review p-4 text-sm text-review-foreground"
              role="status"
            >
              <FileWarning className="mr-2 inline size-5" />
              {text.corruptOmitted}
            </div>
          )}
          {recordsQuery.isLoading || loading ? (
            <div className="grid min-h-56 place-items-center">
              <LoaderCircle className="size-7 animate-spin text-[var(--workspace-accent)]" />
            </div>
          ) : recordsQuery.error ? (
            <div className="mt-6 rounded-xl border border-error-border bg-error p-5 text-sm text-error-foreground">
              <FileWarning className="mr-2 inline size-5" />
              {text.loadError}
              <button
                type="button"
                onClick={() => recordsQuery.refetch()}
                className="ml-3 rounded-lg border border-error-border bg-card px-2 py-1 font-semibold text-error-foreground hover:bg-error"
              >
                {text.retry}
              </button>
            </div>
          ) : records.length === 0 ? (
            <div className="mt-6 grid min-h-56 place-items-center rounded-xl bg-muted text-center">
              <div>
                <HistoryIcon className="mx-auto size-8 text-muted-foreground" />
                <h2 className="mt-3 font-semibold">
                  {query || classFilter !== "all" ? text.noMatches : text.empty}
                </h2>
                <p className="mt-1 max-w-md text-sm leading-6 text-muted-foreground">
                  {text.emptyDetail}
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="mt-6 overflow-x-auto">
                <table className="w-full min-w-[800px] text-left text-sm">
                  <thead className="border-b border-border text-xs uppercase tracking-[0.08em] text-muted-foreground">
                    <tr>
                      <th className="pb-3 pr-4">{text.scan}</th>
                      <th className="pb-3 pr-4">{text.result}</th>
                      <th className="pb-3 pr-4">{text.status}</th>
                      <th className="pb-3 pr-4">{text.created}</th>
                      <th className="pb-3 pr-4">{text.artifacts}</th>
                      <th className="pb-3">{text.actions}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map(record => (
                      <tr
                        key={record.id}
                        className="border-b border-border align-top"
                      >
                        <td className="py-4 pr-4">
                          <code className="text-xs text-foreground">
                            {record.scanId.slice(0, 8)}…
                          </code>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {record.mode} · {record.modelVersion}
                          </p>
                        </td>
                        <td className="py-4 pr-4 capitalize">
                          {record.measurement?.finding
                            ? findingLabel(
                                record.measurement.finding.final_label,
                                language
                              )
                            : displayClass(
                                record.predictedClass,
                                text.noConfidence
                              )}
                          <p className="mt-1 text-xs text-muted-foreground">
                            {record.confidenceScore === null
                              ? text.noConfidence
                              : `${record.measurement?.finding ? (language === "hi" ? "वर्गीकारक का कॉन्फिडेंस" : "Classifier confidence") : text.modelConfidence}: ${(record.confidenceScore * 100).toFixed(1)}%`}
                          </p>
                        </td>
                        <td className="py-4 pr-4">
                          <span
                            className={`rounded-full px-2 py-1 text-xs font-semibold ${record.manualReviewRecommended ? "bg-review text-review-foreground" : "bg-accent text-accent-foreground"}`}
                          >
                            {record.manualReviewRecommended
                              ? text.manual
                              : record.status}
                          </span>
                        </td>
                        <td className="py-4 pr-4 text-xs text-muted-foreground">
                          {new Date(record.createdAt).toLocaleString()}
                        </td>
                        <td className="py-4 pr-4">
                          <div className="flex flex-wrap gap-2">
                            {record.artifacts.length ? (
                              record.artifacts.map(artifact => (
                                <ArtifactDownloadButton
                                  key={artifact.id}
                                  artifactId={artifact.id}
                                  artifactType={artifact.artifactType}
                                  scanId={record.scanId}
                                  getArtifactDownload={artifactDownload}
                                  preparing={text.preparing}
                                />
                              ))
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                {text.noArtifacts}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-4">
                          <button
                            type="button"
                            onClick={() =>
                              deleteOne.mutate({ scanId: record.scanId })
                            }
                            disabled={deleteOne.isPending}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-error-foreground hover:underline"
                          >
                            <Trash2 className="size-3" />
                            {text.delete}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          {!loading && !recordsQuery.isLoading && !recordsQuery.error && (
            <nav
              className="mt-4 flex items-center justify-between"
              aria-label={text.paginationLabel}
            >
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage(value => value - 1)}
                className="rounded-lg border border-input px-3 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
              >
                {text.previous}
              </button>
              <span className="text-sm text-muted-foreground">
                {text.page} {page + 1}
              </span>
              <button
                type="button"
                disabled={!recordsQuery.data?.nextCursor}
                onClick={() => {
                  const next = recordsQuery.data?.nextCursor;
                  if (next) {
                    setCursors(current => [
                      ...current.slice(0, page + 1),
                      next,
                    ]);
                    setPage(value => value + 1);
                  }
                }}
                className="rounded-lg border border-input px-3 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
              >
                {text.next}
              </button>
            </nav>
          )}
        </section>
      )}
    </div>
  );
}

function ArtifactDownloadButton({
  artifactId,
  artifactType,
  scanId,
  getArtifactDownload,
  preparing,
}: {
  artifactId: number;
  artifactType: string;
  scanId: string;
  getArtifactDownload: typeof trpc.scans.getArtifactDownload.useQuery;
  preparing: string;
}) {
  const artifact = getArtifactDownload(
    { artifactId },
    { enabled: false, retry: false }
  );
  const download = () =>
    artifact.refetch().then(result => {
      if (result.data?.storageUrl)
        window.location.assign(result.data.storageUrl);
    });
  return (
    <button
      type="button"
      onClick={download}
      disabled={artifact.isFetching}
      className="inline-flex items-center gap-1 rounded-lg border border-border bg-[var(--workspace-soft)] px-2 py-1 text-xs font-semibold text-[var(--workspace-accent)] hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
      aria-label={`Download ${artifactType} for scan ${scanId}`}
    >
      <Download className="size-3" />
      {artifact.isFetching ? preparing : artifactType.replaceAll("_", " ")}
    </button>
  );
}
