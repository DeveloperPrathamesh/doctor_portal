# HEALTHBRIDGE CLINIC PORTAL — SYSTEM DESIGN & ARCHITECTURE
**Architecture Model:** Single Unified Healthcare Platform (No Multi-Tenancy Overhead)  
**Technology Stack:** Next.js 16 (App Router) + Express.js / Node.js + MySQL 8.0 (InnoDB) + Socket.IO (WebSockets)  
**Database Driver:** `mysql2/promise` with Raw SQL in a dedicated Repository Layer  
**Hosting Model:** Linux/Windows VPS + NGINX Reverse Proxy + PM2 Process Manager

---

## 1. High-Level Architecture

```
  ┌─────────────────────────────────────────────────────────────┐
  │                 CLIENT TIER (Next.js 16)                    │
  │ • Patient Portal (Doctor Discovery, Slot Booking, Vault)    │
  │ • Doctor Clinical Workspace (OPD Queue, Digital Rx Pad)     │
  │ • Hospital Ward Emergency Bed Management                    │
  └──────────────────────────────┬──────────────────────────────┘
                                 │ HTTP REST (Port 5000)
                                 │ WebSocket (Socket.IO)
                                 ▼
  ┌─────────────────────────────────────────────────────────────┐
  │              REVERSE PROXY (NGINX / Localhost)              │
  │ • Routes /api/* -> Express Server (Port 5000)               │
  │ • Routes /*     -> Next.js Frontend (Port 3000)             │
  └──────────────────────────────┬──────────────────────────────┘
                                 │
                                 ▼
  ┌─────────────────────────────────────────────────────────────┐
  │           BACKEND SERVER (Node.js + Express.js)             │
  │                                                             │
  │ ┌──────────────────────┐         ┌────────────────────────┐ │
  │ │     REST ROUTERS     │         │    SOCKET.IO SERVER    │ │
  │ │ • /api/auth          │         │ • Live OPD Queue Token │ │
  │ │ • /api/doctors       │         │ • Live Bed Grid Update │ │
  │ │ • /api/slots         │         │ • Doctor-Patient Chat  │ │
  │ │ • /api/appointments  │         └────────────────────────┘ │
  │ │ • /api/prescriptions │                                    │
  │ │ • /api/documents     │         ┌────────────────────────┐ │
  │ │ • /api/pharmacy      │         │   MIDDLEWARE & UTILS   │ │
  │ │ • /api/reviews       │         │ • JWT Auth & RBAC      │ │
  │ │ • /api/beds          │         │ • Multer File Storage  │ │
  │ └──────────┬───────────┘         │ • Audit Logger         │ │
  │            │                     │ • Zod/Joi Validators   │ │
  │            ▼                     └────────────────────────┘ │
  │ ┌──────────────────────┐                                    │
  │ │    SERVICES LAYER    │ ◄── Business logic & transactions  │
  │ └──────────┬───────────┘                                    │
  │            ▼                                                │
  │ ┌──────────────────────┐                                    │
  │ │   REPOSITORY LAYER   │ ◄── Pure SQL queries (mysql2)      │
  │ └──────────┬───────────┘                                    │
  └────────────┼────────────────────────────────────────────────┘
               │ Connection Pool (mysql2/promise)
               ▼
  ┌─────────────────────────────────────────────────────────────┐
  │                 DATABASE TIER (MySQL 8.0)                   │
  │ • Single Unified Database (`healthbridge_db`)               │
  │ • Direct Relationships (Users -> Doctors -> Appointments)   │
  │ • InnoDB Row-Level Locking (`FOR UPDATE`) on Slots          │
  └─────────────────────────────────────────────────────────────┘
```

---

## 2. Backend 3-Tier Layered Architecture

```
backend/
├── config/
│   ├── db.js                 # mysql2/promise connection pool
│   ├── env.js                # Environment configuration
│   └── socket.js             # Socket.IO configuration & rooms
│
├── middleware/
│   ├── authMiddleware.js     # JWT extraction & user authentication
│   ├── rbacMiddleware.js     # Role verification (PATIENT, DOCTOR, ADMIN)
│   ├── rateLimiter.js        # API rate limiting
│   └── errorHandler.js       # Centralized error handler
│
├── validators/               # Input validation schemas (Zod or Joi)
│   ├── authValidator.js
│   ├── appointmentValidator.js
│   └── prescriptionValidator.js
│
├── controllers/              # HTTP req/res handling only
│   ├── authController.js
│   ├── doctorController.js
│   ├── appointmentController.js
│   ├── prescriptionController.js
│   ├── documentController.js
│   └── bedController.js
│
├── services/                 # Business logic, transactions, workflows
│   ├── authService.js
│   ├── appointmentService.js
│   ├── prescriptionService.js
│   ├── documentService.js
│   └── bedService.js
│
├── repositories/             # Pure SQL execution (mysql2/promise)
│   ├── userRepository.js
│   ├── doctorRepository.js
│   ├── slotRepository.js
│   ├── appointmentRepository.js
│   ├── prescriptionRepository.js
│   ├── documentRepository.js
│   └── auditRepository.js
│
├── sockets/                  # Real-time event handlers
│   ├── opdQueueSocket.js
│   ├── bedTelemetrySocket.js
│   └── chatSocket.js
│
├── utils/
│   ├── tokenUtils.js         # JWT signing & verification
│   ├── cryptoUtils.js        # Password hashing (bcrypt) & OTP generation
│   └── apiResponse.js        # Standardized JSON response formatting
│
├── routes/
│   ├── apiRouter.js          # Master route aggregator
│   ├── authRoutes.js
│   ├── doctorRoutes.js
│   ├── appointmentRoutes.js
│   ├── prescriptionRoutes.js
│   └── bedRoutes.js
│
├── uploads/                  # Protected local file storage for medical docs
└── server.js                 # Server entry point
```

---

## 3. Production MySQL Database Structure

The single-platform database consists of **14 tables** defined in `database/schema.sql`:

1. `users`: Global authentication records (`id`, `phone_number`, `email`, `password_hash`, `role`, `status`).
2. `patient_profiles`: Patient demographics, blood group, allergies, and chronic condition flags.
3. `doctor_profiles`: Credentials, MCI registration, specialty, consultation fees, and verified rating average.
4. `doctor_schedules`: Weekly recurring availability templates by day of week.
5. `appointment_slots`: Discrete bookable slots governed by the state machine (`AVAILABLE`, `HELD`, `BOOKED`, `BLOCKED`, `CANCELLED`).
6. `appointments`: Booking records, consultation type (In-Person / Video), status (`BOOKED` $\rightarrow$ `CHECKED_IN` $\rightarrow$ `IN_CONSULTATION` $\rightarrow$ `COMPLETED`), and 6-digit `checkin_otp`.
7. `appointment_payments`: Direct settlement ledger tracking consultation fees with **0% platform commission**.
8. `prescriptions`: Digital Rx records with vitals (BP, Pulse, Weight), diagnosis, and follow-up advice.
9. `medicine_salts`: Chemical molecule master with Jan Aushadhi generic pricing.
10. `medicines_master`: Proprietary brand names linked to their chemical active salts.
11. `prescription_items`: Prescribed medicines mapping brand names to active salts and generic substitutes.
12. `medical_documents`: Metadata for uploaded lab reports and scans; physical files stored in `/uploads`.
13. `verified_reviews`: 100% visit-verified patient feedback with a 1:1 foreign key to completed appointments.
14. `hospital_beds`: Real-time emergency hospital telemetry for ICU, Ventilator, and Oxygen beds.
15. `audit_logs`: Immutable compliance audit trail tracking record views and updates.

---

## 4. Concurrency & Slot Locking Workflow

To eliminate race conditions without cloud caching tools, we use **MySQL InnoDB Transactions with Pessimistic Row Locking (`SELECT ... FOR UPDATE`)**:

```
Patient initiates booking
       │
       ▼
BEGIN TRANSACTION (in connection)
       │
       ▼
SELECT id, status, hold_expires_at 
FROM appointment_slots 
WHERE id = ? FOR UPDATE
       │
       ├──> If status != 'AVAILABLE' (or active HELD):
       │    ROLLBACK ➔ Return error: "Slot currently held or booked"
       │
       └──> If available:
            UPDATE appointment_slots SET status = 'BOOKED' WHERE id = ?
            INSERT INTO appointments (doctor_id, patient_id, slot_id, checkin_otp, ...)
            INSERT INTO appointment_payments (appointment_id, amount, platform_fee = 0.00, ...)
            COMMIT
```

---

## 5. Security & Privacy Blueprint

1. **BOLA / IDOR Protection:** Every repository query verifies ownership:
   ```sql
   SELECT * FROM prescriptions 
   WHERE id = ? AND (patient_id = ? OR doctor_id = ?);
   ```
2. **Secure Medical Document Access:** Files are saved on disk with random UUID filenames. The download route `/api/documents/:id/download` verifies user authentication and logs the access in `audit_logs` before streaming the file.
3. **100% Visit-Verified Review Integrity:** Reviews are rejected unless `appointments.status = 'COMPLETED'` and `appointments.otp_verified_at IS NOT NULL`.

---

## 6. Dependency-Based Development Roadmap

```
Phase 1: Database Setup & Connection Pool (config/db.js, schema.sql)
   ↓
Phase 2: Authentication & RBAC (JWT, bcrypt, Register/Login)
   ↓
Phase 3: Doctor Profiles & Patient Profiles
   ↓
Phase 4: Doctor Schedules & Slot Generator Engine
   ↓
Phase 5: Concurrency-Safe Appointments & Check-in OTP
   ↓
Phase 6: Direct Payments Ledger (0% Platform Fee)
   ↓
Phase 7: Digital Prescriptions & Jan Aushadhi Generic Salt Mapping
   ↓
Phase 8: Medical Documents & Health Vault Security
   ↓
Phase 9: 100% Visit-Verified Review Hub
   ↓
Phase 10: Real-Time Socket.IO (Live OPD Queue & Chat)
   ↓
Phase 11: Live Hospital ICU Bed Grid
   ↓
Phase 12: AI Health Navigator (Symptom Triage)
   ↓
Phase 13: End-to-End Testing & PM2 + NGINX Deployment
```
