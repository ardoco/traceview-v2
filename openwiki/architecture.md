---
type: "Reference"
title: "Architecture"
description: "TraceView client-side Next.js App Router architecture: app shell and design tokens, routing, the /api/* proxy rewrite, React contexts, submission and result lifecycles, and the subsystem index."
tags: [architecture, nextjs, react-contexts, result-viewer, design-tokens]
verified:
  - by: openwiki/0.11.0
    at: 2026-12-21T14:30:10.188Z
sources:
  - id: openwiki-source-bb1ebe868e35e9e500714501
    resource: repo://Dockerfile
  - id: openwiki-source-50a18d054b596a7ed0eeffb0
    resource: repo://next.config.ts
  - id: openwiki-source-0bcc48eb44982dd51d08550d
    resource: repo://src/app/globals.css
  - id: openwiki-source-8d46e58add4326fa55236087
    resource: repo://src/app/layout.tsx
  - id: openwiki-source-0d5b307dc3c3ba953f2497f6
    resource: repo://src/app/load-project/page.tsx
  - id: openwiki-source-3ed66b307fcc49620809979f
    resource: repo://src/app/new-project/page.tsx
  - id: openwiki-source-01afbbf49552967677fd17eb
    resource: repo://src/app/page.tsx
  - id: openwiki-source-a1639c9a3e7858fc041e3486
    resource: repo://src/app/view-provided/%5Bid%5D/page.tsx
  - id: openwiki-source-480c0862686116627e432a75
    resource: repo://src/app/view/%5Bid%5D/page.tsx
  - id: openwiki-source-9d7a36e3958a5e4c93079ade
    resource: repo://src/components/dataTypes/TraceLinkTypes.tsx
  - id: openwiki-source-c787bb6d8d81efd9cd51689e
    resource: repo://src/components/Footer.tsx
  - id: openwiki-source-c7cbbc82631cbb6c1b9eb17f
    resource: repo://src/components/multiStepForm/MultiStepFormLoadProject.tsx
  - id: openwiki-source-88dce854b56324c05642b85c
    resource: repo://src/components/multiStepForm/MultiStepFormNewProject.tsx
  - id: openwiki-source-b667c765083db63ac4342e49
    resource: repo://src/components/NavBar.tsx
  - id: openwiki-source-f0d65a88f2f7215f2be0bf06
    resource: repo://src/components/traceLinksResultViewer/ResultDisplay.tsx
  - id: openwiki-source-0964f5b90dbc4b11029229cb
    resource: repo://src/components/traceLinksResultViewer/TabContent.tsx
  - id: openwiki-source-fca3d1e830ee797e5114798b
    resource: repo://src/components/traceLinksResultViewer/views/documentation/DocumentationViewer.tsx
  - id: openwiki-source-d55116dae43f2a76193b5de8
    resource: repo://src/contexts/ApiAddressContext.tsx
  - id: openwiki-source-0326381582d5ae33b962835e
    resource: repo://src/contexts/NavigationContext.tsx
  - id: openwiki-source-f228353b7469bda4a44cf77d
    resource: repo://src/contexts/ProjectUploadContext.tsx
  - id: openwiki-source-f34ac1e549d94dc3ac475ae4
    resource: repo://src/proxy.ts
  - id: openwiki-source-23142502da3ac732ed7c0575
    resource: repo://src/util/ArdocoApi.tsx
  - id: openwiki-source-e051603d633d250ba9408670
    resource: repo://src/util/ClientFileStorage.tsx
generated: { by: "openwiki/0.11.0", at: "2026-12-21T14:30:10.188Z" }
---

# Architecture

TraceView is a client-heavy Next.js App Router application (React 19 + TypeScript, see `package.json`). It is the browser frontend for ARDoCo trace-link recovery: users assemble a project from documentation, architecture-model, and code artifacts, submit it to an ARDoCo backend, and inspect the returned trace links and inconsistencies in a multi-panel viewer. Almost all logic runs in the browser; the Next.js server's main architectural job is rewriting `/api/*` requests onto the configured backend.

## App shell and global providers

`src/app/layout.tsx` wraps every page in `ApiAddressProvider` -> `NavigationProvider` and renders fixed chrome: a `NavBar` pinned to the top (h-16) above a fixed content area (`top-16` to `bottom-0`) whose scrollable `main` is followed by the `Footer`. It loads `globals.css` and the ardoco.de-style code font (`JetBrains_Mono` via `next/font/google`, exposed as the `--font-jetbrains-mono` variable); text uses the system UI stack from `--font-sans`, so that is the only webfont. The global metadata is "ARDoCo TraceView" with the `/ardoco-logo.png` icon. Because the providers sit above `{children}`, the backend address and the navigation guard are available to every route without per-page wiring. Nearly all components are marked `'use client'`, so changes must respect client-side rendering constraints.

