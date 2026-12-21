
import os
import mysql.connector
from dotenv import load_dotenv

load_dotenv()

try:
    connection = mysql.connector.connect(
        host=os.getenv("DB_HOST"),
        port=int(os.getenv("DB_PORT")),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        database=os.getenv("DB_NAME"),
        ssl_disabled=False
    )

    if connection.is_connected():
        print("Database Connected Successfully!")

        cursor = connection.cursor()
        cursor.execute("SHOW TABLES")

        for table in cursor.fetchall():
            print(table)

        cursor.close()
        connection.close()

except Exception as e:
    print("Database Connection Failed:", e)
