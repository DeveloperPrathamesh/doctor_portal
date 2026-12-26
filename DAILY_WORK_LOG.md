# HealthBridge Clinic Portal — Daily Work Log

## 2026-12-26

### 1. Backend Startup & ESM Fix
- Fixed `backend/package.json` (`"type": "module"`) to match ES module syntax in `src/app.js` and `src/server.js`.

### 2. Auth Schema Inspection (Read-Only)
- Inspected `users`, `roles`, `user_roles`, `patient_profiles`, and `doctor_profiles` via `SHOW CREATE TABLE` in `healthbridge_db`.
- Confirmed required/optional fields, unique constraints, defaults, and CHECK constraints before implementing registration and auth flows.

### 3. Patient Registration API
- Implemented `POST /api/v1/auth/register/patient` following `routes → controller → service → repository` + Zod v4 validation.
- Created/updated:
  - `backend/src/validators/auth.validators.js`
  - `backend/src/repositories/auth.repository.js`
  - `backend/src/services/auth.service.js`
  - `backend/src/controllers/auth.controller.js`
  - `backend/src/routes/auth.routes.js`
  - `backend/src/app.js`
- Features: Indian/E.164 phone normalization, lowercase email (`""` → `NULL`), `bcrypt` (12 rounds) outside DB transaction, atomic transaction creating `users` + `user_roles` (`PATIENT`) + `patient_profiles`, duplicate `409` handling, no tokens/cookies on registration.
- Verified with 9 automated tests (success, duplicate phone/email, blank name, invalid phone, weak password, invalid DOB, invalid enums, transaction rollback); temp test records cleaned up.

### 4. Doctor Registration API
- Implemented `POST /api/v1/auth/register/doctor` reusing existing auth architecture.
- Creates `users` (`PENDING_VERIFICATION`), assigns `DOCTOR` role server-side, and creates `doctor_profiles` (`DRAFT`).
- Handles composite unique constraint `uq_doctor_registration` (`409 DOCTOR_REGISTRATION_ALREADY_EXISTS`) and `years_of_experience` range (`0–80`).
- Verified with 8 automated tests (including rollback and spoofed role/status rejection); temp test records cleaned up.

### 5. Session Management Table (`auth_sessions`)
- Created migration `database/migrations/005_create_auth_sessions.sql` with signed `INT` PK/FKs, SHA-256 `refresh_token_hash`, `token_family_id`, `replaced_by_session_id`, revocation metadata, and indexes.
- Table created in local `healthbridge_db`.

### 6. Login, Refresh, Logout & `/auth/me` APIs
- Created `backend/src/utils/tokens.js` (JWT access token `15m`, CSPRNG opaque refresh token `7d` stored as SHA-256 hash, `HttpOnly` + `SameSite=Lax` cookies).
- Created `backend/src/middleware/auth.middleware.js` (`requireAuth`: verifies JWT, checks live `account_status === 'ACTIVE'`, loads fresh roles & permissions from MySQL).
- Implemented:
  - `POST /api/v1/auth/login` (email or phone login, `bcrypt.compare`, blocks `PENDING_VERIFICATION` / `SUSPENDED` / `CLOSED`)
  - `POST /api/v1/auth/refresh` (atomic `FOR UPDATE` rotation, `replaced_by_session_id`, full token-family revocation on reuse detection)
  - `POST /api/v1/auth/logout` (soft-revokes session, clears cookies)
  - `GET /api/v1/auth/me`
- Verified with 8 login tests + 8 full lifecycle tests (including reuse detection); temp test records cleaned up.

### 7. Frontend Auth Integration (Next.js)
- Added `/api/v1/:path*` rewrite proxy in `next.config.mjs` for same-origin `HttpOnly` cookies.
- Created `app/lib/apiClient.js`, `app/context/AuthContext.js`, `app/auth.css`, `app/login/page.js`, and `app/register/page.js` (tabbed Patient/Doctor registration).
- Wrapped app in `<AuthProvider>` (`app/layout.js`) and updated `app/components/Navbar.js` with Login/Register/Logout.
- Verified with `npm run build`.

