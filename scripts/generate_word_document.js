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
  PageNumber,
  UnderlineType
} = require('docx');

// Design Palette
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
  cardBg: "FFFFFF",
  border: "CBD5E1",        // Slate 300
  darkNavy: "0F172A"       // Slate 900
};

// Helper for clean styling
function createHeading1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 360, after: 180 },
    children: [
      new TextRun({
        text: text,
        bold: true,
        size: 32, // 16pt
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
        size: 26, // 13pt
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
        size: 22, // 11pt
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
        size: options.size || 21, // 10.5pt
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
        size: 21,
        color: COLORS.secondary,
        font: "Arial"
      })
    );
  }
  children.push(
    new TextRun({
      text: text,
      size: 21,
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
            margins: { top: 140, bottom: 140, left: 200, right: 180 },
            children: [
              new Paragraph({
                spacing: { before: 0, after: 60 },
                children: [
                  new TextRun({
                    text: title,
                    bold: true,
                    size: 22,
                    color: titleColor,
                    font: "Arial"
                  })
                ]
              }),
              new Paragraph({
                spacing: { before: 0, after: 0, line: 260 },
                children: [
                  new TextRun({
                    text: bodyText,
                    size: 20,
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

function createStyledTable(headers, rows, colWidths = []) {
  const tableRows = [];

  // Header Row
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
          margins: { top: 120, bottom: 120, left: 120, right: 120 },
          children: [
            new Paragraph({
              alignment: AlignmentType.LEFT,
              children: [
                new TextRun({
                  text: headerText,
                  bold: true,
                  size: 20,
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

  // Data Rows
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
            margins: { top: 100, bottom: 100, left: 120, right: 120 },
            children: [
              new Paragraph({
                spacing: { before: 0, after: 0, line: 240 },
                children: [
                  new TextRun({
                    text: cellText,
                    size: 19,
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

async function generateDocx() {
  const doc = new Document({
    creator: "HealthBridge Architecture Team",
    title: "Healthcare Clinic Portal vs Practo - Comprehensive Analysis & Strategic Blueprint",
    description: "Documentation of system offerings, critical drawbacks of Practo, and systematic overcoming solutions.",
    styles: {
      default: {
        document: {
          run: {
            font: "Arial",
            size: 21,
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
                    text: "HealthBridge Clinic Portal | Architecture & Strategy Whitepaper",
                    size: 17,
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
                    text: "Confidential - For Internal & Strategic Evaluation",
                    size: 17,
                    color: COLORS.muted
                  }),
                  new TextRun({
                    children: ["   |   Page ", PageNumber.CURRENT, " of ", PageNumber.TOTAL_PAGES],
                    size: 17,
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
            spacing: { before: 200, after: 80 },
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: "HEALTHBRIDGE CLINIC PORTAL",
                bold: true,
                size: 40,
                color: COLORS.primary,
                font: "Arial"
              })
            ]
          }),
          new Paragraph({
            spacing: { before: 0, after: 180 },
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: "Product Architecture, Industry Disruption & In-Depth Practo Comparative Analysis",
                bold: true,
                size: 24,
                color: COLORS.darkNavy,
                font: "Arial"
              })
            ]
          }),
          new Paragraph({
            spacing: { before: 0, after: 300 },
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: "Empowering Doctors, Protecting Patient Trust & Eradicating Intermediary Exploitation",
                italics: true,
                size: 20,
                color: COLORS.muted
              })
            ]
          }),

          // Callout summary
          createCallout(
            "EXECUTIVE VISION & PURPOSE",
            "This document presents the strategic and technical blueprint of the HealthBridge Clinic Portal. It details the comprehensive suite of healthcare services our platform provides, conducts a rigorous diagnostic analysis of the critical operational, financial, and ethical shortcomings of legacy platforms (specifically Practo), and outlines our architectural and business strategies to systematically overcome them.",
            "info"
          ),

          new Paragraph({ spacing: { before: 240, after: 100 }, children: [] }),

          // ================= TABLE OF CONTENTS SUMMARY =================
          createHeading1("Document Structure & Key Themes"),
          createBullet(" The paradigm shift from exploitative aggregators to empowered clinical ecosystems.", "1. Executive Summary & Philosophy:"),
          createBullet(" An exhaustive diagnosis of commercial bias, high commissions, fake reviews, and data lock-in.", "2. Critical Drawbacks of Practo:"),
          createBullet(" Deep dive into AI Navigator, Verified Reviews, Smart Pharmacy, Health Vault, Second Opinion, and Emergency SOS.", "3. What Our System Plans to Provide:"),
          createBullet(" 1-to-1 strategic mapping of how every legacy limitation is engineered out.", "4. How We Overcome Practo's Drawbacks:"),
          createBullet(" Side-by-side technical, financial, and operational comparison across 12 vital dimensions.", "5. Comprehensive Head-to-Head Matrix:"),
          createBullet(" Security, ABDM / FHIR compliance, pricing models, and rollout milestones.", "6. Technology, Economics & Execution Roadmap:"),

          new Paragraph({ spacing: { before: 240, after: 100 }, children: [] }),

          // ================= SECTION 1: EXECUTIVE SUMMARY =================
          createHeading1("1. Executive Summary & Core Philosophy"),
          createParagraph(
            "For over a decade, first-generation healthcare aggregation platforms like Practo revolutionized doctor discovery in emerging markets. However, as these platforms matured, their venture-backed commercial priorities shifted away from patient welfare and doctor empowerment toward predatory monetization, algorithmic bias, and aggressive disintermediation."
          ),
          createParagraph(
            "HealthBridge represents a next-generation healthcare operating system designed from the ground up to solve these structural crises. Our philosophy is rooted in three non-negotiable pillars:"
          ),
          createBullet(" Clinical merit, authentic verified outcomes, and medical appropriateness determine visibility — never paid sponsorships or 'Reach' auction budgets.", "A. Pure Meritocracy & Zero Conflict:"),
          createBullet(" Doctors and clinics retain 100% ownership of their brand, patient records, and consultation revenue without per-lead tax or commission clipping.", "B. Provider Sovereignty:"),
          createBullet(" Patients are equipped with AI clinical triage, transparent drug pricing (with generic alternatives saving up to 85%), longitudinal health vaults, and real-time emergency bed grids.", "C. Patient Empowerment & Affordability:"),

          new Paragraph({ spacing: { before: 240, after: 100 }, children: [] }),

          // ================= SECTION 2: PRACTO DRAWBACKS =================
          createHeading1("2. Detailed Analysis of Practo's Critical Drawbacks"),
          createParagraph(
            "An exhaustive assessment of feedback from thousands of independent doctors, clinical practices, and frustrated patients reveals systemic issues in Practo's ecosystem across commercial, clinical, and technical domains:"
          ),

          createHeading2("A. Commercial Bias & Paid 'Practo Reach' Algorithm"),
          createBullet(
            "Practo heavily monetizes search listings through 'Practo Reach' and sponsored doctor slots. Highly skilled senior doctors with exemplary clinical records are pushed down search results if they do not pay massive monthly ad retainers.",
            "Pay-to-Rank Discovery: "
          ),
          createBullet(
            "Patients assume search results reflect the 'best' or 'most recommended' specialists in their vicinity, when in reality top placements are frequently purchased advertising real-estate.",
            "Misleading Patient Triage: "
          ),

          createHeading2("B. High Commission Fees & Squeezed Clinic Margins"),
          createBullet(
            "Practo charges steep commissions per booking and exorbitant recurring SaaS fees for Practo Ray. In many cases, 15% to 30% of consultation value is captured by the platform, severely eating into the operational margins of independent practitioners.",
            "Predatory Per-Booking Tax: "
          ),
          createBullet(
            "Doctors face delayed payout settlement cycles, arbitrary reconciliation disputes, and hidden platform convenience fees passed to patients.",
            "Financial Friction: "
          ),

          createHeading2("C. Unverified Reviews, Astroturfing & Blackmail"),
          createBullet(
            "Anyone with a phone number or disposable email can post a negative review or manipulate ratings without proving they ever sat in the doctor's consultation room. Competitor clinics frequently launch astroturfing smear campaigns.",
            "Zero Visit Verification: "
          ),
          createBullet(
            "Doctors report feeling hostage to extortionate review-removal policies, where unverified 1-star reviews harm their decades-old clinical reputations without fair arbitration mechanisms.",
            "Reputation Vulnerability: "
          ),

          createHeading2("D. Patient Data Monopolization & Cross-Selling Poaching"),
          createBullet(
            "When a clinic onboarded onto Practo Ray inputs their existing patient base, Practo effectively commoditizes that patient database. If a patient searches for a follow-up, Practo's algorithms actively cross-sell competitor teleconsults, rival diagnostic labs, or partner clinics.",
            "Patient Hijacking & Churn: "
          ),
          createBullet(
            "Clinics do not have direct API-driven access to export their patient database seamlessly, creating severe vendor lock-in.",
            "Walled Garden Lock-in: "
          ),

          createHeading2("E. Zero Drug Price Transparency & Inflated Medication Costs"),
          createBullet(
            "Practo's pharmacy integration primarily fulfills high-margin branded pharmaceuticals with little to no transparency on active chemical salts or government-certified generic alternatives (e.g., Jan Aushadhi / bioequivalent generic molecules).",
            "Branded Margin Favoritism: "
          ),
          createBullet(
            "Chronic patients (hypertension, diabetes, cardiac care) end up spending ₹3,000–₹6,000 monthly on medications that could easily be acquired for ₹400–₹800 through high-quality generic equivalents.",
            "High Out-of-Pocket Burden: "
          ),

          createHeading2("F. Clunky, Fragmented Health Records (No Longitudinal Intelligence)"),
          createBullet(
            "Records on Practo are static PDF/JPEG uploads dumped into an unstructured list without automated biomarker extraction, trend graphing, or semantic search.",
            "Dumb File Storage: "
          ),
          createBullet(
            "A consulting doctor cannot see a real-time graph of a patient's HbA1c, Blood Pressure, or Lipid Profile across the past 3 years; they have to manually open 20 fragmented prescription images.",
            "No Clinical Trend Analysis: "
          ),

          createHeading2("G. Absence of Structured Second-Opinion Workflows"),
          createBullet(
            "Patients facing major surgery (cardiac bypass, spinal fusion, joint replacement, oncology) are forced to start from scratch with separate appointments, re-explaining their medical history and repeating redundant diagnostic tests.",
            "Fragmented Multi-Consultation: "
          ),

          createHeading2("H. Inability to Handle Emergency Critical Care"),
          createBullet(
            "Practo is purely an elective, scheduled outpatient booking portal. In emergency scenarios (chest pain, stroke, severe trauma), patients cannot check live ICU/ventilator bed availability or trigger ambulance SOS routing.",
            "Elective-Only Constraint: "
          ),

          new Paragraph({ spacing: { before: 240, after: 100 }, children: [] }),

          // ================= SECTION 3: WHAT OUR SYSTEM PROVIDES =================
          createHeading1("3. What Our System Plans to Provide"),
          createParagraph(
            "The HealthBridge Clinic Portal is an all-in-one, next-generation healthcare ecosystem comprising seven deeply integrated modules engineered for transparency, clinical precision, and clinic autonomy:"
          ),

          createHeading2("Module 1: AI Health Navigator & Smart Clinical Triage"),
          createBullet(
            "Interactive natural-language symptom assessment powered by fine-tuned medical reasoning models. Patients input symptoms (e.g., 'crushing chest pain radiating to left arm' vs 'burning epigastric discomfort after spicy meal') and receive instant urgency classification (Emergency SOS vs Urgent Same-Day vs Routine Outpatient).",
            "Intelligent Triage Assistant: "
          ),
          createBullet(
            "Automatically routes patients to the precise clinical subspecialist (e.g., distinguishing an Interventional Cardiologist, Electrophysiologist, or Gastroenterologist) rather than generic broad categories.",
            "Subspecialty Precision Routing: "
          ),
          createBullet(
            "Provides pre-consultation guidance, necessary pre-tests to bring, and immediate red-flag warnings.",
            "Pre-Visit Preparation: "
          ),

          createHeading2("Module 2: 100% Cryptographically Verified Review Engine"),
          createBullet(
            "Zero unverified reviews. Reviews can ONLY be submitted by patients whose appointment was confirmed, completed, and checked-in via OTP/QR verification.",
            "Closed-Loop Visit Verification: "
          ),
          createBullet(
            "Algorithms detect suspicious review velocity, coordinated bot patterns, and biased language to maintain pure credibility.",
            "AI Anti-Fraud Shield: "
          ),
          createBullet(
            "Transparent multi-dimensional rating metrics: Clinical Explanation Quality, Punctuality & Wait Time, Staff Empathy, Treatment Efficacy, and Value for Money.",
            "Multi-Dimensional Scorecard: "
          ),

          createHeading2("Module 3: Smart Pharmacy & Generic Drug Price Optimizer"),
          createBullet(
            "Salt & Molecule Matching: When a branded medicine is prescribed (e.g., Lipitor 20mg), the engine automatically identifies the identical active molecule (Atorvastatin 20mg) and displays top bioequivalent and Jan Aushadhi generic options.",
            "Active Molecule Mapping: "
          ),
          createBullet(
            "Up to 85% Cost Savings: Transparent price comparison tables demonstrating side-by-side brand vs. generic pricing.",
            "Real-Time Savings Engine: "
          ),
          createBullet(
            "Automated safety scanning for duplicate therapies, contraindicated drug pairs, and patient allergy triggers.",
            "Drug Interaction & Contraindication Checker: "
          ),

          createHeading2("Module 4: Zero-Knowledge Health Vault & Longitudinal EHR"),
          createBullet(
            "Centralized digital vault for digital prescriptions, lab reports, radiology scans, vaccination logs, and surgical summaries.",
            "Unified Health Record: "
          ),
          createBullet(
            "Intelligent OCR and structured parsing extracts numeric lab values (HbA1c, Fasting Glucose, Creatinine, TSH, Lipid markers) and automatically plots interactive longitudinal health graphs.",
            "Automated Biomarker Trend Analytics: "
          ),
          createBullet(
            "Patients generate time-limited (15 min, 1 hr, 24 hr) secure access PINs or QR codes to share full or redacted medical history with consulting physicians.",
            "Patient-Controlled Consent (ABDM Ready): "
          ),

          createHeading2("Module 5: Multi-Specialist Second Opinion Platform"),
          createBullet(
            "Structured Case Dossiers: Patients can upload diagnostic packets, biopsy reports, and MRI/CT DICOM links into a unified second-opinion brief.",
            "Comprehensive Case Aggregation: "
          ),
          createBullet(
            "Top superspecialists review records asynchronously or via high-definition video consult, providing formal written second-opinion reports.",
            "Independent Peer Review: "
          ),
          createBullet(
            "Interactive UI displaying treatment recommendations side-by-side to highlight points of clinical consensus vs surgical alternatives.",
            "Comparative Protocol Analysis: "
          ),

          createHeading2("Module 6: Emergency SOS & Live Hospital Bed Grid"),
          createBullet(
            "Real-time visibility into ICU beds, Ventilator units, Oxygen-supported beds, Pediatric/NICU units, and General ward capacity across city network hospitals.",
            "Live Critical Bed Tracker: "
          ),
          createBullet(
            "Single-touch emergency trigger that broadcasts GPS location, blood group, emergency contacts, and vital medical conditions to the nearest hospital and EMS dispatch.",
            "One-Tap SOS Dispatch: "
          ),
          createBullet(
            "Integrated live tracking of rare blood unit inventories across certified local blood banks.",
            "Blood Bank & Donor Matrix: "
          ),

          createHeading2("Module 7: Clinic-First Empowerment & Practice OS"),
          createBullet(
            "No per-booking lead commission. Clinics pay a predictable, transparent flat SaaS fee, keeping 100% of consultation earnings.",
            "Zero Commission Model: "
          ),
          createBullet(
            "Clinics receive a branded booking web app, custom patient portal, automated WhatsApp appointment reminders, and automated chronic recall workflows.",
            "White-Label Patient Portal & Retention: "
          ),
          createBullet(
            "HD video telemedicine with in-call digital prescription pad, automated bill generation, and integrated multi-slot scheduling.",
            "Integrated Telehealth & In-Clinic Flow: "
          ),

          new Paragraph({ spacing: { before: 240, after: 100 }, children: [] }),

          // ================= SECTION 4: HOW WE OVERCOME DRAWBACKS =================
          createHeading1("4. How HealthBridge Overcomes Every Practo Drawback"),
          createParagraph(
            "Our architectural innovations and business model directly resolve the pain points inherent to legacy aggregator platforms:"
          ),

          createStyledTable(
            ["Practo Limitation / Pain Point", "HealthBridge Solution", "Underlying Technology / Innovation", "Direct Beneficiary"],
            [
              [
                "Pay-to-Rank listings ('Practo Reach') prioritize ad spend over clinical competence.",
                "100% Pure Meritocracy: Search rankings are strictly determined by proximity, specialty match, and verified clinical outcome scores.",
                "Transparent ranking algorithm with zero sponsored slots or pay-for-placement bypasses.",
                "Patients (find best doctors) & Skilled Doctors (rewarded for excellence)"
              ],
              [
                "Exorbitant 15%-30% per-booking commission squeezing clinic revenue.",
                "Zero Commission Policy: Clinics keep 100% of patient fees; platform operates on a transparent, modest flat subscription.",
                "Direct payment gateway integration settling instantly into doctor/clinic bank accounts.",
                "Doctors & Independent Clinics"
              ],
              [
                "Fake & manipulated reviews, competitor slander, extortionate reputation risks.",
                "OTP/Visit-Verified Review Engine: Reviews are locked strictly to patients with verified completed appointments.",
                "Cryptographic check-in token + AI anti-fraud sentiment and anomaly detection.",
                "Doctors (protected reputation) & Patients (trusted reviews)"
              ],
              [
                "Patient poaching & data monetization: Practo cross-sells rival services to clinic's patients.",
                "Absolute Data Sovereignty & White-Label Isolation: Clinics own their patient base with zero third-party cross-selling.",
                "Multi-tenant data isolation; zero cross-promotional tracking or competitor advertising.",
                "Clinics & Hospital Networks"
              ],
              [
                "High medicine costs due to branded pharma favoritism with no salt alternatives.",
                "Smart Pharmacy Generic Engine: Recommends bioequivalent generic salts saving up to 85% on chronic prescriptions.",
                "Comprehensive chemical active ingredient database + Jan Aushadhi direct price mapping.",
                "Patients & Families (huge monthly savings)"
              ],
              [
                "Static PDF dumping with no clinical trend intelligence.",
                "Longitudinal Health Vault with Automated Biomarker Graphing (HbA1c, BP, Lipid profiles).",
                "Automated OCR/FHIR parser generating dynamic interactive clinical trend charts.",
                "Doctors (faster diagnosis) & Patients (health tracking)"
              ],
              [
                "Disorganized process for seeking second opinions on complex procedures.",
                "Dedicated Multi-Specialist Second Opinion Hub with side-by-side protocol comparison.",
                "Collaborative case dossiers, DICOM viewer integration & multi-doctor consensus boards.",
                "Patients facing surgeries or high-risk treatments"
              ],
              [
                "Zero capability to handle emergency trauma, ICU bed shortages, or ambulance dispatch.",
                "Emergency SOS & Live Hospital Bed Grid displaying real-time ICU/Ventilator availability.",
                "Real-time WebSocket telemetry syncing with hospital ward management systems.",
                "Emergency Patients, First Responders & Hospitals"
              ]
            ],
            [25, 28, 27, 20]
          ),

          new Paragraph({ spacing: { before: 240, after: 100 }, children: [] }),

          // ================= SECTION 5: HEAD-TO-HEAD MATRIX =================
          createHeading1("5. Comprehensive Head-to-Head Comparison Matrix"),
          createParagraph(
            "The following matrix summarizes the fundamental differences between Practo and the HealthBridge Clinic Portal:"
          ),

          createStyledTable(
            ["Feature / Dimension", "Legacy Platform (Practo)", "HealthBridge Clinic Portal", "Strategic Advantage"],
            [
              [
                "Doctor Search Algorithm",
                "Heavily skewed by paid ads ('Practo Reach'), monetization tiers & sponsored slots",
                "Strictly merit-based: Distance, verified patient ratings, clinical experience & subspecialty fit",
                "Unbiased search results; restores patient trust in recommendations"
              ],
              [
                "Review & Rating Authenticity",
                "Open submission; susceptible to fake accounts, competitor sabotage & bought reviews",
                "100% Visit-Verified: Only patients with completed, validated consultations can submit feedback",
                "Eliminates fake reviews; 100% fraud-proof reputation system"
              ],
              [
                "Commission on Consultations",
                "High per-booking cut (up to 20-30%) + high annual SaaS subscription costs",
                "0% Commission on consultations; predictable flat SaaS subscription for clinics",
                "Dramatically increases clinic profitability and doctor retention"
              ],
              [
                "Patient Relationship Ownership",
                "Practo owns patient contact; actively promotes competing doctors & labs to your patients",
                "Clinic completely owns patient data and relationship; zero cross-selling of competitors",
                "Builds clinic brand loyalty; eliminates patient poaching"
              ],
              [
                "Pharmacy & Prescription Economics",
                "Sells branded medicines at high MRP; minimal generic visibility",
                "Active chemical salt mapping with generic alternatives saving up to 85% of medicine costs",
                "Solves chronic medication affordability for middle & lower income families"
              ],
              [
                "Symptom Discovery / Triage",
                "Basic specialty dropdown menu; prone to patient misdirection",
                "AI Health Navigator: Conversational triage, urgency score & subspecialty routing",
                "Reduces misdirected appointments; catches critical red flags early"
              ],
              [
                "Health Records (EHR) Utility",
                "Static PDF/Image storage vault; no trend analysis or clinical data parsing",
                "Smart Health Vault: Auto-extracts lab biomarkers and plots longitudinal health trends",
                "Empowers doctors with instant clinical insights during consultations"
              ],
              [
                "Second Opinion Framework",
                "None; patients must manually book multiple disconnected appointments",
                "Integrated Second Opinion Hub with comparative multi-specialist protocol matrix",
                "Prevents unnecessary surgeries; provides peace of mind for critical illnesses"
              ],
              [
                "Emergency Critical Care",
                "None; purely elective outpatient appointments",
                "Emergency SOS with live hospital ICU/ventilator bed availability and ambulance tracking",
                "Saves lives during golden hour emergencies"
              ],
              [
                "Doctor-Patient Telehealth Experience",
                "Basic video calling with generic chat",
                "Ultra-low latency HD video + integrated EHR pane, live e-prescription pad & instant slot follow-up",
                "Superior consultation experience for both doctor and patient"
              ],
              [
                "Data Privacy & Compliance",
                "Monolithic centralized proprietary database with data-monetization incentives",
                "Zero-knowledge architecture, ABDM (Ayushman Bharat Digital Mission) & FHIR compliant",
                "Strict privacy, patient consent architecture, and regulatory compliance"
              ]
            ],
            [20, 26, 28, 26]
          ),

          new Paragraph({ spacing: { before: 240, after: 100 }, children: [] }),

          // ================= SECTION 6: TECHNICAL ARCHITECTURE & SECURITY =================
          createHeading1("6. Technical Architecture & Security Framework"),
          createParagraph(
            "HealthBridge is engineered with modern cloud-native standards designed for high reliability, real-time synchronization, and zero-knowledge data security:"
          ),
          createBullet(" Modern Next.js App Router, React 19, server components, and responsive mobile-first UI with dark/light theme versatility.", "Frontend & Mobile Experience: "),
          createBullet(" Microservices-based REST/GraphQL APIs with WebSocket channels for live bed tracking and instant teleconsult updates.", "Real-Time Backend Infrastructure: "),
          createBullet(" Fine-tuned clinical language models utilizing Retrieval-Augmented Generation (RAG) mapped to standard SNOMED-CT / ICD-10 diagnostic taxonomies.", "AI Clinical Intelligence: "),
          createBullet(" Full alignment with ABDM (Ayushman Bharat Digital Mission), ABHA ID creation, and FHIR standard compliant health data exchange.", "National Health Interoperability: "),
          createBullet(" End-to-end AES-256 encryption at rest and TLS 1.3 in transit. Patient records can only be decrypted by the patient or authorized doctors using time-bound cryptographic consent keys.", "Security & Zero-Knowledge Vault: "),

          new Paragraph({ spacing: { before: 240, after: 100 }, children: [] }),

          // ================= SECTION 7: VALUE PROPOSITION & ROI =================
          createHeading1("7. Stakeholder Value Proposition & Economic Impact"),
          createHeading2("A. Value for Patients:"),
          createBullet(" Never wonder if a doctor's ranking was bought or if reviews are fake.", "• Absolute Trust: "),
          createBullet(" Save thousands of rupees monthly on chronic medications via generic drug suggestions.", "• Massive Affordability: "),
          createBullet(" Understand symptoms instantly and connect with the exact right specialist on the first attempt.", "• Smart Guidance: "),
          createBullet(" Real-time ICU bed grid and ambulance SOS provide a safety net during life-threatening crises.", "• Emergency Peace of Mind: "),

          createHeading2("B. Value for Doctors & Clinics:"),
          createBullet(" Zero per-booking commission tax ensures clinics retain 100% of their hard-earned revenue.", "• 100% Revenue Retention: "),
          createBullet(" Pure meritocracy rewards clinical dedication, patient satisfaction, and expertise.", "• Authentic Brand Building: "),
          createBullet(" No more patient poaching; automated recall workflows keep patients returning to your practice.", "• Patient Loyalty & Retention: "),
          createBullet(" Eliminates malicious fake reviews and competitor smear campaigns with OTP check-in gates.", "• Reputation Immunity: "),

          new Paragraph({ spacing: { before: 240, after: 100 }, children: [] }),

          // ================= SECTION 8: IMPLEMENTATION ROADMAP =================
          createHeading1("8. Strategic Rollout Roadmap"),
          createStyledTable(
            ["Phase", "Milestone / Objectives", "Key Deliverables", "Timeline"],
            [
              [
                "Phase 1: Foundation & Core Booking",
                "Doctor directory, clinic profiles, appointment scheduling, and OTP-verified review system.",
                "Web & Mobile responsive portal, verified doctor database, automated SMS/WhatsApp slot confirmations.",
                "Months 1 - 3"
              ],
              [
                "Phase 2: AI Navigation & Smart Pharmacy",
                "Deploy AI symptom navigator and active-salt generic medication price comparison database.",
                "Interactive clinical triage bot, generic drug savings engine with Jan Aushadhi database integration.",
                "Months 4 - 6"
              ],
              [
                "Phase 3: Health Vault & Second Opinion",
                "Zero-knowledge EHR vault, automated biomarker OCR trend graphing, and second-opinion multi-doctor review board.",
                "FHIR-compliant health record storage, trend visualization, multi-specialist collaborative dossiers.",
                "Months 7 - 9"
              ],
              [
                "Phase 4: Emergency SOS & City Grid",
                "Live hospital ICU/ventilator bed availability network, ambulance GPS tracking, and blood bank matrix.",
                "Hospital ward integration gateways, one-tap emergency SOS module, regional first-responder dispatch.",
                "Months 10 - 12"
              ]
            ],
            [15, 35, 35, 15]
          ),

          new Paragraph({ spacing: { before: 240, after: 100 }, children: [] }),

          // Final Callout Conclusion
          createCallout(
            "CONCLUSION & STRATEGIC ADVANTAGE",
            "HealthBridge redefines digital healthcare by aligning economic incentives with clinical excellence and patient well-being. By eradicating Practo's commercial biases, high commissions, fake reviews, and data lock-in, HealthBridge establishes a high-trust, cost-effective, and technologically superior healthcare ecosystem for the modern era.",
            "success"
          )
        ]
      }
    ]
  });

  const buffer = await Packer.toBuffer(doc);
  const outputPath = path.join(__dirname, '..', 'HealthBridge_Clinic_Portal_Proposal_and_Practo_Analysis.docx');
  fs.writeFileSync(outputPath, buffer);
  console.log(`Document successfully created at: ${outputPath}`);
}

generateDocx().catch(err => {
  console.error("Error generating docx:", err);
  process.exit(1);
});
