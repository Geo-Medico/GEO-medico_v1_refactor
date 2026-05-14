# GeoMedico Mobile App — Development & Publishing Guide

**Project:** GeoMedico Healthcare Platform  
**Date:** May 14, 2026  
**Technology:** React Native + Expo (iOS & Android)

---

## Table of Contents

1. [Repository Strategy](#1-repository-strategy)
2. [Technology Stack](#2-technology-stack)
3. [Prerequisites & Installation](#3-prerequisites--installation)
4. [Project Setup](#4-project-setup)
5. [Project Structure](#5-project-structure)
6. [API Configuration](#6-api-configuration)
7. [Authentication & Token Storage](#7-authentication--token-storage)
8. [Screens to Build](#8-screens-to-build)
9. [App Identity & Configuration](#9-app-identity--configuration)
10. [Icons & Splash Screen](#10-icons--splash-screen)
11. [Building for Production](#11-building-for-production)
12. [Developer Account Setup](#12-developer-account-setup)
13. [Submitting to Google Play Store](#13-submitting-to-google-play-store)
14. [Submitting to Apple App Store](#14-submitting-to-apple-app-store)
15. [Environment Configuration](#15-environment-configuration)
16. [Testing on Real Devices](#16-testing-on-real-devices)
17. [CI/CD Pipeline](#17-cicd-pipeline)
18. [Timeline Estimate](#18-timeline-estimate)
19. [Troubleshooting](#19-troubleshooting)

---

## 1. Repository Strategy

**Recommendation: Same repository, new `mobile/` folder (Monorepo)**

```
geo_medmain/                    ← existing repo root
├── frontend/                   ← existing web (React + Vite)
├── mobile/                     ← NEW React Native app (add here)
│   ├── src/
│   ├── app.json
│   ├── package.json
│   └── ...
├── services/
│   ├── user-service/
│   ├── provider-service/
│   └── ...
└── README_mobile.md            ← this file
```

### Why same repo?

| Benefit | Detail |
|---------|--------|
| Shared constants | API base URL, role names, error codes — one source of truth |
| Shared git history | Bugs traceable across web and mobile simultaneously |
| Single CI/CD | One pipeline builds and deploys web + mobile |
| Easier code review | Backend + mobile changes reviewed together |

### When to use a separate repo

Only if a completely separate mobile team with no overlap with the web team works on the app.

---

## 2. Technology Stack

| Layer | Choice | Reason |
|-------|--------|--------|
| Framework | **React Native + Expo** | Same React/JSX knowledge as existing web frontend |
| Build & publish | **EAS (Expo Application Services)** | Handles iOS certificates, Android signing, store submissions |
| Navigation | **React Navigation v6** | Industry standard for React Native |
| HTTP client | **Axios** | Already used in the web frontend |
| Secure storage | **expo-secure-store** | Encrypted JWT storage on device |
| QR code | **expo-barcode-scanner** | Scan GeoMedico QR login codes |
| Notifications | **expo-notifications** | Appointment reminders, OTP push |
| Camera | **expo-camera** | Profile photo, document upload |

---

## 3. Prerequisites & Installation

### 3.1 Install Node.js (already installed)

Verify:
```powershell
node --version    # should be >= 18
npm --version
```

### 3.2 Install Expo CLI and EAS CLI

```powershell
npm install -g expo-cli eas-cli
```

Verify:
```powershell
expo --version
eas --version
```

### 3.3 Install Android Studio (for Android emulator)

1. Download from: https://developer.android.com/studio
2. During setup, install:
   - Android SDK
   - Android Virtual Device (AVD)
3. Add to PATH (add to PowerShell profile):
```powershell
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:PATH += ";$env:ANDROID_HOME\emulator;$env:ANDROID_HOME\platform-tools"
```

### 3.4 Install Expo Go (for quick device testing)

- Android: https://play.google.com/store/apps/details?id=host.exp.exponent
- iOS: https://apps.apple.com/app/expo-go/id982107779

---

## 4. Project Setup

### 4.1 Create the mobile app inside the existing repo

```powershell
cd C:\Myproject\geo_medmain
npx create-expo-app mobile --template blank-typescript
cd mobile
```

### 4.2 Install required dependencies

```powershell
npx expo install expo-secure-store expo-camera expo-barcode-scanner
npx expo install expo-notifications expo-image-picker expo-document-picker
npm install @react-navigation/native @react-navigation/stack @react-navigation/bottom-tabs
npx expo install react-native-screens react-native-safe-area-context
npm install axios
npm install react-native-paper
npx expo install expo-splash-screen expo-status-bar expo-font
```

### 4.3 Add mobile folder to git

```powershell
cd C:\Myproject\geo_medmain
git add mobile/
git commit -m "feat: scaffold React Native mobile app"
git push geomedico_abdm stage:main
```

---

## 5. Project Structure

```
mobile/
├── assets/
│   ├── logo.png              ← copy from frontend/public/logo.png
│   ├── splash.png
│   └── adaptive-icon.png
├── src/
│   ├── api/
│   │   ├── client.ts         ← axios instance
│   │   ├── auth.ts           ← login, OTP, register
│   │   ├── patients.ts       ← patient profile, ABHA
│   │   ├── appointments.ts   ← appointments
│   │   └── providers.ts      ← doctor/hospital lookup
│   ├── screens/
│   │   ├── auth/
│   │   │   ├── LoginScreen.tsx
│   │   │   ├── OtpScreen.tsx
│   │   │   └── RegisterScreen.tsx
│   │   ├── patient/
│   │   │   ├── ProfileScreen.tsx
│   │   │   ├── AbhaScreen.tsx
│   │   │   ├── AppointmentsScreen.tsx
│   │   │   ├── PrescriptionsScreen.tsx
│   │   │   ├── MedicalRecordsScreen.tsx
│   │   │   ├── VitalsScreen.tsx
│   │   │   └── CardScreen.tsx    ← QR registration card
│   │   ├── doctor/
│   │   │   ├── DashboardScreen.tsx
│   │   │   ├── PatientsScreen.tsx
│   │   │   └── PrescriptionsScreen.tsx
│   │   └── shared/
│   │       ├── SplashScreen.tsx
│   │       └── NotFoundScreen.tsx
│   ├── navigation/
│   │   ├── AppNavigator.tsx      ← root navigator
│   │   ├── AuthNavigator.tsx     ← unauthenticated stack
│   │   └── PatientNavigator.tsx  ← patient bottom tabs
│   ├── context/
│   │   └── AuthContext.tsx       ← JWT + user state
│   ├── hooks/
│   │   └── useApi.ts
│   └── constants/
│       ├── api.ts                ← API_BASE_URL
│       └── roles.ts
├── app.json
├── App.tsx                   ← entry point
├── babel.config.js
├── tsconfig.json
└── package.json
```

---

## 6. API Configuration

### 6.1 `src/constants/api.ts`

```typescript
export const API_BASE_URL = 'https://geomedico.com/api';
```

### 6.2 `src/api/client.ts`

```typescript
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { API_BASE_URL } from '../constants/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

// Attach JWT token to every request
api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync('jwt_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
```

### 6.3 Existing backend endpoints — no changes needed

All existing REST endpoints at `https://geomedico.com/api/...` work directly. The mobile app is just another client.

Key endpoints the app will use:

| Endpoint | Used For |
|----------|---------|
| `POST /auth/login` | Login with mobile/email |
| `POST /auth/otp/verify` | OTP verification |
| `GET /patients/me` | Patient profile |
| `GET /patients/me/card-token` | QR registration card |
| `GET /abha/card/status` | Check ABHA card availability |
| `GET /abha/card` | Download ABHA card image |
| `GET /appointments` | Patient appointments |
| `GET /prescriptions` | Prescriptions |
| `GET /medical-records` | Medical records |

---

## 7. Authentication & Token Storage

Unlike the web (which uses `localStorage`), mobile uses encrypted device storage:

```typescript
import * as SecureStore from 'expo-secure-store';

// Save token after login
await SecureStore.setItemAsync('jwt_token', token);

// Read token
const token = await SecureStore.getItemAsync('jwt_token');

// Clear on logout
await SecureStore.deleteItemAsync('jwt_token');
```

`expo-secure-store` uses:
- **iOS**: Keychain Services
- **Android**: Android Keystore / EncryptedSharedPreferences

---

## 8. Screens to Build

### Phase 1 — Core (MVP)

| Screen | Maps to Web Page | Priority |
|--------|----------------|---------|
| Login | `Login.jsx` | P1 |
| OTP Verify | `Login.jsx` (OTP step) | P1 |
| Patient Profile | `PatientProfile.jsx` | P1 |
| ABHA Link / Card | `AbhaLinkCard.jsx` | P1 |
| Registration QR Card | `RegistrationCard.jsx` | P1 |
| Appointments | `Appointments.jsx` | P1 |

### Phase 2 — Extended

| Screen | Maps to Web Page | Priority |
|--------|----------------|---------|
| Prescriptions | `Prescriptions.jsx` | P2 |
| Medical Records | `MedicalRecords.jsx` | P2 |
| Patient Vitals | `PatientVitals.jsx` | P2 |
| Care Plans | `CarePlanBrowse.jsx` | P2 |
| Video Call | `VideoCall.jsx` | P2 |
| Lab Results | `Labs.jsx` | P2 |

### Phase 3 — Provider (Doctor/Hospital)

| Screen | Maps to Web Page | Priority |
|--------|----------------|---------|
| Doctor Dashboard | `Dashboard.jsx` | P3 |
| Doctor Patients | `DoctorPatients.jsx` | P3 |
| Doctor Prescriptions | `DoctorPrescriptions.jsx` | P3 |
| Hospital Dashboard | `HospitalDashboard.jsx` | P3 |

---

## 9. App Identity & Configuration

Edit `mobile/app.json`:

```json
{
  "expo": {
    "name": "GeoMedico",
    "slug": "geomedico",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/logo.png",
    "userInterfaceStyle": "light",
    "splash": {
      "image": "./assets/splash.png",
      "resizeMode": "contain",
      "backgroundColor": "#6a0dad"
    },
    "ios": {
      "supportsTablet": true,
      "bundleIdentifier": "com.geomedico.app",
      "buildNumber": "1"
    },
    "android": {
      "package": "com.geomedico.app",
      "versionCode": 1,
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "backgroundColor": "#6a0dad"
      },
      "permissions": [
        "CAMERA",
        "READ_EXTERNAL_STORAGE",
        "WRITE_EXTERNAL_STORAGE"
      ]
    },
    "plugins": [
      "expo-secure-store",
      "expo-camera",
      "expo-notifications"
    ]
  }
}
```

---

## 10. Icons & Splash Screen

### Required image assets

| File | Size | Purpose |
|------|------|---------|
| `assets/icon.png` | 1024×1024 px | App icon (both stores) |
| `assets/adaptive-icon.png` | 1024×1024 px | Android adaptive icon foreground |
| `assets/splash.png` | 1284×2778 px | Splash screen |

### Generate from existing logo

```powershell
# Copy existing logo as starting point
Copy-Item frontend\public\logo.png mobile\assets\logo.png
```

Use https://www.appicon.co to generate all required sizes from the 1024×1024 master.

---

## 11. Building for Production

### 11.1 Configure EAS

```powershell
cd C:\Myproject\geo_medmain\mobile
eas login          # login with your Expo account
eas build:configure
```

This creates `eas.json`:

```json
{
  "cli": { "version": ">= 10.0.0" },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "distribution": "internal"
    },
    "production": {}
  }
}
```

### 11.2 Build for Android (Google Play)

```powershell
# Build AAB (Android App Bundle) — required by Play Store
eas build --platform android --profile production
```

Output: `.aab` file — download link provided after build completes (~10–20 min).

### 11.3 Build for iOS (App Store)

```powershell
# EAS handles certificates & provisioning profiles automatically
eas build --platform ios --profile production
```

> **Note:** iOS builds require an Apple Developer account ($99/year). EAS cloud builds work from Windows — no Mac required.

Output: `.ipa` file.

### 11.4 Build both simultaneously

```powershell
eas build --platform all --profile production
```

---

## 12. Developer Account Setup

### 12.1 Google Play Console (Android)

| Step | Action |
|------|--------|
| 1 | Go to https://play.google.com/console |
| 2 | Sign in with a Google account |
| 3 | Pay one-time $25 registration fee |
| 4 | Create app → Enter "GeoMedico" as app name |
| 5 | Set category: Medical |
| 6 | Complete store listing (description, screenshots) |
| 7 | Complete content rating questionnaire |
| 8 | Set up pricing (Free) |

### 12.2 Apple Developer Program (iOS)

| Step | Action |
|------|--------|
| 1 | Go to https://developer.apple.com |
| 2 | Enroll as Individual or Organization |
| 3 | Pay $99/year fee |
| 4 | Complete identity verification (1–2 days for org) |
| 5 | Create App ID in Certificates, Identifiers & Profiles |
| 6 | Bundle ID: `com.geomedico.app` |
| 7 | Enable capabilities: Push Notifications, Camera |

---

## 13. Submitting to Google Play Store

### 13.1 Manual submission

1. Build the `.aab` file (Step 11.2)
2. Go to Play Console → Your app → Production → Create new release
3. Upload the `.aab` file
4. Add release notes
5. Review and rollout

### 13.2 Automated submission with EAS

```powershell
# After build completes, submit directly
eas submit --platform android --latest
```

EAS will ask for your Google Play service account JSON key.  
Create it: Play Console → Setup → API access → Create service account.

### 13.3 Store listing requirements

| Asset | Size |
|-------|------|
| App icon | 512×512 px PNG |
| Feature graphic | 1024×500 px |
| Screenshots (phone) | Min 2, max 8 (16:9 or 9:16) |
| Short description | Max 80 characters |
| Full description | Max 4000 characters |

---

## 14. Submitting to Apple App Store

### 14.1 Via EAS Submit (recommended)

```powershell
eas submit --platform ios --latest
```

EAS auto-uploads the `.ipa` to App Store Connect using your Apple ID.

### 14.2 Manual via Transporter

1. Download Apple Transporter from Mac App Store (Mac required for this step)
2. Upload the `.ipa` file
3. Go to App Store Connect → My Apps → + New App
4. Fill in metadata and submit for review

### 14.3 App Store metadata

| Field | Value |
|-------|-------|
| App Name | GeoMedico |
| Category | Medical |
| Age Rating | 4+ |
| Privacy Policy URL | https://geomedico.com/privacy |
| Support URL | https://geomedico.com/support |

### 14.4 App Store Review notes

For health apps, Apple requires:
- A working demo account (provide test credentials in review notes)
- Privacy policy clearly explaining health data usage
- HIPAA/data handling disclosure

---

## 15. Environment Configuration

### 15.1 `mobile/.env` (not committed to git)

```
EXPO_PUBLIC_API_BASE_URL=https://geomedico.com/api
```

### 15.2 `.gitignore` additions

Add to `mobile/.gitignore`:
```
.env
.env.local
node_modules/
.expo/
dist/
```

### 15.3 Access env vars in code

```typescript
const API_BASE = process.env.EXPO_PUBLIC_API_BASE_URL;
```

---

## 16. Testing on Real Devices

### 16.1 During development (Expo Go)

```powershell
cd C:\Myproject\geo_medmain\mobile
npx expo start
```

Scan the QR code in Expo Go app on your phone. Live reload on save.

### 16.2 Internal distribution (before store submission)

Build a preview APK for internal testers:

```powershell
eas build --platform android --profile preview
```

Share the download link with testers — no Play Store needed.

### 16.3 Android emulator

```powershell
npx expo start --android
```

Requires Android Studio AVD to be set up (Step 3.3).

---

## 17. CI/CD Pipeline

Add to your GitHub Actions (`.github/workflows/mobile.yml`):

```yaml
name: Mobile Build

on:
  push:
    branches: [main]
    paths: ['mobile/**']

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 18
      - name: Install dependencies
        run: cd mobile && npm install
      - name: Setup EAS
        uses: expo/expo-github-action@v8
        with:
          eas-version: latest
          token: ${{ secrets.EXPO_TOKEN }}
      - name: Build Android
        run: cd mobile && eas build --platform android --profile production --non-interactive
```

---

## 18. Timeline Estimate

| Phase | Tasks | Estimated Time |
|-------|-------|---------------|
| **Setup** | Expo scaffold, deps, API client, auth | 1–2 days |
| **Phase 1 screens** | Login, OTP, Patient Profile, ABHA, QR Card, Appointments | 1–2 weeks |
| **Phase 2 screens** | Prescriptions, Medical Records, Vitals, Care Plans | 1–2 weeks |
| **Phase 3 screens** | Doctor/Hospital flows | 1–2 weeks |
| **Testing** | Device testing, bug fixes | 3–5 days |
| **Store setup** | Accounts, screenshots, metadata | 2–3 days |
| **Review** | Android review: 1–3 days, iOS review: 1–7 days | 1–7 days |
| **Total** | | **5–8 weeks** |

---

## 19. Troubleshooting

| Problem | Solution |
|---------|---------|
| `expo: command not found` | Run `npm install -g expo-cli` |
| `eas: command not found` | Run `npm install -g eas-cli` |
| Android build fails — SDK not found | Set `ANDROID_HOME` env var (Step 3.3) |
| iOS build fails — no Apple account | Enroll at developer.apple.com first |
| API calls return 401 | Check SecureStore token retrieval in `client.ts` |
| API calls return 404 | Verify `API_BASE_URL` in `constants/api.ts` |
| QR scanner not working | Add `CAMERA` permission in `app.json` |
| App crashes on launch | Run `npx expo start --clear` to clear cache |
| EAS build quota exceeded | Free tier = 30 builds/month; upgrade at expo.dev |
| CORS errors from app | Backend already allows all origins; should not occur |

---

## Quick Reference — Key Commands

```powershell
# Start development server
cd mobile && npx expo start

# Run on Android emulator
npx expo start --android

# Build for Play Store
eas build --platform android --profile production

# Build for App Store
eas build --platform ios --profile production

# Submit to Play Store
eas submit --platform android --latest

# Submit to App Store
eas submit --platform ios --latest

# Check build status
eas build:list
```

---

*GeoMedico Mobile App Guide — Generated May 14, 2026*