`NavBar` (`src/components/NavBar.tsx`) shows the ARDoCo logo (which routes to `/new-project` through the guard) and the connected API address ("Connected API: …", with the "loading" placeholder until `ApiAddressContext` hydrates) with a pencil button that opens `EditApiAddressModal` — the same address display also appears in the mobile menu. Its navigation items are New Project (`/new-project`), Load Project (`/load-project`), and the external links About (ardoco.de) and GitHub (github.com/ardoco). Both desktop and mobile navigation clicks — internal and external — are intercepted (`event.preventDefault()`) and routed through `NavigationContext.handleNavigation`, so the leave-project guard applies to all nav clicks; the mobile menu is a Headless UI `Dialog` that closes itself before invoking the same handler.

`Footer` (`src/components/Footer.tsx`) is a slim ardoco.de-style strip: credits for the Modelling for Continuous Software Engineering group at KASTEL/KIT plus a link to the ARDoCo introduction video. All footer links open in a new tab (`target="_blank"` with `rel="noopener noreferrer"`) so a running project is not lost.

There is no landing page: `src/app/page.tsx` redirects `/` straight to `/new-project` so the app starts with the project wizard.

### Design tokens in `globals.css`

`src/app/globals.css` is the single source of the visual language: it imports Tailwind v4 and `@tailwindcss/forms`, then surfaces the ardoco.de palette as dark-only Tailwind v4 `@theme` tokens (`--color-*` custom properties) that Tailwind turns into utilities components consume as `bg-page`, `bg-surface`, `text-ink`, `text-ink-muted`, `border-line`, `bg-line-strong`, `text-accent`, `bg-highlight-tracelink`, and so on. The token families are:

- **Surfaces and lines** — `page`, `surface`, `surface-2`, `surface-3`, plus the hairlines `line` (8% white) and `line-strong` (15% white); depth comes from borders, not colour or glow.
- **Ink** — `ink`, `ink-muted`, `ink-faint` text tones.
- **Accent** — one muted teal (`accent`, `accent-strong`, `accent-line`, `accent-dim`, `on-accent`) used for links, current/selected state, and focus.
- **Status colours** — `warn`, `danger`, `danger-strong`, `danger-dim`, `success`.
- **Result highlights** — `highlight-tracelink` (calm azure, deliberately not the UI accent), `highlight-inconsistency` (the warn amber), each with a `-text` strong variant for text/outlines/edges, plus `highlight-none` and `highlight-source` for the last-clicked element.
- **Geometry, motion, fonts** — radii of 4px (`sm`, `md`) and 8px (`lg`), a 150 ms cubic-bezier default transition, `--font-sans` mapped to the system UI stack for text and headings, and `--font-mono` prepending the JetBrains Mono variable from `layout.tsx` for code/kbd/pre/samp.

The file also sets `color-scheme: dark`, overrides Tailwind v4's `currentColor` border default so bare `border` utilities stay hairline-subtle, and styles `@tailwindcss/forms` controls for the dark surfaces in an `@layer components` block; it defines the `animate-blink` and highlight-source border utilities.

`Footer` (`src/components/Footer.tsx`) is a slim ardoco.de-style strip: credits for the Modelling for Continuous Software Engineering group at KASTEL/KIT plus a link to the ARDoCo introduction video. All footer links open in a new tab (`target="_blank"` with `rel="noopener noreferrer"`) so a running project is not lost.

There is no landing page: `src/app/page.tsx` redirects `/` straight to `/new-project` so the app starts with the project wizard.

## Route map

`next.config.ts` sets `pageExtensions: ["mdx", "tsx", "ts"]` and `output: 'standalone'`; the Dockerfile builds once and runs the standalone `server.js` on port 3000 (see [Operations](operations.md)). The `@/*` import alias maps to `./src/*` in `tsconfig.json`.

