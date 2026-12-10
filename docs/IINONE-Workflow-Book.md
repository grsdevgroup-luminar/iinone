---
title: "IINONE — The System Workflow Book"
subtitle: "How a certification body runs from first enquiry to certificate and beyond: the business, the words, the roles, the rules, the calculations"
date: "December 2026"
---

# How to read this book

This book explains IINONE for anyone: a new employee, an auditor, a sales person, a developer, an investor or a client. You do not need to know anything about ISO certification or software to follow it.

The chapters build on each other:

| Chapter | What you learn | Read it if you… |
|---|---|---|
| 1. The business | What a certification body does and why IINONE exists | are new to the industry |
| 2. Glossary | Every word the system uses, what it means, with an example | meet a word you do not know |
| 3. Roles | The eight people-types, what each may do, how they hand work to each other | need to know "who does what" |
| 4. ISO/IEC 17021-1 | The rulebook behind everything, and how the system enforces it | wonder why the system refuses something |
| 5. Architecture | How the software is built and how one click travels through it | are technical, or curious |
| 6. The lifecycle step by step | Every stage in order, what must exist before the next can start | need the sequence |
| 7. Calculations | Every formula: mandays, sampling, fees, tax, dates, pipeline, payouts | need to check a number |
| 8. Worked examples | Three stories walked through the screens: who clicks which button where, what the system checks, with real numbers | want to see it all together, or learn the system |
| 9. Quick reference | Cheat-sheets, status lists, common error messages | need a fast answer |

All numbers in the worked examples were produced by running IINONE's own calculation engine, so they match what the screens will show.

```{=openxml}
<w:p><w:r><w:br w:type="page"/></w:r></w:p>
```

# 1. The business: what this system is for

## 1.1 The problem in one paragraph

Companies want to prove to customers, governments and partners that they run their business well: that their product quality is controlled (ISO 9001), that they protect the environment (ISO 14001), that their workers are safe (ISO 45001), that their food is safe (ISO 22000), that their information is secure (ISO/IEC 27001) or that their IT services are well managed (ISO/IEC 20000-1). They cannot simply claim it. An independent organisation must come in, examine them, and issue a certificate. That organisation is called a **certification body**.

## 1.2 What a certification body does

A certification body (for example the demo body "GRS" in the system) sells, plans and performs **audits** of client companies, and then decides whether to issue a certificate. The certificate lasts **three years**. During those three years the body must come back at least once a year (**surveillance**). Before the three years end, it performs a bigger **recertification** audit to renew the certificate.

The certification body itself is checked by an **accreditation body** (a national authority). The accreditation body checks that the certification body follows the international standard **ISO/IEC 17021-1**. If the certification body breaks those rules, it can lose its accreditation and its certificates become worthless.

```
 Accreditation body (national authority)
        │  checks against ISO/IEC 17021-1
        ▼
 Certification body (uses IINONE)        ◄── this is the IINONE customer ("tenant")
        │  audits against ISO 9001, 14001, 45001, 22000, 27001, 20000-1
        ▼
 Client organisation (a factory, a bank, a software firm…)
        │  receives a certificate, valid 3 years
        ▼
 The client's own customers trust the certificate
```

## 1.3 What IINONE is

IINONE is a **lead-to-certificate system** for certification bodies. In plain words, it is the one place where a certification body:

1. Finds and tracks potential clients (sales pipeline).
2. Collects the client's application.
3. Reviews the application and decides whether it can take the job.
4. Calculates how many auditor-days the audit needs (the **manday engine**) and builds a three-year plan (the **audit programme**, APR).
5. Turns that into a price and a **proposal**.
6. Once the client accepts, creates invoices and chases payment.
7. Plans the audits, appoints competent auditors, agrees an audit plan with the client.
8. Records the audit, its findings (problems found), and the client's corrections.
9. Has an independent person review the audit (**technical review**) and another independent person take the **certification decision**.
10. Issues the certificate, schedules surveillance and recertification, and notifies everyone at the right time.
11. Handles appeals and complaints, staff competence, and staff payments.

And it does all of this while **enforcing ISO/IEC 17021-1** at every step, so the body cannot accidentally break the rules.

## 1.4 Why it exists (the purpose)

Most certification bodies run on spreadsheets, email and Word templates. That fails in predictable ways:

| What goes wrong without a system | How IINONE prevents it |
|---|---|
| An auditor reviews their own audit (a serious 17021 violation) | The system refuses: anyone on the audit team is blocked from technical review and decision |
| Audit days are guessed, not calculated from the IAF tables | The manday engine computes them from the official tables and shows every step |
| Surveillance date is missed, the certificate becomes invalid | All dates are derived from the decision date and the system sends notices 6, 3 and 1 months and 1 week ahead |
| A certificate is issued while a major problem is still open | The system blocks "Grant certification" until every major finding is closed |
| Invoices don't match the quoted price | Invoices are copied line by line from the accepted proposal |
| A client is chased for money already paid | Payment status is computed from the payments; a paid invoice stops being chased automatically |
| Nobody knows whose desk a file is on | Each stage names the roles and people who can move it, and emails them |

## 1.5 Who pays for IINONE

IINONE is **multi-tenant software as a service (SaaS)**. Many certification bodies use the same installation; each one is a separate **tenant** whose data never mixes with another's. The company that runs IINONE (the **platform operator**) has a separate console (`/platform`) to see all tenants, usage and money, and to suspend or support accounts.

```{=openxml}
<w:p><w:r><w:br w:type="page"/></w:r></w:p>
```

# 2. Glossary: every word explained

Words are grouped by topic. Each has its meaning and an example.

## 2.1 The industry

| Word | Meaning | Example |
|---|---|---|
| **ISO** | International Organization for Standardization. Publishes the standards. | "ISO 9001" is a standard published by ISO. |
| **Standard / Scheme** | The rulebook a client is audited against. IINONE supports six. | ISO 9001 (quality), ISO 14001 (environment), ISO 45001 (health & safety), ISO 22000 (food safety), ISO/IEC 27001 (information security), ISO/IEC 20000-1 (IT services). |
| **Management system** | The way a company organises itself to meet a standard: policies, procedures, records, responsibilities. | A factory's quality manual, its inspection records and its complaint log together form its quality management system (QMS). |
| **QMS / EMS / OHSMS / FSMS / ISMS / ITSMS** | Short names for the management system of each standard. | QMS = Quality Management System (ISO 9001). FSMS = Food Safety Management System (ISO 22000). |
| **Certification body (CB)** | The organisation that audits clients and issues certificates. The IINONE tenant. | GRS, the demo body. |
| **Accreditation body (AB)** | The authority that checks the certification body. | A national accreditation board. Its name and number are printed on every certificate. |
| **ISO/IEC 17021-1** | The standard for certification bodies themselves: how they must be impartial, competent and consistent. | "§9.5" in an error message means clause 9.5 of this standard. |
| **IAF** | International Accreditation Forum. Publishes **Mandatory Documents (MD)** that make 17021 more precise. | IAF MD 5 tells you how many audit days a 120-person company needs. |
| **IAF MD 1** | Rules for **multi-site** clients (sampling sites). | A company with 10 branches does not need every branch visited every time. |
| **IAF MD 2** | Rules for transferring and for **IAF codes** (industry sectors). | |
| **IAF MD 5** | Rules and **tables for audit duration** (mandays). | 120 employees, ISO 9001 → 7 days. |
| **IAF MD 11** | Rules for auditing several standards together (**integrated** audits). | ISO 9001 + ISO 14001 audited together can be up to 20% shorter. |
| **IAF MD 22** | Audit-duration rules for ISO 45001. | |
| **IAF code (sector)** | A number from 1 to 39 that names an industry. Auditors must be qualified for the client's code. | IAF 4 = Textiles; IAF 3 = Food products; IAF 33 = Information technology. |
| **Impartiality** | Being fair and free from conflicts of interest. The most important principle of 17021. | An auditor who used to work as the client's consultant cannot audit that client. |
| **Competence** | Proven knowledge and skill to do a job, backed by records (training, witness assessments, evaluations). | An auditor must be recorded as competent for ISO 22000 before leading a food-safety audit. |

## 2.2 People and accounts

| Word | Meaning | Example |
|---|---|---|
| **Tenant / Body** | One certification body's private space in IINONE. Identified by a **slug**. | GRS with slug `grs`; its public enquiry page is `/grs/enquire`. |
| **Slug** | The short name in a web address. | `grs` |
| **Staff** | Anyone in the body with a role other than Client. | Sara (sales), Kamal (auditor). |
| **Client user** | A person at the client company who logs into the **portal**. | Anwar at Meghna Textiles. |
| **Portal** | The client's side of IINONE: their applications, audit plans, findings, certificate, invoices. | Anwar fills the application and answers findings in the portal. |
| **Role** | A permission bundle. One person may hold several. | Farhana holds Scheme Manager. |
| **Platform operator / Super admin** | The company running IINONE. Not a tenant user; named only in the server's environment file. | Logs in and lands on `/platform`. |
| **Impersonation ("sign in as")** | The operator logs in as a tenant user to help them. Always written to that tenant's audit trail. | Support reproduces a user's problem. |
| **Session** | A login. Stored in the database and a secure cookie. | "Sign out everywhere" deletes all sessions of a person. |

## 2.3 The client and the file

| Word | Meaning | Example |
|---|---|---|
| **Organisation** | The client company. | Meghna Textiles Ltd. |
| **Site** | A physical location of the organisation, with address and headcount. Types: **Head office**, **Satellite**, **Temporary**. | Head office in Bogura (80 people), mill in Sherpur (40 people), a temporary harvest camp (15 people). |
| **Head office** | The central site. Exactly one. Visited on every audit. | |
| **Satellite** | A permanent extra site under the same management system. Counted and sampled. | A branch office. |
| **Temporary site** | A short-lived site (construction project, installation). Not counted, not sampled. | A road-building site. |
| **Single-site / Multi-site** | Not a setting you choose: a client is multi-site automatically when it has at least one satellite. | Add a satellite → pricing, planning and certificate change on their own. |
| **Headcount / Effective personnel** | Number of people doing work in scope. Effective personnel adjusts for part-timers and non-scope staff, and must be justified. | 200 payroll, but 40 are part-time half days → effective 180, "40 part-time at 50%". |
| **Certification cycle (cycle)** | The **main file** in IINONE: one client, one set of standards, from lead to certificate and through its three-year life. Has a reference number and a **state**. | "Meghna Textiles – ISO 9001" cycle. |
| **State** | Where the cycle stands now. Sixteen states (Chapter 6). | `STAGE2` shown as "Stage 2 audit". |
| **Transition** | A move from one state to another, done by pressing an action button. Guarded by rules. | "Grant certification" moves DECISION → CERTIFIED. |
| **Guard** | A rule checked before a transition is allowed. If it fails, the button is disabled and the reason is shown with a link to where it is fixed. | "2 major non-conformity(ies) still open. Close them before proceeding." |
| **Scope (statement)** | The exact activities the certificate covers. | "Design and manufacture of knitted garments." |
| **Audit log** | Append-only record of everything done on a cycle: who, what, when, from which state to which. | "Proposal v2 accepted — Sara — 12 Feb 2026". |
| **Snapshot** | A frozen copy of an important document at a moment (proposal sent, certificate issued), so later edits cannot change history. | The proposal as the client saw it on 3 Feb. |

## 2.4 Sales

| Word | Meaning | Example |
|---|---|---|
| **Lead** | A possible client who has shown interest. The first state of a cycle. | A company fills the public enquiry form. |
| **Pipeline / Board** | Columns (stages) that leads move across, like a Kanban board. | New enquiry → Contacted → Qualified → Quote discussed → Converted / Lost. |
| **Pipeline stage** | A column, with a **probability**, a **WIP limit** and a **stale-after** number of days. | "Qualified": 45%, max 12 cards, stale after 21 days. |
| **Probability** | How likely a lead in that column is to become business. | 45% |
| **Estimated value** | Expected revenue of the lead. | USD 15,540 |
| **Weighted value / Forecast** | Estimated value × probability. Sum over open columns = forecast. | 15,540 × 45% = 6,993 |
| **WIP limit** | Work-in-progress limit: max cards a column should hold. Over it, the column is flagged. | 13 leads in "Qualified" when the limit is 12. |
| **Stale** | A lead that sat in a column too long, or whose next promised action date has passed. | "9 days overdue". |
| **Next action** | The date the salesperson promised to do something next. | "Call back on 20 Jan". |
| **Booking link** | A public page where prospects book a call or meeting. | `/grs/book/intro-call` |
| **Appointment** | A calendar entry: introductory call, meeting, site visit, opening meeting, closing meeting, review meeting. | Opening meeting on day 1 of Stage 2. |
| **Convert** | Turn a lead into an application. | "Convert to application". |

