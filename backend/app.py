
from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
import mysql.connector
import os
import smtplib
import re
from email.message import EmailMessage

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
# 2. GMAIL NOTIFICATION
# =========================================

def send_email_notification(name, visitor_email, subject, message):

    mail_username = os.getenv("MAIL_USERNAME")
    mail_password = os.getenv("MAIL_PASSWORD")
    receiver_email = os.getenv("RECEIVER_EMAIL")

    if not all([mail_username, mail_password, receiver_email]):
        raise ValueError("Gmail settings are missing.")

    email = EmailMessage()

    email["From"] = mail_username
    email["To"] = receiver_email
    email["Subject"] = f"New Portfolio Contact: {subject}"
    email["Reply-To"] = visitor_email

    email.set_content(
        f"""
New message received from your portfolio website.

Name: {name}

Email: {visitor_email}

Subject: {subject}

Message:
{message}
"""
    )

    server_name = os.getenv("MAIL_SERVER", "smtp.gmail.com")
    server_port = int(os.getenv("MAIL_PORT", "587"))

    with smtplib.SMTP(server_name, server_port, timeout=20) as server:

        server.starttls()

        server.login(mail_username, mail_password)

        server.send_message(email)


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

        app.logger.exception("Gmail notification failed")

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
