import { useMemo } from 'react'
import { places, allTags } from './data/places'
import { useWeather } from './hooks/useWeather'
import { useFilters } from './hooks/useFilters'
import { weatherCodeToCondition } from './services/weather'
import type { Place, DayForecast, WeatherCondition } from './types'

const conditionStyles: Record<WeatherCondition, string> = {
  SUN: 'bg-amber-100 text-amber-800 border-amber-200',
  CLOUD: 'bg-slate-100 text-slate-700 border-slate-200',
  RAIN: 'bg-sky-100 text-sky-800 border-sky-200',
  WIND: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  SNOW: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  STORM: 'bg-purple-100 text-purple-800 border-purple-200',
}

const conditionLabels: Record<WeatherCondition, string> = {
  SUN: 'Clear',
  CLOUD: 'Cloudy',
  RAIN: 'Rain',
  WIND: 'Windy',
  SNOW: 'Snow',
  STORM: 'Storm',
}

function WeatherTile({ forecast, isLoading }: { forecast?: DayForecast; isLoading?: boolean }) {
  if (isLoading) {
    return (
      <div className="rounded-2xl border border-slate-100 bg-white px-4 py-3 animate-pulse">
        <div className="h-3 w-12 bg-slate-200 rounded mb-3" />
        <div className="flex items-center justify-between mb-2">
          <div className="h-5 w-14 bg-slate-200 rounded-full" />
          <div className="h-3 w-10 bg-slate-200 rounded" />
        </div>
        <div className="h-5 w-20 bg-slate-200 rounded" />
      </div>
    )
  }

  if (!forecast) {
    return (
      <div className="rounded-2xl border border-slate-100 bg-white px-4 py-3">
        <p className="text-xs text-slate-400">No data</p>
      </div>
    )
  }

  const condition = weatherCodeToCondition(forecast.weatherCode)

  return (
    <div className="rounded-2xl border border-slate-100 bg-white px-4 py-3">
      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
        {forecast.label}
      </p>
      <div className="mt-2 flex items-center justify-between">
        <span
          className={`rounded-full border px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.15em] ${conditionStyles[condition]}`}
        >
          {conditionLabels[condition]}
        </span>
        <span className="text-xs text-slate-500">{forecast.precipitationProbability}%</span>
      </div>
      <p className="mt-2 font-semibold text-slate-900">
        {forecast.tempMax}° / {forecast.tempMin}°
      </p>
    </div>
  )
}

function TripCard({
  place,
  forecasts,
  isLoading,
  hasError,
  onRetry,
  index,
}: {
  place: Place
  forecasts?: DayForecast[]
  isLoading: boolean
  hasError: boolean
  onRetry: () => void
  index: number
}) {
  return (
    <article
      className="fade-up rounded-3xl border border-white/80 bg-white/80 p-6 shadow-lg shadow-slate-200/60 backdrop-blur"
      style={{ animationDelay: `${140 + index * 80}ms` }}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
            {place.region}
          </p>
          <h3 className="font-display mt-2 text-2xl text-slate-900">
            {place.name}
          </h3>
          <p className="mt-2 text-sm text-slate-600">{place.summary}</p>
        </div>
        <div className="rounded-2xl border border-slate-100 bg-white px-4 py-3 text-xs uppercase tracking-[0.2em] text-slate-500">
          <p className="text-slate-900">{place.tripLengthDays} day{place.tripLengthDays > 1 ? 's' : ''}</p>
          <p className="mt-1">{place.driveTimeLabel}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2 text-xs uppercase tracking-[0.2em] text-slate-600">
        {place.tags.map((tag) => (
          <span
            key={tag}
            className="rounded-full border border-slate-200 bg-white/80 px-3 py-1"
          >
            {tag}
          </span>
        ))}
      </div>

      {hasError ? (
        <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 flex items-center justify-between">
          <span>Weather unavailable</span>
          <button
            onClick={onRetry}
            className="underline hover:no-underline font-medium"
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <WeatherTile
              key={i}
              forecast={forecasts?.[i]}
              isLoading={isLoading && !forecasts?.[i]}
            />
          ))}
        </div>
      )}

      <div className="mt-5 grid gap-2 text-sm text-slate-700 sm:grid-cols-3">
        {place.highlights.map((highlight) => (
          <div
            key={highlight}
            className="rounded-2xl border border-slate-100 bg-white px-3 py-2"
          >
            {highlight}
          </div>
        ))}
      </div>

      {place.docHut ? (
        <a
          href={place.docHut.bookingUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 transition hover:bg-amber-100"
        >
          <span>
            <span className="font-semibold uppercase tracking-[0.2em]">DOC hut</span>
            {' '}- {place.docHut.name}
          </span>
          <span className="underline">Book</span>
        </a>
      ) : (
        <div className="mt-5 text-xs uppercase tracking-[0.2em] text-slate-400">
          No DOC hut needed for this trip
        </div>
      )}
    </article>
  )
}

