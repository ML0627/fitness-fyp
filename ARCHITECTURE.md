# Project Architecture: BCE (Base / Controller / Entity)

This project strictly follows the **Boundary/Base - Controller - Entity (BCE)** architectural pattern.

Each feature / page consists of:
1. **Base (Boundary)**: The UI screen that displays information and captures user interaction.
2. **Controller**: The use-case business logic that validates data and processes actions.
3. **Entity**: The core domain data models representing users, metrics, and state.

---

## Code Mapping: Which Code Is for Which Page

| Page / Feature | Base / Boundary (UI Screen) | Controller (Logic) | Entity (Model) | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **Welcome** | `frontend/base/WelcomeScreen.tsx`<br>`frontend/boundary/WelcomeScreen.tsx` | *(Navigation)* | — | Landing screen with ClubFit branding and entry buttons. |
| **Log In** | `frontend/base/LoginScreen.tsx`<br>`frontend/boundary/LoginScreen.tsx` | `frontend/controller/LoginController.ts`<br>`frontend/control/LoginController.ts` | `frontend/entity/User.ts` | Handles email/password validation, Google/Gmail sign-in, and directs to Home. |
| **Create Account** | `frontend/base/SignUpScreen.tsx`<br>`frontend/boundary/SignUpScreen.tsx` | `frontend/controller/CreateAccountController.ts`<br>`frontend/control/CreateAccountController.ts` | `frontend/entity/User.ts` | Collects name, email, password, gender, age, height, weight, goal, and activity. |
| **PDPA Consent** | `frontend/boundary/components/PDPAConsentModal.tsx` | `frontend/controller/CreateAccountController.ts` | `User.pdpaAccepted`<br>`User.pdpaAcceptedAt` | Pop-up modal enforcing statutory PDPA consent before registration. |
| **Home (Tab 1)** | `frontend/base/HomeScreen.tsx`<br>`frontend/boundary/HomeScreen.tsx` | `frontend/controller/HomeController.ts`<br>`frontend/control/HomeController.ts` | `frontend/entity/User.ts` | User dashboard showing daily calories, steps, active time, water, goal, BMI, and recommended routines. |
| **Club (Tab 2)** | `frontend/base/ClubScreen.tsx`<br>`frontend/boundary/ClubScreen.tsx` | `frontend/controller/ClubController.ts`<br>`frontend/control/ClubController.ts` | `frontend/control/ClubController.ts` | Community clubs, monthly challenges with progress, and weekly fitness leaderboard. |
| **Record (Tab 3)** | `frontend/base/RecordScreen.tsx`<br>`frontend/boundary/RecordScreen.tsx` | `frontend/controller/RecordController.ts`<br>`frontend/control/RecordController.ts` | `frontend/control/RecordController.ts` | Live workout tracker with digital stopwatch, live calories, and quick manual workout logging. |
| **Activity (Tab 4)** | `frontend/base/ActivityScreen.tsx`<br>`frontend/boundary/ActivityScreen.tsx` | `frontend/controller/ActivityController.ts`<br>`frontend/control/ActivityController.ts` | `frontend/control/ActivityController.ts` | Weekly performance chart, completion percentages, streaks, and categorized workout history. |
| **Profile (Tab 5)** | `frontend/base/ProfileScreen.tsx`<br>`frontend/boundary/ProfileScreen.tsx` | `frontend/controller/ProfileController.ts`<br>`frontend/control/ProfileController.ts` | `frontend/entity/User.ts` | User physical metrics, BMI rating, fitness goal, PDPA consent verification, and log out. |

---

## Directory Organization

```
frontend/
├── base/                   # Base / Boundary UI screens (re-exported for easy access)
│   ├── WelcomeScreen.tsx   # Welcome page
│   ├── LoginScreen.tsx     # Login page
│   ├── SignUpScreen.tsx    # Create account page
│   ├── HomeScreen.tsx      # Home dashboard page
│   ├── ClubScreen.tsx      # Club & Community page
│   ├── RecordScreen.tsx    # Record workout page
│   ├── ActivityScreen.tsx  # Activity history & analytics page
│   ├── ProfileScreen.tsx   # User profile & settings page
│   └── index.ts
├── boundary/               # Core screen components and modals
│   ├── components/
│   │   ├── AuthTextInput.tsx
│   │   ├── PrimaryButton.tsx
│   │   └── PDPAConsentModal.tsx
│   ├── WelcomeScreen.tsx
│   ├── LoginScreen.tsx
│   ├── SignUpScreen.tsx
│   ├── HomeScreen.tsx
│   ├── ClubScreen.tsx
│   ├── RecordScreen.tsx
│   ├── ActivityScreen.tsx
│   └── ProfileScreen.tsx
├── controller/             # Use case controllers
│   ├── LoginController.ts          # Logic for Login & Google sign-in
│   ├── CreateAccountController.ts  # Logic for Sign Up & PDPA validation
│   ├── HomeController.ts           # Logic for daily stats & workout recommendations
│   ├── ClubController.ts           # Logic for clubs, challenges & leaderboard
│   ├── RecordController.ts         # Logic for live tracking & manual workout logs
│   ├── ActivityController.ts       # Logic for activity analytics & history
│   ├── ProfileController.ts        # Logic for user profile & PDPA compliance
│   └── index.ts
├── control/                # Original control folder (keeps full compatibility)
│   ├── LoginController.ts
│   ├── CreateAccountController.ts
│   ├── HomeController.ts
│   ├── ClubController.ts
│   ├── RecordController.ts
│   ├── ActivityController.ts
│   └── ProfileController.ts
├── entity/                 # Domain entities
│   └── User.ts             # User model with fitness metrics, BMI calculation, and PDPA consent
├── navigation/             # App routing and navigation
│   ├── AuthNavigator.tsx   # Root stack navigation
│   ├── MainTabNavigator.tsx# Bottom tab bar (Home, Club, Record, Activity, Profile)
│   └── types.ts
└── theme/                  # Design tokens & color palette
    └── colors.ts
```

---

## How to Run & Test the App

1. **Start the web app**:
   ```bash
   npm run web
   ```
2. **Open in browser**:
   Open [http://localhost:8081](http://localhost:8081).
3. **Verify flows**:
   - **Log in flow**: Click **Log In**, enter credentials or click **Sign in with Google** → directs straight to the app.
   - **Bottom Tab Navigation**: Click between **Home**, **Club**, **Record**, **Activity**, and **Profile** tabs at the bottom of the screen.
   - **Quick Actions removed**: The Home page now cleanly presents the User Fitness Plan, Daily Activity cards, and personalized Recommended Routines without the Quick Actions row.
