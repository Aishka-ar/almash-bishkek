import os
import sqlite3

DB_PATH = os.path.join(os.path.dirname(__file__), "almash.db")


def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db():
    conn = get_connection()
    cursor = conn.cursor()

    cursor.executescript(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            full_name TEXT NOT NULL,
            district TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            owner_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            description TEXT NOT NULL,
            category TEXT NOT NULL,
            age TEXT NOT NULL,
            condition TEXT NOT NULL,
            looking_for TEXT NOT NULL,
            image_url TEXT NOT NULL,
            FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS saved_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            item_id INTEGER NOT NULL,
            UNIQUE (user_id, item_id),
            FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
            FOREIGN KEY (item_id) REFERENCES items (id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS swaps (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            from_user_id INTEGER NOT NULL,
            target_item_id INTEGER NOT NULL,
            offered_item_text TEXT NOT NULL,
            FOREIGN KEY (from_user_id) REFERENCES users (id) ON DELETE CASCADE,
            FOREIGN KEY (target_item_id) REFERENCES items (id) ON DELETE CASCADE
        );
        """
    )

    count = cursor.execute("SELECT COUNT(*) FROM users").fetchone()[0]
    if count == 0:
        cursor.executemany(
            "INSERT INTO users (username, full_name, district) VALUES (?, ?, ?)",
            [
                ("aizada_kg", "Айзада Осмонова", "Октябрьский район"),
                ("bekzat_bish", "Бекзат Токтогулов", "Свердловский район"),
                ("nargiza_it", "Наргиза Кадырова", "Ленинский район"),
            ],
        )

        cursor.executemany(
            """
            INSERT INTO items
                (owner_id, title, description, category, age, condition, looking_for, image_url)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            [
                (
                    1,
                    "Настольная лампа с регулировкой яркости",
                    "Удобная лампа для учёбы и работы вечером, работает от сети, без дефектов.",
                    "Для дома",
                    "8 месяцев",
                    "Отличное",
                    "Комнатные растения или настольная игра",
                    "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600",
                ),
                (
                    2,
                    "Книга по Python и алгоритмам",
                    "Бумажное издание в мягкой обложке, отлично подойдёт для старта в программировании.",
                    "Книги",
                    "1 год",
                    "Хорошее",
                    "Рюкзак, наушники или книги по дизайну",
                    "https://images.unsplash.com/photo-1532012197267-da84d127e765?w=600",
                ),
                (
                    3,
                    "Беспроводная мышь Logitech",
                    "Лёгкая мышь для ноутбука, стабильно держит соединение, в комплекте приёмник.",
                    "Электроника",
                    "6 месяцев",
                    "Отличное",
                    "Термос, блокнот или кабельные органайзеры",
                    "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=600",
                ),
            ],
        )

    conn.commit()
    conn.close()