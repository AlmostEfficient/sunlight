import type { DayForecast, PlaceForecast, WeatherCache, WeatherCondition } from '../types'

const CACHE_KEY = 'sunlight_weather_cache'
const CACHE_DURATION_MS = 2 * 60 * 60 * 1000 // 2 hours

function getCache(): WeatherCache {
  try {
    const cached = localStorage.getItem(CACHE_KEY)
    return cached ? JSON.parse(cached) : {}
  } catch {
    return {}
  }
}

function setCache(cache: WeatherCache): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache))
  } catch {
    // localStorage might be full or disabled
  }
}

function isCacheValid(forecast: PlaceForecast | undefined): boolean {
  if (!forecast) return false
  return Date.now() - forecast.fetchedAt < CACHE_DURATION_MS
}

export function getCachedForecast(placeId: string): PlaceForecast | null {
  const cache = getCache()
  const forecast = cache[placeId]
  return isCacheValid(forecast) ? forecast : null
}

function getDayLabel(date: Date, index: number): string {
  if (index === 0) return 'Today'
  if (index === 1) return 'Tomorrow'
  return date.toLocaleDateString('en-NZ', { weekday: 'short' })
}

export function weatherCodeToCondition(code: number): WeatherCondition {
  // WMO Weather interpretation codes
  // https://open-meteo.com/en/docs
  if (code === 0 || code === 1) return 'SUN' // Clear, mainly clear
  if (code === 2 || code === 3) return 'CLOUD' // Partly cloudy, overcast
  if (code >= 45 && code <= 48) return 'CLOUD' // Fog
  if (code >= 51 && code <= 67) return 'RAIN' // Drizzle and rain
  if (code >= 71 && code <= 77) return 'SNOW' // Snow
  if (code >= 80 && code <= 82) return 'RAIN' // Rain showers
  if (code >= 85 && code <= 86) return 'SNOW' // Snow showers
  if (code >= 95 && code <= 99) return 'STORM' // Thunderstorm
  return 'CLOUD'
}

export function getWeatherEmoji(condition: WeatherCondition): string {
  switch (condition) {
    case 'SUN': return '☀️'
    case 'CLOUD': return '☁️'
    case 'RAIN': return '🌧️'
    case 'SNOW': return '❄️'
    case 'STORM': return '⛈️'
    case 'WIND': return '💨'
    default: return '☁️'
  }
}

interface OpenMeteoResponse {
  daily: {
    time: string[]
    weather_code: number[]
    temperature_2m_max: number[]
    temperature_2m_min: number[]
    precipitation_probability_max: number[]
    wind_speed_10m_max: number[]
  }
}

export async function fetchForecast(
  placeId: string,
  lat: number,
  lon: number
): Promise<PlaceForecast> {
  // Check cache first
  const cached = getCachedForecast(placeId)
  if (cached) return cached

  const url = new URL('https://api.open-meteo.com/v1/forecast')
  url.searchParams.set('latitude', lat.toString())
  url.searchParams.set('longitude', lon.toString())
  url.searchParams.set('daily', 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max')
  url.searchParams.set('timezone', 'Pacific/Auckland')
  url.searchParams.set('forecast_days', '3')

  const response = await fetch(url.toString())
  if (!response.ok) {
    throw new Error(`Weather API error: ${response.status}`)
  }

  const data: OpenMeteoResponse = await response.json()

  const forecasts: DayForecast[] = data.daily.time.map((dateStr, i) => {
    const date = new Date(dateStr)
    return {
      date: dateStr,
      label: getDayLabel(date, i),
      weatherCode: data.daily.weather_code[i],
      tempMax: Math.round(data.daily.temperature_2m_max[i]),
      tempMin: Math.round(data.daily.temperature_2m_min[i]),
      precipitationProbability: data.daily.precipitation_probability_max[i] ?? 0,
      windSpeedMax: Math.round(data.daily.wind_speed_10m_max[i]),
    }
  })

  const placeForecast: PlaceForecast = {
    placeId,
    forecasts,
    fetchedAt: Date.now(),
  }

  // Update cache
  const cache = getCache()
  cache[placeId] = placeForecast
  setCache(cache)

  return placeForecast
}

// Batch fetch with concurrency limit
export async function fetchAllForecasts(
  places: Array<{ id: string; lat: number; lon: number }>,
  concurrency = 4
): Promise<Map<string, PlaceForecast>> {
  const results = new Map<string, PlaceForecast>()
  const queue = [...places]
  const inFlight: Promise<void>[] = []

  async function processNext(): Promise<void> {
    const place = queue.shift()
    if (!place) return

    try {
      const forecast = await fetchForecast(place.id, place.lat, place.lon)
      results.set(place.id, forecast)
    } catch (error) {
      console.error(`Failed to fetch forecast for ${place.id}:`, error)
    }

    if (queue.length > 0) {
      await processNext()
    }
  }

  // Start initial batch
  for (let i = 0; i < Math.min(concurrency, places.length); i++) {
    inFlight.push(processNext())
  }

  await Promise.all(inFlight)
  return results
}

export function clearWeatherCache(): void {
  localStorage.removeItem(CACHE_KEY)
}
