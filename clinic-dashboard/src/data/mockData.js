// Mock data aligned with the backend models (doctors, patients, slots, appointments, call_transcripts, medical_records)

export const doctors = [
  { id: 1, name: "Dr. Priya Sharma", specialization: "General Physician", phone: "+91 98765 43210", email: "priya.sharma@mayaclinic.in", is_active: true },
  { id: 2, name: "Dr. Rajesh Patel", specialization: "Cardiologist", phone: "+91 98765 43211", email: "rajesh.patel@mayaclinic.in", is_active: true },
  { id: 3, name: "Dr. Ananya Iyer", specialization: "Dermatologist", phone: "+91 98765 43212", email: "ananya.iyer@mayaclinic.in", is_active: true },
  { id: 4, name: "Dr. Vikram Singh", specialization: "Orthopedic Surgeon", phone: "+91 98765 43213", email: "vikram.singh@mayaclinic.in", is_active: true },
  { id: 5, name: "Dr. Meera Nair", specialization: "Pediatrician", phone: "+91 98765 43214", email: "meera.nair@mayaclinic.in", is_active: false },
];

export const patients = [
  { id: 1, name: "Arun Kumar", phone: "+91 90000 10001", email: "arun.kumar@mail.com", date_of_birth: "1985-03-15", gender: "Male", blood_group: "B+", allergies: "Penicillin", notes: "Regular checkup patient", created_at: "2025-12-01" },
  { id: 2, name: "Sneha Reddy", phone: "+91 90000 10002", email: "sneha.r@mail.com", date_of_birth: "1992-07-22", gender: "Female", blood_group: "O+", allergies: null, notes: "Diabetic - Type 2", created_at: "2025-11-15" },
  { id: 3, name: "Mohammed Farhan", phone: "+91 90000 10003", email: "farhan.m@mail.com", date_of_birth: "1978-11-08", gender: "Male", blood_group: "A+", allergies: "Sulfa drugs", notes: "Hypertension patient", created_at: "2025-10-20" },
  { id: 4, name: "Kavitha Menon", phone: "+91 90000 10004", email: "kavitha.m@mail.com", date_of_birth: "1990-01-30", gender: "Female", blood_group: "AB+", allergies: null, notes: null, created_at: "2026-01-05" },
  { id: 5, name: "Rajiv Deshmukh", phone: "+91 90000 10005", email: "rajiv.d@mail.com", date_of_birth: "1968-05-12", gender: "Male", blood_group: "O-", allergies: "Aspirin", notes: "Heart condition - regular monitoring", created_at: "2025-09-10" },
  { id: 6, name: "Lakshmi Narayanan", phone: "+91 90000 10006", email: "lakshmi.n@mail.com", date_of_birth: "1995-09-18", gender: "Female", blood_group: "B-", allergies: null, notes: "Asthma", created_at: "2026-02-14" },
  { id: 7, name: "Suresh Babu", phone: "+91 90000 10007", email: "suresh.b@mail.com", date_of_birth: "1982-12-25", gender: "Male", blood_group: "A-", allergies: "Latex", notes: null, created_at: "2026-03-01" },
  { id: 8, name: "Divya Krishnan", phone: "+91 90000 10008", email: "divya.k@mail.com", date_of_birth: "1999-04-07", gender: "Female", blood_group: "O+", allergies: null, notes: "First time visitor", created_at: "2026-04-10" },
];

