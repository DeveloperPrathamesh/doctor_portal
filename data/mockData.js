// ============================================
// HEALTHBRIDGE — Mock Data
// ============================================

export const doctors = [
  {
    id: 1,
    name: "Dr. Priya Sharma",
    specialty: "Cardiologist",
    subSpecialty: "Interventional Cardiology",
    image: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=300&h=300&fit=crop&crop=face",
    rating: 4.9,
    totalReviews: 847,
    verifiedReviews: 812,
    experience: 18,
    fee: 800,
    followUpFee: 400,
    clinic: "Heart Care Super Specialty",
    clinicAddress: "Koramangala, Bangalore",
    education: ["MBBS - AIIMS Delhi", "MD Cardiology - PGIMER", "DM Interventional Cardiology"],
    awards: ["Best Cardiologist 2024 - Times Health", "Research Excellence Award - ICC"],
    languages: ["English", "Hindi", "Kannada"],
    availableToday: true,
    nextAvailable: "Today, 4:30 PM",
    waitTime: 15,
    patientStories: 234,
    successRate: 97,
    videoConsult: true,
    tags: ["Heart Disease", "Angioplasty", "ECG", "Hypertension", "Cholesterol"],
    about: "Dr. Priya Sharma is one of India's leading interventional cardiologists with over 18 years of experience. She has performed 5000+ successful angioplasties and is known for her patient-centric approach.",
    slots: {
      morning: ["09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM", "11:00 AM"],
      afternoon: ["02:00 PM", "02:30 PM", "03:00 PM", "03:30 PM"],
      evening: ["05:00 PM", "05:30 PM", "06:00 PM", "06:30 PM", "07:00 PM"]
    }
  },
  {
    id: 2,
    name: "Dr. Arjun Mehta",
    specialty: "Orthopedic Surgeon",
    subSpecialty: "Sports Medicine & Joint Replacement",
    image: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=300&h=300&fit=crop&crop=face",
    rating: 4.8,
    totalReviews: 623,
    verifiedReviews: 601,
    experience: 15,
    fee: 700,
    followUpFee: 350,
    clinic: "OrthoCare Advanced Center",
    clinicAddress: "Indiranagar, Bangalore",
    education: ["MBBS - KMC Manipal", "MS Orthopedics - NIMHANS", "Fellowship - Royal College London"],
    awards: ["Excellence in Orthopedics 2023", "Best Joint Replacement Surgeon - Karnataka"],
    languages: ["English", "Hindi", "Marathi"],
    availableToday: true,
    nextAvailable: "Today, 5:00 PM",
    waitTime: 20,
    patientStories: 189,
    successRate: 96,
    videoConsult: true,
    tags: ["Joint Replacement", "Sports Injury", "Fracture", "Arthroscopy", "Spine"],
    about: "Dr. Arjun Mehta specializes in minimally invasive joint replacement surgeries and sports medicine. He has successfully treated 3000+ patients including professional athletes.",
    slots: {
      morning: ["10:00 AM", "10:30 AM", "11:00 AM"],
      afternoon: ["01:00 PM", "01:30 PM", "02:00 PM", "02:30 PM"],
      evening: ["05:30 PM", "06:00 PM", "06:30 PM"]
    }
  },
  {
    id: 3,
    name: "Dr. Sneha Reddy",
    specialty: "Dermatologist",
    subSpecialty: "Cosmetic Dermatology",
    image: "https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=300&h=300&fit=crop&crop=face",
    rating: 4.7,
    totalReviews: 1204,
    verifiedReviews: 1156,
    experience: 12,
    fee: 600,
    followUpFee: 300,
    clinic: "Glow Skin & Hair Clinic",
    clinicAddress: "HSR Layout, Bangalore",
    education: ["MBBS - Osmania Medical College", "MD Dermatology - JIPMER"],
    awards: ["Top Dermatologist 2024 - Practo", "Best Aesthetic Practice Award"],
    languages: ["English", "Hindi", "Telugu"],
    availableToday: false,
    nextAvailable: "Tomorrow, 10:00 AM",
    waitTime: 25,
    patientStories: 456,
    successRate: 95,
    videoConsult: true,
    tags: ["Acne", "Hair Loss", "Skin Allergy", "Laser Treatment", "Anti-aging"],
    about: "Dr. Sneha Reddy is a renowned dermatologist specializing in both medical and cosmetic dermatology. She is known for her expertise in laser treatments and hair restoration.",
    slots: {
      morning: ["09:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM"],
      afternoon: ["02:00 PM", "02:30 PM", "03:00 PM"],
      evening: ["04:30 PM", "05:00 PM", "05:30 PM"]
    }
  },
  {
    id: 4,
    name: "Dr. Rajesh Kumar",
    specialty: "Pediatrician",
    subSpecialty: "Neonatology",
    image: "https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=300&h=300&fit=crop&crop=face",
    rating: 4.9,
    totalReviews: 932,
    verifiedReviews: 910,
    experience: 22,
    fee: 500,
    followUpFee: 250,
    clinic: "Little Stars Children's Hospital",
    clinicAddress: "Whitefield, Bangalore",
    education: ["MBBS - Madras Medical College", "MD Pediatrics - CMC Vellore", "Fellowship Neonatology - SGPGI"],
    awards: ["Best Pediatrician Karnataka 2024", "Lifetime Achievement - IAP"],
    languages: ["English", "Hindi", "Tamil"],
    availableToday: true,
    nextAvailable: "Today, 3:00 PM",
    waitTime: 10,
    patientStories: 567,
    successRate: 98,
    videoConsult: true,
    tags: ["Child Health", "Vaccination", "Newborn Care", "Growth Issues", "Allergies"],
    about: "Dr. Rajesh Kumar is a highly experienced pediatrician and neonatologist with 22 years of practice. He is deeply committed to child healthcare and has a gentle approach with young patients.",
    slots: {
      morning: ["09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM"],
      afternoon: ["01:30 PM", "02:00 PM", "02:30 PM", "03:00 PM", "03:30 PM"],
      evening: ["05:00 PM", "05:30 PM", "06:00 PM"]
    }
  },
  {
    id: 5,
    name: "Dr. Ananya Iyer",
    specialty: "Gynecologist",
    subSpecialty: "High-Risk Pregnancy",
    image: "https://images.unsplash.com/photo-1651008376811-b90baee60c1f?w=300&h=300&fit=crop&crop=face",
    rating: 4.8,
    totalReviews: 756,
    verifiedReviews: 734,
    experience: 16,
    fee: 900,
    followUpFee: 450,
    clinic: "Women's Wellness Center",
    clinicAddress: "Jayanagar, Bangalore",
    education: ["MBBS - St. Johns Medical College", "MS OBG - KMC Manipal", "Fellowship Reproductive Medicine"],
    awards: ["Best Gynecologist 2023 - FOGSI", "Excellence in Maternal Care"],
    languages: ["English", "Hindi", "Kannada", "Tamil"],
    availableToday: true,
    nextAvailable: "Today, 6:00 PM",
    waitTime: 30,
    patientStories: 312,
    successRate: 97,
    videoConsult: true,
    tags: ["Pregnancy", "PCOS", "Infertility", "Laparoscopy", "Menstrual Disorders"],
    about: "Dr. Ananya Iyer is a leading gynecologist specializing in high-risk pregnancies and reproductive medicine. She has delivered 4000+ babies and is known for her compassionate care.",
    slots: {
      morning: ["10:00 AM", "10:30 AM", "11:00 AM"],
      afternoon: ["02:00 PM", "02:30 PM", "03:00 PM", "03:30 PM"],
      evening: ["05:30 PM", "06:00 PM", "06:30 PM", "07:00 PM"]
    }
  },
  {
    id: 6,
    name: "Dr. Vikram Singh",
    specialty: "Neurologist",
    subSpecialty: "Epilepsy & Movement Disorders",
    image: "https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=300&h=300&fit=crop&crop=face",
    rating: 4.7,
    totalReviews: 489,
    verifiedReviews: 472,
    experience: 20,
    fee: 1000,
    followUpFee: 500,
    clinic: "Neuro Life Sciences Hospital",
    clinicAddress: "MG Road, Bangalore",
    education: ["MBBS - AIIMS Delhi", "MD Neurology - NIMHANS", "DM Neurology - SCTIMST"],
    awards: ["Best Neurologist India 2023", "Research Award - IAN"],
    languages: ["English", "Hindi", "Punjabi"],
    availableToday: false,
    nextAvailable: "Tomorrow, 11:00 AM",
    waitTime: 35,
    patientStories: 178,
    successRate: 94,
    videoConsult: true,
    tags: ["Epilepsy", "Migraine", "Stroke", "Parkinson's", "Neuropathy"],
    about: "Dr. Vikram Singh is a distinguished neurologist with expertise in epilepsy management and movement disorders. He has published 40+ research papers in international journals.",
    slots: {
      morning: ["09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM", "11:00 AM"],
      afternoon: ["01:00 PM", "01:30 PM", "02:00 PM"],
      evening: ["04:00 PM", "04:30 PM", "05:00 PM"]
    }
  }
];

