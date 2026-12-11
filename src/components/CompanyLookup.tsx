"use client";

import { useState } from "react";
import { ArrowRight, Building2, ExternalLink, LoaderCircle, Mail, Search, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";

type Manager = { id: string; name: string; role: string; description: string; linkedinUrl: string; email: string; emailSourceUrl?: string; sourceUrl: string };
type Company = {
  id: string; name: string; description: string; website: string; industry: string; country: string;
  headquarters: string; foundedYear?: number; linkedinUrl: string; managers: Manager[]; sourceUrl: string;
  contactEmails?: { email: string; sourceUrl: string }[]; sourceLabel?: string;
};
type ResearchLink = { title: string; url: string; snippet: string; source: string };

async function request(url: string, init?: RequestInit) {
  const response = await fetch(url, init);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed.");
  return data;
}

export default function CompanyLookup({ onSaved }: { onSaved: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("global");
  const [companies, setCompanies] = useState<Company[]>([]);
  const [researchLinks, setResearchLinks] = useState<ResearchLink[]>([]);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function search(event: React.FormEvent) {
    event.preventDefault();
    if (query.trim().length < 2) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const params = new URLSearchParams({ q: query.trim() });
      if (country !== "global") params.set("country", country);
      const result = await request(`/api/company-search?${params.toString()}`);
      setCompanies(result.companies ?? []);
      setResearchLinks(result.researchLinks ?? []);
      if (!result.companies?.length && !result.researchLinks?.length) setNotice("No matching public sources were found. Try the company website or include its country.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Company lookup failed.");
    } finally {
      setBusy(false);
    }
  }

  async function save(company: Company) {
    setSaving(company.id);
    setError("");
    try {
      const result = await request("/api/startups", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: company.name,
          description: company.description,
          website: company.website,
          industry: company.industry,
          country: company.country,
          city: company.headquarters,
          foundedYear: company.foundedYear,
          linkedinUrl: company.linkedinUrl,
          sourceUrl: company.sourceUrl,
          verificationStatus: "unverified",
          people: company.managers.map(({ name, role, linkedinUrl, email, sourceUrl }) => ({ name, role, linkedinUrl, email, sourceUrl })),
        }),
      });
      onSaved();
      setNotice(`${company.name} was added with its public research sources attached.`);
      return result.startup?.id as string | undefined;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save this company.");
    } finally {
      setSaving(null);
    }
  }

  function pitch(company: Company, manager: Manager) {
    sessionStorage.setItem("founderflow-pitch-prefill", JSON.stringify({
      company: company.name,
      description: company.description,
      industry: company.industry,
      recipientName: manager.name,
      recipientEmail: manager.email,
    }));
    router.push("/assistant");
  }

  return <section className="card company-lookup" aria-label="Search public company information">
    <div className="row between" style={{ alignItems: "flex-start", flexWrap: "wrap" }}>
      <div>
        <div className="row"><Building2 size={17} color="#5145e5"/><h2 className="h2" style={{ margin: 0 }}>Research any company</h2></div>
        <p className="muted" style={{ fontSize: 12, lineHeight: 1.6, margin: "8px 0 14px" }}>
          Search structured company records and the official company site for founders, leadership, and published business contacts. Each result links to its source.
        </p>
      </div>
      <span className="badge">Public data · Wikidata + official websites</span>
    </div>
    <form className="row company-search-form" onSubmit={search}>
      <input className="input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Company name or website, for example Stripe or example.pk" aria-label="Company name" minLength={2} maxLength={120}/>
      <select className="input company-region" value={country} onChange={(event) => setCountry(event.target.value)} aria-label="Search region"><option value="global">Global results</option><option value="pk">Pakistan</option></select>
      <button className="btn btn-primary" disabled={busy || query.trim().length < 2}>
        {busy ? <LoaderCircle className="spin" size={15}/> : <Search size={15}/>}{busy ? "Searching" : "Search companies"}
      </button>
    </form>
    {error && <div className="notice error" style={{ marginTop: 12 }}>{error}</div>}
    {notice && <div className="notice success" style={{ marginTop: 12 }}>{notice}</div>}
    {companies.length > 0 && <div className="company-results">
      {companies.map((company) => <article key={company.id} className="company-result">
        <div className="row between" style={{ alignItems: "flex-start" }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 16 }}>{company.name}</h3>
            <div className="muted" style={{ fontSize: 12, marginTop: 5 }}>{company.description || "No description listed by the source."}</div>
          </div>
          <a href={company.sourceUrl} target="_blank" rel="noreferrer" className="source-link">{company.sourceLabel || "Wikidata"} <ExternalLink size={12}/></a>
        </div>
        <div className="company-facts">
          <span><b>Industry</b>{company.industry || "Not listed"}</span>
          <span><b>Country / headquarters</b>{[company.headquarters, company.country].filter(Boolean).join(", ") || "Not listed"}</span>
          <span><b>Founded</b>{company.foundedYear || "Not listed"}</span>
          <span><b>Website</b>{company.website ? <a href={company.website} target="_blank" rel="noreferrer">Visit site <ExternalLink size={11}/></a> : "Not listed"}</span>
          <span><b>LinkedIn</b>{company.linkedinUrl ? <a href={company.linkedinUrl} target="_blank" rel="noreferrer">Company page <ExternalLink size={11}/></a> : "Not listed"}</span>
        </div>
        <div className="company-leadership">
          <b className="eyebrow">Founders and leadership listed by source</b>
          {company.managers.length ? company.managers.map((manager) => <div key={manager.id} className="row between manager-row">
            <div>
              <b style={{ fontSize: 13 }}>{manager.name}</b>
              <div className="muted" style={{ fontSize: 11, marginTop: 3 }}>{manager.role}{manager.description ? ` · ${manager.description}` : ""}</div>
              <div className="row manager-links">
                {manager.linkedinUrl ? <a href={manager.linkedinUrl} target="_blank" rel="noreferrer">LinkedIn <ExternalLink size={11}/></a> : <span className="muted">LinkedIn not listed</span>}
                {manager.email ? <a href={`mailto:${manager.email}`}><Mail size={11}/>{manager.email}</a> : <span className="muted">Public professional email not found</span>}
                {manager.emailSourceUrl && <a href={manager.emailSourceUrl} target="_blank" rel="noreferrer">Email source <ExternalLink size={11}/></a>}
                <a href={manager.sourceUrl} target="_blank" rel="noreferrer">Source <ExternalLink size={11}/></a>
              </div>
            </div>
            <button className="btn btn-primary" type="button" onClick={() => pitch(company, manager)}><Sparkles size={13}/> Pitch founder</button>
          </div>) : <p className="muted" style={{ fontSize: 12, marginBottom: 0 }}>No leadership names are listed in this record.</p>}
        </div>
        {!!company.contactEmails?.length && <div className="company-leadership">
          <b className="eyebrow">Public company contact emails</b>
          <div className="row manager-links">{company.contactEmails.map((contact) => <a key={`${contact.email}-${contact.sourceUrl}`} href={`mailto:${contact.email}`}><Mail size={11}/>{contact.email} <span className="muted">(company contact)</span></a>)}</div>
        </div>}
        <div className="row between" style={{ marginTop: 15, flexWrap: "wrap" }}>
          <span className="muted" style={{ fontSize: 11 }}>Details may be incomplete. Confirm each fact with the linked source before outreach.</span>
          <button className="btn" type="button" disabled={saving === company.id} onClick={() => save(company)}>{saving === company.id ? "Saving…" : "Save to directory"}<ArrowRight size={13}/></button>
        </div>
      </article>)}
    </div>}
    {!!researchLinks.length && <div className="company-leadership" style={{ marginTop: 18 }}>
      <b className="eyebrow">More public research sources</b>
      <p className="muted" style={{ fontSize: 12, lineHeight: 1.6, margin: "6px 0 10px" }}>Web results can help find local and international leadership pages. Check each source before using its details.</p>
      <div className="research-links">{researchLinks.map((item) => <article key={item.url} className="research-link">
        <a href={item.url} target="_blank" rel="noreferrer"><b>{item.title}</b> <ExternalLink size={11}/></a>
        <span className="badge">{item.source}</span>
        {!!item.snippet && <p className="muted" style={{ fontSize: 12, margin: "5px 0 0", lineHeight: 1.5 }}>{item.snippet}</p>}
      </article>)}</div>
    </div>}
    <p className="muted" style={{ fontSize: 11, margin: "13px 0 0" }}>
      Only professional addresses published by the company or a linked public record are shown. Private/personal Gmail addresses are not guessed. Local and smaller companies often publish a general contact email instead of executive emails. Web search is optional and requires APIFY_API_TOKEN on the server.
    </p>
  </section>;
}