export const appointments = [
  { id: 1, patient_id: 1, slot_id: 1, doctor_id: 1, status: "confirmed", reason: "Annual health checkup", booked_via: "voice_agent", created_at: "2026-04-16T09:00:00" },
  { id: 2, patient_id: 2, slot_id: 5, doctor_id: 2, status: "confirmed", reason: "Chest pain evaluation", booked_via: "voice_agent", created_at: "2026-04-16T09:15:00" },
  { id: 3, patient_id: 3, slot_id: 9, doctor_id: 1, status: "completed", reason: "Blood pressure follow-up", booked_via: "manual", created_at: "2026-04-16T08:00:00" },
  { id: 4, patient_id: 4, slot_id: 12, doctor_id: 3, status: "confirmed", reason: "Skin rash consultation", booked_via: "voice_agent", created_at: "2026-04-16T10:30:00" },
  { id: 5, patient_id: 5, slot_id: 15, doctor_id: 2, status: "cancelled", reason: "Heart monitoring", booked_via: "voice_agent", created_at: "2026-04-15T14:00:00" },
  { id: 6, patient_id: 6, slot_id: 18, doctor_id: 1, status: "completed", reason: "Asthma review", booked_via: "manual", created_at: "2026-04-15T11:00:00" },
  { id: 7, patient_id: 7, slot_id: 20, doctor_id: 4, status: "confirmed", reason: "Knee pain assessment", booked_via: "voice_agent", created_at: "2026-04-16T14:00:00" },
  { id: 8, patient_id: 8, slot_id: 22, doctor_id: 1, status: "confirmed", reason: "General consultation", booked_via: "voice_agent", created_at: "2026-04-16T15:00:00" },
  { id: 9, patient_id: 1, slot_id: 25, doctor_id: 3, status: "completed", reason: "Skin allergy follow-up", booked_via: "manual", created_at: "2026-04-14T10:00:00" },
  { id: 10, patient_id: 3, slot_id: 28, doctor_id: 2, status: "cancelled", reason: "ECG test", booked_via: "voice_agent", created_at: "2026-04-13T16:00:00" },
];

export const slots = [
  // Today's slots for Dr. Priya Sharma (id: 1)
  { id: 1, doctor_id: 1, slot_date: "2026-04-16", slot_time: "09:00", is_booked: true },
  { id: 2, doctor_id: 1, slot_date: "2026-04-16", slot_time: "09:30", is_booked: false },
  { id: 3, doctor_id: 1, slot_date: "2026-04-16", slot_time: "10:00", is_booked: false },
  { id: 4, doctor_id: 1, slot_date: "2026-04-16", slot_time: "10:30", is_booked: true },
  { id: 5, doctor_id: 1, slot_date: "2026-04-16", slot_time: "11:00", is_booked: false },
  { id: 6, doctor_id: 1, slot_date: "2026-04-16", slot_time: "11:30", is_booked: true },
  { id: 7, doctor_id: 1, slot_date: "2026-04-16", slot_time: "14:00", is_booked: false },
  { id: 8, doctor_id: 1, slot_date: "2026-04-16", slot_time: "14:30", is_booked: false },
  { id: 9, doctor_id: 1, slot_date: "2026-04-16", slot_time: "15:00", is_booked: true },
  { id: 10, doctor_id: 1, slot_date: "2026-04-16", slot_time: "15:30", is_booked: false },
  // Today's slots for Dr. Rajesh Patel (id: 2)
  { id: 11, doctor_id: 2, slot_date: "2026-04-16", slot_time: "09:00", is_booked: true },
  { id: 12, doctor_id: 2, slot_date: "2026-04-16", slot_time: "09:30", is_booked: false },
  { id: 13, doctor_id: 2, slot_date: "2026-04-16", slot_time: "10:00", is_booked: true },
  { id: 14, doctor_id: 2, slot_date: "2026-04-16", slot_time: "10:30", is_booked: false },
  { id: 15, doctor_id: 2, slot_date: "2026-04-16", slot_time: "11:00", is_booked: false },
  { id: 16, doctor_id: 2, slot_date: "2026-04-16", slot_time: "14:00", is_booked: true },
  { id: 17, doctor_id: 2, slot_date: "2026-04-16", slot_time: "14:30", is_booked: false },
  { id: 18, doctor_id: 2, slot_date: "2026-04-16", slot_time: "15:00", is_booked: false },
  // Today's slots for Dr. Ananya Iyer (id: 3)
  { id: 19, doctor_id: 3, slot_date: "2026-04-16", slot_time: "10:00", is_booked: true },
  { id: 20, doctor_id: 3, slot_date: "2026-04-16", slot_time: "10:30", is_booked: false },
  { id: 21, doctor_id: 3, slot_date: "2026-04-16", slot_time: "11:00", is_booked: false },
  { id: 22, doctor_id: 3, slot_date: "2026-04-16", slot_time: "11:30", is_booked: true },
  { id: 23, doctor_id: 3, slot_date: "2026-04-16", slot_time: "14:00", is_booked: false },
  { id: 24, doctor_id: 3, slot_date: "2026-04-16", slot_time: "14:30", is_booked: false },
  // Today's slots for Dr. Vikram Singh (id: 4)
  { id: 25, doctor_id: 4, slot_date: "2026-04-16", slot_time: "09:00", is_booked: false },
  { id: 26, doctor_id: 4, slot_date: "2026-04-16", slot_time: "09:30", is_booked: true },
  { id: 27, doctor_id: 4, slot_date: "2026-04-16", slot_time: "10:00", is_booked: false },
  { id: 28, doctor_id: 4, slot_date: "2026-04-16", slot_time: "10:30", is_booked: false },
  { id: 29, doctor_id: 4, slot_date: "2026-04-16", slot_time: "14:00", is_booked: true },
  { id: 30, doctor_id: 4, slot_date: "2026-04-16", slot_time: "15:00", is_booked: false },
  // Tomorrow slots
  { id: 31, doctor_id: 1, slot_date: "2026-04-17", slot_time: "09:00", is_booked: false },
  { id: 32, doctor_id: 1, slot_date: "2026-04-17", slot_time: "09:30", is_booked: false },
  { id: 33, doctor_id: 1, slot_date: "2026-04-17", slot_time: "10:00", is_booked: true },
  { id: 34, doctor_id: 2, slot_date: "2026-04-17", slot_time: "09:00", is_booked: false },
  { id: 35, doctor_id: 2, slot_date: "2026-04-17", slot_time: "10:00", is_booked: false },
];

