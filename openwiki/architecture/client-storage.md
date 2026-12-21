---
type: "Reference"
title: "Client-side project storage"
description: "How TraceView persists projects in the browser's Origin Private File System: one OPFS directory per project keyed by request id or uuid, project.meta.json with per-file metadata plus the inconsistency request id, the shared 'Architecture Model' stored name, load and delete semantics, and the navigation guard that deletes stored projects and aborts in-flight requests."
tags: [architecture, opfs, client-storage, persistence, navigation-guard]
verified:
  - by: openwiki/0.11.0
    at: 2026-12-21T14:30:10.188Z
sources:
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-8d46e58add4326fa55236087
    resource: repo://src/app/layout.tsx
  - id: openwiki-source-0d5b307dc3c3ba953f2497f6
    resource: repo://src/app/load-project/page.tsx
  - id: openwiki-source-a1639c9a3e7858fc041e3486
    resource: repo://src/app/view-provided/%5Bid%5D/page.tsx
  - id: openwiki-source-480c0862686116627e432a75
    resource: repo://src/app/view/%5Bid%5D/page.tsx
  - id: openwiki-source-72a85485fca1a67a020bae1b
    resource: repo://src/components/ConfirmNavigationModal.tsx
  - id: openwiki-source-28240b71396445a9b16b9ec1
    resource: repo://src/components/dataTypes/DisplayOption.tsx
  - id: openwiki-source-06a545c3ec24db962b570b5b
    resource: repo://src/components/dataTypes/FileType.tsx
  - id: openwiki-source-becd25491b260c26a078a2a7
    resource: repo://src/components/LoadingErrorModal.tsx
  - id: openwiki-source-eeb0a8745afbccaaef2fd631
    resource: repo://src/components/multiStepForm/FormValidation.tsx
  - id: openwiki-source-c7cbbc82631cbb6c1b9eb17f
    resource: repo://src/components/multiStepForm/MultiStepFormLoadProject.tsx
  - id: openwiki-source-88dce854b56324c05642b85c
    resource: repo://src/components/multiStepForm/MultiStepFormNewProject.tsx
  - id: openwiki-source-b667c765083db63ac4342e49
    resource: repo://src/components/NavBar.tsx
  - id: openwiki-source-f0d65a88f2f7215f2be0bf06
    resource: repo://src/components/traceLinksResultViewer/ResultDisplay.tsx
  - id: openwiki-source-6953594aa99c94ce83a4b2f0
    resource: repo://src/components/traceLinksResultViewer/views/architectureModel/ArchitectureModelViewer.tsx
  - id: openwiki-source-bd745522a282f598a7544259
    resource: repo://src/components/traceLinksResultViewer/views/codeModel/CodeModelViewer.tsx
  - id: openwiki-source-fca3d1e830ee797e5114798b
    resource: repo://src/components/traceLinksResultViewer/views/documentation/DocumentationViewer.tsx
  - id: openwiki-source-0326381582d5ae33b962835e
    resource: repo://src/contexts/NavigationContext.tsx
  - id: openwiki-source-23142502da3ac732ed7c0575
    resource: repo://src/util/ArdocoApi.tsx
  - id: openwiki-source-e051603d633d250ba9408670
    resource: repo://src/util/ClientFileStorage.tsx
  - id: openwiki-source-b2674f11a5f554c55297d247
    resource: repo://src/util/useDataLoader.ts
  - id: openwiki-source-b60decb03ea1c257f6cfbbf7
    resource: repo://test/test-sadsam-json.json
generated: { by: "openwiki/0.11.0", at: "2026-12-21T14:30:10.188Z" }
---

# Client-side project storage

TraceView keeps every project artifact — documentation, architecture model, code model, and (for loaded projects) trace-link and inconsistency JSON — in the browser's Origin Private File System (OPFS). There is no server-side artifact store: the ARDoCo backend receives the files once per submission and later returns only result JSON, while the result viewer always re-reads the artifacts from local browser storage. This page documents the storage module (`src/util/ClientFileStorage.tsx`), the two form flows that write into it, the view pages that read from it, and the `NavigationContext` guard that deletes a stored project when the user leaves. See [Architecture](../architecture.md) for how this fits into the overall client architecture and [Project forms](project-forms.md) for the wizard steps themselves.

