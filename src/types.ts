export interface Student {
  student_id: string;
  full_name: string;
  is_new_student: boolean;
  identification_method: "FACE_RECOGNITION" | "ID_CARD_SCAN";
  requires_face_capture: boolean;
  registered_at: string;
  face_data_url: string | null;
  photo_url?: string;
}

export interface AttendanceLog {
  id: string;
  student_id: string;
  full_name: string;
  action: "ENTRY" | "EXIT";
  timestamp: string; // ISO-8601 string
  image_reference_captured: string;
  method: "FACE_RECOGNITION" | "ID_CARD_SCAN";
  confidence_score: number;
}

export interface FacilityStats {
  current_occupancy: number;
  total_entries_today: number;
  total_exits_today: number;
}

export interface ScanResult {
  event_type: "REGISTRATION" | "ATTENDANCE_PUNCH" | "ERROR";
  student_metadata: {
    student_id: string;
    full_name: string;
    is_new_student: boolean;
    identification_method: "FACE_RECOGNITION" | "ID_CARD_SCAN";
  };
  attendance_log: {
    action: "ENTRY" | "EXIT";
    timestamp: string;
    image_reference_captured: string;
  } | null;
  facility_stats: FacilityStats;
  system_flags: {
    requires_face_capture: boolean;
    confidence_score: number;
  };
  message?: string;
}