function App() {
  const { forecasts, loading, errors, refetch } = useWeather(places)
  const {
    filters,
    toggleTripLength,
    toggleAvoidRain,
    toggleMildTemps,
    toggleTag,
  } = useFilters()

  const filteredPlaces = useMemo(() => {
    return places.filter((place) => {
      // Filter by trip length
      if (!filters.tripLengths.includes(place.tripLengthDays)) {
        return false
      }

      // Filter by tags
      if (filters.tags.length > 0) {
        const hasMatchingTag = filters.tags.some((tag) => place.tags.includes(tag))
        if (!hasMatchingTag) return false
      }

      // Weather-based filters
      const forecast = forecasts.get(place.id)
      if (forecast) {
        if (filters.avoidRain) {
          const hasHighRain = forecast.forecasts.some(
            (day) => day.precipitationProbability > 50
          )
          if (hasHighRain) return false
        }

        if (filters.mildTemps) {
          const hasBadTemps = forecast.forecasts.some(
            (day) => day.tempMax < 15 || day.tempMax > 28
          )
          if (hasBadTemps) return false
        }
      }

      return true
    })
  }, [filters, forecasts])

  // Calculate Auckland weather summary from first place (Piha, closest)
  const aucklandSummary = useMemo(() => {
    const pihaForecast = forecasts.get('piha-karekare')
    if (!pihaForecast) return null

    const today = pihaForecast.forecasts[0]
    if (!today) return null

    const avgWind = Math.round(
      pihaForecast.forecasts.reduce((sum, d) => sum + d.windSpeedMax, 0) /
        pihaForecast.forecasts.length
    )

    // Find best day
    const bestDay = pihaForecast.forecasts.reduce((best, day) =>
      day.precipitationProbability < best.precipitationProbability ? day : best
    )

    return {
      rainChance: today.precipitationProbability,
      wind: avgWind,
      bestWindow: bestDay.label,
    }
  }, [forecasts])

  const isAnyLoading = loading.size > 0
  const hasAllErrors = errors.size === places.length

  return (
    <div className="min-h-screen bg-[#f6f1e7] text-slate-900 relative overflow-hidden">
      {/* Background elements */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-24 right-[-6rem] h-72 w-72 rounded-full bg-gradient-to-br from-[#f6d4a8] to-[#f2e6c6] opacity-80 blur-3xl float-slow" />
        <div className="absolute left-[-8rem] top-32 h-80 w-80 rounded-full bg-gradient-to-tr from-[#a9d0c4] to-[#e1f0e8] opacity-70 blur-3xl float-slower" />
        <div className="absolute bottom-[-8rem] right-[18%] h-64 w-64 rounded-full bg-gradient-to-tr from-[#88b3bf] to-[#d6e7f2] opacity-70 blur-3xl float-slow" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(15,94,109,0.08)_1px,transparent_1px)] [background-size:26px_26px] opacity-60" />
      </div>

      <div className="relative">
        <header className="mx-auto max-w-6xl px-6 pb-8 pt-10">
          <nav className="flex flex-wrap items-center justify-between gap-4 text-sm text-slate-600">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0f5e6d] text-white shadow-lg shadow-[#0f5e6d]/30">
                <span className="font-display text-lg">S</span>
              </div>
              <div>
                <p className="font-display text-lg text-slate-900">Sunlight</p>
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
                  Auckland Rain Escape
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-full border border-white/70 bg-white/70 px-4 py-2 text-xs uppercase tracking-[0.2em] text-slate-600 shadow-sm backdrop-blur">
              <span className={`h-2 w-2 rounded-full ${isAnyLoading ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'}`} />
              {isAnyLoading ? 'Fetching weather...' : 'Live weather data'}
            </div>
          </nav>

          <div className="mt-10 grid gap-8 lg:grid-cols-[1.2fr,0.8fr] lg:items-center">
            <div className="fade-up" style={{ animationDelay: '80ms' }}>
              <p className="text-xs uppercase tracking-[0.3em] text-slate-500">
                1-3 day trips from Auckland
              </p>
              <h1 className="font-display mt-3 text-4xl leading-tight text-slate-900 md:text-5xl">
                Chase brighter skies, not just a break in the clouds.
              </h1>
              <p className="mt-4 max-w-xl text-lg text-slate-700">
                Real-time weather for day trips and short overnighters. Pick a direction, check the forecast, pack a jacket, and go.
              </p>

              {/* Trip length filters */}
              <div className="mt-6 flex flex-wrap gap-3">
                {([1, 2, 3] as const).map((days) => {
                  const isActive = filters.tripLengths.includes(days)
                  return (
                    <button
                      key={days}
                      type="button"
                      onClick={() => toggleTripLength(days)}
                      className={`rounded-full border px-4 py-2 text-sm uppercase tracking-[0.2em] transition ${
                        isActive
                          ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                          : 'border-slate-200 bg-white/80 text-slate-600 hover:border-slate-400'
                      }`}
                    >
                      {days} day{days > 1 ? 's' : ''}
                    </button>
                  )
                })}
              </div>

              {/* Weather filters */}
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={toggleAvoidRain}
                  className={`rounded-full border px-3 py-1 text-sm transition ${
                    filters.avoidRain
                      ? 'border-sky-300 bg-sky-100 text-sky-800'
                      : 'border-slate-200 bg-white/70 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  Avoid rain
                </button>
                <button
                  type="button"
                  onClick={toggleMildTemps}
                  className={`rounded-full border px-3 py-1 text-sm transition ${
                    filters.mildTemps
                      ? 'border-amber-300 bg-amber-100 text-amber-800'
                      : 'border-slate-200 bg-white/70 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  Mild temps
                </button>
              </div>

              {/* Tag filters */}
              <div className="mt-4 flex flex-wrap gap-2 text-sm text-slate-600">
                {allTags.map((tag) => {
                  const isActive = filters.tags.includes(tag)
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`rounded-full border px-3 py-1 transition ${
                        isActive
                          ? 'border-[#0f5e6d] bg-[#0f5e6d]/10 text-[#0f5e6d]'
                          : 'border-slate-200 bg-white/70 hover:border-slate-300'
                      }`}
                    >
                      {tag}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Auckland summary card */}
            <div className="fade-up rounded-3xl border border-white/70 bg-white/70 p-6 shadow-xl shadow-slate-200/60 backdrop-blur">
              <p className="text-xs uppercase tracking-[0.3em] text-slate-500">
                Auckland outlook
              </p>
              <h2 className="font-display mt-3 text-2xl text-slate-900">
                {aucklandSummary && aucklandSummary.rainChance > 50
                  ? 'Wet city, dry edges.'
                  : 'Looking bright out there.'}
              </h2>
              <p className="mt-3 text-sm text-slate-600">
                {aucklandSummary
                  ? `Based on current forecasts. Best conditions expected ${aucklandSummary.bestWindow.toLowerCase()}.`
                  : 'Loading weather data...'}
              </p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-100 bg-white px-4 py-3">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
                    Rain chance
                  </p>
                  {aucklandSummary ? (
                    <>
                      <p className="mt-2 font-display text-2xl text-slate-900">
                        {aucklandSummary.rainChance}%
                      </p>
                      <div className="mt-3 h-2 w-full rounded-full bg-slate-100">
                        <div
                          className="h-2 rounded-full bg-sky-400 transition-all duration-500"
                          style={{ width: `${aucklandSummary.rainChance}%` }}
                        />
                      </div>
                    </>
                  ) : (
                    <div className="mt-2 h-8 w-16 bg-slate-200 rounded animate-pulse" />
                  )}
                </div>
                <div className="rounded-2xl border border-slate-100 bg-white px-4 py-3">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
                    Wind
                  </p>
                  {aucklandSummary ? (
                    <>
                      <p className="mt-2 font-display text-2xl text-slate-900">
                        {aucklandSummary.wind} km/h
                      </p>
                      <p className="mt-2 text-xs text-slate-500">Average max</p>
                    </>
                  ) : (
                    <div className="mt-2 h-8 w-20 bg-slate-200 rounded animate-pulse" />
                  )}
                </div>
              </div>

              {aucklandSummary && (
                <div className="mt-6 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
                  Best escape window: {aucklandSummary.bestWindow}
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-6 pb-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-slate-500">
                Escape list
              </p>
              <h2 className="font-display mt-2 text-2xl text-slate-900">
                {filteredPlaces.length === 0
                  ? 'No trips match your filters'
                  : `${filteredPlaces.length} trip${filteredPlaces.length === 1 ? '' : 's'} that still feel like a getaway`}
              </h2>
            </div>
            <div className="text-xs uppercase tracking-[0.2em] text-slate-500">
              Weather for next 3 days via Open-Meteo
            </div>
          </div>

          {hasAllErrors && (
            <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-6 py-4 text-sm text-red-800">
              Unable to fetch weather data. Please check your connection and try again.
            </div>
          )}

          {filteredPlaces.length === 0 && !hasAllErrors && (
            <div className="mt-6 rounded-2xl border border-slate-200 bg-white/80 px-6 py-8 text-center">
              <p className="text-slate-600">No destinations match your current filters.</p>
              <p className="mt-2 text-sm text-slate-500">Try adjusting your trip length or weather preferences.</p>
            </div>
          )}

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            {filteredPlaces.map((place, index) => {
              const placeForecast = forecasts.get(place.id)
              return (
                <TripCard
                  key={place.id}
                  place={place}
                  forecasts={placeForecast?.forecasts}
                  isLoading={loading.has(place.id)}
                  hasError={errors.has(place.id)}
                  onRetry={() => refetch(place.id)}
                  index={index}
                />
              )
            })}
          </div>
        </main>

        <footer className="mx-auto max-w-6xl px-6 pb-10 text-xs text-slate-500">
          Weather data from Open-Meteo. Cached for 2 hours. DOC hut links open booking.doc.govt.nz.
        </footer>
      </div>
    </div>
  )
}

export default App
