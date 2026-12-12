# CreatorOS

CreatorOS is a local creator workspace for finding regional search trends, ranking content opportunities, tracking video performance and managing brand payments.

## Run on Windows

Use Node.js 24 or newer. From the CreatorOS folder in PowerShell:

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd start
```

Open [CreatorOS](http://127.0.0.1:4173/dashboard). For development, use `npm.cmd run dev`. Set `PORT` before starting to change the loopback port. SQLite data lives in `.data/workspace.sqlite` by default. Set `CREATOROS_DATA_DIR` to use a separate workspace. Keep the server bound to loopback for this single-user setup.

The app opens with clearly labeled sample data. Disable samples in **Workspace settings**. Refresh **Trend discovery** to replace the content demo with public Google Trends data. The globe shows the markets represented by the results. The feeds report search interest and linked news, with coverage and unavailable markets shown separately. [Google Trends](https://trends.google.com/trending/)

## Local model and recommendations

Ollaya is a decision runtime. CreatorOS sends bounded topic evidence to its typed decision endpoint and uses editable templates for hooks and outlines. The default model is `largha`. In this Windows workspace, `npm.cmd start` starts the verified portable Ollaya executable in `.data/ollaya/bin` when the daemon is absent and uses the weights in `.data/ollaya-models`. [Ollaya API](https://github.com/ollaya-dev/ollaya/blob/main/docs/api.md)

For another installation, install Ollaya and start its daemon on `127.0.0.1:11435`. Pull the default model with `ollaya pull largha`, or choose an installed model under **Workspace menu → Agent settings**. Ollaya account credentials are unnecessary for the loopback daemon unless you configure an API key. If configured, set the same `OLLAYA_API_KEY` for CreatorOS. [Ollaya installation](https://github.com/ollaya-dev/ollaya#install)

- **Ollaya** ranks topic fit using the tag chosen in Agent settings.
- **Local scoring rubric** runs offline after evidence is collected.
- **JEV** uses an Ollaya-compatible model tag set through `JEV_MODEL`. Install that exact tag and select JEV in Agent settings.
- The evidence rubric scores the eligible references independently from ranking. Set `OLLAYA_VALIDATOR_MODEL` to an installed tag to use a separate model for this stage.

In **Daily Top 10**, generate from the current feed and optionally narrow candidates with comma-separated topic keywords. The run returns up to ten suggestions with a validator score greater than 5 and linked evidence from the rolling 144-hour window. Template hooks are available in English and Telugu.

## Workspace features

- Creator overview with the supplied satellite artwork and a draggable, locally rendered 3D globe.
- Trend discovery, source coverage, topic evidence, recommendation history, saved and planned ideas, and copyable briefs.
- Manual published-video tracking, timestamped measurements and comparable 72-hour performance summaries.
- Brand deal terms, running receipt balances, payment follow-up drafts, currency-specific reporting and simple receipt scenarios.
- Persistent theme preference, creator persona and workspace data.

This local edition uses React, TypeScript, Node.js and SQLite. The broader production plan still includes multi-user authentication, PostgreSQL and worker infrastructure, platform OAuth and additional ingest adapters, scheduled jobs, and follow-up delivery. Drafts are stored locally for review. CreatorOS does not send email or publish content.

The satellite graphic comes from the supplied CreatorOS design preview. The interactive globe uses public-domain land geometry from [Natural Earth](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_land.geojson). The visual effects are original implementations.
