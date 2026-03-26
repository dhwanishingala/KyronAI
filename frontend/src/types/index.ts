export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  title: string;
  bio: string;
  avatar: string;
  avatarColor: string;
}

export interface Slot {
  id: string;
  doctorId: string;
  date: string;
  displayDate: string;
  time: string;
  displayTime: string;
  datetime: string;
  isBooked: boolean;
}

export interface BookingDetails {
  bookingId: string;
  doctor: Doctor;
  slot: Slot;
  patient: PatientIntake;
}

export interface PatientIntake {
  firstName: string | null;
  lastName: string | null;
  dob: string | null;
  phone: string | null;
  email: string | null;
  reason: string | null;
  smsOptIn: boolean;
}

export type ActionType =
  | 'show_doctor_match'
  | 'show_slots'
  | 'show_booking_confirm'
  | 'show_booking_success'
  | 'show_prescription_status'
  | 'voice_call_initiated'
  | 'slot_unavailable';

export interface ChatAction {
  type: ActionType;
  data: Record<string, unknown>;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  action?: ChatAction | null;
  isLoading?: boolean;
}

export interface PrescriptionStatus {
  medication?: string;
  lastFilled?: string;
  refillsRemaining?: number;
  status: 'ready' | 'pending' | 'needs_auth' | 'not_found';
  readyDate?: string | null;
  message?: string;
}

export interface VoiceCallResult {
  success: boolean;
  callId?: string;
  simulated?: boolean;
  message?: string;
  phone?: string;
}