## Storage location and layout

All storage functions start from the OPFS root via `navigator.storage.getDirectory()` and resolve one sub-directory per project with `getDirectoryHandle(projectId, {create: true})` (the readers `loadProjectMetaData` and `loadInconsistencyRequestId` open the directory without `create`). The project id is the storage key, and there are three writers that choose it:

- the **new-project wizard's success path** keys the directory by the `requestId` returned by the backend start call,
- the **new-project wizard's View-Files-Only fallback** and the **load-project flow** key it by a locally generated `uuidv4`.

Ids are `encodeURIComponent`-encoded when placed into routes and `decodeURIComponent`-decoded again in the view pages, so the decoded route id always matches the directory name in OPFS.

Within a project directory, each artifact is stored under a canonical name produced by `getStoredFileName`, plus one metadata file:

```text
OPFS root/
└── <projectId>/
    ├── project.meta.json
    ├── Documentation
    ├── Architecture Model      (shared name for PCM and UML)
    ├── Code Model
    ├── TraceLinks              (only present for loaded projects)
    └── Inconsistencies         (only present for loaded projects)
```

`project.meta.json` is a JSON object written with pretty-printing. It contains a `files` array with one entry per uploaded file plus the optional `inconsistencyRequestId` extra:

```json
{
  "files": [
    {
      "fileType": "PCM",
      "storedFileName": "Architecture Model",
      "originalName": "example.repository"
    },
    {
      "fileType": "Documentation",
      "storedFileName": "Documentation",
      "originalName": "docs.txt"
    }
  ],
  "inconsistencyRequestId": "..."
}
```

The `inconsistencyRequestId` records the request id of the inconsistency detection: it equals the main project request id when inconsistencies come from the same SWATTR run, is a separate id when the wizard started a dedicated inconsistency detection, and is absent when none was requested or the separate run could not be started (the extras spread means no key is written). `readMetadataFromFile` still accepts the older array-only format — a bare JSON array of file entries is wrapped as `{files: parsed}` on read — so projects stored by previous versions remain loadable.

### Stored-name rule

`getStoredFileName` maps a `FileType` to the on-disk name:

| `FileType` value | Stored file name |
| --- | --- |
| `PCM` / `UML` | `Architecture Model` (both share one name) |
| `Documentation` | `Documentation` |
| `Code Model` | `Code Model` |
| `TraceLinks` | `TraceLinks` |
| `Inconsistencies` | `Inconsistencies` |

Two invariants follow from the write design:

- **Writes are not transactional.** `storeProjectFiles` and `storeProjectMetadata` are two independent calls; a failure between them can leave files without metadata, and a failure inside `storeProjectFiles` can leave a partial set of files.
- **Metadata and file bodies can diverge in the new-project flow.** The wizard stores file bodies only for `result.usedFiles` (the files actually included in the multipart request(s)) but writes metadata for all of `formData.files`, so metadata can list an artifact whose body was never stored — the metadata entry resolves to a `loadProjectFile` `null` and the panel shows its "not found" fallback.
- **Read-back is lossy when metadata is lost.** `convertStringToFileType` defaults the shared stored name `"Architecture Model"` to UML and maps unknown type strings to `FileType.NONE`, for which `getResultViewOption` has no panel mapping — and the architecture viewer dispatches on the returned type (`parsePCM` vs `parseUMLModel`), so a stored PCM model renders correctly only while its metadata entry survives.
- **The `Architecture Model` name is a deliberate ambiguity.** `getStoredFileName` returns it for both PCM and UML; the file name alone no longer reveals the stored format, so `project.meta.json` is the only record of the actual format and of the original file names. The form validators cap projects at one architecture model (PCM and UML combined count toward a single limit), which is what prevents two models from colliding on the shared name — the storage layer itself would silently overwrite, since a second write to the same handle replaces the first file.

