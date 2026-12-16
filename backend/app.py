import json
import os
from functools import wraps

import firebase_admin
from firebase_admin import auth as fb_auth
from firebase_admin import credentials, firestore
from flask import Flask, g, jsonify, request
from flask_cors import CORS

app = Flask(__name__)
CORS(app)  # Allows your React Native app to make requests


def init_firebase():
    """Start the Firebase Admin SDK if a service account is available.

    Looks for, in this order:
      1. FIREBASE_SERVICE_ACCOUNT_JSON  - the key's JSON text (use this on a hosting service)
      2. FIREBASE_SERVICE_ACCOUNT_PATH, or ./serviceAccountKey.json - a key file on this machine

    Returns a Firestore client, or None when no key is found. Sign up, log in and
    account updates in the app do NOT use this server, so the app works without it.
    """
    raw_json = os.environ.get("FIREBASE_SERVICE_ACCOUNT_JSON")
    key_path = os.environ.get("FIREBASE_SERVICE_ACCOUNT_PATH", "serviceAccountKey.json")

    if raw_json:
        cred = credentials.Certificate(json.loads(raw_json))
    elif os.path.exists(key_path):
        cred = credentials.Certificate(key_path)
    else:
        print(
            "WARNING: no Firebase service account found, so the workout routes are disabled. "
            "(Sign up, log in and account updates in the app still work.)"
        )
        return None

    firebase_admin.initialize_app(cred)
    return firestore.client()


db = init_firebase()


def require_auth(fn):
    """Only lets a request through if it carries a valid Firebase ID token in the
    header  Authorization: Bearer <token>.  The verified user's uid is stored in
    g.uid so the route can use it (never trust a user_id sent in the request body)."""

    @wraps(fn)
    def wrapper(*args, **kwargs):
        header = request.headers.get("Authorization", "")
        if not header.startswith("Bearer "):
            return jsonify({"error": "Missing token"}), 401
        try:
            decoded = fb_auth.verify_id_token(header[len("Bearer "):])
        except Exception:
            return jsonify({"error": "Invalid or expired token"}), 401
        g.uid = decoded["uid"]
        return fn(*args, **kwargs)

    return wrapper


@app.route("/api/workouts", methods=["POST"])
@require_auth
def add_workout():
    data = request.get_json(silent=True) or {}

    doc_ref = db.collection("workouts").document()
    doc_ref.set({
        "user_id": g.uid,  # taken from the verified token
        "calories": data.get("calories", 0),
        "heart_rate": data.get("heart_rate", 0),
    })
    return jsonify({"status": "saved", "id": doc_ref.id}), 201


@app.route("/api/workouts/<user_id>", methods=["GET"])
@require_auth
def get_workouts(user_id):
    # A user may only read their own workouts
    if user_id != g.uid:
        return jsonify({"error": "Forbidden"}), 403

    docs = db.collection("workouts").where("user_id", "==", user_id).stream()
    workouts = [{"id": doc.id, **doc.to_dict()} for doc in docs]
    return jsonify(workouts), 200


if __name__ == "__main__":
    # host="0.0.0.0" allows physical phones on the same Wi-Fi to connect
    app.run(host="0.0.0.0", port=5001, debug=True)