## 2.5 Application and programme

| Word | Meaning | Example |
|---|---|---|
| **Application** | The form the client fills with company details, sites, scope, standards. Once **submitted**, it is frozen and its scope and standards are copied onto the cycle. | Anwar submits the ISO 9001 application in the portal. |
| **Application review** | A recorded check that the body understands the request, is accredited for it, has competent auditors and enough time. | Result: Approved, Refused or Pending. |
| **Form template** | A form definition stored in the database and editable in Settings. Standard ones: application, audit plan, audit report. | Admin adds a question "Do you export to the EU?". |
| **Impartiality risk (assessment)** | A recorded risk to fairness on this client, with likelihood, impact and treatment. At least one must exist before contracting. | "Our auditor Kamal's cousin works in their HR — Treatment: exclude Kamal." |
| **Declaration (of relationship)** | A staff member declares a past or present link with a client. It blocks them from that client until a **cooling-off** date passes (or forever). | Tanvir consulted for Delta Systems until 2025 → blocked until 2027. |
| **Manday** | One auditor working one day. The unit for audit time and price. | "8 mandays" = 1 auditor for 8 days, or 2 auditors for 4 days. |
| **Audit programme (APR)** | The three-year plan: how many mandays for Stage 1, Stage 2, each surveillance, and recertification, with the full calculation trail and the fee inputs. Versioned. **Draft → Approved**. An approved APR is frozen; editing creates the next version. | APR v1 approved by Farhana. |
| **Derivation** | The step-by-step working of the manday calculation, each step citing its rule. | "Base 7 → +15% complex processes → 8.05 → rounded 8". |
| **Adjustment** | A named ± percentage the scheme manager ticks, from IAF MD 5 §9. | "Interpreters required +20%", "Highly automated −5%". |
| **Override** | A manual replacement of a computed number. Needs a justification and is warned about. | "Stage 2 = 6 days — client added a second production line". |
| **Verified table** | A duration table that the body has signed off against its controlled copy of the IAF document. Unverified tables still compute but warn. | |

## 2.6 Proposal and money

| Word | Meaning | Example |
|---|---|---|
| **Proposal** | The priced offer, generated from the approved APR. Versioned. Statuses: Draft, Sent, Accepted, Declined, Superseded. Has a **valid-until** date (default 60 days). | Proposal v1, total USD 15,539.88. |
| **Superseded** | An older proposal automatically replaced when a newer one is sent. Cannot be accepted any more. | v1 becomes Superseded when v2 is sent. |
| **Fee schedule** | The five priced visits of a three-year cycle: Stage 1, Stage 2, Surveillance 1, Surveillance 2, Recertification. | |
| **Day rate** | Price of one audit manday. | USD 550 (default). |
| **Travel day rate / days** | Price and number of travel days per visit. | 1 day at USD 275. |
| **Expenses per visit** | Flat travel & subsistence per visit. | USD 400. |
| **Application fee / Certificate fee / Annual fee** | One-off and yearly fees. | 500 / 300 / 200. |
| **Annual increase (indexation)** | Percentage the rates rise each following year. | 5% → year 2 rate 577.50. |
| **Invoice** | A bill. Lifecycle stored: **Draft, Issued, Void**. Payment status computed: **Issued, Part paid, Paid, Overdue**. | INV for "Year 1 — Stage 2 audit". |
| **Credit note** | A negative invoice that cancels all or part of an invoice. | Client overcharged USD 200 → credit note −200. |
| **Payment** | Money received against an invoice: bank transfer, card, cheque, cash, or credit-note offset. | USD 2,000 by bank transfer. |
| **Balance** | Total − paid. | 4,830 − 2,000 = 2,830. |
| **Dunning** | Automatic payment reminders: 7 days before due, on due date, 7, 30 and 60 days after. | |
| **Ageing** | Grouping unpaid money by how late it is: Not yet due, 1–30, 31–60, 60+ days. | |
| **Receivables** | Money owed to the body. Billed, settled, outstanding, overdue. | |
| **Base currency / FX rate** | The organisation's accounting currency and the frozen exchange rate. | Invoice in USD, base BDT. |
| **Payment terms** | Days from issue to due. Default 30. | Issued 20 Mar → due 19 Apr. |

## 2.7 Audits

| Word | Meaning | Example |
|---|---|---|
| **Audit / Visit / Audit event** | One audit occurrence with a type, team, days, sites, findings and report. | Stage 2 audit, 5.5 mandays. |
| **Stage 1** | First audit: checks documents and readiness. No formal client-agreed plan needed. | Auditor reviews the quality manual. |
| **Stage 2** | Main audit: checks the system works in practice. Must come after Stage 1. | Auditor interviews staff, samples records. |
| **Surveillance** | Yearly check-up audit during the 3 years. | Surveillance 1 within 12 months of Stage 2. |
| **Recertification** | Full re-audit before expiry to renew for another 3 years. | |
| **Special / short-notice audit** | Extra audit, e.g. after a complaint or to verify a fix. | |
| **Audit team** | People appointed to a visit: **Team leader**, **Auditor**, **Technical expert**, **Observer**. | Kamal (team leader), Nadia (auditor). |
| **Team leader** | Leads the audit and answers for the report. Required before Stage 1 can start and before any audit is reported complete. | |
| **Technical expert** | Brings sector knowledge but is not a qualified auditor. | A food technologist on an ISO 22000 audit. |
| **Observer** | Watches to learn. Not paid, brings no competence. | A trainee auditor. |
| **Audit plan** | The per-visit plan (dates, team, sites) sent to the client to **agree**. Statuses: Not needed (Stage 1), Plan not sent, Awaiting client agreement, Client objected, Plan agreed. | Anwar clicks "Agree" in the portal. |
| **Audit day** | One logged day of auditing on a date and site, in quarter-day steps. | 3 Mar 2026, Head office, 1 day. |
| **Sample / Sampled sites** | The sites a multi-site visit covers. Head office always, plus √(number of satellites). | |
| **Audit report** | The form the team submits after the visit. Required before the cycle moves on. | |
| **Conclusion / Recommendation** | The team leader's summary and recommendation (certify or not). | |
| **Finding** | Something the auditor recorded. Types: **Major NC**, **Minor NC**, **OFI**. Reference like S2-03. | S2-01 Minor: "Calibration record missing for gauge #4". |
| **Non-conformity (NC)** | A requirement of the standard is not met. | |
| **Major NC** | A serious failure; the system is not working for that requirement. Blocks certification until closed. Default 60 days to fix. | No internal audits were done at all. |
| **Minor NC** | An isolated lapse. Can remain open at decision only if the client's correction plan has been **verified**. Default 90 days to fix. | One training record missing. |
| **OFI** | Opportunity for improvement. Advice, no action required. | "Consider digitising the maintenance log." |
| **Correction** | Immediate fix of the problem. | Record the missing calibration. |
| **Root cause** | Why it happened. | No calibration schedule existed. |
| **Corrective action** | What stops it happening again. | Introduce a calibration schedule with reminders. |
| **Finding states** | Open → Response submitted (by client) → Evidence verified → Closed (by auditor). | |

## 2.8 Review, decision, certificate

| Word | Meaning | Example |
|---|---|---|
| **Review** | A recorded judgement with outcome Approved/Refused/Pending. Four types: **Application review**, **Primary review**, **Technical review**, **Certification decision**. The latest of each type counts. | |
| **Primary review** | Optional internal review by an auditor or scheme manager. | |
| **Technical review** | An independent competent person checks the audit was done properly and the report supports the recommendation. Must not have been on the audit team. | Tanvir reviews Kamal's audit. |
| **Certification decision** | The formal decision to grant, refuse, suspend, restore or withdraw. Must be taken by someone who neither audited nor did the technical review. | Rashed decides. |
| **Certificate** | The issued document: number, standards, scope, issue date, expiry date (3 years), version, status: **Active, Suspended, Withdrawn, Expired**. Multi-site certificates carry an **annex** of all permanent sites. | `GRS/QM/2026/0007`. |
| **Suspension** | Certificate temporarily invalid (e.g. surveillance not done, major NC). Must be resolved within 6 months. | |
| **Withdrawal** | Certificate cancelled for good. | |
| **Expiry** | End of the 3-year validity. Can be restored within 6 months by completing recertification. | |
| **Appeal** | The client asks the body to reconsider a decision. Reference `APL-2026-001`. | Client appeals a refusal. |
| **Complaint** | Anyone's dissatisfaction, about the body or about a certified client. Reference `CMP-2026-001`. | A customer complains about a certified factory's product. |

## 2.9 Staff management

| Word | Meaning | Example |
|---|---|---|
| **Competence record** | Induction, training, witness assessment, performance evaluation. | Witness assessment on 10 May 2026, Satisfactory. |
| **Witness assessment** | A senior assessor watches an auditor audit and rates them. Required at intervals. | |
| **IAF allocation** | Permission for a person to **Audit** or **Review/decide** a given standard in a given IAF code, optionally expiring. | Kamal: ISO 9001 × IAF 4 × Audit. |
| **Competence flags** | Red/amber warnings: induction missing, never witnessed, evaluation overdue, no IAF codes… Standing: In order, Due soon, Action needed. | |
| **Earning / Payout line** | Money the body owes staff: audit days, review fee, commission, expense, adjustment. Statuses: Pending approval → Approved → Paid (or Void). | Kamal: 2.75 days × 150 = 412.50. |
| **Commission** | Percentage to the salesperson on cash actually received. | 5% of 2,000 = 100. |
| **Work board / Worklist** | Each person's list of files waiting on them. | |
| **Hand-off email** | Automatic email to the people who can take the next step after a transition. | "Meghna Textiles is now at Technical review — you can act". |
| **Sweep** | An hourly background job: dunning, audit notices, certificate expiry. | |

```{=openxml}
<w:p><w:r><w:br w:type="page"/></w:r></w:p>
```

# 3. Roles: who does what and how they connect

## 3.1 The eight roles

| Role | Code | Real-world job | Main things they do in IINONE |
|---|---|---|---|
| **Business Development** | SALES | Sales / account manager | Pipeline, leads, booking, convert lead, issue/send proposal, record acceptance, invoices, payments; earns commission |
| **Application Reviewer** | APP_REVIEWER | Office/technical staff | Application review, accept or return application, draft APR, record impartiality risk |
| **Scheme Manager** | SCHEME_MANAGER | Head of a standard/programme | Everything the app reviewer does + **approve APR**, decline applications, plan audits, appoint teams, start Stage 1, sign off duration tables, close surveillance, handle cases |
| **Auditor / Team Leader** | AUDITOR | Auditor | Log audit days, raise findings, verify/close findings, submit audit report, report audit complete, move Stage 1 → Stage 2 → Technical review |
| **Technical Reviewer** | TECHNICAL_REVIEWER | Independent reviewer | Record technical review; pass to decision or return to audit team |
| **Certification Decision Maker** | DECISION_MAKER | Independent decision maker | Grant/refuse certification, grant recertification, suspend, lift suspension, withdraw, close surveillance; decide appeals |
| **Certification Administrator** | ADMIN | Office manager / admin | Settings, people, fee book, billing, invoices; can convert leads, record acceptance, plan audits, open surveillance/recert, manage cases |
| **Client** | CLIENT | Person at the client company | Portal only: fill and submit application, accept/decline proposal, agree/object to audit plans, respond to findings, upload files, edit own sites, see invoices and certificate |

One person can hold several roles (a small body may have one person as both Scheme Manager and Admin). But the **impartiality rules apply to the person, not the role**: whoever audited cannot review or decide, whatever roles they hold.

## 3.2 Demo people (seeded tenant "grs", password `password`)

| Person | Role | Email |
|---|---|---|
| Imran | Certification Administrator | imran@grs.example |
| Sara | Business Development | sara@grs.example |
| Farhana | Scheme Manager | farhana@grs.example |
| Kamal | Auditor | kamal@grs.example |
| Tanvir | Technical Reviewer | tanvir@grs.example |
| Rashed | Certification Decision Maker | rashed@grs.example |
| Anwar | Client — Meghna Textiles (lead) | anwar@meghnatex.example |
| Shirin | Client — Bengal Agro (mid-cycle) | shirin@bengalagro.example |
| Rifat | Client — Delta Systems (certified) | rifat@deltasystems.example |

