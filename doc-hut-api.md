# DOC Hut API Integration (Design Notes)

## Goal
Surface hut status and alerts to help users decide on multi-day trips. The app only needs to answer:
- Is the hut open?
- Are there active alerts?

## Endpoints Observed
Base: `https://api.doc.govt.nz/v2`

### List huts (summary)
`GET /huts`
Example response item:
```json
{
  "assetId": 100061482,
  "name": "Pinnacles Hut",
  "status": "OPEN",
  "region": "Canterbury",
  "y": 5170189,
  "x": 1469466
}
```

### Hut detail
`GET /huts/{assetId}/detail`
Example response:
```json
{
  "assetId": 100081275,
  "name": "Angelus Hut",
  "locationString": "Nelson Lakes National Park",
  "numberOfBunks": 28,
  "facilities": [
    "Heating",
    "Mattresses",
    "Toilets - non-flush",
    "Water from tap - not treated, boil before use",
    "Water supply"
  ],
  "hutCategory": "Serviced",
  "proximityToRoadEnd": null,
  "bookable": true,
  "introduction": "This is a serviced 28-bunk hut in the Nelson Lakes area.",
  "introductionThumbnail": "https://www.doc.govt.nz/thumbs/large/link/38b101fc618b4d39bc936377ba77c7b9.aspx",
  "staticLink": "https://www.doc.govt.nz/link/fed663cc1eca4cdd9036423746e566c4.aspx",
  "region": "Nelson/Tasman",
  "place": "Nelson Lakes National Park",
  "status": "OPEN",
  "x": 1579151,
  "y": 5362601
}
```

### Hut alerts
`GET /huts/{assetId}/alerts`
Requires header: `x-api-key: <DOC_API_KEY>`
Example response (truncated):
```json
[
  {
    "assetId": 100081275,
    "name": "Angelus Hut",
    "alerts": [
      {
        "displayDate": "19 November 2025",
        "heading": "Predator control for Nelson Lakes National Park",
        "detail": "<p>...1080... Dogs are prohibited...</p>"
      }
    ]
  }
]
```

## How It Fits in v1
The base app is client-only. DOC alerts and status are informational:
- For huts tied to a trip card, show:
  - `status` (OPEN/CLOSED).
  - Alerts badge if any alerts exist.
  - Link to DOC hut page (from detail response `staticLink`).

### Suggested Flow
1) Maintain a curated hut list in `src/data/places.ts` with `docHut.assetId`.
2) On trip card render:
   - Fetch `GET /huts/{assetId}/detail` to get `status` and `staticLink`.
   - Fetch `GET /huts/{assetId}/alerts` for alerts.
3) Cache results per `assetId` in `localStorage` for 1-6 hours.
4) Show a compact status line:
   - `OPEN` / `CLOSED`
   - `Alerts` if `alerts.length > 0`

### Minimal Data Model (per hut)
```ts
type DocHutInfo = {
  assetId: number;
  name: string;
  status: "OPEN" | "CLOSED" | string;
  staticLink?: string;
  alertsCount: number;
  alertsPreview?: { heading: string; displayDate: string }[];
};
```

## API Key Handling (v1 constraint)
The alerts endpoint requires `x-api-key`. In a fully client-side app, the key is exposed.
- **Option A (v1 quick):** keep key in `VITE_DOC_API_KEY` and accept exposure risk.
- **Option B (recommended next):** add a tiny serverless proxy to hide the key.

## UX Notes
- Alerts should be a short badge with a popover or expand-on-click for details.
- If `status !== "OPEN"`, dim the hut and show a warning icon.
- If fetch fails, show "DOC status unavailable".

## Open Questions
- Do we need the full huts list or only a curated subset?
- Is a proxy acceptable for v1 to protect the API key?
- What cache TTL is acceptable for hut status/alerts?
