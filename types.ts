

export enum UserRole {
  ADMIN = 'ADMIN',
  DOCTOR = 'DOCTOR',
  PATIENT = 'PATIENT',
}

export interface BaseUser {
  id: string;
  role: UserRole;
  name: string;
}

export interface Admin extends BaseUser {
  role: UserRole.ADMIN;
  phone: string;
  email: string;
  password: string;
}

export interface Doctor extends BaseUser {
  role: UserRole.DOCTOR;
  qualification: string;
  experience: number;
  licenseNumber: string;
  password: string;
}

export interface Patient extends BaseUser {
  role: UserRole.PATIENT;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  mobile: string;
  address: string;
  password: string;
}

export type User = Admin | Doctor | Patient;

export interface Report {
  id: string;
  patientId: string;
  patientName: string;
  date: string;
  disease: string;
  accuracy: number;
  f1Score: number;
  waveformData: { name: string; value: number }[];
  diseaseComparisonData: { frequency: string; normal: number; predicted: number }[];
  analysisText?: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  date: string;
  time: string;
  status: 'Scheduled' | 'Completed';
}

export interface Developer {
    name: string;
    image: string;
    contact: string;
    email: string;
    social: {
        linkedin: string;
        github: string;
        twitter: string;
        // FIX: Added optional 'instagram' property to support it in developer profiles.
        instagram?: string;
    }
}

// FIX: Made uri and title optional to match the type from @google/genai library.
// This resolves the TypeScript error in App.tsx.
export interface GroundingChunk {
  web?: {
    uri?: string;
    title?: string;
  };
}

// FIX: Made `groundingChunks` optional to match the type from the `@google/genai`
// library, which resolves the type incompatibility error in App.tsx.
export interface GroundingMetadata {
  groundingChunks?: GroundingChunk[];
}