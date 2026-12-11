import { NextResponse } from "next/server";
import { z } from "zod";
import { getUserId } from "@/lib/auth";
import { isIP } from "node:net";

const input = z.string().trim().min(2).max(120);
const api = "https://www.wikidata.org/w/api.php";
const headers = { "user-agent": "FounderFlow/1.0 (https://founderflow-shak-ai.vercel.app)" };
const companyTypes = new Set(["Q4830453", "Q783794", "Q12738586", "Q6881511", "Q1762059"]);
export const maxDuration = 60;

type Claim = { mainsnak?: { datavalue?: { value?: unknown } }; qualifiers?: Record<string, { datavalue?: { value?: unknown } }[]> };
type Entity = { id: string; labels?: { en?: { value?: string } }; descriptions?: { en?: { value?: string } }; claims?: Record<string, Claim[]> };

type SiteResearch = { name?: string; description?: string; website: string; managers: { id: string; name: string; role: string; description: string; linkedinUrl: string; email: string; emailSourceUrl?: string; sourceUrl: string }[]; contactEmails: { email: string; sourceUrl: string }[]; sourceUrl: string };
type ResearchLink = { title: string; url: string; snippet: string; source: string };

async function webResearch(query: string, country?: string): Promise<ResearchLink[]> {
  const token = process.env.APIFY_API_TOKEN;
  if (!token) return [];
  try {
    const countryCode = country || (/\.pk$/i.test(query) ? "pk" : undefined);
    const response = await fetch("https://api.apify.com/v2/acts/apify~google-search-scraper/run-sync-get-dataset-items?format=json&clean=true&limit=10&timeout=20&maxTotalChargeUsd=0.01", {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ queries: `${query} company founders CEO leadership official`, maxPagesPerQuery: 1, ...(countryCode ? { countryCode } : {}), maximumLeadsEnrichmentRecords: 0, aiOverview: { scrapeFullAiOverview: false }, websiteContentScraper: { enable: false }, saveHtml: false }),
      signal: AbortSignal.timeout(22000),
      cache: "no-store",
    });
    if (!response.ok) return [];
    const data: unknown = await response.json();
    const rows = Array.isArray(data) ? data : [];
    const links: ResearchLink[] = [];
    for (const row of rows as any[]) {
      const results = Array.isArray(row.organicResults) ? row.organicResults : Array.isArray(row.results) ? row.results : [];
      for (const result of results) {
        let url: URL;
        try { url = new URL(result.url); } catch { continue; }
        if (url.protocol !== "https:" || !publicDomain(url.hostname)) continue;
        const title = typeof result.title === "string" ? result.title.slice(0, 180) : "Public search result";
        const snippet = typeof result.description === "string" ? result.description.slice(0, 360) : typeof result.snippet === "string" ? result.snippet.slice(0, 360) : "";
        links.push({ title, url: url.href, snippet, source: /linkedin\.com$/i.test(url.hostname) || /\.linkedin\.com$/i.test(url.hostname) ? "LinkedIn" : url.hostname.replace(/^www\./i, "") });
      }
    }
    return [...new Map(links.map(link => [link.url, link])).values()].slice(0, 8);
  } catch { return []; }
}

function plain(html: string) {
  return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ").replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;|&#160;/gi, " ").replace(/&amp;/gi, "&").replace(/&quot;|&#34;/gi, '"').replace(/&#39;|&apos;/gi, "'").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/\s+/g, " ").trim();
}

function publicDomain(host: string) {
  return isIP(host) === 0 && !/(^localhost$|\.localhost$|\.local$|^127\.|^10\.|^192\.168\.|^169\.254\.|^172\.(1[6-9]|2\d|3[01])\.)/i.test(host);
}