## 3.3 How the roles hand the file to each other

The cycle is like a baton passed in a relay race. Each state names which roles may move it forward. After each move, the system emails the people who can take the next step (except people blocked by impartiality and the person who just moved it).

```
 CLIENT ──► SALES ──► APP REVIEWER ──► SCHEME MANAGER ──► SALES ──► CLIENT
 enquiry   lead &    application      approves APR,       proposal   accepts
           convert   review, draft    plans audits,       sent       proposal
                     APR, risk        appoints team
                                            │
                                            ▼
                         AUDITOR (team leader) ◄──── CLIENT agrees audit plan,
                         Stage 1, Stage 2,            answers findings
                         findings, reports
                                            │
                                            ▼
                         TECHNICAL REVIEWER (not on the audit team)
                                            │
                                            ▼
                         DECISION MAKER (not auditor, not technical reviewer)
                                            │
                                            ▼
                         CERTIFIED ──► SCHEME MANAGER / ADMIN opens surveillance
                                       and recertification every year
                         ADMIN / SALES: invoices and payments throughout
```

## 3.4 The "three different people" rule

For every certification, at least **three independent people** are involved:

1. **The auditor(s)** — collect evidence.
2. **The technical reviewer** — not on the audit team; checks the audit.
3. **The decision maker** — neither on the audit team nor the technical reviewer; decides.

Example: if Kamal audits, Kamal cannot press "Technical review passed". If Tanvir records the technical review, Tanvir cannot press "Grant certification". If Rashed was added to the Stage 2 team as an observer, Rashed is also blocked from deciding — any team role counts.

## 3.5 Permission matrix for cycle actions

| Action (transition) | From → To | Who can press it |
|---|---|---|
| Convert to application | Lead → Application | Sales, Admin |
| Mark lost | Lead → Refused | Sales, Admin |
| Submit application | Application → Application review | Client, Sales, Admin |
| Accept application | Application review → APR | App reviewer, Scheme manager |
| Return for more information | Application review → Application | App reviewer, Scheme manager |
| Decline application | Application review → Refused | Scheme manager |
| Issue proposal | APR → Proposal | Scheme manager, Sales |
| Record acceptance | Proposal → Contracted | Sales, Admin (happens automatically when the proposal is accepted, including by the client) |
| Proposal declined | Proposal → Refused | Sales |
| Start Stage 1 | Contracted → Stage 1 | Scheme manager, Admin |
| Stage 1 complete, proceed to Stage 2 | Stage 1 → Stage 2 | Auditor, Scheme manager |
| Submit for technical review | Stage 2 → Technical review | Auditor, Scheme manager |
| Technical review passed | Technical review → Decision | Technical reviewer |
| Return to audit team | Technical review → Stage 2 | Technical reviewer |
| Grant certification | Decision → Certified | Decision maker |
| Refuse certification | Decision → Refused | Decision maker |
| Open surveillance audit | Certified → Surveillance | Scheme manager, Admin |
| Open recertification | Certified → Recertification | Scheme manager, Admin |
| Close surveillance | Surveillance → Certified | Decision maker, Scheme manager |
| Grant recertification | Recertification → Certified | Decision maker |
| Do not recertify | Recertification → Withdrawn | Decision maker |
| Suspend certificate | Certified/Surveillance → Suspended | Decision maker |
| Lift suspension | Suspended → Certified | Decision maker |
| Withdraw certificate | Certified/Suspended → Withdrawn | Decision maker |

## 3.6 Other permissions

| Action | Who |
|---|---|
| Draft / edit APR | App reviewer, Scheme manager |
| Approve APR | Scheme manager only |
| Draft proposal | Scheme manager, Sales |
| Send / accept / decline proposal | Sales, Admin (client can accept/decline in portal) |
| Record impartiality risk | App reviewer, Scheme manager |
| Plan an audit visit | Scheme manager, Admin |
| Appoint / remove audit team | Scheme manager, Admin |
| Log audit days | Scheme manager, Admin, Auditor |
| Record client's agreement to plan (by email/phone) | Scheme manager, Admin, Auditor |
| Raise / verify / close findings | Auditor, Scheme manager |
| Report audit complete | Auditor, Scheme manager |
| Record application review | App reviewer, Scheme manager |
| Record primary review | Auditor, Scheme manager |
| Record technical review | Technical reviewer |
| Record decision | Decision maker |
| Invoices and payments | Admin, Sales |
| Edit settings, people, fee book, billing | Admin |
| Sign off duration tables | Admin, Scheme manager |
| View settings | Any staff |
| Register, validate, assign appeals/complaints | Scheme manager, Admin |
| Decide appeals/complaints | Scheme manager, Decision maker, Admin (if independent) |

## 3.7 What the client can do in the portal

The client sees only their own organisation's cycles. They can:

- Fill in and **submit the application** (the only form a client may edit).
- **Accept or decline** a sent proposal (acceptance moves the cycle to Contracted automatically).
- **Agree or object** to each audit plan.
- **Respond to findings** with correction, root cause and corrective action. A client response can only move a finding to "Response submitted"; only the auditor can verify or close it.
- Update organisation details and sites (until the APR is approved — then sites are locked).
- Upload and delete files, see invoices, appointments, milestones and the certificate.
- Raise complaints or appeals (portal channel).

## 3.8 Roles that sit outside a tenant

- **Platform operator (super admin)**: named only by email in the server's environment settings, never in the database, so no tenant mistake can promote someone to see all tenants. Sees `/platform`. Every support action (suspend body, reset link, sign out everywhere, impersonate) is written into that tenant's audit trail.
- **The public**: can submit an enquiry (`/grs/enquire`), book a call (`/grs/book/<link>`), pay an invoice through a pay link, and submit a complaint via a public form.

```{=openxml}
<w:p><w:r><w:br w:type="page"/></w:r></w:p>
```

# 4. ISO/IEC 17021-1: what it is, why it is needed, how IINONE maintains it

## 4.1 What it is

ISO/IEC 17021-1 ("Conformity assessment — Requirements for bodies providing audit and certification of management systems") is the international rulebook a certification body must follow to be accredited. It answers: How must audits be planned? Who may audit? Who may decide? How are certificates kept valid? How are complaints handled?

Note: the user-facing name is often shortened to "17021". The full designation is ISO/IEC 17021-1:2015.

## 4.2 Why it is needed

1. **Trust.** A certificate is only worth something if the market believes it was earned fairly. 17021 is what makes certificates from different bodies comparable.
2. **Accreditation.** Without following 17021, the body loses accreditation, and every certificate it issued loses value. That is the body's entire business.
3. **Legal and commercial exposure.** Governments and large buyers require accredited certificates in tenders. A wrongly issued certificate can mean lawsuits and reputational damage.
4. **Consistency.** Two clients of the same size and risk should get the same audit time and the same rigour. The IAF documents make that measurable.

## 4.3 The five pillars of 17021 and how IINONE enforces each

The key design choice: **rules are enforced at the transition, not left to a checkbox.** A guard runs every time someone presses an action button. If a rule is broken, the button is blocked and the reason (with the clause number) is shown along with a link to the tab where it can be fixed.

### Pillar 1 — Impartiality (§5.2)

| Rule | How IINONE enforces it |
|---|---|
| Impartiality risks must be identified and treated for each client (§5.2) | "Record acceptance" (Proposal → Contracted) is blocked until at least one impartiality risk is recorded on the cycle |
| Staff with a relationship to a client must be kept away (§5.2.2) | Staff record **declarations**. A live declaration blocks appointing that person to the audit team, and blocks them from reviewing or deciding. Optional cooling-off date; no date = blocked forever |
| Auditors may not review or decide on their own audit (§9.5) | Anyone on any audit team of the cycle is blocked from technical review and decision |
| The decision maker may not be the technical reviewer (§9.5) | The technical reviewer is blocked from the decision |
| Same independence for suspension, withdrawal, restoration and refusal (§9.5.1.1) | All of those actions run the same impartiality check |
| Appeals/complaints handled by uninvolved people (§9.7.2, §9.7.7, §9.8.9) | Anyone who audited, reviewed, decided or is named in the complaint is blocked from handling or deciding it |

### Pillar 2 — Competence (§7.1, §7.2, Annex A; IAF MD 2)

| Rule | How IINONE enforces it |
|---|---|
| Auditors must be competent in the standard | Appointing a Team leader or Auditor fails if the person is not recorded as competent for every standard in the cycle |
| The team as a whole must cover the client's IAF codes | Reporting an audit complete fails unless the team leader/auditors/technical experts together hold live IAF allocations for every standard × client code |
| Reviewers/decision makers must be competent for the code | Pressing a review or decision transition checks the person's review allocations |
| Competence must be monitored (witness, evaluation) | Competence flags: red/amber for missing induction, never witnessed, witness overdue, evaluation overdue, expired records, no IAF codes, allocations expiring within 60 days |

### Pillar 3 — The audit process (§9.1–9.4)

| Rule | How IINONE enforces it |
|---|---|
| Application review before accepting work (§9.1.2) | "Accept application" needs an approved application review |
| Audit time determined by IAF MD 5 (§9.1.4) | The manday engine; overrides need justification and warn when more than 30% below calculated |
| An audit programme for the full cycle (§9.1.3) | APR with Stage 1, Stage 2, surveillance, recertification mandays; must be approved by the scheme manager |
| A team with a named leader (§9.2.2) | "Start Stage 1" and "Report complete" need a team leader |
| An audit plan communicated and agreed with the client in advance (§9.2.3) | For every visit except Stage 1, reporting complete needs the plan sent **and** agreed (in the portal, or recorded "how agreed"). Changing the team after the plan is sent requires reopening the plan (§9.2.3.5) |
| Stage 2 follows Stage 1 (§9.3.1) | Stage 2 cannot start before Stage 1 ended, nor be reported before Stage 1 |
| Every audit ends in a report (§9.4.8) | A visit counts only when reported complete and its report form is submitted |
| NCs need correction, root cause and corrective action (§9.4.9–9.4.10) | A Major/Minor cannot be closed without all three |
| The client proposes, the body verifies (§9.4.5) | Client responses can only reach "Response submitted" |

### Pillar 4 — The decision (§9.5)

| Rule | How IINONE enforces it |
|---|---|
| Decision based on the reviewed audit | "Grant certification" requires an approved technical review and a recorded approved decision |
| No open majors | Blocked while any Major is not Closed |
| Minors may stay open only with an accepted plan (§9.5.2 c) | Blocked while any Minor is Open or only Response submitted |
| A Stage 2 major not verified within 6 months → new Stage 2 (§9.5.3.2) | Blocked if a Stage 2 major closed (or is still open) more than 6 months after Stage 2 ended |
| No decision over an open appeal (§9.7) | Blocked while any appeal on the cycle is not closed |
| Decision documented | A Decision review must be recorded; for recertification it must postdate the recertification audit report |

### Pillar 5 — Maintaining certification (§9.6) and complaints (§9.7, §9.8)

| Rule | How IINONE enforces it |
|---|---|
| Surveillance at least yearly, first within 12 months of Stage 2 (§9.6.2) | Dates derived from Stage 2 end; notices emailed 6, 3, 1 months and 1 week ahead |
| Surveillance with a major needs an independent decision (§9.6.1) | "Close surveillance" blocked until an independent decision is recorded after the report |
| Recertification completed before expiry (§9.6.3) | Due date shown as expiry − 3 months; expiry sweep marks certificates Expired and emails the client |
| Expired certificate restorable only within 6 months (§9.6.3.2.5) | "Grant recertification" blocked more than 6 months after expiry |
| Recertification extends from old expiry (§9.6.3.2.3) | New expiry = old expiry + 36 months, not decision date + 36 |
| Suspension resolved within 6 months (§9.6.5.3) | "Lift suspension" refused after 6 months suspended; must withdraw or reduce scope |
| An expired certificate cannot be revived by lifting suspension | Blocked; start a new application |
| Appeals/complaints recorded, investigated, decided, formally closed (§9.7, §9.8) | Case lifecycle with independence checks, corrective action for upheld cases, referral to the client when a complaint is about them, disclosure decision |
| Accreditation shown on documents (§8.3) | Every proposal, invoice, certificate, email prints "Accredited by … to ISO/IEC 17021-1" from settings |

## 4.4 Evidence the system keeps for the accreditation assessor

When the accreditation body visits, it samples files. IINONE gives them:

