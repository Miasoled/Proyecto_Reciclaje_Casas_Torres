import json
from io import BytesIO
from pathlib import Path

import numpy as np
import tensorflow as tf
from flask import Flask, jsonify, request
from PIL import Image, UnidentifiedImageError


ROOT = Path(__file__).resolve().parent.parent
MODEL_DIR = ROOT / "models"
MODEL_PATH = MODEL_DIR / "mobilenet.keras"
CLASS_NAMES_PATH = MODEL_DIR / "class_names.json"
IMAGE_SIZE = (160, 160)

with CLASS_NAMES_PATH.open("r", encoding="utf-8") as file:
    CLASS_NAMES = json.load(file)

model = tf.keras.models.load_model(MODEL_PATH, compile=False)
app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024


@app.get("/api/health")
def health():
    return jsonify({"status": "ready", "classes": CLASS_NAMES})


@app.post("/api/classify")
def classify():
    image_file = request.files.get("image")
    if image_file is None:
        return jsonify({"error": "Selecciona una imagen para clasificar."}), 400

    try:
        with Image.open(BytesIO(image_file.read())) as source:
            rgb_image = source.convert("RGB")
            image = tf.convert_to_tensor(np.asarray(rgb_image), dtype=tf.float32)
            image = tf.image.resize(image, IMAGE_SIZE, method="bilinear")
    except (UnidentifiedImageError, OSError, ValueError):
        return jsonify({"error": "El archivo no contiene una imagen válida."}), 400

    # El modelo incluye su propia capa de normalización; se envían valores RGB 0..255.
    batch = tf.expand_dims(image, axis=0)
    predictions = np.asarray(model.predict(batch, verbose=0))[0]
    if len(predictions) != len(CLASS_NAMES):
        return jsonify({"error": "La salida del modelo no coincide con class_names.json."}), 500

    best_index = int(np.argmax(predictions))
    return jsonify({
        "class_name": CLASS_NAMES[best_index],
        "confidence": float(predictions[best_index]),
        "predictions": {
            CLASS_NAMES[index]: float(predictions[index])
            for index in range(len(CLASS_NAMES))
        },
    })


if __name__ == "__main__":
    print(f"Modelo cargado: {MODEL_PATH}")
    print("API disponible en http://127.0.0.1:5001")
    app.run(host="127.0.0.1", port=5001, debug=False)
