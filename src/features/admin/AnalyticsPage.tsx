import { AppShell } from '../../components/layout/AppShell';
import { Card, CardHeader, StatCard } from '../../components/ui/Card';
import { BarChart3, TrendingUp, Users, GraduationCap, Award } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line
} from 'recharts';

const monthlyEnrollment = [
  { month: 'Jan', students: 320 },
  { month: 'Feb', students: 350 },
  { month: 'Mar', students: 380 },
  { month: 'Apr', students: 410 },
  { month: 'May', students: 460 },
  { month: 'Jun', students: 510 },
];

const subjectPerformance = [
  { subject: 'Math', avgScore: 84 },
  { subject: 'Physics', avgScore: 78 },
  { subject: 'Chemistry', avgScore: 81 },
  { subject: 'English', avgScore: 89 },
  { subject: 'CS', avgScore: 92 },
];

export default function AnalyticsPage() {
  return (
    <AppShell title="Center Analytics">
      <div className="space-y-6 page-enter">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Analytics & Insights</h1>
          <p className="text-sm text-gray-500">Visual performance statistics and enrollment trends.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard label="Avg Quiz Score" value="84.5%" icon={<Award className="h-6 w-6" />} color="indigo" />
          <StatCard label="Avg Attendance Rate" value="91.2%" icon={<TrendingUp className="h-6 w-6" />} color="emerald" />
          <StatCard label="Active Registrations" value="510" icon={<GraduationCap className="h-6 w-6" />} color="violet" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader title="Student Growth Trend" subtitle="Monthly total enrolled students" icon={<Users className="h-5 w-5" />} />
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={monthlyEnrollment}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                <XAxis dataKey="month" stroke="#6b7280" />
                <YAxis stroke="#6b7280" />
                <Tooltip contentStyle={{ background: '#111827', border: '1px solid #374151', borderRadius: '8px' }} />
                <Line type="monotone" dataKey="students" stroke="#6366f1" strokeWidth={3} dot={{ fill: '#6366f1' }} />
              </LineChart>
            </ResponsiveContainer>
          </Card>

          <Card>
            <CardHeader title="Average Score by Subject" subtitle="Overall student grade performance" icon={<BarChart3 className="h-5 w-5" />} />
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={subjectPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                <XAxis dataKey="subject" stroke="#6b7280" />
                <YAxis stroke="#6b7280" />
                <Tooltip contentStyle={{ background: '#111827', border: '1px solid #374151', borderRadius: '8px' }} />
                <Bar dataKey="avgScore" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
