
"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";

interface Paper {
  id?: string;
  source?: string;
  title?: string;
  authorString?: string;
  journalTitle?: string;
  journalVolume?: string;
  issue?: string;
  pageInfo?: string;
  pubYear?: string;
  firstPublicationDate?: string;
  abstractText?: string;
  abstract?: string;
  doi?: string;
  pmid?: string;
  pmcid?: string;
  isOpenAccess?: string;
  license?: string;
  authorList?: {
    author?: {
      fullName?: string;
    }[];
  };
}

interface Figure {
  id: string;
  label: string;
  caption: string;
  imageUrl: string;
}

interface PaperLicense {
  type?: string;
  url?: string;
  text?: string;
}

interface PaperResponse {
  paper?: Paper;
  error?: string;
  abstractSource?: string;
  fullTextAvailable?: boolean;
  figureCount?: number;
  figures?: Figure[];
  license?: PaperLicense;
}

function PaperDetailContent() {
  const params = useParams<{
    source: string;
    id: string;
  }>();

  const source = params.source;
  const id = params.id;

  const [paper, setPaper] = useState<Paper | null>(null);
  const [figures, setFigures] = useState<Figure[]>([]);
  const [license, setLicense] = useState<PaperLicense | null>(null);
  const [fullTextAvailable, setFullTextAvailable] = useState(false);

  const [selectedFigure, setSelectedFigure] =
    useState<Figure | null>(null);

  const [imageErrors, setImageErrors] = useState<string[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchPaper() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `/api/paper/${encodeURIComponent(source)}/${encodeURIComponent(id)}`
        );

        const data: PaperResponse = await response.json();

        if (!response.ok || !data.paper) {
          throw new Error(
            data.error || "Unable to retrieve publication."
          );
        }

        setPaper(data.paper);
        setFigures(data.figures || []);
        setLicense(data.license || null);
        setFullTextAvailable(data.fullTextAvailable === true);
        setImageErrors([]);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "An unexpected error occurred."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchPaper();
  }, [source, id]);

  const authors =
    paper?.authorString ||
    paper?.authorList?.author
      ?.map((author) => author.fullName)
      .filter(Boolean)
      .join(", ");

  const abstractText =
    paper?.abstractText?.trim() ||
    paper?.abstract?.trim() ||
    "";

  const originalUrl = paper?.pmcid
    ? `https://europepmc.org/articles/${paper.pmcid}`
    : `https://europepmc.org/article/${source}/${id}`;

  // Determine the displayed license label.
  const licenseText = license?.text || "";
  const licenseValue = (
    license?.type ||
    paper?.license ||
    ""
  ).toLowerCase();

  const isCCBY =
    licenseValue.includes("cc by") ||
    licenseText.toLowerCase().includes(
      "creative commons attribution license"
    );

  const displayedLicense = isCCBY
    ? "Creative Commons Attribution (CC BY)"
    : license?.type || "License information unavailable";

  function handleImageError(figureId: string) {
    setImageErrors((previous) =>
      previous.includes(figureId)
        ? previous
        : [...previous, figureId]
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
          <a
            href="/"
            className="text-xl font-bold text-blue-700"
          >
            BioFigure Finder
          </a>

          <a
            href="/"
            className="text-sm text-slate-500 hover:text-blue-700"
          >
            Back to Home
          </a>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-6 py-12">
        {/* Breadcrumb */}
        <div className="mb-8 text-sm text-slate-500">
          <a href="/" className="hover:text-blue-700">
            Home
          </a>

          <span className="mx-2">/</span>

          <a href="/search" className="hover:text-blue-700">
            Literature
          </a>

          <span className="mx-2">/</span>

          <span className="text-slate-900">
            Paper Detail
          </span>
        </div>

        {/* Loading */}
        {loading && (
          <div className="rounded-2xl border bg-white p-12 text-center">
            <p className="text-slate-500">
              Loading publication details...
            </p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-8">
            <h2 className="font-semibold text-red-700">
              Unable to load publication
            </h2>

            <p className="mt-2 text-sm text-red-600">
              {error}
            </p>

            <a
              href="/"
              className="mt-5 inline-block text-sm font-semibold text-blue-700"
            >
              Return to Home
            </a>
          </div>
        )}

        {/* Publication Content */}
        {!loading && paper && (
          <div className="space-y-7">
            {/* Publication Information */}
            <article className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
              <div className="mb-5 flex flex-wrap gap-2">
                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                  {paper.pubYear ||
                    paper.firstPublicationDate ||
                    "Year unavailable"}
                </span>

                {paper.pmcid && (
                  <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                    PMCID available
                  </span>
                )}
              </div>

              <p className="text-sm font-semibold tracking-widest text-blue-700">
                PUBLICATION DETAILS
              </p>

              <h1 className="mt-4 text-2xl font-bold leading-relaxed sm:text-3xl">
                {paper.title || "Untitled publication"}
              </h1>

              <div className="mt-6 space-y-3 text-sm leading-7 text-slate-600">
                <div>
                  <span className="font-semibold text-slate-900">
                    Authors
                  </span>

                  <p className="mt-1">
                    {authors || "Author information unavailable"}
                  </p>
                </div>

                <div>
                  <span className="font-semibold text-slate-900">
                    Journal
                  </span>

                  <p className="mt-1">
                    {paper.journalTitle || "Not available"}
                    {paper.journalVolume
                      ? `, Volume ${paper.journalVolume}`
                      : ""}
                    {paper.issue
                      ? `, Issue ${paper.issue}`
                      : ""}
                    {paper.pageInfo
                      ? `, Pages ${paper.pageInfo}`
                      : ""}
                  </p>
                </div>

                {paper.doi && (
                  <div>
                    <span className="font-semibold text-slate-900">
                      DOI
                    </span>

                    <p className="mt-1 break-all">
                      {paper.doi}
                    </p>
                  </div>
                )}

                {paper.pmid && (
                  <div>
                    <span className="font-semibold text-slate-900">
                      PMID
                    </span>

                    <p className="mt-1">{paper.pmid}</p>
                  </div>
                )}

                {paper.pmcid && (
                  <div>
                    <span className="font-semibold text-slate-900">
                      PMCID
                    </span>

                    <p className="mt-1">{paper.pmcid}</p>
                  </div>
                )}
              </div>

              <div className="mt-8 border-t border-slate-100 pt-6">
                <a
                  href={originalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800"
                >
                  View Original Publication ↗
                </a>
              </div>
            </article>

            {/* Abstract */}
            <article className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
              <p className="text-sm font-semibold tracking-widest text-blue-700">
                ABSTRACT
              </p>

              <h2 className="mt-3 text-xl font-bold">
                Research Summary
              </h2>

              {abstractText ? (
                <p className="mt-5 whitespace-pre-line break-words text-sm leading-8 text-slate-600">
                  {abstractText}
                </p>
              ) : (
                <div className="mt-5 rounded-xl bg-slate-50 p-5">
                  <p className="text-sm leading-7 text-slate-500">
                    No abstract is available in the current publication record.
                  </p>

                  <a
                    href={originalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-block text-sm font-semibold text-blue-700 hover:underline"
                  >
                    Read the original publication →
                  </a>
                </div>
              )}
            </article>

            {/* Figure Gallery */}
            <article className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold tracking-widest text-blue-700">
                    FIGURE EXPLORATION
                  </p>

                  <h2 className="mt-3 text-xl font-bold">
                    Figure Gallery
                  </h2>
                </div>

                <span className="rounded-full bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700">
                  {figures.length} Figures
                </span>
              </div>

              <p className="mt-3 text-sm leading-7 text-slate-600">
                Figures extracted from the available full-text
                publication. Select an image to view it in a larger format.
              </p>

              {!fullTextAvailable && (
                <div className="mt-6 rounded-xl bg-amber-50 p-5 text-sm text-amber-800">
                  Full-text content is not available for this publication.
                </div>
              )}

              {fullTextAvailable && figures.length === 0 && (
                <div className="mt-6 rounded-xl bg-slate-50 p-5 text-sm text-slate-500">
                  No figures were found in the available full-text XML.
                </div>
              )}

              {figures.length > 0 && (
                <div className="mt-7 grid grid-cols-1 gap-7">
                  {figures.map((figure) => (
                    <div
                      key={figure.id}
                      className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
                    >
                      {/* Figure Heading */}
                      <div className="border-b border-slate-100 px-5 py-4">
                        <h3 className="font-bold text-slate-900">
                          {figure.label || "Figure"}
                        </h3>
                      </div>

                      {/* Figure Image */}
                      <div className="flex min-h-48 items-center justify-center bg-slate-50 p-4">
                        {imageErrors.includes(figure.id) ? (
                          <div className="py-10 text-center">
                            <p className="text-sm font-semibold text-red-600">
                              Unable to load this figure.
                            </p>

                            <a
                              href={figure.imageUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-2 inline-block text-sm text-blue-700 hover:underline"
                            >
                              Open original image →
                            </a>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setSelectedFigure(figure)}
                            className="block w-full cursor-zoom-in"
                            aria-label={`Enlarge ${figure.label}`}
                          >
                            <img
                              src={figure.imageUrl}
                              alt={figure.label}
                              loading="lazy"
                              onError={() =>
                                handleImageError(figure.id)
                              }
                              className="mx-auto max-h-[600px] w-auto max-w-full object-contain"
                            />

                            <span className="mt-3 block text-center text-xs text-slate-400">
                              Click image to enlarge
                            </span>
                          </button>
                        )}
                      </div>

                      {/* Original Caption */}
                      <div className="p-5">
                        <p className="text-sm font-semibold text-slate-900">
                          Original Figure Caption
                        </p>

                        <p className="mt-3 whitespace-pre-line break-words text-sm leading-7 text-slate-600">
                          {figure.caption ||
                            "Figure caption unavailable."}
                        </p>

                        <a
                          href={figure.imageUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-4 inline-block text-xs font-semibold text-blue-700 hover:underline"
                        >
                          Open original image ↗
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* License Information */}
              <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-5">
                <h3 className="font-semibold text-slate-900">
                  Article License Information
                </h3>

                <p className="mt-2 text-sm font-medium text-blue-700">
                  {displayedLicense}
                </p>

                {license?.text && (
                  <p className="mt-3 whitespace-pre-line break-words text-xs leading-6 text-slate-500">
                    {license.text}
                  </p>
                )}

                <p className="mt-3 text-xs leading-6 text-slate-500">
                  Article-level license information does not necessarily
                  apply to every individual figure. Third-party images
                  or figure-specific credit statements may have separate
                  reuse restrictions. Please check the original article
                  before reusing or redistributing any figure.
                </p>

                {license?.url && (
                  <a
                    href={license.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-block text-xs font-semibold text-blue-700 hover:underline"
                  >
                    View license details ↗
                  </a>
                )}
              </div>
            </article>
          </div>
        )}
      </section>

      {/* Enlarged Figure Modal */}
      {selectedFigure && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setSelectedFigure(null)}
        >
          <div
            className="relative max-h-[95vh] w-full max-w-6xl overflow-auto rounded-xl bg-white p-4"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="font-bold text-slate-900">
                {selectedFigure.label}
              </h2>

              <button
                type="button"
                onClick={() => setSelectedFigure(null)}
                className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
              >
                Close ✕
              </button>
            </div>

            <img
              src={selectedFigure.imageUrl}
              alt={selectedFigure.label}
              className="mx-auto max-h-[75vh] max-w-full object-contain"
            />

            <p className="mt-4 text-sm leading-7 text-slate-600">
              {selectedFigure.caption}
            </p>
          </div>
        </div>
      )}
    </main>
  );
}

export default function PaperDetailPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-50 p-12 text-center">
          <p className="text-slate-500">
            Loading publication details...
          </p>
        </main>
      }
    >
      <PaperDetailContent />
    </Suspense>
  );
}