| Route | Source | Behavior |
| --- | --- | --- |
| `/` | `src/app/page.tsx` | Redirects to `/new-project`; no landing page. |
| `/new-project` | `src/app/new-project/page.tsx` | Wraps `MultiStepFormNewProject` in `FormProvider` with `allowedFileTypes` set to every `FileType` **except** `TRACELINKS` and `INCONSISTENCIES`. Four-step wizard that submits to ARDoCo. |
| `/load-project` | `src/app/load-project/page.tsx` | Wraps `MultiStepFormLoadProject` in `FormProvider` with **all** file types allowed. Single-step flow ("Visualize Trace Links") that stores uploaded files (including trace-link/inconsistency JSON) locally and routes to the stored-project viewer; its "Exit" button routes back to `/new-project`. |
| `/view/[id]` | `src/app/view/[id]/page.tsx` | Polls the backend for a completed run, then renders the result viewer. |
| `/view-provided/[id]` | `src/app/view-provided/[id]/page.tsx` | Renders a locally stored project (from the load-project flow or a failed submission) without any backend call. |

## `/api/*` handling: proxy rewrite to ARDoCo

The repository defines **no local API route handlers**. Every `/api/*` URL the browser fetches is handled by the app-wide proxy in `src/proxy.ts` (matched by `config.matcher: '/api/:path*'`). `proxy()` reads the `X-Target-API` request header — supplied by the client from `ApiAddressContext` — and rewrites the request with `NextResponse.rewrite` to `` `${target.origin}/api/${path}` `` while preserving the original headers. The Next.js server therefore performs the actual cross-origin call, and the UI stays independent of the backend host as long as an address is configured.

The proxy enforces the contract before rewriting:

- missing `X-Target-API` header -> `400`
- header that is not a parseable URL -> `400`
- target protocol other than `http:`/`https:` -> `403`

Client-side call sites that rely on this rewrite:

| Caller | Request | Purpose |
| --- | --- | --- |
| `src/contexts/ApiAddressContext.tsx` | `GET /api/health` | Validate a candidate backend address before saving it. |
| `src/contexts/ProjectUploadContext.tsx` | `GET /api/configuration` | Load the default trace-link configuration for the wizard. |
| `src/util/ArdocoApi.tsx` | `POST /api/{pipeline}/start` and optionally `POST /api/find-inconsistencies/start` | Multipart project submission. |
| `src/app/view/[id]/page.tsx` | `GET /api/get-result/{id}` | Poll for the finished result. |

The backend-side contract of these endpoints is documented in [ARDoCo backend API](integrations/ardoco-backend-api.md).

## Client state contexts

React contexts carry the cross-cutting client state (see [Project forms](architecture/project-forms.md) for the form-facing details):

- **`ApiAddressContext`** (`src/contexts/ApiAddressContext.tsx`) holds the target ARDoCo backend address. It defaults to `https://rest.ardoco.de` and reads the `localStorage` key `apiAddress` through `useSyncExternalStore` — the module-level subscriber set plus `window` `storage` events act as the external store, and the server snapshot returns `null` so the UI can show a "loading" placeholder during hydration. `setApiAddress` normalizes the input (strips any `/api/...` suffix and trailing slash), probes it with `GET /api/health` through the proxy, and only persists to `localStorage` (notifying all subscribers) and applies the address when the probe succeeds. `EditApiAddressModal` validates the URL format, keeps its input in sync with the current address (adjusting state during render, not in an effect), and only closes when the probe succeeds — otherwise it shows "Could not connect to the API at this address."
- **`ProjectUploadContext`** (`src/contexts/ProjectUploadContext.tsx`) owns the wizard form state: `projectName`, `selectedTraceLinkType`, `files`, `errors`, `traceLinkConfiguration`, and `findInconsistencies`. The `FormProvider` takes an `allowedFileTypes` prop from the route and fetches `/api/configuration` (with `X-Target-API`) whenever it runs with an `apiAddress`, exposing `configurationLoading`/`configurationError` and keeping the payload as both `originalTraceLinkConfiguration` and `formData.traceLinkConfiguration`. `updateFormData` automatically resets `findInconsistencies` to `false` whenever `canFindInconsistencies` (`src/components/dataTypes/TraceLinkTypes.tsx`) reports that the uploaded files no longer contain documentation plus an architecture model — inconsistency detection needs exactly those two inputs.
- **`NavigationContext`** (`src/contexts/NavigationContext.tsx`) tracks the currently open project id and owns the leave-project lifecycle. When `currentProjectId` is set, `handleNavigation` opens `ConfirmNavigationModal` ("Navigating away will delete the current project's data from your browser"); confirming deletes the project's OPFS directory via `deleteProjectDirectory`, clears the id, aborts the shared `AbortController` (replacing it with a fresh one for future use), and only then routes. Both result routes register the decoded project id via `setCurrentProjectId` so the guard applies while a result is open; `/view/[id]` clears it on unmount, while `/view-provided/[id]` leaves it set. The shared controller is exposed to consumers — the `/view-provided/[id]` error banner's Retry button (rendered only when `retryAllowed`) fires on it — but the polling fetch on `/view/[id]` uses its own per-fetch controllers aborted on unmount and retry.
- **`HighlightTracelinksContextType`** and **`HighlightInconsistencyContext`** (`src/contexts/`) coordinate cross-panel highlighting in the result viewer; see [Highlighting](architecture/highlighting.md).