### 8. Phone OTP Verification & `phone_otp_logs`
- Created and applied `database/migrations/006_create_phone_otp_logs.sql` (including `is_used TINYINT(1) NOT NULL DEFAULT 0` and nullable `user_id` for pre-registration verification).
- Implemented `POST /api/v1/auth/otp/send` and `POST /api/v1/auth/otp/verify` (CSPRNG 6-digit OTP, 10-min expiry, max 5 attempts, single-use, invalidates prior OTPs).
- Integrated **inline OTP verification directly inside `/register`** with a `Send OTP` button, 60-second resend countdown timer, inline OTP entry, and verified badge (no DB table names exposed in UI/API messages).
- Auto-activates newly registered accounts when a verified OTP from the last 30 minutes exists and links `phone_otp_logs.user_id`.
- Verified with automated end-to-end OTP tests and `npm run build`.

### 9. Authentication Audit (Read-Only)
- Audited login/token management, refresh rotation, logout/sessions, `requireAuth` + `/me`, OTP security, and frontend auth integration.
- Identified next hardening items: rate limiting, single-flight refresh, RBAC middleware, and frontend route protection.

### 10. Server-Side Rate Limiting & OTP Resend Cooldown
- Installed `express-rate-limit` in `backend/`.
- Created `backend/src/middleware/rateLimit.middleware.js` (named `rateLimit` import, env-configurable limits, consistent `429` JSON errors):
  - `POST /api/v1/auth/login` — 5 / 15 min per IP
  - `POST /api/v1/auth/otp/send` — 3 / 15 min per IP + uniform **60-second per-phone cooldown** in MySQL
  - `POST /api/v1/auth/otp/verify` — 5 / 15 min per IP
- Configured explicit `TRUST_PROXY` handling in `backend/src/app.js` (defaults to `false`).
- Documented rate-limit env vars in `backend/.env.example`.
- Verified with 8 automated tests (cooldown, IP 429s, normal flows); temp test records cleaned up.

### 11. Automatic Single-Flight Token Refresh (Frontend)
- Updated `app/lib/apiClient.js` with shared `refreshPromise` lock to retry `401 ACCESS_TOKEN_EXPIRED` once (prevents concurrent refreshes from triggering reuse detection).
- Excluded auth/OTP endpoints and unrelated `401` errors (`INVALID_CREDENTIALS`) from auto-refresh.
- Wired `setAuthFailureHandler(() => setUser(null))` in `app/context/AuthContext.js`.
- Verified with 8 unit tests (including 3 simultaneous expired requests → exactly 1 refresh) and `npm run build`.

### 12. Reusable RBAC & Clinic-Scoped Middleware
- Created `backend/src/middleware/rbac.middleware.js`:
  - `requireRole(allowedRoles)` (global roles from DB-loaded `req.user.roles`)
  - `requirePermission(requiredPermission)` (global permissions from DB-loaded `req.user.permissions`)
  - `requireClinicAccess({ ownerRoles, staffRoles, getClinicId, getLocationId })` (clinic-scoped DB check against `clinic_owners` and `clinic_staff` — never treats clinic roles as global or grants ownership via `doctor_clinics`).
- Verified with 9 automated tests (401/403 checks, spoofed role headers/body/query blocked, clinic-scope checks, existing `/login` + `/me`); temp test records cleaned up.

### 13. Frontend Route Protection
- Created `app/components/ProtectedRoute.js` (waits for global `/auth/me` hydration, redirects unauthenticated users to `/login?next=...`, redirects wrong roles to `/unauthorized`).
- Created `app/unauthorized/page.js`.
- Protected route-segment layouts:
  - `app/doctor-dashboard/layout.js` (`DOCTOR`)
  - `app/appointments/layout.js` (`PATIENT`)
  - `app/health-vault/layout.js` (`PATIENT`)
  - `app/second-opinion/layout.js` (`PATIENT`)
- Updated `app/login/page.js` with open-redirect-safe `?next=` support.
- Verified with `npm run build`.

### 14. Patient Profile APIs & `/profile` UI
- Implemented `GET /api/v1/patients/me` and `PUT /api/v1/patients/me` (`requireAuth`, `requireRole("PATIENT")`):
  - `backend/src/validators/patients.validators.js`
  - `backend/src/repositories/patients.repository.js`
  - `backend/src/services/patients.service.js`
  - `backend/src/controllers/patients.controller.js`
  - `backend/src/routes/patients.routes.js`
- Verified with 10 automated tests (GET/PUT, spoofed IDs/roles ignored, 401/403/409/400); temp test records cleaned up.
- Created `app/profile/layout.js` and `app/profile/page.js` (real API data, read-only phone/status/verification, editable personal & emergency contact fields, loading/error/save states).
- Linked logged-in `PATIENT` user pill in `Navbar.js` to `/profile`.
- Verified with `npm run build`.

### 15. Patient Dashboard (`/dashboard`) & In-Person Cleanup
- Inspected existing patient-facing pages (read-only) and confirmed no dashboard existed yet.
- Created `app/dashboard/layout.js`, `app/dashboard/page.js`, and `app/dashboard.css`:
  - Real `GET /api/v1/patients/me` welcome banner, profile summary, 7-field profile completion indicator, 6 quick actions, and honest empty states for Appointments / Records / Notifications.
- Updated `app/components/Navbar.js` with `Dashboard` link (desktop & mobile for `PATIENT`).
- Updated `app/login/page.js` to redirect `PATIENT` logins to `/dashboard`.
- Removed video consultation UI/options from `app/appointments/page.js` and `app/doctor-dashboard/page.js` (HealthBridge is in-person only).
- Verified with `0` video references left in doctor dashboard and `npm run build`.

### 16. Doctor Self-Profile APIs
- Implemented `GET /api/v1/doctors/me` and `PUT /api/v1/doctors/me` (`requireAuth`, `requireRole("DOCTOR")`):
  - `backend/src/validators/doctors.validators.js`
  - `backend/src/repositories/doctors.repository.js`
  - `backend/src/services/doctors.service.js`
  - `backend/src/controllers/doctors.controller.js`
  - `backend/src/routes/doctors.routes.js`
- Enforces immutable registration number/council/state and verification status, hides private `storage_key`/`checksum_sha256`, validates active/unique specialties, preserves verification documents/history, uses transactions.
- Verified with 11 automated tests (including rollback, 401/403/400/409, immutable fields); temp test records cleaned up.

### 17. Dynamic Searchable Dropdowns on Doctor Registration
- Added public `GET /api/v1/doctors/registration-options` (returns distinct DB states & councils merged with standard Indian defaults).
- Created reusable `app/components/SearchableSelect.js` with live search, checkmark selection, and one-click `+ Add "<new value>"`.
- Wired into `Registration State` and `Registration Council` on `app/register/page.js` (Doctor tab).
- Verified endpoint (`24` states, `19` councils) and `npm run build`.

### 18. Role-Specific Navbar
- Updated `app/components/Navbar.js` to render role-specific links (`PUBLIC`, `PATIENT`, `DOCTOR`, `SUPER_ADMIN`) strictly from `AuthContext`, with active-link highlighting (`usePathname`).
- Kept unimplemented doctor links hidden until pages ship.
- Added `Admin Dashboard` (`/admin`) link + logo/user-pill link for `SUPER_ADMIN` (zero patient/doctor links).
- Verified with `npm run build`.

### 19. Super Admin Portal Shell (`/admin`)
- Created `app/admin/layout.js` (`ProtectedRoute` `['SUPER_ADMIN']`), `app/admin/page.js` (honest placeholder overview cards — no fake metrics), and `app/admin/admin.css` (responsive SaaS sidebar, mobile drawer, topbar, theme toggle, logout).
- Updated `app/login/page.js` to redirect `SUPER_ADMIN` logins to `/admin`.
- Hid public/patient/doctor `Navbar` on `/admin*` routes and fixed the `72px` top offset (`margin-top: calc(-1 * var(--navbar-height))`).
- Verified with `npm run build` (`19/19` routes).

---

### Pending / Next Up
- Build Admin backend APIs (`GET /api/v1/admin/overview`, doctor verification review, clinic claims & directory moderation).
- Build Doctor Profile UI (`/doctor-profile`) wired to `GET`/`PUT /api/v1/doctors/me`.
- Build Clinics, Schedules/Slots, Appointments, Prescriptions, Reviews, and Notifications modules.
- Production hardening before deploy: hash OTP codes in DB + SMS provider, enforce `COOKIE_SECURE=true`, configure Redis store for rate limiting, and add `POST /api/v1/auth/logout-all`.