- The **audit log** of every cycle (append-only: who, what, when, from/to state).
- **Snapshots** of proposals as sent and certificates as issued.
- The **APR derivation** with every rule cited (e.g. "IAF MD 1:2018 §9.1.2 — sample √3 = 2 — Mill, Sherpur, Cold store, Rajshahi").
- **Deterministic site sampling**: the same estate and history always produce the same sample, so "why this site?" has an answer.
- Review records with reviewer and date; team records; plan agreement records with how it was agreed.
- Competence files and IAF allocations per person.
- People who appear in the trail cannot be deleted, only deactivated (roles removed), so the trail always points to a real person.

```{=openxml}
<w:p><w:r><w:br w:type="page"/></w:r></w:p>
```

# 5. Architecture: how the software is built and how a click travels

## 5.1 The three parts

| Part | Folder | Technology | Responsibility |
|---|---|---|---|
| Web app | `apps/web` | Next.js (App Router) | Screens. No database access. Pages call the API; forms are server actions that send to the API. |
| API | `apps/api` | NestJS + Prisma + PostgreSQL | Owns the database, permissions, side effects (emails, certificates, invoices), hourly sweeps. |
| Core | `packages/core` | Pure TypeScript, no input/output | All business rules: workflow state machine, manday engine, fees, invoices, dunning, schedule, pipeline, competence, cases, payouts. Tested with `node --test`. |

Putting the rules in a pure core means they can be tested without a browser or database, and the API and web app always agree.

## 5.2 How one click travels

Example: Rashed presses **Grant certification**.

```
1. Browser  ──► Web app (Next.js) server action
2. Web app  ──► API  POST /api/cycles/:id/transition  (with Rashed's session cookie)
3. API SessionGuard: is there a valid session? Is the route staff-only? (yes)
4. API opens a tenant-scoped database client: every query is confined to GRS
5. Load the cycle with its forms, APRs, proposals, audits, team, findings,
   reviews, risks, certificate, cases
6. Core workflow.check(): role allowed? guards pass?
     impartiality → open appeal → open majors → minors have plan →
     6-month rule → technical review approved → decision recorded
7. API extra checks: declared relationship? IAF review competence?
8. ONE database transaction:
     a. move state DECISION → CERTIFIED only if still DECISION (stops double clicks)
     b. issue certificate: number, scope, issue date = office's today,
        expiry = +36 months; set decision date on the cycle; snapshot it
     c. write audit log "Moved to CERTIFIED"
9. After commit: hand-off email to whoever can act next
10. Web app re-renders: header shows Certified, certificate tab shows the number
```

## 5.3 Multi-tenancy (keeping bodies apart)

- Every table has a path to a `bodyId` (for example `Finding → AuditEvent → Cycle → bodyId`).
- Every query behind a session goes through a **scoped** client that adds "and belongs to this body" automatically. A foreign id returns "not found" (404), so you cannot even learn that another body's record exists.
- Password hashes and uploaded file bytes are never returned unless explicitly requested.
- Every API route requires a session and is **staff-only unless marked** as client-allowed or public. Forgetting a marker fails closed (denies access).

## 5.4 Background jobs (sweeps)

Every hour (and one minute after start-up), for each active body:

| Sweep | What it does | Safety |
|---|---|---|
| Dunning | Sends the next due payment reminder | One reminder per invoice per step (database unique key) |
| Audit notices | Emails the client 6 months, 3 months, 1 month, 1 week before surveillance/recert/expiry | One notice per step per due date |
| Certificate expiry | Marks certificates past expiry as Expired, emails the client with the restore-by date | Conditional update: logged once even if two servers run |

## 5.5 Email

All outgoing email goes through an outbox. Without an email provider key, links (e.g. set-password links) are kept in the outbox and shown in the app, so the whole flow works on an empty configuration.

```{=openxml}
<w:p><w:r><w:br w:type="page"/></w:r></w:p>
```

# 6. The lifecycle, step by step

## 6.1 The sixteen states

```
MAIN PATH
LEAD → APPLICATION → APPLICATION_REVIEW → APR → PROPOSAL → CONTRACTED
     → STAGE1 → STAGE2 → TECHNICAL_REVIEW → DECISION → CERTIFIED

AFTER CERTIFICATION (loops for three years and beyond)
CERTIFIED ⇄ SURVEILLANCE        (yearly)
CERTIFIED ⇄ RECERTIFICATION     (before expiry)
CERTIFIED / SURVEILLANCE → SUSPENDED → CERTIFIED (lift) or WITHDRAWN

BACKWARD MOVES
APPLICATION_REVIEW → APPLICATION        (return for more information)
TECHNICAL_REVIEW   → STAGE2             (return to audit team)

DEAD ENDS
REFUSED   (lost lead, declined application, declined proposal, refused certification)
WITHDRAWN (certificate cancelled, or not recertified)
```

## 6.2 The dependency chain (what must exist before what)

Each row cannot happen until everything above it has happened.

| # | Step | Needs (dependency) | Produces |
|---|---|---|---|
| 1 | Lead created (staff, public enquiry or booking) | Organisation name | Organisation, one **head office** site from "Employees", cycle in LEAD, yearly sequential reference, pipeline card |
| 2 | Convert to application | Lead | Cycle in APPLICATION |
| 3 | Application form filled and **submitted** | Application template | Frozen form; scope and standards copied to cycle |
| 4 | Submit application | Submitted form | APPLICATION_REVIEW |
| 5 | Application review recorded **Approved** | State = APPLICATION_REVIEW | Review record |
| 6 | Accept application | Approved application review | APR state |
| 7 | Sites completed (add satellites/temporary) | Organisation | Site list (locked once APR approved) |
| 8 | APR drafted | Standards, sites, shifts, adjustments, fee inputs, configured tables | Derivation + fee inputs, APR vN Draft |
| 9 | APR approved | Draft with > 0 mandays; scheme manager | Frozen APR; sites locked |
| 10 | Issue proposal | Approved APR | PROPOSAL state; proposal vN Draft with total & valid-until |
| 11 | Proposal sent | Draft proposal | Older versions superseded; snapshot of what was quoted |
| 12 | Impartiality risk recorded | — | Risk record |
| 13 | Proposal accepted (by staff or client), within validity | Sent proposal, not expired | **Five draft invoices**; automatic move to CONTRACTED **if** a risk exists; Stage 1 visit auto-planned |
| 14 | Stage 1 team with a team leader | Planned Stage 1 visit; competent, conflict-free people | Team |
| 15 | Start Stage 1 | Stage 1 visit + team leader | STAGE1 |
| 16 | Stage 1 days logged, findings raised, report submitted, reported complete | Team leader, IAF coverage | Completed Stage 1 |
| 17 | Proceed to Stage 2 | Stage 1 complete + reported; no open Stage 1 majors | STAGE2; Stage 2 visit auto-planned |
| 18 | Stage 2 plan sent and agreed | Team appointed (team then frozen) | Plan agreed |
| 19 | Stage 2 done, findings, report submitted, reported complete | Plan agreed; Stage 1 complete; dates after Stage 1 | Completed Stage 2 |
| 20 | Submit for technical review | Stage 2 complete + reported, dated after Stage 1 | TECHNICAL_REVIEW |
| 21 | Technical review recorded Approved | Reviewer not on any audit team; competent | Review record |
| 22 | Technical review passed | No open majors; approved technical review | DECISION |
| 23 | Decision recorded Approved | Not audit team, not technical reviewer | Decision record |
| 24 | Grant certification | All decision guards (Chapter 4, Pillar 4) | CERTIFIED; certificate; expiry; surveillance programme |
| 25 | Open surveillance (yearly) | Certified | SURVEILLANCE; new surveillance visit planned |
| 26 | Close surveillance | Visit complete + reported; no open majors; independent decision if it raised a major | Back to CERTIFIED |
| 27 | Open recertification | Certified | RECERTIFICATION; visit planned |
| 28 | Grant recertification | Same as decision + within 6 months of expiry + decision after the recert report | CERTIFIED; certificate version +1; expiry = old expiry + 36 months |

## 6.3 Each stage in detail

### Stage A — LEAD (Sales)

**Purpose:** find and qualify potential clients.

Leads come in three ways: staff create them, a prospect fills the public enquiry form, or a prospect books a call through a booking link. All three create the same things: the organisation, a head office site sized from the "Employees" field (so every client starts single-site), a cycle in LEAD with a reference number, and a card in the first pipeline column.

The salesperson moves the card through the board columns (New enquiry 10% → Contacted 25% → Qualified 45% → Quote discussed 70% → Converted / Lost). The board shows count, value, weighted value, over-limit and stale counts per column.

**Exit:** "Convert to application" (→ APPLICATION) or "Mark lost" (→ REFUSED; record why — lost reasons are the honest input to pricing).

### Stage B — APPLICATION (Client, or Sales on their behalf)

**Purpose:** get the formal request with facts.

The client is invited to the portal (a single-use set-password link) and fills in the application form: legal details, sites and headcounts, scope, standards, shifts. Saving keeps a draft. **Submitting** freezes it and copies scope and standards onto the cycle.

**Exit:** "Submit application" — blocked until the form is submitted.

### Stage C — APPLICATION_REVIEW (App reviewer / Scheme manager)

**Purpose:** decide whether the body can and should take the job (§9.1.2): is it accredited for this scope and IAF code? Are competent auditors available? Is anything unclear?

**Exits:** "Accept application" (needs an approved application review), "Return for more information" (back to the client), or "Decline application" (scheme manager only → REFUSED).

### Stage D — APR (App reviewer drafts, Scheme manager approves)

**Purpose:** size and plan the three-year audit programme. The manday engine (Chapter 7) runs on the organisation's real sites and the body's configured tables. The reviewer picks adjustments, shifts, integration, effective personnel, overrides and fee inputs. Each save updates the draft. The scheme manager approves. An approved APR is frozen; any change opens version N+1. Sites are locked from approval onward.

**Exit:** "Issue proposal" — needs an approved APR.

### Stage E — PROPOSAL (Sales)

**Purpose:** offer a price and get agreement. The proposal is generated from the latest approved APR: five fee rows, total, valid-until (default 60 days). When **sent**, older versions are superseded and a snapshot is frozen. When **accepted** (by Sales/Admin or by the client in the portal):

1. Acceptance is refused if past the valid-until date (issue a new version).
2. Five **draft invoices** are created, one per fee row, copied line by line.
3. The system tries to move the cycle to CONTRACTED. If no impartiality risk is recorded yet, it stays at PROPOSAL and the header says why.

**Exits:** "Record acceptance" (→ CONTRACTED) or "Proposal declined" (→ REFUSED).

### Stage F — CONTRACTED (Scheme manager / Admin)

**Purpose:** the deal is signed; prepare Stage 1. On entering CONTRACTED a Stage 1 visit is planned automatically, sized from the APR, with sites sampled. The scheme manager appoints the team (competence and conflict checked for each person).

**Exit:** "Start Stage 1" — needs a Stage 1 visit with a team leader.

### Stage G — STAGE 1 (Auditor)

**Purpose:** check readiness and documentation. No client-agreed plan needed (the standard's own exception). The team logs audit days (quarter-day steps, up to 10 per date, at the client's own sites), raises findings (S1-01, S1-02…), submits the audit report form, and reports the audit complete (actual start/end default to the logged days; end cannot be in the future).

**Exit:** "Stage 1 complete, proceed to Stage 2" — Stage 1 completed and reported; no open Stage 1 majors. Entering STAGE2 auto-plans the Stage 2 visit.

### Stage H — STAGE 2 (Auditor)

**Purpose:** the main audit. Now the **audit plan** matters: the plan (dates, team, sites) is submitted and emailed to the client, who agrees or objects in the portal (or staff record how agreement was obtained, e.g. "by email from the MD, 3 November"). Once sent, the team is frozen; changing it means reopening the plan and getting agreement again.

Findings are raised (S2-01…). Majors get a due date 60 days out, minors 90 days (configurable). The client responds with correction, root cause and corrective action; the auditor verifies and closes.

**Exit:** "Submit for technical review" — Stage 2 completed and reported, not dated before Stage 1 ended.

### Stage I — TECHNICAL_REVIEW (Technical reviewer)

**Purpose:** an independent competent person checks the audit and report. The reviewer records a Technical review (Approved/Refused).

**Exits:** "Technical review passed" (needs: reviewer not on any audit team; no open majors; latest technical review Approved) or "Return to audit team" (→ STAGE2; no second Stage 2 visit is created, the existing one is reused).

### Stage J — DECISION (Decision maker)

