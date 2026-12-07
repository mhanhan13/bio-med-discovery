
import { NextResponse } from "next/server";

interface FigurePaper {
  title: string;
  authors: string;
  journal: string;
  year: string;
  pmcid: string;
  doi: string;
}

interface FigureResult {
  id: string;
  label: string;
  caption: string;
  imageUrl: string;
  paper: FigurePaper;
}

// --------------------------------------------------
// 1. Decode response as UTF-8
// --------------------------------------------------

function decodeUtf8(bytes: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", {
      fatal: true,
    }).decode(bytes);
  } catch {
    return new TextDecoder("utf-8").decode(bytes);
  }
}

async function decodeResponseText(
  response: Response
): Promise<string> {
  const buffer = await response.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  return decodeUtf8(bytes);
}

// --------------------------------------------------
// 2. Decode XML text and entities
// --------------------------------------------------

function decodeXmlText(value: string): string {
  const namedEntities: Record<string, string> = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: " ",
    beta: "β",
    alpha: "α",
    gamma: "γ",
    mu: "μ",
    plusmn: "±",
    prime: "′",
    Prime: "″",
    ndash: "–",
    mdash: "—",
    times: "×",
    deg: "°",
  };

  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(
      /&([a-zA-Z][a-zA-Z0-9]+);/g,
      (match, entity: string) =>
        namedEntities[entity] ?? match
    )
    .replace(/&#(\d+);/g, (match, code: string) => {
      const number = Number(code);

      try {
        return String.fromCodePoint(number);
      } catch {
        return match;
      }
    })
    .replace(/&#x([0-9a-f]+);/gi, (match, code: string) => {
      const number = parseInt(code, 16);

      try {
        return String.fromCodePoint(number);
      } catch {
        return match;
      }
    })
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// --------------------------------------------------
// 3. XML tag content
// --------------------------------------------------

function getTagContent(
  xml: string,
  tag: string
): string {
  const escapedTag = tag.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&"
  );

  const regex = new RegExp(
    `<${escapedTag}\\b[^>]*>([\\s\\S]*?)<\\/${escapedTag}>`,
    "i"
  );

  const match = xml.match(regex);

  return match
    ? decodeXmlText(match[1])
    : "";
}

// --------------------------------------------------
// 4. XML attributes
// --------------------------------------------------

function getAttribute(
  tag: string,
  attribute: string
): string {
  const escapedAttribute = attribute.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&"
  );

  const regex = new RegExp(
    `${escapedAttribute}\\s*=\\s*["']([^"']+)["']`,
    "i"
  );

  return tag.match(regex)?.[1] ?? "";
}

// --------------------------------------------------
// 5. Figure image URL
// --------------------------------------------------

function getImageUrl(
  pmcid: string,
  filename: string
): string {
  const extension = filename
    .split(".")
    .pop()
    ?.toLowerCase();

  const mimeTypes: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    gif: "image/gif",
    tif: "image/tiff",
    tiff: "image/tiff",
    webp: "image/webp",
    svg: "image/svg+xml",
  };

  const mimeType =
    mimeTypes[extension ?? ""] ?? "image/jpeg";

  const params = new URLSearchParams({
    pmcId: pmcid,
    type: "FILE",
    fileName: filename,
    mimeType,
    version: "1",
  });

  return (
    "https://europepmc.org/api/fulltextRepo?" +
    params.toString()
  );
}

// --------------------------------------------------
// 6. Author names
// --------------------------------------------------

function getAuthors(paper: any): string {
  const authorList = paper.authorList?.author;

  if (
    Array.isArray(authorList) &&
    authorList.length > 0
  ) {
    const names = authorList
      .map((author: any) => {
        const lastName = author.lastName?.trim();
        const initials = author.initials?.trim();
        const firstName = author.firstName?.trim();

        if (lastName && initials) {
          return `${lastName} ${initials}`;
        }

        if (lastName && firstName) {
          return `${lastName} ${firstName}`;
        }

        return author.fullName?.trim() ?? "";
      })
      .filter(Boolean);

    if (names.length > 0) {
      return names.join(", ");
    }
  }

  return (
    paper.authorString?.trim() ??
    "Authors unavailable"
  );
}

// --------------------------------------------------
// 7. Extract matching figures
// --------------------------------------------------