export const specialties = [
  { name: "Cardiologist", icon: "Heart", count: 245, color: "#EF4444" },
  { name: "Orthopedic", icon: "Bone", count: 189, color: "#3B82F6" },
  { name: "Dermatologist", icon: "Sparkles", count: 312, color: "#F59E0B" },
  { name: "Pediatrician", icon: "Baby", count: 198, color: "#10B981" },
  { name: "Gynecologist", icon: "HeartPulse", count: 267, color: "#EC4899" },
  { name: "Neurologist", icon: "Brain", count: 156, color: "#8B5CF6" },
  { name: "Dentist", icon: "Smile", count: 423, color: "#06B6D4" },
  { name: "ENT Specialist", icon: "Ear", count: 134, color: "#F97316" },
  { name: "Ophthalmologist", icon: "Eye", count: 167, color: "#6366F1" },
  { name: "Psychiatrist", icon: "Brain", count: 98, color: "#14B8A6" },
  { name: "Urologist", icon: "Stethoscope", count: 87, color: "#D946EF" },
  { name: "Gastroenterologist", icon: "Activity", count: 145, color: "#84CC16" }
];

export const reviews = [
  {
    id: 1,
    doctorId: 1,
    patientName: "Rahul M.",
    rating: 5,
    date: "2 days ago",
    verified: true,
    visitType: "In-Person",
    condition: "Heart Palpitations",
    review: "Dr. Priya Sharma is extremely thorough. She spent 30 minutes explaining my condition, ran all necessary tests, and gave me a clear treatment plan. My palpitations have completely stopped after following her advice.",
    waitTime: "10 min",
    wouldRecommend: true,
    helpful: 23,
    doctorBehavior: 5,
    treatmentOutcome: 5
  },
  {
    id: 2,
    doctorId: 1,
    patientName: "Kavitha S.",
    rating: 5,
    date: "1 week ago",
    verified: true,
    visitType: "Video Consult",
    condition: "Hypertension",
    review: "Had a video consultation for my blood pressure issues. Dr. Sharma was very patient, reviewed all my previous reports, and adjusted my medication. Follow-up was scheduled automatically which I loved!",
    waitTime: "5 min",
    wouldRecommend: true,
    helpful: 18,
    doctorBehavior: 5,
    treatmentOutcome: 5
  },
  {
    id: 3,
    doctorId: 2,
    patientName: "Amit K.",
    rating: 4,
    date: "3 days ago",
    verified: true,
    visitType: "In-Person",
    condition: "Knee Pain",
    review: "Dr. Mehta is knowledgeable and skilled. He recommended physiotherapy before surgery which helped a lot. The only issue was the 30-minute wait time.",
    waitTime: "30 min",
    wouldRecommend: true,
    helpful: 12,
    doctorBehavior: 5,
    treatmentOutcome: 4
  },
  {
    id: 4,
    doctorId: 3,
    patientName: "Deepa R.",
    rating: 5,
    date: "5 days ago",
    verified: true,
    visitType: "In-Person",
    condition: "Acne Treatment",
    review: "Finally found a dermatologist who actually listens! Dr. Sneha understood my skin concerns, didn't push expensive procedures, and prescribed an effective routine. My skin has improved dramatically in 2 months.",
    waitTime: "20 min",
    wouldRecommend: true,
    helpful: 34,
    doctorBehavior: 5,
    treatmentOutcome: 5
  },
  {
    id: 5,
    doctorId: 4,
    patientName: "Neha T.",
    rating: 5,
    date: "1 day ago",
    verified: true,
    visitType: "In-Person",
    condition: "Child Vaccination",
    review: "Dr. Rajesh is wonderful with kids! My toddler was scared initially but he made her comfortable within minutes. He explained the vaccination schedule clearly and addressed all our concerns patiently.",
    waitTime: "5 min",
    wouldRecommend: true,
    helpful: 29,
    doctorBehavior: 5,
    treatmentOutcome: 5
  }
];

