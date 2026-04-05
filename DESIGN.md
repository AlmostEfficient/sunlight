# Design Doc: Auckland Day Trips Weather

## Overview
A client-side Vite + React app that lists 1-3 day trips outside Auckland with 1-3 day weather forecasts, so users can decide where to drive. Some trips include DOC hut options for multi-day stays.

## Goals
- Provide a simple list of nearby day trips with weather for the next 1-3 days.
- Keep v1 fully client-side with fast load and minimal setup.
- Make it easy to compare rainy vs. clear options at a glance.
- Support multi-day stays with DOC hut links (info only, no bookings).

## Non-goals (v1)
- User accounts, saved trips, or personalization.
- Real-time road conditions or live traffic routing.
- Booking flow inside the app.
- Backend services or data storage.

## Users and Use Cases
- Auckland resident looking for a day drive with good weather.
- Small groups planning a 2-3 day trip with a hut stay.

## Functional Requirements
- Display a curated list of 1-3 day trip destinations outside Auckland.
- For each destination show:
  - Short description and drive time (approx).
  - Weather forecast for the next 1-3 days (daily summary).
  - Key weather indicators: max/min temp, rain chance, wind.
  - Optional DOC hut badge with link to booking page.
- Filters:
  - Trip length (1 day, 2 days, 3 days).
  - Weather (avoid rain, mild temps).
- Fast initial load with cached weather data when possible.

## Data Sources
### Places dataset (static)
- Curated list stored in `src/data/places.ts`.
- Fields:
  - `id`, `name`, `region`, `summary`
  - `lat`, `lon`
  - `driveTimeHours`, `tripLengthDays`
  - `docHut` (optional): `name`, `bookingUrl`
  - `tags` (e.g., coastal, forest, geothermal)

### Weather API (client-side)
Option A (recommended for v1): Open-Meteo
- No API key required, public endpoint.
- Daily forecasts by lat/lon.
Option B: MetService or commercial providers
- Better local accuracy, but requires API key (not ideal for client-only).

**Decision:** Use Open-Meteo for v1 to avoid key management. Revisit if accuracy is insufficient.

## UX / UI
- Single page list with destination cards.
- Each card shows:
  - Name, drive time, trip length.
  - 3-day forecast tiles (date, icon, temp range, rain %).
  - DOC hut badge + link when available.
- Filters at top, sticky on scroll.
- Empty/poor weather states:
  - If rain is likely everywhere, show a hint banner suggesting indoor or short trips.
- Mobile-first layout; cards stack, filters collapse.

## Architecture (v1)
- React + TypeScript + Vite.
- Client-only data flow:
  1) Load static places list.
  2) For each place, fetch daily forecast.
  3) Cache results in `localStorage` with timestamp.
  4) Render list once weather is available; show skeletons while loading.

## State and Data Flow
- `places`: static list.
- `forecastsByPlaceId`: map of weather data keyed by place id.
- `filters`: trip length and weather preferences.
- `loading/error`: track API failures per destination.

## Error Handling
- If a weather fetch fails, show a graceful fallback on that card:
  - "Weather unavailable" + retry link.
- If all requests fail, show a single banner.
- Use request throttling to avoid rapid re-fetches.

## Performance
- Use batched fetches (e.g., 4-6 concurrent) to avoid rate limits.
- Cache forecasts for 1-2 hours.
- Avoid heavy dependencies; simple hooks and memoized selectors.

## Security and Privacy
- No user data collection.
- No API keys in v1 to avoid client exposure.

## Future Enhancements
- Add a minimal backend or serverless proxy for API keys.
- Add map view for route context.
- Allow user preferences (rain tolerance, max drive time).
- Integrate DOC availability if API access is granted.

## Open Questions
- Which destinations should be included in the initial list?
- Is Open-Meteo accuracy acceptable for Auckland-region trips?
- What is the desired max drive time for a "day trip"?
