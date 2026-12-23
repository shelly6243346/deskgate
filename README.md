# DeskGate

DeskGate is a visual runbook, live human-approval cockpit, and audit trail for computer-use AI agents such as NVIDIA NOCA, OpenAI Skydive, Claude Computer Use, and browser or desktop agents.

Operations, finance, and small business teams can automate repetitive desktop and web workflows while requiring one-click human approval before high-stakes actions: payments, customer emails, record deletions, and sensitive exports.

**Live demo:** [https://shelly6243346.github.io/deskgate/](https://shelly6243346.github.io/deskgate/)

![DeskGate Preview](./assets/screenshot.png)

## Pain point

Computer-use agents can operate the same screens people already use. That is useful for legacy portals without APIs, and risky when nobody is watching. A silent misclick can send a payment, email a customer, delete a record, or export a contact list. Many teams still have no shared runbook, no pause at the dangerous click, and no audit log of what the agent did or who approved it.

DeskGate puts a person on the gate. Routine steps can run. Irreversible steps wait.

## Target users

- Operations teams filing carrier claims, updating vendor portals, and moving work through internal tools
- Finance teams reviewing invoice payouts, refunds, and account changes
- Small businesses that want desktop and web automation without handing an agent unsupervised access to money or customer messages
- Support and revenue teams that export CRM data or send customer email from admin consoles

## Why it's fundable now

Computer-use agents moved from research demos to public, fast-growing open-source projects in December 2026. NVIDIA/NOCA ([https://github.com/NVIDIA/NOCA](https://github.com/NVIDIA/NOCA)) reached #1 on GitHub Daily Trending on Dec 23, 2026 with 11,000+ stars. In the same surge, walidboulanouar/freefall ([https://github.com/walidboulanouar/freefall](https://github.com/walidboulanouar/freefall)) reached 41,500+ stars in 9 days, and lymvista/DeskDive ([https://github.com/lymvista/DeskDive](https://github.com/lymvista/DeskDive)) reached 5,800+ stars in 9 days.

Capital is also moving into autonomous agent operations. Solid raised a $6M seed round on Dec 17, 2026 ([https://beantownmv.com/solid-raises-6m-seed-autonomous-ai-agents/](https://beantownmv.com/solid-raises-6m-seed-autonomous-ai-agents/)). ContextPath raised $6.5M for AI workflow automation ([https://inforcapital.com/news/ex-meta-engineers-raise-65m-to-help-ai-keep-up-with-changes-at-work/](https://inforcapital.com/news/ex-meta-engineers-raise-65m-to-help-ai-keep-up-with-changes-at-work/)).

Enterprise adoption is scaling at the same time. McKinsey's Global Survey "The State of AI" 2026 ([https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-state-of-ai](https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-state-of-ai)) reports that 40% of respondents from large organizations (>$1B revenue) are scaling AI agents, up from 27% the prior year.

Agents that can click through real apps create a control-plane gap: teams need runbooks, approval gates, spend and domain guardrails, a kill switch, and an exportable audit trail before those agents touch production work.

## What's in this repository

This is a static product preview. It has no build step, no Node server, no API keys, and no backend.

- `index.html` — marketing landing page with features, pricing, waitlist, FAQ, and legal placeholders
- `app/` — interactive SaaS cockpit with sample data stored in `localStorage`
- `assets/` — logo, favicon, and preview screenshot
- Relative paths only, so the site works from a local folder and from GitHub Pages at `/deskgate/`

The cockpit includes:

1. Approval Queue with a live pending badge and a split-pane inspector
2. Workflow Runbooks with a live simulation that pauses at the approval gate
3. Policies & Guardrails, including a global emergency kill switch
4. Searchable Audit Trail with JSON and CSV export
5. Export to Agent for a YAML policy bundle or `SKILL.md` runbook

Waitlist entries are stored in the browser under `deskgate_waitlist`. Cockpit state is stored under `deskgate_cockpit`.

## How to run locally

From the repository root:

```bash
python3 -m http.server 8000
```

Then open:

- Landing page: [http://127.0.0.1:8000/](http://127.0.0.1:8000/)
- Live cockpit: [http://127.0.0.1:8000/app/](http://127.0.0.1:8000/app/)

You can also open `index.html` directly from disk. A local static server is the more reliable option for clipboard and download behavior.

## Deploy on GitHub Pages

1. Push this repository to `main`.
2. In GitHub, open **Settings → Pages**.
3. Set the source to **Deploy from a branch**.
4. Choose branch `main` and folder `/ (root)`.
5. Save. The site publishes at [https://shelly6243346.github.io/deskgate/](https://shelly6243346.github.io/deskgate/).

Because every asset path is relative (`./` and `../`), the project subdirectory on GitHub Pages resolves correctly.

## Next steps

Roadmap from this static MVP to a production DeskGate service:

1. Connect real computer-use runtimes (NOCA, Skydive, Claude Computer Use) through a signed pause-and-resume protocol.
2. Replace browser `localStorage` with authenticated workspaces, shared approval queues, and durable audit retention.
3. Capture live screenshots and DOM targets from the agent session instead of sample inspectors.
4. Add role-based approvers, spend policies by vendor, and domain allowlists enforced at runtime.
5. Ship signed YAML / `SKILL.md` bundles that agents can load without a DeskGate UI.
6. Add alerting for kill-switch events, quarantined actions, and overdue approvals.
