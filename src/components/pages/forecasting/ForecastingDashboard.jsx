"use client"

import React, { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ForecastKPIs } from "@/components/pages/forecasting/ForecastKPIs"
import { CategoryPerformance } from "@/components/pages/forecasting/CategoryPerformance"
import { BusinessInsights } from "@/components/pages/forecasting/BusinessInsights"
import { Button } from "@/components/ui/button"
import { RefreshCw, Calendar } from "lucide-react"

// ── Shimmer skeleton primitives ──────────────────────────────────────────────
function Shimmer({ className = "" }) {
  return (
    <div className={`animate-pulse bg-gray-200 dark:bg-gray-700 rounded ${className}`} />
  )
}

function KPIsSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {[...Array(4)].map((_, i) => (
        <Card key={i}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <Shimmer className="h-4 w-32" />
            <Shimmer className="h-4 w-4 rounded-full" />
          </CardHeader>
          <CardContent>
            <Shimmer className="h-8 w-24 mb-2" />
            <Shimmer className="h-3 w-20" />
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function CategorySkeleton() {
  return (
    <Card>
      <CardHeader>
        <Shimmer className="h-5 w-40" />
      </CardHeader>
      <CardContent className="space-y-3">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="flex items-center gap-3">
            <Shimmer className="h-4 w-24" />
            <Shimmer className="h-6 flex-1" />
            <Shimmer className="h-4 w-12" />
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

function InsightsSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {[...Array(3)].map((_, i) => (
        <Card key={i}>
          <CardHeader>
            <Shimmer className="h-5 w-28" />
          </CardHeader>
          <CardContent className="space-y-2">
            <Shimmer className="h-4 w-full" />
            <Shimmer className="h-4 w-4/5" />
            <Shimmer className="h-4 w-full mt-2" />
            <Shimmer className="h-4 w-3/4" />
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
// ─────────────────────────────────────────────────────────────────────────────

const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000'

export function ForecastingDashboard() {
  const [period, setPeriod] = useState("30")
  const [dashboardData, setDashboardData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchDashboard = useCallback(async (days = 30) => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`${API_URL}/api/v1/forecasting/dashboard?days=${days}`)
      if (!response.ok) throw new Error(`Server error: ${response.status}`)
      const data = await response.json()
      if (data.success) {
        setDashboardData(data)
      } else {
        throw new Error(data.detail || "API returned an error")
      }
    } catch (err) {
      console.error("Failed to fetch dashboard:", err)
      setError(err.message || "Unable to load forecasting data. Please ensure the backend is running.")
      setDashboardData(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDashboard(parseInt(period))
  }, [period, fetchDashboard])

  const handleRefresh = () => fetchDashboard(parseInt(period))

  // Calculate KPIs from real API data only
  const calculateKPIs = (data) => {
    const forecast = data.forecast || []
    const historical = data.historical || []
    const categories = data.categories || []
    const modelInfo = data.model_info || {}

    const totalPredictedRevenue = forecast.reduce((sum, item) => sum + (item.predicted || 0), 0)
    const averageDailyRevenue = forecast.length > 0 ? totalPredictedRevenue / forecast.length : 0
    const historicalRevenue = historical.reduce((sum, item) => sum + (item.value || 0), 0)
    const historicalAvgDaily = historical.length > 0 ? historicalRevenue / historical.length : 0
    const topCategory = categories.length > 0 ? categories[0].name : "N/A"
    const forecastAccuracy = (modelInfo.accuracy || 0) * 100

    return { totalPredictedRevenue, averageDailyRevenue, topCategory, forecastAccuracy, historicalRevenue, historicalAvgDaily }
  }

  const kpis = dashboardData ? calculateKPIs(dashboardData) : null
  const categories = dashboardData?.categories || []
  const insights = dashboardData?.insights || []

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Sales Forecasting Dashboard</h1>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              disabled={loading}
              className="h-10 px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
            >
              <option value="7">7 Days</option>
              <option value="30">30 Days</option>
              <option value="90">90 Days</option>
              <option value="365">1 Year</option>
            </select>
          </div>
          <Button variant="outline" onClick={handleRefresh} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh Data
          </Button>
        </div>
      </div>

      {/* Error banner */}
      {error && !loading && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm">
          <span className="font-medium">⚠ Failed to load data:</span> {error}
          <button onClick={handleRefresh} className="ml-auto underline hover:no-underline text-xs">Retry</button>
        </div>
      )}

      {/* KPIs — shimmer while loading, real data when ready */}
      {loading ? <KPIsSkeleton /> : kpis && <ForecastKPIs kpis={kpis} />}

      {/* Category Performance */}
      {loading ? (
        <CategorySkeleton />
      ) : categories.length > 0 ? (
        <Card>
          <CardHeader><CardTitle>Category Performance</CardTitle></CardHeader>
          <CardContent><CategoryPerformance categories={categories} /></CardContent>
        </Card>
      ) : !error && (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground text-sm">No category data available.</CardContent>
        </Card>
      )}

      {/* Business Insights */}
      {loading ? (
        <InsightsSkeleton />
      ) : insights.length > 0 ? (
        <BusinessInsights insights={insights} />
      ) : !error && (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground text-sm">No business insights available.</CardContent>
        </Card>
      )}
    </div>
  )
}
