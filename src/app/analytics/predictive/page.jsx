import { ForecastingChart } from '@/components/pages/analytics/ForecastingChart';

export default function PredictiveAnalyticsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Predictive Analytics</h1>
        <p className="text-muted-foreground">
          Advanced forecasting and predictive insights for your business
        </p>
      </div>
      <ForecastingChart />
    </div>
  );
}