## Project submission flow

`MultiStepFormNewProject` (`src/components/multiStepForm/MultiStepFormNewProject.tsx`) orchestrates the four-step wizard — Upload Files, Project Details, Configuration, Summary — with per-step validation from `src/components/multiStepForm/FormValidation.tsx` (at least two files, a type for every file, no more than one architecture model, project name and trace-link type required; the Summary step re-runs the earlier validators and reports the offending step numbers). The stepper lets the user jump to any already-reached step whose predecessors are valid. On the final step ("Calculate Trace Links") it:

1. calls `fetchArdocoApi` from `src/util/ArdocoApi.tsx` with the form state,
2. stores the files actually submitted (`result.usedFiles`) plus metadata for all uploaded files — including the `inconsistencyRequestId` extra — in the browser under the returned `requestId`,
3. redirects to `/view/{encodedRequestId}?type={traceLinkType}&inconsistencies={param}`, where the `inconsistencies` parameter is encoded by `inconsistenciesParam`: `"true"` when the inconsistencies come from the same run (SWATTR), the separate run's request id when a separate SAD-SAM inconsistency run was started, `"failed"` when that separate run could not be started, and `"false"` when no inconsistencies were requested.

`fetchArdocoApi` builds the multipart request per pipeline: `projectName`, an `additionalConfigs` JSON field (empty values filtered out), and the type-specific `inputCode` / `inputText` / `inputArchitectureModel` fields plus `inputArchitectureModelFormat` (the PCM/UML discriminant). It posts to `/api/{api_name lowercased}/start` — e.g. `/api/transarc/start` for TransArC — or to `/api/find-inconsistencies/start` when `findInconsistencies` is set for SWATTR (whose run then returns trace links and inconsistencies together). For the other trace-link types with `findInconsistencies`, it starts a second SAD-SAM inconsistency run alongside the main run via `Promise.allSettled`, reusing the same documentation, architecture model, and configuration, and extends `usedFiles` with the documentation and architecture model so the result view can show them; a failure of the separate run is reported as `inconsistencyError` instead of failing the whole submission. Required file combinations per pipeline are validated explicitly, a missing `requestId` in the response is rejected, and the used files are returned for local storage. The pipeline catalog itself lives in `src/components/dataTypes/TraceLinkTypes.tsx` (see [Domain model](domain.md)).

Failures are handled in the UI: an API error modal offers **Retry** or **View Files Only** — the latter stores the files locally under a fresh uuid v4 storage id and routes to `/view-provided/{storageId}` so the artifacts remain inspectable without a backend result. A separate modal covers failures while writing to browser storage.

The `/load-project` path (`MultiStepFormLoadProject`) is simpler: it validates via `FormValidation.validateExistingProject` (at least one file, at most one architecture model, no more than one file of every other type), generates a `uuid` v4 storage id, stores all uploaded files and metadata locally, and redirects to `/view-provided/{id}`. Its single step is labeled "Visualize Trace Links"; the "Exit" button routes back to `/new-project`.

## Result lifecycle: polling vs. stored projects

`/view/[id]` owns the asynchronous backend run. Its `pollForResult` helper `GET`s `/api/get-result/{id}` (with `X-Target-API`) every 5 seconds for up to 240 seconds: `status: "OK"` returns the payload, `"ACCEPTED"` keeps polling, any other status raises an error carrying the backend message, and the timeout raises a still-processing error. Each fetch attempt runs under its own `AbortController` — aborted on unmount and replaced on retry — and `AbortError`s are swallowed, so navigating away ends polling silently; a superseded (aborted) run must not touch the state of the run that replaced it. While waiting, a "Generating trace links, please wait..." banner is shown. Polling errors surface in `LoadingErrorModal` with **Retry** or **View Files Only** (which clears the error and renders the panels without parsed trace links).

