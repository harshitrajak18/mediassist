import {
  CalendarDays,
  Users,
  PhoneCall,
  Clock,
  TrendingUp,
  Activity,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  XCircle,
  AlertCircle,
} from "lucide-react";
import StatusBadge from "../components/ui/StatusBadge";
import {
  appointments,
  patients,
  doctors,
  slots,
  callTranscripts,
  getDoctor,
  getPatient,
  getSlot,
  formatTime,
  formatDuration,
} from "../data/mockData";

const todayStr = "2026-04-16";

export default function DashboardPage() {
  const todayAppointments = appointments.filter((a) => {
    const slot = getSlot(a.slot_id);
    return slot?.slot_date === todayStr;
  });

  const confirmedCount = todayAppointments.filter((a) => a.status === "confirmed").length;
  const completedCount = todayAppointments.filter((a) => a.status === "completed").length;
  const cancelledCount = appointments.filter((a) => a.status === "cancelled").length;
  const voiceBookedCount = appointments.filter((a) => a.booked_via === "voice_agent").length;

  const todaySlots = slots.filter((s) => s.slot_date === todayStr);
  const availableSlots = todaySlots.filter((s) => !s.is_booked).length;

  const stats = [
    {
      label: "Today's Appointments",
      value: todayAppointments.length,
      icon: CalendarDays,
      color: "from-blue-500 to-blue-600",
      shadow: "shadow-blue-500/25",
      change: "+3 from yesterday",
      trend: "up",
    },
    {
      label: "Total Patients",
      value: patients.length,
      icon: Users,
      color: "from-emerald-500 to-emerald-600",
      shadow: "shadow-emerald-500/25",
      change: "+1 new today",
      trend: "up",
    },
    {
      label: "Voice Bookings",
      value: voiceBookedCount,
      icon: Bot,
      color: "from-violet-500 to-violet-600",
      shadow: "shadow-violet-500/25",
      change: `${Math.round((voiceBookedCount / appointments.length) * 100)}% of total`,
      trend: "up",
    },
    {
      label: "Available Slots",
      value: availableSlots,
      icon: Clock,
      color: "from-amber-500 to-amber-600",
      shadow: "shadow-amber-500/25",
      change: `of ${todaySlots.length} total today`,
      trend: "neutral",
    },
  ];

  const recentCalls = callTranscripts.slice(0, 4);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Welcome back — here's what's happening at the clinic today.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400 bg-white px-3 py-1.5 rounded-lg border border-slate-100 shadow-sm">
          <Activity className="w-3.5 h-3.5 text-emerald-500" />
          <span>Live data · April 16, 2026</span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <div
            key={stat.label}
            className="group relative bg-white rounded-2xl border border-slate-100 p-5 hover:shadow-lg hover:shadow-slate-200/50 transition-all duration-300 overflow-hidden"
            style={{ animationDelay: `${i * 80}ms` }}
          >
            {/* Gradient accent top */}
            <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${stat.color} opacity-80`} />

            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                  {stat.label}
                </p>
                <p className="text-3xl font-bold text-slate-900 mt-2 tracking-tight">
                  {stat.value}
                </p>
                <p className="text-xs text-slate-400 mt-1.5 flex items-center gap-1">
                  {stat.trend === "up" && (
                    <ArrowUpRight className="w-3 h-3 text-emerald-500" />
                  )}
                  {stat.change}
                </p>
              </div>
              <div
                className={`w-11 h-11 rounded-xl bg-gradient-to-br ${stat.color} ${stat.shadow} shadow-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}
              >
                <stat.icon className="w-5 h-5 text-white" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Today's Appointments Table */}
        <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
                <CalendarDays className="w-4 h-4 text-blue-600" />
              </div>
              <h2 className="font-semibold text-slate-800">Today's Appointments</h2>
            </div>
            <span className="text-xs font-medium text-slate-400 bg-slate-50 px-2.5 py-1 rounded-full">
              {todayAppointments.length} total
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-xs font-medium text-slate-400 uppercase tracking-wider">
                  <th className="px-6 py-3">Patient</th>
                  <th className="px-6 py-3">Doctor</th>
                  <th className="px-6 py-3">Time</th>
                  <th className="px-6 py-3">Reason</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Via</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {todayAppointments.map((apt) => {
                  const patient = getPatient(apt.patient_id);
                  const doctor = getDoctor(apt.doctor_id);
                  const slot = getSlot(apt.slot_id);
                  return (
                    <tr
                      key={apt.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-xs font-bold shadow-sm">
                            {patient?.name?.charAt(0)}
                          </div>
                          <span className="text-sm font-medium text-slate-700">
                            {patient?.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-3.5 text-sm text-slate-600">
                        {doctor?.name}
                      </td>
                      <td className="px-6 py-3.5">
                        <span className="text-sm font-mono text-slate-700 bg-slate-50 px-2 py-0.5 rounded">
                          {slot ? formatTime(slot.slot_time) : "—"}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-sm text-slate-500 max-w-[180px] truncate">
                        {apt.reason}
                      </td>
                      <td className="px-6 py-3.5">
                        <StatusBadge status={apt.status} />
                      </td>
                      <td className="px-6 py-3.5">
                        {apt.booked_via === "voice_agent" ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-violet-600 bg-violet-50 px-2 py-1 rounded-full">
                            <Bot className="w-3 h-3" />
                            Maya
                          </span>
                        ) : (
                          <span className="text-xs font-medium text-slate-400 bg-slate-50 px-2 py-1 rounded-full">
                            Manual
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* Quick Status Overview */}
          <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
            <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary-500" />
              Status Overview
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span className="text-sm text-slate-600">Confirmed</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-24 h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-700"
                      style={{ width: `${(confirmedCount / todayAppointments.length) * 100}%` }}
                    />
                  </div>
                  <span className="text-sm font-semibold text-slate-700 w-6 text-right">{confirmedCount}</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-blue-500" />
                  <span className="text-sm text-slate-600">Completed</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-24 h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-500 transition-all duration-700"
                      style={{ width: `${(completedCount / todayAppointments.length) * 100}%` }}
                    />
                  </div>
                  <span className="text-sm font-semibold text-slate-700 w-6 text-right">{completedCount}</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <XCircle className="w-4 h-4 text-red-500" />
                  <span className="text-sm text-slate-600">Cancelled</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-24 h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-red-500 transition-all duration-700"
                      style={{ width: `${(cancelledCount / appointments.length) * 100}%` }}
                    />
                  </div>
                  <span className="text-sm font-semibold text-slate-700 w-6 text-right">{cancelledCount}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Active Doctors */}
          <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
            <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <Users className="w-4 h-4 text-primary-500" />
              Active Doctors
            </h3>
            <div className="space-y-3">
              {doctors
                .filter((d) => d.is_active)
                .map((doc) => {
                  const docSlots = todaySlots.filter((s) => s.doctor_id === doc.id);
                  const docAvailable = docSlots.filter((s) => !s.is_booked).length;
                  return (
                    <div
                      key={doc.id}
                      className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors"
                    >
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center text-white text-xs font-bold shadow-sm">
                        {doc.name.split(" ").slice(1).map(n => n[0]).join("")}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-700 truncate">{doc.name}</p>
                        <p className="text-xs text-slate-400">{doc.specialization}</p>
                      </div>
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                        docAvailable > 0
                          ? "text-emerald-700 bg-emerald-50"
                          : "text-red-700 bg-red-50"
                      }`}>
                        {docAvailable} free
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Recent Calls */}
          <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
            <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <PhoneCall className="w-4 h-4 text-primary-500" />
              Recent AI Calls
            </h3>
            <div className="space-y-3">
              {recentCalls.map((call) => {
                const patient = getPatient(call.patient_id);
                return (
                  <div
                    key={call.id}
                    className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors"
                  >
                    <div className="w-8 h-8 rounded-lg bg-violet-50 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Bot className="w-4 h-4 text-violet-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-slate-700">
                          {patient?.name}
                        </p>
                        <span className="text-xs text-slate-400">
                          {formatDuration(call.duration_seconds)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">
                        {call.ai_summary}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