export const callTranscripts = [
  {
    id: 1,
    patient_id: 1,
    appointment_id: 1,
    retell_call_id: "call_abc123def456",
    duration_seconds: 187,
    created_at: "2026-04-16T08:45:00",
    ai_summary: "Patient Arun Kumar called to book an annual health checkup with Dr. Priya Sharma. Appointment confirmed for 9:00 AM today. Patient was reminded to bring previous lab reports.",
    transcript: `Agent: Hello, thank you for calling Maya Clinic. I'm Maya, your AI assistant. How can I help you today?
Patient: Hi, I'd like to book an appointment for a general checkup.
Agent: Of course! May I have your name please?
Patient: Arun Kumar.
Agent: Thank you, Arun. I can see your records. Which doctor would you prefer?
Patient: Dr. Priya Sharma, if she's available.
Agent: Let me check Dr. Sharma's availability. She has a slot open today at 9:00 AM. Would that work for you?
Patient: Yes, that's perfect.
Agent: Great! I've booked your appointment with Dr. Priya Sharma today at 9:00 AM for a general health checkup. Please remember to bring your previous lab reports.
Patient: Thank you so much!
Agent: You're welcome, Arun. See you at the clinic!`
  },
  {
    id: 2,
    patient_id: 2,
    appointment_id: 2,
    retell_call_id: "call_ghi789jkl012",
    duration_seconds: 245,
    created_at: "2026-04-16T09:10:00",
    ai_summary: "Patient Sneha Reddy called regarding chest pain. Urgently booked with Dr. Rajesh Patel (Cardiologist) for immediate evaluation. Patient advised to come to the clinic right away.",
    transcript: `Agent: Hello, thank you for calling Maya Clinic. I'm Maya, your AI assistant. How can I help you today?
Patient: Hi, I've been experiencing some chest pain since morning. I need to see a doctor.
Agent: I'm sorry to hear that. Chest pain can be concerning. May I have your name?
Patient: Sneha Reddy.
Agent: Thank you, Sneha. Given your symptoms, I'd recommend seeing our cardiologist, Dr. Rajesh Patel. He has a slot available today. Would you like me to book that?
Patient: Yes, please. As soon as possible.
Agent: I've booked you with Dr. Rajesh Patel today. Please come to the clinic at your earliest convenience. If the pain is severe, please consider visiting the emergency department.
Patient: Okay, I'll come right away. Thanks.
Agent: Take care, Sneha. We'll be ready for you.`
  },
  {
    id: 3,
    patient_id: 4,
    appointment_id: 4,
    retell_call_id: "call_mno345pqr678",
    duration_seconds: 156,
    created_at: "2026-04-16T10:15:00",
    ai_summary: "Kavitha Menon called about a persistent skin rash. Booked with Dr. Ananya Iyer (Dermatologist) for today. No known drug allergies noted.",
    transcript: `Agent: Hello, thank you for calling Maya Clinic. I'm Maya. How can I assist you?
Patient: Hi, I have a skin rash that's been bothering me for a week. Can I see a skin specialist?
Agent: Of course. May I have your name?
Patient: Kavitha Menon.
Agent: Thank you, Kavitha. Our dermatologist Dr. Ananya Iyer has availability today. Shall I book you in?
Patient: Yes please, what time?
Agent: She has a 10:30 AM slot available. Does that work?
Patient: Perfect.
Agent: Done! Your appointment with Dr. Ananya Iyer is confirmed for 10:30 AM today. Do you have any known drug allergies?
Patient: No, none.
Agent: Great. See you at the clinic, Kavitha!`
  },
  {
    id: 4,
    patient_id: 7,
    appointment_id: 7,
    retell_call_id: "call_stu901vwx234",
    duration_seconds: 198,
    created_at: "2026-04-16T13:30:00",
    ai_summary: "Suresh Babu called about knee pain worsening over the past month. Booked with Dr. Vikram Singh (Orthopedic Surgeon) for 2:00 PM today. Patient mentioned he has a latex allergy.",
    transcript: `Agent: Hello, Maya Clinic. I'm Maya, your AI assistant. How can I help?
Patient: Good afternoon. My knee pain has been getting worse. I need to see an orthopedic doctor.
Agent: I understand. May I have your name?
Patient: Suresh Babu.
Agent: Thank you, Suresh. Dr. Vikram Singh is our orthopedic surgeon. He has a 2:00 PM slot today. Would you like to book?
Patient: Yes, that works for me.
Agent: Before I confirm, do you have any allergies I should note?
Patient: Yes, I'm allergic to latex.
Agent: Noted. Your appointment with Dr. Vikram Singh is confirmed for 2:00 PM today. We'll make sure to use latex-free materials.
Patient: Thank you, that's very thoughtful.
Agent: Of course! See you soon, Suresh.`
  },
  {
    id: 5,
    patient_id: 8,
    appointment_id: 8,
    retell_call_id: "call_yza567bcd890",
    duration_seconds: 132,
    created_at: "2026-04-16T14:20:00",
    ai_summary: "New patient Divya Krishnan called for a general consultation. Booked as a first-time visit with Dr. Priya Sharma for 3:00 PM today.",
    transcript: `Agent: Hello, welcome to Maya Clinic. I'm Maya. How can I help you today?
Patient: Hi, I'm a new patient. I'd like to book a general consultation.
Agent: Welcome! May I have your name and phone number?
Patient: Divya Krishnan, and my number is 90000 10008.
Agent: Thank you, Divya. I've created your profile. Dr. Priya Sharma has a 3:00 PM slot today. Would you like that?
Patient: Yes, that sounds good.
Agent: Your first consultation with Dr. Priya Sharma is booked for 3:00 PM today. Please arrive 10 minutes early to complete your registration.
Patient: Will do. Thanks!
Agent: Welcome to Maya Clinic, Divya!`
  },
  {
    id: 6,
    patient_id: 5,
    appointment_id: 5,
    retell_call_id: "call_efg123hij456",
    duration_seconds: 95,
    created_at: "2026-04-15T13:50:00",
    ai_summary: "Rajiv Deshmukh called to cancel his appointment with Dr. Rajesh Patel due to a family emergency. Appointment has been cancelled and slot freed up.",
    transcript: `Agent: Hello, Maya Clinic. I'm Maya. How can I help?
Patient: Hi, I need to cancel my appointment with Dr. Patel tomorrow.
Agent: May I have your name?
Patient: Rajiv Deshmukh.
Agent: I see your appointment for heart monitoring. Are you sure you'd like to cancel?
Patient: Yes, I have a family emergency.
Agent: I understand. Your appointment has been cancelled. Would you like to reschedule for another day?
Patient: I'll call back later to reschedule.
Agent: Of course. Take care, Rajiv.`
  },
];

