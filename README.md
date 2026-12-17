# HEXGUARD 🛡️
### Cybersecurity Awareness, Digital Safety & Legal Support Platform

<p align="center">
  <strong>Protecting people in the digital world through cybersecurity awareness, threat detection and accessible cybercrime support.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-black?logo=next.js" />
  <img src="https://img.shields.io/badge/TypeScript-Enabled-blue?logo=typescript" />
  <img src="https://img.shields.io/badge/Supabase-Database-green?logo=supabase" />
  <img src="https://img.shields.io/badge/Deployment-Vercel-black?logo=vercel" />
  <img src="https://img.shields.io/badge/Status-Active%20Development-brightgreen" />
</p>

---

## 🌐 Project Overview

**HEXGUARD** is a cybersecurity awareness and protection platform designed to help individuals identify potential online threats, improve their digital safety and understand how to respond to cybercrime incidents.

The project focuses on making cybersecurity more accessible to ordinary users, particularly in Pakistan, by combining practical security tools, cybercrime reporting support, legal information and threat intelligence in one platform.

HEXGUARD aims to bridge the gap between technical cybersecurity knowledge and everyday digital safety.

### 🔗 Project Links

- **Live Website:** https://hexguard-nu.vercel.app/
- **GitHub Repository:** https://github.com/2603479-debug/HEXGUARD

---

## 🎯 Project Objectives

- Improve public awareness of cybersecurity threats.
- Help users identify suspicious websites, messages and calls.
- Provide guidance for victims of cybercrime.
- Help users understand relevant Pakistani cyber laws.
- Provide access to cybersecurity threat intelligence.
- Support the organization and documentation of cybercrime complaints.
- Make digital safety tools accessible through a user-friendly interface.

---

## 🚀 Features & Modules

### 1. URL Security Checker

Helps users examine suspicious website URLs and identify potential security warning signs.

**Features:**
- URL structure analysis.
- Suspicious URL pattern detection.
- Identification of potentially dangerous URL characteristics.
- Preliminary risk assessment.

### 2. Message Detector

Analyzes suspicious text messages and identifies possible scam indicators.

**Features:**
- Suspicious keyword detection.
- Urgency and threat-language identification.
- Potential phishing message indicators.
- Preliminary scam risk assessment.

### 3. Scam Call Checker

Helps users evaluate suspicious phone calls and potential fraud attempts.

**Features:**
- User-submitted call information analysis.
- Suspicious caller behavior indicators.
- Scam warning guidance.
- Recommendations for safer responses.

### 4. Cyberbullying Support

Provides information and guidance for users experiencing online harassment.

**Features:**
- Cyberbullying awareness.
- Harassment and stalking guidance.
- Blackmail and impersonation support.
- Evidence preservation recommendations.
- Reporting guidance.

### 5. Cybercrime Reporting System

Allows registered users to prepare and manage cybercrime incident reports.

**Features:**
- Complaint submission.
- Incident descriptions.
- Complaint status tracking.
- User complaint history.
- Evidence management support.

**Important:** HEXGUARD helps prepare and manage reports. It does not directly submit complaints to government authorities.

### 6. Legal Assistant

Provides general cybersecurity and legal information to help users understand possible next steps after a cybercrime incident.

**Features:**
- Cybercrime-related legal information.
- Relevant legal provision references.
- Basic incident guidance.
- Reporting recommendations.

### 7. Cyber Law Library

Provides information about relevant Pakistani cyber laws and legal provisions.

**Features:**
- Pakistan cyber law references.
- Relevant PECA provisions.
- Cybercrime-related legal information.
- Educational resources.

### 8. Cyber Law Case Matcher

Uses rule-based matching to identify potentially relevant legal provisions based on an incident description.

**Features:**
- Incident category matching.
- Relevant legal section suggestions.
- Preliminary legal information.
- Guidance for further investigation.

### 9. Metadata Viewer

Helps users inspect available metadata in supported images and documents.

**Features:**
- Image metadata inspection.
- Document metadata inspection.
- Privacy-related metadata awareness.
- Local file processing.

### 10. Threat Intelligence

Provides access to information from the CISA Known Exploited Vulnerabilities (KEV) Catalog.

**Features:**
- Known exploited vulnerability information.
- Vulnerability search.
- Ransomware-related filtering.
- Vulnerability details.
- Security awareness and threat research.

**Data source:** Cybersecurity and Infrastructure Security Agency (CISA).

Official source: https://www.cisa.gov/known-exploited-vulnerabilities-catalog

### 11. Client Portal

A centralized portal for registered users.

**Features:**
- User authentication.
- Personalized welcome dashboard.
- Complaint statistics.
- Active case information.
- Appointment information.
- Notifications.
- Access to cybersecurity services.

---

## 🧰 Technology Stack

| Technology | Purpose |
|---|---|
| Next.js | Application framework |
| React | User interface |
| TypeScript | Application development |
| Tailwind CSS | Styling and responsive design |
| Supabase | Authentication and database |
| Lucide React | Interface icons |
| jsPDF | PDF document generation |
| Vercel | Application deployment |
| CISA KEV Catalog | Vulnerability intelligence source |

---

## 🎨 User Interface & Design

HEXGUARD uses a dark cybersecurity-inspired interface.

**Main color palette:**

| Color | Hex Code | Purpose |
|---|---|---|
| Near Black | `#040206` | Main background |
| Deep Purple | `#3B0F6A` | Panels and accents |
| Neon Cyan | `#64E9F5` | Highlights and interactive elements |

Design characteristics:

- Dark-themed interface.
- Glassmorphism-inspired panels.
- Responsive layouts.
- Modern navigation.
- Clear security warnings.
- User-friendly tool cards.

---