**Purpose:** the formal certification decision. The decision maker records a Decision review, then presses "Grant certification". Guards, in order:

1. Not on the audit team, not the technical reviewer.
2. No open appeal.
3. No open majors.
4. No minor still Open or only "Response submitted".
5. No Stage 2 major verified later than 6 months after Stage 2 ended.
6. Technical review approved.
7. Decision recorded as approved.

**Exits:** "Grant certification" (→ CERTIFIED) or "Refuse certification" (→ REFUSED).

### Stage K — CERTIFIED (the resting state)

The certificate is issued with number `<PREFIX>/<STANDARD CODE>/<YEAR>/<SEQUENCE>` (standard codes: QM = ISO 9001, EM = 14001, OH = 45001, FS = 22000, IS = 27001, TS = 20000-1; first standard on the cycle), e.g. `GRS/QM/2026/0007`, issue date = office's today, expiry = issue + 36 months. The cycle's decision date and expiry are set. Multi-site certificates carry an annex of all permanent sites. The surveillance programme is computed (Chapter 7.6) and the notice sweep starts counting down.

**Exits:** "Open surveillance audit", "Open recertification", "Suspend certificate", "Withdraw certificate".

### Stage L — SURVEILLANCE (yearly)

Opening it plans a **new** surveillance visit (last year's completed visit cannot close this year's). Same audit flow: team, plan agreed, days, findings, report, complete.

**Exit:** "Close surveillance" (→ CERTIFIED) — visit reported; no open majors; if it raised any major, an independent decision recorded after the report. Or "Suspend certificate".

### Stage M — RECERTIFICATION (year 3)

A recertification visit is planned. On "Grant recertification": all decision guards, plus must be within 6 months of expiry, plus the decision must be recorded after the recertification report. The certificate is reissued as the next version, Active, with new expiry = old expiry + 36 months; scope and standards are re-read from the cycle.

**Exits:** "Grant recertification" (→ CERTIFIED) or "Do not recertify" (→ WITHDRAWN).

### Stage N — SUSPENDED and WITHDRAWN

Suspending sets the certificate to Suspended (unless already Expired). Lifting needs an impartial decision maker, no open majors, the certificate not expired, and no more than 6 months suspended; otherwise withdraw. Withdrawn is final.

## 6.4 Things that run alongside the lifecycle

| Feature | Starts when | Runs until |
|---|---|---|
| Invoices & dunning | Proposal accepted (drafts); admin issues them | Paid or void |
| Appointments | Any time (calls, meetings, opening/closing meetings) | Completed/cancelled |
| Audit notices to client | Cycle has a decision date | Each due item passes |
| Certificate expiry sweep | Certificate exists | Recertified, withdrawn |
| Appeals & complaints | Anyone raises one | Formally closed |
| Competence monitoring | Person holds auditor/reviewer/decision role | Always |
| Payouts | Visit completed / review recorded / payment received | Paid |

## 6.5 Appeals and complaints lifecycle

```
RECEIVED ──validate──► INVESTIGATING ──decide──► DECIDED ──close──► CLOSED
    └──────── not valid (with reasons) ──────────► DECIDED
```

Outcomes: Upheld, Partly upheld, Not upheld, Not valid. Closing requires: a decision; corrective action if upheld; for a complaint about a certified client, a referral to that client; for a complaint, a decision whether it may be made public. An open appeal blocks any certification decision on that cycle.

```{=openxml}
<w:p><w:r><w:br w:type="page"/></w:r></w:p>
```

# 7. Calculations

Every formula below is taken from `packages/core`. Rounding rules matter, so they are stated each time.

## 7.1 Audit time (mandays) for one standard

The engine processes steps in this exact order:

**Step 1 — Headcount.** Add the employees of all **permanent** sites (head office + satellites). Temporary sites are ignored. If an *effective personnel* figure is given **with a justification**, it replaces the headcount; without justification it is ignored and a warning is shown.

**Step 2 — Table lookup (base days).** Find the first band in the standard's IAF table whose "up to" is ≥ the headcount. Above the last band, add the table's "beyond ceiling" step (e.g. +1 day per 2,200 people for QMS).

ISO 9001 (QMS) table excerpt:

| Employees up to | 5 | 10 | 15 | 25 | 45 | 65 | 85 | 125 | 175 | 275 | 425 | 625 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Days | 1.5 | 2 | 2.5 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |

ISO 22000 (FSMS) table excerpt:

| Employees up to | 19 | 49 | 79 | 125 | 175 | 275 | 425 | 625 |
|---|---|---|---|---|---|---|---|---|
| Days | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 4.5 | 5 |

**Step 3 — HACCP (ISO 22000 only).** +0.5 day for each HACCP study beyond the first.

**Step 4 — Multi-site addition.** If there are satellites:
- sample size y = ⌈√(number of satellites)⌉
- choose the sample: least-visited first, then largest, then by id
- each sampled satellite adds max(0.5, its own table days × 0.5)

**Step 5 — Shifts.** If more than one shift and the shifts are **not** identical: + min(30%, (shifts − 1) × 10%).

**Step 6 — Increases.** Sum all ticked positive adjustments and apply once: value × (1 + sum%).

**Step 7 — Reductions.** Sum all ticked negative adjustments, **capped at −30%** (IAF MD 5 §9.1.4). If more was requested, a warning says it was capped.

**Step 8 — Round** to the nearest half day (minimum 1 day).

The adjustment catalogue:

| Code | Meaning | % |
|---|---|---|
| MATURE_SYSTEM | Mature system, certified > 3 years | −10 |
| PRIOR_KNOWLEDGE | Body already audits the client to another standard | −10 |
| REPETITIVE | Highly repetitive / low-complexity processes | −10 |
| AUTOMATION | High degree of automation | −5 |
| SMALL_SITE | Small physical site relative to headcount | −5 |
| SIMPLE_TEMP_STAFF | Large share of staff doing simple identical tasks | −10 |
| REMOTE_ICT | Portion audited remotely (IAF MD 4) | −10 |
| COMPLEX_LOGISTICS | Complicated logistics / multiple buildings | +10 |
| LANGUAGES | Interpreters required | +20 |
| LARGE_SITE | Very large site for the headcount | +10 |
| REGULATED | Highly regulated / high legal load | +15 |
| COMPLEX_PROCESSES | Many unique or complex processes | +15 |
| DESIGN_ACTIVITY | Design & development in scope | +10 |

## 7.2 Several standards together (integrated audits)

1. Compute each standard on its own (7.1).
2. Add them up.
3. If the client runs an **integrated** management system: reduce by the integration percent (default 20%, IAF MD 11 §6.3).
4. The result may not be shorter than the largest single standard; if it is, it is raised to it (with a warning).
5. Round to half a day, minimum 1.

## 7.3 Splitting into stages

From the initial total *T*:

| Stage | Formula | Rounding |
|---|---|---|
| Stage 1 | T × 30% | nearest 0.5 |
| Stage 2 | T − Stage 1 | nearest 0.5 |
| Surveillance (each) | T × 1/3 | nearest 0.5, minimum 1 |
| Recertification | T × 2/3 | nearest 0.5, minimum 1 |

**Overrides** are applied last. Each needs a justification and a value ≥ 0.5 days, otherwise it is ignored. Overriding TOTAL re-splits the stages. A TOTAL override more than 30% below the computed figure raises a warning.

## 7.4 Which sites each visit covers

Head office: always. Satellites: ⌈m × √x⌉, where x = number of satellites and m is:

| Visit | m |
|---|---|
| Stage 1, Stage 2, Special | 1.0 |
| Surveillance | 0.6 |
| Recertification | 0.8 |

Selection order: head office → satellites by (times already visited, fewest first) → (employees, most first) → id. This rotates the sample so the whole estate is seen across the cycle, and is deterministic (same inputs → same answer).

## 7.5 Fees (the proposal)

Five rows: Year 1 Stage 1, Year 1 Stage 2, Year 2 Surveillance 1, Year 3 Surveillance 2, Year 3 Recertification.

For each row in year *y*, index = (1 + annual increase %)^(y − 1):

| Line | Quantity × unit | When |
|---|---|---|
| Audit time | stage mandays × (day rate × index) | every row |
| Travel time | travel days × (travel day rate × index) | every row, if travel days > 0 |
| Travel & subsistence | 1 × expenses per visit (not indexed) | every row, if > 0 |
| Application & review fee | 1 × application fee | Stage 1 only |
| Certificate issue | 1 × certificate fee | Stage 2 only |
| Annual maintenance fee | 1 × annual fee | once per calendar year, not on Stage 1 (so year 3 charges it once even with two visits) |

All money is rounded to cents, half away from zero. Default fee book: day rate 550, travel day rate 275, 1 travel day, 400 expenses, other fees 0, 0% increase, currency USD.

## 7.6 Dates

| Date | Formula |
|---|---|
| Certificate issue / decision date | the office's calendar date when "Grant certification" is pressed |
| Expiry | decision date + 36 months |
| Surveillance 1 due | Stage 2 end date + 12 months (decision date if no Stage 2 date) |
| Surveillance 2 due | Stage 2 end date + 24 months |
| Recertification must be complete by | expiry − 3 months |
| Status of a due item | overdue if past; "due soon" if ≤ 60 days; otherwise scheduled |
| Audit notices to client | 6 months, 3 months, 1 month, 1 week before each due date (only the latest due step is sent) |
| Renewed expiry after recertification | old expiry + 36 months |
| Restore window after expiry | expiry + 6 months |
| Suspension limit | 6 months from suspension |
| Stage 2 major verification limit | Stage 2 end + 6 months |
| Finding due date | raise date + 60 days (Major) or + 90 days (Minor); OFI none |
| Proposal valid until | creation date + 60 days |
| Invoice due date | issue date + 30 days |

## 7.7 Invoices, tax and status

- Line amount = qty × unit (rounded to cents). Never stored, always derived.
- Subtotal = sum of line amounts.
- Tax is grouped **per rate**: for each rate, tax = (sum of line amounts at that rate) × rate, rounded once. This avoids 1–2 cent drift.
- Total = subtotal + tax. Paid = sum of payments. Balance = total − paid.
- Base total = total × frozen FX rate.

Status, checked in this order:

1. Void → **Void**. 2. Draft or no issue date → **Draft**. 3. Credit note (negative total) → **Issued**. 4. Balance ≤ 0.005 → **Paid**. 5. Past due date → **Overdue** (even if part-paid: a late invoice is a collections problem). 6. Some payment → **Part paid**. 7. Otherwise **Issued**.

**Credit note:** the invoice's lines with negative quantities (unit prices stay positive). Issuing it posts an "offset" payment against the parent invoice.

