import firebase_admin
from firebase_admin import credentials, firestore
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)  # Allows your React Native app to make requests

# Initialize Firebase
cred = credentials.Certificate("serviceAccountKey.json")
firebase_admin.initialize_app(cred)
db = firestore.client()

@app.route("/api/workouts", methods=["POST"])
def add_workout():
    data = request.json
    if not data or "user_id" not in data:
        return jsonify({"error": "Missing user_id"}), 400

    doc_ref = db.collection("workouts").document()
    doc_ref.set({
        "user_id": data["user_id"],
        "calories": data.get("calories", 0),
        "heart_rate": data.get("heart_rate", 0),
    })
    return jsonify({"status": "saved", "id": doc_ref.id}), 201

@app.route("/api/workouts/<user_id>", methods=["GET"])
def get_workouts(user_id):
    docs = db.collection("workouts").where("user_id", "==", user_id).stream()
    workouts = [{"id": doc.id, **doc.to_dict()} for doc in docs]
    return jsonify(workouts), 200

if __name__ == "__main__":
    # host="0.0.0.0" allows physical phones on the same Wi-Fi to connect
    app.run(host="0.0.0.0", port=5001, debug=True)