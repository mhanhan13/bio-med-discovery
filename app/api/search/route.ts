
import { NextResponse } from "next/server";

function buildSearchQuery(keyword: string): string {
  let remaining = keyword.trim().replace(/\s+/g, " ");

  const concepts: string[] = [];

  // Concept 1: tRNA-derived fragments
  const trfPattern =
    /\b(?:trf|tsrna|trna[\s-]*derived[\s-]*fragment|trna[\s-]*fragment)s?\b/i;

  if (trfPattern.test(remaining)) {
    concepts.push(
      'TITLE_ABS:("tRF" OR "tRNA-derived fragment" OR "tRNA derived fragment" OR "tsRNA" OR "tRNA fragment")'
    );

    remaining = remaining.replace(trfPattern, " ");
  }

  // Concept 2: Breast cancer
  const breastCancerPattern =
    /\bbreast\s+(?:cancer|cancers|carcinoma|neoplasm)s?\b/i;

  if (breastCancerPattern.test(remaining)) {
    concepts.push(
      'TITLE_ABS:("breast cancer" OR "breast carcinoma" OR "breast neoplasm")'
    );

    remaining = remaining.replace(breastCancerPattern, " ");
  }

  // Remove common connecting words
  remaining = remaining
    .replace(
      /\b(?:in|of|for|with|and|the|a|an|related|to)\b/gi,
      " "
    )
    .replace(/\s+/g, " ")
    .trim();

  // Handle additional keywords
  if (remaining) {
    const extraTerms = remaining
      .split(/\s+/)
      .filter(Boolean)
      .map((term) => `TITLE_ABS:"${term.replace(/["\\]/g, "")}"`);

    concepts.push(...extraTerms);
  }

  // If no special concept was detected, search the entire phrase
  if (concepts.length === 0) {
    return `TITLE_ABS:"${keyword.replace(/["\\]/g, "")}" AND OPEN_ACCESS:y`;
  }

  return `${concepts.join(" AND ")} AND OPEN_ACCESS:y`;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const keyword = searchParams.get("q")?.trim();

    if (!keyword) {
      return NextResponse.json(
        { error: "Please enter a search keyword." },
        { status: 400 }
      );
    }

    if (keyword.length > 150) {
      return NextResponse.json(
        { error: "Search keyword must be 150 characters or fewer." },
        { status: 400 }
      );
    }

    const searchQuery = buildSearchQuery(keyword);

    const europePmcUrl = new URL(
      "https://www.ebi.ac.uk/europepmc/webservices/rest/search"
    );

    europePmcUrl.searchParams.set("query", searchQuery);
    europePmcUrl.searchParams.set("format", "json");
    europePmcUrl.searchParams.set("resultType", "core");
    europePmcUrl.searchParams.set("pageSize", "10");

    const response = await fetch(europePmcUrl.toString(), {
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    });

    if (!response.ok) {
      console.error(
        "Europe PMC request failed:",
        response.status,
        await response.text()
      );

      return NextResponse.json(
        { error: "Europe PMC request failed." },
        { status: 502 }
      );
    }

    const data = await response.json();

    return NextResponse.json({
      keyword,
      searchQuery,
      hitCount: data.hitCount ?? 0,
      papers: data.resultList?.result ?? [],
    });
  } catch (error) {
    console.error("Europe PMC search error:", error);

    return NextResponse.json(
      { error: "Unable to search papers right now." },
      { status: 500 }
    );
  }
}