**Receivables:** credit notes are excluded from the totals (their effect is already in the parent's "paid"). Billed = sum of totals; Settled = sum paid; Outstanding = sum of balances; Overdue = balances of overdue invoices.

**Ageing buckets** (days past due): Not yet due (0), 1–30, 31–60, 60+.

## 7.8 Dunning (payment reminders)

| Step | When (relative to due date) | Tone |
|---|---|---|
| BEFORE_7 | 7 days before | notice |
| ON_DUE | on the due date | notice |
| AFTER_7 | 7 days after | chase |
| AFTER_30 | 30 days after | chase |
| AFTER_60 | 60 days after — final notice | final |

Rules: only Issued, Overdue, Part-paid invoices are chased. Only the **most advanced** due step is sent, and never a step earlier than one already sent (no "final notice, then polite reminder"). A payment that makes the invoice Paid simply ends the sequence. Offsets can be configured per body; malformed settings fall back to the defaults.

## 7.9 Sales pipeline arithmetic

- Weighted value = round(estimated value × stage probability ÷ 100).
- Column value = sum of estimated values; column weighted = sum of weighted values.
- Forecast = sum of weighted values of **open** columns only. Won money is revenue, not pipeline.
- Over limit = WIP limit > 0 and count > WIP limit.
- Stale = next action date passed, or days in column > stale-after.
- Won/lost cards disappear from the board 60 days after they entered that column.

## 7.10 Staff payouts

- **Audit days:** for each completed visit, the team days (logged, or planned mandays if none logged) are split evenly among paid team members (team leader, auditor, technical expert; observers are not paid). Line = share × person's audit-day rate.
- **Review fee:** each technical review and decision earns the reviewer's review fee. The application review is office work (not paid per review).
- **Commission:** on each payment actually received (not credit-note offsets), the cycle owner earns commission % × amount, in the invoice currency.
- Each line has a unique source key, so running accruals twice creates nothing new. A person with no rate earns no line until a rate is set.
- Statuses: Pending → Approved → Paid; Void possible from Pending/Approved. Paid is final (correct with an adjustment). Totals are per currency (never adding taka to dollars).

## 7.11 Competence standing

- Red: induction missing; auditor never witnessed or witness overdue; evaluation overdue; a record expired (unless renewed).
- Amber: witness/evaluation/record due within 60 days; no performance evaluation yet; no IAF codes for auditing/review; IAF allocations expiring within 60 days.
- Standing: any red → **Action needed**; any amber → **Due soon**; none → **In order**.

```{=openxml}
<w:p><w:r><w:br w:type="page"/></w:r></w:p>
```

# 8. Worked examples: walking through the system

Each example below is a click-by-click tour of IINONE. Every step tells you five things:

::: {.step}
- **Who:** the person and role doing the step.
- **Where:** the screen, menu and section, written as a path, e.g. *Registers › Certifications › Meghna Textiles › Overview tab*.
- **Click:** the exact buttons, shown like `Grant certification`.
- **System checks:** what IINONE requires or verifies before letting the step happen (the approvals and the 17021 guards).
- **Result:** what the system creates and the state of the cycle afterwards.
:::

All numbers were produced by IINONE's own calculation engine, so they match the screens.

## 8.1 Where things are on screen

**Staff side (left menu).**

| Menu group | Items | Used for |
|---|---|---|
| Work | My work · Reviews · Appeals & complaints | Your own worklist; reviews and decisions waiting on you; cases |
| Registers | Certifications · Clients · Audits · Findings · Diary · Competence | Every cycle, client, visit, finding, appointment and staff competence file |
| Commercial | Pipeline · Receivables · Payouts | Sales board; money owed to the body; money the body owes staff |
| Configuration | Templates · Settings | Forms; body details, people, fee book, schemes, workflow |

**Inside a certification file** (open it from *Registers › Certifications*, from *Pipeline*, or from *My work*):

| Part | What is there |
|---|---|
| **Header** | Reference, state, open-majors badge, the lifecycle stepper, and the **action bar**: "Waiting on *role* · *people*" and one button per move you are allowed to make. A blocked button shows the reason and a link to the tab where it is fixed. |
| **Overview** tab | Scope, Sites (`Add site`), Impartiality risk register (`Record risk`), Reviews and decisions (`Record review`), Appeals and complaints, Audit trail |
| **Documents** tab | Application form, audit plan and audit report forms (`Start`, then submit), files from the client, issued records |
| **Audit programme** tab | The APR workbench: sites, standards, duration factors, overrides, rates, fee schedule, derivation; `Save draft`, `Save as new version`, `Approve programme`; version history |
| **Proposal** tab | `Draft proposal` / `New version`, `Mark as sent`, `Client accepted`, `Client declined`, `Print / save PDF` |
| **Invoices** tab | Billed / Settled / Outstanding / Overdue; `Generate from fee schedule`; each invoice: `Issue invoice`, email, payment link, `Credit note`, `Record payment`, void |
| **Audits & findings** tab | One panel per visit: sampled sites, Audit team (`Appoint`), audit days, Audit plan with the client (`Write plan`, "How the client agreed"), findings (`Raise`; status + `Save`), Conclusion (`Write report`, `Report audit complete`) |
| **Certificate** tab | Certificate, annex of sites, "What keeps it in force" (surveillance and recertification dates) |

**Client side (portal menu):** Overview · Application · Audits · Findings · Appointments · Documents · Invoices · Appeals & complaints · Your organisation.

**Hand-offs.** After every move the action bar changes to "Waiting on …" the next role, and those people get an email and see the file in *Work › My work* (reviewers and decision makers also in *Work › Reviews*).

## Example 1 — Meghna Textiles: a single-site ISO 9001 certification

**Cast:** [Sara]{.who .sales} (Business Development), [Anwar]{.who .client} (Client), [Farhana]{.who .scheme} (Scheme Manager), [Kamal]{.who .auditor} (Auditor / Team Leader), [Tanvir]{.who .tech} (Technical Reviewer), [Rashed]{.who .decision} (Decision Maker), [Imran]{.who .admin} (Certification Administrator).

**Facts:** Meghna Textiles Ltd, one factory, 120 employees, knitted garments, IAF code 4 (Textiles). They want ISO 9001.

### Step 1 — The enquiry becomes a lead

::: {.step}
- **Who:** [Anwar]{.who .client} (public, no login), then [Sara]{.who .sales} (Business Development).
- **Where:** Anwar: the public page `/grs/enquire`. Sara: *Commercial › Pipeline*.
- **Click:** Anwar fills the enquiry form (120 employees) and submits. Sara drags the card from **New enquiry** to **Contacted**, then **Qualified**, and on the card sets *Estimated value* USD 15,540 and *Next action* 20 Jan "send application". (Staff can also create a lead themselves with `New lead` › `Create lead` on the Pipeline or Certifications page.)
- **System checks:** only an organisation name is required.
- **Result:** organisation created; one **head office** site with 120 people; a cycle with a yearly reference number in state **Lead**; a card on the board. The Qualified column shows weighted value round(15,540 × 45%) = **6,993**. If Sara does nothing until 29 Jan the card shows "9 days overdue" and counts as stale.
:::

### Step 2 — Convert to application and invite the client

::: {.step}
- **Who:** [Sara]{.who .sales}.
- **Where:** open the card (or *Registers › Certifications › Meghna Textiles*) → header action bar. Then *Registers › Clients › Meghna Textiles*.
- **Click:** `Convert to application` in the action bar. On the client page: `Invite to the portal`.
- **System checks:** role must be Business Development or Admin.
- **Result:** state **Application in progress**; action bar now says *Waiting on Client*. Anwar receives a single-use set-password link (if no email provider is configured, the link is kept in the outbox and shown in the app).
:::

### Step 3 — The client submits the application

::: {.step}
- **Who:** [Anwar]{.who .client}.
- **Where:** Portal › **Application**.
- **Click:** fills legal details, scope "Design and manufacture of knitted garments", standard ISO 9001, one shift; saves drafts as he goes; then `Submit application`.
- **System checks:** the form must be complete enough to submit (it is the only form a client may edit).
- **Result:** the form is frozen; scope and standard are copied onto the cycle ("Scope and standards taken from the application" in the audit trail); the cycle moves **automatically** to **Application under review**. Farhana gets a hand-off email.
:::

### Step 4 — Application review and acceptance

::: {.step}
- **Who:** [Farhana]{.who .scheme} (an Application Reviewer could also do this).
- **Where:** the cycle → **Overview** tab › *Reviews and decisions*; then the header action bar.
- **Click:** `Record review` with type *Application review*, outcome **Approved**, note "Accredited for ISO 9001 in IAF 4; Kamal competent". Then `Accept application`.
- **System checks:** "Accept application" stays blocked until an **approved** application review exists (§9.1.2). Alternatives in the bar: `Return for more information` (back to the client) or `Decline application` (Scheme Manager only → Refused).
- **Result:** state **Audit programme (APR)**.
:::

### Step 5 — Build and approve the audit programme (APR)

::: {.step}
- **Who:** [Farhana]{.who .scheme}.
- **Where:** the cycle → **Audit programme** tab.
- **Click:** in *Sites, personnel and shifts* check the head office (120); in *Standards in scope* ISO 9001; in *Duration factors* tick "High number of unique or complex processes" (+15%); in *Rates* enter the fee inputs below; `Save draft`; read the *Derivation*; then `Approve programme`.
- **System checks:** the draft must have more than 0 mandays; only a **Scheme Manager** can approve; the derivation warns if a duration table is unverified (sign it off in *Settings › Schemes*).
- **Result:** APR v1 **Approved** and frozen; any later change needs `Save as new version`. The organisation's sites are now **locked**.
:::

The derivation shown on the tab:

| Step | Rule | From | To |
|---|---|---|---|
| 120 employees across 1 site | IAF MD 5:2019 Table QMS (band ≤125) | 0 | 7 |
| Increases: complex processes +15% | IAF MD 5 §9.1.2 | 7 | 8.05 |
| Rounded to nearest half day | Quoting policy | 8.05 | **8** |

Stage split from T = 8:

| Stage | Working | Mandays |
|---|---|---|
| Stage 1 | 8 × 0.30 = 2.4 → nearest 0.5 | **2.5** |
| Stage 2 | 8 − 2.5 | **5.5** |
| Surveillance (each) | 8 ÷ 3 = 2.667 → 0.5 | **2.5** |
| Recertification | 8 × 2/3 = 5.333 → 0.5 | **5.5** |

Fee inputs: day rate 550, travel 1 day × 275, expenses 400, application fee 500, certificate fee 300, annual fee 200, annual increase 5%.

### Step 6 — Issue and send the proposal

::: {.step}
- **Who:** [Sara]{.who .sales}.
- **Where:** header action bar, then the **Proposal** tab.
- **Click:** `Issue proposal` (action bar). On the Proposal tab: `Draft proposal`, check it, `Print / save PDF` if needed, then `Mark as sent`.
- **System checks:** "Issue proposal" needs an **approved** APR. Sending supersedes any older version.
- **Result:** state **Proposal issued**; proposal v1 **Sent**, valid for 60 days; a snapshot of exactly what was quoted is frozen.
:::

| Row | Lines | Total (USD) |
|---|---|---|
| Year 1 — Stage 1 | Audit 2.5 × 550 = 1,375; Travel 1 × 275; T&S 400; Application fee 500 | **2,550.00** |
| Year 1 — Stage 2 | Audit 5.5 × 550 = 3,025; Travel 275; T&S 400; Certificate 300; Annual 200 | **4,200.00** |
| Year 2 — Surveillance 1 | Audit 2.5 × 577.50 = 1,443.75; Travel 1 × 288.75; T&S 400; Annual 200 | **2,332.50** |
| Year 3 — Surveillance 2 | Audit 2.5 × 606.38 = 1,515.94; Travel 303.19; T&S 400; Annual 200 | **2,419.13** |
| Year 3 — Recertification | Audit 5.5 × 606.38 = 3,335.06; Travel 303.19; T&S 400 (annual already charged in year 3) | **4,038.25** |
| **Three-year total** | | **15,539.88** |

Year 2 and 3 rates: 550 × 1.05 = 577.50; 550 × 1.05² = 606.375 → 606.38. Travel: 275 × 1.05 = 288.75; 275 × 1.05² = 303.19. Expenses are not indexed.

### Step 7 — Impartiality risk, then the client accepts

::: {.step}
- **Who:** [Farhana]{.who .scheme}, then [Anwar]{.who .client}.
- **Where:** Farhana: **Overview** tab › *Impartiality risk register*. Anwar: Portal › **Overview** (the proposal card).
- **Click:** Farhana `Record risk`: "No prior relationship; Kamal has no link with Meghna. Likelihood 1, impact 1. Treatment: none required." Anwar opens the proposal and clicks `Sign and accept`. (He could also click `Decline`. If the client accepts by email instead, Sara clicks `Client accepted` on the Proposal tab.)
- **System checks:** acceptance is refused if the proposal is past its valid-until date. Moving to Contracted needs at least one impartiality risk (§5.2).
- **Result:** five **draft invoices** are created (one per fee row); the cycle moves **automatically** to **Contracted**; a **Stage 1 visit** of 2.5 mandays is planned on the head office.
:::

If Farhana had not recorded the risk, the proposal would still be accepted and invoiced, but the cycle stays at Proposal and the action bar says: "Record the impartiality risk assessment for this client before contracting (ISO 17021-1 §5.2)."

### Step 8 — Billing and payments

::: {.step}
- **Who:** [Imran]{.who .admin} (Admin; Sales can also do this).
- **Where:** the cycle → **Invoices** tab → the Stage 2 draft invoice. Later *Commercial › Receivables* for the body-wide view.
- **Click:** on the draft set *Tax label* VAT and *Tax rate percent* 15 (edit lines if needed); `Issue invoice` on 20 Mar 2026; email it or create a payment link. When money arrives: `Record payment`.
- **System checks:** invoice lines are copied from the accepted proposal; status is calculated from payments, never typed.
- **Result:** the invoice below; dunning starts by itself.
:::

| | USD |
|---|---|
| Subtotal (3,025 + 275 + 400 + 300 + 200) | 4,200.00 |
| VAT 15% on 4,200.00 | 630.00 |
| **Total** | **4,830.00** |

Due date = 20 Mar + 30 days = **19 Apr 2026**. Reminders: 12 Apr (7 days before), 19 Apr (due today), 26 Apr (7 days late), 19 May (30 days), 18 Jun (final notice).

| Date | Event | Paid | Balance | Status |
|---|---|---|---|---|
| 15 Apr | `Record payment` USD 2,000, bank transfer | 2,000.00 | 2,830.00 | Part paid |
| 20 Apr | nothing paid, due date passed | 2,000.00 | 2,830.00 | **Overdue** (overdue wins) |
| 26 Apr | hourly sweep sends the 7-days-late chase | | | Overdue |
| 2 May | `Record payment` USD 2,830 | 4,830.00 | 0.00 | **Paid** — reminders stop |

Sara owns the cycle and has 5% commission: she earns 5% × 2,000 = **100.00** and 5% × 2,830 = **141.50** (visible under *Commercial › Payouts*).

### Step 9 — Stage 1 team and start

::: {.step}
- **Who:** [Farhana]{.who .scheme}.
- **Where:** the cycle → **Audits & findings** tab › Stage 1 panel › *Audit team*; then the action bar.
- **Click:** choose Kamal, team role *Team leader*, `Appoint`. Then `Start Stage 1`.
- **System checks:** on appoint — Kamal is recorded as competent for ISO 9001 (§7.1) and has no live declaration against Meghna (§5.2.2). On start — the Stage 1 visit has a team leader.
- **Result:** state **Stage 1 audit**; action bar waits on the Auditor.
:::

### Step 10 — Stage 1 audit

::: {.step}
- **Who:** [Kamal]{.who .auditor}.
- **Where:** **Audits & findings** tab › Stage 1 panel; the Stage 1 report form under *Conclusion*.
- **Click:** log audit days (1 day on 2 Feb, 1 day on 3 Feb; date, location, mandays in quarter steps); `Raise` S1-01 *Minor* "Quality objectives not measurable"; `Write report` and submit it; `Report audit complete` (dates default to the logged days); then in the action bar `Stage 1 complete, proceed to Stage 2`.
- **System checks:** Stage 1 needs **no** client-agreed plan (the standard's exception). Report complete needs a team leader and IAF 4 coverage for ISO 9001. Proceeding needs Stage 1 complete and reported and **no open Stage 1 majors**.
- **Result:** state **Stage 2 audit**; a Stage 2 visit (5.5 mandays) is planned automatically.
:::

### Step 11 — Stage 2 team and audit plan

::: {.step}
- **Who:** [Farhana]{.who .scheme} appoints, [Kamal]{.who .auditor} sends the plan, [Anwar]{.who .client} agrees.
- **Where:** **Audits & findings** tab › Stage 2 panel › *Audit team* and *Audit plan with the client*. Anwar: Portal › **Audits**.
- **Click:** Farhana `Appoint` Kamal (Team leader), Nadia (Auditor), a trainee (Observer). Kamal `Write plan` (dates, team, sites) and submits it — this emails it to the client. Anwar `Agree the plan`. (If he agrees by phone or email, staff fill in *How the client agreed*.)
- **System checks:** §9.2.3 — every visit except Stage 1 needs the plan **sent and agreed** before it can be reported complete. Once sent, the team is **frozen**; changing it means reopening the plan and getting agreement again.
- **Result:** plan status **Plan agreed**.
:::

### Step 12 — Stage 2 audit and findings

::: {.step}
- **Who:** [Kamal]{.who .auditor} and Nadia, then [Anwar]{.who .client}, then [Kamal]{.who .auditor} again.
- **Where:** **Audits & findings** tab › Stage 2 panel. Anwar: Portal › **Findings**.
- **Click:** log days 3–5 Mar 2026; `Raise` the three findings below; `Write report`, `Report audit complete` (actual end 5 Mar). Anwar opens S2-01 and S2-02, enters correction, root cause and corrective action, attaches evidence, `Submit response`. Kamal sets S2-01 to **Closed** and S2-02 to **Evidence verified**, `Save` each.
- **System checks:** a Major/Minor cannot be **Closed** without all three fields (§9.4.9–9.4.10). A client response can only reach "Response submitted"; only the auditor verifies or closes (§9.4.5).
- **Result:** findings as below; the header's "1 major open" badge disappears when S2-01 closes.
:::

| Ref | Type | Finding | Due | Final status |
|---|---|---|---|---|
| S2-01 | **Major** | No internal audits performed in the last 12 months | +60 days | Closed |
| S2-02 | Minor | Calibration record missing for gauge #4 | +90 days | Evidence verified |
| S2-03 | OFI | Consider digitising the maintenance log | — | no action needed |

### Step 13 — Submit for technical review

::: {.step}
- **Who:** [Kamal]{.who .auditor}.
- **Where:** header action bar.
- **Click:** `Submit for technical review`.
- **System checks:** Stage 2 complete and reported, not dated before Stage 1 ended (§9.3.1).
- **Result:** state **Technical review**; Tanvir is emailed and sees it in *Work › Reviews* under "Yours to take". Kamal, Nadia and the observer appear there as **barred**.
:::

### Step 14 — Technical review

::: {.step}
- **Who:** [Tanvir]{.who .tech}.
- **Where:** *Work › Reviews* → the file → **Overview** tab › *Reviews and decisions*; then the action bar.
- **Click:** `Record review`, type *Technical review*, outcome **Approved**. Then `Technical review passed`. (Or `Return to audit team` → back to Stage 2, reusing the same visit.)
- **System checks:** Tanvir is not on any audit team of this cycle (§9.5); he holds a review allocation for ISO 9001 × IAF 4; no open majors; latest technical review is Approved.
- **Result:** state **Certification decision**. If Kamal had tried: "Technical review cannot be carried out by a member of the audit team (ISO 17021-1 §9.5)."
:::

### Step 15 — Certification decision

::: {.step}
- **Who:** [Rashed]{.who .decision}.
- **Where:** **Overview** tab › *Reviews and decisions*; then the action bar.
- **Click:** `Record review`, type *Certification decision*, outcome **Approved**. Then `Grant certification` on 15 Mar 2026.
- **System checks (in order):** Rashed not on the team and not the technical reviewer ✓ · no open appeal ✓ · no open majors (S2-01 closed) ✓ · every minor has a verified plan (S2-02 Evidence verified) ✓ · S2-01 closed within 6 months of 5 Mar ✓ · technical review approved ✓ · decision recorded ✓.
- **Result:** state **Certified**; certificate **GRS/QM/2026/0001** (sequence depends on prior certificates) issued 15 Mar 2026, expiring **15 Mar 2029**, visible on the **Certificate** tab and in the client's Portal › Documents.
:::

The **Certificate** tab › *What keeps it in force*:

| Item | Due date | Rule |
|---|---|---|
| Surveillance audit 1 | 5 Mar 2027 | Stage 2 end + 12 months |
| Surveillance audit 2 | 5 Mar 2028 | Stage 2 end + 24 months |
| Recertification complete | 15 Dec 2028 | Expiry − 3 months |
| Certificate expires | 15 Mar 2029 | Decision + 36 months |

The hourly sweep emails Anwar about surveillance 1 on 5 Sep 2026 (6 months), 5 Dec 2026 (3 months), 5 Feb 2027 (1 month) and 26 Feb 2027 (1 week).

### Step 16 — Staff payouts

::: {.step}
- **Who:** [Imran]{.who .admin}.
- **Where:** *Commercial › Payouts*; a person's statement; *Payment run*.
- **Click:** review the new lines raised from completed work; `Approve` (or `Approve all pending`); after paying, `Mark paid` in the payment run.
- **System checks:** each line has a unique source key (no double accrual); observers are unpaid; a person with no rate gets no line until a rate is set.
- **Result:** Stage 2 had 5.5 team days split between the two paid members → 2.75 days each. At USD 150 per day Kamal earns 2.75 × 150 = **412.50**. Tanvir earns his review fee for the technical review; Rashed earns his for the decision; Sara's commission lines from Step 8 appear here too.
:::

### Step 17 — The following years

::: {.step}
- **Who:** [Farhana]{.who .scheme}, the audit team, [Rashed]{.who .decision}.
- **Where:** header action bar and **Audits & findings** tab, exactly as in Stage 2.
- **Click:** Feb 2027: `Open surveillance audit` → a fresh 2.5-manday visit is planned → appoint team, send plan, client agrees, audit, report complete → `Close surveillance`. Year 3: `Open recertification` → 5.5-manday visit → report → Rashed records a *Certification decision* dated after the report → `Grant recertification` (Nov 2028).
- **System checks:** "Close surveillance" needs the visit reported and no open majors (and an independent decision if it raised a major). "Grant recertification" runs all decision guards, plus within 6 months of expiry, plus decision after the recertification report.
- **Result:** certificate **version 2**, expiry = 15 Mar 2029 + 36 months = **15 Mar 2032** (renewing early loses nothing).
:::

## Example 2 — Bengal Agro: multi-site, two standards, integrated

**Cast:** [Shirin]{.who .client} (Client), [Farhana]{.who .scheme} (Scheme Manager). This example focuses on the Audit programme tab and the calculation.

**Facts:** ISO 9001 + ISO 22000 (3 HACCP studies), integrated management system (20%), 2 non-identical shifts.

### Step 1 — The client records her sites

::: {.step}
- **Who:** [Shirin]{.who .client} (or staff on her behalf).
- **Where:** Portal › **Your organisation** (staff: cycle **Overview** tab › *Sites* › `Add site`, or *Registers › Clients › Bengal Agro › Sites*).
- **Click:** add each site with type, address, employees and processes; `Save details`.
- **System checks:** exactly one head office. Sites can be edited only **until the APR is approved**.
- **Result:** the cycle shows **Multi-site** automatically (it has satellites). Pricing, planning and the certificate adapt on their own.
:::

| Site | Type | Employees |
|---|---|---|
| Head office, Bogura | Head office | 80 |
| Mill, Sherpur | Satellite | 40 |
| Cold store, Rajshahi | Satellite | 25 |
| Depot, Natore | Satellite | 10 |
| Temporary harvest camp | Temporary | 15 (ignored) |

### Step 2 — Fill the APR workbench

::: {.step}
- **Who:** [Farhana]{.who .scheme}.
- **Where:** the cycle → **Audit programme** tab.
- **Click:** *Standards in scope*: ISO 9001 and ISO 22000, HACCP studies = 3. *Sites, personnel and shifts*: 2 shifts, leave "Identical activities and controls on every shift" unticked. Integrated management system: on (20%). *Duration factors* › Reduce: Mature system (−10), Repetitive (−10), Automation (−5), Small site (−5), Remote ICT (−10). `Save draft`.
- **System checks:** reductions are capped at −30% (IAF MD 5 §9.1.4); integration may not go below the largest single standard (IAF MD 11); unverified tables warn.
- **Result:** the *Derivation* panel shows every step below with its rule; two warnings appear: both tables unverified, and "Requested reduction of 40% exceeds the 30% ceiling and was capped."
:::

**Headcount** = 80 + 40 + 25 + 10 = **155** (temporary camp excluded). Satellites x = 3, sample y = ⌈√3⌉ = **2** → largest first: Mill (40) and Cold store (25).

**ISO 9001:**

| Step | Working | Result |
|---|---|---|
| Base | QMS band ≤175 | 8 |
| Multi-site | Mill: QMS(40)=4 × 0.5 = 2; Cold store: QMS(25)=3 × 0.5 = 1.5 → +3.5 | 11.5 |
| Shifts | 2 non-identical → +10% | 12.65 |
| Reductions | −40% requested, capped at −30% | 8.855 |
| Round | nearest 0.5 | **9** |

**ISO 22000:**

| Step | Working | Result |
|---|---|---|
| Base | FSMS band ≤175 | 3.5 |
| HACCP | 3 studies → +2 × 0.5 = +1 | 4.5 |
| Multi-site | Mill: FSMS(40)=2 × 0.5 = 1; Cold store: FSMS(25)=2 × 0.5 = 1 → +2 | 6.5 |
| Shifts | +10% | 7.15 |
| Reductions | capped −30% | 5.005 |
| Round | | **5** |

**Combined:** 9 + 5 = 14. Integrated −20% → 11.2. Floor check: 11.2 ≥ largest single (9) ✓. Round → **11 mandays**.

**Stages:** Stage 1 = 11 × 0.3 = 3.3 → **3.5**; Stage 2 = 11 − 3.5 = **7.5**; Surveillance = 3.667 → **3.5**; Recertification = 7.333 → **7.5**.

### Step 3 — Sign off the tables, enter rates, approve

::: {.step}
- **Who:** [Farhana]{.who .scheme} (table sign-off can also be done by the Admin).
- **Where:** *Settings › Schemes* › QMS and FSMS tables; then back to the **Audit programme** tab › *Rates* and *Fee schedule*.
- **Click:** sign off each table against the body's controlled copy of IAF MD 5; enter 550/day, 275 travel, 400 expenses, application 500, certificate 300, annual 200, no increase; `Save draft`; `Approve programme`.
- **System checks:** Scheme Manager only; draft saved and > 0 mandays.
- **Result:** APR v1 Approved; fee schedule below goes into the proposal; sites locked.
:::

| Row | Total (USD) |
|---|---|
| Year 1 Stage 1 (3.5 days) | 3,100.00 |
| Year 1 Stage 2 (7.5 days) | 5,300.00 |
| Year 2 Surveillance 1 (3.5) | 2,800.00 |
| Year 3 Surveillance 2 (3.5) | 2,800.00 |
| Year 3 Recertification (7.5) | 4,800.00 |
| **Total** | **18,800.00** |

### Step 4 — Each visit samples its own sites

::: {.step}
- **Who:** nobody has to choose — [Farhana]{.who .scheme} sees it.
- **Where:** **Audits & findings** tab › each visit panel › sampled sites (stamped *IAF MD 1 §9.1.2*).
- **Click:** nothing; visits are planned on entering Contracted / Stage 2 or when surveillance/recertification is opened.
- **System checks:** head office always; satellites ⌈m × √3⌉ with m = 1.0 (Stage 1/2), 0.6 (surveillance), 0.8 (recertification) — 2 in every case here; order = fewest visits first, then largest, then id. Same inputs always give the same sample.
- **Result:** the rotation below. The Depot (smallest) is never skipped for long.
:::

| Visit | Sites sampled |
|---|---|
| Stage 1 | Head office, Mill, Cold store |
| Stage 2 | Head office, **Depot**, Mill |
| Surveillance 1 | Head office, Cold store, Depot |
| Surveillance 2 | Head office, Mill, Cold store |
| Recertification | Head office, Depot, Mill |

### Step 5 — Certificate and a late site change

::: {.step}
- **Who:** [Shirin]{.who .client}.
- **Where:** Portal › **Your organisation**.
- **Click:** tries to add a fifth site after APR approval.
- **System checks:** sites are locked by the approved programme.
- **Result:** refused: "The approved audit programme was sized on these sites. Start a new APR version, then change them." Staff open the **Audit programme** tab, `Save as new version`, then add the site. When certified, the **Certificate** tab shows an annex of all four permanent sites (the temporary camp is not listed).
:::

## Example 3 — What the guards stop: an impartiality failure and an appeal

**Cast:** [Tanvir]{.who .tech} (Technical Reviewer), [Rashed]{.who .decision} (Decision Maker), [Farhana]{.who .scheme} (Scheme Manager), [Rifat]{.who .client} (Client, Delta Systems, ISO/IEC 27001).

### Step 1 — A reviewer joins the audit team

::: {.step}
- **Who:** [Farhana]{.who .scheme}.
- **Where:** **Audits & findings** tab › Stage 2 panel › *Audit team*.
- **Click:** short of auditors, she `Appoint`s Tanvir as *Technical expert*.
- **System checks:** technical experts need no standard competence, so it is allowed — but the team is now part of the record.
- **Result:** Tanvir is on the Stage 2 team.
:::

### Step 2 — The same person tries to review

::: {.step}
- **Who:** [Tanvir]{.who .tech}.
- **Where:** *Work › Reviews* (the file shows under *Barred to you*); **Overview** tab; action bar.
- **Click:** `Record review` (Technical review) / `Technical review passed`.
- **System checks:** §9.5 — anyone on any audit team of the cycle is blocked.
- **Result:** refused: "Technical review cannot be carried out by a member of the audit team (ISO 17021-1 §9.5)." Removing Tanvir from the team is also refused: "This audit is reported complete, so its team is part of the record." Another technical reviewer passes it.
:::

### Step 3 — The six-month rule blocks the grant

::: {.step}
- **Who:** [Rashed]{.who .decision}.
- **Where:** header action bar.
- **Click:** `Grant certification` is **disabled**; he clicks `Refuse certification` instead (after recording his decision review).
- **System checks:** a Stage 2 major was closed more than 6 months after Stage 2 ended (§9.5.3.2).
- **Result:** the blocked button reads "A Stage 2 major was not verified within six months of the audit. Plan and complete a new Stage 2 audit before certifying (ISO 17021-1 §9.5.3.2)." State **Refused**.
:::

### Step 4 — The client appeals

::: {.step}
- **Who:** [Rifat]{.who .client}, then [Farhana]{.who .scheme}, then an independent decider.
- **Where:** Portal › **Appeals & complaints**; staff: *Work › Appeals & complaints* → APL-2026-001.
- **Click:** Rifat submits an *Appeal against a decision*. Farhana `Validate` (assigns a handler) → *Under investigation*; notes go into *Investigation and progress*. The decider chooses **Not upheld**, writes reasons, `Record decision`; then `Close` with a formal notice.
- **System checks:** §9.7.2 / §9.7.7 — Rashed (who took the decision), the auditors and the reviewers are all blocked from handling or deciding it.
- **Result:** case **Closed**; the client receives the formal end-of-process notice.
:::

### Step 5 — An open appeal freezes decisions

::: {.step}
- **Who:** any Decision Maker on any cycle.
- **Where:** header action bar.
- **Click:** `Grant certification` or `Grant recertification`.
- **System checks:** any appeal on the cycle not yet Closed.
- **Result:** blocked: "An appeal on this certification is still open. Decide and close it first (ISO 17021-1 §9.7)."
:::

```{=openxml}
<w:p><w:r><w:br w:type="page"/></w:r></w:p>
```

# 9. Quick reference

## 9.1 The whole journey on one page

```
WHO            WHAT                                         STATE AFTER
Public/Sales   enquiry, board, convert                      APPLICATION
Client         fill + submit application                    APPLICATION_REVIEW
App reviewer   record review (Approved), accept             APR
App reviewer   draft APR (mandays + fees)                   APR
Scheme mgr     approve APR                                  APR
Sales          issue proposal, send                         PROPOSAL
App reviewer   record impartiality risk                     PROPOSAL
Client/Sales   accept proposal → invoices drafted           CONTRACTED (+Stage 1 planned)
Scheme mgr     appoint team leader, start Stage 1           STAGE1
Auditor        days, findings, report, complete, proceed    STAGE2 (+Stage 2 planned)
Scheme mgr     appoint team; auditor sends plan             STAGE2
Client         agrees plan; later answers findings          STAGE2
Auditor        days, findings, report, complete; close NCs  STAGE2
Auditor        submit for technical review                  TECHNICAL_REVIEW
Tech reviewer  record review (Approved), pass               DECISION
Decision maker record decision (Approved), grant            CERTIFIED (+certificate)
Admin/Sales    issue invoices, record payments              (alongside)
Scheme mgr     open surveillance (yearly) … close           CERTIFIED
Scheme mgr     open recertification … DM grants             CERTIFIED (v+1)
```

## 9.2 Status lists

| Thing | Statuses |
|---|---|
| Cycle | Lead, Application in progress, Application under review, Audit programme (APR), Proposal issued, Contracted, Stage 1 audit, Stage 2 audit, Technical review, Certification decision, Certified, Surveillance, Recertification, Suspended, Withdrawn, Refused |
| APR | Draft, Approved |
| Proposal | Draft, Sent, Accepted, Declined, Superseded |
| Audit visit | Planned, Complete |
| Audit plan | No formal plan for Stage 1, Plan not sent, Awaiting client agreement, Client objected, Plan agreed |
| Finding | Open, Response submitted, Evidence verified, Closed |
| Review | Pending, Approved, Refused |
| Risk | Open, Treated, Accepted |
| Certificate | Active, Suspended, Withdrawn, Expired |
| Invoice | Draft, Issued, Part paid, Overdue, Paid, Void |
| Appointment | Requested, Confirmed, Completed, Cancelled, No show |
| Case | Received, Under investigation, Decided, Closed |
| Payout line | Pending approval, Approved, Paid, Void |
| Competence standing | In order, Due soon, Action needed |

## 9.3 Common messages and what to do

| Message (shortened) | Why | Fix |
|---|---|---|
| "Submit the application form first." | Form saved but not submitted | Client (or staff) submits the application form on Documents |
| "Complete the application review before building the audit programme." | No approved application review | Record Application review = Approved on Overview |
| "The audit programme must be approved by the scheme manager first." | APR still Draft | Scheme manager approves on APR tab |
| "The client has not accepted the proposal yet." | Proposal Sent, not Accepted | Record acceptance on Proposal tab |
| "This proposal has passed its validity date." | Valid-until passed | Issue and send a new version |
| "Record the impartiality risk assessment…" | No risk recorded | Add a risk on Overview |
| "Appoint a team leader to the Stage 1 audit first." | No team leader | Audits tab: appoint |
| "…is not recorded as competent for ISO 22000 (§7.1)" | Person lacks the standard | Settings › People, or appoint as technical expert/observer |
| "Impartiality: a relationship with … has been declared…" | Live declaration | Choose someone else, or wait for cooling-off |
| "The audit team is not allocated IAF 4 for ISO 9001 (IAF MD 2)." | Team lacks the sector code | Add a member/technical expert who holds it |
| "Submit the audit plan … and send it to the client first (§9.2.3)." | Plan not sent | Submit the audit-plan form |
| "The client has not agreed the audit plan yet." | Awaiting client | Ask client to agree in portal, or record how they agreed |
| "The audit plan naming this team has been sent…" | Team frozen | Reopen plan, change team, resend |
| "Stage 2 cannot start before Stage 1 ended (§9.3.1)." | Date order | Correct the dates |
| "Record the correction, root cause, corrective action before closing…" | Incomplete NC | Fill all three |
| "N major non-conformity(ies) still open." | Majors open | Close them on Audits tab |
| "N minor non-conformity(ies) have no correction plan accepted…" | Minors Open/Responded | Verify the client's plan |
| "…cannot be carried out by a member of the audit team (§9.5)." | Impartiality | Another reviewer/decision maker |
| "…must be taken by someone other than the technical reviewer." | Impartiality | Another decision maker |
| "An appeal on this certification is still open (§9.7)." | Open appeal | Decide and close the appeal |
| "A Stage 2 major was not verified within six months…" | 6-month rule | New Stage 2 audit |
| "The certificate expired more than six months ago…" | Restore window passed | Withdraw; new application |
| "…suspended for more than six months." | Suspension limit | Withdraw or reduce scope |
| "The approved audit programme was sized on these sites." | Sites locked | Start a new APR version |
| "This cycle has just been moved by someone else." | Two people clicked | Refresh |

## 9.4 Default settings worth knowing

| Setting | Default |
|---|---|
| Day rate / travel day rate / travel days / expenses | 550 / 275 / 1 / 400 (USD) |
| Application, certificate, annual fee; annual increase | 0, 0, 0; 0% |
| Proposal validity | 60 days |
| Payment terms | 30 days |
| Major / minor NC response time | 60 / 90 days |
| Dunning offsets | −7, 0, +7, +30, +60 days |
| Audit notices | 6 m, 3 m, 1 m, 1 w |
| "Due soon" window | 60 days |
| Integration reduction | 20% |
| Max total reduction | 30% |
| Notify staff on hand-off | On |

## 9.5 Where things live in the code

| Topic | File |
|---|---|
| States, roles, labels | `packages/core/src/domain.ts` |
| Transitions and 17021 guards | `packages/core/src/workflow.ts` |
| Manday engine, sampling | `packages/core/src/manday/index.ts`, `tables.ts` |
| Fees | `packages/core/src/manday/fees.ts` |
| Dates and programme | `packages/core/src/schedule.ts` |
| Invoices, ageing, receivables | `packages/core/src/invoice.ts` |
| Dunning | `packages/core/src/dunning.ts` |
| Pipeline | `packages/core/src/pipeline.ts` |
| Competence | `packages/core/src/competence.ts` |
| Appeals & complaints | `packages/core/src/cases.ts` |
| Payouts | `packages/core/src/payouts.ts` |
| Cycle API (transitions, APR, audits, findings, reviews) | `apps/api/src/cycles/cycles.service.ts` |
| Hourly sweeps | `apps/api/src/cycles/sweeps.ts` |
| Tenant isolation | `packages/core/src/tenant.ts` |
