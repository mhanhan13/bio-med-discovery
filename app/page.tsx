
"use client";

import { useState } from "react";

export default function Home() {
  const [search, setSearch] = useState("");

  function handleSearch(type: "literature" | "figures") {
    const keyword = search.trim();

    if (!keyword) return;

    const destination =
      type === "figures" ? "/figures" : "/search";

    window.location.href =
      `${destination}?q=${encodeURIComponent(keyword)}`;
  }

  return (
    <main className="min-h-screen bg-[#f8fafc] text-slate-900">
      {/* Navigation */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <a href="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-700 text-xl text-white">
              ✦
            </div>

            <div>
              <h1 className="text-lg font-bold tracking-tight">
                BioFigure Finder
              </h1>
              <p className="text-xs text-slate-500">
                Biomedical Literature & Figure Discovery
              </p>
            </div>
          </a>

          <nav className="hidden items-center gap-8 text-sm text-slate-600 md:flex">
            <a href="#search" className="hover:text-blue-700">
              Search
            </a>
            <a href="#workflow" className="hover:text-blue-700">
              How It Works
            </a>
            <a href="#about" className="hover:text-blue-700">
              About
            </a>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section
        id="search"
        className="mx-auto max-w-7xl px-6 pb-20 pt-24"
      >
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-6 inline-flex items-center rounded-full border border-blue-100 bg-blue-50 px-4 py-2 text-xs font-semibold tracking-wide text-blue-700">
            BIOMEDICAL LITERATURE & FIGURE DISCOVERY
          </div>

          <h2 className="text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
            From Research Papers
            <br />
            <span className="text-blue-700">
              to Scientific Figures.
            </span>
          </h2>

          <p className="mx-auto mt-7 max-w-3xl text-base leading-8 text-slate-600 sm:text-lg">
            Explore biomedical publications through two
            complementary search approaches.
            <br className="hidden sm:block" />
            Discover figures from research papers, or find
            relevant papers through figure caption keywords.
          </p>

          {/* Search Input */}
          <div className="mx-auto mt-10 flex max-w-3xl items-center rounded-2xl border border-slate-200 bg-white p-2 shadow-lg shadow-slate-200/50 focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-100">
            <span className="px-4 text-xl text-slate-400">
              ⌕
            </span>

            <input
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  handleSearch("literature");
                }
              }}
              placeholder="Enter a biomedical research keyword..."
              className="min-w-0 flex-1 bg-transparent py-4 text-sm outline-none placeholder:text-slate-400 sm:text-base"
            />

            <button
              type="button"
              onClick={() => handleSearch("literature")}
              className="rounded-xl bg-blue-700 px-6 py-4 text-sm font-semibold text-white transition hover:bg-blue-800"
            >
              Search Papers
            </button>
          </div>

          <p className="mt-4 text-xs text-slate-400">
            Try: breast cancer · RNA sequencing · brain MRI ·
            gene expression · ultrasound
          </p>
        </div>
      </section>

      {/* Two Search Directions */}
      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-6 py-20">
          <div className="mb-12 text-center">
            <p className="text-sm font-semibold tracking-widest text-blue-700">
              TWO-WAY DISCOVERY
            </p>

            <h2 className="mt-3 text-3xl font-bold">
              Search from Two Directions
            </h2>

            <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-500">
              Start with a research topic or a figure caption.
              BioFigure Finder connects scientific literature
              with the figures and captions published within it.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {/* Paper to Figures */}
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-8 transition hover:border-blue-200 hover:shadow-lg">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-3xl">
                📚
              </div>

              <p className="mt-6 text-xs font-semibold tracking-widest text-blue-700">
                SEARCH DIRECTION 01
              </p>

              <h3 className="mt-3 text-2xl font-bold">
                Paper → Figures
              </h3>

              <p className="mt-4 text-sm leading-7 text-slate-600">
                Search by a research topic, paper title,
                or scientific keyword to discover relevant
                publications. Open a paper to explore its
                original figures and figure legends.
              </p>

              <div className="mt-6 rounded-2xl bg-white p-5">
                <p className="text-xs font-semibold text-slate-400">
                  EXAMPLE
                </p>
                <p className="mt-2 text-sm font-medium text-slate-700">
                  Search: breast cancer
                </p>
                <p className="mt-2 text-sm text-slate-500">
                  Research papers → Paper details → Figures
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleSearch("literature")}
                className="mt-7 w-full rounded-xl bg-blue-700 px-5 py-4 text-sm font-semibold text-white transition hover:bg-blue-800"
              >
                Search Literature
              </button>
            </div>

            {/* Figure Captions to Papers */}
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-8 transition hover:border-blue-200 hover:shadow-lg">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100 text-3xl">
                🖼️
              </div>

              <p className="mt-6 text-xs font-semibold tracking-widest text-blue-700">
                SEARCH DIRECTION 02
              </p>

              <h3 className="mt-3 text-2xl font-bold">
                Figure Captions → Papers
              </h3>

              <p className="mt-4 text-sm leading-7 text-slate-600">
                Search keywords appearing in figure legends
                to find relevant scientific figures. Each
                result links back to its source publication,
                helping you trace the original research.
              </p>

              <div className="mt-6 rounded-2xl bg-white p-5">
                <p className="text-xs font-semibold text-slate-400">
                  EXAMPLE
                </p>
                <p className="mt-2 text-sm font-medium text-slate-700">
                  Search: PI3K AKT signaling
                </p>
                <p className="mt-2 text-sm text-slate-500">
                  Matching figure captions → Figures → Source papers
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleSearch("figures")}
                className="mt-7 w-full rounded-xl border border-blue-700 bg-white px-5 py-4 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
              >
                Search Figure Captions
              </button>
            </div>
          </div>

          <p className="mt-8 text-center text-xs leading-6 text-slate-400">
            Figure caption search currently uses text matching
            within retrieved open-access full-text publications.
          </p>
        </div>
      </section>

      {/* Workflow */}
      <section id="workflow" className="bg-[#f8fafc]">
        <div className="mx-auto max-w-7xl px-6 py-20">
          <div className="text-center">
            <p className="text-sm font-semibold tracking-widest text-blue-700">
              DISCOVERY WORKFLOW
            </p>

            <h2 className="mt-3 text-3xl font-bold">
              Connect Literature and Figures
            </h2>

            <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-500">
              A simple workflow for exploring biomedical
              research and tracing figures back to their
              original scientific publications.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <p className="text-sm font-semibold text-blue-700">
                01
              </p>
              <h3 className="mt-3 font-bold">
                Search
              </h3>
              <p className="mt-3 text-sm leading-6 text-slate-500">
                Enter a biomedical topic, paper keyword,
                or figure caption term.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <p className="text-sm font-semibold text-blue-700">
                02
              </p>
              <h3 className="mt-3 font-bold">
                Discover
              </h3>
              <p className="mt-3 text-sm leading-6 text-slate-500">
                Explore relevant publications, figures,
                and their original captions.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <p className="text-sm font-semibold text-blue-700">
                03
              </p>
              <h3 className="mt-3 font-bold">
                Trace the Source
              </h3>
              <p className="mt-3 text-sm leading-6 text-slate-500">
                Review publication details and identify
                the source paper of each figure.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* About */}
      <section id="about" className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-6 py-16">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="text-2xl font-bold">
              About BioFigure Finder
            </h2>

            <p className="mt-5 text-sm leading-7 text-slate-600">
              BioFigure Finder is a biomedical literature
              discovery platform designed to connect
              scientific publications with their figures
              and figure legends. By supporting both
              paper-based and caption-based searches,
              the platform provides an alternative way
              to explore research findings and their
              original sources.
            </p>

            <p className="mt-5 text-xs text-slate-400">
              Data source: Europe PMC · PubMed Central
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-6 py-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-bold text-slate-700">
            BioFigure Finder
          </p>

          <p className="text-xs text-slate-400">
            Biomedical Literature & Figure Discovery Platform
          </p>
        </div>
      </footer>
    </main>
  );
}
