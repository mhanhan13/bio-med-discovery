
"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

interface FigureResult {
  id: string;
  label: string;
  caption: string;
  imageUrl: string;
  paper: {
    title: string;
    authors: string;
    journal: string;
    year: string;
    pmcid: string;
    doi: string;
  };
}

interface FigureSearchResponse {
  keyword: string;
  papersScanned: number;
  totalFigures: number;
  figures: FigureResult[];
  error?: string;
}

function FigureSearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const keyword = searchParams.get("q")?.trim() ?? "";

  const [input, setInput] = useState(keyword);
  const [data, setData] = useState<FigureSearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setInput(keyword);

    if (!keyword) {
      setData(null);
      setError("");
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    async function searchFigures() {
      setLoading(true);
      setError("");
      setData(null);

      try {
        const response = await fetch(
          `/api/figures?q=${encodeURIComponent(keyword)}`,
          {
            signal: controller.signal,
            cache: "no-store",
          }
        );

        const result: FigureSearchResponse =
          await response.json();

        if (!response.ok) {
          throw new Error(
            result.error ?? "Figure search failed."
          );
        }

        setData(result);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Unable to search figures."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    searchFigures();

    return () => {
      controller.abort();
    };
  }, [keyword]);

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmed = input.trim();

    if (!trimmed) {
      return;
    }

    router.push(`/figures?q=${encodeURIComponent(trimmed)}`);
  }

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <a
            href="/"
            className="text-xl font-bold tracking-tight text-blue-700"
          >
            BioFigure Finder
          </a>

          <nav className="flex gap-5 text-sm text-gray-600">
            <a href="/" className="hover:text-blue-700">
              Home
            </a>
            <a href="/search" className="hover:text-blue-700">
              Literature Search
            </a>
          </nav>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-blue-700">
            Figure Caption Search
          </p>

          <h1 className="text-3xl font-bold tracking-tight">
            Discover Figures from Scientific Papers
          </h1>

          <p className="mt-3 max-w-3xl text-gray-600">
            Search figure captions and legends to find relevant
            scientific figures and trace them back to their
            original publications.
          </p>
        </div>

        <form
          onSubmit={handleSearch}
          className="mb-8 flex flex-col gap-3 sm:flex-row"
        >
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Search figure captions, e.g. breast cancer"
            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
          />

          <button
            type="submit"
            disabled={!input.trim()}
            className="rounded-xl bg-blue-700 px-6 py-3 font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Search Figures
          </button>
        </form>

        {!keyword && (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
            <h2 className="text-lg font-semibold">
              Enter a keyword to discover figures
            </h2>
            <p className="mt-2 text-gray-500">
              Figure captions are searched by text matching
              within retrieved open-access full-text papers.
            </p>
          </div>
        )}

        {loading && (
          <div className="rounded-xl bg-white p-10 text-center">
            <p className="font-medium text-gray-700">
              Searching figure captions...
            </p>
            <p className="mt-2 text-sm text-gray-500">
              Retrieving full-text publications and figures.
            </p>
          </div>
        )}

        {error && !loading && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6">
            <h2 className="font-semibold text-red-700">
              Search Error
            </h2>
            <p className="mt-2 text-sm text-red-600">{error}</p>
          </div>
        )}

        {data && !loading && (
          <>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold">
                  Results for &quot;{data.keyword}&quot;
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {data.totalFigures} figures found from{" "}
                  {data.papersScanned} scanned papers
                </p>
              </div>
            </div>

            {data.figures.length === 0 ? (
              <div className="rounded-xl bg-white p-10 text-center">
                <h3 className="text-lg font-semibold">
                  No matching figures found
                </h3>
                <p className="mt-2 text-gray-500">
                  Try another keyword or a broader search term.
                </p>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {data.figures.map((figure) => (
                  <article
                    key={`${figure.paper.pmcid}-${figure.id}`}
                    className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:shadow-md"
                  >
                    <div className="flex min-h-48 items-center justify-center bg-gray-100 p-4">
                      {figure.imageUrl ? (
                        <img
                          src={figure.imageUrl}
                          alt={`${figure.label}: ${figure.caption}`}
                          className="max-h-96 max-w-full object-contain"
                          loading="lazy"
                        />
                      ) : (
                        <p className="text-sm text-gray-500">
                          Figure image unavailable
                        </p>
                      )}
                    </div>

                    <div className="p-5">
                      <p className="mb-2 text-sm font-semibold text-blue-700">
                        {figure.label}
                      </p>

                      <p className="text-sm leading-6 text-gray-700">
                        {figure.caption}
                      </p>

                      <div className="mt-5 border-t border-gray-100 pt-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                          Source Publication
                        </p>

                        <h3 className="mt-2 font-semibold leading-6 text-gray-900">
                          {figure.paper.title}
                        </h3>

                        <p className="mt-2 text-sm text-gray-500">
                          {figure.paper.authors}
                        </p>

                        <p className="mt-1 text-sm text-gray-500">
                          {figure.paper.journal}
                          {figure.paper.year
                            ? ` · ${figure.paper.year}`
                            : ""}
                        </p>

                        <div className="mt-4 flex flex-wrap gap-3">
                          <a
                            href={`/paper/PMC/${encodeURIComponent(
                              figure.paper.pmcid
                            )}`}
                            className="inline-flex rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
                          >
                            View Paper
                          </a>

                          {figure.paper.doi && (
                            <a
                              href={`https://doi.org/${figure.paper.doi}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                            >
                              DOI
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}

        <p className="mt-10 text-xs leading-5 text-gray-400">
          Figure caption search currently uses text matching
          within retrieved open-access full-text publications.
          Figure availability and reuse rights depend on the
          source publication and individual figure credits.
        </p>
      </section>
    </main>
  );
}

export default function FiguresPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-gray-50 p-10 text-center">
          Loading Figure Search...
        </main>
      }
    >
      <FigureSearchContent />
    </Suspense>
  );
}