## The `ClientFileStorage` API

`src/util/ClientFileStorage.tsx` exposes six async functions, all guarded against server execution:

| Function | Responsibility | Error behavior |
| --- | --- | --- |
| `storeProjectFiles(projectId, uploadedFiles)` | Creates the project directory and writes each file under `getStoredFileName(file.fileType)` via `createWritable()` | Throws on SSR; storage errors propagate to the caller |
| `storeProjectMetadata(projectId, uploadedFiles, extras?)` | Writes `project.meta.json` as `{files, ...extras}` with `fileType`, `storedFileName`, and `originalName` per file | Throws on SSR; storage errors propagate to the caller |
| `loadProjectFile(projectId, fallbackType)` | Resolves the actual stored type/name from metadata, reads the file text, returns `{content, fileType}` | `NotFoundError` → `null`; other errors rethrow; SSR throws |
| `loadProjectMetaData(projectId)` | Reads `project.meta.json` and returns the stored types as `FileType[]` via `convertStringToFileType` | Errors (including a missing directory) propagate; SSR throws |
| `loadInconsistencyRequestId(projectId)` | Returns the stored `inconsistencyRequestId`, or `undefined` | SSR throws; any read failure is warned and returned as `undefined` |
| `deleteProjectDirectory(projectId)` | `removeEntry(projectId, {recursive: true})` on the OPFS root | SSR is a warn-and-return no-op; all failures are logged and swallowed |

Every function begins with a `typeof window === "undefined"` check: the store and load functions throw a dedicated `"This function must be executed on the client side."` error on the server, while `deleteProjectDirectory` only warns and returns — a deliberate asymmetry that makes the confirmed-navigation delete a no-op rather than a crash during SSR. Together with the swallowed removal failures inside `deleteProjectDirectory`, deletion is best-effort and never a precondition of navigation.

### Read semantics of `loadProjectFile`

`loadProjectFile` never trusts the caller's type blindly. It:

1. computes the candidate stored name from the `fallbackType` argument,
2. tries to read `project.meta.json` and looks up the entry whose `storedFileName` matches; if found, the actual type comes from the metadata's `fileType` (via `convertStringToFileType`) and the file name is re-derived from that type,
3. falls back to the caller's `fallbackType` and its stored name when metadata is missing or unreadable (logged as a warning, not fatal),
4. reads the file text and returns `{content, fileType}`, or `null` when the file lookup raises `NotFoundError`; any other error is rethrown.

Two consequences matter for callers:

- The directory lookup in `loadProjectFile` uses `create: true`, so probing an unknown project id creates an empty OPFS directory as a side effect before the file lookup fails and returns `null`.
- `convertStringToFileType` maps exact `FileType` values to themselves, defaults the shared name `"Architecture Model"` to `UML`, and maps anything unknown to `FileType.NONE`. Combined with the metadata fallback, a stored architecture model whose metadata entry is lost is read back as UML.

### Error asymmetry between the two readers

`loadProjectFile` converts `NotFoundError` into `null` so viewers can render a "not found" fallback, but `loadProjectMetaData` performs no error handling at all: a missing project directory or unreadable meta file rejects its promise. The `/view-provided/[id]` page calls `loadProjectMetaData` outside its `try`/`catch` (which only wraps the trace-link and inconsistency parsing), so opening a stale or nonexistent stored-project URL leaves the page in its loading state instead of showing the error banner — and that banner's Retry button is rendered with `retryAllowed={false}` anyway. `loadInconsistencyRequestId` is the tolerant counterpart: it wraps the metadata read in a `try`/`catch` and degrades to `undefined`.

## Write paths: how projects get stored

### New-project wizard (`MultiStepFormNewProject`)