## 🏗️ Project Structure

```text
HEXGUARD/
│
├── app/
│   ├── about/
│   ├── admin/
│   ├── api/
│   │   └── threat-intelligence/
│   ├── case-matcher/
│   ├── consultations/
│   ├── cyber-laws/
│   ├── cyberbullying/
│   ├── dashboard/
│   ├── lawyer-dashboard/
│   ├── lawyers/
│   ├── legal-assistant/
│   ├── login/
│   ├── message-detector/
│   ├── metadata-viewer/
│   ├── my-cases/
│   ├── notifications/
│   ├── register/
│   ├── report/
│   ├── scam-call/
│   ├── submit-complaint/
│   ├── threat-intelligence/
│   ├── url-checker/
│   └── page.tsx
│
├── lib/
│   └── supabase.ts
│
├── public/
│   └── shield-logo.avif
│
├── .env.local
├── next.config.ts
├── package.json
├── tsconfig.json
└── README.md
```

*The structure above highlights the main application routes and files. Additional configuration and supporting files may exist.*

---

## ⚙️ Installation & Setup

Follow these instructions to run HEXGUARD locally.

### Prerequisites

Install the following:

- Node.js (LTS version recommended).
- npm.
- Git.
- A Supabase account.

### Step 1: Clone the Repository

```bash
git clone https://github.com/2603479-debug/HEXGUARD.git
```

### Step 2: Open the Project

```bash
cd HEXGUARD
```

### Step 3: Install Dependencies

```bash
npm install
```

### Step 4: Configure Environment Variables

Create a `.env.local` file in the root directory.

Add your own Supabase project credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=YOUR_SUPABASE_PROJECT_URL

NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Replace the placeholders with the credentials from your Supabase project.

**Security note:** Never upload `.env.local`, private API keys, database passwords or Supabase service-role keys to GitHub.

### Step 5: Start the Development Server

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

### Step 6: Create a Production Build

```bash
npm run build
```

---

## 🗄️ Database & Backend

HEXGUARD uses Supabase for authentication and application data.

The project includes database areas for:

- User profiles.
- Cybercrime reports.
- Lawyer information.
- Appointments.
- Notifications.
- URL scans.
- Message scans.
- Legal notes.
- Case evidence.

Row Level Security (RLS) policies should be configured to ensure users can access only the records they are authorized to view.

Database policies and storage permissions must be reviewed before production deployment.

---

## 🔐 Security & Privacy

HEXGUARD is designed with cybersecurity awareness and user privacy in mind.

Important security considerations:

- User authentication through Supabase.
- Database access controlled through RLS.
- Private evidence storage.
- Local processing for supported tools where implemented.
- No unnecessary disclosure of sensitive user information.
- Security warnings for suspicious content.
- Protection of environment variables and application secrets.

**Disclaimer:** Automated detection results are preliminary assessments, not guarantees. A suspicious indicator does not prove malicious activity, and a clean result does not guarantee that a website, message, file or account is safe.

---

## 🇵🇰 Pakistan Cybercrime Support

HEXGUARD provides educational guidance for users who need assistance understanding cybercrime reporting options in Pakistan.

Relevant reporting resources include:

- National Cyber Crime Investigation Agency (NCCIA): https://complaint.nccia.gov.pk/
- Pakistan Citizen Portal: https://citizenportal.gov.pk/
- Police Emergency: 15

Users should verify current official procedures and contact details before submitting complaints.

HEXGUARD is an independent awareness and support project, not a government agency.

---

## 🔮 Future Development Roadmap

The following features are proposed for future development and are not represented as currently implemented.

| Proposed Feature | Description |
|---|---|
| Screenshot Scam Detector | Analyze screenshots of suspicious messages and advertisements. |
| Fake Job Detector | Identify warning signs in online employment and earning offers. |
| Payment Scam Assistant | Help victims organize payment evidence and complaint information. |
| Account Recovery Assistant | Guide users through compromised account recovery. |
| QR Code Security Checker | Decode QR codes and inspect their destinations. |
| Fake Social Media Account Checker | Identify possible impersonation warning signs. |
| Android APK Inspector | Perform static analysis of Android application packages. |
| Digital Evidence Integrity | Generate file hashes and maintain evidence records. |
| Scam Network Intelligence | Identify recurring indicators across privacy-protected user reports. |
| Online Shopping Fraud Checker | Assess warning signs in unfamiliar online stores. |

### Long-Term Vision

Develop HEXGUARD into a comprehensive digital safety platform that combines cybersecurity awareness, practical threat detection, digital evidence management, threat intelligence and cybercrime support.

---

## 👥 Project Team

**Project:** HEXGUARD – Cybersecurity Awareness and Protection Platform

**Project Category:** Cybersecurity / Web Application Development

**Academic Context:** BS Cyber Security and Psychology

The project explores the relationship between cybersecurity, human behavior and digital safety.

---

## ⚠️ Disclaimer

HEXGUARD is developed for educational, awareness and preliminary security-assessment purposes.

- It is not a substitute for professional cybersecurity investigation.
- It does not guarantee detection of all scams or malicious activities.
- Its legal information is not professional legal advice.
- It does not independently verify every user-submitted report.
- It does not directly submit complaints to law-enforcement authorities.
- Users should verify important information through official sources.

---

## 📜 License

No open-source license has been specified yet.

Before permitting reuse, modification or redistribution, choose and add an appropriate license to the repository.

---

## ⭐ Support the Project

If you find HEXGUARD useful:

- Star the GitHub repository.
- Share the project with cybersecurity students.
- Report bugs and suggest improvements.
- Contribute to digital safety awareness.

**HEXGUARD — Making Digital Safety Accessible to Everyone.** 🛡️
