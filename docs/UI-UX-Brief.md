# FounderFlow — UI/UX Brief

**Version:** 1.0 · **Date:** 2026-12-11

## 1. Experience objective

Make the path from research to a reviewed outreach draft clear and calm. Distinguish source-linked facts, user-entered facts, generated copy, and missing information.

## 2. Information architecture

~~~text
Public landing
├── Sign in
├── Create account
└── About Author

Authenticated workspace
├── Overview
├── Discover Startups
│   ├── Research any company
│   ├── Directory search and filters
│   └── Add a startup
├── Saved Startups
├── Startup profile
├── Email Assistant
├── Outreach
├── CSV Import
├── Settings
└── About Author
~~~

## 3. Main screens

### Landing and authentication

- Landing explains discovery, sourced research, AI drafting, and manual Gmail review.
- Sign-in and registration forms provide inline validation and submission states.
- Registration requires a Gmail address, password, and confirmation.

### Discover Startups

- Research is visually separate from the directory and manual-entry form.
- Search accepts a company name or official website domain.
- Result cards group company facts, leadership, email contacts, and source links.
- Company-level contacts are separate from named executive email fields.
- Pitch founder prefills the selected person and company in the Email Assistant.
- Save to directory adds a result to the startup directory.

### Email Assistant

- Left column: recipient, company, purpose, tone, user context, sender preference.
- Right column: editable subject and message, save/copy controls, Gmail handoff.
- AI rationale and errors appear as notices.
- Gmail can open without a recipient so a verified address can be entered manually.

### Outreach and startup profile

- Outreach table shows company/recipient, subject, status, date, and edit/delete actions.
- Startup profile shows sourced facts, founder contacts, metrics, and sources.

### Settings, import, and About

- Settings shows registered/preferred Gmail identities and a test compose action.
- Import provides CSV parsing, preview, row errors, and an error-report download.
- About displays the author's GitHub avatar and public GitHub/LinkedIn links.

## 4. Visual and interaction system

- Light theme is default; Night Vision is a persistent user-controlled dark theme.
- Use consistent cards, badges, labels, helper text, and visible focus states.
- Primary actions use the purple accent; destructive actions use a distinct danger style.
- Buttons disable during requests and show concise progress labels.
- Success and error notices appear next to the relevant task.
- Public sources and external profiles open separately and are labeled.

## 5. Responsive behavior

- Desktop uses a narrow left navigation and flexible content region.
- Cards and two-column forms collapse to one column on small screens.
- Search inputs/actions wrap instead of overflowing.
- Tables can scroll horizontally on narrow screens.
- The fixed Night Vision control must not cover key form actions.

## 6. Accessibility and content

- Inputs require visible labels or accessible names.
- Icon-only actions need accessible labels.
- Status changes use text notices and must not rely only on color.
- Keyboard focus remains visible; workflows must be keyboard usable.
- Say “not listed” or “not found” rather than filling data gaps.
- Link sources beside claims; explain that AI output requires review.
- Never imply that Gmail sent an email.
