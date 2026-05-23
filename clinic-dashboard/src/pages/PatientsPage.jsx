import { useState } from "react";
import {
  Users,
  Search,
  Mail,
  Phone,
  Droplets,
  AlertTriangle,
  ChevronRight,
  FileText,
  X,
  Calendar,
  Heart,
} from "lucide-react";
import {
  patients,
  getPatientRecords,
  getPatientAppointments,
  getDoctor,
  getSlot,
  formatDate,
  formatTime,
  medicalRecords,
} from "../data/mockData";
import StatusBadge from "../components/ui/StatusBadge";

export default function PatientsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPatient, setSelectedPatient] = useState(null);

  const filtered = patients.filter(
    (p) =>
      !searchQuery ||
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.phone.includes(searchQuery) ||
      p.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedRecords = selectedPatient
    ? getPatientRecords(selectedPatient.id)
    : [];
  const selectedAppointments = selectedPatient
    ? getPatientAppointments(selectedPatient.id)
    : [];

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Patients
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            View and manage patient records and history.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400 bg-white px-3 py-1.5 rounded-lg border border-slate-100 shadow-sm">
          <Users className="w-3.5 h-3.5 text-primary-500" />
          <span>{patients.length} registered patients</span>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          id="patients-search"
          type="text"
          placeholder="Search by name, phone, or email..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl
                     placeholder-slate-400 text-slate-700
                     focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400
                     transition-all duration-200"
        />
      </div>

      {/* Patient Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((patient) => {
          const records = getPatientRecords(patient.id);
          const appts = getPatientAppointments(patient.id);
          const age = new Date().getFullYear() - new Date(patient.date_of_birth).getFullYear();
          return (
            <div
              key={patient.id}
              onClick={() => setSelectedPatient(patient)}
              className="group bg-white rounded-2xl border border-slate-100 p-5 hover:shadow-lg hover:shadow-slate-200/50 hover:border-primary-200 transition-all duration-300 cursor-pointer"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white font-bold text-lg shadow-md shadow-primary-500/20 flex-shrink-0">
                  {patient.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-800 truncate">
                      {patient.name}
                    </h3>
                    <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-primary-500 group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {age} yrs · {patient.gender} · {patient.blood_group}
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span>{patient.phone}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  <span className="truncate">{patient.email}</span>
                </div>
                {patient.allergies && (
                  <div className="flex items-center gap-2 text-xs text-amber-600">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>{patient.allergies}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3 mt-4 pt-3 border-t border-slate-50">
                <span className="text-xs text-slate-400">
                  <span className="font-semibold text-slate-600">{appts.length}</span> appointments
                </span>
                <span className="text-xs text-slate-300">·</span>
                <span className="text-xs text-slate-400">
                  <span className="font-semibold text-slate-600">{records.length}</span> records
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Patient Detail Modal */}
      {selectedPatient && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
          onClick={() => setSelectedPatient(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="sticky top-0 bg-white/90 backdrop-blur-xl border-b border-slate-100 px-6 py-4 flex items-center justify-between z-10 rounded-t-2xl">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white font-bold text-lg shadow-md shadow-primary-500/20">
                  {selectedPatient.name.charAt(0)}
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{selectedPatient.name}</h2>
                  <p className="text-xs text-slate-400">
                    Patient since {formatDate(selectedPatient.created_at)}
                  </p>
                </div>
              </div>
              <button
                id="close-patient-modal"
                onClick={() => setSelectedPatient(null)}
                className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Patient Info */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {[
                  { label: "Phone", value: selectedPatient.phone, icon: Phone },
                  { label: "Email", value: selectedPatient.email, icon: Mail },
                  { label: "Blood Group", value: selectedPatient.blood_group, icon: Droplets },
                  { label: "Gender", value: selectedPatient.gender, icon: Heart },
                  { label: "DOB", value: formatDate(selectedPatient.date_of_birth), icon: Calendar },
                  { label: "Allergies", value: selectedPatient.allergies || "None", icon: AlertTriangle },
                ].map((item) => (
                  <div key={item.label} className="bg-slate-50 rounded-xl p-3">
                    <div className="flex items-center gap-1.5 mb-1">
                      <item.icon className="w-3.5 h-3.5 text-slate-400" />
                      <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">{item.label}</span>
                    </div>
                    <p className="text-sm font-medium text-slate-700">{item.value}</p>
                  </div>
                ))}
              </div>

              {selectedPatient.notes && (
                <div className="bg-blue-50 rounded-xl p-4">
                  <p className="text-xs font-medium text-blue-400 uppercase tracking-wider mb-1">Notes</p>
                  <p className="text-sm text-blue-700">{selectedPatient.notes}</p>
                </div>
              )}

              {/* Medical Records */}
              <div>
                <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2 mb-3">
                  <FileText className="w-4 h-4 text-primary-500" />
                  Medical Records ({selectedRecords.length})
                </h3>
                {selectedRecords.length === 0 ? (
                  <p className="text-xs text-slate-400 px-1">No records found.</p>
                ) : (
                  <div className="space-y-3">
                    {selectedRecords.map((rec) => {
                      const doc = getDoctor(rec.doctor_id);
                      return (
                        <div key={rec.id} className="border border-slate-100 rounded-xl p-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-medium text-primary-600 bg-primary-50 px-2 py-0.5 rounded-full">
                              {doc?.name}
                            </span>
                            <span className="text-xs text-slate-400">{formatDate(rec.created_at)}</span>
                          </div>
                          <p className="text-sm font-medium text-slate-700">{rec.chief_complaint}</p>
                          <p className="text-xs text-slate-500 mt-1"><strong>Diagnosis:</strong> {rec.diagnosis}</p>
                          <p className="text-xs text-slate-500 mt-1"><strong>Prescription:</strong> {rec.prescription}</p>
                          {rec.notes && (
                            <p className="text-xs text-slate-400 mt-1 italic">{rec.notes}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Appointments */}
              <div>
                <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2 mb-3">
                  <Calendar className="w-4 h-4 text-primary-500" />
                  Appointment History ({selectedAppointments.length})
                </h3>
                {selectedAppointments.length === 0 ? (
                  <p className="text-xs text-slate-400 px-1">No appointments found.</p>
                ) : (
                  <div className="space-y-2">
                    {selectedAppointments.map((apt) => {
                      const doc = getDoctor(apt.doctor_id);
                      const slot = getSlot(apt.slot_id);
                      return (
                        <div
                          key={apt.id}
                          className="flex items-center justify-between p-3 bg-slate-50 rounded-xl"
                        >
                          <div className="flex items-center gap-3">
                            <div>
                              <p className="text-sm font-medium text-slate-700">
                                {apt.reason}
                              </p>
                              <p className="text-xs text-slate-400">
                                {doc?.name} · {slot ? formatDate(slot.slot_date) : ""} at{" "}
                                {slot ? formatTime(slot.slot_time) : ""}
                              </p>
                            </div>
                          </div>
                          <StatusBadge status={apt.status} />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
