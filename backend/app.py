
from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
import mysql.connector
import os
import re
import requests

load_dotenv()

app = Flask(__name__)
CORS(app)


# =========================================
# 1. DATABASE CONNECTION - TiDB CLOUD
# =========================================

def get_db_connection():

    return mysql.connector.connect(
        host=os.getenv("DB_HOST"),
        port=int(os.getenv("DB_PORT", "4000")),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        database=os.getenv("DB_NAME"),
        ssl_disabled=False,
        connection_timeout=15
    )


# =========================================
# 2. RESEND EMAIL NOTIFICATION
# =========================================

def send_email_notification(name, visitor_email, subject, message):

    resend_api_key = os.getenv("RESEND_API_KEY")
    mail_from = os.getenv("MAIL_FROM")
    receiver_email = os.getenv("RECEIVER_EMAIL")

    if not all([resend_api_key, mail_from, receiver_email]):
        raise ValueError("Resend email settings are missing.")

    email_data = {
        "from": mail_from,
        "to": [receiver_email],
        "subject": f"New Portfolio Contact: {subject}",
        "reply_to": visitor_email,
        "text": f"""
New message received from your portfolio website.

Name: {name}

Email: {visitor_email}

Subject: {subject}

Message:
{message}
"""
    }

    response = requests.post(
        "https://api.resend.com/emails",
        headers={
            "Authorization": f"Bearer {resend_api_key}",
            "Content-Type": "application/json"
        },
        json=email_data,
        timeout=20
    )

    if response.status_code not in [200, 201]:
        raise Exception(
            f"Resend API Error: {response.status_code} - {response.text}"
        )

    return response.json()


# =========================================
# 3. HOME API
# =========================================

@app.route("/", methods=["GET"])
def home():

    return jsonify({
        "success": True,
        "message": "Portfolio Backend is Running!"
    })


# =========================================
# 4. DATABASE TEST API
# =========================================

@app.route("/api/test-db", methods=["GET"])
def test_database():

    connection = None

    try:

        connection = get_db_connection()

        return jsonify({
            "success": True,
            "message": "TiDB Cloud Database Connected Successfully!"
        })

    except Exception:

        app.logger.exception("Database connection failed")

        return jsonify({
            "success": False,
            "message": "Database connection failed."
        }), 500

    finally:

        if connection is not None:
            connection.close()


# =========================================
# 5. CONTACT FORM API
# =========================================

@app.route("/api/contact", methods=["POST"])
def save_contact():

    data = request.get_json(silent=True) or {}

    name = str(data.get("name", "")).strip()
    visitor_email = str(data.get("email", "")).strip()
    subject = str(data.get("subject", "")).strip()
    message = str(data.get("message", "")).strip()

    # Validate Fields

    if not all([name, visitor_email, subject, message]):

        return jsonify({
            "success": False,
            "message": "All fields are required."
        }), 400

    # Validate Email

    email_pattern = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"

    if not re.match(email_pattern, visitor_email):

        return jsonify({
            "success": False,
            "message": "Enter a valid email address."
        }), 400

    # Database Save

    connection = None
    cursor = None

    try:

        connection = get_db_connection()
        cursor = connection.cursor()

        sql = """
            INSERT INTO contact_messages
            (name, email, subject, message)
            VALUES (%s, %s, %s, %s)
        """

        cursor.execute(
            sql,
            (name, visitor_email, subject, message)
        )

        connection.commit()

    except Exception:

        app.logger.exception("Database error")

        if connection is not None:
            connection.rollback()

        return jsonify({
            "success": False,
            "message": "Could not save your message."
        }), 500

    finally:

        if cursor is not None:
            cursor.close()

        if connection is not None:
            connection.close()

    # Send Email Notification

    try:

        send_email_notification(
            name,
            visitor_email,
            subject,
            message
        )

        return jsonify({
            "success": True,
            "saved_to_database": True,
            "email_sent": True,
            "message": "Your message was submitted successfully!"
        }), 201

    except Exception:

        app.logger.exception("Resend email notification failed")

        return jsonify({
            "success": True,
            "saved_to_database": True,
            "email_sent": False,
            "message": "Your message was saved successfully, but email notification failed."
        }), 201


# =========================================
# 6. RUN FLASK SERVER
# =========================================

if __name__ == "__main__":

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )
