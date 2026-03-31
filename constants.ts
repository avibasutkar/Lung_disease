
import type { Developer, Doctor } from './types';
import { UserRole } from './types';

export const NAV_LINKS = ['Home', 'Prediction', 'Analysis', 'Data', 'Appointment', 'Contact Us', 'Developer Profile'];

export const DEVELOPERS: Developer[] = [
    {
        name: 'Avinash',
        image: '/assets/images/IMG-20251023-WA0011.jpg', // ✅ Updated with your uploaded image
        contact: '+91-7259999521',
        email: 'avinashbasutkar29@gmail.com',
        social: {
            linkedin: 'https://www.linkedin.com/in/avinash-basutkar-061b3b279?utm_source=share&utm_campaign=share_via&utm_content=profile&utm_medium=android_app',
            // FIX: Added missing 'github' property and updated the Developer type to include 'instagram'.
            github: '#',
            twitter: '#',
            instagram: '#',
        }
    },
    {
        name: 'Bhanu Prakash G R',
        image: 'https://picsum.photos/seed/dev2/200/200',
        contact: '+91-8431041371',
        email: 'grb2023S@gmail.com',
        social: {
            linkedin: '#',
            // FIX: Added missing 'github' property and updated the Developer type to include 'instagram'.
            github: '#',
            twitter: '#',
            instagram: 'https://www.instagram.com/_avinash_basutkar_?igsh=aDJzc3JzeDFibGxl',
        }
    },
    {
        name: 'Aravinda H N',
        image: 'https://picsum.photos/seed/dev3/200/200',
        contact: '+91-7411419314',
        email: 'aravindaaravi01@gmail.com',
        social: {
            linkedin: '#',
            // FIX: Added missing 'github' property and updated the Developer type to include 'instagram'.
            github: '#',
            twitter: '#',
            instagram: '#',
        }
    },
    {
        name: 'Avinash V',
        image: 'https://picsum.photos/seed/dev4/200/200',
        contact: '+91-8123182733',
        email: 'avinash.v.0433@gmail.com',
        social: {
            linkedin: '#',
            // FIX: Added missing 'github' property and updated the Developer type to include 'instagram'.
            github: '#',
            twitter: '#',
            instagram: '#',
        }
    }
];

export const DEFAULT_DOCTORS: Doctor[] = [
  { id: 'doc_default_1', role: UserRole.DOCTOR, name: 'Dr. Emily Carter', qualification: 'MBBS, MD (Pulmonology)', experience: 12, licenseNumber: '12345678', password: 'password123' },
  { id: 'doc_default_2', role: UserRole.DOCTOR, name: 'Dr. Benjamin Lee', qualification: 'MBBS, DNB (Respiratory Medicine)', experience: 8, licenseNumber: '23456789', password: 'password123' },
  { id: 'doc_default_3', role: UserRole.DOCTOR, name: 'Dr. Olivia Chen', qualification: 'MD, Specialist in Asthma', experience: 15, licenseNumber: '34567890', password: 'password123' },
  { id: 'doc_default_4', role: UserRole.DOCTOR, name: 'Dr. James Rodriguez', qualification: 'MBBS, FCCP', experience: 10, licenseNumber: '45678901', password: 'password123' },
  { id: 'doc_default_5', role: UserRole.DOCTOR, name: 'Dr. Sophia Williams', qualification: 'MD (Internal Medicine)', experience: 7, licenseNumber: '56789012', password: 'password123' },
  { id: 'doc_default_6', role: UserRole.DOCTOR, name: 'Dr. Liam Johnson', qualification: 'Pulmonologist', experience: 20, licenseNumber: '67890123', password: 'password123' },
  { id: 'doc_default_7', role: UserRole.DOCTOR, name: 'Dr. Isabella Brown', qualification: 'MBBS', experience: 5, licenseNumber: '78901234', password: 'password123' },
  { id: 'doc_default_8', role: UserRole.DOCTOR, name: 'Dr. Mason Garcia', qualification: 'MD, COPD Specialist', experience: 18, licenseNumber: '89012345', password: 'password123' },
  { id: 'doc_default_9', role: UserRole.DOCTOR, name: 'Dr. Ava Martinez', qualification: 'Respiratory Therapist', experience: 11, licenseNumber: '90123456', password: 'password123' },
  { id: 'doc_default_10', role: UserRole.DOCTOR, name: 'Dr. Ethan Davis', qualification: 'MBBS, PhD', experience: 14, licenseNumber: '01234567', password: 'password123' },
  { id: 'doc_default_11', role: UserRole.DOCTOR, name: 'Dr. Chloe Wilson', qualification: 'MD (Pediatric Pulmonology)', experience: 9, licenseNumber: '11223344', password: 'password123' },
  { id: 'doc_default_12', role: UserRole.DOCTOR, name: 'Dr. Michael Taylor', qualification: 'MBBS', experience: 6, licenseNumber: '22334455', password: 'password123' },
  { id: 'doc_default_13', role: UserRole.DOCTOR, name: 'Dr. Harper Anderson', qualification: 'MD, FAPSR', experience: 13, licenseNumber: '33445566', password: 'password123' },
  { id: 'doc_default_14', role: UserRole.DOCTOR, name: 'Dr. Lucas Thomas', qualification: 'Cardiothoracic Surgeon', experience: 22, licenseNumber: '44556677', password: 'password123' },
  { id: 'doc_default_15', role: UserRole.DOCTOR, name: 'Dr. Mia Hernandez', qualification: 'MBBS, DNB', experience: 7, licenseNumber: '55667788', password: 'password123' },
  { id: 'doc_default_16', role: UserRole.DOCTOR, name: 'Dr. Alexander Moore', qualification: 'MD (Geriatric Medicine)', experience: 16, licenseNumber: '66778899', password: 'password123' },
  { id: 'doc_default_17', role: UserRole.DOCTOR, name: 'Dr. Evelyn Martin', qualification: 'Allergy and Immunology', experience: 10, licenseNumber: '77889900', password: 'password123' },
  { id: 'doc_default_18', role: UserRole.DOCTOR, name: 'Dr. Daniel Jackson', qualification: 'MBBS', experience: 4, licenseNumber: '88990011', password: 'password123' },
  { id: 'doc_default_19', role: UserRole.DOCTOR, name: 'Dr. Abigail White', qualification: 'MD, Interventional Pulmonology', experience: 19, licenseNumber: '99001122', password: 'password123' },
  { id: 'doc_default_20', role: UserRole.DOCTOR, name: 'Dr. Jacob Harris', qualification: 'MD', experience: 8, licenseNumber: '00112233', password: 'password123' },
];
