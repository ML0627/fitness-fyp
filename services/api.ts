// services/api.ts
const API_URL = process.env.EXPO_PUBLIC_API_URL || "http://127.0.0.1:5000"; // Replace with your URL

import { auth } from './firebaseConfig';

export async function logWorkout(calories: number, heartRate: number) {
  const token = await auth.currentUser?.getIdToken(); // auto-refreshes when expired
  if (!token) throw new Error('Not signed in');
  const response = await fetch(`${API_URL}/api/workouts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ calories, heart_rate: heartRate }),
  });
  if (!response.ok) throw new Error(`Server error: ${response.status}`);
  return await response.json();
}