export const medicalRecords = [
  { id: 1, patient_id: 1, appointment_id: 3, doctor_id: 1, chief_complaint: "Routine health checkup", diagnosis: "All vitals normal. BMI slightly elevated.", prescription: "Lifestyle modification, reduce sodium intake", notes: "Recommend follow-up in 3 months", created_at: "2026-03-15" },
  { id: 2, patient_id: 2, appointment_id: null, doctor_id: 2, chief_complaint: "Elevated blood sugar", diagnosis: "Type 2 Diabetes - stable", prescription: "Metformin 500mg BD, continue insulin", notes: "HbA1c: 7.2%. Improving.", created_at: "2026-02-20" },
  { id: 3, patient_id: 3, appointment_id: 6, doctor_id: 1, chief_complaint: "Blood pressure follow-up", diagnosis: "Hypertension Stage 1 - controlled", prescription: "Amlodipine 5mg OD", notes: "BP: 135/85. Better than last visit.", created_at: "2026-04-15" },
  { id: 4, patient_id: 5, appointment_id: null, doctor_id: 2, chief_complaint: "Chest discomfort", diagnosis: "Mild angina", prescription: "Sorbitrate 5mg SOS, Ecosprin 75mg", notes: "ECG normal. Stress test recommended.", created_at: "2026-01-10" },
  { id: 5, patient_id: 6, appointment_id: null, doctor_id: 1, chief_complaint: "Breathing difficulty", diagnosis: "Bronchial asthma - mild persistent", prescription: "Budesonide inhaler 200mcg BD", notes: "Peak flow improved. Continue current regimen.", created_at: "2026-03-28" },
  { id: 6, patient_id: 1, appointment_id: 9, doctor_id: 3, chief_complaint: "Skin rash on arms", diagnosis: "Contact dermatitis", prescription: "Hydrocortisone cream 1% BD, Cetirizine 10mg HS", notes: "Likely triggered by new detergent. Advised patch test.", created_at: "2026-04-14" },
];

// Helper functions to resolve foreign keys
export function getDoctor(id) {
  return doctors.find((d) => d.id === id);
}

export function getPatient(id) {
  return patients.find((p) => p.id === id);
}

export function getSlot(id) {
  return slots.find((s) => s.id === id);
}

export function getPatientRecords(patientId) {
  return medicalRecords.filter((r) => r.patient_id === patientId);
}

export function getPatientAppointments(patientId) {
  return appointments.filter((a) => a.patient_id === patientId);
}

export function formatTime(timeStr) {
  const [h, m] = timeStr.split(":");
  const hour = parseInt(h);
  const ampm = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${m} ${ampm}`;
}

export function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDuration(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs}s`;
}
