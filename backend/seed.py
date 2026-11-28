import json
import os
import random
import sys
import urllib.request

import bcrypt
import psycopg2
from psycopg2.extras import execute_values

if len(sys.argv) != 2:
    print("Erreur: Mot de passe manquant.")
    sys.exit(1)

password = sys.argv[1]
pwd_bytes = password.encode("utf-8")
password_hash = bcrypt.hashpw(pwd_bytes, bcrypt.gensalt()).decode("utf-8")

DB_HOST = os.environ.get("POSTGRES_HOST", "matcha-db")
DB_PORT = os.environ.get("POSTGRES_PORT", "5432")
DB_USER = os.environ.get("POSTGRES_USER", "postgres")
DB_PASS = os.environ.get("POSTGRES_PASSWORD", "postgres")
DB_NAME = os.environ.get("POSTGRES_DB", "matcha")

print("Téléchargement de 500 profils depuis RandomUser...")
req = urllib.request.Request("https://randomuser.me/api/?results=500&nat=fr,us,gb")
with urllib.request.urlopen(req) as response:
    data = json.loads(response.read().decode())

results = data.get("results", [])
tags_pool = [
    "vegan",
    "geek",
    "sport",
    "art",
    "voyage",
    "musique",
    "cinema",
    "nature",
    "food",
    "photo",
    "gaming",
]
cities_pool = [
    ("Paris", 48.8566, 2.3522),
    ("Lyon", 45.7640, 4.8357),
    ("Marseille", 43.2965, 5.3698),
    ("Lille", 50.6292, 3.0573),
    ("Bordeaux", 44.8378, -0.5792),
    ("Bruxelles", 50.8503, 4.3517),
    ("Toulouse", 43.6047, 1.4442),
]

users_data = []
for u in results:
    email = u["email"]
    username = u["login"]["username"] + str(random.randint(100, 9999))
    firstname = u["name"]["first"]
    lastname = u["name"]["last"]
    raw_gender = u["gender"]
    gender = (
        raw_gender
        if raw_gender in ("male", "female")
        else random.choice(["male", "female"])
    )
    age = int(u.get("dob", {}).get("age") or random.randint(19, 55))
    age = max(18, min(99, age))

    city_name, base_lat, base_lon = random.choice(cities_pool)
    lat = round(base_lat + random.uniform(-0.18, 0.18), 6)
    lon = round(base_lon + random.uniform(-0.18, 0.18), 6)
    photo = u["picture"]["large"]

    pref = random.choice(["male", "female", "all"])
    bio = (
        f"Salut, je suis {firstname} de {city_name} ! "
        "J'ai hâte de faire de nouvelles rencontres."
    )
    fame = round(random.uniform(0.5, 5.0), 2)
    tags = random.sample(tags_pool, k=random.randint(2, 5))

    users_data.append(
        (
            email,
            username,
            firstname,
            lastname,
            password_hash,
            True,
            age,
            gender,
            pref,
            bio,
            fame,
            lat,
            lon,
            city_name,
            True,
            True,
            tags,
            [photo],
        )
    )

print("Insertion dans PostgreSQL...")
try:
    conn = psycopg2.connect(
        host=DB_HOST, port=DB_PORT, user=DB_USER, password=DB_PASS, dbname=DB_NAME
    )
    cur = conn.cursor()

    insert_query = """
        INSERT INTO users (
            email, username, firstname, lastname, password_hash,
            is_verified, age, gender, preference, biography, fame_rating,
            latitude, longitude, city, gdpr_consent, location_consent,
            tags, photos
        ) VALUES %s
        ON CONFLICT (email) DO NOTHING;
    """

    execute_values(cur, insert_query, users_data)
    conn.commit()
    cur.close()
    conn.close()
    print(f"Succès ! {len(users_data)} profils ont été ajoutés.")
except Exception as e:
    print(f"Erreur DB : {e}")
    sys.exit(1)
