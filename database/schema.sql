-- =========================================================
-- HEALTHBRIDGE CLINIC PORTAL — PRODUCTION MYSQL SCHEMA
-- Model: Single Unified Healthcare Platform (No Multi-Tenancy)
-- Stack: Next.js + Node.js/Express.js + MySQL 8.0 + Socket.IO
-- =========================================================

CREATE DATABASE IF NOT EXISTS healthbridge_db;
USE healthbridge_db;

-- 1. USERS TABLE (Global Identity & RBAC)
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    phone_number VARCHAR(15) NOT NULL UNIQUE,
    email VARCHAR(150) UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(120) NOT NULL,
    role ENUM('PATIENT', 'DOCTOR', 'ADMIN') NOT NULL DEFAULT 'PATIENT',
    abha_id VARCHAR(50) UNIQUE NULL,
    status ENUM('ACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION') NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_phone (phone_number),
    INDEX idx_role (role)
) ENGINE=InnoDB;

-- 2. PATIENT PROFILES
CREATE TABLE IF NOT EXISTS patient_profiles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    gender ENUM('MALE', 'FEMALE', 'OTHER') NULL,
    dob DATE NULL,
    blood_group ENUM('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-') NULL,
    emergency_phone VARCHAR(15) NULL,
    allergies TEXT NULL, -- e.g., "Penicillin, Peanuts"
    chronic_conditions TEXT NULL, -- e.g., "Hypertension, Type 2 Diabetes"
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 3. DOCTOR PROFILES & CREDENTIALS
CREATE TABLE IF NOT EXISTS doctor_profiles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    mci_registration_number VARCHAR(60) NOT NULL UNIQUE,
    council_state VARCHAR(60) NOT NULL,
    specialty VARCHAR(100) NOT NULL,
    sub_specialty VARCHAR(100) NULL,
    experience_years INT NOT NULL DEFAULT 0,
    education VARCHAR(200) NOT NULL,
    consultation_fee DECIMAL(10, 2) NOT NULL DEFAULT 500.00,
    follow_up_fee DECIMAL(10, 2) NOT NULL DEFAULT 300.00,
    clinic_name VARCHAR(150) NOT NULL,
    clinic_address TEXT NOT NULL,
    city VARCHAR(80) NOT NULL,
    pincode VARCHAR(10) NOT NULL,
    latitude DECIMAL(10, 8) NULL,
    longitude DECIMAL(11, 8) NULL,
    bio TEXT NULL,
    verified_status TINYINT(1) NOT NULL DEFAULT 0,
    rating_avg DECIMAL(3, 2) NOT NULL DEFAULT 5.00,
    total_reviews INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_specialty_city (specialty, city),
    INDEX idx_rating (rating_avg)
) ENGINE=InnoDB;

-- 4. DOCTOR SCHEDULES (Weekly Availability Template)
CREATE TABLE IF NOT EXISTS doctor_schedules (
    id INT AUTO_INCREMENT PRIMARY KEY,
    doctor_id INT NOT NULL,
    day_of_week ENUM('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY') NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    slot_duration_minutes INT NOT NULL DEFAULT 15,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    FOREIGN KEY (doctor_id) REFERENCES doctor_profiles(id) ON DELETE CASCADE,
    INDEX idx_doc_day (doctor_id, day_of_week)
) ENGINE=InnoDB;

-- 5. APPOINTMENT SLOTS (With Explicit State Machine)
CREATE TABLE IF NOT EXISTS appointment_slots (
    id INT AUTO_INCREMENT PRIMARY KEY,
    doctor_id INT NOT NULL,
    slot_date DATE NOT NULL,
    slot_time VARCHAR(20) NOT NULL, -- e.g. "10:00 AM"
    status ENUM('AVAILABLE', 'HELD', 'BOOKED', 'BLOCKED', 'CANCELLED') NOT NULL DEFAULT 'AVAILABLE',
    hold_expires_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (doctor_id) REFERENCES doctor_profiles(id) ON DELETE CASCADE,
    UNIQUE KEY uk_doctor_slot (doctor_id, slot_date, slot_time),
    INDEX idx_doc_date_status (doctor_id, slot_date, status)
) ENGINE=InnoDB;

-- 6. APPOINTMENTS
CREATE TABLE IF NOT EXISTS appointments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    doctor_id INT NOT NULL,
    patient_id INT NOT NULL,
    slot_id INT NOT NULL,
    appointment_date DATE NOT NULL,
    slot_time VARCHAR(20) NOT NULL,
    consultation_type ENUM('IN_PERSON', 'VIDEO') NOT NULL DEFAULT 'IN_PERSON',
    status ENUM('BOOKED', 'CHECKED_IN', 'IN_CONSULTATION', 'COMPLETED', 'CANCELLED', 'NO_SHOW') NOT NULL DEFAULT 'BOOKED',
    token_number INT NOT NULL DEFAULT 1,
    checkin_otp VARCHAR(6) NOT NULL,
    otp_verified_at TIMESTAMP NULL,
    consultation_fee DECIMAL(10, 2) NOT NULL,
    payment_status ENUM('PENDING', 'PAID', 'REFUNDED') NOT NULL DEFAULT 'PAID',
    patient_notes TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (doctor_id) REFERENCES doctor_profiles(id),
    FOREIGN KEY (patient_id) REFERENCES users(id),
    FOREIGN KEY (slot_id) REFERENCES appointment_slots(id),
    INDEX idx_doc_date (doctor_id, appointment_date),
    INDEX idx_patient (patient_id),
    INDEX idx_status (status)
) ENGINE=InnoDB;

-- 7. APPOINTMENT PAYMENTS (0% Platform Fee Direct Ledger)
CREATE TABLE IF NOT EXISTS appointment_payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    appointment_id INT NOT NULL,
    patient_id INT NOT NULL,
    doctor_id INT NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    platform_fee DECIMAL(10, 2) NOT NULL DEFAULT 0.00, -- 0% commission
    doctor_amount DECIMAL(10, 2) NOT NULL,
    payment_method VARCHAR(50) DEFAULT 'UPI',
    gateway_transaction_id VARCHAR(100) NULL,
    status ENUM('PENDING', 'SUCCESS', 'FAILED', 'REFUNDED') NOT NULL DEFAULT 'SUCCESS',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE CASCADE,
    FOREIGN KEY (patient_id) REFERENCES users(id),
    FOREIGN KEY (doctor_id) REFERENCES doctor_profiles(id),
    INDEX idx_appt (appointment_id)
) ENGINE=InnoDB;

-- 8. DIGITAL PRESCRIPTIONS
CREATE TABLE IF NOT EXISTS prescriptions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    appointment_id INT NOT NULL UNIQUE,
    doctor_id INT NOT NULL,
    patient_id INT NOT NULL,
    blood_pressure VARCHAR(20) NULL, -- e.g. "120/80"
    pulse_rate INT NULL,
    weight_kg DECIMAL(5, 2) NULL,
    diagnosis TEXT NOT NULL,
    clinical_notes TEXT NULL,
    followup_date DATE NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE CASCADE,
    FOREIGN KEY (doctor_id) REFERENCES doctor_profiles(id),
    FOREIGN KEY (patient_id) REFERENCES users(id)
) ENGINE=InnoDB;

-- 9. PHARMACY ACTIVE SALTS & MEDICINES
CREATE TABLE IF NOT EXISTS medicine_salts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    salt_name VARCHAR(150) NOT NULL UNIQUE,
    therapeutic_category VARCHAR(100) NOT NULL,
    generic_avg_price DECIMAL(10, 2) NOT NULL,
    jan_aushadhi_available TINYINT(1) DEFAULT 1
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS medicines_master (
    id INT AUTO_INCREMENT PRIMARY KEY,
    salt_id INT NOT NULL,
    brand_name VARCHAR(150) NOT NULL,
    dosage_form ENUM('TABLET', 'CAPSULE', 'SYRUP', 'INJECTION', 'OINTMENT', 'DROPS') NOT NULL,
    strength VARCHAR(50) NOT NULL, -- e.g. "500mg", "625 Duo"
    mrp_price DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (salt_id) REFERENCES medicine_salts(id),
    INDEX idx_brand (brand_name)
) ENGINE=InnoDB;