Inconsistency data on `/view/[id]` is resolved through an `InconsistencySource` model: the `inconsistencies` URL parameter maps to `"same"` (SWATTR run, value `"true"` or equal to the trace-link request id), `"separate"` (a distinct request id), `"failed"`, or `"none"`. When the parameter is absent, the page consults `loadInconsistencyRequestId` from the stored project metadata. Same-run inconsistencies are parsed from the trace-link response; a separate run is polled in parallel (again up to 240 seconds) using the same proxy, and only its inconsistencies are used — its SAD-SAM trace links are ignored. The separate outcome is tagged with the `apiAddress|requestId` key that produced it, so loading and error states are derived during render against the current source. A `"failed"` source renders the fixed message "Could not start the inconsistency detection."

On completion the page parses `response.result.traceLinks` and — when the source requested them and they are present — `response.result.inconsistencies`, wraps `ResultDisplay` in `HighlightProvider` and `InconsistencyProvider`, and registers the decoded project id in `NavigationContext` (cleared on unmount). The trace-link type comes from the `type` query parameter (falling back to `SAD_SAM_CODE`), and `displayOptions` are built as that type's `resultViewOptions` with `TRACELINKS` unshifted first; when inconsistencies are shown, `ARCHITECTURE_MODEL` and `DOCUMENTATION` panels are added if missing (inconsistencies reference both artifacts) before `INCONSISTENCIES` is appended.

`/view-provided/[id]` reconstructs a result purely from browser storage: `loadProjectMetaData` returns the stored file types, a stored `TRACELINKS` JSON (`traceLinkType` + `traceLinks`) and/or `INCONSISTENCIES` JSON is parsed into typed models, and `displayOptions` are derived from the stored types via `getResultViewOption`. No backend call happens on this route; load or parse failures surface as an error banner with `retryAllowed={false}`, so it renders the message only. It also does not clear the registered project id on unmount, so the leave guard keeps protecting the stored project until a nav click removes it.

## End-to-end data flow

The non-obvious part of the flow is the split data source after submission: the backend result fetched via `/api/get-result/{id}` contains **only** trace-link (and optionally inconsistency) JSON, while the artifact panels render files that were stored in the browser's Origin Private File System (OPFS) at submission time, keyed by the same request id. `ClientFileStorage` (`src/util/ClientFileStorage.tsx`) creates a per-project directory under `navigator.storage.getDirectory()`, writes files under canonical names — both architecture-model variants share the stored name `Architecture Model`, so the panel loader resolves the actual format through `project.meta.json` — and can delete a project directory recursively. The full storage contract is in [Client-side project storage](architecture/client-storage.md).

```mermaid
sequenceDiagram
    autonumber
    participant UI as Browser UI
    participant PX as proxy.ts rewrite
    participant BE as ARDoCo backend
    participant FS as Browser OPFS storage

    UI->>PX: GET /api/configuration with X-Target-API header
    PX->>BE: NextResponse.rewrite to target /api/configuration
    BE-->>UI: default configuration JSON
    UI->>PX: POST /api/pipeline/start multipart form
    PX->>BE: NextResponse.rewrite to target /api/pipeline/start
    BE-->>UI: requestId
    UI->>FS: storeProjectFiles and storeProjectMetadata under requestId
    UI->>UI: redirect to /view/requestId
    loop every 5 seconds up to 240 seconds
        UI->>PX: GET /api/get-result/requestId
        PX->>BE: NextResponse.rewrite to target /api/get-result/requestId
        BE-->>UI: status ACCEPTED then OK
    end
    UI->>UI: parse traceLinks and optional inconsistencies JSON
    UI->>FS: artifact panels call loadProjectFile keyed by requestId
    FS-->>UI: stored documentation, model, and code files
    UI->>UI: ResultDisplay renders results and stored artifacts
```

*Request and data flow: the browser targets `/api/*`, the proxy in `src/proxy.ts` rewrites each call onto the ARDoCo backend named by `X-Target-API`, submission stores artifacts in OPFS, polling delivers only the result JSON, and the panels combine parsed results with OPFS-stored artifacts.*

The two result routes feed the same viewer from different sources:

