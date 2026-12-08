import { Files, FolderKanban, MessageSquare, Users } from 'lucide-react'
import { Card, StatCard } from '../components/ui/Card'
import PageHeader from '../components/ui/PageHeader'

const stats = [
  { title: 'Total users', value: '1,248', trend: '+12.5%', icon: Users },
  { title: 'Total documents', value: '8,420', trend: '+8.2%', icon: Files },
  { title: 'Workspaces', value: '356', trend: '+5.4%', icon: FolderKanban },
  { title: 'AI conversations', value: '2,891', trend: '+18.7%', icon: MessageSquare },
]

const activity = [
  { user: 'John Doe', action: 'uploaded a new document', time: '5 minutes ago' },
  { user: 'Sarah Smith', action: 'created a workspace', time: '20 minutes ago' },
  { user: 'Mike Johnson', action: 'started an AI conversation', time: '1 hour ago' },
  { user: 'Emily Brown', action: 'joined DocSpace', time: '3 hours ago' },
]

export default function AdminOverview() {
  return (
    <div className="space-y-8">
      <PageHeader title="Overview" description="Manage and monitor your DocSpace platform." />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <StatCard key={s.title} {...s} />
        ))}
      </div>

      <Card className="p-6">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-fg">Recent activity</h2>
          <p className="mt-1 text-sm text-muted">Latest activity across DocSpace</p>
        </div>

        <ul className="divide-y divide-line">
          {activity.map((a) => (
            <li key={a.user} className="flex items-center justify-between gap-4 py-3.5">
              <div>
                <p className="text-sm text-fg">
                  <span className="font-semibold">{a.user}</span> {a.action}
                </p>
                <p className="mt-0.5 text-xs text-muted">{a.time}</p>
              </div>
              <span className="h-2 w-2 rounded-full bg-primary" aria-hidden />
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-muted">Demo data: these figures are sample values.</p>
      </Card>
    </div>
  )
}
