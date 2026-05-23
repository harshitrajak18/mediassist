import { useState } from "react";
import {
  CalendarDays,
  Search,
  Filter,
  Bot,
  ChevronDown,
  Clock,
  User as UserIcon,
} from "lucide-react";
import StatusBadge from "../components/ui/StatusBadge";
import {
  appointments,
  getDoctor,
  getPatient,
  getSlot,
  formatTime,
  formatDate,
} from "../data/mockData";

const statusFilters = ["all", "confirmed", "completed", "cancelled", "no_show"];

export default function AppointmentsPage() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filtered = appointments.filter((apt) => {
    const matchesStatus = statusFilter === "all" || apt.status === statusFilter;
    const patient = getPatient(apt.patient_id);
    const doctor = getDoctor(apt.doctor_id);
    const matchesSearch =
      !searchQuery ||
      patient?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doctor?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      apt.reason?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Appointments
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage and track all patient appointments.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400 bg-white px-3 py-1.5 rounded-lg border border-slate-100 shadow-sm">
          <CalendarDays className="w-3.5 h-3.5 text-primary-500" />
          <span>{appointments.length} total records</span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search */}
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            id="appointments-search"
            type="text"
            placeholder="Search by patient, doctor, or reason..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl
                       placeholder-slate-400 text-slate-700
                       focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400
                       transition-all duration-200"
          />
        </div>

        {/* Status Tabs */}
        <div className="flex items-center bg-white rounded-xl border border-slate-200 p-1 gap-0.5">
          {statusFilters.map((sf) => (
            <button
              key={sf}
              onClick={() => setStatusFilter(sf)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all duration-200 ${
                statusFilter === sf
                  ? "bg-primary-500 text-white shadow-sm"
                  : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
              }`}
            >
              {sf === "no_show" ? "No Show" : sf}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left text-xs font-medium text-slate-400 uppercase tracking-wider bg-slate-50/60">
                <th className="px-6 py-3.5">Patient</th>
                <th className="px-6 py-3.5">Doctor</th>
                <th className="px-6 py-3.5">Date</th>
                <th className="px-6 py-3.5">Time</th>
                <th className="px-6 py-3.5">Reason</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5">Booked Via</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <CalendarDays className="w-10 h-10 text-slate-200" />
                      <p className="text-sm text-slate-400">No appointments found</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((apt) => {
                  const patient = getPatient(apt.patient_id);
                  const doctor = getDoctor(apt.doctor_id);
                  const slot = getSlot(apt.slot_id);
                  return (
                    <tr
                      key={apt.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-xs font-bold">
                            {patient?.name?.charAt(0)}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-slate-700">{patient?.name}</p>
                            <p className="text-xs text-slate-400">{patient?.phone}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm text-slate-700">{doctor?.name}</p>
                        <p className="text-xs text-slate-400">{doctor?.specialization}</p>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">
                        {slot ? formatDate(slot.slot_date) : "—"}
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-1.5 text-sm font-mono text-slate-700 bg-slate-50 px-2.5 py-1 rounded-lg">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          {slot ? formatTime(slot.slot_time) : "—"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-500 max-w-[200px] truncate">
                        {apt.reason}
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={apt.status} />
                      </td>
                      <td className="px-6 py-4">
                        {apt.booked_via === "voice_agent" ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-violet-600 bg-violet-50 px-2.5 py-1 rounded-full">
                            <Bot className="w-3 h-3" />
                            Maya AI
                          </span>
                        ) : (
                          <span className="text-xs font-medium text-slate-400 bg-slate-50 px-2.5 py-1 rounded-full">
                            Manual
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3 border-t border-slate-100 bg-slate-50/40">
          <p className="text-xs text-slate-400">
            Showing {filtered.length} of {appointments.length} appointments
          </p>
        </div>
      </div>
    </div>
  );
}