On the final wizard step ("Calculate Trace Links"), `handleSubmit` first calls `fetchArdocoApi`, which decides which files are actually submitted to the backend and returns them as `usedFiles` (for non-SWATTR runs with requested inconsistencies, the documentation and architecture model are always included in `usedFiles` so the result view can display them alongside the inconsistencies). Only after the backend call succeeds:

1. `storeProjectFiles(jsonResult.requestId, result.usedFiles)` stores the submitted file bodies under the backend request id,
2. `storeProjectMetadata(jsonResult.requestId, formData.files, {inconsistencyRequestId: result.inconsistencyRequestId})` writes metadata for **every** uploaded file plus the inconsistency request id,
3. `nextStep` redirects to `/view/{encodedRequestId}?type={traceLinkType}&inconsistencies={param}`, where the `inconsistencies` param is `"failed"` when the separate run could not be started, `"false"` when none was requested, `"true"` for a same-run (SWATTR) detection, and the separate request id otherwise.

Failures are surfaced distinctly, with different recovery affordances:

- A **backend error** (the `fetchArdocoApi` call fails) opens the two-button `LoadingErrorModal` ("An Error Occurred"), whose **View Files Only** button runs the fallback below and whose **Retry** button *merely closes the modal* — it does not re-issue the backend call; the user retries by clicking "Calculate Trace Links" again. Overlay clicks do nothing (`onClose` is a deliberate no-op), so the modal can only be dismissed via its buttons.
- A **storage error** (either `storeProjectFiles` or `storeProjectMetadata` throws) opens the single-button `ErrorModalFileUpload` (a "Okay"-only dialog also titled "An Error Occurred") and aborts the redirect — no project directory is navigated to.

The **View Files Only** fallback (`viewFilesOnly`) does not retry the backend call. It generates a **fresh `uuidv4()` storage id**, stores **all** `formData.files` with plain metadata (no inconsistency extras — a View-Files-Only project therefore has no stored `inconsistencyRequestId`), and routes to `/view-provided/{storageId}`. The artifacts remain inspectable without a backend result, keyed by a new id rather than the failed request id.

### Load-project flow (`MultiStepFormLoadProject.handleSubmit`)

The single-step load-project flow generates `storageId = uuidv4()`, stores **all** uploaded files (the `/load-project` route mounts the `FormProvider` with `Object.values(FileType)` — every type, including `TraceLinks` and `Inconsistencies` JSON) plus metadata, and redirects via `redirect()` to `/view-provided/{storageId}`. Storage errors here are only logged: `handleSubmit`'s `catch` logs, sets `loading = false`, and the function still returns the storage id, so `nextStep` proceeds to `redirect(...)` and a partially stored project can reach the viewer.

One validation gap is visible at the storage layer: `validateFiles` (new-project) rejects files whose type was never selected (`FileType.NONE`, literal value `"Select file type"`), but `validateExistingProject` for load-project has no such check. An untyped file in the load flow is therefore stored under the literal `NONE` value `"Select file type"`, comes back from `loadProjectMetaData` as `FileType.NONE`, and makes `getResultViewOption` throw during the `/view-provided` render since no panel mapping exists for it.

## Read paths: how the viewer loads stored data

### `/view-provided/[id]` reconstructs a result purely from storage

No backend call is involved:

1. `loadProjectMetaData(id)` returns the stored `FileType[]`,
2. the types drive the viewer panels through `getResultViewOption` (Documentation, Architecture Model, Code Model, TraceLinks, Inconsistencies),
3. a stored `TraceLinks` JSON (`traceLinkType` + `traceLinks`) and/or `Inconsistencies` JSON is loaded with `loadProjectFile` and parsed into the typed viewer models; parse failures set the error banner.

An id-handling quirk: the metadata call uses the raw route param `id` while the file loads use the decoded `uriDecodedId`. For ids that survive URI encoding unchanged the two are the same string; an id containing characters that get percent-encoded would look up metadata and file bodies in different OPFS directories.

### `/view/[id]` consults the stored inconsistency request id

