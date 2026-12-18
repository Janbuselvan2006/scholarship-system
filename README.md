# ScholarMatch — Scholarship Eligibility & Application Management System

A beginner-friendly hackathon project built with **React (Vite) + Tailwind CSS + React Router + Firebase (Auth, Firestore, Storage)** with no custom backend.

## Features
- **Two Roles**: `student` and `admin`
- **Student Profile**: Stores marks (%), annual family income, category, and course
- **Eligibility Engine**: Automatically checks marks, income, category, and course with clear pass/fail reasons
- **Recommendations**: Ranks eligible scholarships with a percentage Match Score
- **Document Upload**: Uploads PDF/JPG/PNG documents directly to Firebase Storage with progress bar
- **Status Tracking**: Students track `pending`, `approved`, or `rejected` applications with admin remarks
- **Admin CRUD & Review**: Create/edit/delete scholarships, seed sample data in 1 click, and approve/reject student applications

## Quick Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Create a Firebase project in the [Firebase Console](https://console.firebase.google.com/):
   - Enable **Authentication** -> Sign-in method -> **Email/Password**
   - Create **Firestore Database** and paste rules from `firestore.rules`
   - Enable **Storage** and paste rules from `storage.rules`
   - Register a **Web App** and copy its config keys
3. Copy `.env.example` to `.env` and fill in your Firebase keys:
   ```bash
   cp .env.example .env
   ```
4. Run the app:
   ```bash
   npm run dev
   ```
5. Demo tip: Register an **Admin** account first, click **+ Seed Sample Data** on Manage Scholarships, then register a **Student** account to test profile, recommendations, document upload, and admin approval!