```mermaid
flowchart TD
    V["view result page"] -->|"polls /api/get-result/id"| BE["ARDoCo backend"]
    BE -->|"OK payload with traceLinks and inconsistencies JSON"| V
    V -->|"parsed trace links"| HP["HighlightProvider"]
    V -->|"parsed inconsistencies"| IP["InconsistencyProvider"]
    VP["view-provided result page"] -->|"loads and parses stored JSON"| PJ["stored TraceLink and Inconsistency data"]
    PJ --> HP
    PJ --> IP
    HP -->|"trace link state"| TV["TraceLinks and Inconsistencies viewers"]
    IP -->|"inconsistency state"| TV
    RD["ResultDisplay"] -->|"up to 3 resizable panels"| RP["ResultPanel per DisplayOption"]
    RP -->|"TabContent getResultPanel"| TV
    RP -->|"artifact panels"| AV["Documentation, Architecture Model, and Code Model viewers"]
    AV -->|"useDataLoader with loadProjectFile"| OPFS["OPFS project directory keyed by id"]
```

*Result data sourcing: `/view/[id]` parses the polled backend JSON into the highlight contexts, `/view-provided/[id]` parses the same shapes from OPFS, and artifact viewers always load their inputs from the OPFS project directory.*

## Rendering model

The result area is a multi-panel viewer built on `react-resizable-panels`:

- `src/components/traceLinksResultViewer/ResultDisplay.tsx` renders up to three panels (`displayOptions.slice(0, 3)`) inside a resizable `Group` with `Separator`s (`w-0.5 bg-line-strong`, not a fixed green); only the first and last panels are collapsible.
- Each `ResultPanel` has a sticky select to switch its view among all `displayOptions` and a button that opens `FullScreenResultDialog`, a tabbed fullscreen dialog covering every available view. `SearchResultMessage` shows a transient toast summarizing how many trace links / inconsistencies the last click matched.
- `TabContent.getResultPanel` maps each `DisplayOption` to one of five viewers under `views/` — `documentation`, `architectureModel`, `codeModel`, `tracelinks`, and `inconsistencies`. Each view owns its own `parser/`, `dataModel/`, and `viewer/` subfolders.
- The artifact viewers fetch their input with the `useDataLoader` hook plus `loadProjectFile` and parse it into typed view models (documentation sentences, PCM/UML architecture components and edges, ACM code units); the tracelinks and inconsistencies viewers render the shared highlight-context state instead.

Parsers normalize raw payloads before rendering — for example, `TraceLinkParser` adds 1 to backend sentence numbers so the UI can display 1-based sentences. Panel-level changes should be tested for resize/collapse behavior; see [Result viewer](architecture/result-viewer.md).

The result panel chrome and the dialog reuse the same tab content: `ResultPanel` (`src/components/traceLinksResultViewer/ResultPanel.tsx`) wraps a `Panel` (minSize 10, collapsed size 0) with a sticky view `Select` (labeled through `displayOptionName`) and an expand button that passes the currently selected view to `FullScreenResultDialog`; `TabContent.getResultPanel` (with a `headerOffset`) supplies the content in both places.

## Conventions and change entry points

- Most components are `'use client'`; keep client-side rendering constraints in mind.
- The `@/*` import alias maps to `./src/*` (`tsconfig.json`).
- File-type discriminants live in `src/components/dataTypes/` and drive validation, request building, and panel selection.
- Colors and fonts come from the `@theme` tokens in `src/app/globals.css`; prefer token utilities (`bg-surface`, `text-ink`, `border-line`) over raw hex values so the ardoco.de look stays consistent.
- `react-resizable-panels` is central to the result layout.

Where to start when changing the architecture:

- Routing or page-level behavior: `src/app/` and `next.config.ts`.
- Upload state or form rules: `src/contexts/ProjectUploadContext.tsx` and `src/components/multiStepForm/`.
- `/api/*` behavior: `src/proxy.ts` (rewrite target, header validation) and the call sites above.
- Backend request or polling logic: `src/util/ArdocoApi.tsx` and `src/app/view/[id]/page.tsx`.
- Local persistence: `src/util/ClientFileStorage.tsx`.
- Result visualization: `src/components/traceLinksResultViewer/`.

## Subsystem index

- [Result viewer](architecture/result-viewer.md) — multi-panel layout, viewers, and fullscreen mode.
- [Highlighting](architecture/highlighting.md) — cross-panel highlight state and interaction model.
- [Project forms](architecture/project-forms.md) — wizard steps, validation, and configuration editing.
- [Client-side project storage](architecture/client-storage.md) — the OPFS contract keyed by request id.
- [ARDoCo backend API](integrations/ardoco-backend-api.md) — the endpoints reached through the `/api/*` rewrite.
