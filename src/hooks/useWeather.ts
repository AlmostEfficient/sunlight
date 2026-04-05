import { useState, useEffect, useCallback } from 'react'
import type { Place, PlaceForecast } from '../types'
import { fetchForecast, getCachedForecast } from '../services/weather'

interface UseWeatherResult {
  forecasts: Map<string, PlaceForecast>
  loading: Set<string>
  errors: Set<string>
  refetch: (placeId: string) => void
  refetchAll: () => void
}

export function useWeather(places: Place[]): UseWeatherResult {
  const [forecasts, setForecasts] = useState<Map<string, PlaceForecast>>(new Map())
  const [loading, setLoading] = useState<Set<string>>(new Set())
  const [errors, setErrors] = useState<Set<string>>(new Set())

  const fetchPlace = useCallback(async (place: Place, force = false) => {
    // Check cache first unless forcing
    if (!force) {
      const cached = getCachedForecast(place.id)
      if (cached) {
        setForecasts((prev) => new Map(prev).set(place.id, cached))
        return
      }
    }

    setLoading((prev) => new Set(prev).add(place.id))
    setErrors((prev) => {
      const next = new Set(prev)
      next.delete(place.id)
      return next
    })

    try {
      const forecast = await fetchForecast(place.id, place.lat, place.lon)
      setForecasts((prev) => new Map(prev).set(place.id, forecast))
    } catch {
      setErrors((prev) => new Set(prev).add(place.id))
    } finally {
      setLoading((prev) => {
        const next = new Set(prev)
        next.delete(place.id)
        return next
      })
    }
  }, [])

  const refetch = useCallback((placeId: string) => {
    const place = places.find((p) => p.id === placeId)
    if (place) {
      fetchPlace(place, true)
    }
  }, [places, fetchPlace])

  const refetchAll = useCallback(() => {
    places.forEach((place) => fetchPlace(place, true))
  }, [places, fetchPlace])

  useEffect(() => {
    // Batch fetch with concurrency limit
    const queue = [...places]
    const concurrency = 4
    let active = 0

    const processNext = async () => {
      if (queue.length === 0 || active >= concurrency) return

      const place = queue.shift()
      if (!place) return

      active++
      await fetchPlace(place)
      active--
      processNext()
    }

    // Start initial batch
    for (let i = 0; i < concurrency; i++) {
      processNext()
    }
  }, [places, fetchPlace])

  return { forecasts, loading, errors, refetch, refetchAll }
}