When the `inconsistencies` URL parameter is absent (for example on a refreshed or shared link to a backend-polled result), the page calls `loadInconsistencyRequestId(uriDecodedId)` and derives the inconsistency source from the stored metadata: same-run, separate run, or none — mirroring the `inconsistencies` param semantics the wizard encoded into the URL.

### The artifact panels read from OPFS on both pages

The artifact panels always re-read their input from OPFS, on both pages. The chain is `ResultDisplay` → `ResultPanel` (one per display option) → `getResultPanel` in `TabContent`, which maps each `DisplayOption` to the panel components `DocumentationViewer`, `ArchitectureModelViewer`, and `CodeModelViewer`; each artifact panel loads through the `useDataLoader` hook plus `loadProjectFile`, keyed by the route id. They run identically on `/view/[id]` and `/view-provided/[id]`, which means the panels of a backend-polled result also read the artifacts from the OPFS directory that the wizard stored under the same `requestId`. (The trace-link and inconsistency panels differ: their parsed data arrives via props/contexts from the page itself — from storage on `/view-provided`, from the poll response on `/view/[id]`.) When a file is missing (`loadProjectFile` → `null`), the viewers render their empty/raw-content fallbacks instead of panel content.

## Navigation guard and delete-on-leave

`NavigationProvider` wraps every page in `src/app/layout.tsx` (inside `ApiAddressProvider`, around `NavBar` and the page content) and owns three pieces of state: the currently open `currentProjectId`, the pending `nextPath`, and a shared `AbortController`. Its `ConfirmNavigationModal` is rendered globally inside the provider — next to the page content, not per page.

The flow:

- `handleNavigation(path)` pushes the route directly when no project is active; when `currentProjectId` is set it instead opens the globally rendered `ConfirmNavigationModal` — a headlessui dialog titled **"Leave Page?"** with the copy "Navigating away will delete the current project's data from your browser. Are you sure you want to continue?" and **Cancel** / **Leave Page** buttons. Overlay clicks and Escape trigger the same close-without-deleting path as Cancel (`onClose` is wired to `onCancel`).
- Confirming runs `confirmAndNavigate`, which — when a project is active — deletes the project's OPFS directory recursively via `deleteProjectDirectory`, clears `currentProjectId`, aborts in-flight requests through the shared controller, and only then calls `router.push(nextPath)`.
- `abortController()` aborts with the reason `"User is leaving the page or navigating away."` and immediately installs a fresh `AbortController`, so later requests get a usable signal.
- Cancelling (button, overlay, or Escape) only closes the modal and drops `nextPath`; stored data is untouched.

Because `deleteProjectDirectory` swallows and only logs failures, a confirmed navigation proceeds to the new route even if the directory could not be removed — deletion is best-effort, not a precondition of navigation.

### Abort wiring

The shared controller still exists, but it no longer drives the polling pages. `/view/[id]` runs its `pollForResult` loop (`GET /api/get-result/{id}` every 5 seconds for up to 240 seconds) and its separate inconsistency poll on **local per-effect `AbortController`s** whose cleanup aborts them when the effect re-runs or the page unmounts; `fetchResult` swallows `AbortError` (an aborted run must not set the error state of the run that replaced it). A confirmed leave therefore ends polling through page **unmount** (the route change triggers the effect cleanup), not through the shared abort. The modal's **Retry** path creates its own local controller that the guard cannot cancel. The only remaining consumer of the shared controller is `/view-provided`'s error banner, whose `ErrorDisplay` Retry button would pass `controller.signal` — but it renders with `retryAllowed={false}`.

### Project-id registration asymmetry

Both result pages register their decoded id via `setCurrentProjectId` on mount, but they differ on cleanup:

- `/view/[id]` clears the id in its unmount cleanup, disarming the guard once the page is left.
- `/view-provided/[id]` registers the id with the cleanup commented out, so the guard stays armed after the viewer is gone — a later guarded navigation will still prompt for, and delete, that stored project.

### Coverage boundaries of the guard

