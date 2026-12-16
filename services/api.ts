// services/api.ts
const API_URL = process.env.EXPO_PUBLIC_API_URL || "http://127.0.0.1:5000"; // Replace with your URL

export async function logWorkout(
  userId: string,
  calories: number,
  heartRate: number
) {
  const response = await fetch(`${API_URL}/api/workouts`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      user_id: userId,
      calories,
      heart_rate: heartRate,
    }),
  });

  if (!response.ok) {
    throw new Error(`Server error: ${response.status}`);
  }

  return await response.json();
}