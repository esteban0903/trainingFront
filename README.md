# Garmin Training Analytics - Frontend

Modern, mobile-responsive Next.js web application for visualizing and tracking Garmin workouts (running, gym/strength training, exercise history, 1RM progression, and calendar views).

## 🚀 Features

- **Dual Calendar Views**: Switch between Weekly view (detailed workout list) and Monthly view (compact calendar grid with running distance badges and gym workout indicators).
- **Activity Filter**: Filter by "All", "Running", or "Gym".
- **Dynamic Metrics**:
  - Running: Total weekly/monthly mileage, pace, elevation, split breakdowns.
  - Strength: Training days, total volume (lbs), sets, reps, weight progression, and exercise history.
- **Exercise Library**: Searchable database of 33+ strength exercises with illustrations and progress charts.
- **Mobile Optimized**: Designed for mobile browsers and touch devices.
- **100% English Localization**.

## 🛠️ Tech Stack

- **Framework**: Next.js 15 (App Router, React 19)
- **Styling**: Tailwind CSS, Lucide React icons
- **Charts**: Recharts

## ⚙️ Environment Variables

Copy `.env.example` to `.env.local` or configure in your deployment platform:

```env
NEXT_PUBLIC_API_URL=https://your-backend.onrender.com/api
```

## 📦 Getting Started

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm run start
```