function extractFigures(
  xml: string,
  keyword: string,
  paper: FigurePaper
): FigureResult[] {
  const figures: FigureResult[] = [];

  const figureBlocks =
    xml.match(/<fig\b[^>]*>[\s\S]*?<\/fig>/gi) ?? [];

  const normalizedKeyword = keyword
    .normalize("NFC")
    .toLowerCase();

  for (const block of figureBlocks) {
    const openingTag =
      block.match(/<fig\b[^>]*>/i)?.[0] ?? "";

    const id = getAttribute(openingTag, "id");

    const label =
      getTagContent(block, "label") || "Figure";

    const captionBlock =
      block.match(
        /<caption\b[^>]*>([\s\S]*?)<\/caption>/i
      )?.[1] ?? "";

    const caption = decodeXmlText(captionBlock);

    if (!caption) {
      continue;
    }

    const normalizedCaption = caption
      .normalize("NFC")
      .toLowerCase();

    if (!normalizedCaption.includes(normalizedKeyword)) {
      continue;
    }

    const graphicTag =
      block.match(
        /<(?:graphic|inline-graphic)\b[^>]*\/?>/i
      )?.[0] ?? "";

    const filename =
      getAttribute(graphicTag, "xlink:href") ||
      getAttribute(graphicTag, "href");

    const imageUrl = filename
      ? getImageUrl(paper.pmcid, filename)
      : "";

    figures.push({
      id: id || `${paper.pmcid}-${figures.length + 1}`,
      label,
      caption,
      imageUrl,
      paper,
    });
  }

  return figures;
}

// --------------------------------------------------
// 8. Figure Search API
// --------------------------------------------------

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    const keyword = searchParams.get("q")?.trim();

    if (!keyword) {
      return NextResponse.json(
        {
          error: "Please enter a search keyword.",
        },
        { status: 400 }
      );
    }

    if (keyword.length > 150) {
      return NextResponse.json(
        {
          error: "Search keyword is too long.",
        },
        { status: 400 }
      );
    }

    // Step 1: Search Europe PMC.

    const europePmcUrl = new URL(
      "https://www.ebi.ac.uk/europepmc/webservices/rest/search"
    );

    europePmcUrl.searchParams.set(
      "query",
      `(${keyword}) AND OPEN_ACCESS:y AND HAS_FT:y`
    );

    europePmcUrl.searchParams.set("format", "json");
    europePmcUrl.searchParams.set("resultType", "core");
    europePmcUrl.searchParams.set("pageSize", "8");

    const searchResponse = await fetch(
      europePmcUrl.toString(),
      {
        headers: {
          Accept: "application/json",
        },
        cache: "no-store",
      }
    );

    if (!searchResponse.ok) {
      const errorDetails = await searchResponse.text();

      console.error("Europe PMC search failed:", {
        status: searchResponse.status,
        statusText: searchResponse.statusText,
        details: errorDetails,
      });

      return NextResponse.json(
        {
          error: "Europe PMC paper search failed.",
          upstreamStatus: searchResponse.status,
          upstreamMessage: searchResponse.statusText,
          details: errorDetails.slice(0, 1000),
        },
        { status: 502 }
      );
    }

    // Explicit UTF-8 decoding before parsing JSON.
    const searchText = await decodeResponseText(
      searchResponse
    );

    const searchData = JSON.parse(searchText);

    const papers = (
      searchData.resultList?.result ?? []
    )
      .filter((paper: any) => paper.pmcid)
      .slice(0, 8);

    // Step 2: Retrieve full-text XML.

    const figureGroups = await Promise.all(
      papers.map(async (paper: any) => {
        try {
          const pmcid = String(paper.pmcid);

          const xmlUrl =
            "https://www.ebi.ac.uk/europepmc/webservices/rest/" +
            `${encodeURIComponent(pmcid)}/fullTextXML`;

          const xmlResponse = await fetch(xmlUrl, {
            cache: "no-store",
          });

          if (!xmlResponse.ok) {
            console.error(
              "Full text retrieval failed:",
              pmcid,
              xmlResponse.status
            );

            return [];
          }

          // Explicit UTF-8 decoding for XML.
          const xml = await decodeResponseText(
            xmlResponse
          );

          const paperInfo: FigurePaper = {
            title:
              decodeXmlText(
                paper.title ?? "Untitled publication"
              ),

            authors: getAuthors(paper),

            journal:
              decodeXmlText(
                paper.journalTitle ??
                paper.journalInfo?.journal?.title ??
                "Journal unavailable"
              ),

            year: String(paper.pubYear ?? ""),

            pmcid,

            doi: paper.doi ?? "",
          };

          return extractFigures(
            xml,
            keyword,
            paperInfo
          );
        } catch (error) {
          console.error(
            "Figure retrieval failed:",
            paper.pmcid,
            error
          );

          return [];
        }
      })
    );

    // Step 3: Combine results.

    const figures = figureGroups.flat();

    return NextResponse.json({
      keyword,
      papersScanned: papers.length,
      totalFigures: figures.length,
      figures,
    });
  } catch (error) {
    console.error("Figure search error:", error);

    return NextResponse.json(
      {
        error: "Unable to search figures right now.",
        details:
          error instanceof Error
            ? error.message
            : String(error),
      },
      { status: 500 }
    );
  }
}