export const medicines = [
  {
    id: 1,
    name: "Atorvastatin 10mg",
    brand: "Lipitor",
    brandPrice: 285,
    generic: "Atorva 10",
    genericPrice: 78,
    savings: 73,
    category: "Cholesterol",
    manufacturer: "Pfizer / Zydus",
    prescription: true,
    inStock: true,
    deliveryTime: "Delivery by tomorrow",
    alternatives: [
      { name: "Atorva 10", price: 78, manufacturer: "Zydus" },
      { name: "Atocor 10", price: 85, manufacturer: "Cipla" },
      { name: "Tonact 10", price: 92, manufacturer: "Lupin" }
    ],
    interactions: ["Do not take with grapefruit juice", "Avoid with certain antibiotics"]
  },
  {
    id: 2,
    name: "Metformin 500mg",
    brand: "Glycomet",
    brandPrice: 120,
    generic: "Metsmall 500",
    genericPrice: 32,
    savings: 73,
    category: "Diabetes",
    manufacturer: "USV / Micro Labs",
    prescription: true,
    inStock: true,
    deliveryTime: "Delivery by tomorrow",
    alternatives: [
      { name: "Metsmall 500", price: 32, manufacturer: "Micro Labs" },
      { name: "Gluconorm 500", price: 38, manufacturer: "Lupin" },
      { name: "Obimet 500", price: 42, manufacturer: "Abbott" }
    ],
    interactions: ["Take with food", "Avoid excessive alcohol"]
  },
  {
    id: 3,
    name: "Amlodipine 5mg",
    brand: "Amlogard",
    brandPrice: 195,
    generic: "Amlopin 5",
    genericPrice: 28,
    savings: 86,
    category: "Blood Pressure",
    manufacturer: "Pfizer / USV",
    prescription: true,
    inStock: true,
    deliveryTime: "Delivery by today",
    alternatives: [
      { name: "Amlopin 5", price: 28, manufacturer: "USV" },
      { name: "Amlokind 5", price: 35, manufacturer: "Mankind" },
      { name: "Stamlo 5", price: 52, manufacturer: "Dr. Reddy's" }
    ],
    interactions: ["May cause dizziness", "Avoid grapefruit"]
  },
  {
    id: 4,
    name: "Pantoprazole 40mg",
    brand: "Pantocid",
    brandPrice: 165,
    generic: "Pan 40",
    genericPrice: 35,
    savings: 79,
    category: "Acidity",
    manufacturer: "Sun Pharma / Alkem",
    prescription: false,
    inStock: true,
    deliveryTime: "Delivery by tomorrow",
    alternatives: [
      { name: "Pan 40", price: 35, manufacturer: "Alkem" },
      { name: "Pantocar 40", price: 42, manufacturer: "Unichem" },
      { name: "Pantop 40", price: 48, manufacturer: "Aristo" }
    ],
    interactions: ["Take 30 min before meals", "Long-term use may affect calcium absorption"]
  },
  {
    id: 5,
    name: "Cetirizine 10mg",
    brand: "Zyrtec",
    brandPrice: 95,
    generic: "Alerid 10",
    genericPrice: 18,
    savings: 81,
    category: "Allergy",
    manufacturer: "Johnson & Johnson / Cipla",
    prescription: false,
    inStock: true,
    deliveryTime: "Delivery by today",
    alternatives: [
      { name: "Alerid 10", price: 18, manufacturer: "Cipla" },
      { name: "CTZ 10", price: 22, manufacturer: "Zydus" },
      { name: "Okacet 10", price: 25, manufacturer: "Lupin" }
    ],
    interactions: ["May cause drowsiness", "Avoid with alcohol"]
  },
  {
    id: 6,
    name: "Azithromycin 500mg",
    brand: "Zithromax",
    brandPrice: 320,
    generic: "Azee 500",
    genericPrice: 68,
    savings: 79,
    category: "Antibiotic",
    manufacturer: "Pfizer / Cipla",
    prescription: true,
    inStock: true,
    deliveryTime: "Delivery by tomorrow",
    alternatives: [
      { name: "Azee 500", price: 68, manufacturer: "Cipla" },
      { name: "Azithral 500", price: 72, manufacturer: "Alembic" },
      { name: "ATM 500", price: 80, manufacturer: "Mankind" }
    ],
    interactions: ["Complete full course", "Do not take with antacids"]
  }
];

