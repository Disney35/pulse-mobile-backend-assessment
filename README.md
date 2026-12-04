
# 📱 Pulse – Mobile + Backend Engineering Assessment

Hi! 👋

Welcome to my **Pulse** project!

Pulse is a simple paid audio-call application developed as part of the Mobile + Backend Engineering Assessment.

In this application, users can log in using their phone number and OTP, add money to their wallet, and start a call with an available listener.

The wallet is charged based on the duration of the call. All billing calculations are handled by the backend.

**Note:** Audio is mocked for this assessment. No real audio or video connection is created.

## 🛠️ Technologies Used

### 📱 Mobile Application
- React Native
- Expo
- TypeScript
- Expo Secure Store

### ⚙️ Backend
- Node.js
- Express.js
- TypeScript
- SQLite
- JWT Authentication
- Jest for testing

## 📂 Project Structure

```text
pulse/
│
├── backend/       # Backend API and billing logic
├── mobile/        # React Native mobile application
├── README.md      # Project documentation
└── NOTES.md       # Design decisions and AI correction
```

## ✨ Main Features

- 🔐 Login using phone number and OTP.
- 💰 View wallet balance.
- ➕ Add wallet credits using mock top-up.
- 👩 View available listener Asha.
- 📞 Start and end a call.
- ⏱️ View call duration.
- 💸 ₹1 charge per started minute.
- 🔄 Automatic heartbeat every 15 seconds.
- 🛑 Automatically end the call when the wallet cannot cover the next minute.
- 🔒 Prevent duplicate billing for repeated heartbeats.

## 🚀 How to Run the Project

### 1. Requirements

Install the following:

- Node.js 20 or newer
- npm
- Android Studio or Android Emulator
- Expo Go (for a physical phone)

### 2. Run the Backend

Open a terminal and execute:

```bash
cd backend
npm install
```

Create the environment file.

**Windows PowerShell:**

```powershell
Copy-Item .env.example .env
```

**Mac/Linux:**

```bash
cp .env.example .env
```

Start the backend:

```bash
npm run dev
```

Backend URL:

`http://localhost:4000`

Health check:

`http://localhost:4000/health`

The SQLite database is created automatically.

### 3. Run the Mobile Application

Open another terminal:

```bash
cd mobile
npm install
npx expo start
```

For an Android emulator, the default API URL is:

`http://10.0.2.2:4000/api`

For a physical Android phone, set `EXPO_PUBLIC_API_URL` to your computer's local IP address before starting Expo.

Example PowerShell command:

```powershell
$env:EXPO_PUBLIC_API_URL="http://192.168.1.10:4000/api"
npx expo start
```

Make sure your phone and computer are connected to the same Wi-Fi network.

## 👤 Demo Login Details

The project includes a seeded demo caller.

| Detail | Value |
|---|---|
| Phone Number | `+910000000001` |
| Initial Wallet Balance | ₹0 |
| Listener Name | Asha |
| Listener ID | `listener-asha` |

### 🔐 OTP Login

1. Enter the demo phone number.
2. Request an OTP.
3. Get the development OTP from the backend response.
4. Enter the OTP in the application.
5. Login successfully.

No real SMS is sent. The OTP is mocked for development.

## 💳 Wallet Top-Up

The demo wallet starts with ₹0.

1. Open the home screen.
2. Enter an amount, such as ₹5.
3. Tap the Top Up button.
4. The wallet balance will be updated.

This is a mock top-up. No real payment is processed.

## 📞 How Billing Works

The backend handles all billing calculations.

- ₹1 is charged for every started minute.
- The first minute is charged when the call connects.
- The mobile application sends a heartbeat approximately every 15 seconds.
- The backend calculates the actual call duration.
- Repeated heartbeats in the same minute do not create duplicate charges.
- The call automatically ends when the wallet cannot pay for the next minute.

### 💰 Billing Examples

| Call Duration | Total Charge |
|---|---:|
| 30 seconds | ₹1 |
| 60 seconds | ₹1 |
| 61 seconds | ₹2 |
| 120 seconds | ₹2 |
| 121 seconds | ₹3 |

The mobile application only displays the balance and elapsed time returned by the backend. It does not calculate charges.

## 🔗 Backend API Endpoints

All API endpoints use the `/api` prefix.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/otp/request` | Request OTP |
| POST | `/auth/otp/verify` | Verify OTP |
| GET | `/listeners` | Get available listeners |
| GET | `/wallet` | Get wallet balance |
| POST | `/wallet/topups` | Add wallet credits |
| POST | `/calls` | Start a call |
| POST | `/calls/:id/heartbeat` | Update call and billing status |
| GET | `/calls/:id` | Get call details |
| POST | `/calls/:id/end` | End a call |

Authenticated APIs require a JWT bearer token.

## 🧪 Running Tests

Open the backend folder:

```bash
cd backend
```

Run the tests:

```bash
npm test
```

The automated tests cover:

1. Duplicate heartbeats in the same minute should create only one charge.
2. A call should automatically end when the wallet reaches zero, without an extra debit.
3. A manual hang-up at 61 seconds should correctly charge ₹2.

## 🧠 Design Decisions

- The backend is the source of truth for billing.
- Wallet amounts are stored in paise to avoid floating-point calculation issues.
- The first minute is charged when the call connects.
- Duplicate billing is prevented using a unique call and billing-minute combination.
- The backend automatically ends calls when the balance is insufficient.
- SQLite is used to keep the project simple and easy to run.

For more details, please check **NOTES.md**.

## 🎥 Project Demo

The demo recording covers:

1. OTP login.
2. Wallet balance and top-up.
3. Starting a call with Asha.
4. Showing the call timer and wallet deduction.
5. Ending the call.
6. Backend billing logic and automated tests.

## ⚠️ Project Limitations

This is an assessment project, not a production-ready calling or payment application.

- No real audio connection is created.
- No real SMS is sent.
- Wallet top-up is mocked.
- Development OTP is only for testing.
- Production security and real payment integration would require additional work.

## 🙏 Thank You

Thank you for taking the time to review my project!

I enjoyed building Pulse and learning more about mobile application development, backend APIs, wallet management, and server-side billing.

**Built with ❤️ as part of the Mobile + Backend Engineering Assessment.**