async function researchOfficialSite(inputUrl: string): Promise<SiteResearch | null> {
  try {
    const root = new URL(inputUrl);
    if (root.protocol !== "https:" || !publicDomain(root.hostname)) return null;
    root.pathname = "/"; root.search = ""; root.hash = "";
    const origin = root.origin;
    async function load(url: string) {
      const response = await fetch(url, { headers: { "user-agent": "FounderFlow/1.0 (public company research)", accept: "text/html" }, redirect: "manual", signal: AbortSignal.timeout(5000), cache: "no-store" });
      const length = Number(response.headers.get("content-length") || 0);
      if (!response.ok || response.status >= 300 || !/^text\/html/i.test(response.headers.get("content-type") || "") || length > 1_200_000) return null;
      return { url, html: (await response.text()).slice(0, 1_200_000) };
    }
    const home = await load(origin);
    if (!home) return null;
    const paths = [...home.html.matchAll(/href=["']([^"'#]+)["']/gi)].map(match => { try { const u = new URL(match[1]!, origin); return /about|team|leadership|founder|management|contact/i.test(u.pathname) && u.origin === origin ? u.href : ""; } catch { return ""; } }).filter(Boolean).slice(0, 5);
    const pages = [home, ...(await Promise.all(paths.map(load))).filter((x): x is NonNullable<typeof x> => !!x)];
    const people = new Map<string, SiteResearch["managers"][number]>();
    const contactEmails = new Map<string, { email: string; sourceUrl: string }>();
    let name = "", description = "";
    for (const page of pages) {
      const text = plain(page.html);
      const title = page.html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
      const metaName = page.html.match(/property=["']og:site_name["'][^>]*content=["']([^"']+)/i)?.[1] || page.html.match(/content=["']([^"']+)["'][^>]*property=["']og:site_name["']/i)?.[1];
      if (!name && (metaName || title)) name = plain(metaName || title!).split(/[|–—-]/)[0]?.trim() || "";
      const metaDescription = page.html.match(/name=["']description["'][^>]*content=["']([^"']+)/i)?.[1];
      if (!description && metaDescription) description = plain(metaDescription).slice(0, 600);
      const emails = [...new Set([...page.html.matchAll(/href=["']mailto:([^"'?&#]+)/gi)].map(match => decodeURIComponent(match[1]!).toLowerCase()).filter(email => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !/@example\.(com|org|net)$/.test(email)))];
      for (const email of emails) contactEmails.set(email, { email, sourceUrl: page.url });
      const scripts = [...page.html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
      function visit(value: any) {
        if (!value) return;
        if (Array.isArray(value)) { value.forEach(visit); return; }
        if (typeof value !== "object") return;
        const types = (Array.isArray(value["@type"]) ? value["@type"] : [value["@type"]]).filter(Boolean);
        if (types.some((type: string) => /Person/i.test(type)) && typeof value.name === "string" && /CEO|chief executive|founder|owner|director|president|managing/i.test((value.jobTitle || "") + " " + text.slice(Math.max(0, text.indexOf(value.name) - 100), text.indexOf(value.name) + 220))) {
          const links = Array.isArray(value.sameAs) ? value.sameAs : [value.sameAs];
          const linkedinUrl = links.find((x: any) => typeof x === "string" && /linkedin\.com\/in\//i.test(x)) || "";
          const email = typeof value.email === "string" ? value.email.replace(/^mailto:/i, "").toLowerCase() : "";
          if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !/@example\.(com|org|net)$/.test(email)) contactEmails.set(email, { email, sourceUrl: page.url });
          people.set(value.name, { id: "site-" + encodeURIComponent(value.name), name: value.name, role: typeof value.jobTitle === "string" ? value.jobTitle : "Company leadership", description: "Listed on the company website", linkedinUrl, email: email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !/@example\.(com|org|net)$/.test(email) ? email : "", emailSourceUrl: email ? page.url : undefined, sourceUrl: page.url });
        }
        Object.values(value).forEach(visit);
      }
      for (const script of scripts) { try { visit(JSON.parse(script[1]!)); } catch {} }
    }
    return { name, description, website: origin, managers: [...people.values()].slice(0, 12), contactEmails: [...contactEmails.values()].slice(0, 20), sourceUrl: home.url };
  } catch { return null; }
}

function values(entity: Entity, property: string) {
  return (entity.claims?.[property] ?? []).map((claim) => claim.mainsnak?.datavalue?.value).filter(Boolean);
}

function itemIds(entity: Entity, property: string) {
  return values(entity, property).flatMap((value: any) => value?.id ? [value.id as string] : []);
}

function scalar(entity: Entity, property: string): string | undefined {
  const value: any = values(entity, property)[0];
  return typeof value === "string" ? value : undefined;
}

async function wikidata(params: Record<string, string>) {
  const url = new URL(api);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(12000), next: { revalidate: 3600 } });
  if (!response.ok) throw new Error(`Wikidata returned ${response.status}`);
  return response.json();
}

export async function GET(req: Request) {
  if (!await getUserId()) return NextResponse.json({ error: "Sign in to research companies." }, { status: 401 });
  const parsed = input.safeParse(new URL(req.url).searchParams.get("q") ?? "");
  if (!parsed.success) return NextResponse.json({ error: "Enter at least two characters to search." }, { status: 400 });
  const region = new URL(req.url).searchParams.get("country") === "pk" ? "pk" : undefined;

  try {
    const found = await wikidata({ action: "wbsearchentities", search: parsed.data, language: "en", format: "json", limit: "15" });
    const searchItems = (found.search ?? []).filter((item: any) => /^Q\d+$/.test(item.id));
    if (!searchItems.length) {
      const raw = parsed.data.trim();
      if (/^(https:\/\/)?[a-z0-9.-]+\.[a-z]{2,}(\/[^\s]*)?$/i.test(raw)) {
        const site = await researchOfficialSite(raw.startsWith("https://") ? raw : "https://" + raw);
        if (site) return NextResponse.json({ companies: [{ id: "site-" + new URL(site.website).hostname, name: site.name || new URL(site.website).hostname, description: site.description || "Public details collected from the official company website.", website: site.website, industry: "", country: "", headquarters: "", linkedinUrl: "", managers: site.managers, contactEmails: site.contactEmails, sourceUrl: site.sourceUrl, sourceLabel: "Official company website" }], source: "Official company website" });
      }
      return NextResponse.json({ companies: [], researchLinks: await webResearch(parsed.data, region), source: "Wikidata + official company websites + public web search" });
    }

    const companyData = await wikidata({ action: "wbgetentities", ids: searchItems.map((item: any) => item.id).join("|"), props: "labels|descriptions|claims", languages: "en", format: "json" });
    const entities: Entity[] = searchItems.map((item: any) => companyData.entities?.[item.id]).filter(Boolean);
    const companiesOnly = entities.filter((entity) => {
      const types = itemIds(entity, "P31");
      const description = entity.descriptions?.en?.value ?? "";
      return types.some((type) => companyTypes.has(type)) || /\b(company|business|corporation|enterprise|startup|payment processor)\b/i.test(description);
    });
    entities.splice(0, entities.length, ...companiesOnly);
    if (!entities.length) {
      const raw = parsed.data.trim();
      if (/^(https:\/\/)?[a-z0-9.-]+\.[a-z]{2,}(\/[^\s]*)?$/i.test(raw)) {
        const site = await researchOfficialSite(raw.startsWith("https://") ? raw : "https://" + raw);
        if (site) return NextResponse.json({ companies: [{ id: "site-" + new URL(site.website).hostname, name: site.name || new URL(site.website).hostname, description: site.description || "Public details collected from the official company website.", website: site.website, industry: "", country: "", headquarters: "", linkedinUrl: "", managers: site.managers, contactEmails: site.contactEmails, sourceUrl: site.sourceUrl, sourceLabel: "Official company website" }], source: "Official company website" });
      }
      return NextResponse.json({ companies: [], researchLinks: await webResearch(parsed.data, region), source: "Wikidata + official company websites + public web search" });
    }
    const relatedIds = [...new Set(entities.flatMap((entity) => [
      ...itemIds(entity, "P112"), ...itemIds(entity, "P169"), ...itemIds(entity, "P488"),
      ...itemIds(entity, "P452"), ...itemIds(entity, "P17"), ...itemIds(entity, "P159"),
    ]))].filter((id) => /^Q\d+$/.test(id)).slice(0, 50);
    const relatedData = relatedIds.length ? await wikidata({ action: "wbgetentities", ids: relatedIds.join("|"), props: "labels|descriptions|claims", languages: "en", format: "json" }) : { entities: {} };
    const related: Record<string, Entity> = relatedData.entities ?? {};

    const companies = entities.map((entity) => {
      const people = new Map<string, { id: string; name: string; role: string }>();
      for (const [property, role] of [["P112", "Founder"], ["P169", "CEO listed"], ["P488", "Chairperson listed"]]) {
        for (const id of itemIds(entity, property)) {
          const person = related[id];
          if (!person) continue;
          const prior = people.get(id);
          people.set(id, { id, name: person.labels?.en?.value ?? id, role: prior ? `${prior.role} · ${role}` : role });
        }
      }
      const managers: SiteResearch["managers"] = [...people.values()].slice(0, 8).map((person) => {
        const record = related[person.id];
        const linkedinId = scalar(record, "P6634");
        const publicEmail = scalar(record, "P968")?.replace(/^mailto:/i, "");
        return {
          ...person,
          description: record?.descriptions?.en?.value ?? "",
          linkedinUrl: linkedinId ? `https://www.linkedin.com/in/${encodeURIComponent(linkedinId)}/` : "",
          email: publicEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(publicEmail) ? publicEmail : "",
          emailSourceUrl: publicEmail ? `https://www.wikidata.org/wiki/${person.id}` : undefined,
          sourceUrl: `https://www.wikidata.org/wiki/${person.id}`,
        };
      });
      const labels = (property: string) => itemIds(entity, property).map((id) => related[id]?.labels?.en?.value).filter(Boolean).slice(0, 5);
      const founded = (values(entity, "P571")[0] as any)?.time as string | undefined;
      const linkedInCompanyId = scalar(entity, "P4264");
      return {
        id: entity.id,
        name: entity.labels?.en?.value ?? entity.id,
        description: entity.descriptions?.en?.value ?? "",
        website: scalar(entity, "P856") ?? "",
        industry: labels("P452").join(" · "),
        country: labels("P17").join(" · "),
        headquarters: labels("P159").join(" · "),
        foundedYear: founded ? Number(founded.slice(1, 5)) || undefined : undefined,
        linkedinUrl: linkedInCompanyId ? `https://www.linkedin.com/company/${encodeURIComponent(linkedInCompanyId)}/` : "",
        managers,
        sourceUrl: `https://www.wikidata.org/wiki/${entity.id}`,
      };
    });
    const enriched = await Promise.all(companies.slice(0, 3).map(async (company) => {
      const site = company.website ? await researchOfficialSite(company.website) : null;
      if (!site) return { ...company, contactEmails: [] as SiteResearch["contactEmails"] };
      const managers = [...company.managers];
      for (const person of site.managers) {
        const match = managers.find(item => item.name.toLowerCase() === person.name.toLowerCase());
        if (match) {
          if (!match.linkedinUrl && person.linkedinUrl) match.linkedinUrl = person.linkedinUrl;
          if (!match.email && person.email) { match.email = person.email; match.emailSourceUrl = person.emailSourceUrl; }
        } else managers.push(person);
      }
      return { ...company, managers: managers.slice(0, 12), contactEmails: site.contactEmails };
    }));
    return NextResponse.json({ companies: enriched, researchLinks: await webResearch(parsed.data, region), source: "Wikidata + official company websites + public web search" });
  } catch {
    return NextResponse.json({ error: "Company lookup is temporarily unavailable. Try again in a moment." }, { status: 502 });
  }
}
