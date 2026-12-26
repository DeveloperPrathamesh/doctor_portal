const fs = require('fs');
const path = require('path');
const {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  HeadingLevel,
  AlignmentType,
  BorderStyle,
  WidthType,
  ShadingType,
  convertInchesToTwip,
  Header,
  Footer,
  PageNumber
} = require('docx');

// Professional Engineering Palette
const COLORS = {
  primary: "0E7490",       // Deep Teal / Cyan 700
  primaryLight: "E0F2FE",  // Sky Light
  secondary: "1E293B",     // Slate 800 (Dark text)
  accent: "0284C7",        // Sky 600
  danger: "BE123C",        // Rose 700
  dangerLight: "FFE4E6",   // Rose 100
  success: "047857",       // Emerald 700
  successLight: "D1FAE5",  // Emerald 100
  warning: "B45309",       // Amber 700
  warningLight: "FEF3C7",  // Amber 100
  muted: "64748B",         // Slate 500
  lightBg: "F8FAFC",       // Slate 50
  codeBg: "0F172A",        // Slate 900
  border: "CBD5E1",        // Slate 300
  darkNavy: "0F172A"       // Slate 900
};

function createHeading1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 360, after: 180 },
    children: [
      new TextRun({
        text: text,
        bold: true,
        size: 30, // 15pt
        color: COLORS.primary,
        font: "Arial"
      })
    ]
  });
}

function createHeading2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 260, after: 120 },
    children: [
      new TextRun({
        text: text,
        bold: true,
        size: 24, // 12pt
        color: COLORS.darkNavy,
        font: "Arial"
      })
    ]
  });
}

function createHeading3(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 180, after: 80 },
    children: [
      new TextRun({
        text: text,
        bold: true,
        size: 21, // 10.5pt
        color: COLORS.accent,
        font: "Arial"
      })
    ]
  });
}

function createParagraph(text, options = {}) {
  return new Paragraph({
    spacing: { before: options.before || 60, after: options.after || 120, line: 276 },
    alignment: options.alignment || AlignmentType.LEFT,
    children: [
      new TextRun({
        text: text,
        size: options.size || 20, // 10pt
        color: options.color || COLORS.secondary,
        font: "Arial",
        bold: options.bold || false,
        italics: options.italics || false
      })
    ]
  });
}

function createBullet(text, boldPrefix = "", options = {}) {
  const children = [];
  if (boldPrefix) {
    children.push(
      new TextRun({
        text: boldPrefix,
        bold: true,
        size: 20,
        color: COLORS.secondary,
        font: "Arial"
      })
    );
  }
  children.push(
    new TextRun({
      text: text,
      size: 20,
      color: COLORS.secondary,
      font: "Arial"
    })
  );

  return new Paragraph({
    bullet: { level: options.level || 0 },
    spacing: { before: 40, after: 60, line: 260 },
    children: children
  });
}

function createCallout(title, bodyText, type = "info") {
  let borderColor = COLORS.primary;
  let bgColor = COLORS.primaryLight;
  let titleColor = COLORS.primary;

  if (type === "danger") {
    borderColor = COLORS.danger;
    bgColor = COLORS.dangerLight;
    titleColor = COLORS.danger;
  } else if (type === "success") {
    borderColor = COLORS.success;
    bgColor = COLORS.successLight;
    titleColor = COLORS.success;
  } else if (type === "warning") {
    borderColor = COLORS.warning;
    bgColor = COLORS.warningLight;
    titleColor = COLORS.warning;
  }

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { fill: bgColor, type: ShadingType.CLEAR },
            borders: {
              top: { style: BorderStyle.NONE },
              bottom: { style: BorderStyle.NONE },
              right: { style: BorderStyle.NONE },
              left: { style: BorderStyle.SINGLE, size: 24, color: borderColor }
            },
            margins: { top: 140, bottom: 140, left: 180, right: 160 },
            children: [
              new Paragraph({
                spacing: { before: 0, after: 60 },
                children: [
                  new TextRun({
                    text: title,
                    bold: true,
                    size: 21,
                    color: titleColor,
                    font: "Arial"
                  })
                ]
              }),
              new Paragraph({
                spacing: { before: 0, after: 0, line: 250 },
                children: [
                  new TextRun({
                    text: bodyText,
                    size: 19,
                    color: COLORS.secondary,
                    font: "Arial"
                  })
                ]
              })
            ]
          })
        ]
      })
    ]
  });
}

function createCodeBlock(codeLines) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { fill: "1E293B", type: ShadingType.CLEAR },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 6, color: "334155" },
              bottom: { style: BorderStyle.SINGLE, size: 6, color: "334155" },
              left: { style: BorderStyle.SINGLE, size: 18, color: COLORS.accent },
              right: { style: BorderStyle.SINGLE, size: 6, color: "334155" }
            },
            margins: { top: 140, bottom: 140, left: 180, right: 180 },
            children: codeLines.map(line => new Paragraph({
              spacing: { before: 20, after: 20, line: 240 },
              children: [
                new TextRun({
                  text: line,
                  size: 18, // 9pt
                  color: "E2E8F0",
                  font: "Consolas"
                })
              ]
            }))
          })
        ]
      })
    ]
  });
}

function createStyledTable(headers, rows, colWidths = []) {
  const tableRows = [];

  tableRows.push(
    new TableRow({
      tableHeader: true,
      children: headers.map((headerText, index) => {
        return new TableCell({
          width: colWidths[index] ? { size: colWidths[index], type: WidthType.PERCENTAGE } : undefined,
          shading: { fill: COLORS.primary, type: ShadingType.CLEAR },
          borders: {
            top: { style: BorderStyle.SINGLE, size: 6, color: COLORS.primary },
            bottom: { style: BorderStyle.SINGLE, size: 12, color: COLORS.darkNavy },
            left: { style: BorderStyle.SINGLE, size: 4, color: COLORS.border },
            right: { style: BorderStyle.SINGLE, size: 4, color: COLORS.border }
          },
          margins: { top: 100, bottom: 100, left: 120, right: 120 },
          children: [
            new Paragraph({
              alignment: AlignmentType.LEFT,
              children: [
                new TextRun({
                  text: headerText,
                  bold: true,
                  size: 19,
                  color: "FFFFFF",
                  font: "Arial"
                })
              ]
            })
          ]
        });
      })
    })
  );

  rows.forEach((row, rowIndex) => {
    const isEven = rowIndex % 2 === 0;
    const bgFill = isEven ? "FFFFFF" : COLORS.lightBg;

    tableRows.push(
      new TableRow({
        children: row.map((cellText, cellIndex) => {
          return new TableCell({
            width: colWidths[cellIndex] ? { size: colWidths[cellIndex], type: WidthType.PERCENTAGE } : undefined,
            shading: { fill: bgFill, type: ShadingType.CLEAR },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 4, color: COLORS.border },
              bottom: { style: BorderStyle.SINGLE, size: 4, color: COLORS.border },
              left: { style: BorderStyle.SINGLE, size: 4, color: COLORS.border },
              right: { style: BorderStyle.SINGLE, size: 4, color: COLORS.border }
            },
            margins: { top: 90, bottom: 90, left: 120, right: 120 },
            children: [
              new Paragraph({
                spacing: { before: 0, after: 0, line: 240 },
                children: [
                  new TextRun({
                    text: cellText,
                    size: 18,
                    color: COLORS.secondary,
                    font: "Arial"
                  })
                ]
              })
            ]
          });
        })
      })
    );
  });

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: tableRows
  });
}

