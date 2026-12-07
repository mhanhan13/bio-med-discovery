
"use client";

import { useEffect, useState } from "react";

interface Paper {
  id?: string;
  source?: string;
  title?: string;
  authorString?: string;
  journalTitle?: string;
  pubYear?: string;
  abstractText?: string;
  doi?: string;
  pmcid?: string;
  isOpenAccess?: string;
  inEPMC?: string;
}

interface SearchResponse {
  keyword: string;
  hitCount: number;
  papers: Paper[];
  error?: string;
}

export default function SearchPage() {
  const [keyword, setKeyword] = useState("");
  const [papers, setPapers] = useState<Paper[]>([]);
  const [hitCount, setHitCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const query = params.get("q")?.trim() ?? "";

    setKeyword(query);

    if (!query) {
      setError("Please enter a search keyword.");
      setLoading(false);
      return;
    }

    async function searchPapers() {
      try {
        const response = await fetch(
          `/api/search?q=${encodeURIComponent(query)}`
        );

        const data: SearchResponse = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Search failed.");
        }

        setPapers(data.papers);
        setHitCount(data.hitCount);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to retrieve papers."
        );
      } finally {
        setLoading(false);
      }
    }

    searchPapers();
  }, []);

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <a href="/" className="text-xl font-bold text-blue-700">
            BioFigure Finder
          </a>

          <span className="text-xs text-slate-500">
            Europe PMC · Open Access
          </span>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-12">
        <p className="text-sm font-semibold text-blue-700">
          LITERATURE SEARCH
        </p>

        <h1 className="mt-3 text-3xl font-bold">
          Search Results
        </h1>

        <p className="mt-3 text-slate-600">
          Search keyword:{" "}
          <span className="font-semibold text-slate-900">
            {keyword}
          </span>
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-500">
            {loading
              ? "Searching publications..."
              : `${hitCount.toLocaleString()} matching records found`}
          </p>

          <a
            href="/"
            className="text-sm font-semibold text-blue-700 hover:underline"
          >
            ← Back to Home
          </a>
        </div>

        {loading && (
          <div className="mt-8 rounded-2xl border bg-white p-10 text-center text-slate-500">
            Retrieving biomedical publications...
          </div>
        )}

        {!loading && error && (
          <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && papers.length === 0 && (
          <div className="mt-8 rounded-2xl border bg-white p-10 text-center">
            <h2 className="font-semibold">
              No publications found
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Try another keyword.
            </p>
          </div>
        )}

        <div className="mt-8 space-y-5">
          {papers.map((paper, index) => {
            const paperUrl = paper.pmcid
              ? `https://europepmc.org/articles/${paper.pmcid}`
              : paper.doi
                ? `https://doi.org/${paper.doi}`
                : `https://europepmc.org/article/${paper.source || "MED"}/${paper.id}`;

            return (
              <article
                key={`${paper.source ?? "paper"}-${paper.id ?? index}`}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-blue-200 hover:shadow-md"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="rounded-md bg-blue-50 px-3 py-1 font-semibold text-blue-700">
                    {paper.pubYear || "Year unavailable"}
                  </span>

                  <span>
                    {paper.journalTitle || "Journal unavailable"}
                  </span>
                </div>

                <h2 className="mt-4 text-lg font-bold leading-7">
                  {paper.title || "Untitled publication"}
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  {paper.authorString || "Author information unavailable"}
                </p>

                <p className="mt-4 line-clamp-4 text-sm leading-7 text-slate-600">
                  {paper.abstractText ||
                    "No abstract is available for this record."}
                </p>

                <div className="mt-5 flex flex-wrap gap-2">
                  <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
                    Open Access
                  </span>

                  {paper.pmcid && (
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                      {paper.pmcid}
                    </span>
                  )}

                  {paper.doi && (
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                      DOI available
                    </span>
                  )}
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-5 border-t border-slate-100 pt-4">
                  {paper.source && paper.id && (
                    <a
                      href={`/paper/${encodeURIComponent(paper.source)}/${encodeURIComponent(paper.id)}`}
                      className="text-sm font-semibold text-blue-700 hover:underline"
                    >
                      View Paper Details →
                    </a>
                  )}

                  <a
                    href={paperUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-semibold text-slate-500 hover:text-blue-700"
                  >
                    View Original Publication ↗
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