export const symptoms = [
  { name: "Headache", urgency: "low", suggestedSpecialty: "Neurologist" },
  { name: "Chest Pain", urgency: "high", suggestedSpecialty: "Cardiologist" },
  { name: "Fever", urgency: "medium", suggestedSpecialty: "General Physician" },
  { name: "Back Pain", urgency: "low", suggestedSpecialty: "Orthopedic" },
  { name: "Skin Rash", urgency: "low", suggestedSpecialty: "Dermatologist" },
  { name: "Breathing Difficulty", urgency: "high", suggestedSpecialty: "Pulmonologist" },
  { name: "Stomach Pain", urgency: "medium", suggestedSpecialty: "Gastroenterologist" },
  { name: "Joint Pain", urgency: "low", suggestedSpecialty: "Orthopedic" },
  { name: "Eye Pain", urgency: "medium", suggestedSpecialty: "Ophthalmologist" },
  { name: "Anxiety", urgency: "medium", suggestedSpecialty: "Psychiatrist" },
  { name: "Toothache", urgency: "low", suggestedSpecialty: "Dentist" },
  { name: "Hair Loss", urgency: "low", suggestedSpecialty: "Dermatologist" }
];

export const healthRecords = [
  {
    id: 1,
    type: "Prescription",
    doctor: "Dr. Priya Sharma",
    date: "Sep 10, 2026",
    hospital: "Heart Care Super Specialty",
    description: "Prescribed Atorvastatin 10mg and Amlodipine 5mg for hypertension management",
    icon: "FileText"
  },
  {
    id: 2,
    type: "Lab Report",
    doctor: "Dr. Priya Sharma",
    date: "Sep 8, 2026",
    hospital: "SRL Diagnostics",
    description: "Complete Blood Count (CBC), Lipid Profile, Blood Sugar (Fasting & PP)",
    icon: "TestTubes"
  },
  {
    id: 3,
    type: "Consultation",
    doctor: "Dr. Arjun Mehta",
    date: "Aug 25, 2026",
    hospital: "OrthoCare Advanced Center",
    description: "Follow-up for knee pain. Advised physiotherapy 3x/week for 4 weeks.",
    icon: "Stethoscope"
  },
  {
    id: 4,
    type: "Vaccination",
    doctor: "Dr. Rajesh Kumar",
    date: "Aug 15, 2026",
    hospital: "Little Stars Children's Hospital",
    description: "Annual flu vaccination administered. Next due: August 2027.",
    icon: "Syringe"
  },
  {
    id: 5,
    type: "Surgery Report",
    doctor: "Dr. Arjun Mehta",
    date: "Jul 5, 2026",
    hospital: "OrthoCare Advanced Center",
    description: "Arthroscopic knee surgery (Left knee). Surgery successful. Recovery plan attached.",
    icon: "Scissors"
  }
];

