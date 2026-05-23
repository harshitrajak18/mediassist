import { useState } from "react";
import {
  Clock,
  Calendar,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { slots, doctors, getDoctor, formatTime } from "../data/mockData";

const availableDates = [...new Set(slots.map((s) => s.slot_date))].sort();

export default function SlotsPage() {
  const [selectedDate, setSelectedDate] = useState(availableDates[0]);
  const [selectedDoctor, setSelectedDoctor] = useState("all");

  const dateIdx = availableDates.indexOf(selectedDate);

  const filteredSlots = slots.filter((s) => {
    const matchesDate = s.slot_date === selectedDate;
    const matchesDoctor =
      selectedDoctor === "all" || s.doctor_id === parseInt(selectedDoctor);
    return matchesDate && matchesDoctor;
  });

  const activeDoctors = doctors.filter((d) => d.is_active);

  // Group slots by doctor
  const slotsByDoctor = {};
  filteredSlots.forEach((slot) => {
    if (!slotsByDoctor[slot.doctor_id]) {
      slotsByDoctor[slot.doctor_id] = [];
    }
    slotsByDoctor[slot.doctor_id].push(slot);
  });

  const formattedDate = new Date(selectedDate).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const totalSlots = filteredSlots.length;
  const bookedSlots = filteredSlots.filter((s) => s.is_booked).length;
  const availableCount = totalSlots - bookedSlots;

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Time Slots
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage doctor availability and scheduling.
          </p>
        </div>
      </div>

      {/* Date Navigation + Doctor Filter */}
      <div className="flex flex-col sm:flex-row gap-4">
        {/* Date Picker */}
        <div className="flex items-center gap-3 bg-white rounded-xl border border-slate-200 p-2 shadow-sm">
          <button
            onClick={() =>
              dateIdx > 0 && setSelectedDate(availableDates[dateIdx - 1])
            }
            disabled={dateIdx === 0}
            className="p-1.5 rounded-lg hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-4 h-4 text-slate-600" />
          </button>
          <div className="flex items-center gap-2 min-w-[200px] justify-center">
            <Calendar className="w-4 h-4 text-primary-500" />
            <span className="text-sm font-medium text-slate-700">
              {formattedDate}
            </span>
          </div>
          <button
            onClick={() =>
              dateIdx < availableDates.length - 1 &&
              setSelectedDate(availableDates[dateIdx + 1])
            }
            disabled={dateIdx === availableDates.length - 1}
            className="p-1.5 rounded-lg hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight className="w-4 h-4 text-slate-600" />
          </button>
        </div>

        {/* Doctor Filter */}
        <div className="flex items-center bg-white rounded-xl border border-slate-200 p-1 gap-0.5 overflow-x-auto">
          <button
            onClick={() => setSelectedDoctor("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-200 ${
              selectedDoctor === "all"
                ? "bg-primary-500 text-white shadow-sm"
                : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
            }`}
          >
            All Doctors
          </button>
          {activeDoctors.map((doc) => (
            <button
              key={doc.id}
              onClick={() => setSelectedDoctor(String(doc.id))}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-200 ${
                selectedDoctor === String(doc.id)
                  ? "bg-primary-500 text-white shadow-sm"
                  : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
              }`}
            >
              {doc.name.replace("Dr. ", "")}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-100 p-4 text-center shadow-sm">
          <p className="text-2xl font-bold text-slate-900">{totalSlots}</p>
          <p className="text-xs text-slate-400 mt-1">Total Slots</p>
        </div>
        <div className="bg-emerald-50 rounded-xl border border-emerald-100 p-4 text-center shadow-sm">
          <p className="text-2xl font-bold text-emerald-700">{availableCount}</p>
          <p className="text-xs text-emerald-500 mt-1">Available</p>
        </div>
        <div className="bg-red-50 rounded-xl border border-red-100 p-4 text-center shadow-sm">
          <p className="text-2xl font-bold text-red-700">{bookedSlots}</p>
          <p className="text-xs text-red-500 mt-1">Booked</p>
        </div>
      </div>

      {/* Slots Grid by Doctor */}
      {Object.keys(slotsByDoctor).length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-slate-100">
          <Clock className="w-12 h-12 text-slate-200 mb-3" />
          <p className="text-sm text-slate-400">No slots for this date</p>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(slotsByDoctor).map(([doctorId, docSlots]) => {
            const doctor = getDoctor(parseInt(doctorId));
            const docAvailable = docSlots.filter((s) => !s.is_booked).length;
            return (
              <div
                key={doctorId}
                className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm"
              >
                {/* Doctor Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/40">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center text-white text-sm font-bold shadow-sm">
                      {doctor?.name?.split(" ").slice(1).map((n) => n[0]).join("")}
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-800">
                        {doctor?.name}
                      </h3>
                      <p className="text-xs text-slate-400">
                        {doctor?.specialization}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full font-medium">
                      {docAvailable} available
                    </span>
                    <span className="text-slate-400 bg-slate-100 px-2.5 py-1 rounded-full font-medium">
                      {docSlots.length - docAvailable} booked
                    </span>
                  </div>
                </div>

                {/* Slot Chips */}
                <div className="p-5 flex flex-wrap gap-3">
                  {docSlots.map((slot) => (
                    <div
                      key={slot.id}
                      className={`relative flex items-center gap-2 px-4 py-3 rounded-xl border-2 text-sm font-medium transition-all duration-200 min-w-[120px] justify-center ${
                        slot.is_booked
                          ? "border-red-200 bg-red-50/80 text-red-700"
                          : "border-emerald-200 bg-emerald-50/80 text-emerald-700 hover:shadow-md hover:shadow-emerald-100 cursor-pointer"
                      }`}
                    >
                      {slot.is_booked ? (
                        <XCircle className="w-4 h-4 text-red-400" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      )}
                      <span className="font-mono">
                        {formatTime(slot.slot_time)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