Only callers of `handleNavigation` are guarded, but `NavBar` routes every internal link through it: the desktop navigation links and ARDoCo logo, **and** the mobile menu's links and logo, all prevent the default anchor behavior and call `handleNavigation` (the mobile wrapper additionally closes the menu before doing so). Browser back/forward navigation and tab close bypass `handleNavigation` entirely, so those paths leave a stored project in place without prompting.

## Project lifecycle

```mermaid
stateDiagram-v2
    [*] --> Stored: submit stores files and project.meta.json under projectId
    Stored --> Viewed: redirect to /view or /view-provided sets currentProjectId
    Viewed --> Viewed: cancel leave dialog
    Viewed --> Deleted: confirm leave dialog
    Deleted --> [*]: directory removed recursively and requests aborted
    Stored --> Gone: browser clears site data or evicts OPFS storage
    Gone --> [*]
```

*Lifecycle of a locally stored project: either form stores the artifacts under a project id, the viewer registers the id in `NavigationContext`, and the project leaves existence either by a confirmed navigation (explicit recursive delete) or by the browser discarding the storage.*

Paths that bypass the guard (browser back, tab close, reload) leave the project in the `Stored` state; it then survives until a later confirmed navigation deletes it or the browser discards the data.

The confirmed-navigation interaction across components:

```mermaid
sequenceDiagram
    autonumber
    participant NAV as NavBar link
    participant CTX as NavigationContext
    participant MOD as ConfirmNavigationModal
    participant FS as ClientFileStorage OPFS
    participant RTR as Next router

    NAV->>CTX: handleNavigation(path)
    CTX->>MOD: open leave dialog when currentProjectId is set
    alt user cancels
        MOD->>CTX: cancelNavigation
        CTX-->>NAV: stay on page, stored project kept
    else user confirms
        MOD->>CTX: confirmAndNavigate
        CTX->>FS: deleteProjectDirectory(projectId) recursive
        CTX->>CTX: setCurrentProjectId(null)
        CTX->>CTX: abort shared controller and install a fresh one
        CTX->>RTR: router.push(nextPath)
    end
```

*Confirmed navigation: the guard deletes the OPFS project directory, disarms itself, aborts through the shared controller, and then performs the route change; cancelling leaves everything untouched.*

## Failure semantics and operational implications

- **Local artifacts are ephemeral by design.** The backend returns only trace-link and inconsistency JSON from `/api/get-result/{id}`; it never re-serves the uploaded artifact files, and the artifact panels always re-read them from OPFS on both view pages. Clearing browser storage (site data) or confirming the leave dialog therefore permanently removes the locally stored artifacts — there is no way to re-fetch them for the viewer.
- **Stale ids fail asymmetrically.** `loadProjectFile` turns a missing file into `null` (viewers show fallbacks), while `loadProjectMetaData` rejects; because `/view-provided` calls it outside its error handling, a deep link to an expired stored project id stalls the page in its loading state.
- **Partial storage is possible.** The two-step, non-transactional write can leave files without metadata (new-project) or a partially stored project that still navigates to the viewer (load-project).
- **No dedicated tests.** The repository has no test script or storage-specific test suite (only `dev`, `build`, `start`, and `lint` in `package.json`); CI verification for this subsystem is the `npm run build` gate, so changes to the storage contract need manual browser verification.

## Related pages

- [Architecture](../architecture.md) — overall routing, contexts, and the end-to-end data flow around this storage layer.
- [Project forms](project-forms.md) — the wizard steps, validation, and configuration editing that feed `handleSubmit`.
- [Result viewer](result-viewer.md) — the panels that consume `loadProjectFile` and the parsed result JSON.
- [ARDoCo backend API](../integrations/ardoco-backend-api.md) — the backend contract (`requestId`, `usedFiles`, inconsistency runs) that decides what gets stored.
- [Domain model](../domain.md) — artifact types, pipeline combinations, and project identity.
- [Workflows](../workflows.md) — the user journeys that create, view, and abandon stored projects.
- [Operations](../operations.md) — build, deployment, and the note that clearing browser storage affects the provided-project flow.