export const emergencyContacts = [
  { name: "Ambulance", number: "108", icon: "Siren", color: "#EF4444" },
  { name: "Police", number: "100", icon: "Shield", color: "#3B82F6" },
  { name: "Fire", number: "101", icon: "Flame", color: "#F97316" },
  { name: "Women Helpline", number: "181", icon: "Phone", color: "#EC4899" }
];

export const nearbyHospitals = [
  {
    id: 1,
    name: "Apollo Hospital",
    distance: "2.3 km",
    time: "8 min",
    beds: { total: 500, available: 23 },
    emergency: true,
    rating: 4.5,
    address: "Bannerghatta Road, Bangalore",
    phone: "+91-80-2630-4050"
  },
  {
    id: 2,
    name: "Manipal Hospital",
    distance: "3.1 km",
    time: "12 min",
    beds: { total: 600, available: 45 },
    emergency: true,
    rating: 4.6,
    address: "Old Airport Road, Bangalore",
    phone: "+91-80-2502-4444"
  },
  {
    id: 3,
    name: "Narayana Health",
    distance: "5.7 km",
    time: "18 min",
    beds: { total: 800, available: 67 },
    emergency: true,
    rating: 4.7,
    address: "Hosur Road, Bangalore",
    phone: "+91-80-7122-2222"
  }
];

export const platformStats = [
  { label: "Verified Doctors", value: "25,000+", icon: "UserCheck" },
  { label: "Happy Patients", value: "2M+", icon: "Heart" },
  { label: "Cities Covered", value: "150+", icon: "MapPin" },
  { label: "Medicines", value: "50,000+", icon: "Pill" }
];

export const testimonials = [
  {
    name: "Arun P.",
    location: "Mumbai",
    text: "HealthBridge's verified reviews saved me from going to a doctor with fake ratings. Found an amazing cardiologist who genuinely cared about my treatment.",
    rating: 5,
    avatar: "A"
  },
  {
    name: "Meera K.",
    location: "Delhi",
    text: "The AI symptom checker correctly identified that I needed an ENT specialist, not a general physician. Saved me a wasted visit and ₹500!",
    rating: 5,
    avatar: "M"
  },
  {
    name: "Suresh R.",
    location: "Bangalore",
    text: "Smart Pharmacy showed me a generic alternative that saved 80% on my monthly medicines. Same quality, fraction of the cost. Life-changing!",
    rating: 5,
    avatar: "S"
  }
];
