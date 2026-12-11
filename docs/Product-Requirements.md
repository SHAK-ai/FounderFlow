# FounderFlow — Product Requirements

**Version:** 1.0 · **Status:** As-built baseline · **Date:** 2026-12-11

## 1. Product summary

FounderFlow helps founders, operators, and students research companies and prepare thoughtful, sourced outreach. The primary path is:

1. Find a company in the directory, public research lookup, or an imported CSV.
2. Review company and leadership facts with source links.
3. Prefill a pitch or enter recipient details manually.
4. Generate an editable subject and message.
5. Save the draft and optionally open Gmail for review and manual sending.

## 2. Users and needs

- **Startup researcher:** needs searchable company details with traceable sources.
- **Founder/operator:** needs relevant outreach drafts without fabricated claims.
- **Workspace owner:** needs saved companies, draft history, CSV import, and account settings.

## 3. Product goals

- Reduce time from company discovery to a usable outreach draft.
- Make source quality and missing information visible.
- Keep outreach under the user's control.
- Support both structured directory records and public company research.

## 4. Requirements and acceptance criteria

| ID | Requirement | Acceptance criteria |
|---|---|---|
| PR-01 | Registration and login | A Gmail user registers, reaches the dashboard, and can sign in later. Invalid credentials show an error. |
| PR-02 | Company directory | An authenticated user can add, search, and filter records; founded year may be blank. |
| PR-03 | Company research | Search accepts a company name or domain; available facts, people, and source links are displayed. Empty results explain that sources returned no match. |
| PR-04 | Contact integrity | Only source-listed email addresses are displayed. A support address is not labeled as a CEO address without evidence tying it to that person. |
| PR-05 | Saved companies | Save toggles a record in the signed-in user's saved list and is reflected on the Saved page. |
| PR-06 | CSV import | A CSV with a name header is previewed; invalid URLs/years are reported; valid rows can be imported. |
| PR-07 | AI pitch | Given company and user-provided context, the app returns editable subject/body and rationale. Missing personal details are not invented. |
| PR-08 | Gmail handoff | With subject/body, Open in Gmail opens a compose view; recipient may be entered manually. No message is sent automatically. |
| PR-09 | Outreach history | Drafts can be saved, edited, status-tracked, and deleted by their owner. |
| PR-10 | Author and appearance | About Author links to the author's public GitHub and LinkedIn; Night Vision is user-controlled and persists locally. |

## 5. Trust behavior

- Generated text is a draft, not a verified statement.
- Users review recipient, sender account, subject, and body in Gmail.
- “Opened in Gmail” does not mean sent.
- Public source data can be stale or incomplete; results link to sources and request verification.
- Private/personal Gmail addresses are not guessed.

## 6. Out of scope for this release

- Sending/tracking email through Gmail APIs.
- Automated access to private LinkedIn data.
- Guaranteed executive email discovery for every company.
- Universal web search or a paid contact-data provider integration.
- Per-user ownership/isolation for startup, founder, and metric rows.
- Team accounts, roles, billing, or organization administration.

## 7. Proposed product metrics

These are proposed and are not currently reported as analytics:

- Signup completion rate.
- Company searches returning at least one sourced result.
- Search-to-pitch conversion.
- AI generation success/failure and latency.
- Draft save and Gmail handoff rates.
- Share of displayed contacts with a source URL.
