
import { NextResponse } from "next/server";

interface RouteContext {
  params: Promise<{
    source: string;
    id: string;
  }>;
}

interface Figure {
  id: string;
  label: string;
  caption: string;
  imageUrl: string;
}

interface PaperLicense {
  type: string;
  url: string;
  text: string;
}

function decodeXmlEntities(text: string): string {
  const namedEntities: Record<string, string> = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: " ",
    ndash: "–",
    mdash: "—",
    lsquo: "‘",
    rsquo: "’",
    ldquo: "“",
    rdquo: "”",
    copy: "©",
    reg: "®",
    trade: "™",
  };

  return text
    .replace(/&([a-zA-Z]+);/g, (match, name) =>
      namedEntities[name] ?? match
    )
    .replace(/&#(\d+);/g, (_, code) =>
      String.fromCodePoint(Number(code))
    )
    .replace(/&#x([0-9a-f]+);/gi, (_, code) =>
      String.fromCodePoint(parseInt(code, 16))
    );
}

function cleanXmlText(text: string): string {
  return decodeXmlEntities(
    text
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function decodeXmlResponse(
  response: Response
): Promise<string> {
  const buffer = await response.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  const header = new TextDecoder("ascii").decode(
    bytes.slice(0, 500)
  );

  const encodingMatch = header.match(
    /<\?xml[^>]*encoding=["']([^"']+)["']/i
  );

  const declaredEncoding = encodingMatch?.[1]?.trim();

  if (declaredEncoding) {
    try {
      return new TextDecoder(declaredEncoding, {
        fatal: true,
      }).decode(bytes);
    } catch {
      // 繼續嘗試 UTF-8
    }
  }

  try {
    return new TextDecoder("utf-8", {
      fatal: true,
    }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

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

  return match ? cleanXmlText(match[1]) : "";
}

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

  return `https://europepmc.org/api/fulltextRepo?${params.toString()}`;
}

function extractFigures(
  xml: string,
  pmcid: string
): Figure[] {
  const figures: Figure[] = [];

  const figureBlocks =
    xml.match(/<fig\b[^>]*>[\s\S]*?<\/fig>/gi) ?? [];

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

    const caption = cleanXmlText(captionBlock);

    if (!caption) {
      continue;
    }

    const graphicTags =
      block.match(
        /<(?:graphic|inline-graphic)\b[^>]*\/?>/gi
      ) ?? [];

    const filename = graphicTags
      .map(
        (tag) =>
          getAttribute(tag, "xlink:href") ||
          getAttribute(tag, "href")
      )
      .find(Boolean) ?? "";

    const imageUrl = filename
      ? getImageUrl(pmcid, filename)
      : "";

    figures.push({
      id: id || `${pmcid}-${figures.length + 1}`,
      label,
      caption,
      imageUrl,
    });
  }

  return figures;
}

function extractLicense(xml: string): PaperLicense {
  const licenseBlock =
    xml.match(
      /<license\b[^>]*>([\s\S]*?)<\/license>/i
    )?.[0] ?? "";

  if (!licenseBlock) {
    return {
      type: "License information unavailable",
      url: "",
      text: "Please check the original article for its license information.",
    };
  }

  const openingTag =
    licenseBlock.match(/<license\b[^>]*>/i)?.[0] ?? "";

  const url =
    getAttribute(openingTag, "xlink:href") ||
    getAttribute(openingTag, "href");

  const text = cleanXmlText(licenseBlock);
  const licenseInfo = `${url} ${text}`.toLowerCase();

  let type = "Creative Commons";

  if (licenseInfo.includes("cc-by-nc")) {
    type = "Creative Commons Attribution-NonCommercial (CC BY-NC)";
  } else if (licenseInfo.includes("cc-by-sa")) {
    type = "Creative Commons Attribution-ShareAlike (CC BY-SA)";
  } else if (licenseInfo.includes("cc-by-nd")) {
    type = "Creative Commons Attribution-NoDerivatives (CC BY-ND)";
  } else if (
    licenseInfo.includes("creativecommons.org/licenses/by/") ||
    /\bcc by\b/.test(licenseInfo)
  ) {
    type = "Creative Commons Attribution (CC BY)";
  } else if (
    licenseInfo.includes("public domain")
  ) {
    type = "Public Domain";
  }

  return {
    type,
    url,
    text,
  };
}

export async function GET(
  request: Request,
  context: RouteContext
) {
  try {
    const { source, id } = await context.params;

    if (!source || !id) {
      return NextResponse.json(
        { error: "Missing paper source or ID." },
        { status: 400 }
      );
    }

    // Step 1: Retrieve paper metadata from Europe PMC
    const searchUrl = new URL(
      "https://www.ebi.ac.uk/europepmc/webservices/rest/search"
    );

    searchUrl.searchParams.set(
      "query",
      `EXT_ID:${id}`
    );
    searchUrl.searchParams.set("format", "json");
    searchUrl.searchParams.set("resultType", "core");
    searchUrl.searchParams.set("pageSize", "1");

    const searchResponse = await fetch(
      searchUrl.toString(),
      {
        headers: {
          Accept: "application/json",
        },
        cache: "no-store",
      }
    );

    if (!searchResponse.ok) {
      return NextResponse.json(
        { error: "Europe PMC paper search failed." },
        { status: 502 }
      );
    }

    const searchData = await searchResponse.json();

    const paper = searchData.resultList?.result?.[0];

    if (!paper) {
      return NextResponse.json(
        { error: "Paper not found." },
        { status: 404 }
      );
    }

    // Step 2: Determine PMCID
    const pmcid =
      paper.pmcid ||
      (id.toUpperCase().startsWith("PMC")
        ? id
        : "");

    // Step 3: Retrieve full-text XML
    let xml = "";
    let figures: Figure[] = [];
    let license: PaperLicense = {
      type: "License information unavailable",
      url: "",
      text: "Please check the original article for its license information.",
    };

    let fullTextAvailable = false;

    if (pmcid) {
      const xmlUrl =
        `https://www.ebi.ac.uk/europepmc/webservices/rest/${encodeURIComponent(pmcid)}/fullTextXML`;

      const xmlResponse = await fetch(xmlUrl, {
        cache: "no-store",
      });

      if (xmlResponse.ok) {
        xml = await decodeXmlResponse(xmlResponse);

        fullTextAvailable = true;

        figures = extractFigures(xml, pmcid);

        license = extractLicense(xml);
      }
    }

    // Step 4: Retrieve abstract
    let abstractText = paper.abstractText ?? "";
    let abstractSource = "Europe PMC";

    if (!abstractText && xml) {
      abstractText = getTagContent(xml, "abstract");
      abstractSource = "Full-text XML";
    }

    // Step 5: Return paper details
    const paperDetails = {
      ...paper,
      id: paper.id ?? id,
      source: paper.source ?? source,
      pmcid,
      title: paper.title ?? "Untitled publication",
      authorString:
        paper.authorString ?? "Authors unavailable",
      journalTitle:
        paper.journalTitle ??
        paper.journalInfo?.journal?.title ??
        "Journal unavailable",
      pubYear: paper.pubYear ?? "",
      abstractText,
      doi: paper.doi ?? "",
      pmid: paper.pmid ?? "",
    };

    return NextResponse.json({
      paper: paperDetails,
      abstractSource,
      fullTextAvailable,
      figureCount: figures.length,
      figures,
      license,
    });
  } catch (error) {
    console.error("Paper details API error:", error);

    return NextResponse.json(
      { error: "Unable to retrieve paper details." },
      { status: 500 }
    );
  }
}
