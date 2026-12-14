# Veryfi Make.com App — Development Guide

Custom [Make.com](https://www.make.com) integration for [Veryfi](https://www.veryfi.com) document AI / OCR APIs. Mirrors the existing [Veryfi Zapier app](../zapier-app) as a set of Make modules.

> The user-facing description shown to scenario builders inside Make lives in [`readme.md`](readme.md). This file (`DEVELOPMENT.md`) is the developer guide for working on the app source.

## Modules

Action modules:

- **Extract Data From Invoice** – `POST /api/v8/partner/documents/`
- **Extract Data From Receipt** – `POST /api/v8/partner/documents/`
- **Extract Data From Check** – `POST /api/v8/partner/checks/`
- **Extract Data From Bank Statement** – `POST /api/v8/partner/bank-statements/`
- **Extract Data From W-9** – `POST /api/v8/partner/w9s/`
- **Extract Data From W-2** – `POST /api/v8/partner/w2s/`
- **Extract Data From Driver License** – `POST /api/v8/partner/any-documents/` (`blueprint_name=us_driver_license`)
- **Extract Data From Passport** – `POST /api/v8/partner/any-documents/` (`blueprint_name=passport`)
- **Extract Data From Any Document** – `POST /api/v8/partner/any-documents/` (blueprint chosen via dropdown)
- **Classify Document** – `POST /api/v8/partner/classify/`

Search module:

- **List Blueprints** – `GET /api/v8/partner/blueprints/`

Universal module:

- **Make an API Call** – arbitrary authorized request against the Veryfi API.

A custom IML function `transformConfidence(body)` is also shipped and can be called from any module's mapping panel to flatten Veryfi's `confidence_details` responses into the Zapier-style `field`, `field__score`, `field__ocr_score` shape.

## Repository layout

```text
.
├── makecomapp.json         # SDK manifest (origins, app id, components map)
├── base.imljson            # baseUrl, shared headers, error handler, log.sanitize
├── common.imljson          # shared common data (none)
├── readme.md               # in-Make app description (shown to scenario builders)
├── connections/veryfi/     # API key connection (Client ID / Username / API Key)
├── functions/transformConfidence/  # custom IML function
├── rpcs/listBlueprints/    # dynamic options RPC for Any Document module
├── modules/                # action / search / universal modules
└── .secrets/               # local Make API token (gitignored)
```

## Authentication

Veryfi credentials live on the [Keys page](https://app.veryfi.com/api/settings/keys/) of any Veryfi account. The connection captures three fields:

| Make field | Veryfi field | Header sent |
|------------|--------------|-------------|
| Client ID  | `CLIENT ID`  | `CLIENT-ID: <client_id>` (always required) |
| Username   | `USERNAME`   | Optional; only used with legacy keys |
| API Key    | `API KEY`    | `Authorization` (masked in logs) |

The `Authorization` header depends on the key type (see `general/base.iml.json` and `connections/veryfi/veryfi.communication.iml.json`):

- **Client-scoped keys (recommended)** start with `vrfk_` and are sent as `Authorization: Bearer <api_key>`. No username needed.
- **Legacy keys** (anything else) are sent as `Authorization: apikey <username>:<api_key>` and need the Username field.

The IML expression is `if(indexOf(apiKey, 'vrfk_') == 0, 'Bearer ' + apiKey, 'apikey ' + username + ':' + apiKey)` (IML has no `startsWith`).

The connection's validation step calls `GET https://api.veryfi.com/api/v8/partner/documents/schema/`, which requires valid credentials. Both auth headers are listed in `base.imljson`'s `log.sanitize` block, so they are masked in Make DevTool / scenario logs.

## Local development

Two supported workflows; pick whichever fits your tooling.

### Option A: VS Code "Make Apps Editor" extension

1. Install the [Make Apps Editor extension](https://marketplace.visualstudio.com/items?itemName=integromat.makecomapp).
2. Get a Make API token: Profile → API → "Add token" with scopes `sdk-apps:read` and `sdk-apps:write`.
3. Save the token to `.secrets/apikey` (gitignored).
4. In the extension's tree view, choose **Open Local Folder**, point at this repo, and click **Deploy to Make**.
5. The first deploy creates the app on Make; subsequent deploys push your edits.

### Option B: `@integromat/make-cli`

```bash
npm install -g @integromat/make-cli
echo "<your-make-api-token>" > .secrets/apikey

# First time only — create the app on the Make side:
make-cli sdk-apps create \
  --name=veryfi --label='Veryfi' --theme='#0074d9' \
  --language=en --audience=global

# Push every section to Make:
make-cli deploy --local-dir .
```

## Testing

Make.com private apps are tested by adding the module to a real scenario in your Make organization:

1. After deploying, log into Make.
2. Create a new scenario, add a `Veryfi: Extract Data From Invoice` module (it will show a `Private` tag).
3. Click `Create a connection`, enter your Veryfi `Client ID` and `API Key` (plus `Username` for a legacy key). Test once with a `vrfk_` key and once with a legacy key.
4. Drop a sample invoice into a `Download a file` upstream module (HTTP, Google Drive, etc.) and map its file output into the Veryfi module.
5. Click **Run once** and inspect the bundle.
6. Open Make DevTool to verify the `Authorization` scheme (`Bearer` for `vrfk_` keys, `apikey` for legacy) and that `CLIENT-ID` and `Authorization` headers are sanitized in the request log (required for app review).

The custom IML function ships with Mocha-style tests in [`functions/transformConfidence/test.js`](functions/transformConfidence/test.js). Make's editor runs them automatically when the function is saved; they can also be run locally via the IML test feature in the VS Code extension.

## Map: Zapier app → Make app

| Zapier `creates/*` | Make `modules/*` | Endpoint |
|---|---|---|
| `process_invoice` | `processInvoice` | `POST /api/v8/partner/documents/` |
| `process_receipt` | `processReceipt` | `POST /api/v8/partner/documents/` |
| `process_check` | `processCheck` | `POST /api/v8/partner/checks/` |
| `process_bank_statement` | `processBankStatement` | `POST /api/v8/partner/bank-statements/` |
| `process_w_9` | `processW9` | `POST /api/v8/partner/w9s/` |
| `process_w_2` | `processW2` | `POST /api/v8/partner/w2s/` |
| `process_driver_license` | `processDriverLicense` | `POST /api/v8/partner/any-documents/` |
| `process_passport` | `processPassport` | `POST /api/v8/partner/any-documents/` |
| `process_any_document` | `processAnyDocument` | `POST /api/v8/partner/any-documents/` |
| `document_classify` | `classifyDocument` | `POST /api/v8/partner/classify/` |
| `triggers/fetch_blueprint_choices` (hidden) | `rpcs/listBlueprints` + `modules/listBlueprints` | `GET /api/v8/partner/blueprints/` |
| `utils.js#transformConfidenceResponse` | `functions/transformConfidence` (opt-in) | – |

## Sensitive data

Many Veryfi modules process documents containing personal or financial data (W-2, W-9, driver license, passport, bank statement, check). Each module's `file_data` field carries a reminder. Auth headers are sanitized in scenario logs by `base.imljson`. Do not commit real credentials, sample documents, or production responses to this repo.

## Publishing

After private testing:

1. In Make's app editor, click **Publish** to generate an invite link (community app).
2. Toggle each module's `Public` flag.
3. Submit the **Review** form to request listing in Make's [integration directory](https://www.make.com/en/integrations).

See the [official review prerequisites](https://developers.make.com/custom-apps-documentation/app-review/prerequisites) for the full checklist.
