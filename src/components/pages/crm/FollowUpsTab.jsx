import { TabsContent } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Calendar, Clock } from 'lucide-react'
import { useState, useEffect } from 'react'

export default function FollowUpsTab() {
  const [followUps, setFollowUps] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadFollowUps()
    const interval = setInterval(loadFollowUps, 30000)
    return () => clearInterval(interval)
  }, [])

  const loadFollowUps = async () => {
    try {
      const res = await fetch('/api/workflows/follow-ups')
      const data = await res.json()
      setFollowUps(data.data || [])
    } catch (e) {
      console.error('Failed to load follow-ups', e)
    } finally {
      setLoading(false)
    }
  }

  const formatDateTime = (dateStr, timeStr) => {
    const date = new Date(dateStr)
    return `${date.toLocaleDateString()} ${timeStr}`
  }

  return (
    <TabsContent value="follow-ups" className="mt-6">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-semibold">Follow-ups</h3>
        <Badge variant="secondary" className="text-xs">
          {followUps.length} pending
        </Badge>
      </div>
      
      {loading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground">
          Loading follow-ups...
        </div>
      ) : followUps.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          No follow-ups scheduled
        </div>
      ) : (
        <div className="rounded-md border bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lead Name</TableHead>
                <TableHead>Date & Time</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {followUps.map((fu) => (
                <TableRow key={fu.id}>
                  <TableCell className="font-medium">{fu.lead_name}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2 text-sm">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      {formatDateTime(fu.follow_up_date, fu.follow_up_time)}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={fu.completed ? "default" : "secondary"}>
                      {fu.completed ? 'Completed' : 'Pending'}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </TabsContent>
  )
}