-- 10. PRESCRIPTION ITEMS (Brand to Generic Mapping)
CREATE TABLE IF NOT EXISTS prescription_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    prescription_id INT NOT NULL,
    medicine_name VARCHAR(150) NOT NULL,
    active_salt VARCHAR(150) NOT NULL,
    generic_alternative VARCHAR(150) NULL,
    dosage_pattern VARCHAR(30) NOT NULL, -- e.g. "1-0-1"
    duration_days INT NOT NULL DEFAULT 5,
    instructions VARCHAR(100) DEFAULT 'After Food',
    brand_price DECIMAL(10, 2) DEFAULT 0.00,
    generic_price DECIMAL(10, 2) DEFAULT 0.00,
    FOREIGN KEY (prescription_id) REFERENCES prescriptions(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 11. MEDICAL DOCUMENTS (Secure Metadata Storage)
CREATE TABLE IF NOT EXISTS medical_documents (
    id INT AUTO_INCREMENT PRIMARY KEY,
    patient_id INT NOT NULL,
    uploaded_by_user_id INT NOT NULL,
    document_type ENUM('LAB_REPORT', 'PRESCRIPTION_SCAN', 'RADIOLOGY_SCAN', 'DISCHARGE_SUMMARY', 'OTHER') NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_size_bytes INT NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    storage_key VARCHAR(255) NOT NULL, -- UUID/hash filename in local /uploads folder
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (uploaded_by_user_id) REFERENCES users(id),
    INDEX idx_patient_docs (patient_id)
) ENGINE=InnoDB;

-- 12. 100% VISIT-VERIFIED REVIEWS
CREATE TABLE IF NOT EXISTS verified_reviews (
    id INT AUTO_INCREMENT PRIMARY KEY,
    appointment_id INT NOT NULL UNIQUE, -- Strictly 1 review per verified visit
    doctor_id INT NOT NULL,
    patient_id INT NOT NULL,
    rating_score DECIMAL(2, 1) NOT NULL,
    explanation_score INT NOT NULL DEFAULT 5,
    punctuality_score INT NOT NULL DEFAULT 5,
    review_text TEXT NOT NULL,
    doctor_reply TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE CASCADE,
    FOREIGN KEY (doctor_id) REFERENCES doctor_profiles(id),
    FOREIGN KEY (patient_id) REFERENCES users(id)
) ENGINE=InnoDB;

-- 13. EMERGENCY HOSPITALS & LIVE BEDS
CREATE TABLE IF NOT EXISTS hospital_beds (
    id INT AUTO_INCREMENT PRIMARY KEY,
    hospital_name VARCHAR(200) NOT NULL,
    address TEXT NOT NULL,
    city VARCHAR(80) NOT NULL,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    icu_beds_available INT NOT NULL DEFAULT 0,
    ventilator_beds_available INT NOT NULL DEFAULT 0,
    oxygen_beds_available INT NOT NULL DEFAULT 0,
    general_beds_available INT NOT NULL DEFAULT 0,
    emergency_phone VARCHAR(20) NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_city (city)
) ENGINE=InnoDB;

-- 14. AUDIT LOGS (Compliance & Security)
CREATE TABLE IF NOT EXISTS audit_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    patient_id INT NULL,
    action VARCHAR(100) NOT NULL, -- e.g. "VIEW_PRESCRIPTION", "DOWNLOAD_DOCUMENT"
    resource_type VARCHAR(50) NOT NULL,
    resource_id INT NULL,
    ip_address VARCHAR(45) NULL,
    user_agent VARCHAR(255) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_user_action (user_id, action)
) ENGINE=InnoDB;
