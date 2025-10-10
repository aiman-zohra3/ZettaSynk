import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatDateTime } from '@/lib/utils';

const typeColorMap = {
  sale: 'success',
  inventory: 'warning',
  customer: 'default',
  anomaly: 'destructive',
};

export function RecentActivities({ data }) {
  if (!data) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Activities</CardTitle>
        <CardDescription>
          Latest events and notifications
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {data.map((activity) => (
          <div key={activity.id} className="flex items-start space-x-3">
            <Badge variant={typeColorMap[activity.type] || 'default'}>
              {activity.type}
            </Badge>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium">{activity.description}</p>
              <div className="flex items-center justify-between mt-1">
                <p className="text-xs text-muted-foreground">
                  by {activity.user}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatDateTime(activity.timestamp)}
                </p>
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
