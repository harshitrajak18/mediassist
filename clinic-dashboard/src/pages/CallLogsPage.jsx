import { useState } from "react";
import {
  PhoneCall,
  Bot,
  Clock,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Sparkles,
  User as UserIcon,
  Search,
} from "lucide-react";
import {
  callTranscripts,
  getPatient,
  formatDuration,
  formatDate,
} from "../data/mockData";

export default function CallLogsPage() {
  const [expandedId, setExpandedId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  const filtered = callTranscripts.filter((call) => {
    if (!searchQuery) return true;
    const patient = getPatient(call.patient_id);
    return (
      patient?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      call.ai_summary?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Call Logs
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Review AI voice agent conversations and transcripts.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400 bg-white px-3 py-1.5 rounded-lg border border-slate-100 shadow-sm">
          <Bot className="w-3.5 h-3.5 text-violet-500" />
          <span>{callTranscripts.length} calls recorded</span>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          id="calls-search"
          type="text"
          placeholder="Search by patient or summary..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl
                     placeholder-slate-400 text-slate-700
                     focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400
                     transition-all duration-200"
        />
      </div>

      {/* Call Cards */}
      <div className="space-y-4">
        {filtered.map((call) => {
          const patient = getPatient(call.patient_id);
          const isExpanded = expandedId === call.id;
          return (
            <div
              key={call.id}
              className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300"
            >
              {/* Card Header */}
              <button
                onClick={() => setExpandedId(isExpanded ? null : call.id)}
                className="w-full flex items-center gap-4 p-5 text-left hover:bg-slate-50/50 transition-colors"
              >
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-lg shadow-violet-500/20 flex-shrink-0">
                  <Bot className="w-5 h-5 text-white" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3">
                    <h3 className="text-sm font-semibold text-slate-800">
                      {patient?.name}
                    </h3>
                    <span className="text-xs text-slate-300">•</span>
                    <span className="text-xs text-slate-400">
                      {formatDate(call.created_at)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-1">
                    {call.ai_summary}
                  </p>
                </div>

                <div className="flex items-center gap-4 flex-shrink-0">
                  <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-400">
                    <Clock className="w-3.5 h-3.5" />
                    {formatDuration(call.duration_seconds)}
                  </div>
                  <div className="text-xs font-mono text-slate-300 bg-slate-50 px-2 py-1 rounded hidden md:block">
                    {call.retell_call_id.slice(0, 16)}...
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="w-5 h-5 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-slate-400" />
                  )}
                </div>
              </button>

              {/* Expanded Content */}
              {isExpanded && (
                <div className="border-t border-slate-100 animate-fade-in">
                  {/* AI Summary */}
                  <div className="px-5 py-4 bg-gradient-to-r from-violet-50/80 to-purple-50/80">
                    <div className="flex items-center gap-2 mb-2">
                      <Sparkles className="w-4 h-4 text-violet-500" />
                      <span className="text-xs font-semibold text-violet-700 uppercase tracking-wider">
                        AI Summary
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {call.ai_summary}
                    </p>
                  </div>

                  {/* Call Details */}
                  <div className="px-5 py-3 bg-slate-50/50 flex flex-wrap gap-4 text-xs">
                    <div className="flex items-center gap-1.5 text-slate-500">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      Duration: <strong>{formatDuration(call.duration_seconds)}</strong>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-500">
                      <PhoneCall className="w-3.5 h-3.5 text-slate-400" />
                      Call ID: <strong className="font-mono">{call.retell_call_id}</strong>
                    </div>
                  </div>

                  {/* Transcript */}
                  <div className="px-5 py-4">
                    <div className="flex items-center gap-2 mb-3">
                      <MessageSquare className="w-4 h-4 text-primary-500" />
                      <span className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                        Full Transcript
                      </span>
                    </div>
                    <div className="space-y-2.5 max-h-[400px] overflow-y-auto pr-2">
                      {call.transcript.split("\n").map((line, idx) => {
                        const isAgent = line.startsWith("Agent:");
                        const isPatient = line.startsWith("Patient:");
                        const text = line.replace(/^(Agent|Patient):\s*/, "");

                        if (!isAgent && !isPatient) return null;

                        return (
                          <div
                            key={idx}
                            className={`flex gap-3 ${isAgent ? "" : "flex-row-reverse"}`}
                          >
                            <div
                              className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${
                                isAgent
                                  ? "bg-violet-100 text-violet-600"
                                  : "bg-slate-100 text-slate-500"
                              }`}
                            >
                              {isAgent ? (
                                <Bot className="w-3.5 h-3.5" />
                              ) : (
                                <UserIcon className="w-3.5 h-3.5" />
                              )}
                            </div>
                            <div
                              className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
                                isAgent
                                  ? "bg-violet-50 text-slate-700 rounded-tl-md"
                                  : "bg-slate-100 text-slate-700 rounded-tr-md"
                              }`}
                            >
                              {text}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16">
            <PhoneCall className="w-12 h-12 text-slate-200 mb-3" />
            <p className="text-sm text-slate-400">No call logs found</p>
          </div>
        )}
      </div>
    </div>
  );
}
