import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Activity, MessageSquare, Users, Zap } from 'lucide-react'
import { Card, StatCard } from '../components/ui/Card'
import PageHeader from '../components/ui/PageHeader'

const weeklyData = [
  { day: 'Mon', conversations: 32 },
  { day: 'Tue', conversations: 45 },
  { day: 'Wed', conversations: 28 },
  { day: 'Thu', conversations: 58 },
  { day: 'Fri', conversations: 72 },
  { day: 'Sat', conversations: 40 },
  { day: 'Sun', conversations: 55 },
]

const usageData = [
  { name: 'Document Q&A', value: 45 },
  { name: 'Summarization', value: 30 },
  { name: 'General Chat', value: 25 },
]

const COLORS = ['#6366f1', '#06b6d4', '#f59e0b']

const activeUsers = [
  { name: 'Alex Morgan', conversations: 42 },
  { name: 'Sarah Wilson', conversations: 35 },
  { name: 'John Smith', conversations: 28 },
  { name: 'Emily Davis', conversations: 21 },
]

const activities = [
  { user: 'Alex Morgan', action: 'Asked questions about a document', time: '5 min ago' },
  { user: 'Sarah Wilson', action: 'Generated a document summary', time: '18 min ago' },
  { user: 'John Smith', action: 'Started a new AI conversation', time: '32 min ago' },
  { user: 'Emily Davis', action: 'Asked questions about a document', time: '1 hour ago' },
]

const stats = [
  { title: 'Total conversations', value: '1,284', trend: '+12.5%', icon: MessageSquare },
  { title: 'Messages processed', value: '8,492', trend: '+18.2%', icon: Zap },
  { title: 'Active users', value: '156', trend: '+8.4%', icon: Users },
  { title: 'AI usage rate', value: '76%', trend: '+5.1%', icon: Activity },
]

// CSS variables keep the charts in sync with light/dark mode.
const axisTick = { fill: 'var(--muted)', fontSize: 12 }
const tooltipStyle = {
  borderRadius: 10,
  border: '1px solid var(--line)',
  background: 'var(--surface)',
  color: 'var(--fg)',
  boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
  fontSize: 12,
}

export default function AIAnalytics() {
  const max = Math.max(...activeUsers.map((u) => u.conversations))

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Analytics"
        description="Monitor AI usage and activity across DocSpace."
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <StatCard key={s.title} {...s} />
        ))}
      </div>

      <Card className="p-5">
        <h2 className="font-semibold text-fg">Weekly AI conversations</h2>
        <p className="mt-1 mb-6 text-sm text-muted">
          Conversation activity over the last seven days.
        </p>
        <div
          className="h-72 w-full"
          role="img"
          aria-label="Bar chart of AI conversations per day this week"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklyData} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--line)" />
              <XAxis dataKey="day" axisLine={false} tickLine={false} tick={axisTick} dy={8} />
              <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={axisTick} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--surface-2)' }} />
              <Bar
                dataKey="conversations"
                name="Conversations"
                fill="#6366f1"
                radius={[6, 6, 0, 0]}
                maxBarSize={42}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Card className="p-5">
          <h2 className="font-semibold text-fg">AI usage breakdown</h2>
          <p className="mt-1 text-sm text-muted">Distribution of AI activities.</p>
          <div className="h-64" role="img" aria-label="Pie chart of AI usage by activity type">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={usageData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  outerRadius={80}
                  paddingAngle={3}
                  stroke="var(--surface)"
                  label={({ percent }) => `${((percent ?? 0) * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {usageData.map((entry, i) => (
                    <Cell key={entry.name} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend
                  verticalAlign="bottom"
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: 12 }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="font-semibold text-fg">Most active users</h2>
          <p className="mt-1 text-sm text-muted">Users with the most AI conversations.</p>
          <ul className="mt-6 space-y-6">
            {activeUsers.map((u) => (
              <li key={u.name}>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-fg">{u.name}</span>
                  <span className="text-xs whitespace-nowrap text-muted">
                    {u.conversations} conversations
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-surface-2">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${(u.conversations / max) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-line p-5">
          <h2 className="font-semibold text-fg">Recent AI activity</h2>
          <p className="mt-1 text-sm text-muted">Latest activity across DocSpace.</p>
        </div>
        <ul className="divide-y divide-line">
          {activities.map((a) => (
            <li
              key={a.user}
              className="flex flex-col gap-1 p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-sm font-medium text-fg">{a.user}</p>
                <p className="mt-0.5 text-sm text-muted">{a.action}</p>
              </div>
              <span className="text-xs text-muted">{a.time}</span>
            </li>
          ))}
        </ul>
      </Card>

      <p className="text-xs text-muted">
        Demo analytics only. These figures are sample data, not live usage statistics.
      </p>
    </div>
  )
}
