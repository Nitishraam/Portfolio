from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
import mysql.connector
import os
import smtplib
from email.message import EmailMessage

load_dotenv()

app = Flask(__name__)
CORS(app)

def get_db_connection():
    return mysql.connector.connect(
        host=os.getenv("DB_HOST", "localhost"),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD", ""),
        database=os.getenv("DB_NAME", "portfolio_db")
    )

def send_email_notification(name, visitor_email, subject, message):
    mail_username = os.getenv("MAIL_USERNAME")
    mail_password = os.getenv("MAIL_PASSWORD")
    receiver_email = os.getenv("RECEIVER_EMAIL")

    if not all([mail_username, mail_password, receiver_email]):
        raise ValueError("Gmail settings are missing in the .env file.")

    email = EmailMessage()
    email["From"] = mail_username
    email["To"] = receiver_email
    email["Subject"] = f"New Portfolio Contact: {subject or 'New message'}"
    email["Reply-To"] = visitor_email
  
    email.set_content(
        f"You received a new message from your portfolio website.\n\n"
        f"Name: {name}\n"
        f"Email: {visitor_email}\n"
        f"Subject: {subject or 'No Subject'}\n\n"
        f"Message:\n{message}\n"
    )


    server_name = os.getenv("MAIL_SERVER", "smtp.gmail.com")
    server_port = int(os.getenv("MAIL_PORT", "587"))

    with smtplib.SMTP(server_name, server_port) as server:
        server.starttls()
        server.login(mail_username, mail_password)
        server.send_message(email)

@app.route("/", methods=["GET"])
def home():
    return jsonify({"message": "Portfolio backend is running"})

@app.route("/api/contact", methods=["POST"])
def save_contact():
    data = request.get_json(silent=True) or {}

    name = str(data.get("name", "")).strip()
    visitor_email = str(data.get("email", "")).strip()
    subject = str(data.get("subject", "")).strip()
    message = str(data.get("message", "")).strip()

    if not name or not visitor_email or not message:
        return jsonify({
            "success": False,
            "message": "Name, email and message are required."
        }), 400

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()
        sql = """
            INSERT INTO contact_messages (name, email, subject, message)
            VALUES (%s, %s, %s, %s)
        """
        cursor.execute(sql, (name, visitor_email, subject, message))
        connection.commit()

    except mysql.connector.Error:
        app.logger.exception("Database error while saving contact message")
        return jsonify({
            "success": False,
            "message": "Could not save your message. Check the backend terminal."
        }), 500

    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None and connection.is_connected():
            connection.close()

    # Save to MySQL first. If Gmail fails, the database record is still saved.
    try:
        send_email_notification(name, visitor_email, subject, message)
        return jsonify({
            "success": True,
            "saved_to_database": True,
            "email_sent": True,
            "message": "Your message was submitted successfully."
        }), 201
    except Exception:
        app.logger.exception("Message saved, but Gmail notification failed")
        return jsonify({
            "success": True,
            "saved_to_database": True,
            "email_sent": False,
            "message": "Your message was saved, but the email notification could not be sent."
        }), 201

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