async function generateSystemDesignDocx() {
  const doc = new Document({
    creator: "HealthBridge Engineering Team",
    title: "HealthBridge Clinic Portal - System Design & Technical Architecture",
    description: "Production system design blueprint: Single-Platform Model with Next.js, Node.js, Express.js, MySQL 8.0, and Socket.IO.",
    styles: {
      default: {
        document: {
          run: {
            font: "Arial",
            size: 20,
            color: COLORS.secondary
          }
        }
      }
    },
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: convertInchesToTwip(0.8),
              bottom: convertInchesToTwip(0.8),
              left: convertInchesToTwip(0.8),
              right: convertInchesToTwip(0.8)
            }
          }
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                spacing: { after: 120 },
                children: [
                  new TextRun({
                    text: "HealthBridge Architecture Blueprint | Single-Platform Model",
                    size: 16,
                    color: COLORS.muted,
                    italics: true
                  })
                ]
              })
            ]
          })
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.SPACE_BETWEEN,
                children: [
                  new TextRun({
                    text: "Technical Architecture Document - Confidential",
                    size: 16,
                    color: COLORS.muted
                  }),
                  new TextRun({
                    children: ["   |   Page ", PageNumber.CURRENT, " of ", PageNumber.TOTAL_PAGES],
                    size: 16,
                    color: COLORS.muted
                  })
                ]
              })
            ]
          })
        },
        children: [
          // ================= TITLE BANNER =================
          new Paragraph({
            spacing: { before: 200, after: 60 },
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: "HEALTHBRIDGE CLINIC PORTAL",
                bold: true,
                size: 34,
                color: COLORS.primary,
                font: "Arial"
              })
            ]
          }),
          new Paragraph({
            spacing: { before: 0, after: 100 },
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: "SYSTEM DESIGN & TECHNICAL ARCHITECTURE SPECIFICATION",
                bold: true,
                size: 22,
                color: COLORS.darkNavy,
                font: "Arial"
              })
            ]
          }),
          new Paragraph({
            spacing: { before: 0, after: 240 },
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: "Single-Platform Model: Next.js 16 • Express.js / Node.js • MySQL 8.0 • Socket.IO",
                italics: true,
                size: 19,
                color: COLORS.muted
              })
            ]
          }),

          createCallout(
            "SINGLE-PLATFORM HEALTHCARE ARCHITECTURE",
            "This document establishes the production system design and engineering specifications for the HealthBridge Clinic Portal. The system operates as a unified healthcare platform connecting Patients directly with Verified Doctors and Clinics on one central platform. It utilizes a 3-tier backend (Controller -> Service -> Repository with mysql2/promise) and Next.js App Router for high-performance server-rendered discovery and client-rendered clinical workflows.",
            "info"
          ),

          new Paragraph({ spacing: { before: 200, after: 80 }, children: [] }),

          // ================= SECTION 1: TECH STACK =================
          createHeading1("1. Complete Technology Stack Selection"),
          createParagraph("Every technology in this stack has been chosen for maximum developer velocity, reliability, and ease of deployment:"),
          createStyledTable(
            ["Tier / Layer", "Technology Chosen", "Primary Responsibility", "Why It Fits"],
            [
              ["Frontend UI", "Next.js 16 (App Router)", "Patient & Doctor Web Portal, SEO, Responsive UI", "Server-Side Rendering, fast page loads, modern components"],
              ["Backend API", "Node.js + Express.js", "REST Endpoints, Business Logic, Auth & Validation", "Lightweight, massive npm ecosystem, rapid endpoint creation"],
              ["Database", "MySQL 8.0 (InnoDB)", "ACID Relational Storage, Strict Foreign Keys, Indexes", "Industry-standard, pessimistic row locking, simple backups"],
              ["DB Access Layer", "mysql2/promise (Raw SQL)", "Repository Layer with parameterized queries", "Exact query control, zero ORM overhead, crystal-clear transactions"],
              ["Real-Time Engine", "Socket.IO (WebSockets)", "Live OPD Queue Tokens, Live Bed Grid, In-Call Chat", "Bi-directional event broadcasting with automatic reconnection"],
              ["Authentication", "JWT + bcryptjs", "Stateless Token Auth, Role-Based Access Control", "Secure, lightweight, no external auth provider needed"],
              ["File Storage", "Multer (Local Disk /uploads)", "Prescription PDFs, Scans, Lab Reports", "Protected storage with random UUID keys and auth-gated streaming"]
            ],
            [20, 24, 28, 28]
          ),

          new Paragraph({ spacing: { before: 200, after: 80 }, children: [] }),

          // ================= SECTION 2: 3-TIER BACKEND ARCHITECTURE =================
          createHeading1("2. Backend 3-Tier Layered Architecture"),
          createParagraph("The backend follows a strict Controller -> Service -> Repository pattern to ensure modularity, maintainability, and clean separation of concerns:"),
          createBullet(" HTTP layer that parses requests, validates parameters, and sends standardized JSON responses.", "1. Controllers: "),
          createBullet(" Business rules, multi-step operations, transaction management, and Socket.IO event dispatching.", "2. Services: "),
          createBullet(" Pure SQL execution using mysql2/promise with connection pooling. Zero HTTP or business logic.", "3. Repositories: "),
          createBullet(" Authentication (JWT), Role-Based Access Control (RBAC), Rate Limiting, and Centralized Error Handling.", "4. Middleware & Validators: "),

          new Paragraph({ spacing: { before: 200, after: 80 }, children: [] }),

          // ================= SECTION 3: DATABASE SCHEMA =================
          createHeading1("3. Production MySQL Database Schema"),
          createParagraph("The single-platform database consists of 14 core tables with strict foreign keys, cascade rules, and indexes:"),

          createStyledTable(
            ["Table Name", "Primary Purpose", "Key Columns & Constraints"],
            [
              ["users", "Global identity & credentials", "id (PK), phone_number (UQ), email (UQ), password_hash, role (PATIENT/DOCTOR/ADMIN), status"],
              ["patient_profiles", "Patient medical demographics", "id (PK), user_id (FK), gender, dob, blood_group, emergency_phone, allergies, chronic_conditions"],
              ["doctor_profiles", "Doctor clinical credentials", "id (PK), user_id (FK), mci_registration_number (UQ), specialty, consultation_fee, rating_avg"],
              ["doctor_schedules", "Weekly recurring availability", "id (PK), doctor_id (FK), day_of_week, start_time, end_time, slot_duration_minutes"],
              ["appointment_slots", "Discrete slots with state machine", "id (PK), doctor_id (FK), slot_date, slot_time, status (AVAILABLE/HELD/BOOKED), hold_expires_at"],
              ["appointments", "Consultation records & OTP", "id (PK), doctor_id (FK), patient_id (FK), slot_id (FK), status, token_number, checkin_otp"],
              ["appointment_payments", "0% platform commission ledger", "id (PK), appointment_id (FK), patient_id (FK), doctor_id (FK), total_amount, platform_fee (=0.00)"],
              ["prescriptions", "Digital Rx & clinical notes", "id (PK), appointment_id (FK, UQ), doctor_id (FK), patient_id (FK), vitals, diagnosis, notes"],
              ["medicine_salts", "Active chemical molecules", "id (PK), salt_name (UQ), therapeutic_category, generic_avg_price, jan_aushadhi_available"],
              ["medicines_master", "Brand name catalog", "id (PK), salt_id (FK), brand_name, dosage_form, strength, mrp_price"],
              ["prescription_items", "Brand-to-generic mapping", "id (PK), prescription_id (FK), medicine_name, active_salt, generic_alternative, dosage_pattern"],
              ["medical_documents", "Lab reports & scans metadata", "id (PK), patient_id (FK), document_type, file_name, storage_key (UUID on disk)"],
              ["verified_reviews", "100% visit-verified feedback", "id (PK), appointment_id (FK, UQ), doctor_id (FK), patient_id (FK), rating_score, review_text"],
              ["hospital_beds", "Real-time ICU/Ventilator grid", "id (PK), hospital_name, city, latitude, longitude, icu_beds_available, ventilator_beds_available"],
              ["audit_logs", "Compliance audit trail", "id (PK), user_id (FK), action, resource_type, resource_id, ip_address, created_at"]
            ],
            [22, 28, 50]
          ),

          new Paragraph({ spacing: { before: 200, after: 80 }, children: [] }),

          // ================= SECTION 4: CONCURRENCY =================
          createHeading1("4. Transaction-Safe Appointment Concurrency Flow"),
          createParagraph("To eliminate race conditions and double-bookings without complex external tools, we use MySQL Transactions with Pessimistic Row Locking (`SELECT ... FOR UPDATE`):"),

          createCallout(
            "INNODB PESSIMISTIC LOCKING WORKFLOW",
            "1. Client initiates checkout: POST /api/appointments/book with { doctorId, slotId, patientId }.\n2. Express Service opens transaction: await connection.beginTransaction().\n3. Slot Repository executes: SELECT id, status FROM appointment_slots WHERE id = ? FOR UPDATE.\n   -> InnoDB exclusively locks the target slot row across all database connections.\n4. If slot is NOT 'AVAILABLE': Service triggers ROLLBACK and returns HTTP 400: 'Slot unavailable'.\n5. If available: Service updates status = 'BOOKED', inserts appointment with 6-digit OTP, records direct payment, and executes COMMIT.\n6. Guaranteed: Zero duplicate bookings even under peak morning appointment surges.",
            "success"
          ),

          new Paragraph({ spacing: { before: 200, after: 80 }, children: [] }),

          // ================= SECTION 5: REAL-TIME & WEBSOCKETS =================
          createHeading1("5. Real-Time Telemetry via Socket.IO"),
          createParagraph("Socket.IO is strictly reserved for high-value real-time features:"),
          createBullet(" Doctor advances queue with 1-click ('Next Patient'). Socket.IO pushes the new token to all patient screens and waiting room displays in < 20 ms.", "• Live OPD Queue Tokens: "),
          createBullet(" Hospital wards update ICU/ventilator bed availability, immediately broadcasting the new count to emergency dashboards and ambulances.", "• Live Hospital Bed Grid: "),
          createBullet(" Low-latency bi-directional messaging between doctor and patient during an active consultation session.", "• In-Consultation Chat: "),

          new Paragraph({ spacing: { before: 200, after: 80 }, children: [] }),

          // ================= SECTION 6: DEVELOPMENT ROADMAP =================
          createHeading1("6. Implementation Roadmap & Milestones"),
          createStyledTable(
            ["Phase", "Milestone / Objectives", "Key Deliverables"],
            [
              ["Phase 1", "Database Setup & Foundation", "MySQL schema migration, mysql2 connection pool, centralized error handling"],
              ["Phase 2", "Authentication & RBAC", "JWT registration/login, bcrypt password hashing, auth middleware"],
              ["Phase 3", "Doctor & Patient Profiles", "Doctor credentials verification, patient demographic profiles"],
              ["Phase 4", "Schedules & Slot Engine", "Doctor availability templates, slot state machine generator"],
              ["Phase 5", "Transaction-Safe Appointments", "SELECT FOR UPDATE booking, cancellation flows, 6-digit check-in OTP"],
              ["Phase 6", "Direct Payments Ledger", "0% platform commission direct settlement tracking"],
              ["Phase 7", "Digital Rx & Smart Pharmacy", "Jan Aushadhi active salt generic mapping, digital prescription builder"],
              ["Phase 8", "Medical Documents & Vault", "Multer file storage, auth-gated streaming downloads, audit logging"],
              ["Phase 9", "100% Visit-Verified Reviews", "Strict OTP-completed review gate, rating recalculations"],
              ["Phase 10", "Real-Time Socket.IO", "Live OPD token queue broadcasting, teleconsult chat"],
              ["Phase 11", "Live Emergency Bed Grid", "Hospital ICU/Ventilator bed telemetry and SOS alerts"],
              ["Phase 12", "AI Health Navigator", "Safety-gated clinical triage classifier (Emergency vs Urgent vs Routine)"],
              ["Phase 13", "Testing & VPS Deployment", "Concurrency load testing, PM2 process management, NGINX reverse proxy"]
            ],
            [15, 35, 50]
          )
        ]
      }
    ]
  });

  const buffer = await Packer.toBuffer(doc);
  const outputPath = path.join(__dirname, '..', 'HealthBridge_System_Design_and_Technical_Architecture.docx');
  const fallbackPath = path.join(__dirname, '..', 'HealthBridge_System_Design_and_Technical_Architecture_Updated.docx');
  
  try {
    fs.writeFileSync(outputPath, buffer);
    console.log(`Updated System Design Word Document successfully at: ${outputPath}`);
  } catch (err) {
    if (err.code === 'EBUSY') {
      fs.writeFileSync(fallbackPath, buffer);
      console.log(`Original file was open in Word. Saved updated version to: ${fallbackPath}`);
    } else {
      throw err;
    }
  }
}

generateSystemDesignDocx().catch(err => {
  console.error("Error generating system design docx:", err);
});
