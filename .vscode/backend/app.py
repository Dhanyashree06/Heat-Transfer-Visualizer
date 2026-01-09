from flask import Flask, request, jsonify
from flask_cors import CORS
import json

app = Flask(__name__)
CORS(app)

DATA_FILE = "data.json"

@app.route("/", methods=["GET"])
def index():
    return jsonify({"message": "Heat Transfer Visualizer Backend is running!"})

# Save simulation result
@app.route("/save", methods=["POST"])
def save_data():
    data = request.json

    try:
        with open(DATA_FILE, "r") as f:
            existing = json.load(f)
    except:
        existing = []

    existing.append(data)

    with open(DATA_FILE, "w") as f:
        json.dump(existing, f, indent=4)

    return jsonify({"message": "Simulation data saved successfully!"})


# Get all saved simulations
@app.route("/data", methods=["GET"])
def get_data():
    try:
        with open(DATA_FILE, "r") as f:
            data = json.load(f)
    except:
        data = []

    return jsonify(data)


if __name__ == "__main__":
    app.run(debug=True)
